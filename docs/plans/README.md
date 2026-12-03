# 玩法设计与验收索引

每把武器、每类敌人、每个关卡只有一份主 Markdown 文档。该对象的当前方案、临时参数、表现与素材规格、交互、实现状态、验收 case、证据和历史迭代均维护在同一文件；历史内容明确标为废弃，不能覆盖当前规则或充当新版通过记录。暂未实现的对象也遵循此规则。

## 游戏背景与共同设计依据

[游戏方向](game-direction.md)定义国内职场下班前被打断的背景、准时下班目标，以及人物、武器、关卡和各阶段的设计考量。新增或迭代对象先阅读，并在对应主文档回答其中的共同检查项。

## 武器

| ID | 唯一方案文档 |
| --- | --- |
| stapler | [订书机](weapons/stapler.md) |
| projector | [投影仪](weapons/projector.md) |
| messageStorm | [消息风暴](weapons/message-storm.md) |
| paperclip | [回形针弹射器](weapons/paperclip.md) |
| stampCannon | [公章炮](weapons/stamp-cannon.md) |
| shredder | [碎纸机](weapons/shredder.md) |
| coffeeMachine | [咖啡机](weapons/coffee-machine.md) |

## 敌人

| ID | 唯一方案文档 |
| --- | --- |
| office-worker | [普通员工](enemies/office-worker.md) |
| blame-shifter | [甩锅侠](enemies/blame-shifter.md) |
| meeting-caller | [拉会王](enemies/meeting-caller.md) |
| progress-chaser | [进度追问王](enemies/progress-chaser.md) |

## 关卡

| ID | 唯一方案文档 |
| --- | --- |
| level-one | [第一关：下班前的第一课](levels/level-one.md) |
| level-two | [第二关：散会后的走廊](levels/level-two.md) |
| level-three | [第三关：下班前再确认一下](levels/level-three.md) |
| level-four | [第四关：咖啡间拐角](levels/level-four.md) |
| office-demo | [演示关：办公室准时下班](levels/office-demo.md) |

## 共用规则与专题

- [跨关卡对象规格与数值规范](../standards/level-object-consistency.md)

- [索敌、障碍物、升级与拆除](targeting-and-obstacles.md)
- [共用武器美术规范](weapon-art.md)
- [共用受击规则](combat-hit-reactions.md)
- [武器选中按钮布局验收](weapon-selection-ui.md)

共用规则只写跨对象约定，专属机制和数值放回对应主文档。关卡文档负责地图、出场组合与节奏，引用敌人和武器文档，不重复维护其完整属性表。素材目录 README 只作入口；不在美术目录另写一版方案。不为同一对象另建历史、方案 v2 或验收 MD；图片、日志和自动测试可保留为证据并从主文档链接。

文档归并不改变玩法，不升级历史验收状态。后续浏览器开发验证聚焦手机横屏，H5 与微信发布状态分别记录。
