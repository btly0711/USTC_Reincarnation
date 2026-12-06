// ★ 这是可以改的地方：在文件里搜「★」就能找到所有数值/规则的入口。
/* ============================================================
   stats.js —— 资源栏 / 状态栏 / 数值计算
   ============================================================
   · 资源与状态怎么画：搜「渲染」
   · 数值公式全在「计算」段：每个 *_delta() 就是“每秒变化多少”
   · 带 ★ 的注释行 = 可以直接调的常数或规则
   · 常数默认值来自 data.js 的 TUNING（这里只是缺字段时的兜底）
   ============================================================ */
(function () {
    "use strict";

    if (!window.USTC || !window.USTC_DATA) return;
    if (USTC.stats) return;

    const U = window.USTC;
    const D = window.USTC_DATA;

    const _T = (window.USTC_DATA && USTC_DATA.TIMING) || {}; // ★ 节奏都在 data.js 的 TIMING 里
    const _LIM = (window.USTC_DATA && USTC_DATA.LIMITS) || {}; // ★ 资源上下限在 data.js 的 LIMITS 里

    const TICK_HOURS = _T.tickHours;

    // 数值表（data.js 的 TUNING）。缺字段时给个兜底值，免得老缓存读崩。
    const TU = Object.assign({
        intel_step: 0.2, intel_cap: 0.5, intel_mood_bonus: 0.1, intel_drive_bonus: 0.5,
        intel_stress_min: 0.2, intel_stress_max: 2,
        intel_exp_base: 10, intel_exp_per: 4, intel_exp_rate: 0.6,
        energy_high: 70, energy_eff_k: 0.02, energy_slow_k: 0.01, energy_slow_floor: 0.3,
        energy_cost_ref: 55, energy_cost_k: 0.008, energy_recover: 0.9, energy_full_stop: 100,
        stress_gain_k: 0.05, stress_bonus_lo: 20, stress_bonus_hi: 50,
        stress_eff_k: 0.015, stress_drive_k: 0.03,
        sanity_delirium: 0.03, sanity_panic: 0.05,
        // 下面这几个是自然变化量（很小）
        stress_decay_idle: 0.02, mood_natural: 0.01, mood_recover_idle: 0.005,
        drive_decay_idle: 0, drive_decay_study: 0,
    }, D.TUNING || {});

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    // ============================================================
    // 读写
    // ============================================================
    function player() { return U.player; }

    // 科气值仍然是旧系统在用的 player.resource.kq（display.js 到处读它），
    // 这里做桥接：stats.get("kq") / stats.set("kq", v) 读写的就是同一个字段。
    // 其余 7 项在 player.resources 里。
    function res_of() {
        const p = player();
        if (!p.resources) p.resources = {};
        for (const r of D.RESOURCES) {
            if (r.key === "kq") continue;
            if (typeof p.resources[r.key] !== "number" || !isFinite(p.resources[r.key])) {
                p.resources[r.key] = r.init;
            }
        }
        return p.resources;
    }

    function get(key) {
        if (key === "kq") {
            const p = player();
            if (!p.resource || typeof p.resource !== "object") p.resource = {};
            if (typeof p.resource.kq !== "number" || !isFinite(p.resource.kq)) p.resource.kq = 25;
            return p.resource.kq;
        }
        return res_of()[key];
    }

    function set(key, v, silent) {
        if (typeof v !== "number" || !isFinite(v)) return;
        if (key === "kq") {
            const p = player();
            if (!p.resource || typeof p.resource !== "object") p.resource = {};
            p.resource.kq = Math.max(0, v);
            if (!silent) render();
            return;
        }
        const r = res_of();
        if (!(key in r)) return;
        r[key] = v;
        clamp_resources();
        if (!silent) render();
    }

    function add(key, d, silent) {
        if (typeof d !== "number" || !isFinite(d)) return;
        set(key, get(key) + d, silent);
    }

    // 各资源的取值范围（先按“有上下限的”处理；不想要上限的把 max 改成 Infinity）
    // ★ 每项资源的上下限
    const LIMITS = _LIM;

    function clamp_resources() {
        const r = res_of();
        for (const k in LIMITS) {
            if (!(k in r)) continue;
            const l = LIMITS[k];
            let max = (k === "energy") ? energy_max() : l.max;
            if (k === "sanity") {
                // ★ 稳定度上限：每崩溃一次 −1（存在 player.sanity_cap 上）
                const cap = player().sanity_cap;
                if (typeof cap === "number" && cap > 0) max = Math.min(max, cap);
            }
            r[k] = Math.min(max, Math.max(l.min, r[k]));
        }
    }

    // ============================================================
    // ★ 难度 / 升级 / 限时效果（这些乘区分别加在下面的公式里）
    // ============================================================
    function diff() {
        return (window.USTC && USTC.difficulty_preset)
            ? USTC.difficulty_preset()
            : { key: "normal", intel_req: 1, exp_need: 1, intel_exp: 1, price: 1 };
    }

    /** 某个升级的当前等级（没买是 0）。 */
    function upgrade_lv(id) {
        const p = player();
        return (p.upgrades && Math.floor(p.upgrades[id])) || 0;
    }

    /** 升级带来的乘区：exp 经验 / eff 效率 / stress 压力增速 / kq 科气。 */
    // ★ 升级效果 → 乘区（在 data.js 的 UPGRADES 里改数值）
    function upgrade_mul(slot) {
        switch (slot) {
            case "exp":    return 1 + 0.08 * upgrade_lv("memory");
            case "eff":    return 1 + 0.05 * upgrade_lv("focus");
            case "stress": return Math.max(0.1, 1 - 0.10 * upgrade_lv("stress"));
            case "kq":     return 1 + 0.25 * upgrade_lv("assistant");
            case "energy": return 15 * upgrade_lv("energy");      // 额外精力上限
            case "parallel": return upgrade_lv("parallel");        // 可同时练的门数 − 1
            case "rest":   return 1 + 0.15 * upgrade_lv("rest");   // 睡觉回精力
            case "health": return Math.max(0.1, 1 - 0.15 * upgrade_lv("health"));  // 健康下降
            case "mood":   return 0.01 * upgrade_lv("mood");      // 空闲情绪 / 秒
            case "drive":  return Math.max(0.2, 1 - 0.20 * upgrade_lv("drive"));   // 内驱力自然降速
            case "sanity": return Math.max(0.2, 1 - 0.25 * upgrade_lv("sanity"));  // 稳定度下降
            default: return 1;
        }
    }

    /** 精力上限（基础 100 + 升级给的）。 */
    function energy_max() {
        return 100 + upgrade_mul("energy");
    }

    /** 当前住宿 / 伙食档位的数据（data.js 的 RULES.dormTiers / foodTiers）。
     *  档位由 display.js 的 dorm_index()/food_index() 算（它知道“剩几天”）。 */
    // ★ 住宿 / 伙食档位的实际效果（rest / stress / mood / health）
    function tier_def(kind) {
        const R = (window.USTC_DATA && USTC_DATA.RULES) || {};
        const tiers = (kind === "dorm") ? (R.dormTiers || []) : (R.foodTiers || []);
        if (!tiers.length) return {};
        let i = 0;
        const fn = (window.USTC && USTC[(kind === "dorm") ? "dorm_index" : "food_index"]);
        if (typeof fn === "function") {
            try { i = fn() || 0; } catch (e) { i = 0; }
        } else {
            const s = player().shop && player().shop[kind];
            i = (s && s.tier) || 0;
        }
        i = Math.max(0, Math.min(tiers.length - 1, Math.floor(i)));
        return tiers[i] || {};
    }
    function dorm_def() { return tier_def("dorm"); }
    function food_def() { return tier_def("food"); }

    /** 限时效果（buff）的乘区：kind="eff" 效率、"stress" 压力增速。 */
    function buff_mul(kind) {
        const p = player();
        const buffs = p.buffs || {};
        let m = 1;
        for (const id in buffs) {
            const b = buffs[id];
            if (!b || typeof b !== "object") continue;
            if (kind === "eff" && Number.isFinite(b.eff)) m *= b.eff;
            if (kind === "stress" && Number.isFinite(b.stress)) m *= b.stress;
            if (kind === "exp" && Number.isFinite(b.exp)) m *= b.exp;
        }
        return m;
    }

    /** 清掉到期的 buff（并把它的 after 效果补上）。 */
    // 过期的 buff 清掉并执行 after。由 display.js 每帧调用（不要只放在 tick 里：
    // 睡觉/冥想时 tick 会提前 return，buff 就永远不过期了）。
    function expire_buffs() {
        const p = player();
        const buffs = p.buffs || (p.buffs = {});
        const now = p.time ? p.time.cur : 0;
        const list = (window.USTC_DATA && USTC_DATA.CONSUMABLES) || [];
        let changed = false;
        for (const id of Object.keys(buffs)) {
            const b = buffs[id];
            if (!b || !Number.isFinite(b.until) || b.until > now) continue;
            delete buffs[id];
            changed = true;
            const def = list.find(x => x.buff && x.buff.id === id);
            if (def && def.after) {
                for (const k in def.after) {
                    const op = def.after[k];
                    if (!op || typeof op !== "object") continue;
                    const cur = get(k) || 0;
                    if (typeof op.add === "number") set(k, cur + op.add, true);
                    else if (typeof op.scale === "number") set(k, cur * op.scale, true);
                }
            }
        }
        return changed;
    }

    /** 当前还在生效的 buff（给顶部状态条用） */
    function buff_list() {
        const p = player();
        const buffs = p.buffs || {};
        const now = p.time ? p.time.cur : 0;
        const out = [];
        for (const id in buffs) {
            const b = buffs[id];
            if (!b) continue;
            out.push({ id: id, name: b.name || id, left: Math.max(0, (b.until || 0) - now) / 60 });
        }
        return out;
    }

    // ============================================================
    // 计算 —— 全部按“现实秒”写，最后由 hours 换算成秒
    // ============================================================
    // 统一约定：内部函数返回“每秒多少”，对外 *_delta(hours) 乘上这段时间的秒数。
    // 注意：秒 = 游戏小时 × 60 ÷ 当前流速（学习中 240 分钟/秒，空闲 6 分钟/秒），
    //       所以“每秒 -0.3 情绪”在空闲时同样是每秒 -0.3。

    /** 这段时间合多少现实秒。流速为 0（暂停/手动设 0）时返回 0。 */
    function seconds_of(hours) {
        const spd = player().time && player().time.spd;
        if (!(spd > 0)) return 0;
        return hours * 60 / spd;
    }

    function is_studying() {
        const p = player();
        return !!(p.study && p.study.active);
    }

    // 课程数据有两份（见 misc/修改指南.md）：
    //   主表（学分/学年/前置/效果）→ display.js 的 COURSE_SECTIONS
    //   这四个字段（智力要求/难度/学期/可重选）+ 单门精力 en → data.js 的 COURSE_SECTIONS
    // 公式里要同时用到，所以这里把两份合成一份（结果缓存，改完刷新页面即可生效）。
    let META = null;
    const MERGED = Object.create(null);

    function meta_map() {
        if (META) return META;
        META = Object.create(null);
        const secs = (D && D.COURSE_SECTIONS) || [];
        for (let i = 0; i < secs.length; i++) {
            const cs = secs[i].courses || [];
            for (let j = 0; j < cs.length; j++) META[cs[j].name] = cs[j];
        }
        return META;
    }

    function course_merged(base) {
        if (!base) return null;
        if (MERGED[base.name]) return MERGED[base.name];
        const m = meta_map()[base.name] || {};
        const out = Object.assign({}, base, {
            intel: (typeof m.intel === "number") ? m.intel : (base.intel || 0),
            diff: m.diff || base.diff || "",
            term: (m.term === 0 || m.term === 1) ? m.term : base.term,
            repeatable: !!m.repeatable,
        });
        if (typeof m.en === "number") out.en = m.en;   // ★ 单门课的每秒精力消耗
        MERGED[base.name] = out;
        return out;
    }

    /** 当前正在学的课（没有就 null） */
    function course_now() {
        const p = player();
        const name = p.course && p.course.selected;
        if (!name || !U.course_list) return null;
        try {
            return course_merged(U.course_list().find(x => x.name === name) || null);
        } catch (e) {
            return null;
        }
    }

    // ★ 课程难度系数（影响压力与精力消耗）
    function course_diff_k(c) {
        const t = (D.DIFF_ENERGY || {})[c && c.diff];
        return t != null ? t : 1;
    }

    function mode_eff() {
        const m = effective_mode();
        return m && typeof m.eff === "number" ? m.eff : 1;
    }

    /** 学习模式的其它字段（energy/stress/mood/drive/sanity/intel_exp）。
     *  返回 null 表示“这一项没有被模式接管”，默认值由调用方决定。 */
    // ★ 学习模式的各项系数（精力消耗 / 压力增长 / 情绪 / 内驱力 / 稳定度 / 智力经验）
    function mode_field(key, dflt) {
        const m = effective_mode();
        if (!m || typeof m[key] !== "number") return dflt;
        return m[key];
    }

    /** 这门课的“智力需求”（内驱力高时会降低实际要求）。
     *  TODO: 让 drive 参与减免。 */
    function intel_need(course) {
        const c = course || course_now();
        if (!c) return 0;
        // 难度会放大“课程智力要求”（data.js DIFFICULTY.intel_req）
        const base = Math.round((c.intel || 0) * diff().intel_req);
        // 内驱力 >50：每 10 点减少 1 点智力需求（★）
        const d = get("drive");
        let cut = 0;
        if (d > TU.drive_high) {
            cut = Math.floor((d - TU.drive_high) / TU.drive_intel_step) * TU.drive_intel_need;
        }
        return Math.max(0, base - cut);
    }

    /** 智力差 × 0.2（带符号：不足为负、富余为正）。 */
    function intel_edge(course) {
        return (get("intellect") - intel_need(course)) * TU.intel_step;
    }

    /** 智力乘区：1 + clamp(差值×0.2, −0.5, +0.5)。效率与智力获取共用。 */
    // ★ 智力 → 学习效率系数
    function intel_factor(course) {
        return 1 + clamp(intel_edge(course), -TU.intel_cap, TU.intel_cap);
    }

    /** 智力对压力的系数：1 − 差值×0.2（带上下限保护）。 */
    function intel_stress_factor(course) {
        return clamp(1 - intel_edge(course), TU.intel_stress_min, TU.intel_stress_max);
    }

    /** 高精力效率加成：精力 ≥70 时 1 +（精力−70）×0.02。 */
    // ★ 精力 → 学习效率系数
    function energy_factor() {
        const en = get("energy");
        if (en < TU.energy_high) return 1;
        return 1 + (en - TU.energy_high) * TU.energy_eff_k;
    }

    /** 高精力对“压力上升 / 情绪下降 / 内驱力下降”的减缓系数：
     *  1 −（精力−70）×0.01，最低 0.3。 */
    function energy_slow() {
        const en = get("energy");
        if (en < TU.energy_high) return 1;
        return clamp(1 - (en - TU.energy_high) * TU.energy_slow_k, TU.energy_slow_floor, 1);
    }

    /** 内驱力 → 压力增长系数：>50 时 ×(1 −（内驱力−50）×0.01)；<25 时再 ×1.5。 */
    // ★ 内驱力 → 压力增长系数
    function drive_stress_k() {
        const d = get("drive");
        let k = 1;
        if (d > TU.drive_high) {
            k *= Math.max(TU.drive_stress_floor, 1 - (d - TU.drive_high) * TU.drive_stress_k);
        }
        return k;
    }

    /** 当前内驱力分段（懈怠 / 消沉 / 麻木），没有就返回全 1 的空档 */
    // ★ 内驱力三档：效率、智力经验、压力、精力都是乘区；情绪、稳定度是每游戏小时加减
    function drive_zone_now() {
        const z = (D.drive_zone) ? D.drive_zone(get("drive")) : null;
        return z || { id: null, status: null, eff: 1, intel_exp: 1, stress: 1, energy: 1, mood: 0, sanity: 0 };
    }

    /** 内驱力 → 精力消耗系数：<25 时 ×1.5。 */
    // ★ 内驱力 → 精力消耗系数
    function drive_energy_k() {
        return drive_zone_now().energy;
    }

    /** 健康 → 精力恢复系数：<60 虚弱 ×0.7、<30 严重虚弱 ×0.4、<10 衰竭 ×0.1。 */
    // ★ 健康 → 精力恢复系数
    function health_energy_k() {
        const h = get("health");
        if (h < TU.health_fail) return TU.health_fail_k;
        if (h < TU.health_bad) return TU.health_bad_k;
        if (h < TU.health_weak) return TU.health_weak_k;
        return 1;
    }

    /** 压力分段。返回这一段的效果：
     *  eff    效率乘区
     *  mood   情绪每秒变化（负数）
     *  drive  内驱力每秒变化（可正可负）
     *  sanity 精神稳定度每秒变化（负数）
     *  id     对应的状态 id（没有状态就是 null） */
    // ★ 压力分段：每段的效率/情绪/内驱力/稳定度（“多少压力开始惩罚”改这里）
    function stress_zone(stress) {
        const s = (stress == null) ? get("stress") : stress;
        if (s >= 90) return { id: "anxious_4", eff: 0.10, mood: -0.067, drive: -0.25, sanity: -TU.sanity_panic };
        if (s >= 75) return { id: "anxious_3", eff: 0.40, mood: -0.033, drive: -0.15, sanity: 0 };
        if (s >= 65) return { id: "anxious_2", eff: 0.80, mood: -0.020, drive: -0.10, sanity: 0 };
        if (s >= TU.stress_bonus_hi) return { id: "anxious_1", eff: 1, mood: 0, drive: 0, sanity: 0 };
        if (s >= TU.stress_bonus_lo) {
            return {
                id: null,
                eff: 1 + (s - TU.stress_bonus_lo) * TU.stress_eff_k,
                mood: 0,
                drive: (s - TU.stress_bonus_lo) * TU.stress_drive_k,
                sanity: 0,
            };
        }
        return { id: null, eff: 1, mood: 0, drive: 0, sanity: 0 };
    }

    // ============================================================
    // 情绪分段（表在 data.js 的 MOOD_ZONES）
    // ============================================================
    // ★ 当前情绪分段（null = 中性，没有状态）
    function mood_now() {
        return D.mood_zone ? D.mood_zone(get("mood")) : null;
    }
    // ★ 各乘区：改 data.js 的 MOOD_ZONES 里对应字段即可
    function mood_eff() {
        const z = mood_now();
        return z && typeof z.eff === "number" ? z.eff : 1;
    }
    function mood_energy_k() {
        const z = mood_now();
        return z && typeof z.energy === "number" ? z.energy : 1;
    }
    function mood_intel_k() {
        const z = mood_now();
        return z && typeof z.intel === "number" ? z.intel : 1;
    }
    function mood_stress_k() {
        const z = mood_now();
        return z && typeof z.stress === "number" ? z.stress : 1;
    }
    function mood_drive_rate() {
        const z = mood_now();
        return z && typeof z.drive === "number" ? z.drive : 0;
    }
    function mood_mood_rate() {
        const z = mood_now();
        return z && typeof z.mood === "number" ? z.mood : 0;
    }
    // "regen" = 每秒 +0.5 稳定度且不掉；"mood" = 稳定度不掉，改成情绪减少
    function mood_sanity_mode() {
        const z = mood_now();
        return (z && z.sanity) || "";
    }
    function mood_sanity_to_mood() {
        const z = mood_now();
        return (z && z.sanity_to_mood) || 0;
    }

    /** 精神稳定度的“自然”每秒变化（不含情绪分段的保护/换算）。 */
    function sanity_rate() {
        let rate = 0;
        if (get("energy") <= 15) rate -= TU.sanity_delirium;
        const z = stress_zone();
        if (z.sanity < 0) rate += z.sanity;
        return rate;
    }

    /** 神志崩坏程度 0~1：稳定度 8 以下开始，2 时拉满。
     *  参与：精力消耗↑、学习效率↓、智力经验↓、健康↓、内驱力↓ */
    function sanity_sev() {
        const span = TU.sanity_sev_span || 6;
        const v = (8 - get("sanity")) / span;
        return Math.max(0, Math.min(1, v));
    }

    /** 学习效率倍率（乘在经验与智力获取上）。
     *  = 智力 × 精力 × 压力 × 学习模式 × 情绪 */
    // ★ 学习效率总乘区 = 智力 × 精力 × 压力 × 学习模式 × 情绪
    function efficiency() {
        const z = stress_zone();
        return intel_factor(null) * energy_factor() * z.eff * mode_eff() * mood_eff()
             * drive_zone_now().eff
             * upgrade_mul("eff") * buff_mul("eff")
             * Math.max(0.05, 1 - TU.sanity_eff_k * sanity_sev());
    }

    /** 精力每秒变化：学习时按课程的精力消耗扣，不学习时恢复。 */
    // ★ 每秒精力变化（学习消耗 / 空闲恢复）
    function energy_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;

        if (is_studying()) {
            const c = course_now();
            if (!c) return 0;
            const z = mood_now();
            if (z && z.energy === 0) return 0;          // 唯我独尊：精力不消耗
            const base = D.course_energy_cost ? D.course_energy_cost(c) : 0;
            // 副课也吃精力：每多一门同时学的课，消耗 ×1.6（两门）或 ×2.2（三门）
            const cc = player().course || {};
            let extraN = 0;
            if (cc.second) extraN++;
            if (cc.third && upgrade_mul("parallel") >= 2) extraN++;
            const extraK = extraN === 0 ? 1 : (extraN === 1 ? 1.6 : 2.2);
            // 精力越低，扣得越多：×(1 −（精力−55）×0.008)；再乘情绪分段的消耗系数
            const scale = Math.max(0.05, 1 - (get("energy") - TU.energy_cost_ref) * TU.energy_cost_k);
            return -base * scale * extraK * mood_energy_k() * drive_energy_k()
                 * mode_field("energy", 1) * (1 + TU.sanity_energy_k * sanity_sev()) * dt;
        }

        // 不学习：恢复（到精力上限就停）；健康越差恢复越慢
        if (get("energy") >= energy_max()) return 0;
        return TU.energy_recover * health_energy_k() * (1 + TU.sanity_energy_k * sanity_sev()) * dt;
    }

    /** 压力每秒变化：学习时上涨（受智力、精力、模式、情绪影响），不学习时缓慢下降。 */
    // ★ 每秒压力变化
    function stress_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;

        if (is_studying() && mode_eff() > 0) {
            const c = course_now();
            if (!c) return 0;
            const sk = mode_field("stress", 1);
            if (sk === 0) return 0;                     // 疯狂学习：压力锁定
            const base = TU.stress_gain_k * (c.pts || 2) * course_diff_k(c);
            return base * intel_stress_factor(c) * energy_slow() * mood_stress_k()
                 * upgrade_mul("stress") * buff_mul("stress") * drive_stress_k()
                 * drive_zone_now().stress * sk * dt;
        }
        // 不学习 / 摆烂：压力缓慢回落（住得越好回落越快；16 人寝太吵，压力反而涨一点）
        // ★ 压力到 90（病理性）以后不再自然回落，只能靠冥想/剧情降下来
        if (get("stress") >= 90) return 0;
        const dk = dorm_def().stress || 1;
        return (-TU.stress_decay_idle * dk - (1 - dk) * 0.06) * dt;
    }

    /** 情绪每秒变化。 */
    // ★ 每秒情绪变化
    function mood_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;
        let rate = 0;

        // 情绪分段自己的每秒变化（开心 −0.3/秒、沮丧 +0.3/秒……）
        rate += mood_mood_rate();

        if (is_studying()) {
            // 疯狂学习：情绪锁定（这一段的变化整个清 0）
            if (mode_field("mood", null) === 0) return 0;
            const c = course_now();
            // 学习模式自带的每秒情绪（轻松学习 +0.05 之类）
            rate += mode_field("mood", 0);
            // 智力富余：+0.1/秒
            if (c && intel_edge(c) > 0) rate += TU.intel_mood_bonus;
            // 焦虑惩罚（高精力会减缓）
            const z = stress_zone();
            if (z.mood < 0) rate += z.mood * energy_slow();
            // ★ 情绪的自然回落：恒定速度，不随情绪高低变化（数据在 TUNING.mood_natural）
            const mv = get("mood");
            if (mv > 0) rate -= TU.mood_natural;
            else if (mv < 0) rate += TU.mood_natural;
        } else {
            // 不学习：情绪极缓地回到 0（★）+ 住宿/伙食/社交充电升级带来的每秒加成
            const mv = get("mood");
            if (mv > 0) rate -= TU.mood_recover_idle;
            else if (mv < 0) rate += TU.mood_recover_idle;
            rate += (dorm_def().mood || 0) + (food_def().mood || 0) + upgrade_mul("mood");
        }

        // ★ 内驱力分段自带的情绪变化（消沉 −0.005、麻木 −0.01 / 游戏小时）
        rate += drive_zone_now().mood;

        // 兴奋 / 极度兴奋：稳定度本该掉的量，改成掉情绪
        const smode = mood_sanity_mode();
        if (smode === "mood") {
            const sr = sanity_rate();
            if (sr < 0) rate += sr * mood_sanity_to_mood();
        }
        return rate * dt;
    }

    /** 精神稳定度每秒变化：神志不清 / 病理性焦虑 会持续掉。
     *  情绪分段可以阻止下降（改成掉情绪），唯我独尊还会每秒回复。 */
    // ★ 每秒精神稳定度变化
    function sanity_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;
        const smode = mood_sanity_mode();
        let rate;
        if (smode === "regen") rate = TU.sanity_bliss;   // 唯我独尊：+0.012/现实秒
        else if (smode === "mood") rate = 0;             // 兴奋：改成掉情绪
        else rate = sanity_rate();
        // 稳定度>4 且没有任何下降因素（没神志不清、没病理性焦虑、也没疯狂学习）→ 缓慢自愈
        // ★ 内驱力分段自带的稳定度变化（麻木 −0.0025 / 游戏小时）
        rate += drive_zone_now().sanity;
        if (rate === 0 && !is_studying() && get("sanity") > 4) rate = TU.sanity_calm;
        // 学习模式自带的每秒稳定度（疯狂学习 −0.01/秒）
        if (is_studying()) rate += mode_field("sanity", 0);
        if (rate < 0) rate *= upgrade_mul("sanity");    // ★ 心理韧性：掉得慢一点
        return rate * dt;
    }

    /** 内驱力每秒变化。 */
    // ★ 每秒内驱力变化
    function drive_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;
        let rate = 0;

        // ★ 内驱力的自然变化：>60 时缓慢掉（再乘自我驱动升级）；<=60 不再自然降低
        if (get("drive") > (TU.drive_decay_high || 50)) {
            rate -= TU.drive_decay_base * TU.drive_decay_high_k * upgrade_mul("drive");
        }

        // 情绪分段自带的每秒内驱力（兴奋 +0.8/秒 之类）
        rate += mood_drive_rate();

        // 神志崩坏：被动掉内驱力
        rate -= TU.sanity_drive_pen * sanity_sev();

        if (is_studying()) {
            const c = course_now();
            // 学习模式自带的每秒内驱力（摆烂 −0.04/秒）
            rate += mode_field("drive", 0);
            // 智力富余：+0.5/秒
            if (c && intel_edge(c) > 0) rate += TU.intel_drive_bonus;
            // 压力 20~50：+（压力−20）×0.03/秒；焦虑段为负
            rate += stress_zone().drive;
            if (rate === 0) rate -= TU.drive_decay_study;   // ★ 没有任何加成时缓慢掉
        } else {
            rate -= TU.drive_decay_idle;                    // ★ 闲着慢慢掉
        }
        return rate * dt;
    }

    /** 健康每秒变化：空闲 +0.1、睡觉/冥想 +0.5；
     *  精力 <30 时空闲 −0.1、学习 −0.5；精力 ≤15 且没在睡觉时 −0.8。 */
    // ★ 每秒健康变化
    function health_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;
        const p = player();
        if (p.rest && p.rest.active) return 0;          // 睡觉/冥想由 rest_tick 直接加
        const hk = upgrade_mul("health");               // 健身习惯：健康下降变慢
        let rate = 0;

        // ★ 三个“缓慢掉健康”的来源（阈值都在 data.js 的 TUNING 里）
        if (get("energy") < TU.health_energy_low) {
            rate += TU.health_energy_pen * (is_studying() ? TU.health_study_k : 1);
        }
        if (get("mood") < TU.health_mood_low) rate += TU.health_mood_pen;
        if (get("stress") > TU.health_stress_high) rate += TU.health_stress_pen;
        rate -= TU.sanity_health_pen * sanity_sev();      // 神志崩坏：被动掉健康

        if (rate < 0) {
            rate *= hk;
            rate = Math.max(TU.health_floor_pen, rate);
        } else {
            // 没有任何下降因素时，才有一点点自然恢复（吃得好回得快）
            // 没有下降因素时才回一点点；伙食只给正的健康加成，永远不会让空闲掉健康
            rate = Math.max(0, TU.health_idle + Math.max(0, food_def().health || 0));
        }
        return rate * dt;
    }

    /** 智力经验条：满一格 +1 智力，并在顶部播放一句文本。
     *  下一格需要 base + per × 当前智力 点经验。 */
    // ★ 一条智力经验要多少（满一条 +1 智力）
    function intel_exp_need(intel) {
        const v = (intel == null) ? get("intellect") : intel;
        // 难度 intel_exp：越大越容易 +1 智力
        return (TU.intel_exp_base + TU.intel_exp_per * v) / diff().intel_exp;
    }

    // ★ 学习时每秒涨多少智力经验
    function gain_intel_exp(n) {
        if (!(n > 0)) return;
        const p = player();
        if (typeof p.intel_exp !== "number" || !isFinite(p.intel_exp) || p.intel_exp < 0) p.intel_exp = 0;
        p.intel_exp += n;

        let guard = 0;
        while (p.intel_exp >= intel_exp_need() && guard++ < 200) {
            p.intel_exp -= intel_exp_need();
            add("intellect", 1, true);
            const v = get("intellect");
            const lines = (D.TEXT && Array.isArray(D.TEXT.intel_up) && D.TEXT.intel_up.length)
                ? D.TEXT.intel_up
                : ["智力 +1（现在是 {v}）。"];
            const s = lines[Math.floor(Math.random() * lines.length)].replace(/\{v\}/g, String(v));
            if (U.text) U.text.say(s, { speaker: "智力", cls: "ts_intel" });
        }
    }

    /** 学习时得到的智力经验（不是直接加智力）。
     *  摆烂模式的 intel_exp 为负 → 智力经验会缓慢流失。 */
    // ★ 每秒智力经验（正=涨，负=流失）
    function intel_exp_delta(hours) {
        const dt = hours;                       // 每游戏小时 → 直接乘小时数
        if (!dt) return 0;
        let rate = 0;
        const sev = sanity_sev();
        if (is_studying()) {
            const mult = mode_field("intel_mult", 1);
            if (mult > 0) {
                rate += TU.intel_exp_rate * mult * intel_factor(null) * mood_intel_k()
                      * drive_zone_now().intel_exp
                      * (1 - TU.sanity_intel_exp_k * sev);
            }
        } else {
            // 不学习时，神志崩坏会慢慢把智力经验条啃掉
            rate -= TU.sanity_intel_idle * sev;
        }
        // 学习模式自带的智力经验（摆烂 −0.35/秒）
        rate += mode_field("intel_exp", 0);
        return rate * dt;
    }

    function intellect_delta(hours) {
        const n = intel_exp_delta(hours);
        return n > 0 ? n : 0;
    }

    /** 智力经验流失（不会掉到 0 以下）。 */
    function decay_intel_exp(n) {
        if (!(n > 0)) return;
        const p = player();
        if (typeof p.intel_exp !== "number" || !isFinite(p.intel_exp)) p.intel_exp = 0;
        p.intel_exp = Math.max(0, p.intel_exp - n);
    }

    // ============================================================
    // 情绪 / 精神稳定度的“后果”
    // ============================================================
    /** 现在被拒绝学习的概率（0~1）：情绪越负越高，((−情绪)−10)%。 */
    // ★ 精力低于这个值就开始“昏迷”倒计时（2 秒后强制睡过去）
    const COMA_ENERGY = _T.comaEnergy;

    // ★ 情绪低到一定程度后拒绝学习的概率
    function refuse_prob() {
        const m = get("mood");
        if (m > -10) return 0;
        return Math.min(1, (-m - 10) / 100);
    }

    /** 能不能开始学习（被情绪拒绝时播一条文本并返回 false）。 */
    function can_study() {
        const p = player();
        if (p.run && p.run.status && p.run.status !== "studying") return false;
        // 压力 ≥90 强制摆烂：完全学不进去
        const m = effective_mode();
        if (m && m.forced) {
            if (U.text && D.TEXT && Array.isArray(D.TEXT.slack_kick) && D.TEXT.slack_kick.length) {
                const s = D.TEXT.slack_kick[Math.floor(Math.random() * D.TEXT.slack_kick.length)];
                U.text.say(s, { speaker: "" });
            }
            return false;
        }
        const prob = refuse_prob();
        if (prob > 0 && Math.random() < prob) {
            const group = (get("mood") > -50) ? D.TEXT.refuse1 : D.TEXT.refuse2;
            if (U.text && Array.isArray(group) && group.length) {
                const s = group[Math.floor(Math.random() * group.length)];
                U.text.say(s, { speaker: "" });
            }
            return false;
        }
        return true;
    }

    /** 情绪 < −90 的崩溃剧情：闪红 → 黑屏 → 文本 → 强制数值 → 恢复。 */
    let breaking = false;
    function maybe_breakdown() {
        if (breaking) return;
        const mz = mood_now();
        if (!mz || !mz.breakdown) return;
        breaking = true;
        const p = player();
        const was_paused = !!p.paused;

        // 停下学习、暂停时间
        if (U.courseview && U.courseview.set_studying) U.courseview.set_studying(false);
        else if (p.study) p.study.active = false;
        p.paused = true;
        render();   // 立刻把状态栏切成“崩溃”（其他状态暂时清空）

        const fx = U.fx;
        if (fx && fx.edge) fx.edge(true);

        setTimeout(() => {
            if (fx && fx.edge) fx.edge(false);
            const go = (U.story && U.story.play) ? U.story.play("breakdown") : Promise.resolve();
            go.then(() => {
                set("mood", -50, true);
                set("stress", 50, true);
                set("energy", 30, true);
                // ★ 每崩溃一次，稳定度上限 −1（最低 1），复原因而越来越难
                p.sanity_cap = Math.max(1, (typeof p.sanity_cap === "number" ? p.sanity_cap : 10) - 1);
                set("sanity", Math.min(8, p.sanity_cap), true);
                set("drive", 30, true);
                p.paused = was_paused;
                breaking = false;
                render();
            });
        }, 1500);
    }

    /** 精神稳定度太低时的乱码 / 低语 / 结局。 */
    let last_sanity_zone = "";
    let whisper_clock = 0;
    let corrupt_clock = 0;
    let corrupt_cooldown = 0;
    let void_fx_on = false;     // 稳定度 < 2 的红边 + 常驻乱码是否已开
    //把“这一局”的特效状态清零（换局时调用）：
//红边开关、乱码计时、触发冷却、正在崩溃的锁
function reset_effect_state(){
    void_fx_on = false;
    corrupt_clock = 0;
    corrupt_cooldown = 0;
    breaking = false;
}

function sanity_consequences(dt) {
        const s = get("sanity");
        const z = D.sanity_zone ? D.sanity_zone(s) : null;
        const id = z ? z.id : "";
        const fx = U.fx;
        const p = player();

        if (id !== last_sanity_zone) {
            last_sanity_zone = id;
            whisper_clock = 0;
            corrupt_clock = 0;
            corrupt_cooldown = 0;
            if (z) {
                // 刚进入：立刻播一条
                const lines = (D.TEXT && Array.isArray(D.TEXT.whisper)) ? D.TEXT.whisper : [];
                if (lines.length && U.text) U.text.say(lines[Math.floor(Math.random() * lines.length)], { speaker: "？" });
            }
        }

        // 稳定度 < 2（“乱码”）：屏幕四周闪红（每秒一次，由 CSS 的 1s 动画负责）
        //                    + 整页文字持续乱码（每秒每字 30%，直到离开这一档）
        if (id === "void") {
            if (!void_fx_on) {
                void_fx_on = true;
                if (fx && fx.corrupt) fx.corrupt({ pct: z.pct || 30, endless: true });
            }
            if (fx && fx.edge) fx.edge(true);   // 每帧确认一次，免得别的特效把它关掉
        } else if (void_fx_on) {
            void_fx_on = false;
            if (fx && fx.stop_corrupt) fx.stop_corrupt();
            if (fx && fx.edge) fx.edge(false);
        }

        if (!z) return;

        // 乱码：每秒判定一次，判定成功后进入冷却（冷却期内一定不触发）
        corrupt_clock += dt;
        if (corrupt_clock >= 1) {
            corrupt_clock -= 1;
            if (corrupt_cooldown > 0) {
                corrupt_cooldown -= 1;
            } else if (z.judge && Math.random() < z.judge) {
                if (fx && fx.corrupt) fx.corrupt({ pct: z.chance(s), seconds: z.dur(s) });
                corrupt_cooldown = Math.max(1, Math.round(z.cooldown(s)));
            }
        }

        // 之后每秒 5% 再播一条低语
        whisper_clock += dt;
        if (whisper_clock >= 1) {
            whisper_clock -= 1;
            if (z.whisper && Math.random() < z.whisper) {
                const lines = (D.TEXT && Array.isArray(D.TEXT.whisper)) ? D.TEXT.whisper : [];
                if (lines.length && U.text) U.text.say(lines[Math.floor(Math.random() * lines.length)], { speaker: "？" });
            }
            // 稳定度 < 2：每秒 5% 走向结局
            if (z.death && Math.random() < z.death) die();

            // 稳定度 < 2 的乱码状态名：每秒换一次
            if (z.gibber && fx && fx.gibberish) {
                set_dynamic_status_name("st_void", fx.gibberish(6 + Math.floor(Math.random() * 5)));
            }
        }
    }

    /** 结局：进入剧情页播放死亡剧情，按钮“重来”会直接开始下一轮。 */
    let dying = false;
    function die() {
        if (dying) return;
        dying = true;
        const p = player();
        p.paused = true;
        if (U.courseview && U.courseview.set_studying) U.courseview.set_studying(false);
        const fx = U.fx;
        if (fx && fx.edge) fx.edge(false);
        if (fx && fx.stop_corrupt) fx.stop_corrupt();
        void_fx_on = false;
        const go = (U.story && U.story.play) ? U.story.play("death") : Promise.resolve({ action: "close" });
        go.then((res) => {
            if (U.end_run) U.end_run("died");
            if (res && res.action === "rebirth" && U.do_rebirth_now) {
                U.do_rebirth_now();      // 会重建 player，不用再改暂停
            } else {
                const np = player();
                np.paused = false;
            }
            if (U.renderGame) U.renderGame(0.02);
            dying = false;
        });
    }

    /** 学习时得到的经验（游戏小时 -> 经验值）。
     *  真正的经验结算仍走 display.js 的 gain_exp()（它会乘 stats.efficiency()），
     *  这里留 0，避免重复加。 */
    // ★ 每秒课程经验（还要再乘 display.js 的 course_rate_mult）
    function exp_delta(course, hours) {
        void course; void hours;
        return 0;
    }

    /** 学习时得到的科气值。
     *  科气值现在只是货币，仍按 display.js 的 kq_rate_of() 结算，这里留 0。 */
    // ★ 每秒科气值（货币）
    function kq_delta(hours) {
        void hours;
        return 0;
    }

    /** 精力的“休息恢复”部分（休息/摆烂时调用）。 */
    function energy_recover(hours) {
        return Math.max(0, energy_delta(hours));
    }

    // ============================================================
    // 学习模式
    // ============================================================
    function mode_by_key(key) {
        for (const m of D.STUDY_MODES) if (m.key === key) return m;
        return D.STUDY_MODES[2];
    }

    /** 已经解锁过的学习模式（存在 study.unlocked 里，解锁后永不回锁）。
     *  解锁条件 = data.js STUDY_MODES 里的 unlock_stress（压力达到就永久解锁）。 */
    // ★ 学习模式解锁：达到 unlock_stress 就永久解锁（未解锁的不显示）
    function unlocked_modes() {
        const p = player();
        const st = p.study;
        if (!st) return [];
        if (!Array.isArray(st.unlocked)) st.unlocked = [];
        const stress = get("stress");
        for (const m of (D.STUDY_MODES || [])) {
            if (stress >= (m.unlock_stress || 0) && st.unlocked.indexOf(m.key) < 0) st.unlocked.push(m.key);
        }
        return st.unlocked;
    }

    /** 当前可用的学习模式列表（按压力门槛）。摆烂达到 90 时会被强制进入。
     *  这条规则本身是“规则”，不是数值，所以先写实；
     *  以后要改门槛，改 data.js 里的 STUDY_MODES。 */
    function available_modes() {
        const stress = get("stress");
        return D.STUDY_MODES.filter(m => stress >= (m.unlock_stress || 0));
    }

    /** 当前实际生效的学习模式（摆烂会强制覆盖）。
     *  TODO: 疯狂学习锁压力/情绪等特殊效果在 tick 里处理。 */
    function effective_mode() {
        const stress = get("stress");
        const want = mode_by_key(player().study.mode);
        if (stress >= 90) return mode_by_key("slack");   // 压力 ≥90 强制摆烂
        // 解锁是永久的：只要曾经达到过解锁压力（unlocked_modes 记着），现在就能用
        if (want && unlocked_modes().indexOf(want.key) >= 0) return want;
        return mode_by_key("normal");
    }

    // ============================================================
    // 状态标签
    // ============================================================
    // 评级从低到高，用下标比较大小（内卷三档看的就是这个）
    const GRADE_RANK = {
        "F": 0, "D-": 1, "D": 2, "D+": 3, "C-": 4, "C": 5, "C+": 6,
        "B-": 7, "B": 8, "B+": 9, "A-": 10, "A": 11, "A+": 12,
    };

    /** 当前正在练的课大致处于哪一档评级。没有选中课程时返回 -1。
     *  正在练的课看等级（实时），没有等级信息才退回成绩记录。 */
    function current_course_rank() {
        const p = player();
        const name = p.course && p.course.selected;
        if (!name) return -1;
        if (U.course_list && U.course_progress && U.grade_of_course) {
            try {
                const c = U.course_list().find(x => x.name === name);
                if (c) {
                    const r = U.grade_of_course(c, U.course_progress(c).lv).name;
                    if (GRADE_RANK[r] != null) return GRADE_RANK[r];
                }
            } catch (err) { /* 忽略：只影响展示 */ }
        }
        const rec = p.record && p.record[name];
        if (rec && rec.grade && GRADE_RANK[rec.grade] != null) return GRADE_RANK[rec.grade];
        return -1;
    }

    /** 现在的星期几（0=周日）。日期来自游戏内时间，不影响玩家的本地时区。 */
    function weekday_now() {
        const p = player();
        if (!U.minutes_to_calendar || !p.time) return -1;
        const cal = U.minutes_to_calendar(p.time.cur);
        const t = Date.UTC(cal.y, cal.m - 1, cal.d);
        return new Date(t).getUTCDay();
    }

    /** 同一个 slot 只留等级最高的那一个，然后按 order 从上到下排序。
     *  这样“内卷”升级成“严重内卷/疯狂内卷”时，是在原来那一行原地替换。 */
    function resolve_status(ids) {
        const by_slot = Object.create(null);
        for (const id of ids) {
            const def = D.STATUS_DEFS.find(s => s.id === id);
            if (!def) continue;
            const cur = by_slot[def.slot];
            if (!cur || (def.level || 0) > (cur.level || 0)) by_slot[def.slot] = def;
        }
        return Object.keys(by_slot)
            .map(k => by_slot[k])
            .sort((a, b) => (a.order - b.order) || ((b.level || 0) - (a.level || 0)))
            .map(d => d.id);
    }

    /** 返回当前应该显示的状态 id 列表（如 ["serious","workday"]）。
     *  判定：学习模式 -> 认真/摸鱼/严肃/魔怔；当前课评级 -> 内卷三档；
     *        游戏内日期 -> 工作日/休息日。 */
    // ★ 状态判定规则：什么条件出什么状态（新增状态也要在 status_list 里加一行）
    function status_list() {
        const p = player();
        const ids = [];

        const sz = (D.sanity_zone) ? D.sanity_zone(get("sanity")) : null;
        const mz = mood_now();

        // 0. solo 状态：互相不清空，但会把所有非 solo 状态顶掉
        //    （崩溃 / 昏迷 / 稳定度 <2 的乱码 都是 solo）
        const soloIds = [];
        if (mz && (mz.solo || mz.id === "break")) soloIds.push("mood_break");
        if (sz && sz.solo) soloIds.push(sz.status);
        if (p.coma && (p.coma.timer > 0 || p.coma.asleep)) soloIds.push("coma");
        if (soloIds.length) return resolve_status(soloIds);

        // 1. 精神稳定度分段：一般和别的状态并存（恍惚 + 困倦 会同时显示）
        if (sz) ids.push(sz.status);

        // 1b. 情绪分段（开心/兴奋/沮丧/抑郁……）
        if (mz && mz.status) ids.push(mz.status);

        // 1b. 学习状态：在学就按模式出；压力≥90 被强制摆烂时，即使没在学也要显示“摆烂”
        const em = effective_mode();
        if (p.study && p.study.active) {
            const key = em.key;
            if (key === "slack") ids.push("slack");
            else if (key === "easy") ids.push("slacking");
            else if (key === "deep") ids.push("stern");
            else if (key === "crazy") ids.push("mad");
            else ids.push("serious");
        } else if (em && em.forced) {
            ids.push("slack");
        }

        // 2. 内卷三档：必须正在学习，且正在练的这门课达到了对应评级
        //    （同时满足时由 resolve_status 留最高的一档）
        const rank = (p.study && p.study.active) ? current_course_rank() : -1;
        if (rank >= GRADE_RANK["A-"]) ids.push("inv_a");
        if (rank >= GRADE_RANK["A"]) ids.push("inv_s");
        if (rank >= GRADE_RANK["A+"]) ids.push("inv_ss");

        // 2b. 精力四档：只看数值，不管在不在学习
        const en = get("energy");
        if (en <= 15) ids.push("delirium");
        else if (en <= 30) ids.push("exhausted");
        else if (en <= 40) ids.push("drowsy");
        else if (en <= 55) ids.push("tired");

        // 2c. 压力四档（50 以下没有状态）
        // 2d. 健康三档：虚弱 / 严重虚弱 / 衰竭（只影响精力恢复）
        const hp = get("health");
        if (hp < TU.health_fail) ids.push("weak_fail");
        else if (hp < TU.health_bad) ids.push("weak_bad");
        else if (hp < TU.health_weak) ids.push("weak");

        // 2e. 内驱力三档：懈怠 / 消沉 / 麻木（低于 40 才出现）
        const dz = drive_zone_now();
        if (dz.status) ids.push(dz.status);

        const z = stress_zone();
        if (z.id) ids.push(z.id);

        // 3. 星期
        const dow = weekday_now();
        if (dow >= 0) ids.push(dow === 0 || dow === 6 ? "weekend" : "workday");

        return resolve_status(ids);
    }

// ── 渲染 ──
    let built = false;

    function fmt(v) {
        // 数值一律显示整数（小数只影响内部计算）
        if (U.format_int) return U.format_int(v);
        if (U.format_number) return U.format_number(Math.round(v));
        return String(Math.round(v));
    }

    function rate_text(key) {
        // 资源栏数值下面的小字：只有科气值有“每天净变化”
        if (key !== "kq") return "";
        if (!U.kq_rate_of) return "";
        try {
            const c = U.course_list ? U.course_list().find(x => x.name === (player().course || {}).selected) : null;
            const gain = U.kq_rate_of(c) * ((D.RULES && D.RULES.hoursPerDay) || 24);   // 只算当前这门课的产出
            const cost = U.kq_cost_per_day ? U.kq_cost_per_day() : 0;    // 住宿 + 伙食
            const net = gain - cost;
            const sign = net >= 0 ? "+" : "−";
            return sign + Math.abs(Math.round(net)) + " / 天";
        } catch (e) {
            return "";
        }
    }

    function build_resource_rows() {
        const box = document.getElementById("resource_rows");
        if (!box) return;
        box.innerHTML = "";
        for (const r of D.RESOURCES) {
            if (r.hidden) continue;
            const row = document.createElement("div");
            row.className = "res_row res_" + r.color;
            row.title = r.desc || "";
            row.dataset.key = r.key;

            const name = document.createElement("span");
            name.className = "res_name";
            name.textContent = r.name;

            const value = document.createElement("span");
            value.className = "res_value";
            value.id = "res_value_" + r.key;

            const rate = document.createElement("span");
            rate.className = "res_rate";
            rate.id = "res_rate_" + r.key;

            row.appendChild(name);
            row.appendChild(value);
            row.appendChild(rate);
            box.appendChild(row);
        }
    }

    function build_status_board() {
        const box = document.getElementById("status_board");
        if (!box) return;
        box.innerHTML = "";

        const head = document.createElement("div");
        head.className = "status_head";
        head.textContent = "状态";
        box.appendChild(head);

        const mode = document.createElement("div");
        mode.className = "status_mode";
        mode.id = "status_mode";
        box.appendChild(mode);

        const list = document.createElement("div");
        list.className = "status_list";
        list.id = "status_list";

        // 没有任何状态时用它占位；有状态时藏起来
        const empty = document.createElement("span");
        empty.className = "status_chip st_empty";
        empty.id = "status_empty";
        empty.textContent = "—";
        list.appendChild(empty);

        box.appendChild(list);
    }

    // 智力面板：数值 + 经验条（满一格 +1 智力）
    function build_intel_bar() {
        const host = document.getElementById("intel_panel");
        if (!host) return;
        host.innerHTML = ''
            + '<div class="intel_top">'
            + '  <span class="intel_name">智力</span>'
            + '  <span class="intel_value" id="intel_value">10</span>'
            + '</div>'
            + '<div class="intel_track"><div class="intel_fill" id="intel_fill"></div></div>'
            + '<div class="intel_sub" id="intel_sub">经验 0 / 10</div>';
        host.title = "学习会积累智力经验，满了智力 +1。";
    }

    function load() {
        build_resource_rows();
        build_intel_bar();
        build_status_board();
        built = true;
        render();
    }

    let last_render_ms = 0;
    function render(force) {
        if (!built) return;
        // ★ 资源栏与状态栏每 0.3 秒才刷新一次（force=true 立刻刷新）
        const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        if (!force && now - last_render_ms < 300) return;
        last_render_ms = now;
        for (const d of D.RESOURCES) {
            if (d.hidden) continue;
            const v = document.getElementById("res_value_" + d.key);
            if (v) v.textContent = fmt(get(d.key));
            const t = document.getElementById("res_rate_" + d.key);
            if (t) t.textContent = rate_text(d.key);
        }

        // 智力 + 经验条
        const iv = document.getElementById("intel_value");
        if (iv) iv.textContent = fmt(get("intellect"));
        const fill = document.getElementById("intel_fill");
        const sub = document.getElementById("intel_sub");
        if (fill || sub) {
            const need = intel_exp_need();
            const cur = Math.max(0, Number(player().intel_exp) || 0);
            const pct = need > 0 ? Math.min(100, cur / need * 100) : 0;
            if (fill) fill.style.width = pct.toFixed(1) + "%";
            if (sub) sub.textContent = "经验 " + fmt(cur) + " / " + fmt(need);
        }

        // 学习模式
        const modeEl = document.getElementById("status_mode");
        if (modeEl) {
            const m = effective_mode();
            const avail = available_modes().map(x => x.name).join(" / ");
            modeEl.textContent = "学习模式：" + (m ? m.name : "—");
            modeEl.title = "可用：" + (avail || "—") + "\n" + (m ? m.desc : "");
        }

        // 状态标签：一个状态一行，只写名字，鼠标悬停看描述
        const list = document.getElementById("status_list");
        if (list) {
            const ids = status_list();
            const sig = ids.join("|");
            if (list.dataset.sig !== sig) {
                list.dataset.sig = sig;
                sync_status_rows(ids);
            }
        }
    }

    const row_of_slot = Object.create(null);

    // ★ 4 级（红闪）状态的抖动节拍：必须与 style.css 里 st_shake / st_spike 的时长一致
    const SHAKE_MS = _T.shakeMs;

    // ★ 状态出现时，先留出空位多久再把文字淡进来（毫秒；消失后的收位延时见下面 380）
    const STATUS_BORN_MS = _T.statusBornMs;

    /** 让所有红色闪烁状态共用同一个时钟：
     *  后出现的红状态用负延时对齐到同一个 1.6s 网格，于是抖动和尖锥都和已有的同频。 */
    function sync_shake_phase(node) {
        if (!node || !node.classList) return;
        if (!node.classList.contains("st_lv4")) {
            node.style.removeProperty("--shk_delay");
            return;
        }
        const delay = -(performance.now() % SHAKE_MS);
        node.style.setProperty("--shk_delay", delay + "ms");
    }

    // 名字会变的状态（稳定度 <2 时那一行是随机乱码，每秒换一次）
    const DYNAMIC_NAMES = Object.create(null);

    function set_dynamic_status_name(id, name) {
        if (!id) return;
        DYNAMIC_NAMES[id] = name;
        const list = document.getElementById("status_list");
        if (!list) return;
        for (const child of list.children) {
            if (child.dataset && child.dataset.id === id) {
                const n = child.querySelector(".status_name");
                if (n) n.textContent = name;
            }
        }
    }

    function def_by_id(id) {
        const d = D.STATUS_DEFS.find(s => s.id === id);
        if (!d) return null;
        if (DYNAMIC_NAMES[id] != null) return Object.assign({}, d, { name: DYNAMIC_NAMES[id] });
        return d;
    }

    // ★ 状态台词：只要“目前正处于某个状态”，且最近 10 秒屏幕上没出现过任何文本，
    //   就从当前所有状态的文本集里随机挑一个播一句（每状态一套，见 data.js 的 TEXT.status_lines）
    const STATUS_TEXT_GAP = 10000;
    let last_status_text_id = "";
    function maybe_status_text() {
        if (!U.text || !U.text.pick_status) return;
        if (U.text.busy && U.text.busy()) return;                        // 正在播就别插队
        if (U.text.last_at && Date.now() - U.text.last_at() < STATUS_TEXT_GAP) return;
        const ids = status_list().filter(id => {
            const d = def_by_id(id);
            return d && d.slot !== "day";                                // 星期类不播
        });
        if (!ids.length) return;
        const pool = ids.length > 1 ? ids.filter(id => id !== last_status_text_id) : ids;
        const pickId = pool[Math.floor(Math.random() * pool.length)];
        last_status_text_id = pickId;
        const def = def_by_id(pickId);
        U.text.pick_status(pickId, { speaker: (def && def.name) || "" });
    }

    function sync_status_rows(ids) {
        const list = document.getElementById("status_list");
        if (!list) return;

        const want = Object.create(null);
        for (const id of ids) {
            const def = def_by_id(id);
            if (def) want[def.slot] = def;
        }

        // 1) 该消失的行：先淡出，动画走完再从 DOM 里摘掉
        for (const slot in row_of_slot) {
            if (want[slot]) continue;
            const rec = row_of_slot[slot];
            delete row_of_slot[slot];
            if (rec.timer) clearTimeout(rec.timer);
            rec.node.classList.remove("on");
            rec.node.dataset.leaving = "1";
            const node = rec.node;
            setTimeout(() => {
                if (node.parentNode) node.parentNode.removeChild(node);
            }, 200);
        }

        // 2) 该出现的行 / 同一个 slot 里换了档位
        for (const slot in want) {
            const def = want[slot];
            const rec = row_of_slot[slot];

            if (!rec) {
                // 同一 slot 刚淡出的旧行还在，先摘掉，避免出现两行
                const stale = list.querySelector('.status_row[data-slot="' + slot + '"][data-leaving="1"]');
                if (stale) stale.remove();

                const node = document.createElement("div");
                node.className = "status_row " + status_class(def);
                node.dataset.slot = slot;
                node.dataset.id = def.id;
                sync_shake_phase(node);

                const name = document.createElement("span");
                name.className = "status_name";
                name.textContent = def.name;
                node.appendChild(name);

                node.addEventListener("mouseenter", () => {
                    const cur = row_of_slot[slot];
                    show_status_tip(node, (cur && cur.def) || def);
                });
                node.addEventListener("mouseleave", hide_status_tip);

                insert_row_ordered(list, node, def);
                const born = { node, name, def, timer: 0 };
                row_of_slot[slot] = born;

                // 出现动画：先占住这一行的“空位”，稍等一下再淡入文字
                //（消失时是反过来：先淡出，过一会儿才把空位收掉）
                born.timer = setTimeout(() => {
                    born.timer = 0;
                    if (node.parentNode) node.classList.add("on");
                }, STATUS_BORN_MS);
                continue;
            }

            if (rec.def.id === def.id) { rec.def = def; continue; }

            // 原地升级：颜色靠 CSS transition 渐变，名字先淡掉再换字
            rec.def = def;
            rec.node.dataset.id = def.id;
            rec.node.classList.remove("st_good", "st_buff", "st_lv1", "st_lv2", "st_lv3", "st_lv4");
            rec.node.classList.add(status_class(def));
            sync_shake_phase(rec.node);
            if (rec.timer) clearTimeout(rec.timer);
            rec.name.style.opacity = "0";
            rec.timer = setTimeout(() => {
                rec.name.textContent = def.name;
                rec.name.style.opacity = "1";
                rec.timer = 0;
            }, 150);
        }

        const empty = document.getElementById("status_empty");
        if (empty) empty.hidden = Object.keys(want).length > 0;
    }

    // 按 order 升序、同 order 时等级高的在前，插到正确位置
    function insert_row_ordered(list, node, def) {
        let before = null;
        for (const child of list.children) {
            if (!child.classList || !child.classList.contains("status_row")) continue;
            if (child.dataset.leaving === "1") continue;
            const d = def_by_id(child.dataset.id);
            if (!d) continue;
            if (d.order > def.order ||
                (d.order === def.order && (d.level || 0) < (def.level || 0))) {
                before = child;
                break;
            }
        }
        if (before) list.insertBefore(node, before);
        else list.appendChild(node);
    }

    function status_class(def) {
        if (def.kind === "buff") return "st_buff";
        if (def.kind === "good") return "st_good";
        return "st_lv" + Math.max(1, Math.min(4, def.level || 1));
    }

    // 状态描述提示框（跟随鼠标所在的那一行）
    let status_tip_el = null;

    function show_status_tip(row, def) {
        if (!status_tip_el) {
            status_tip_el = document.createElement("div");
            status_tip_el.id = "status_tip";
            status_tip_el.className = "status_tip_box";
            document.body.appendChild(status_tip_el);
        }
        status_tip_el.textContent = def.name + "\n" + (def.desc || "");
        status_tip_el.classList.add("on");

        const r = row.getBoundingClientRect();
        const t = status_tip_el.getBoundingClientRect();
        let left = r.left - t.width - 10;
        if (left < 8) left = r.right + 10;
        let top = r.top + r.height / 2 - t.height / 2;
        top = Math.max(8, Math.min(window.innerHeight - t.height - 8, top));
        status_tip_el.style.left = left + "px";
        status_tip_el.style.top = top + "px";
    }

    function hide_status_tip() {
        if (status_tip_el) status_tip_el.classList.remove("on");
    }

// ── 每帧入口（由 display.js 的 renderGame 调用；没有也不影响） ──
    let refuse_clock = 0;   // 累计到 1 秒才掷一次“拒绝学习”的概率
    /** ★ 空闲时按“学习流速”结算
     *  意图：空闲每现实秒的变化 = 每游戏小时的变化 × 学习时的每小时数（actionSpeed/60）
     *  这样发呆 1 秒与学习 1 秒对资源的“手感”一致，只是空闲没有产出。
     *  学习 / 睡觉冥想 时返回 1（它们本来就用 actionSpeed 推进游戏时间）。 */
    function idle_boost() {
        const p = player();
        if (p.study && p.study.active) return 1;
        if (p.rest && p.rest.active) return 1;
        const idleMin = _T.idleSpeed || 6;
        const actMin = _T.actionSpeed || 360;
        // ★ 空闲半速：学习流速的一半（360 → 180 分钟/秒 = 3 游戏小时/现实秒）
        return Math.max(1, (actMin / 2) / idleMin);
    }

    function tick(hours) {
        if (!(hours > 0)) return;
        const p = player();
        if (p.paused) return;
        // 睡觉/冥想期间由 courseview 的 rest_tick 接管资源，常规结算让路（时间仍在走）
        if (p.rest && p.rest.active) return;
        const dt = seconds_of(hours);
        if (!dt) return;                 // 流速为 0 时不做任何事

        // 压力 ≥90 强制摆烂：直接停下学习，否则会出现“状态是摆烂、人还在刷课”
        const fmd = effective_mode();
        if (fmd && fmd.forced && p.study && p.study.active) {
            p.study.active = false;
            if (U.text && D.TEXT && Array.isArray(D.TEXT.slack_kick) && D.TEXT.slack_kick.length) {
                const s = D.TEXT.slack_kick[Math.floor(Math.random() * D.TEXT.slack_kick.length)];
                U.text.say(s, { speaker: "" });
            }
        }

        // ★ 空闲时把“游戏小时”放大到学习流速，再交给各 delta
        const hres = hours * idle_boost();

        add("energy", energy_delta(hres), true);
        add("stress", stress_delta(hres), true);
        add("mood", mood_delta(hres), true);
        add("drive", drive_delta(hres), true);
        add("sanity", sanity_delta(hres), true);
        add("health", health_delta(hres), true);

        // 智力经验条（正=涨、负=流失；摆烂会让人越来越笨）
        const ie = intel_exp_delta(hres);
        if (ie > 0) gain_intel_exp(ie);
        else if (ie < 0) decay_intel_exp(-ie);

        // 限时效果（咖啡/褪黑素……）到期就摘掉
        expire_buffs();

        // 精力归零：进入 2 秒的昏迷倒计时，时间到了由 main.js 叫 courseview 强制睡觉
        //★ 精力降到 5 以下就开始昏迷倒计时（2 秒后强制睡过去）
        if (get("energy") <= COMA_ENERGY && p.coma && !p.coma.asleep && p.coma.timer <= 0) {
            p.coma.timer = 2;
            // 昏迷状态一挂上就闪红边（不等 2 秒后的黑屏）
            if (U.fx && U.fx.edge) U.fx.edge(true);
        }

        // ── 情绪后果 ──
        // 唯我独尊（>90）没有时间限制：进了就生效，情绪掉下来自然退出
        // 情绪太负：正在学习时每秒有概率停下
        if (is_studying()) {
            refuse_clock += dt;
            if (refuse_clock >= 1) {
                refuse_clock -= 1;
                const prob = refuse_prob();
                if (prob > 0 && Math.random() < prob) {
                    const group = (get("mood") > -50) ? D.TEXT.refuse1 : D.TEXT.refuse2;
                    if (U.text && Array.isArray(group) && group.length) {
                        const s = group[Math.floor(Math.random() * group.length)];
                        U.text.say(s, { speaker: "" });
                    }
                    if (U.courseview && U.courseview.set_studying) U.courseview.set_studying(false);
                    else if (p.study) p.study.active = false;
                }
            }
        } else {
            refuse_clock = 0;
        }

        // 情绪 < −90：崩溃剧情
        maybe_breakdown();

        // 稳定度太低：乱码 / 低语 / 结局
        sanity_consequences(dt);
        // 镜像翻转（稳定度 <=6 时按概率触发，与乱码独立）
        if (U.fx && U.fx.mirrorTick) U.fx.mirrorTick(dt);

        // 剧情：每满 1 秒检测一次触发条件（data.js 的 STORIES）
        if (U.story && U.story.tick) U.story.tick(dt);

        render();
        maybe_status_text();
        // 随机事件：学习时每秒掷一次（冷却在 story.js 里）
        if (U.story && U.story.event_tick) U.story.event_tick(dt);   // ★ 安静 10 秒才挑一句“当前状态”的台词
    }

    /** 休息 / 冥想：由 courseview 的循环按“现实秒”调用。
     *  kind = "rest"（睡觉，回精力）或 "meditate"（冥想，耗精力换压力）。 */
    function rest_tick(seconds, kind) {
        const p = player();
        if (!p.rest || !p.rest.active) return;
        // 入参是现实秒 → 换成游戏小时（资源速率统一按“每游戏小时”算）
        const spd = (p.time && p.time.spd) || 0;
        const hours = seconds * (spd > 0 ? spd : 60) / 60;
        if (kind === "meditate") {
            add("energy", -0.092 * hours, true);
            add("stress", -0.25 * hours, true);            // ★ 冥想降压力更快
            add("health", TU.health_sleep * hours, true);
            if (get("energy") <= 5) end_rest();
        } else {
            // 睡觉：精力恢复受健康影响（虚弱 ×0.7 / 严重虚弱 ×0.4 / 衰竭 ×0.1），住得越好、睡眠质量越好恢复越快
            add("energy", 0.42 * hours * health_energy_k() * (dorm_def().rest || 1) * upgrade_mul("rest"), true);
            add("stress", -0.083 * hours, true);
            add("sanity", (TU.sanity_sleep || 0.0015) * hours, true);
            add("health", TU.health_sleep * hours, true);
        }
        render();
    }

    function end_rest() {
        const p = player();
        if (p.rest) { p.rest.active = false; p.rest.kind = ""; }
    }

    /** 睡醒：清掉昏迷、恢复运行。 */
    function wake_up() {
        const p = player();
        end_rest();
        if (p.coma) { p.coma.asleep = false; p.coma.timer = 0; }
        p.paused = false;
    }

    U.stats = {
        TICK_HOURS,
        // 读写
        get, set, add, clamp_resources,
        // 计算（每现实秒 → 用 *_delta(hours) 取一段时长）
        efficiency, intel_need, intel_edge, intel_factor, intel_stress_factor,
        energy_factor, energy_slow, stress_zone,
        drive_stress_k, drive_energy_k, health_energy_k,
        energy_delta, stress_delta, mood_delta, sanity_delta,
        drive_delta, health_delta,
        exp_delta, intellect_delta, intel_exp_delta, decay_intel_exp, kq_delta, energy_recover,
        intel_exp_need, gain_intel_exp,
        seconds_of, idle_boost, is_studying, course_now, mode_field,
        dorm_def, food_def, tier_def,
        // 情绪 / 精神稳定度
        mood_now, mood_eff, mood_energy_k, mood_intel_k, mood_stress_k,
        mood_drive_rate, mood_mood_rate, sanity_rate,
        refuse_prob, can_study,
        reset_effect_state,
        // 模式与状态
        available_modes, unlocked_modes, effective_mode, status_list,
        // 难度 / 升级 / 限时效果 / 休息
        diff, upgrade_lv, upgrade_mul, buff_mul, energy_max,
        rest_tick, end_rest, wake_up, expire_buffs, buff_list,
        exp_mult: () => upgrade_mul("exp") * buff_mul("exp"),
        // 渲染
        load, render, tick,
    };
})();
