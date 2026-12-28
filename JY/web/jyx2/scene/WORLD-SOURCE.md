# 江湖大地图与行船素材 · World and sailing assets

## 2026-12-15 · 江湖侠客梦 · A Wuxia Dream

3D 大地图沿用 KYS 的 480 × 480 格数据、地标锚点、出入口、可走格、桥和上下船规则。地形分区每块 24 × 24 格，移动时维护 4 × 4 块工作区，接近边界时准备下一条带。镜头远近只影响可见范围和绘制精度。

The 3D world keeps the KYS 480 × 480 grid, anchors, gates, walkability, bridges and boarding rules. A moving 4 × 4 window of 24 × 24 terrain tiles prepares the incoming strip near each edge. Camera distance controls visibility and rendering detail.

- [模型边界 · Mounts](river-mounts.mjs) 取自既有 `world-scenery-detail.glb` 的 22 个根节点。近景由 [九类建筑和桥梁](river-towns.mjs)、[十二类自然景物](river-wilds.mjs) 和 [停泊小舟](native-world-ship.mjs) 组成。[中远景](river-lod.mjs) 再为每类提供两档几何，共 44 份。The 22 close models match the original root bounds. Nine built forms, twelve natural forms and a moored boat each have two additional detail levels.
- [天际](river-skies.mjs)、[近地生物](river-life.mjs) 与 [岸边草木](river-garden.mjs) 依据镜头和地形布置。方向、可走性和事件由原有规则判断。The sky, wildlife and shoreline layers follow the camera and terrain. The original game still determines travel and events.
- [船体与帆具](river-boat.mjs) 用程序化几何绘制，角色随甲板定位。测试直接核对程序化船体、甲板接触和帆面纹理的释放。[白鹭 7 帆标](river-sail-mark.mjs) 来自 `Wing/public/brand/svg/egret7-favicon.svg`，版本 `cc5d1a073e380d7bd5e4e28bdbf7d7f19b6b30c1`。将鸟形与翼线绘入 256 × 256 遮罩，共用一次帆面材质采样。The procedural hull and rig carry the traveller at a deck anchor. Tests use the live geometry and a borrowed sail texture. The Egret 7 mark uses the cited Wing paths in a 256 × 256 mask owned by the world view.
- [镜头](world-camera.mjs) 近、中、远三档为原距离的 0.67、1、1.42 倍。滚轮和双指可连续调节。投影点沿高度向地面内偏移 0.003 世界单位，减少共用顶点处的舍入误差。地标仍有独立优先级，地面射线取最近交点。The camera keeps its bearing at distance factors 0.67, 1 and 1.42. Wheel and pinch interpolate between them. Projecting 0.003 world units inside the surface avoids rounding past shared vertices. Landmark priority remains separate and the nearest terrain intersection wins.

Wing Astra 6.3 Ultra 的分工与既有美术来源见 [ASSETS.md](../../../ASSETS.md)。对照版本、十组地图签名和可见性测试见 [QUALITY.md](../../../QUALITY.md)。See the asset record for Wing contributions and the quality record for preservation and picking checks.

## 历史版本 · Earlier world view

地形、房屋、树木、山石、桥梁和家具优先复用项目已获授权的 JYX2 模型。大地图基于 KYS 的原作格点绘制实时透视，使用同一方向光驱动投影。地形高度、地表雾、台基和模型比例仅影响画面，建筑占地、可行走格、出入口和乘船条件仍由 KYS 原作数据确定。

历史船模 `world-ship.glb` 已移出游戏和离线包。该模型来自 `cnedwin/jynew` 的 `773f3e76492f4af277e8c93ced2c8d18ba516f6c`。船体为 `OldShip.FBX`，原版两个材质使用 `Tex_OldShip_01.jpg` 和 `Tex_OldShip_02.jpg`。船体按格点比例缩放，保留模型与原贴图。桅杆、帆、索具和尾流在移植项目中制作。主角在水域切换为随船甲板位置，步行和船行共用原作方向与移动输入。 [原版船模目录](https://github.com/cnedwin/jynew/tree/773f3e76492f4af277e8c93ced2c8d18ba516f6c/jyx2/Assets/3DScene/Model/Common/Transportation)

`world=2d` 可选择原作等距画面。
