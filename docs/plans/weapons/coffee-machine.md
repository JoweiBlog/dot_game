# 浓缩喷射机

> 共同设计依据：[游戏背景与方向](../game-direction.md)。后续迭代须说明职场处境、可见行为与玩家应对；本引用不改变下文当前实现和验收状态。

咖啡机是占地 1 × 1 格的控场武器。它沿索敌方向向地面泼咖啡，形成短时减速区。升级主要扩大覆盖半径并强化减速。

## 索敌与污渍

- 沿用现有关卡的优先目标和障碍物索敌规则。预热 0.3 秒，预热结束时以目标方向锁定本次泼洒方向。目标在释放前失效时，本次预热取消，重新索敌。
- 泼洒区以武器格心为圆心、锁定方向为中线，向两侧各展开 72.5°。感应圈半径与泼洒半径各等级保持一致。
- 咖啡落地时生成一片独立污渍，固定在地图上并持续 2 秒。持续时间结束时移除判定和贴图，贴图在最后 0.25 秒淡出。后续泼洒可重新瞄准，每片污渍独立计时。
- 已落地污渍保留生成时的半径、伤害和减速值。升级、转向或拆除咖啡机后，已有污渍按原定时刻消失。暂停冻结污渍、伤害间隔和淡出。

## 受击与减速

- 敌人脚底中心进入任一有效扇区时立即减速，覆盖期间持续生效。重叠时取覆盖该敌人的最大减速百分比。例如 30% 和 60% 重叠时，移动速度为原速度的 40%。离开最后一片污渍时恢复速度。
- 积液落地满 0.5 秒后可触发周期伤害。每个目标每 0.5 秒最多扣血一次，从当时覆盖目标且已满 0.5 秒的积液中取最高单跳伤害。其他武器的伤害独立结算。同一台或多台咖啡机产生的积液遵循同一规则。
- 可破坏障碍物的占地矩形与扇区相交即视为被覆盖。障碍物只触发通用受击反馈，没有减速或咖啡专属状态。

## 当前参数

| 等级 | 金币 | 感应圈半径 | 泼洒半径 | 减速 | 每跳伤害 |
| --- | --- | --- | --- | --- | --- |
| V1 | 建造 50 | 2.8 格 | 2.8 格 | 30% | 1 |
| V2 | 升级 55 | 3.3 格 | 3.3 格 | 45% | 1 |
| V3 | 升级 80 | 3.8 格 | 3.8 格 | 60% | 1 |

持续锁定目标时每 1 秒喷射一次。每片积液独立保留 2 秒，新旧积液可同时存在。

## 素材设计

| 素材 | 规格与表现 |
| --- | --- |
| 三级机身 | 共用木纹底盘，各级使用独立的 448 × 448 正俯视透明帧。V1 奶油色机壳，V2 黄铜边框和压力表，V3 深青面板和双喷嘴。待机时冒出细蒸汽，预热时蒸汽更浓、上升更快。 |
| 喷射 | 喷口闪光后，分叉液束带着焦糖色飞滴、亮芯和长尾迹射出。等级越高，喷射更远，液滴更多。 |
| 地面污渍 | 每次喷射形成有缺口、凸起和零散外溅液滴的积液轮廓。泡沫中混有细泡、大泡和破裂波纹，各自独立起泡。减速仍按 145° 扇区结算。 |
| 敌人脚下 | 贴图脚底锚点与水花、黏液拉丝对齐，步频随实际速度降低。减速越强，液丝越长、侧向飞溅越明显。V2 周期扣血时增加液滴，V3 还会扩散一道涟漪。 |

地面污渍绘制在道路上方、角色下方。脚边反馈放在战斗反馈层，液滴和液丝保持低位。

机身、溅射、地面污渍和脚下湿痕的首版视觉方向见[素材概念稿](../../../art-source/office-kit/weapons/coffee-machine/concept-v1.png)。沿用[武器朝向与动画素材规范](../weapon-art.md)。

地图 1 已接入三级待机机身，武器栏与拖拽预览共用 V1 帧。蒸汽、喷射、积液和脚边反馈由 Cocos Graphics 绘制。

三级待机帧使用内置 ImageGen，以概念稿为参考，提示要求三台同尺寸的正俯视咖啡机并排、喷口向右、透明背景，按奶油色、黄铜压力表、深青双喷嘴区分等级。生成图拆分为三张居中的 448 × 448 透明帧。


### 概念稿生成记录

使用内置 ImageGen。概念稿用于确定造型和效果方向，当前机身和运行时效果见上表。

> Stylized concept, one production concept board for an office tower defense game. Orthographic true top-down, no perspective. Six clearly separated elements in a 3 by 2 grid on solid light warm neutral background, generous spacing, no text. Top row three upgraded versions of same compact office espresso machine, all oriented nozzle to the right, same centered silhouette and scale: cream machine with black espresso outlet and teal status dot, then brass trim and larger amber gauge, then twin brass outlets and dark teal panels. Bottom row: right-facing broad 145-degree fan of splash and small brown coffee droplets with origin at left; irregular wet brown coffee puddle with pooled patches and feathered edges broadly filling a right-facing 145-degree fan; two tiny wet shoeprint smudges and a couple droplets. Tactile painterly 2D game sprites with softly modeled shapes and bold readable silhouettes at 48 pixels. No wooden bases, no characters, no symbols or captions. This is a concept board, not an atlas.

## 第四关迭代方案

显示名改为「浓缩喷射机」。三级每跳伤害均为 1，感应圈半径与减速扇区半径均为 2.8／3.3／3.8 格，减速 30%／45%／60%。扇区角度为 145°。感应时选择目标，释放时固定扇区朝向。咖啡落地后的命中和减速用同一扇区判定，沿用现有持续时间和叠加规则。

喷发时出现闪光、分叉液束和向外飞散的焦糖色液滴。落地积液每次以不同轮廓展开，泡沫在不同位置鼓起、破裂并留下涟漪。

验收需核对三级伤害、感应圈与扇区半径、角度内外减速、与其他武器及各敌人交互，并从第四关正常选关观察喷发、覆盖弯道和组合火力。


### 第四关验收记录

CF-04 在三个等级分别将目标脚底放到最大半径处，检查 72.5° 内外各偏移 0.001 弧度，以及正前方超出半径 0.001 格处。实际仅角内有效，三级配置均为每跳 1，减速 30%／45%／60%。规则通过，见 `tests/coffee-stain.test.mjs`。同文件验证重叠取最大减速、咖啡伤害按冷却独立于印章结算。对追问王和会议召集者的三级周期伤害由对应敌人测试覆盖。

浏览器已从首页进入第四关，选中浓缩喷射机，在 (6,3) 建造后金币从 200 变为 150，并启动首波。横屏喷射画面、三级与其他武器共同命中的浏览器矩阵、微信真机表现待验。

本次外观回调使用每发积液的随机相位生成轮廓、外溅液滴和起泡分布。静态检查、210 项测试与微信构建通过。浏览器预览无法打开，新喷射和冒泡的实机观感待验。
