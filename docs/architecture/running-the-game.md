# Cocos Creator 首关

工程版本设为 Cocos Creator 3.8.8。用 Dashboard 导入仓库根目录，在 Assets 中打开 `scenes/OfficeBattle.scene`，点击预览。命令行或新工程尚未选中场景时，正常浏览器预览可使用 `http://localhost:7456/?scene=60a4045b-7a1e-44bc-9d7a-e265210ae16b` 明确指定本场景；实际端口以 Creator 为准。场景的 Canvas 节点挂有 `OfficeBattle` 脚本，运行时建立场景、单位和 HUD。横屏设计分辨率 1120 × 630。

正常加载完成后直接显示静态开场背景和中央磨砂菜单。「开始游戏」进入选关页，「玩法说明」展开操作提示。开发用例地址仍直接进入对应战斗。

选关页有 10 个可顺序解锁的入口。第 1 关初始可玩，胜利后解锁下一关，已通关的关卡可重玩。进度保存在当前平台本地。当前第 1 关使用独立地图（`assets/scripts/config/level-one.js`），第 2–10 关待开放。第 1 关是正式关卡，进入关卡时的操作 slides 引导计划后续实现，当前没有强制引导。选关页底部的演示关保留原办公室地图并开放全部武器，演示局不计入正式通关。正式模式初始解锁订书机，首通奖励投影仪。主菜单可进入武器和敌人图鉴。详情左侧动态演示，武器可切换 V1–V3。结算提供「再玩一局」与「返回选关」。

选关后在横向武器传送带上浏览并点击选择 1–6 把武器，已选武器滑入上方携带区，点击已选卡可退回传送带。未解锁武器仅显示剪影。选好后点击配装页底部「开始游戏」。进入战场后，点带半透明标记的空地，再点环形武器轮上的图标建造。柔边阴影以选中格为中心，武器图标与价格从格心依次弹入固定的六槽扇形。靠近地图边界时，扇形朝内转动，必要时整体向内移动。建好后轮盘自动收起，点击「开始防守」开启首波。顶部可暂停、继续，或确认退出回到选关。点武器可升级。直接点一个敌人或障碍物，射程覆盖它的武器会优先攻击，重复点击目标可取消。武器与目标的选中状态互斥。障碍物带蓝色血条，生命归零后释放占地。三波结束且工位防线尚未耗尽时，屏幕中央会自动弹出下班结算。

武器只能逐级升级。拆除立即腾出占地，返还累计建造与升级费用的一半，向下取整。按钮以 `+金币` 显示返还金额。详见[武器索敌与障碍物](../plans/targeting-and-obstacles.md#武器升级与拆除)。

## COCOS CLI 与 MCP

运行 `npm run cocos:mcp` 启动官方 COCOS CLI 0.2.0-beta.2 的本地 MCP，项目的 Codex 配置使用 `http://127.0.0.1:9527/mcp`。保持进程运行，并在新会话中加载项目配置。如果 SDK 或 Electron 42.3.0 安装在自定义位置，分别设置 `COCOS_CLI_ENTRY`（官方 `dist/cli.js`）和 `COCOS_CLI_ELECTRON`（独立 Electron 可执行文件）。

MCP 启动时复制当前工程的素材和配置到 `temp/` 中的独立快照。修改和场景保存作用于快照。重启刷新工作区内容。当前正式构建仍用 Creator 3.8.8 和下文的包体检查。

## 构建

- 在 Creator 构建面板选择 Web Mobile，并将 OfficeBattle 设为首场景。产物是可部署到静态服务器的 H5 页面。
- 同一场景可以选择微信小游戏构建，设置横屏与小游戏 AppID，在微信开发者工具中预览。
- 微信小游戏使用项目内的 [构建配置](../../tools/wechatgame-build.json)，启用小游戏分包并选用 `WeChat 2D` 引擎裁切配置。运行 `npm run build:wechatgame` 生成 `build/wechatgame` 并检查包体。每次构建分别输出主包与 `game.json` 声明的各分包体积，任何包超过 4,000,000 字节即失败。Creator 安装在其他路径时设置 `COCOS_CREATOR` 指向可执行文件。通过 Creator 界面构建后，运行 `npm run check:wechatgame` 执行相同检查，再用微信开发者工具打开。其他平台使用默认引擎配置。
- 后续关卡的专用场景和资源可以配置为独立的关卡分包。首屏只读取选关所需的入口信息。玩家解锁并点击关卡后才加载对应分包，加载成功后进入关卡，失败时留在选关并可重试。未开放或未解锁的入口不触发下载。
- 两端都使用同一套场景和规则。发布前分别验证点击建造、重开、切后台、屏幕适配和资源加载。

## 规则源码与资源处理

首关内置两款 TTF 字体。中文使用 ZCOOL KuaiLe 字形，纯数字 HUD、倒计时和扣费价格使用 Nunito ExtraBold 字形。新增台词或界面文案后，用 fontTools 运行 `python tools/subset_fonts.py <原始字体目录>` 更新子集。原始目录中的文件名为 `ZCOOLKuaiLe-Regular.ttf` 和 `Nunito-variable.ttf`（即上游的 `Nunito[wght].ttf`）。两款字体的 OFL 许可随资源存放。

游戏规则直接维护在 `assets/scripts/battle/`，关卡数据在 `assets/scripts/config/`；测试和 Cocos 使用同一份源码，无须复制规则。修改美术源素材或关卡路线后，从仓库根运行 `npm run resources:sync`。工具依赖见 `tools/requirements.txt`，工程包含处理后的 PNG，预览时可直接导入。

## 新武器开发与验收

新增或迭代武器按[武器建设与验收规范](../standards/weapon-development.md)执行，并在[武器模板](../templates/weapon-design-and-acceptance.md)中记录逐条 case。浏览器必须验证正常部署流程、三级攻击与数据、各敌人类型、暂停/恢复和重开等场景；H5 构建、微信开发者工具与真机的验收状态分别记录。当前参数允许是未平衡的临时值，但运行时结算必须与设计一致。

### 消息风暴开发验证入口

Creator 开发预览可使用 `http://localhost:7456/?weaponCase=messageStorm&level=1&enemy=office-worker`。`level` 可取 1/2/3，`enemy` 可取 `office-worker` / `blame-shifter`。该入口由 `DEV` 条件启用；正式构建不启用。固定场景保留正式规则与渲染，放置 3 个初始生命 100、移速 0 的目标，用顶部开发信息核对生命和眩晕秒数。它用于隔离数据与动效，不替代正常游戏的部署和升级流程验收。重载页面重置场景。完整设计与验收状态见[消息风暴](../plans/weapons/message-storm.md)。

### 甩锅侠开发验证入口

使用 `http://localhost:7456/?scene=60a4045b-7a1e-44bc-9d7a-e265210ae16b&enemyCase=blameShifter`。通过正式部署接口放置武器；甩锅侠生命 173、普通同伴 115，速度固定为 0，不自动出怪；规则和渲染为正式路径。固定随机输入循环 0/.99，在每次空闲发锅时从当前全部有效候选中抽取。

`mode` 可取：`alone`（无队友）、`edge`（队友恰好 3 格）、`outside`（3.001 格）、`cluster`（三名甩锅侠）、`crossfire`（两台订书机验证在途自身受伤）。`weapon` 接受正式武器 ID，`level=1/2/3` 用正式逐级升级。

`stopAt=launch` 在首口锅发出后暂停，双方均未扣本笔血；`stopAt=flight` 在飞锅走过约半程后暂停；`stopAt=contact`（兼容 `pass`）在真实碰撞并扣血后暂停；`stopAt=hit` 在发送者首次掉血后暂停，`stopAt=down` 在发送者倒地后暂停。点击继续恢复。顶部显示生命、在途/空闲及真实锅数量；DEV canvas 的可访问名称同步同一显示文本，`data-enemy-case` 显示运行/暂停，方便等待渲染完成，不暴露另一套规则。旧 `warning/armed` 参数不再适用。

该入口只在 `DEV` 下启用，不能代替正常波次和发布平台验证。详见[当前设计与验收](../plans/enemies/blame-shifter.md)。
