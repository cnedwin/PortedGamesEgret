# 航海世家 · 四港与六条外海线

地图按现实中的东亚和东南亚海岸绘制。玩家看到的港名标在古城或市区，船标从港外水面出发，到另一端的近海点结束。这样就能保留会安等河口城镇的地理位置，也能让海船始终沿海路行驶。

**仅供游戏使用。** 四个港口来自不同的历史时期，剧情、人物、宝藏和战斗均为虚构。近海点是为游戏选定的停船位置。航路没有复原特定船队的航海日志，也没有校核水深、潮流、现代分道通航制或全部暗礁。切勿用于实际导航。

## 港名为什么标在这里

经纬度采用 WGS 84，顺序为东经、北纬，单位为度。地图投影与航段插值均使用等距圆柱投影。

|编号|港口|城市标注|近海点|资料依据|
|---|---|---|---|---|
|0|泉州 Quanzhou|118.590000, 24.905667|118.860, 24.766|[联合国教科文组织泉州古城坐标，编号 001](https://whc.unesco.org/en/list/1561/maps/)及[宋元海洋商贸中心遗产说明](https://whc.unesco.org/en/list/1561/)|
|1|马六甲 Melaka|102.262500, 2.191667|102.217, 2.131|[马六甲历史城区坐标，编号 001](https://whc.unesco.org/en/list/1223/maps/)及[海峡贸易港介绍](https://whc.unesco.org/en/list/1223/)|
|2|长崎 Nagasaki|129.870000, 32.750000|129.790, 32.687|[联合国地名专家组所载日本国土地理院市区坐标](https://ungegn.un.org/dashboard/cities/details?id=1396)及[长崎市港史资料](https://www.city.nagasaki.lg.jp/uploaded/attachment/12227.pdf)|
|3|会安 Hội An|108.333333, 15.883333|108.433, 15.860|[联合国教科文组织会安古城坐标及贸易港历史](https://whc.unesco.org/en/list/948/)|

## 每一段怎么走

|连接港口|近海点之间的估算海里|主要途经水域|
|---|---:|---|
|泉州 ↔ 马六甲|1823|福建外海、南海、越南东南外海、新加坡海峡、马六甲海峡|
|泉州 ↔ 长崎|757|台湾海峡北部、东海、九州西侧|
|泉州 ↔ 会安|842|福建外海、南海、海南岛东南外海、占婆岛群南侧|
|马六甲 ↔ 长崎|2556|马六甲海峡、新加坡海峡、南海、台湾海峡、东海|
|马六甲 ↔ 会安|1140|马六甲海峡、新加坡海峡、南海、越南中部海岸外侧|
|长崎 ↔ 会安|1574|东海、台湾海峡、南海、海南岛东南外海|

三条马六甲航线共用绕过马来半岛南端的海峡段，地理位置参照[新加坡海事及港务管理局的海峡范围说明](https://www.mpa.gov.sg/port-marine-ops/operations/vessel-traffic-information-system)。所有长崎航线从九州西面接近，末段绕过港口西南侧的小岛。

[航路模块](src/sim/routes.mjs) 用折线在地图上画出航迹，双向共用同一组经点。为避免船标在高纬或长段忽快忽慢，计算距离时将航段细分至每段经差和纬差均不超过 0.1 度。采用平均半径约 6371 千米的球体模型，用中点纬度修正东西向长度，累加后按[每海里 1852 米](https://nauticalcharts.noaa.gov/publications/docs/distances.pdf#page=57)换算并取整。船标用未取整的累计距离定位，局部海战则使用压缩后的场景尺度。

## 验证与复查

使用 [Natural Earth 公有领域数据](https://www.naturalearthdata.com/about/terms-of-use/)。10m 表示 1∶1000 万比例尺，50m 表示 1∶5000 万比例尺。2026-12-29 将每条航线的完整折线与以下四层逐一求交，六组往返航线的 24 项检查都没有接触或穿过图层。另对制作游戏底图所用的 50m GeoJSON 做了同样的验证。小尺寸海图的描边可能盖住海峡一侧的像素，几何检查以船标所走的中心线为准。

- [10m Land](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/) 5.1.1
- [10m Minor Islands](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-minor-islands/) 4.1.0。该层还收录了主陆地图层未包含的海岛。
- [10m Reefs](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-reefs/) 4.1.0
- [50m Land](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) 4.1.0

版本取自各下载包中的 VERSION.txt。游戏运行时无需下载这些数据。日常执行 `node --test test/routes.test.mjs` 验证坐标顺序、端点、航程、海峡、双向定位以及已验证折线的校验值。调整经点后，应先复查相交情况，再更新测试里的校验值。

复查时从以上四页取得同名 Shapefile ZIP 包放入临时目录，用环境变量 `ROUTE_DATA` 指向该目录。以下命令在 Tidewake 目录运行。Python 仅用于离线复查，使用 pyshp 3.1.10 和 Shapely 2.0.7。

```sh
node --input-type=module - <<'JS' > "$ROUTE_DATA/legs.json"
import {route} from './src/sim/routes.mjs';
const paths={};
for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)paths[a+'-'+b]=route(a,b);
console.log(JSON.stringify(paths));
JS
python3 - "$ROUTE_DATA" <<'PY'
import hashlib, json, sys, zipfile
from pathlib import Path
import shapefile
from shapely import LineString, box, make_valid, prepare, union_all
from shapely.geometry import shape

base = Path(sys.argv[1])
routes = json.loads((base / "legs.json").read_text())
assert len(routes) == 6
region = box(100, 0, 133, 34)
for name in ["ne_10m_land", "ne_10m_minor_islands", "ne_10m_reefs", "ne_50m_land"]:
    archive = base / (name + ".zip")
    with zipfile.ZipFile(archive) as package:
        version = package.read(name + ".VERSION.txt").decode().strip()
    print(name, version, hashlib.sha256(archive.read_bytes()).hexdigest())
    pieces = []
    with shapefile.Reader(str(archive)) as layer:
        for record in layer.iterShapes():
            geometry = shape(record.__geo_interface__)
            if not geometry.is_valid:
                geometry = make_valid(geometry)
            if geometry.intersects(region):
                pieces.append(geometry.intersection(region))
    assert pieces
    mask = union_all(pieces)
    prepare(mask)
    for pair, trip in routes.items():
        line = LineString(trip["points"])
        assert region.contains(line) and mask.disjoint(line), (pair, name)
        print("  ", pair, trip["nm"], "nm", "clear")
PY
```
