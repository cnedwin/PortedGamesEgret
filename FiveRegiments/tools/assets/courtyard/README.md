# 校场与战场场景美术 · Courtyard and battlefield art

八个场景共用 32 类原创程序模型。生成器离线绘制几何、顶点色、材质图集和校场天气贴图。构建过程无需输入旧模型、联网生成服务或密钥。

Eight places share 32 original prop designs. Local code builds each mesh, its vertex colours and its surface maps. Rebuilding uses no input models, hosted generation service or API keys.

## 重建 · Rebuild

从 FiveRegiments 目录运行。JPEG 编解码器只在生成资产时使用，可单独装到仓库外。以下命令会覆盖全部 96 个场景 GLB 和 4 张校场天气贴图。

Run from FiveRegiments. Only the authoring tool needs the JPEG codec. The following example installs it in a separate tools directory, then overwrites the 96 prop GLBs and the four county weather maps.

```sh
art_tools=$(mktemp -d)
npm install --prefix "$art_tools" --no-save --ignore-scripts jpeg-js@0.4.4
NODE_PATH="$art_tools/node_modules" node tools/assets/courtyard/build.mjs
node --test test/courtyard-art.test.mjs test/environment-detail.test.mjs test/model-assets.test.mjs
```

本机已有 jpeg-js 0.4.4 时，设置 NODE_PATH 并运行生成命令即可离线重建。输出按模型列出高、中、低三档的三角形数与字节数。

With jpeg-js 0.4.4 already installed, run the build command offline. The log reports triangle and byte counts in high, mid and low order for each model.

## 源文件 · Sources

| 文件 · File | 内容 · Contents |
|---|---|
| [mesh.mjs](mesh.mjs) | 米制曲面、硬边、分段与 GLB 导出 · Parametric surfaces, hard edges, tessellation and glTF 2.0 export |
| [architecture.mjs](architecture.mjs) | 门阙、宫殿、城墙、亭楼与烽燧 · Gates, palace, ramparts, pavilion and towers |
| [camp.mjs](camp.mjs) | 旌旗、营帐、陈设、车马与物资 · Standards, tents, furnishings, cart, stable and stores |
| [garden.mjs](garden.mjs) | 桃树、竹、松、山石、桥、石狮 · Trees, bamboo, rocks, bridge and stone lion |
| [finish.mjs](finish.mjs) | 朱漆、织物、砖石、瓦垄、青铜与日乌纹 · Lacquer, textile, masonry, tiles, bronze and sun-crow motif |
| [weather.mjs](weather.mjs) | 校场晨曦、山影、积水与土壤 · Baked county dawn, ridges, standing water and dirt |
| [build.mjs](build.mjs) | 离线生成入口 · Offline build entry |

汉末风格采用深瓦、木构、玄朱与云纹等设计元素。建筑、色彩和装饰是游戏美术创作。为兼容场景清单，历史文件名仍由关卡引用。ballista 用作仪灯，trebuchet 用作高台，juma 用作木屏，rack 用作挂架。

Dark tiles, timber, black and vermilion lacquer and cloud scrolls inform the late-Han-inspired game art. Some filenames persist for level compatibility. The ballista slot now displays ceremonial lanterns, trebuchet a raised signal platform, juma a timber screen and rack a fabric stand.

## 数据约定 · Asset contract

- 每档单网格与单不透明材质，内嵌三张 JPEG。位置和法线使用浮点，顶点色和 UV 分别为归一化字节和无符号短整数。每档直接改变建模分段及装饰密度。
  Each file contains one mesh, one opaque material and three embedded JPEGs for base colour, tangent-space normals and metallic-roughness. Positions and normals are floats. Vertex colour and UVs use normalized bytes and unsigned shorts. Each quality tier has its own tessellation and decorative detail.
- 碰撞物以底座或树干中心为原点，Y 向上。朝向和缩放由 [stage.mjs](../../../src/view/stage.mjs) 控制。天际线由 [environment-detail.mjs](../../../src/view/environment-detail.mjs) 生成，不参与碰撞。
  Collidable models use the centre of the base or trunk as their origin with Y up. The stage controls scale and orientation. A separate static skyline sits outside the playspace and has no collision.
- 天气贴图基于仓库现有的 Poly Haven 公有领域素材 [Raked Dirt](https://polyhaven.com/a/raked_dirt) 和 [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，采用 [CC0](https://polyhaven.com/license)。保留原始 JPG 作为重建输入。
  Weather generation uses the two existing CC0 Poly Haven sources linked above. Keep the original raked_dirt maps and the partly cloudy equirectangular JPEG as build inputs. The resulting county_clay set and county_dawn panorama occupy the existing three ground texture slots and one sky slot.
