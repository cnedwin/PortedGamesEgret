# 江湖群像与角色模型

游戏、战斗与群像共用 `dream-loader.mjs`。稳定键保留人物、门派、战斗、客栈和居所的命名空间。旧路径只参与解析，运行时不请求角色 GLB。主角在居所与客栈共用造型，王語嫣的战斗与剧情造型也可共用。同一造型的实例共享存活中的只读缓冲、材质和动作，骨架与播放状态分别持有，最后一个使用方释放后清理。

人物衣料的提花纹样和法线由 `dream-surfaces.mjs` 在本地生成。人形使用皮肤、头发、织物、皮革和旧铜分组。兵器按刃口、护手、木柄分组，依角色左右手挂接。五种异兽各有独立几何和动作。若按需导入的人物或异兽模块失败，加载器记录警告并使用 `dream-reserve.mjs` 中的简化蒙皮，保留编号、所需动作和战斗时序。此回退以宿主和加载器静态依赖已经可用为前提。

历史版本 `824fa1c8a1944153644c6c0b9b93bdcccb80211f` 保存了 100 个旧模型文件，合计 80,755,784 字节。原始许可、动作表、素材来源与校验值保留。安装了对应 Git 对象的工作副本可在 JY 下用 `node tools/freeze-dream-cast.mjs --write` 从该固定版本重新生成 `test/baseline/dream-cast.json`。需要查阅旧模型时，在库外用 `git show 824fa1c8:JY/web/jyx2/actors/story-1.glb > /tmp/story-1.glb` 提取指定文件。

- `node tools/measure-dream-cast.mjs 3` 分别报告生成时间、几何缓冲与动作轨道字节数。每次采样后立即释放该角色，累计值不代表同一帧显存占用。
- `node tools/review-dream-cast.mjs <输出目录> --all` 用独立的本机 Edge 会话检查 100 个键和 804 个动作。附加 `--fail` 模拟两个按需模块缺失，附加 `--offline` 则在首个角色显示后断网。每种模式分别指定目录。

## JYX2 平面动作表与历史来源

角色取自 JYX2 固定提交 `773f3e76492f4af277e8c93ced2c8d18ba516f6c`。小蝦米使用 `Zhujue.prefab` 引用的 `Zhujue-mixamo-Running.fbx`、`ZhuJue1 1.mat` 和 `Tex2.png`。段譽使用 `Duanyu.prefab` 引用的 `DuanYu.fbx`、`GJ4_mat.mat` 和 `Purple.jpg`。`manifest.json` 记录模型、材质、贴图、技能配置和动作的源路径与 Git blob。 [JYX2 固定版本](https://github.com/jynew/jynew/tree/773f3e76492f4af277e8c93ced2c8d18ba516f6c)

| 动作 | 本地使用 |
| --- | --- |
| 待机 | 小蝦米使用 JYX2 `Mainrolestand_loop`，段譽使用角色专属 `DuanyuStand`。 |
| 移动 | 两人使用 JYX2 控制器引用的 `map_Mainrolemove`。 |
| 攻击 | 小蝦米使用野球拳现行技能配置绑定的 `PingyizhiAttack`，段譽使用六脉神剑技能配置绑定的 `Liumaishenjian`。完整源动作重采样至 12 帧，KYS 中用 0.48 秒显示。 |
| 受击 | 两人使用 JYX2 全局战斗配置引用的 `StandardBeaten`。 |
| 格挡、闪身、倒地 | 在相同角色骨骼上制作 KYS 模式 3 的动作变体。格挡用角色战斗待机曲线作底，闪身用移动曲线作底，倒地基于受击姿势加本地跌倒变体。 |

离线转换从 FBX 读取网格、UV 和蒙皮，再用 Unity `.anim` 的手脚目标、根姿态与躯干曲线重定向到角色骨骼。Unity Humanoid 重定向器和角色材质由浏览器端转换近似，手指、材质光照和姿态细节可能与 Unity 输出有差别。Egret 游戏运行时按 KYS 朝向与状态选择 PNG 帧。伤害与角色坐标由原战斗逻辑计算。

小蝦米与段譽各有 7 张动作表，每表 4 个朝向。每格为 96×112，脚底锚点固定 `(48,81)`。帧从左至右排列，朝向从上至下为 KYS `0、1、2、3`。源动作与生成人物均仅用于这次本地移植。 [原项目素材协议](https://github.com/jynew/jynew/tree/773f3e76492f4af277e8c93ced2c8d18ba516f6c/COMMUNITY_LICENSE_FOR_JYX2)

战斗 48 加入林平之的 JYX2 原版角色模型和贴图。战斗 133 加入何太沖、唐文亮、岳不群和慕容復。新增角色使用同一转换流程，各有 7 张四朝向动作表，每格 128×128，脚底锚点 `(64,89)`。移植为林平之和岳不群选用松风剑法动作，为唐文亮选用平一指的攻击动作，为何太沖选用两仪剑法动作，为慕容復选用慕容剑法动作。KYS 技能判定仍使用各角色的原技能 ID。`manifest.json` 记录每个动作的来源。
