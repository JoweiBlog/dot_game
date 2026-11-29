# 首关美术资源

- `carpet/` 与 `lighting/` 存放织纹地毯和窗光。
- `road/` 存放方向箭头及炭灰路毯源纹理。Cocos 使用由关卡路线烘焙的连续道路。
- `props/` 存放入口和终点。`props-v4/` 存放绿植、花槽、会议桌和资料柜，`props-v5/` 存放单工位和双工位。
- `hud/`、`enemies/`、`weapons/` 存放界面图标和战斗动画。
- [背锅侠](enemies/blame-shifter/README.md)记录角色规则、帧规格和首版动画素材。
- [订书机](weapons/stapler/README.md)记录三级武器设计、命中规则和素材规格。
- [投影仪](weapons/projector/README.md)记录单路光束、定向摆放和受光素材。
- [武器朝向与动画素材规范](../../docs/plans/weapon-art.md)记录俯视画布、旋转轴、发射挂点和待机动效。
- [敌人受击表现规范](../../docs/plans/combat-hit-reactions.md)记录同帧命中、动作保护期与持续效果的展示规则。

运行 `python -B tools/sync_resources.py` 将运行所需的素材同步到 Cocos。清洁玻璃源图在 `art-source/office-v3/glass-clean.png`。首关设计参考保留在 `art-source/references/ui/`，包括构图原稿和编号网格。

## 消息风暴聊天图标

`weapons/message-storm/v1…v3/topdown/idle-open.png` 为原创程序绘制的三级聊天图标，448 × 448 透明画布，无外部品牌资源。使用 Pillow 运行 `python tools/generate_message_storm.py` 可重建，再执行 `python tools/sync_resources.py` 同步。机身不追踪转向，四向/八向同时齐射；发射气泡、白色气浪、破泡粒子和眩晕头顶消息框由 Cocos Graphics 实时绘制。完整规格见[消息风暴](../../docs/plans/message-storm.md)。
