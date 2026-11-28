# 项目工作约定

## 新增或迭代武器

- 开始工作前阅读 `docs/standards/weapon-development.md`，并结合 `docs/plans/targeting-and-obstacles.md`、`docs/plans/weapon-art.md`、`docs/plans/combat-hit-reactions.md`。
- 新武器使用 `docs/templates/weapon-design-and-acceptance.md` 建立独立设计与 case 记录；已有武器迭代补充其设计文档。先写清玩法、三级临时参数和验收预期，再实现。
- 当前以武器玩法和敌人种类建设为主。允许临时数值，不要求强度或关卡平衡；仍必须验证实际数据与设计一致，不顺带调整其他单位强度。
- 必须完成适用的规则测试、数据核对、三级与各敌人验证，以及浏览器正常游戏流程的 case 验证。同步源规则、Cocos 副本、资源和字体；不能以自动测试代替浏览器验证。
- 交付明确区分设计、实现待验、浏览器功能通过与双端发布通过。逐条记录预期、实际、状态和证据；未执行不得记为通过，没有环境不得记为不适用。
- H5 与微信平台待验可以明确列出，但不能宣称双端验收完成。历史武器不自动视为符合新增规范。
