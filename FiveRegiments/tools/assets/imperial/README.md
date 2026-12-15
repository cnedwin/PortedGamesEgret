# 五营角色与战马

在 FiveRegiments 目录运行以下命令。生成器只在开发时使用两个固定版本的依赖。已经安装后可离线重建。正式游戏使用随引擎提供的 GLB 解码器。

```sh
deps="$(mktemp -d)"
npm install --no-save --no-audit --no-fund --prefix "$deps" jpeg-js@0.4.4 meshoptimizer@0.23.0
export NODE_PATH="$deps/node_modules"
node tools/assets/imperial/build.mjs --check
node --test test/imperial-characters.test.mjs
```

`--check` 在内存中重建并逐字节比较文件，不写入资产。去掉此参数可生成全部 18 个文件。指定名字可单独生成，例如 `node tools/assets/imperial/build.mjs yulin tiger`。用 `IMPERIAL_OUT` 指定临时输出目录，用 `IMPERIAL_TIER` 限定 high、mid 或 low。更改人物低档资产后，先运行 `node tools/sync-actor-motion.mjs` 更新动作索引，再运行 `node tools/compose-seated-motion.mjs` 更新引用这些索引的骑乘资源。用 `node --test test/seated-motion.test.mjs test/neck-fit.test.mjs` 复查。

- `mesh.mjs` 从各自已提交的 high.glb 中读取节点层级、绑定姿态和关节顺序。三个档位共享这些数据。网格、法线、UV、权重、逆绑定矩阵和贴图由代码重建。请保留 high.glb 作为骨架来源。
- `roster.mjs` 统一记录成年角色的性别、甲衣类别和服装款式。羽林卫、陷阵营、银翎卫为男性，虎步、武射史为女性。这些信息会写入每份角色 GLB 的 `meshes[0].extras`，不影响运行时骨架或动作。
- `tailor.mjs` 按躯干和四肢的实际长度裁剪交领、窄袖、革带、札甲、开衩下摆与靴。人物以毫米为单位，沿自身左侧、上方和前方分别为正 X、Y、Z。
- `portrait.mjs` 用同一组面部参数控制轮廓、眼睑与着色，并区分帻巾、发髻和兜鍪。
- `horse.mjs` 按现有骑乘坐标制作马身和鞍具，保留步态代码引用的骨名。`horse-head.mjs` 沿马脸斜轴塑造眼窝、鼻翼与下颌。步态由游戏驱动。
- `surface.mjs` 为每个角色生成基础色、法线、金属度与粗糙度三张图。每个文件只提交一份蒙皮网格和一种材质。
- `test/imperial-characters.test.mjs` 分别核对角色设定与三档 GLB 的身份信息，经引擎解码后检查三档共用骨架、非根骨权重、法线、UV、重叠三角形和面数上限。

## 颈肩与材质复核

在 PC 浏览器为五营各留一组固定机位的正脸、左右侧面和侧逆光半身。按相同画质、光照、动作帧对比。重点检查虎步下巴与领口的间距、耳后到肩背的过渡、跑动低头和银翎卫转头时盔沿与肩甲的位置。战马另核对正面、侧面、斜前方与骑乘全身。检查顺光过曝、眼睛泛白、鼻翼硬边和毛发反光。

`test/neck-fit.test.mjs` 按图集坐标采样选人姿势的下巴、头顶和前领口，比较它们与肩关节的相对高度。改动图集排布后需核对采样位置和同机位实景。测试只覆盖指定的待机帧，转头、跑动和战技仍需回看。
