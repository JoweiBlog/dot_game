# 咖啡机

咖啡机是占地 1 × 1 格的控场武器。它沿索敌方向向地面泼咖啡，形成短时减速区。升级主要扩大覆盖半径并强化减速。

## 索敌与污渍

- 沿用现有关卡的优先目标和障碍物索敌规则。预热 0.3 秒，预热结束时以目标方向锁定本次泼洒方向。目标在释放前失效时，本次预热取消，重新索敌。
- 泼洒区以武器格心为圆心、锁定方向为中线，向两侧各展开 72.5°。索敌距离和泼洒半径分别配置。
- 咖啡落地时生成一片独立污渍，固定在地图上并持续 2.5 秒。持续时间结束时移除判定和贴图，贴图在最后 0.25 秒淡出。后续泼洒可重新瞄准，每片污渍独立计时。
- 已落地污渍保留生成时的半径、伤害和减速值。升级、转向或拆除咖啡机后，已有污渍按原定时刻消失。暂停冻结污渍、伤害间隔和淡出。

## 受击与减速

- 敌人脚底中心进入任一有效扇区时立即减速，覆盖期间持续生效。重叠时取覆盖该敌人的最大减速百分比。例如 30% 和 55% 重叠时，移动速度为原速度的 45%。离开最后一片污渍时恢复速度，脚下湿痕可继续淡出 0.35 秒。
- 每片污渍从落地后 0.5 秒开始，每隔 0.5 秒对当时仍在区内的目标结算一次伤害，到期时停止。进入污渍本身只触发减速和脚下特效。
- 多片污渍分别结算伤害，包含同一台或多台咖啡机生成的污渍。多个命中落在同一帧时，可以合并显示受击反馈，累计伤害按各片结算。
- 多格可破坏障碍物的任意占地格格心落在扇区内即视为被覆盖。在污渍消失前，障碍物按相同间隔反复受击。同一片污渍每次结算对同一障碍物只扣一次血，即使盖住多个格。障碍物只受伤害。

## 初版调试参数

| 等级 | 金币 | 索敌距离 | 泼洒半径 | 减速 | 每次伤害 |
| --- | --- | --- | --- | --- | --- |
| V1 | 建造 50 | 2.8 格 | 2.8 格 | 30% | 2 |
| V2 | 升级 55 | 3.3 格 | 3.3 格 | 42% | 2 |
| V3 | 升级 80 | 3.8 格 | 3.8 格 | 55% | 3 |

两次释放相隔至少 3.5 秒。持续 2.5 秒的污渍在 0.5、1.0、1.5、2.0 秒各结算一次。首轮试玩检查 V1 在弯道单侧的覆盖、V3 覆盖弯道两侧的摆位，以及两片重叠时的减速与扣血。

## 素材设计

| 素材 | 规格与表现 |
| --- | --- |
| 三级机身 | 各级独立制作待机、预热、泼洒、回落四帧。448 × 448 透明 PNG，严格正俯视，默认朝右，旋转中心在画布中心。V1 奶油色机壳和青色指示灯，V2 增加黄铜边框与琥珀压力表，V3 用深青面板和双喷嘴区分。场上共用现有木纹底盘。 |
| 预警与泼洒 | 预热时绘制与实际判定一致的淡色 145° 扇形，释放时从喷口向右展开咖啡水流和飞溅。预警跟随机身转向，泼洒与落地污渍使用释放锁定角度。 |
| 地面污渍 | 正俯视透明贴图，右向版本以格心为扇形原点。用浅褐湿边和深褐水洼铺出不规则轮廓，沿扇区分布。统一角度和原点，运行时按半径缩放。 |
| 脚下湿痕 | 独立透明贴图，深褐湿痕及少量咖啡滴置于鞋底附近，随敌人移动。重叠时显示一组，可按最强减速调整浓淡。 |

地面污渍放在道路上方、武器及角色下方。生产素材完成后检查 48 px 实机比例下的机身轮廓、喷嘴方向、升级辨识度，以及污渍对路径和角色的可读性。

机身、溅射、地面污渍和脚下湿痕的首版视觉方向见[素材概念稿](../../assets/office-kit/weapons/coffee-machine/concept-v1.png)。沿用[武器朝向与动画素材规范](weapon-art.md)。

地图 1 已接入三级待机机身。武器栏与拖拽预览共用 V1 帧，场上升级时切换对应帧。预热扇区、落地污渍和脚下湿痕由 Cocos Graphics 绘制。泼洒目前沿用待机机身，独立机身动作帧留待后续制作。

三级待机帧使用内置 ImageGen，以概念稿为参考，提示要求三台同尺寸的正俯视咖啡机并排、喷口向右、透明背景，按奶油色、黄铜压力表、深青双喷嘴区分等级。生成图拆分为三张居中的 448 × 448 透明帧。


### 概念稿生成记录

使用内置 ImageGen。概念稿用于确定造型和效果方向，正式帧将按上表分别制作。

> Stylized concept, one production concept board for an office tower defense game. Orthographic true top-down, no perspective. Six clearly separated elements in a 3 by 2 grid on solid light warm neutral background, generous spacing, no text. Top row three upgraded versions of same compact office espresso machine, all oriented nozzle to the right, same centered silhouette and scale: cream machine with black espresso outlet and teal status dot, then brass trim and larger amber gauge, then twin brass outlets and dark teal panels. Bottom row: right-facing broad 145-degree fan of splash and small brown coffee droplets with origin at left; irregular wet brown coffee puddle with pooled patches and feathered edges broadly filling a right-facing 145-degree fan; two tiny wet shoeprint smudges and a couple droplets. Tactile painterly 2D game sprites with softly modeled shapes and bold readable silhouettes at 48 pixels. No wooden bases, no characters, no symbols or captions. This is a concept board, not an atlas.
