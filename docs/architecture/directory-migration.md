# 工程目录迁移与验收

日期：2026-11-29。范围：目录、模块引用、开发命令和文档规范；不调整武器、敌人或关卡数值。

## 实际迁移

| 原位置 | 现位置 | 说明 |
| --- | --- | --- |
| `cocos/assets/` | `assets/` | 场景、脚本、运行资源及配套元数据整体提升 |
| `cocos/settings/`、工程配置 | 根 `settings/`、`package.json`、`tsconfig.json` | 项目 UUID 与 Creator 3.8.8 版本保持不变 |
| 根 `assets/` | `art-source/` | 源图、历史版本和设计参考不再作为运行资源导入 |
| `prototype/ui/` | `art-source/references/ui/` | 参考图归档 |
| `src/battle.mjs` 与工程副本 | `assets/scripts/battle/battle.js` | 规则唯一源码，测试与 Creator 直接引用 |
| `src/enemy-dialogue.mjs` 与工程副本 | `assets/scripts/battle/enemy-dialogue.js` | 台词配置和状态逻辑保持同一模块 |
| `src/level-one.mjs` 与工程副本 | `assets/scripts/config/level-one.js` | 关卡配置与构造逻辑 |
| `src/message-storm-case.mjs` 与工程副本 | `assets/scripts/debug/message-storm-case.js` | DEV 验证逻辑 |
| `OfficeBattle.ts`、`EnemySpeechBubble.ts` | `assets/scripts/presentation/` | 保留组件、类名与脚本 UUID |
| `cocos/*.py`、素材生成脚本 | `tools/` | 路径基于工具位置解析；同步工具仅处理素材 |
| `cocos/README.md` | `docs/architecture/running-the-game.md` | 操作、字体和构建指南 |

本地旧缓存留在 `.cleanup/directory-migration/old-cocos/`，未删除，且被 Git 忽略。迁移前已存在的 `.creator/` 本地模板提升到根并忽略。旧空原型目录已去除。

## 本次验证

| 项目 | 预期 | 实际 | 状态与证据 |
| --- | --- | --- | --- |
| 迁移前规则回归 | 建立行为基线 | 原 60 项全部通过 | 通过：`node --test tests/*.test.mjs` |
| 迁移后规则回归 | 测试直接使用工程代码，行为不变 | 同一 60 项全部通过 | 通过：`npm test` |
| 规则数据一致性 | 仅模块位置和 import 改动 | 初次迁移 4 个模块除路径与扩展名外逐字一致；随后因 H5 实测发现发布编译差异，将战斗模块的两处迭代器展开改为 Array.from，保持语义 | 通过：源码比对；兼容修复另见下文 |
| 原资源元数据 | UUID 与导入信息不变 | 196 份原 `.meta` 的 SHA-256 全部保留 | 通过：迁移前后哈希比对 |
| 资源处理 | 新工具路径可运行，产物不变 | Pillow 工具运行成功；所有原 PNG、TTF、scene 与 Git HEAD 字节一致 | 通过：`.venv/bin/python -B tools/sync_resources.py` 及字节比对；另从 /tmp 通过绝对路径执行成功 |
| 字体覆盖 | 当前中文文案无缺字 | 153 个中文字符均包含于现有字体 | 通过：fontTools cmap 检查 |
| 工程类型检查 | 迁移后的 import 与表现脚本可检查 | TypeScript 4.9.5 检查通过，跳过引擎声明内部检查 | 通过：`npm run typecheck` |
| 文件迁移完整性 | 原已跟踪文件都有对应去向 | 479 个原路径已映射，目标缺失数 0 | 通过：`.cleanup/directory-migration/file-mapping.json` |
| Dashboard 项目入口 | 根目录可被识别为工程 | Dashboard 已列出 dot_game，位置 /Users/admin/jowei；旧 cocos 条目提示找不到旧位置 | 通过：本次 Dashboard 导入与列表观察 |
| 常规预览场景 | 从根目录加载实际战斗场景 | Creator 在 7456 提供预览，场景、地图、HUD、武器、敌人和台词正常显示 | 通过：正常入口加 scene UUID，未使用 weaponCase |
| 常规部署与升级 | 扣费正确，三级素材正常 | 订书机从武器栏拖入，1000→960→915→840，三级素材依次变化 | 通过：本次浏览器操作；暂停截图显示三级设备 |
| 战斗暂停与恢复 | 可启动第一波，按钮能切换 | 第一波敌人行进、战斗奖励与台词出现；暂停按钮变“继续”，恢复后回到“暂停” | 通过：浏览器操作，截图 `.cleanup/directory-migration/preview-paused.png` |
| 目录与文档约束 | 目录、UUID、import、相对文档链接有效 | 199 个资源 UUID、模块引用、目录与文档链接均有效 | 通过：`npm run check:structure` |
| H5 构建与产物预览 | 根工程可构建并运行 | debug=false 的 Web Mobile 构建于 12:17:46 完成，静态服务中的家具、血条、武器栏正常；拖拽与三级升级扣费 1000→960→915→840，第一波可启动；观察到击杀倒地、金币增至 888、台词，暂停后按钮变“继续”；浏览器 error 记录为空 | 构建与基础功能通过：`.cleanup/directory-migration/h5-build.log`、`h5-verified.png`、`browser-errors.json`（后两者位于同目录）；完整发布验收仍待执行 |
| 微信开发者工具与真机 | 独立验证发布流程 | 本次未执行 | 待验 |

本次属于结构迁移验证，未重做每把武器三级×各敌人的完整浏览器验收，也未验证全关结算、重开、屏幕适配和微信发布；既有历史验收不自动转为本次通过。历史文档中源/副本一致性描述仅表示迁移前检查结果。

## H5 构建兼容修复

首次 Web Mobile 构建完成，但实际页面中家具缺失。定位到构建脚本将 `[...new Set(tiles.values())]` 编译成 `[].concat(new Set(tiles.values()))`，Set 没有展开，导致障碍物过滤结果为空。同类 `Map.values()` 展开会使受击反馈选择失效。两处改用 `Array.from()`，不调整数值和规则意图。已用修复后的正式 H5 产物复验，家具与血条恢复，战斗可击杀并奖励金币，error 记录为空。首次构建不记为功能通过。
