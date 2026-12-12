# 多屏验收记录 · Screen verification record

官方屏幕检查覆盖标题、战斗、集市、确认和暂停。模拟遮挡由引擎注入，测试屏幕配置如下。

The official screen checks covered the title, battle, market, confirmation and pause. The engine supplied the simulated insets for these profiles.

- phone-small 375×667, phone-notch 393×852, phone-notch-wide 852×393, phone-tall 360×800
- tablet 768×1024, tablet-wide 1024×768, foldable 884×1104, desktop 1920×1080

旧源码 40/40、7 条 fills 警告。最终双语 80/80、0 错误、0 警告。确认在可用宽度内使用引擎原生 confirm 或换行视图。用 `test/verify-screens.mjs` 可以复跑。

The old source passes 40/40 with seven fill warnings. The final bilingual run passes 80/80 without errors or warnings. Confirmation uses the native default or a wrapped Egret view according to the available width. Rerun the checks with `test/verify-screens.mjs`.

[各屏原生检查汇总 · Per-screen native findings](summary.json)
