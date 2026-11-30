# 回形针弹射器

> 共同设计依据：[游戏背景与方向](../game-direction.md)。后续迭代须说明职场处境、可见行为与玩家应对；本引用不改变下文当前实现和验收状态。

占 1 × 1 格，首次锁定后立即命中。连续跳跃间隔 0.06 秒，无蓄力与缓慢飞行。每次跳跃都以**上一次命中时的位置**为圆心，在弹跳半径内选择最近的存活、未被本次攻击命中的敌人。弹跳可以延伸到武器首次索敌圈外；找不到下一个目标就结束，不等待补位、不跨越远处空档。同次攻击不重复命中同一敌人。

首次索敌沿用圆形范围与全局优先目标规则。后续弹跳只按距离选敌，不受全局优先目标影响。击杀前一个目标不妨碍继续弹跳。手动选中的障碍物可以直接命中，但不接收或传递弹跳。

| 等级 | 花费 | 首次索敌半径 | 弹跳半径 | 最多命中人数（含首次） | 首次伤害 | 攻击周期 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| V1 | 建造 80 | 2.8 格 | 1.35 格 | 3 | 16 | 1.1 秒 |
| V2 | 升级 70 | 3.1 格 | 1.60 格 | 4 | 21 | 1.0 秒 |
| V3 | 升级 100 | 3.4 格 | 1.85 格 | 5 | 27 | 0.9 秒 |

每跳伤害保留上一跳的 75%，保留小数参与扣血。参数是首版试玩值。已经发出的连锁保留发射时的等级、伤害、弹跳范围和命中上限，升级和拆除不改变它。暂停冻结连锁和轨迹，重开清空状态，胜负结算停止后续伤害。

## 闪光轨迹

每段命中留下独立的青蓝弯曲闪光：宽而透明的外光晕、较亮的蓝色线、白色细线芯，落点短促闪亮。轨迹在生成时确定，不随敌人移动或逐帧抖动。

按从零开始的段号 n，每段保持高亮 0.08 + n × 0.025 秒，再用 0.28 + n × 0.035 秒淡出。后段逐次生成、逐次消失；前段在后段命中时仍可见并开始淡出。三级机身分别为奶油青绿、黄铜双线圈、深青三线圈，默认朝右，旋转与木纹底盘遵循既有规范。

## 敌人与兼容性

普通同事与甩锅侠保留现有生命、移速和奖励。两者使用相同弹射伤害及受击保护，不新增眩晕或减速。甩锅侠较高生命使它需要更多轮攻击，移动会影响后续弹跳时是否仍处于范围内。障碍物沿用通用扣血、受击、清障规则。

新增武器不改变其他武器参数。武器栏、拖拽、选中、三级升级与拆除沿用现有流程；六字名称需要稍宽卡片，末端可以横向滑动。自动测试覆盖最近邻选择、逐跳时间、半径边界、升级上限、断链、重复命中、击杀奖励、独立轨迹寿命、升级拆除后的连锁及障碍物规则。真机端 H5 与微信小游戏仍需分别验收触控和显示。

## 素材来源

三级 PNG 位于 `art-source/office-kit/weapons/paperclip/v1…v3/topdown/idle-open.png`，由内置 ImageGen 生成三级横排透明素材后提取成 448 × 448 帧，保留透明通道；同步到 Cocos resources。提示词如下：

> Use case: stylized-concept. Asset type: production game sprite sheet for an office tower-defense game. Create THREE separate upgrade tiers of one compact PAPERCLIP LAUNCHER office machine in ONE horizontal row, equal square cells, generous transparent spacing. True orthographic top-down view, NO perspective, all barrels point RIGHT. Painterly tactile 2D sprites, bold silhouette readable at 48 pixels, soft modeled highlights. Each body centered identically, same approximate scale. V1 cream and teal compact desktop feeder, visible silver nested paperclip in top tray, one short right-facing electromagnetic launch rail. V2 brass trim, two cyan coils along a stronger right-facing rail, larger paperclip tray. V3 dark teal body, brass trim, three cyan coils and bright small cyan front lens, silver paperclips in tray. Clear office stationery identity. No wooden base (added separately in game), no letters, no labels, no numbers, no shadows outside body, no effects outside sprite, no characters. Fully transparent background. Wide 1536x1024 composition with each machine occupying only its own equal third, horizontally aligned centers, each sprite within central 75 percent width of its cell.

## 本次验收

- `node --test tests/*.test.mjs`：26 项通过。
- 使用 Creator 自带 TypeScript 编译器检查项目代码：通过（`--skipLibCheck --lib ES2017,DOM`，跳过引擎声明自身问题并补齐项目已有的 ES2017 用法）。
- 核对源规则与 Cocos shared 副本一致、三级 PNG 同步一致、导入元数据齐全、中文字体包含新名称：通过。
- Cocos 浏览器预览确认武器栏、拖放部署、80 金扣费、逐级升级 70/100 金、满级仅显示拆除、范围增长及实战弯曲连锁闪光。修复首段发射口偏移及素材透明边缘噪点影响裁切的问题。
- H5 真机与微信开发者工具未在本次环境验证；手感及强度仍需试玩调参。

## 专属动作规范（由通用美术文档归并）

- [回形针弹射器](paperclip.md)使用三级正俯视待机帧，机身轻摆并在发射时短促后坐。每级配置独立的本地发射口，随朝向旋转；首次轨迹从发射口开始，后续连接敌人身体位置，保留独立的闪光与淡出计时。
