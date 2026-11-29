# 滴！下班

横屏办公室塔防，使用 Cocos Creator 构建 H5 和微信小游戏。布置设备、击破障碍物，守住自己的工位到打卡。

- [当前首关与双端执行计划](docs/plans/h5-mvp.md)
- [武器建设与验收规范](docs/standards/weapon-development.md)
- [武器设计与验收模板](docs/templates/weapon-design-and-acceptance.md)
- [武器索敌与障碍物](docs/plans/targeting-and-obstacles.md)
- [消息风暴武器设计与验收](docs/plans/message-storm.md)
- [咖啡机武器设计](docs/plans/coffee-machine.md)
- [素材来源和同步](assets/office-kit/README.md)

## 运行项目

用 Cocos Creator 3.8.9 打开仓库中的 `cocos/` 工程，双击 `assets/scenes/OfficeBattle.scene` 后预览。

- H5 选择 **Web Mobile** 构建，通过静态 HTTP 服务打开构建产物。
- 微信小游戏选择 **微信小游戏** 构建，设置横屏和对应 AppID，再导入微信开发者工具。

见 [Cocos 首关工程](cocos/README.md) 和 [首关执行计划](docs/plans/h5-mvp.md)。
