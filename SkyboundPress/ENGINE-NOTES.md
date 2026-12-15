# 引擎笔记 · Engine notes

**没有记录到引擎问题 · No engine issues recorded**

首关复跑时首次显示残影出现资源创建尖峰。其来源是本作在跑动中按需创建第二套几何、纹理和着色程序。现改为共享几何与纹理，单独保留骨架和半透明材质，提前准备着色程序。

A first replay could stall when a second character was built during play. The game now reuses geometry and texture data and prepares the translucent pass ahead of time. This issue was in the game’s resource lifecycle.
