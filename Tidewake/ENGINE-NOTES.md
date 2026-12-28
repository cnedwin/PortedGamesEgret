# 引擎记录 · Tidewake

以下问题在共享引擎提交 `ebe0a1984fa517f1a98365ffd75a57297c5d5c45` 的 CPU 几何路径上复现。游戏保留网格生成及回归检查，未改写引擎副本。

### 1. Geometry3D accepts non-finite attributes · 属性非有限值 — 未解决 / open
<!-- engine-note: {"id":"Tidewake#1","status":"open","topic":"world3d-finite-attributes","workaround":["test/figures.test.mjs"]} -->

**现象**　用四顶点平面和索引 `[0,1,2,0,2,3]`，把顶点 1 的 x 设为 NaN。引擎接受几何体，0、1、2 的法线出现 NaN，局部包围盒仍可能全部有限。单独把顶点 1 的 u 设为 NaN 时，显式计算切线也会传播 NaN。

**建议**　在开发期报告属性名和顶点编号。

**本作处理**　避免无效发梢计算，并在测试中遍历成品网格。

### 2. computeNormals accepts a partial triangle · 三角形索引不完整 — 未解决 / open
<!-- engine-note: {"id":"Tidewake#2","status":"open","topic":"world3d-incomplete-triangles","workaround":["test/figures.test.mjs"]} -->

**现象**　在完整平面顶点上使用 `[0,1,2,0]` 作为索引，自动计算法线会处理末尾的孤立索引，使顶点 0 的法线变为 NaN。

**建议**　在按三角形求法线前验证索引个数。

**本作处理**　角色网格已检测索引完整性，当前未在角色数据里触发此项。
