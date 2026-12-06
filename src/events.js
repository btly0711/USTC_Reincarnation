// 本文件由 .chatecnu-work/tools/txt2events.js 从「剧情_示例.txt」自动生成，不要手改。
// 改剧情：编辑 剧情_示例.txt，然后在项目根目录跑
//   node .chatecnu-work/tools/txt2events.js
(function () {
    window.USTC_EVENTS = [
        {
            "id": "ev3",
            "name": "图书馆有人占座",
            "title": "图书馆有人占座",
            "trigger": {
                "on": "study",
                "cooldown": 200,
                "per_second": 0.003,
                "level_up": 0.03
            },
            "lines": [
                "你正在图书馆里查找资料，",
                "当你你抱着参考书回到座位时，",
                "发现原本你的位置上放着一本摊开的笔记本",
                "你站了一会，决定......"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "挪开坐下"
                },
                {
                    "id": "B",
                    "text": "换一层楼找",
                    "cost": {
                        "energy": 10
                    }
                }
            ],
            "outcomes": {
                "A": [
                    [
                        65,
                        "a"
                    ],
                    [
                        35,
                        "b"
                    ]
                ],
                "B": [
                    [
                        80,
                        "b"
                    ],
                    [
                        20,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 10,
                            "stress": -6
                        }
                    },
                    {
                        "lv_progress": 0.4
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 12,
                            "energy": -5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你坐下，翻开书，继续投入学习",
                "A_bad": "那人回来了，你们对视一眼，你只好起身",
                "B": "你在楼上找到一个更安静的角落",
                "B_bad": "整栋楼都没有空位，你抱着书回了宿舍"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ]
            }
        },
        {
            "id": "ev4",
            "name": "室友深夜在打游戏",
            "title": "室友深夜在打游戏",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.005
            },
            "lines": [
                "已经是{a}了，室友的键盘声还没停",
                "“再一把，就一把。”他说",
                "你翻了个身，决定......"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "戴上耳机继续睡"
                },
                {
                    "id": "B",
                    "text": "提醒他小声点"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        70,
                        "a"
                    ],
                    [
                        30,
                        "b"
                    ]
                ],
                "B": [
                    [
                        50,
                        "b"
                    ],
                    [
                        50,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": 8,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -10,
                            "mood": -8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": -18,
                            "mood": -12,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "白噪音盖过了键盘声，你慢慢睡着了",
                "A_bad": "戴上耳机也没用，那声音一直响到天亮",
                "B": "他“哦”了一声，把声音关小了一半",
                "B_bad": "他嘴上答应，手上没停"
            },
            "variants": [
                {
                    "a": "十二点"
                },
                {
                    "a": "两点"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ]
            }
        },
        {
            "id": "ev5",
            "name": "导师突然找你谈话",
            "title": "导师突然找你谈话",
            "trigger": {
                "on": "study",
                "cooldown": 180,
                "level_up": 0.06
            },
            "lines": [
                "你收到一条消息：“有空来我办公室一趟。”",
                "导师抬头看你，桌上摊着你的作业"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "如实说"
                },
                {
                    "id": "B",
                    "text": "报喜不报忧"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        55,
                        "a"
                    ],
                    [
                        45,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "b"
                    ],
                    [
                        30,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "drive": 12,
                            "intellect": 1,
                            "mood": 8
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 12
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "drive": -15,
                            "stress": 18
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "他点了点头，说了句“还行，继续”",
                "A_bad": "他没说什么，你出门时后背是湿的",
                "B": "他笑了笑，没戳穿你",
                "B_bad": "他看了你两秒，把材料合上了"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ]
            }
        },
        {
            "id": "ev6",
            "name": "班级群里的组队作业",
            "title": "班级群里的组队作业",
            "trigger": {
                "on": "study",
                "cooldown": 180,
                "per_second": 0.003,
                "level_up": 0.04
            },
            "lines": [
                "群里弹出一条消息：“这次作业谁牵头？”",
                "过了十分钟，还是没有人回"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "我来吧",
                    "cost": {
                        "energy": 20
                    }
                },
                {
                    "id": "B",
                    "text": "等别人先动"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        50,
                        "c"
                    ],
                    [
                        50,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "drive": 15,
                            "stress": -10
                        }
                    },
                    {
                        "lv_progress": 0.5
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -12,
                            "stress": 15
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 6,
                            "drive": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你把框架列出来，他们一个个跟上了",
                "A_bad": "七个人，最后还是你一个人做完的",
                "B": "有人接了手，你松了一口气",
                "B_bad": "第二天早上，作业页面依旧空着"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev7",
            "name": "凌晨的便利店",
            "title": "凌晨的便利店",
            "trigger": {
                "on": "study",
                "cooldown": 180,
                "per_second": 0.006,
                "cond": {
                    "stress_min": 60
                }
            },
            "lines": [
                "凌晨{a}，你从宿舍楼里走出来",
                "便利店的灯白得有点刺眼"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "买点热的",
                    "cost": {
                        "kq": 30
                    }
                },
                {
                    "id": "B",
                    "text": "只是走走"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        70,
                        "a"
                    ],
                    [
                        30,
                        "b"
                    ]
                ],
                "B": [
                    [
                        60,
                        "c"
                    ],
                    [
                        40,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": 18,
                            "mood": 12,
                            "stress": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": 10,
                            "health": -10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 8,
                            "stress": -12
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -15,
                            "stress": 20,
                            "health": -10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你捧着一碗热的，觉得今晚好像还能撑过去",
                "A_bad": "吃到一半你开始反胃，剩下的扔掉了",
                "B": "你绕着操场走了一圈，回来时心里松了点",
                "B_bad": "你走回宿舍，发现什么也没变"
            },
            "variants": [
                {
                    "a": "一点"
                },
                {
                    "a": "三点"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev8",
            "name": "成绩出来了",
            "title": "成绩出来了",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "level_up": 0.08
            },
            "lines": [
                "群里有人发了一张成绩截图",
                "你往上划了很久才看到自己的名字",
                "你强行移开视线，盯向窗外的树"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "仔细看看"
                },
                {
                    "id": "B",
                    "text": "算了，等出分"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        45,
                        "a"
                    ],
                    [
                        55,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 20,
                            "drive": 10,
                            "stress": -8
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -15,
                            "stress": 12
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5,
                            "stress": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 10,
                            "drive": -5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "比你想的好，你甚至有点想发条动态",
                "A_bad": "你把页面关掉了，决定先不看",
                "B": "你决定等正式通知，反正结果不会变",
                "B_bad": "那晚你在床上翻了很久"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev9",
            "name": "校园卡丢了",
            "title": "校园卡丢了",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "你摸遍了每个口袋，都没有摸到校园卡",
                "最后一次见它是在食堂窗口",
                "你有些烦躁"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去挂失补办",
                    "cost": {
                        "kq": 50
                    }
                },
                {
                    "id": "B",
                    "text": "先找一圈",
                    "cost": {
                        "energy": 15
                    }
                }
            ],
            "outcomes": {
                "A": [
                    [
                        75,
                        "a"
                    ],
                    [
                        25,
                        "c"
                    ]
                ],
                "B": [
                    [
                        50,
                        "b"
                    ],
                    [
                        50,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "kq": -30,
                            "mood": -5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -15,
                            "mood": 6
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "kq": -15,
                            "mood": -10,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "三天后你拿到了新卡，旧卡再也没出现过",
                "A_bad": "补办窗口排了很长的队，你站了四十分钟",
                "B": "它卡在食堂的椅缝里，被人捡到了",
                "B_bad": "你翻遍了整层楼，最后是室友在洗衣机里找到的"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ]
            }
        },
        {
            "id": "ev10",
            "name": "体测通知",
            "title": "体测通知",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "level_up": 0.05
            },
            "lines": [
                "体育委员把体测通知发到群里",
                "长跑、引体、立定跳远，一个都跑不掉",
                "你看了看自己最近的作息"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "提前练两周",
                    "cost": {
                        "energy": 25
                    }
                },
                {
                    "id": "B",
                    "text": "临时抱佛脚",
                    "cost": {
                        "energy": 10
                    }
                },
                {
                    "id": "C",
                    "text": "听天由命"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        65,
                        "a"
                    ],
                    [
                        35,
                        "c"
                    ]
                ],
                "B": [
                    [
                        50,
                        "b"
                    ],
                    [
                        50,
                        "c"
                    ]
                ],
                "C": [
                    [
                        30,
                        "b"
                    ],
                    [
                        70,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "health": 10,
                            "mood": 12,
                            "drive": 8,
                            "stress": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -10,
                            "stress": 5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "health": -15,
                            "mood": -10,
                            "stress": 15
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你瘦了一圈，跑完那天下雨了",
                "A_bad": "练到最后你还是拉不上去那一下",
                "B": "测完你在操场边躺了很久，但过了",
                "B_bad": "测完你在操场边躺了很久",
                "C": "你什么都没准备，每一项居然都刚过线",
                "C_bad": "名单上你的名字后面多了两个字：补测"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ],
                "C": [
                    "b"
                ]
            }
        },
        {
            "id": "ev11",
            "name": "半夜的低语",
            "title": "半夜的低语",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.003,
                "cond": {
                    "sanity_max": 6
                }
            },
            "lines": [
                "走廊里有拖东西的声音",
                "你屏住呼吸",
                "声音停在门口"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "不管它，继续睡",
                    "cost": {
                        "energy": 5
                    }
                },
                {
                    "id": "B",
                    "text": "开灯看看"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        40,
                        "b"
                    ],
                    [
                        60,
                        "c"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "sanity": 1,
                            "stress": -5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "sanity": -0.5,
                            "energy": -8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "sanity": -1,
                            "stress": 10,
                            "mood": -10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "不知道过了多久，你睡着了",
                "A_bad": "那一夜很长，你几乎没合眼",
                "B": "什么都没有。你把灯关掉的时候手有点抖",
                "B_bad": "灯亮着，门外什么也没有，但你再也没敢关灯"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "b"
                ]
            }
        },
        {
            "id": "ev15",
            "name": "笔记被借走",
            "title": "笔记被借走",
            "trigger": {
                "on": "study",
                "cooldown": 200,
                "per_second": 0.003
            },
            "lines": [
                "室友凑过来：“你那本笔记借我抄一下，明天还。”",
                "他手上拿着你的笔记本"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "借给他"
                },
                {
                    "id": "B",
                    "text": "说自己还要用"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        65,
                        "a"
                    ],
                    [
                        35,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 8,
                            "drive": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -10
                        }
                    },
                    {
                        "lv_progress": -0.1
                    }
                ],
                "c": [
                    {
                        "add": {
                            "stress": 6
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "drive": -5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "第二天他连咖啡一起还了回来",
                "A_bad": "还回来的时候少了两页，边角还卷了",
                "B": "他说“行吧”，没有再提",
                "B_bad": "之后他很少再跟你说话"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev16",
            "name": "突然想通一题",
            "title": "突然想通一题",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.0025
            },
            "lines": [
                "这道题你卡了半个小时",
                "笔尖停在最后一步"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "再试一次"
                },
                {
                    "id": "B",
                    "text": "合上书，明天再说"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        55,
                        "a"
                    ],
                    [
                        45,
                        "b"
                    ]
                ],
                "B": [
                    [
                        60,
                        "c"
                    ],
                    [
                        40,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "intellect": 1,
                            "mood": 12
                        }
                    },
                    {
                        "lv_progress": 0.6
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5,
                            "stress": -8
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "最后一步突然通了，你在纸上写了个“对”",
                "A_bad": "你在同一个地方又卡了半小时",
                "B": "睡了一觉，第二天十分钟就做出来了",
                "B_bad": "第二天你已经忘了自己想到哪一步"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev17",
            "name": "考试前夜停电",
            "title": "考试前夜停电",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.003,
                "cond": {
                    "exam_month": true
                }
            },
            "lines": [
                "宿舍的灯“啪”地灭了",
                "手机电量 {a}"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "用手机手电筒再看一会",
                    "cost": {
                        "energy": 10
                    }
                },
                {
                    "id": "B",
                    "text": "直接睡，明天早起"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        40,
                        "a"
                    ],
                    [
                        60,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -10
                        }
                    },
                    {
                        "lv_progress": 0.5
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -20,
                            "mood": -10,
                            "health": -5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 10,
                            "mood": 8
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -5,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你借着手电筒的光把那章看完了",
                "A_bad": "看到一半手机黑了，你在黑暗里坐了很久",
                "B": "第二天你五点就醒了，脑子很清楚",
                "B_bad": "你翻来覆去到两点，最后什么也没看进去"
            },
            "variants": [
                {
                    "a": "还剩 12%"
                },
                {
                    "a": "还剩 3%"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev18",
            "name": "选修课太水",
            "title": "选修课太水",
            "trigger": {
                "on": "study",
                "cooldown": 260,
                "per_second": 0.0025
            },
            "lines": [
                "老师在讲台上念了四十分钟 PPT",
                "下面已经睡了三分之一"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "继续听"
                },
                {
                    "id": "B",
                    "text": "低头干自己的事"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        70,
                        "a"
                    ],
                    [
                        30,
                        "b"
                    ]
                ],
                "B": [
                    [
                        50,
                        "c"
                    ],
                    [
                        50,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 5
                        }
                    },
                    {
                        "lv_progress": 0.06
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5
                        }
                    },
                    {
                        "lv_progress": 0.3
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 10,
                            "drive": -5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "课虽然水，但你还是记下了几个有用的点",
                "A_bad": "这四十分钟你什么也没记住，还困得不行",
                "B": "你在下面把另一门的作业写完了",
                "B_bad": "手机越刷越烦，下课铃响的时候你愣了一下"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev19",
            "name": "实验课炸了",
            "title": "实验课炸了",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002,
                "cond": {
                    "course_kw": "实验"
                }
            },
            "lines": [
                "化学课上，你正在做实验",
                "移液管里的液体没有按预期变色",
                "旁边的同学“嘶”了一声"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "重做一遍",
                    "cost": {
                        "energy": 20
                    }
                },
                {
                    "id": "B",
                    "text": "先记下现象"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        75,
                        "c"
                    ],
                    [
                        25,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "intellect": 1
                        }
                    },
                    {
                        "lv_progress": 0.6
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -18,
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5
                        }
                    },
                    {
                        "lv_progress": 0.2
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "第二次终于变蓝了，你在报告上写得很痛快",
                "A_bad": "第二次和第一次一样，只能把两个结果都写进去",
                "B": "老师路过看了一眼，说“现象记清楚就行”",
                "B_bad": "你才发现刚才那个现象，其实是加错了试剂"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev20",
            "name": "通宵后第一节课",
            "title": "通宵后第一节课",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.004,
                "cond": {
                    "energy_max": 30
                }
            },
            "lines": [
                "第一节课的教室很暖",
                "你的眼皮越来越沉"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "撑着"
                },
                {
                    "id": "B",
                    "text": "趴十分钟"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        45,
                        "a"
                    ],
                    [
                        55,
                        "b"
                    ]
                ],
                "B": [
                    [
                        60,
                        "c"
                    ],
                    [
                        40,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -10
                        }
                    },
                    {
                        "lv_progress": 0.08
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -12,
                            "stress": 12,
                            "mood": -5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 12
                        }
                    },
                    {
                        "lv_progress": -0.05
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你掐了自己一把，撑到了下课",
                "A_bad": "你在老师讲到一半时睡着了，笔记断了一大截",
                "B": "十分钟后你清醒多了，剩下半节课全听进去了",
                "B_bad": "你醒来的时候，教室里已经没什么人了"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev21",
            "name": "宿舍跳闸",
            "title": "宿舍跳闸",
            "trigger": {
                "on": "study",
                "cooldown": 280,
                "per_second": 0.0025
            },
            "lines": [
                "宿舍的灯闪了两下，全灭了",
                "走廊里有人在喊“是不是又跳了”"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "下去找宿管"
                },
                {
                    "id": "B",
                    "text": "等别人修"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        80,
                        "a"
                    ],
                    [
                        20,
                        "b"
                    ]
                ],
                "B": [
                    [
                        40,
                        "c"
                    ],
                    [
                        60,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -6,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -12,
                            "mood": -8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -15,
                            "stress": 12,
                            "health": -8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "宿管按了电闸，灯又亮了起来",
                "A_bad": "宿管说整栋楼都跳了，要等一会儿",
                "B": "过了一会儿楼上有人修好了",
                "B_bad": "你在黑暗里坐了一个小时，手机也快没电了"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev22",
            "name": "食堂阿姨手抖",
            "title": "食堂阿姨手抖",
            "trigger": {
                "on": "study",
                "cooldown": 200,
                "per_second": 0.003
            },
            "lines": [
                "你端着餐盘，看着窗口里那勺菜",
                "阿姨的手停了一下"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "笑着说“多给一点”"
                },
                {
                    "id": "B",
                    "text": "什么都不说"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        55,
                        "a"
                    ],
                    [
                        45,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": 8,
                            "mood": 6
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -5,
                            "stress": 5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 5,
                            "mood": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "阿姨笑了一下，勺子里多了一半",
                "A_bad": "阿姨把勺子放下了，说“都这样”",
                "B": "你端着盘子走了，饭量刚好",
                "B_bad": "那勺子在边上抖得只剩一半"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev23",
            "name": "快递丢了",
            "title": "快递丢了",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "你去取快递，架子上的位置是空的",
                "手机里显示已签收"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "找驿站问",
                    "cost": {
                        "energy": 10
                    }
                },
                {
                    "id": "B",
                    "text": "先算了，再买一次",
                    "cost": {
                        "kq": 20
                    }
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        75,
                        "c"
                    ],
                    [
                        25,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 6,
                            "energy": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -12,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "kq": -20,
                            "mood": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "kq": -20,
                            "mood": -12,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "驿站在最里面的箱子里找到了你的包裹",
                "A_bad": "驿站说签收流程没问题，让你自己找商家",
                "B": "新的那件两天就到了，旧的就不管了",
                "B_bad": "新的那件也丢了，你决定先不买了"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev24",
            "name": "感冒了",
            "title": "感冒了",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "喉咙有点疼",
                "你摸了摸额头，烫的"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去校医院",
                    "cost": {
                        "kq": 20
                    }
                },
                {
                    "id": "B",
                    "text": "躺两天再说"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        80,
                        "a"
                    ],
                    [
                        20,
                        "b"
                    ]
                ],
                "B": [
                    [
                        45,
                        "c"
                    ],
                    [
                        55,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "kq": -20,
                            "health": 10,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "kq": -20,
                            "health": -6,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "health": 5,
                            "energy": -10
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "health": -15,
                            "mood": -10,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "医生开了点药，两天就好了",
                "A_bad": "排队排到你的时候，已经快下班了",
                "B": "你睡了两天，起来感觉好多了",
                "B_bad": "第三天烧得更厉害了，还是得去医院"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev25",
            "name": "室友生病",
            "title": "室友生病",
            "trigger": {
                "on": "study",
                "cooldown": 280,
                "per_second": 0.002
            },
            "lines": [
                "室友趴在桌上，脸很白",
                "他说没事，就是有点晕"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "陪他去校医院",
                    "cost": {
                        "energy": 15
                    }
                },
                {
                    "id": "B",
                    "text": "帮他倒杯热水"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        80,
                        "a"
                    ],
                    [
                        20,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -15,
                            "mood": 10,
                            "drive": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -18,
                            "mood": -5,
                            "stress": 6
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5,
                            "energy": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "他一路都在说麻烦你了，回来时还给你带了瓶水",
                "A_bad": "医院人很多，你们排到晚上才回来",
                "B": "他说了声谢谢，脸色好了一点",
                "B_bad": "热水放凉了，他也没动"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev26",
            "name": "热水停了",
            "title": "热水停了",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "晚上十一点，水龙头流出来的是凉的",
                "公告栏写着“供热管道检修”"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "现在洗个冷水澡",
                    "cost": {
                        "energy": 10
                    }
                },
                {
                    "id": "B",
                    "text": "等明天再说"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        45,
                        "a"
                    ],
                    [
                        55,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": 10,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "health": -15,
                            "mood": -8,
                            "stress": 5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -6,
                            "health": -8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你冲完出来，整个人清醒得像换了个人",
                "A_bad": "第二天你发烧了",
                "B": "第二天中午水就热了",
                "B_bad": "第二天还是凉的，你顶着油头去了教室"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev27",
            "name": "卫生检查",
            "title": "卫生检查",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "楼道里传来敲门声：“卫生检查。”",
                "地上的外卖盒 {a}"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "赶紧收拾",
                    "cost": {
                        "energy": 10
                    }
                },
                {
                    "id": "B",
                    "text": "装作没人在"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        85,
                        "a"
                    ],
                    [
                        15,
                        "b"
                    ]
                ],
                "B": [
                    [
                        45,
                        "c"
                    ],
                    [
                        55,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -10,
                            "mood": 6
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -10,
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 12
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "他们把表填完就走了，还说“你们宿舍挺干净”",
                "A_bad": "收拾到一半他们就进来了，还是被记了一笔",
                "B": "他们在门口站了一会，走了",
                "B_bad": "宿管有钥匙，进来之后把整层都通报了"
            },
            "variants": [
                {
                    "a": "还没扔"
                },
                {
                    "a": "已经堆了三个"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev28",
            "name": "社团招新",
            "title": "社团招新",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "百团大战，路两边全是展板",
                "有人往你手里塞了一张传单"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去填个名"
                },
                {
                    "id": "B",
                    "text": "摇手走开"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 10,
                            "drive": 8,
                            "stress": -6,
                            "energy": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -8,
                            "mood": -6,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -5,
                            "stress": 5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "第一次活动你就认识了几个人，之后每周都有得聊",
                "A_bad": "填完名之后再也没收到过消息",
                "B": "你在食堂吃得很安稳",
                "B_bad": "回去路上你有点后悔，又说不清在后悔什么"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev29",
            "name": "老乡聚会",
            "title": "老乡聚会",
            "trigger": {
                "on": "study",
                "cooldown": 320,
                "per_second": 0.0015
            },
            "lines": [
                "老乡群里说这周六聚一下",
                "地点定在校门口那家馆子"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去",
                    "cost": {
                        "kq": 15
                    }
                },
                {
                    "id": "B",
                    "text": "不去"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        75,
                        "a"
                    ],
                    [
                        25,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "kq": -15,
                            "mood": 15,
                            "drive": 6
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "kq": -15,
                            "mood": -8,
                            "health": 5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5,
                            "energy": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你吃了顿久违的家乡菜，散场时还有点不想走",
                "A_bad": "你喝多了，第二天什么都不记得，只记得头疼",
                "B": "你在宿舍睡了个好觉",
                "B_bad": "群里发了很多照片，你看了很久"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev30",
            "name": "被拉去聚餐",
            "title": "被拉去聚餐",
            "trigger": {
                "on": "study",
                "cooldown": 260,
                "per_second": 0.002
            },
            "lines": [
                "室友说：“走了走了，就差你一个。”",
                "桌上已经点了三四个菜"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去",
                    "cost": {
                        "kq": 40
                    }
                },
                {
                    "id": "B",
                    "text": "说自己要自习"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        80,
                        "a"
                    ],
                    [
                        20,
                        "b"
                    ]
                ],
                "B": [
                    [
                        55,
                        "c"
                    ],
                    [
                        45,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "kq": -40,
                            "mood": 12,
                            "drive": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "kq": -40,
                            "energy": 8,
                            "health": -5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": -5
                        }
                    },
                    {
                        "lv_progress": 0.1
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "这顿饭吃了两个小时，回去路上气氛很好",
                "A_bad": "回去的电梯里没人说话，你觉得自己白去了",
                "B": "那天晚上你把最难的一章看完了",
                "B_bad": "宿舍里空荡荡的，你开着书一个字也没看进去"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev31",
            "name": "和室友吵架",
            "title": "和室友吵架",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.003,
                "cond": {
                    "stress_min": 60
                }
            },
            "lines": [
                "你们因为一件小事吵起来了",
                "声音大到隔壁敲了墙"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "先低头"
                },
                {
                    "id": "B",
                    "text": "继续争"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        70,
                        "a"
                    ],
                    [
                        30,
                        "b"
                    ]
                ],
                "B": [
                    [
                        35,
                        "c"
                    ],
                    [
                        65,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 8,
                            "stress": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "drive": 5,
                            "mood": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -18,
                            "stress": 15,
                            "sanity": -6
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "第二天他主动给你带了饭，事情就算过去了",
                "A_bad": "他一句不吭，你们冷战了三天",
                "B": "吵完反而把话说清楚了",
                "B_bad": "你们之后谁都不理谁，宿舍安静得发闷"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev32",
            "name": "室友深夜emo",
            "title": "室友深夜emo",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "per_second": 0.002
            },
            "lines": [
                "凌晨，床那边传来很轻的抽泣声",
                "他没有开灯"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "问一句怎么了"
                },
                {
                    "id": "B",
                    "text": "假装没听见"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        50,
                        "c"
                    ],
                    [
                        50,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -8,
                            "mood": 12,
                            "drive": 8
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -10,
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 5,
                            "mood": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 10,
                            "sanity": -4
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "他说了很多，说完就睡了，第二天像没事人",
                "A_bad": "他说没事，然后就没再出声",
                "B": "第二天他自己好了，还跟你开玩笑",
                "B_bad": "那股低气压在宿舍里待了一个星期"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev33",
            "name": "学生会开会",
            "title": "学生会开会",
            "trigger": {
                "on": "study",
                "cooldown": 280,
                "per_second": 0.002
            },
            "lines": [
                "群通知：今晚八点开会，地点在活动中心",
                "会议议题有 {a} 项"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去，把事做完",
                    "cost": {
                        "energy": 20
                    }
                },
                {
                    "id": "B",
                    "text": "请个假"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        50,
                        "a"
                    ],
                    [
                        50,
                        "b"
                    ]
                ],
                "B": [
                    [
                        50,
                        "c"
                    ],
                    [
                        50,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -20,
                            "drive": 8,
                            "mood": 8
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -25,
                            "mood": -10,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 10,
                            "mood": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "会开得比想象中顺利，散会时还有人问你要不要一起走",
                "A_bad": "会开到十一点，最后什么都没定下来",
                "B": "你把那晚留给了自己，睡得很好",
                "B_bad": "第二天有人在群里点你名字，说昨晚缺人"
            },
            "variants": [
                {
                    "a": "十二"
                },
                {
                    "a": "三项"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev34",
            "name": "梦见考试",
            "title": "梦见考试",
            "trigger": {
                "on": "rest",
                "cooldown": 300,
                "per_second": 0.003
            },
            "lines": [
                "你在梦里走进了考场",
                "卷子上的题一道都看不懂"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "在梦里硬着头皮写"
                },
                {
                    "id": "B",
                    "text": "逼自己醒过来"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        40,
                        "a"
                    ],
                    [
                        60,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 5,
                            "drive": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -12,
                            "energy": -6,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 5,
                            "stress": -4
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8,
                            "sanity": -0.5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "醒来时你竟然有点感激，至少现在还会做这种梦",
                "A_bad": "醒来之后你缓了很久，手心还是湿的",
                "B": "你睁开眼，天刚亮，心里莫名踏实",
                "B_bad": "你醒了一下又睡回去，梦接着做"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev35",
            "name": "看到别人的朋友圈",
            "title": "看到别人的朋友圈",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.003
            },
            "lines": [
                "你刷到高中同学发的照片",
                "他站在实验室里，背景是某某大学的牌子"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "点个赞"
                },
                {
                    "id": "B",
                    "text": "锁屏"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 6,
                            "drive": 6
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -10,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 5,
                            "stress": -5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "drive": -8,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你点完赞才发现自己已经在想下一次该怎么写了",
                "A_bad": "他的回复很客气，你反而更不是滋味",
                "B": "你把手机放下，去洗了个脸",
                "B_bad": "锁屏之后你还是想了一会儿"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev36",
            "name": "奖学金公示",
            "title": "奖学金公示",
            "trigger": {
                "on": "study",
                "cooldown": 320,
                "per_second": 0.0015
            },
            "lines": [
                "学院楼下的公告栏贴了新名单",
                "你在上面找到了自己的名字"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "等公示结束"
                },
                {
                    "id": "B",
                    "text": "先去庆祝一下",
                    "cost": {
                        "kq": 15
                    }
                }
            ],
            "outcomes": {
                "A": [
                    [
                        30,
                        "a"
                    ],
                    [
                        70,
                        "b"
                    ]
                ],
                "B": [
                    [
                        80,
                        "c"
                    ],
                    [
                        20,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "kq": 300,
                            "mood": 10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "kq": 150,
                            "mood": -8,
                            "stress": 10
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "kq": -15,
                            "mood": 15,
                            "drive": 8
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "kq": -15,
                            "mood": 12
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "公示期结束，钱打到了卡上",
                "A_bad": "有人提了异议，你的名额被调成了二等",
                "B": "你请自己吃了顿好的，花得很值",
                "B_bad": "那晚你花了比预期多得多的钱"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev37",
            "name": "保研名单",
            "title": "保研名单",
            "trigger": {
                "on": "study",
                "cooldown": 300,
                "level_up": 0.04
            },
            "lines": [
                "群里在传推免名单",
                "你往下翻，手指停在半空"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "仔细看完整份"
                },
                {
                    "id": "B",
                    "text": "先不看，去操场走一圈"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        35,
                        "a"
                    ],
                    [
                        65,
                        "b"
                    ]
                ],
                "B": [
                    [
                        55,
                        "c"
                    ],
                    [
                        45,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "drive": 20,
                            "mood": 15,
                            "stress": -10
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "drive": -15,
                            "mood": -12,
                            "stress": 15
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "mood": 8,
                            "stress": -8
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你看到了自己想看到的三个字",
                "A_bad": "你把名单看了两遍，确认里面没有你",
                "B": "走完一圈你反而平静了，决定按自己的路走",
                "B_bad": "你在操场边坐了很久，什么也没想"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev38",
            "name": "秋招宣讲",
            "title": "秋招宣讲",
            "trigger": {
                "on": "study",
                "cooldown": 320,
                "per_second": 0.0015
            },
            "lines": [
                "报告厅里坐满了人，宣讲还没开始",
                "PPT 上写着“今年计划招聘 {a} 人”"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "留下听完并投简历",
                    "cost": {
                        "energy": 15
                    }
                },
                {
                    "id": "B",
                    "text": "听一半就走"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        55,
                        "a"
                    ],
                    [
                        45,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -15,
                            "drive": 10,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -15,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 8
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -5,
                            "stress": 8
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "面试约到了下周，你走出报告厅时觉得路很清楚",
                "A_bad": "HR 说今年名额满了，让你关注明年",
                "B": "你回去把那篇没写完的作业补上了",
                "B_bad": "走出去之后你又有点后悔"
            },
            "variants": [
                {
                    "a": "八十"
                },
                {
                    "a": "十二"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev39",
            "name": "校车挤不上",
            "title": "校车挤不上",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.0025
            },
            "lines": [
                "校车门口已经站了一圈人",
                "车门打开的时候队伍往前挤了一下"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "挤上去",
                    "cost": {
                        "energy": 8
                    }
                },
                {
                    "id": "B",
                    "text": "等下一班"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        70,
                        "c"
                    ],
                    [
                        30,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -8,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -12,
                            "mood": -10,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": -4,
                            "mood": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 12
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你抓着扶手一路晃到东区，刚好赶上",
                "A_bad": "挤上去之后你被夹在门口，到了站差点没下去",
                "B": "下一班人很少，你甚至坐到了位置",
                "B_bad": "下一班等了二十分钟，你迟到了"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev40",
            "name": "期末周图书馆闭馆",
            "title": "期末周图书馆闭馆",
            "trigger": {
                "on": "study",
                "cooldown": 240,
                "per_second": 0.003,
                "cond": {
                    "exam_month": true
                }
            },
            "lines": [
                "十点半，广播开始播闭馆提醒",
                "桌上还有半本书没看完"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "换个通宵自习室",
                    "cost": {
                        "energy": 15
                    }
                },
                {
                    "id": "B",
                    "text": "明天早点来"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        50,
                        "a"
                    ],
                    [
                        50,
                        "b"
                    ]
                ],
                "B": [
                    [
                        65,
                        "c"
                    ],
                    [
                        35,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -15
                        }
                    },
                    {
                        "lv_progress": 0.5
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -20,
                            "mood": -8,
                            "health": -5
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 10,
                            "mood": 6
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -6,
                            "stress": 10
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "通宵自习室人不多，你把那本书看完了",
                "A_bad": "自习室早就坐满了，你在走廊里坐到凌晨",
                "B": "第二天你起得比谁都早，位置还在",
                "B_bad": "第二天那个位置被别人占了，你只能去别的楼层"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev41",
            "name": "勤工助学",
            "title": "勤工助学",
            "trigger": {
                "on": "study",
                "cooldown": 320,
                "per_second": 0.0015
            },
            "lines": [
                "学工部招助理，一小时 {a} 科气",
                "工作内容是整理档案"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "去干两小时",
                    "cost": {
                        "energy": 20
                    }
                },
                {
                    "id": "B",
                    "text": "不去"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        75,
                        "a"
                    ],
                    [
                        25,
                        "b"
                    ]
                ],
                "B": [
                    [
                        60,
                        "c"
                    ],
                    [
                        40,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "energy": -20,
                            "kq": 80,
                            "mood": 5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "energy": -20,
                            "kq": 40,
                            "mood": -8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "energy": 5
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -5,
                            "stress": 5
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "两个小时很快就过去了，钱当场结清",
                "A_bad": "忙到一半被叫去搬东西，最后只算了一小时",
                "B": "你在宿舍睡了个下午觉",
                "B_bad": "月底看余额的时候你有点后悔"
            },
            "variants": [
                {
                    "a": "15"
                },
                {
                    "a": "22"
                }
            ],
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        },
        {
            "id": "ev42",
            "name": "退学的念头",
            "title": "退学的念头",
            "trigger": {
                "on": "study",
                "cooldown": 320,
                "per_second": 0.003,
                "cond": {
                    "stress_min": 75
                }
            },
            "lines": [
                "你打开电脑，搜索栏里是输入了一半的字",
                "“退学之后”"
            ],
            "choices": [
                {
                    "id": "A",
                    "text": "把网页关掉"
                },
                {
                    "id": "B",
                    "text": "继续往下看"
                }
            ],
            "outcomes": {
                "A": [
                    [
                        60,
                        "a"
                    ],
                    [
                        40,
                        "b"
                    ]
                ],
                "B": [
                    [
                        40,
                        "c"
                    ],
                    [
                        60,
                        "d"
                    ]
                ]
            },
            "effects": {
                "a": [
                    {
                        "add": {
                            "mood": 5,
                            "stress": -5
                        }
                    }
                ],
                "b": [
                    {
                        "add": {
                            "mood": -8,
                            "stress": 8
                        }
                    }
                ],
                "c": [
                    {
                        "add": {
                            "drive": 10,
                            "mood": 5,
                            "stress": -10
                        }
                    }
                ],
                "d": [
                    {
                        "add": {
                            "mood": -15,
                            "stress": 12,
                            "drive": -8,
                            "sanity": -1
                        }
                    }
                ]
            },
            "good": [
                "a",
                "b"
            ],
            "endings": {
                "A": "你关了电脑，去洗了把脸，回来继续写作业",
                "A_bad": "关掉之后你还是在想，一晚上没睡好",
                "B": "你看完那些帖子，反而觉得自己还能再撑一阵",
                "B_bad": "你看得越多越乱，第二天上课一直在走神"
            },
            "good_by": {
                "A": [
                    "a"
                ],
                "B": [
                    "c"
                ]
            }
        }
    ];
})();
