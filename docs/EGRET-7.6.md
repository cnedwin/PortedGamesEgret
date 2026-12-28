# 白鹭 7.6.0 逐款适配 · Egret 7.6.0 migration

全部 30 款游戏指向 [7.6.0 正式版](https://github.com/cnedwin/Egret_rebuild/releases/tag/v7.6.0) 的 [ebe0a198](https://github.com/cnedwin/Egret_rebuild/commit/ebe0a1984fa517f1a98365ffd75a57297c5d5c45)。其中 28 款从 7.5.0 升级，《江湖侠客梦》从已有的 7.6.0 独立加载方式迁入共享发布流程。《航海世家》直接基于此版本开发。见[共享与独立导出的边界](../shared/egret/README.md)和[能力矩阵](../CAPABILITIES.md)。

All 30 games use the same reviewed release. Each game selects its own modules. The gallery shares the implementations, including the entries used by workers and the offline Wuxia client. Local development, independent game exports and opt-in offline storage still work separately.

## 回归检查 · What to exercise

下表列出每次改动直接影响的场景，供复测使用。链接指向对应源码。测试环境与实际覆盖范围以当次测试记录为准。

| 游戏与入口 | 玩家操作与预期行为 | Regression focus |
| --- | --- | --- |
| [航海世家](../Tidewake/src/sim/training.mjs) | 同一人兼任驻舱与同行只得一次航历，施展特长后抵港另记一次实践。重载已突破的存档，信物不会重复发放。 | Check that a posted companion earns one voyage credit and gains practice by using a talent. Reload after mastery to confirm the keepsake stays spent. |
| [钢铁狂潮](../IroncladBlitz/src/ui/button-touches.mjs) | 按住按钮切出界面，松手时旧按钮不再触发。 | Retire held buttons when leaving a screen. |
| [云上活字局](../SkyboundPress/src/flight-clock.mjs) | 飞行中图形上下文丢失，暂停时钟，恢复后由玩家继续。 | Pause flight and resume deliberately after graphics recovery. |
| [山海·夺天](../Shanhai/src/controls.mjs) | 取消技能触点或撤下界面，清除尚未施放的操作。另测[章节加载](../Shanhai/index.html)的进度与压缩包失败回退。 | Cancel pending actions and recover from failed chapter downloads. |
| [断流行动](../FPS/src/ui/touch.mjs) | 瞄准或射击控件离场时释放按住状态，重进后重新按下才生效。 | Release detached hold controls and check texture workers. |
| [风雪山神庙](../SnowTemple/src/ui/boot.mjs) | 资源加载失败时重试面板保持在前，关闭后不再接收旧回调。 | Keep loading and retry actions above menus. |
| [帝国竞技场](../FiveRegiments/src/view/menu-art.mjs) | 返回已滚动过的菜单，纹饰按当前裁剪区域重新绘制。再进入演武，检查鼠标锁定。 | Refresh menu clipping and enter combat with pointer lock. |
| [星旗战记](../StarBanner/src/hud.mjs) | 连续伤害与治疗时，即使复用对象池，最新数值仍显示在前。 | Keep fresh battle numbers above older ones. |
| [九州烽烟](../NineProvinces/src/ui/lacquer.mjs) | 窗口重排和文字迟到时，漆器底纹不会覆盖菜单文字。 | Keep inlays below late labels across relayout. |
| [江湖侠客梦](../tools/pages-jy.mjs) | 检查标题、群像、小虾米居、存档，下载离线包后断网复开。 | Regenerate preloads, renderer identity and offline hashes from the shared graph. |
| [锦绣飞车](../Rally/src/ui/race-touch.mjs) | 双指控制时撤下一个踏板，只释放相应触点。 | Release the retired control without losing steering. |
| [封神 · 西岐战纪](../FengshenChronicle/src/view.mjs) | 同道战斗中角色交错，按景深更新遮挡关系，保持子节点顺序稳定。 | Sort combatants by depth without moving children. |
| [茶马古道](../TeaHorseRoad/src/ui/hud.mjs) | 打开货单、暂停或撤下仪表后，松开油门、制动和巡航。 | Clear driving inputs and verify terrain workers. |
| [武林天下](../Wulin/src/view/orbit.mjs) | 双指缩放时打开菜单，仅取消属于地图的会话。重进后不误选地点。 | Isolate orbit sessions from menu input. |
| [果冻熊猫](../jelly-pandas/src/ui/markers.mjs) | 密集命中时，最近的冲击标记在旧标记前，救援层仍清晰。 | Preserve hit order when pooled markers wrap. |
| [灯影·闹天宫](../LanternShadows/src/main.mjs) | 默认 WebGL2，可用自动后端选择。演出中断后保持暂停，允许继续。 | Check graphics recovery and optional automatic backend selection. |
| [墨印徽州](../OneScroll/src/walk-input.mjs) | 走动或描画时切出，返回后无残留方向、跨段笔划。 | Cancel walking and strokes on interruption. |
| [五行牌阵](../FivePhases/src/main.mjs) | 棋盘格间隙也能起手，点选或拖动交换，离场清除选择。 | Check explicit board hit area and selection cancellation. |
| [心动选修课](../LoveElective/src/engine/stage.mjs) | 快速换页或关闭人物图时，迟到的图片不覆盖新图，及时释放资源。 | Retire image leases and reject stale completions. |
| [千机巧匠](../MechanismCity/src/screens.mjs) | 竖屏标题重新布局，设置、开场和关卡切换共用原舞台。关卡滑轨采用 44 个逻辑像素高的命中区。 | Rotate the title, tap through settings and drag the enlarged slider. |
| [汴京·漕运风云](../CanalWatch/src/view.mjs) | 多船交会时按纵向位置遮挡，与生成先后无关。 | Resolve crossing raiders by depth. |
| [哪吒闹海](../NezhaSea/src/ui-screens.mjs) | 人像延迟加载或重试，不遮挡已经显示的文字。 | Keep portraits behind labels as they arrive. |
| [镇邪司](../NightWardens/src/view/field.mjs) | 换波复用怪物后仍能辨认首领和精英。 | Preserve boss and elite priority across waves. |
| [島夜雀室](../TaiwanMahjong/src/hud.mjs) | 窄屏切换发言者，听牌提示位于头像与对白上方。 | Preserve hints over the active seat. |
| [桃溪县令](../PeachCreek/src/view.mjs) | 行人按脚下位置交错遮挡，隐藏人物不拦截点选。 | Sort walkers by foot position and exclude hidden targets. |
| [沙画江山](../SandScroll/src/view/play.mjs) | 拖动沙盘时离场，松手不会让下一块落沙或旋转。 | Discard stale tray holds and keyboard input. |
| [锣鼓经](../OperaDrums/src/main.mjs) | 按住鼓面切后台或丢失图形上下文，暂停节奏与声音，取消按压。 | Pause performance and release pads on interruption. |
| [洗冤笔录](../InquestScrolls/src/view/casebook.mjs) | 卷宗与讲解交替开关，旧段落和画像不再盖住新内容。 | Cancel late dossier artwork and retire image leases. |
| [鲁班造桥](../LubanBridge/src/view/build.mjs) | 在建造手势中切换页面，重新进入时不会继续旧拖动或缩放。 | Reset build gestures on removal. |
| [天穹轰炸](../SkyforgeBlitz/src/ui/aim-interruption.mjs) | 蓄力时打断输入或图形上下文，恢复后松键不会误发射。 | Cancel interrupted aiming and charging. |

## 发布前检查 · Release checks

- 用 `node tools/engine-files.mjs hydrate` 还原开发文件。检查 `node tools/check-standard.mjs --strict`、`node tools/capability-matrix.mjs --check` 和 `node tools/check-engine-copies.mjs --commit ebe0a1984fa517f1a98365ffd75a57297c5d5c45`。
- 依照 [Pages 工作流](../.github/workflows/pages.yml) 在独立目录核验并打包。完整展示库必须报告 30 款共享、0 款独立。确认正式入口、支持的源码入口、Worker 和离线包均指向同一版本。
- Run the per-game assertions and browser scenarios above. Compare image differences on the same browser and graphics backend. Keep original reference images and record any remaining differences.
