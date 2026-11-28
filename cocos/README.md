# Cocos Creator 首关

工程版本设为 Cocos Creator 3.8.9。用 Dashboard 导入本目录，在 Assets 中打开 `scenes/OfficeBattle.scene`，点击预览。场景的 Canvas 节点挂有 `OfficeBattle` 脚本，运行时建立场景、单位和 HUD。横屏设计分辨率 1120 × 630。

直接在画面底部拖动订书机到空地，点击「开始防守」。点家具或武器可以拆除，点武器可以升级。三波结束、场上清空且仍有下班机会时，点击右侧「打卡下班」。

## 构建

- 在 Creator 构建面板选择 Web Mobile，并将 OfficeBattle 设为首场景。产物是可部署到静态服务器的 H5 页面。
- 同一场景可以选择微信小游戏构建，设置横屏与小游戏 AppID，在微信开发者工具中预览。
- 两端都使用同一套场景和规则。发布前分别验证拖拽、重开、切后台、屏幕适配和资源加载。

## 同步资源和规则

首关内置两款 TTF 字体。中文使用 ZCOOL KuaiLe 字形，纯数字 HUD、倒计时和扣费价格使用 Nunito ExtraBold 字形。新增台词或界面文案后，用 fontTools 运行 `python cocos/subset_fonts.py <原始字体目录>` 更新子集。原始目录中的文件名为 `ZCOOLKuaiLe-Regular.ttf` 和 `Nunito-variable.ttf`（即上游的 `Nunito[wght].ttf`）。两款字体的 OFL 许可随资源存放。

修改仓库根部的 `src/battle.mjs`、`src/level-one.mjs`、`src/enemy-dialogue.mjs` 或地图美术后，从仓库根运行 `python cocos/sync.py`。同步脚本需要 Pillow。工程已包含同步后的 JS 和 PNG，预览时可直接导入。
