# 滴！下班

快下班了，老板临时找你、同事求助、产品说需求“只改一点”，临时会议也来了。

《滴！下班》是一款以国内职场日常为背景的横屏办公室塔防游戏。把这些阻碍下班的人和事化为有鲜明外形、台词和行为的敌人：甩锅同事真的会把锅抛给队友。玩家部署办公用品、软件与职场意象化成的武器，拦住加班的由头，守住自己的时间，最终打卡：“滴！准时下班。”

使用 Cocos Creator 构建 H5 和微信小游戏。完整背景、核心体验与各阶段设计依据见[游戏方向](docs/plans/game-direction.md)。

## 打开与运行

使用 Cocos Creator **3.8.8**（与 `package.json` 一致）导入仓库根目录，打开 `assets/scenes/OfficeBattle.scene` 并预览。无需再打开内层工程。

```sh
npm ci
npm test
npm run check:structure
# 先用 Creator 打开工程，生成 temp/tsconfig.cocos.json
npm run typecheck
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r tools/requirements.txt
npm run resources:sync
# 仅在文案或字体来源变动时执行，原始字体文件要求见运行指南
npm run fonts:subset -- /path/to/original-fonts
```

规则测试只依赖 Node.js；资源工具需要 Python 3、Pillow 和 fontTools。游戏预览由 Creator 提供。运行资源已经纳入仓库，初次打开无需重建素材。

## 目录用途

| 目录 | 用途 |
| --- | --- |
| `assets/scenes/` | Cocos 场景 |
| `assets/scripts/battle/` | 不依赖引擎的战斗规则与台词状态逻辑，唯一源码 |
| `assets/scripts/config/` | 关卡地图与路线配置 |
| `assets/scripts/presentation/` | Cocos 场景入口、绘制和界面表现 |
| `assets/scripts/ui/` | 界面布局与按钮边缘避让 |
| `assets/scripts/debug/` | 开发验证场景逻辑 |
| `assets/resources/` | 当前动态加载的运行资源和字体 |
| `settings/` | Cocos 工程配置 |
| `art-source/` | 原始素材、历史版本与参考图 |
| `tools/` | 美术生成、同步、地图烘焙与字体裁剪工具 |
| `tests/` | 直接引用工程规则的 Node 自动测试 |
| `docs/` | 架构说明、开发规范、设计、验收记录及模板 |

缓存与构建产物不提交。目录职责、命名及新增规则见[工程目录标准](docs/architecture/project-structure.md)。

## 开发与发布

- [运行、操作、字体与双端构建](docs/architecture/running-the-game.md)
- [目录迁移验收记录](docs/architecture/directory-migration.md)
- [全部武器、敌人与关卡方案索引](docs/plans/README.md)
- [第一关设计与验收](docs/plans/levels/level-one.md)
- [武器建设与验收规范](docs/standards/weapon-development.md)
- [武器设计与验收模板](docs/templates/weapon-design-and-acceptance.md)
- [武器索敌与障碍物](docs/plans/targeting-and-obstacles.md)
- [甩锅侠设计与验收](docs/plans/enemies/blame-shifter.md)
- [美术源素材说明](art-source/office-kit/README.md)

H5 选择 Web Mobile 构建；微信小游戏选择对应平台构建并配置横屏与 AppID。两端验收分别记录，不以自动测试或 Creator 预览代替发布验收。
