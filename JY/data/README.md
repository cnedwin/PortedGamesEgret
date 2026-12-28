# 江湖侠客梦的分组资料与离线使用

通过 HTTPS 或 localhost 打开 JY。常规联网进入时，浏览器校验 `full-game.json` 和首个 `core` 组。选择新角色或继续旧档后，服务线程按实际目的地读取所需资料。访问过的公开客户端资源会留在当前版本的离线缓存中。首次访问其他地区和战斗可能需要联网。

在 JY 入口加 `?offline=1` 可选择预备全部游戏分组、客户端、场景和群像资源。此项会下载大量数据，请预留足够空间。准备阶段可取消和重试。预备完成后仍应在同一浏览器、同一域名与端口打开 JY。切换站点、浏览器清理站点数据或系统回收存储都可能让离线副本失效。更新后可重新准备。个人存档始终位于独立的 `kys-egret-port/saves`。

## 分组契约

- 原始数据受 [项目许可](../ASSETS.md) 约束，只随本非商业 Demo 使用。构建脚本只读本机已获准使用的基线归档。它不会下载或重新编码音画。
- `full-game.json` 使用版本 2。文件名由本地分组名和哈希前缀生成。浏览器校验完整清单及每个压缩分组的 SHA-256，拒绝重定向和跨源请求。每个 `.jyg` 是一个独立的无头 DEFLATE 流，解压后按清单中的文件次序和字节数读取。失败请求有限次续传，校验不通过不写入缓存。
- `core` 保留原始初档、配置、等级与离队表、战斗目录、691 和 692，并使用同一读取函数在构建时解析 SQLite 表。原生存档往返和自备资料导入仍可使用 SQLite。初档身份为 `af6ebc58e4d45393346858a429bbb95eb2526416838c535b3bb846d3dd9313bb`。
- 室内图集按小虾米居、客栈、共用图块和其他编号段划分。索引保留旧图号、次序、锚点和原始压缩记录位置。游戏只读所需帧。离线校验工具可逐字节还原旧图集。地图层、战场、角色动作、头像、物品、脚本与音画各自按需读取。读包器同时执行至多三个分组请求，解压数据缓存上限 8 MiB，游戏持有的贴图、网格和已解析对象另计。
- 原包 1,664 项中的 1,579 项保留原字节。旧桌面标题和云图等 85 项仅在 Git 基线保留，逐项原因与哈希见 [排除清单](../tools/hosted-exclusions.json)。浏览器和本地接口支持的 203、205 两张标题图仍在。
- 在浏览器中导入自备的 4in1 归档或 game 目录会建立独立的本机资料版本。完成验证之后才激活。已存在的正常导入继续使用，线上更新不改写手动或自动存档。

## 重建和验证

从仓库根目录运行。仅在重新分组时需要本机的原始归档，来源提交为 `824fa1c8a1944153644c6c0b9b93bdcccb80211f` 的 `JY/data/jy-original.7z`。请勿将该文件重新加入当前树。

```sh
node JY/tools/build-hosted-groups.mjs /local/approved/jy-original.7z
node --test JY/test/hosted-groups.test.mjs JY/test/hosted-pack.test.mjs
```

还原共享引擎并完成客户端修改后，先刷新预载提示，再刷新离线清单。Pages 的 GLB 打包在此之后执行。离线校验依据解包后的内容，文本比较统一换行符。

```sh
node --experimental-vm-modules JY/tools/generate-startup-preloads.mjs
node JY/tools/build-offline-client.mjs
node JY/tools/build-offline-client.mjs --check
node JY/test/hosted-offline-browser.mjs /path/to/evidence/resume
node JY/test/hosted-client-browser.mjs /path/to/evidence/offline
node JY/test/hosted-import-browser.mjs /local/approved/jy-original.7z /local/approved/game /path/to/evidence/import
```

浏览器用例只创建隔离的回环站点和临时 Playwright 上下文。第一个用例从 Git 读取上述基线的存档模块写入测试档。第二个用例要求真正的 Pages 压缩传输，阻止直接请求 GLB。第三个用例使用提供的合法本机资料验证两种导入与失败恢复。

检查实际 Pages 产物时，向前两个浏览器用例传入已完成引擎合并和场景打包的站点根目录。第二个用例挂载到本机的 `/Demo/`，核验预载、共享模块身份、同一页面内的重复请求、离线清单与三个渲染入口的 SHA-256，并断网打开河洛客栈和群像。

```sh
node JY/test/hosted-offline-browser.mjs /path/to/evidence/pages-resume /path/to/packed-site
node JY/test/hosted-client-browser.mjs /path/to/evidence/pages-offline /path/to/packed-site
```
