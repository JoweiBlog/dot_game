# 项目工作约定

## 新增或迭代武器

- 开始工作前阅读 `docs/standards/weapon-development.md`，并结合 `docs/plans/targeting-and-obstacles.md`、`docs/plans/weapon-art.md`、`docs/plans/combat-hit-reactions.md`。
- 新武器使用 `docs/templates/weapon-design-and-acceptance.md` 建立独立设计与 case 记录；已有武器迭代补充其设计文档。先写清玩法、三级临时参数和验收预期，再实现。
- 统一使用“感应圈”描述武器的感知范围，并明确感应后是否锁定目标；固定弹道、弹跳和范围效果的实际影响区域单独定义。
- 当前以武器玩法和敌人种类建设为主。允许临时数值，不要求强度或关卡平衡；仍必须验证实际数据与设计一致，不顺带调整其他单位强度。
- 必须完成适用的规则测试、数据核对、三级与各敌人验证，以及浏览器正常游戏流程的 case 验证。规则使用工程内唯一源码，更新运行资源和字体；不能以自动测试代替浏览器验证。
- 交付明确区分设计、实现待验、浏览器功能通过与双端发布通过。逐条记录预期、实际、状态和证据；未执行不得记为通过，没有环境不得记为不适用。
- H5 与微信平台待验可以明确列出，但不能宣称双端验收完成。历史武器不自动视为符合新增规范。

## 工程目录与源码

- 仓库根目录就是 Cocos Creator 工程，结构与职责见 `docs/architecture/project-structure.md`，运行命令见 `README.md`。
- 游戏规则唯一源码位于 `assets/scripts/battle/`，关卡配置位于 `assets/scripts/config/`；测试直接引用它们。不得重新引入根 `src/` 或规则生成副本。
- Cocos 表现代码放在 `assets/scripts/presentation/`，开发验证入口放在 `assets/scripts/debug/`。纯规则不得依赖 `cc`、DOM 或 Node 专用 API。
- 美术原稿放 `art-source/`，处理工具放 `tools/`，运行素材放 `assets/`；保留资源与脚本的 `.meta` 和 UUID。
- 新增或迁移目录时同步目录说明、命令和文档链接；不创建暂无用途的空目录。
