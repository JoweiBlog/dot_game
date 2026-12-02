# 工程目录标准

仓库根目录就是 Cocos Creator 工程。所有命令默认从根目录执行；项目 UUID 保持不变，版本以根 `package.json` 为准。

## 代码边界

- `assets/scripts/battle/`：战斗规则、目标选择、状态结算与敌人台词状态逻辑。纯模块不导入 `cc`、浏览器 DOM 或 Node 专用 API，供 Creator 和 Node 测试直接使用。
- `assets/scripts/config/`：地图、路线等声明与数据构造。目前武器和敌人参数仍与战斗规则位于 `battle/battle.js`，本次不为目录整理额外拆分玩法实现。
- `assets/scripts/presentation/`：依赖 `cc` 的组件、绘制和界面表现。`OfficeBattle.ts` 仍负责当前场景和 HUD，`EnemySpeechBubble.ts` 管理台词气泡。
- `assets/scripts/ui/`：界面布局计算。当前 `weapon-action-layout.js` 负责选中武器的按钮边界避让，纯计算可由 Node 测试。
- `assets/scripts/debug/`：固定输入的开发验证辅助模块，入口必须由 `DEV` 条件控制。不能替代正常游戏流程。
- Cocos 3.8.8 发布编译对非数组迭代器的展开存在差异：将 Set、Map 及其迭代器转换为数组时使用 `Array.from()`，避免 `[...iterator]`，并验证实际构建产物。
- 当前纯规则沿用 ES module `.js`，组件沿用 `.ts`。不因搬目录强制重写语言；新增组件优先 TypeScript。
- 删除原 `src/*.mjs` 和 `shared/` 副本机制。不要新增规则复制脚本；测试直接 import 工程内 `.js`。

## 资源边界

- `assets/scenes/`：实际运行的场景文件。
- `assets/resources/office/`：现有通过资源路径动态加载的游戏素材，迁移时保持相对加载路径。只有需要动态加载的内容才继续放入 resources。
- `art-source/office-kit/`：武器、敌人与场景的源素材及版本说明；`art-source/office-v3/`、`sprites/`、`ui/` 保留现有源图。
- [rt-source/ui/opening/](../../art-source/ui/opening/README.md) 存放动态漫开场原稿和菜单预览。
- `art-source/references/ui/`：构图与编号网格参考，不作为运行资产导入。
- 新增预制体、静态贴图、音频或独立 UI 模块时再按需建立 `assets/prefabs/`、`assets/textures/`、`assets/audio/`，当前不建立空目录。
- 移动已导入资源或组件必须同时移动 `.meta`，保持 UUID；目录重命名同样保留其 `.meta`。新增文件夹由 Creator 生成元数据后提交。

## 工具与命令

| 命令 | 用途 |
| --- | --- |
| `npm run check:structure` | 检查目录、资源元数据、模块引用和文档链接 |
| `npm run typecheck` | Creator 首次导入后检查工程脚本类型（跳过引擎声明内部检查） |
| `npm test` | 运行 `tests/*.test.mjs`，直接测试工程规则源码 |
| `npm run resources:sync` | 将选中的美术源图复制、裁剪或烘焙至运行资源；不复制游戏规则 |
| `npm run fonts:subset -- <原始字体目录>` | 根据当前界面、规则与台词文案更新字体子集 |
| `npm run art:message-storm` | 重建消息风暴三级源图，之后需要同步运行资源 |

工具位于 `tools/`，基于脚本位置定位仓库，不依赖调用者当前目录。安装 Python 依赖见 `tools/requirements.txt`。字体原件无需放入运行资源，OFL 许可随现有字体保留。

## 文档与测试

`docs/architecture/` 存工程结构和运行流程；`docs/standards/` 存开发约束；`docs/plans/` 存玩法设计和验收，武器、敌人和关卡分别归入 `weapons/`、`enemies/` 和 `levels/` 子目录；`docs/templates/` 存模板。根 README 是统一入口。玩法按每把武器、每类敌人、每个关卡维护单个主文档，映射见[方案索引](../plans/README.md)；对象的历史和验收不再拆文件，素材目录 README 仅保留入口。历史验收中的旧副本核对是历史事实，不代表当前仍存在两份源码。

新增机制测试放 `tests/`，覆盖行为和边界；目录迁移要核对模块引用、场景组件 UUID、资源同步、文档链接、规则回归和 Creator 正常预览。预览、H5 构建和微信发布分开记录。

## 本地文件与版本管理

提交 `assets/`（含 `.meta`）、`settings/`、`package.json`、`tsconfig.json`、源素材、工具、测试和文档。`library/`、`temp/`、`local/`、`profiles/`、`build/`、`node_modules/`、`.venv/`、`.creator/` 及编辑器个人配置保持忽略。缓存可以重建，不能存放唯一业务源码。工程仅在根目录打开。
