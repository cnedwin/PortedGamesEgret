# Station visual assets

The GLB models in this directory were generated with Tripo Studio for Operation Cutoff and prepared for Egret World3D. They include embedded textures, reduced geometry and corrections for the game's visual attachment points.

`index.json` maps a visual role to a file. Several compatible roles share a file. Each character uses its complete continuous surface, original UVs and PBR maps. The game binds a sixteen-bone Egret skin and drives it with its existing procedural motion and falling simulation; these static source models do not contain motion capture. First-person entries keep separate reload and recoil pivots. Repeated scene props use shared geometry and instanced draws.

Each complete figure and weapon uses one uniform scale across its visual parts. Joint offsets, sights, magazines and handles use the same authored coordinates. Whole props preserve their aspect ratios. Long containers and cover repeat their original centre panels; architectural reliefs repeat at a fixed scale around actual door openings. Geometry preparation preserves the source UVs, normals and PBR slots instead of reprojecting colour onto an aggressively reduced mesh.

Hard-surface preparation in this batch limits geometric simplification error to 0.003. Face counts vary with the shape. Check native PBR close views and face/normal agreement when replacing these assets; intact UVs alone do not prove that the shape survived reduction.

Near surfaces retain the original meshes in the main view. Distant instances and wet-ground reflections can reuse positions, UVs and PBR materials with lighter triangle indices. Rigid models cast source-fitted depth silhouettes shared through native shadow passes; continuous character skins keep their original shadows. The depth silhouettes follow the same pivots and instance matrices, use no colour textures and stay out of camera and mirror layers. `?modelShadows=full` selects full caster geometry for diagnostic comparison.

The generated art is separate from the engine runtime's Apache-2.0 license. Distribution of these model files is subject to the applicable Tripo account and output terms. No third-party game models are included in this directory.

Original high-resolution exports and preparation intermediates are retained outside the game directory. Only the prepared GLBs are requested by the game.

The native briefing is usable immediately. Deployment waits for the 33 files for the initial scene. Seven interior files and the extraction vehicle stream after it opens. Failed optional downloads leave the procedural silhouettes in place. A failed or incomplete required download shows a retry message rather than silently mixing in the previous procedural appearance. The application bundle has a content fingerprint. The model index and GLB URLs use the art revision. The persistent cache verifies individual SHA-256 digests before reuse. The separate `?art=original` developer benchmark intentionally uses procedural art and is not a loading fallback.

## Environment art · 场景美术（2026-11-28）

The seven environment GLBs are project-authored Tripo v3.1 outputs: broadleaf oak, fir, bunk bed, archive shelving, workbench, desktop accessories and worker locker. Original near geometry and embedded PBR material channels are retained; textures are locally resized (base ≤ 1024, normal ≤ 768, ORM ≤ 512); oak/fir base-colour maps are separately graded to a muted wet-woodland palette with the original alpha and other binary channels unchanged. The 45 far tree instances use three masked planes baked from the **same Tripo model** in `TreeFar`; the eight playable-area tree instances use the full `TreeNear` geometry. Both share a grounded frame. Trees and bunks are required at startup. The remaining interior props stream later. The seven assets now total 8,451,188 bytes versus 56,101,880 raw bytes (84.9% size reduction), with no external texture fetches. See [scene-art-provenance.json](scene-art-provenance.json) for generation/task IDs, geometry, dimensions, texture and binary hashes.

本组七项为项目自制 Tripo v3.1 模型：阔叶树、杉树、双层床、档案架、工作台、桌面电脑组合及储物柜。近景几何保持原生成数据，PBR 三类贴图本地压缩；树木仅对底色贴图做自然色调调整，原透明度、几何、法线及 ORM 数据保持不变。近处八棵用完整模型，外侧四十五棵用同一模型烘焙的近似轮廓，保留原位置、尺寸、投影及反射。七个发布 GLB 共 8,451,188 字节，约比 56,101,880 字节原导出减少 84.9%，所有贴图内嵌。树木与床铺在部署前加载，首批资源失败可重试。其余室内物件在后台加载，等待时保留简化外形和碰撞。本组使用适用的 Tripo 输出授权，独立于引擎许可；具体生成来源与校验见上述 JSON。

## Lossless transport · 无损传输

Egret 7.2.5 decodes the embedded `EXT_meshopt_compression` streams. The 41 GLBs total 58,962,568 bytes, down from 82,257,808 bytes. Only the geometry transport changes. After decoding, every buffer view matches the previous release, including index order, normals, UVs, skin data and the original 129 embedded images.

To reproduce from the prepared GLBs at `f06c68a4`, run the following from `FPS` with `meshoptimizer@0.24.0` installed outside the published tree. The encoder checks each stream with the vendored decoder. Use an empty output directory and review its report before replacing the GLBs.

```sh
MESHOPT_MODULE=/path/to/node_modules/meshoptimizer node tools/pack-models.mjs /path/to/originals /path/to/packed
node --test test/asset-models.test.mjs
```

41 个 GLB 采用白鹭 7.2.5 内置的 Meshopt 解码器，文件总大小从 82,257,808 字节降至 58,962,568 字节。所有解码后的缓冲区均逐字节校验，保留顶点、索引顺序及 129 张内嵌贴图的原始数据。压缩编码器只在离线处理时使用。

## Distant station detail · 远景静态物体

[`../station.lod`](../station.lod) contains only alternate triangle indices for 32 assembled layouts across 26 scene names. The 2,140,545-byte pack reuses the installed vertex attributes, UVs and materials. Every index stream is checked against the shape of the final in-game geometry, including cropped and repeated panels. An unavailable pack or an unrecognised layout leaves the complete geometry in use. The pack does not replace characters, animated objects or gameplay geometry.

Rebuild from `FPS` with the following offline dependencies in a separate module directory. The game and its tests only use the vendored Egret decoder.

```sh
npm install --prefix /tmp/station-tools meshoptimizer@1.0.1 three@0.176.0 three-mesh-bvh@0.9.1
NODE_PATH=/tmp/station-tools/node_modules node tools/station-lod.mjs
node --test test/station-lod.test.mjs
```

The offline tool locks panel borders, preserves UV splits and weights normal and UV changes. It measures distances from source vertices and from face centres on both meshes to the opposite surface. The runtime projects the larger of the simplifier estimate and the largest sampled distance with a 20% margin. These are sampled object-space errors, not a mathematical bound for every pixel. The current layouts range from 0.00271 to 0.01313 in their own units, including the margin.

The file begins with `CLD1`, a little-endian unsigned 32-bit JSON length, the space-padded UTF-8 JSON directory and then contiguous Meshopt triangle streams. Offsets refer to the start of those streams. The layout hash covers the original position and index arrays. Regenerate the pack whenever source mesh layouts or the station assembly change.

远景包仅含 32 种组装后布局的三角索引，共 2,140,545 字节。近景保留完整模型，远景复用同一组顶点、UV 和材质。离线简化保留裁切边界，按正反方向采样表面距离并留出 20% 余量。运行时按投影误差决定是否切换。加载失败或布局校验不符时继续使用完整模型。修改场景拼接或网格布局后请重新生成该包。
