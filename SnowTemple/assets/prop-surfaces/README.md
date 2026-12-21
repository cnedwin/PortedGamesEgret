# SnowTemple prop surfaces

The stone, bronze, snow, straw, bark and needle textures were authored for SnowTemple. Each tile has a color, tangent normal and packed roughness/metallic map derived from the same surface. The maps are generated with `node tools/prop-surfaces.mjs` from the game directory and require only Node.js.

The low model tier uses 128-pixel material tiles. Other tiers use 256-pixel tiles. The lanterns, censer, lions, haystacks, pines, roadside rocks and stele share them. Stone veins affect color, normals and roughness together. Run `node tools/models.mjs rock stele` to rebuild the snow and granite assignments in all three packs.

低档材质单格 128 像素，其他档 256 像素。灯台、香炉、石狮、草垛、松树、路石与碑共用一套图集。石英纹同时影响底色、法线与粗糙度。运行 `node tools/prop-surfaces.mjs` 重建贴图，运行 `node tools/models.mjs rock stele` 重建三档模型中雪和岩石的分区。
