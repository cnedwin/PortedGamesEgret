// Add one entry and a matching media/<id>/ directory when adding a case.
// A feature's source is relative to the game's folder.
export const FEATURED_ID = 'snow';

export const GAMES = [
  {
    id: 'tidewake', folder: 'Tidewake', kind: '3d',
    scenes: [
      { zh: "泉州 · 双塔下的单桅快艇正待起航", en: "Quanzhou · A sloop ready to sail beneath the twin pagodas" },
      { zh: "环球志 · 从泉州向东越过日期变更线，前往檀香山", en: "World atlas · A course from Quanzhou to Honolulu across the date line" },
      { zh: "接舷战 · 伊内丝在甲板上迎战黑帆提督", en: "Boarding action · Inés faces the admiral on deck" },
    ],
    zh: "航海世家", en: "House of Sails",
    genre: { zh: "航海冒险 RPG", en: "Seafaring RPG" },
    summary: { zh: "从泉州扬帆，驶向 28 座历史港口。出港后去石拱下探秘、打捞沉船，或追上远处的商船换补给。也可以拉开炮线迎击海盗。途中随时抛锚、改港，何时靠岸由你决定。", en: "Sail from Quanzhou across a network of 28 historic ports. Investigate the sea arch, salvage wrecks, trade for supplies or turn your guns on pirates. Drop anchor, change course and decide when to dock." },
    features: [
      {
        title: { zh: "瞭望、抛锚与改航", en: "Open sea, on your terms" },
        description: { zh: "选自由远航，从瞭望里标记船影或岛礁。追上商船可以打招呼、换补给，也可以冒着损失声望的风险劫掠。遭遇海盗时拉开炮线，用链弹打坏船帆，靠近后抛钩登船。", en: "Pick Open sea and mark an island or sail in the lookout. Hail a trader for supplies, or risk your standing by raiding. Fire chain shot at pirate sails and close in to board." },
        source: 'src/sim/crossing.mjs',
      },
      {
        title: { zh: "28 港与 48 条双向航线", en: "28 ports, 48 sea lanes" },
        description: { zh: "打开环球志选定目的地。想去檀香山，可以沿长崎外海东渡太平洋。在航海图上看风雨、估运费，比较两地收购价再决定带什么货。", en: "Plot a voyage to Honolulu across the Pacific by way of Nagasaki. Check the weather, freight and local prices before you load the hold." },
        source: 'src/sim/routes.mjs',
      },
      {
        title: { zh: "沿潮线登岛", en: "Follow the tide line" },
        description: { zh: "沿湿润的礁石和盐草寻找潮间带的宝箱。涨潮时先抛钩，等退潮再取潮印。白鹭根据海拔分布草木，给登岛路线留出空隙。", en: "Look for a chest among wet rocks and salt grass. Set a hook at high tide and wait for the water to recede. Egret places coastal plants by elevation while keeping the path clear." },
        source: 'src/view/coastal-nature.mjs',
      },
      {
        title: { zh: "七种龙骨与十二张地方船图", en: "Seven hulls and twelve regional plans" },
        description: { zh: "在同一航区的两港分别回信，解锁当地船图。把单桅快艇换成三角帆船，或在西班牙大帆船的龙骨上装配哈瓦那炮舰，比较转向、速度和火力。", en: "Answer two port letters to unlock a local design. Rig a lateen dhow or fit out a Havana warship on a Spanish hull, trading speed and handling for firepower." },
        source: 'src/view/ship.mjs',
      },
      {
        title: { zh: "船长与船员", en: "Captain and crew" },
        description: { zh: "船长指挥全舰队，船员各有驻舱专长。选一人同行，施展特长积累实践，完成个人委托后从回信中获得突破信物。", en: "The captain commands the fleet while specialists staff individual ships. Choose a companion, put their talent to work and complete a personal commission to earn a keepsake for mastery." },
        source: 'src/sim/training.mjs',
      },
    ],
  },
  {
    id: 'ironclad', folder: 'IroncladBlitz', kind: '3d',
    scenes: [
      { zh: "野战机库 · 斗牛犬 M4 在整备台上待命", en: "Field hangar · M4 Bulldog on the service lift" },
      { zh: "峡谷前哨 · 坦克击碎砖墙，在基地左侧打开火力通道", en: "Canyon Outpost · Opening a firing lane through the wall beside the base" },
      { zh: "终章讨伐 · 幻影 X7 穿过炮火迎战陆地巡洋舰", en: "Final raid · X7 Phantom faces the Landcruiser across a shattered barricade" },
    ],
    zh: "钢铁狂潮：重装战区", en: "Ironclad Blitz",
    genre: { zh: "3D 坦克射击", en: "3D tank battle" },
    summary: { zh: "驾驶四大欧美潮玩重装战车守护基地能量核心。利用 360° 独立炮塔与墙壁几何跳弹隔墙狙杀，一炮削开 2×2×2 红砖掩体、引爆链式油桶，同屏双人并肩迎战多炮塔陆地巡洋舰首领。", en: "Command four stylized heavy tanks to defend your HQ Core. Bank 360° ricochet shots around titanium corners, shatter 2×2×2 brick cover into bouncing debris, chain-detonate fuel barrels, and team up in 2P co-op against the multi-turret Landcruiser Anvil boss." },
    features: [
      {
        title: { zh: "分件装甲与独立履带", en: "Articulated armor and track links" },
        description: { zh: "四款底盘和陆地巡洋舰共用分件网格。左右履带按车速与转向独立滚动，开火时炮管后坐，受击时装甲板可以脱落。", en: "Four tanks and the Landcruiser use articulated meshes. Track links respond to travel and turning, barrels recoil and reactive plates break away on impact." },
        source: 'src/view/tank-models.mjs',
      },
      {
        title: { zh: "2×2×2 微体素破坏与几何跳弹", en: "Sub-block masonry and wall ricochets" },
        description: { zh: "全图掩体由两批实例化网格绘制，单发可削掉半边砖墙开辟射击孔；激光瞄准线实时预演一阶墙壁跳弹轨迹与锁定落点。", en: "Two instanced batches draw every destructible sub-block so a single shell carves half-wall firing notches, while a 3D laser sight previews one-bounce bank shots." },
        source: 'src/view/arena3d.mjs',
      },
      {
        title: { zh: "刚体弹跳碎砖与分块多光源", en: "Bouncing debris and tiled dynamic lights" },
        description: { zh: "崩落的砖石与装甲残片在地面二次弹跳滑行；飞行曳光弹、GPU 跳弹金属火花束与爆炸火球通过屏幕分块多光源实时照亮残垣。", en: "Shattered bricks and armor plates bounce across the floor while tracer ribbons, GPU ricochet sparks and blast flashes light nearby ruins via screen-tiled point lights." },
        source: 'src/view/shatter-vfx.mjs',
      },
      {
        title: { zh: "双后端冲击波折射与时空凝滞", en: "Shockwave refraction on WebGL2 and WebGPU" },
        description: { zh: "GLSL 与 WGSL 双语自定义后处理在重炮殉爆与清场核弹时叠加球形空气折射冲击波与径向色差，支持 backend=webgpu 无缝切换。", en: "A dual GLSL/WGSL custom post-processing pass adds spherical air-refraction shockwaves, radial chromatic aberration and Chrono Stasis grading across WebGL2 and WebGPU." },
        source: 'src/view/post-fx.mjs',
      },
      {
        title: { zh: "工业铜管战歌与清脆跳弹音景", en: "Synthesized brass score and ricochet foley" },
        description: { zh: "32 kHz 立体声实时合成工业电子铜管战歌与首领曲，配齐重炮轰鸣、磁轨电弧、金属跳弹回响与砖墙崩塌音效。", en: "Procedural 32 kHz stereo synthesis drives industrial-brass combat themes alongside punchy cannon blasts, plasma rail snaps, metallic ricochet pings and crumbling masonry." },
        source: 'src/audio/sound.mjs',
      },
    ],
  },
  {
    id: 'skybound', folder: 'SkyboundPress', kind: '3d',
    scenes: [
      { zh: "卷首 · 小墨狸站在印坊的第一块活字上", en: "Opening page · The ink fox waits on the first block of type" },
      { zh: "雨霁开版 · 向左跃砚拾「春」，向右沿墨珠加速", en: "After the rain · Leap left for gold type or follow the beads on the right" },
      { zh: "春雨落 · 空中再跳，墨翼从披风两侧展开", en: "Spring rain · Jump again in midair to unfurl ink wings" },
    ],
    zh: "云上活字局", en: "Skybound Press",
    genre: { zh: "平台跳跃", en: "Platform adventure" },
    summary: { zh: "带小墨狸跑过云海上的梨木活字。绕砚收墨珠，六颗疾行。跃砚拾金字，三字成句，展翼再跳。穿过山风岔路，集齐朱印，印出一封短笺。", en: "Run across floating type with the ink fox. Skirt inkstones for a six-bead speed boost or leap over them to collect three gold letters and earn a midair jump. Find three red seals to print a letter." },
    features: [
      {
        title: { zh: "活字与落墨", en: "Movable type" },
        description: { zh: "脚下的活字随落地按下、回弹，墨迹在纸面晕开。相同的字模用实例化网格成批绘制，着墨后的颜色逐块变化。", en: "Each block sinks and springs back as ink spreads underfoot. Instanced meshes draw repeated type in batches while each block changes colour independently." },
        source: 'src/press.mjs',
      },
      {
        title: { zh: "骨骼动画与残影", en: "Skeletal animation and ghosts" },
        description: { zh: "小墨狸的耳朵、披风和蓬尾都绑在一副 32 根骨骼的骨架上。最佳成绩的残影共用网格和毛色贴图，用另一副骨架重跑自己的路线。", en: "A 32-bone rig carries the fox’s ears, cape and tail. The ghost of your best run shares the meshes and fur texture but follows its own path on a separate rig." },
        source: 'src/fox.mjs',
      },
      {
        title: { zh: "墨珠引路", en: "A trail of ink beads" },
        description: { zh: "贴地的墨珠带你绕开砚台，升起的珠串提示起跳。拾取时，珠子化作一圈金屑。每集六颗就能加速，沿途的风线也会亮起。", en: "Low trails lead around inkstones. Rising arcs mark jumps. Each bead bursts into gold flecks on contact, and every sixth bead brings a burst of speed and streaks of wind." },
        source: 'src/trail.mjs',
      },
      {
        title: { zh: "计时与集句", en: "Printing a verse" },
        description: { zh: "青金字盘随进度换句。拾满一句，空中再按跳跃就会展开墨翼。结算时，纸笺上会留下拾到的字。", en: "A new line appears as you run. Finish one and press jump again in the air to open your wings. The results page shows every character you found." },
        source: 'src/ui/running.mjs',
      },
      {
        title: { zh: "脚步里的节拍", en: "Music in motion" },
        description: { zh: "三卷各有一支曲子。脚步随步幅落下，踩上折桥会听见纸响。成句时伴奏放轻，展翼时风声和弦音接上。", en: "Each volume has its own score. Steps follow your stride and folded bridges rustle. The music dips as you finish a verse, then wind and strings join your wing jump." },
        source: 'src/audio/score.mjs',
      },
    ],
  },
  {
    id: 'shanhai', folder: 'Shanhai', kind: '3d',
    scenes: [
      { zh: "流波雷渊 · 武卒与月下楼阁", en: "Tidal Thunder · The warrior and the moonlit pavilions" },
      { zh: "崇吾天瀑 · 蛮蛮双翼与浅滩", en: "Skyfall Rapids · Manman above the shoals" },
      { zh: "钟山永夜 · 烛阴与冰面日晷", en: "Endless Night · Zhuyin and the frozen sundial" },
    ],
    zh: "山海·夺天", en: "Shanhai — The Stolen Heavens",
    genre: { zh: "神话动作 RPG", en: "Mythic action RPG" },
    summary: { zh: "选四位执印者之一，踏过十域，沿 16 条转职路线成长。翻滚闪过夔的落雷，再借雷反击。祭坛前看清首领招式和宝箱奖励，决定求稳还是挑战。", en: "Choose one of four heroes and follow one of 16 paths through ten realms. Roll past Kui’s lightning and turn it back on him. Weigh each boss challenge against the treasure in its chest." },
    features: [
      {
        title: { zh: "四位执印者", en: "Four heroes" },
        description: { zh: "选角时可直接试用 16 种二转职业，带药演武或无药夺印。四份主线存档彼此独立，退出试炼即可回到原来的选择。", en: "Try 16 final paths before choosing a hero. Practice with potions or earn medals without them. Each hero keeps a separate campaign." },
        source: 'src/origins.mjs',
      },
      {
        title: { zh: "蛊雕振翼与九尾分影", en: "Wings and nine tails" },
        description: { zh: "专属异兽在玩家接近时载入骨骼模型。蛊雕收翼潜袭，九尾狐展开尾扇，动作跟随战斗预警。", en: "Rigged beasts load on approach. Gudiao folds its wings for a dive and the Fox fans its tails in time with the attack warnings." },
        source: 'src/actors/flight.mjs',
      },
      {
        title: { zh: "从流波到钟山", en: "Ten realms" },
        description: { zh: "流波的月光随海浪起伏，浪花沿着礁岸退去。白鹭的海岸预设决定涌浪尺度，桥下水影和岸边白沫共用一张水深图。十章各有 21 个区域，先构建近景，换章时释放旧场景和灯光。", en: "Moonlight rolls over the waves at Liubo. An Egret coast preset sets the swell scale, while pier shadows and foam share a depth chart. Each realm builds nearby areas first and releases its scene and lights on exit." },
        source: 'src/environment.mjs',
      },
      {
        title: { zh: "九宫落星与昼夜龙息", en: "Starfall and dragon breath" },
        description: { zh: "地面预警按招式分批绘制。陆吾落星时循九宫次序找生门，迎战烛阴时留意白昼扩散的热浪和夜里收拢的寒霜。", en: "Batched ground warnings reveal a safe square as Luwu calls down stars. Watch Zhuyin’s heat spread by day and frost close in at night." },
        source: 'src/actors/signals.mjs',
      },
      {
        title: { zh: "山海录与十域征印", en: "Bestiary and Realm Marks" },
        description: { zh: "击败守卫和首领，解锁 40 枚兽印与对应战法。通关后可重访十章，在三重难度下挑战零阵亡与精准反击，争取集齐 30 枚征印。", en: "Collect 40 seals to reveal enemy tactics. Revisit each realm for 30 marks, including a Depth III clear with three counters and no deaths." },
        source: 'src/ui/conquest.mjs',
      },
    ],
  },
  {
    id: 'fps', folder: 'FPS', kind: '3d',
    scenes: [
      { zh: "青岚水电站 · 堆场交锋", en: "Qinglan station · Cargo yard encounter" },
      { zh: "水电站 · 第一人称视角", en: "Hydro station · First-person view" },
      { zh: "厂区 · 情报终端", en: "Power station · Intelligence terminal" },
    ],
    zh: "断流行动", en: "Operation Cutoff",
    genre: { zh: "第一人称射击", en: "First-person shooter" },
    summary: { zh: "穿越青岚水电站的堆场与厂房，完成任务后撤离。", en: "Cross a hydro station’s yard and powerhouse, finish the objective and extract." },
    features: [
      {
        title: { zh: "级联阴影与分块灯光", en: "Cascaded shadows and tiled lights" },
        description: { zh: "三级级联阴影覆盖整个厂区；十几盏探照灯和路灯由引擎按屏幕分块照亮，第八盏以后的也照样亮。", en: "Three shadow cascades cover the station, and the engine lights its dozen floodlights and lamps by screen tile, those past the eighth included." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "蒙皮士兵与布娃娃", en: "Skinned soldiers and ragdolls" },
        description: { zh: "士兵是 16 根骨骼的连续蒙皮网格，持枪、行走和蹲下由代码驱动，中弹后交给引擎的布娃娃倒地。", en: "Soldiers are continuous meshes on sixteen-bone skeletons, posed in code to aim, walk and crouch, and they fall as engine ragdolls when shot." },
        source: 'src/soldier.mjs',
      },
      {
        title: { zh: "雨夜湿地与后期", en: "Wet ground and post-processing" },
        description: { zh: "平面反射映出湿地面，弹孔是贴花；SSAO、景深、泛光和大气散射按三档画质取舍。", en: "A planar reflection mirrors the wet ground and bullet holes are decals; SSAO, depth of field, bloom and atmospheric scattering follow three quality tiers." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "刚体、导航与角色控制", en: "Physics, navigation and a character motor" },
        description: { zh: "干员由角色控制器在刚体世界里移动；守军在导航网格上寻路，会找掩体、包抄和扔手雷。", en: "The operator moves through a rigid-body world on a character motor, and the militia find their way over a navigation mesh to cover, flank and throw grenades." },
        source: 'src/sim.mjs',
      },
      {
        title: { zh: "WebGL2 与 WebGPU", en: "WebGL2 and WebGPU" },
        description: { zh: "默认用 WebGL2 绘制；在试玩网址里加上参数 backend=webgpu，同一个场景改由 WebGPU 绘制。", en: "WebGL2 draws by default; with backend=webgpu in the address, WebGPU draws the same scene." },
        source: 'src/main.mjs',
      },
    ],
  },
  {
    id: 'snow', folder: 'SnowTemple', kind: '3d',
    imageFocus: '75% center',
    scenes: [
      { zh: "雪夜 · 踏雪上路", en: "Snowy night · The road ahead" },
      { zh: "草料场 · 格挡反击", en: "Fodder yard · Guard and counter" },
      { zh: "山神庙 · 陆谦第二阶段", en: "Mountain temple · Lu Qian's second phase" },
    ],
    zh: "风雪山神庙", en: "Snow at the Mountain Temple",
    genre: { zh: "武侠动作", en: "Wuxia action" },
    summary: { zh: "风雪夜，林冲从草料场一路打到山神庙。", en: "Fight through a snowy night as Lin Chong, from the fodder yard to the mountain temple." },
    features: [
      {
        title: { zh: "glTF 蒙皮角色", en: "Skinned glTF characters" },
        description: { zh: "林冲、陆谦和庄客是引擎载入的 glTF 蒙皮模型，各有一副骨骼，三档精度可由玩家选择。", en: "Lin Chong, Lu Qian and the farmhands are skinned glTF models loaded by the engine, each on its own skeleton, in three levels of detail." },
        source: 'src/view/characters.mjs',
      },
      {
        title: { zh: "风中枯草与着色器特效", en: "Wind-blown grass and shader effects" },
        description: { zh: "成片枯草是实例化网格，随风起伏、被人拨开；枪光、法阵和预警由自定义片元着色器画出。", en: "Fields of dry grass are instanced meshes that sway and part as people pass; the spear light, formations and warnings are custom fragment shaders." },
        source: 'src/view/scenery.mjs',
      },
      {
        title: { zh: "湿石板倒影与分块火光", en: "Wet flagstones and tiled firelight" },
        description: { zh: "最高画质下湿石板有平面倒影；地上的火和着火的人由引擎按屏幕分块照亮。", en: "At the highest quality the wet flagstones carry a planar reflection, and fire on the ground and burning men are lit by screen tile." },
        source: 'src/view/view.mjs',
      },
      {
        title: { zh: "动态分辨率", en: "Dynamic resolution" },
        description: { zh: "自动画质在设备和画质档的上限内，按帧率升降实际绘制分辨率。", en: "Automatic quality raises and lowers the drawing resolution with the frame rate, within the device and preset ceiling." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "原生 2D 叠加界面", en: "Native 2D overlay" },
        description: { zh: "标题、设置、枪谱和战报是 3D 画面上的白鹭 2D 界面，按安全区排版，转屏时不重建场景。", en: "The title, settings, spear manual and battle report are Egret 2D interface over the 3D scene, laid out in the safe area and kept through a turn." },
        source: 'src/ui/host.mjs',
      },
    ],
  },
  {
    id: 'regiments', folder: 'FiveRegiments', kind: '3d',
    scenes: [
      { zh: "卷首 · 五营在晨光下列阵，选择出征路线或翻阅军功簿", en: "Title · Choose a campaign or open the service book as the five regiments assemble at dawn" },
      { zh: "竹林古道 · 陷阵营与虎步在薄雾中交锋", en: "Bamboo path · A Berserker meets a Tiger Step fighter in the mist" },
      { zh: "烽火令 · 暮色中闯入关城，限时擒将", en: "Beacon Orders · Race the clock to defeat the commander at dusk" },
    ],
    zh: "帝国竞技场", en: "Imperial Arena",
    genre: { zh: "第三人称对决与闯关", en: "Third-person duels and campaigns" },
    summary: { zh: "选一营上擂台，连胜五场夺魁。每场过后，你可以先疗伤，也可以为下一场积攒怒气或体力。想换个节奏，就接下「烽火令」，穿过石门关点亮三处烽火，守住粮仓，再趁夜擒将。军功簿里可以佩戴称号，续上各营未完的战局。", en: "Take one regiment through five consecutive duels. Between bouts, heal or invest in rage or stamina for the fights ahead. For a change of pace, take on Beacon Orders. Light three beacons at the pass, hold the depot and pursue a commander at night. Open the service book to wear a title or resume a campaign." },
    features: [
      {
        title: { zh: "原生菜单与键鼠设置", en: "Native menus and PC controls" },
        description: { zh: "在白鹭原生界面中分别调整鼠标换向距离和收招预输入时间。切换设置时保留焦点和滚动位置。", en: "Set mouse stroke length and the input buffer separately. The native settings panel keeps keyboard focus and scroll position as you make changes." },
        source: 'src/screens.mjs',
      },
      {
        title: { zh: "骨骼动画与反向动力学", en: "Skeletal animation and inverse kinematics" },
        description: { zh: "角色在动作捕捉姿态上叠加手脚位置修正。银翎卫骑乘时，身体随马鞍一起起伏。", en: "The animation system adjusts hand and foot positions over the captured poses. The Silver Wing Guard moves with the saddle as the horse strides." },
        source: 'src/view/figure.mjs',
      },
      {
        title: { zh: "八处战场的光与天气", en: "Light and weather across eight battlefields" },
        description: { zh: "五处对决场和三处战役场地各有天光、雾色与地表材质。落花、竹林薄雾和飞雪随场景切换。", en: "Five duelling grounds and three campaign fields have distinct skies, fog and terrain materials. Petals give way to bamboo mist and drifting snow." },
        source: 'src/view/stage.mjs',
      },
      {
        title: { zh: "交锋时的光效与粒子", en: "Contact lighting and particles" },
        description: { zh: "交锋点决定火花和闪光的位置。格挡与弹刀使用不同色温，技能特效随动作阶段变化。", en: "Sparks and flashes appear at the point of contact. Blocks and deflections use different colours, and skill effects follow each phase of the movement." },
        source: 'src/view/effects.mjs',
      },
      {
        title: { zh: "分营存档与续战", en: "Checkpoints by regiment" },
        description: { zh: "存档记录配招、战绩和已选补给。胜出后还没领赏就离开，下次可直接回到选择页。", en: "Each checkpoint records a loadout, scores and supplies. Leave before claiming a reward and resume at the same choice." },
        source: 'src/career.mjs',
      },
    ],
  },
  {
    id: 'starbanner', folder: 'StarBanner', kind: '3d',
    scenes: [
      { zh: "麦浪渡口 · 两军隔着小河对阵，蓝方占下的村庄换上王国的颜色", en: "Wheatwater Ford · The armies face each other across the stream; villages taken by the blue side wear the kingdom's colours" },
      { zh: "双子海湾 · 两军沿着海湾间的窄路推进，双方骑士在中路相遇", en: "Twin Coves · Both armies push along the narrow land between the bays, and the knights meet in the middle" },
      { zh: "龙脊隘口 · 攻击前的战斗预测：双方伤害范围、暴击与反击", en: "Dragonspine Pass · The forecast before a strike: both sides' damage ranges, criticals and the counter" },
    ],
    zh: "星旗战记", en: "Starbanner Tactics",
    genre: { zh: "斜 45 度 3D 卡通渲染战棋", en: "45-degree toon-shaded 3D tactics" },
    summary: { zh: "晨星王国与夜鸦公国在浮空沙盘上对阵：靠村庄收入招兵、占领、推进，击倒敌方指挥官或攻破要塞取胜。伤害、地形、每个兵种的暴击条件、反击、占领、援军、治疗与运输按原作规则还原；十九个兵种、四位原创指挥官与战意技、三张原创地图，全部是原创的卡通渲染 3D 模型，音乐和音效由代码合成。", en: "The Morningstar Kingdom and the Nightraven Duchy meet on a floating diorama: recruit from village income, capture and advance, and fell the enemy commander or break their stronghold. Damage, terrain, each unit's critical condition, counters, capture, reinforcing, healing and carrying follow the original's rules; nineteen units, four original commanders with their rally arts and three original maps, all original toon-shaded 3D models, with music and sound synthesized in code." },
    features: [
      {
        title: { zh: "卡通渲染与墨线描边", en: "Toon shading and ink outlines" },
        description: { zh: "卡通分层光照、边缘光和阵营换色写在着色器钩子里，后期给单位和建筑描上墨线。", en: "Banded toon light, rim light and team colours live in shader hooks, and a post pass inks outlines around units and buildings." },
        source: 'src/view/toon.mjs',
      },
      {
        title: { zh: "骨骼棋子与浮空沙盘", en: "Rigged pieces on a floating diorama" },
        description: { zh: "每个单位一副独立骨骼，动作交叉淡入；树、山、礁石和草丛按实例成批绘制。", en: "Each unit has its own skeleton with cross-faded clips, and trees, peaks, reefs and grass are drawn as instanced batches." },
        source: 'src/view/figures.mjs',
      },
      {
        title: { zh: "战棋规则与电脑对手", en: "Tactics rules and a computer opponent" },
        description: { zh: "移动、攻击和战意技的规则独立于画面，电脑对手在同一套规则里推演每一步。", en: "Movement, attacks and arts follow rules kept apart from the picture, and the computer plans its turns within the same rules." },
        source: 'src/sim/rules.mjs',
      },
      {
        title: { zh: "射线点格与头顶数字", en: "Tile picking and labels over pieces" },
        description: { zh: "鼠标和手指经射线点中格子；单位头顶的生命数字和伤害飘字跟着 3D 位置走。", en: "A ray finds the tile under the mouse or finger, and health badges and damage figures follow the pieces in 3D." },
        source: 'src/play.mjs',
      },
      {
        title: { zh: "原生叠加界面与读屏", en: "Native overlay UI and semantics" },
        description: { zh: "标题到结算都是 3D 画面上的白鹭原生界面，转屏原地重排，控件发布到读屏语义树。", en: "From the title to the results the interface is native Egret UI over the 3D view, reflowed in place on a turn and published to the semantic tree." },
        source: 'src/ui/host.mjs',
      },
    ],
  },
  {
    id: 'nine', folder: 'NineProvinces', kind: '3d',
    scenes: [
      { zh: "开篇插画 · 烽火映都城，主将回望", en: "Illustrated title screen · A commander looks back at the burning capital" },
      { zh: "洛阳南门 · 暮色里的商摊、挑夫和推车", en: "Luoyang at dusk · Traders, porters and a cart outside the south gate" },
      { zh: "夕照南皮 · 冲车帘上的云纹与随车护卫", en: "Nanpi at sunset · The escort and its cloud-embroidered carriage" },
    ],
    zh: "九州烽烟", en: "Nine Provinces Ablaze",
    genre: { zh: "三国沙盒大战略", en: "Three Kingdoms sandbox strategy" },
    summary: { zh: "暮色中的洛阳还在开市，南皮城下已经列阵。选一个年代，领一方诸侯或自立旗号，在七十六座城之间调粮、立券、用人。军团在哪里相遇，战场就在哪里展开。也能从「夕照南皮」直接入战，走近关羽、黄忠和冲车队，再回到阵前下令。", en: "The market is still open in Luoyang as armies gather outside Nanpi. Choose one of five eras, command a faction or raise your own banner. Move grain, sign charters and appoint officers across 76 cities. Battles unfold where armies meet. Jump straight into Nanpi at sunset to inspect Guan Yu, Huang Zhong and the convoy before taking command." },
    features: [
      {
        title: { zh: "流式六角地形", en: "Streamed hex terrain" },
        description: { zh: "3600×2600 的天下按镜头远近流式加载高度块，Worker 计算采样，原生地形流逐块配置地貌并取消已退休的加载请求。", en: "A realm 3,600 by 2,600 streams terrain around the camera. A Worker computes samples; native terrain streams configure each tile and cancel retired load requests." },
        source: 'src/view3d/terrain.mjs',
      },
      {
        title: { zh: "七十六城巡览", en: "Tour the 76 cities" },
        description: { zh: "沿石路走近南门，看挑夫在摊前停步、货车随坡道起伏。临崖的街市筑有挡墙和护栏。切换夕照、晴昼与暮蓝，观察商约和围城怎样改变市集。", en: "Follow the stone road to the south gate. Porters pause at stalls and carts follow the grade. Retaining walls line cliffside markets. Switch between sunset, daylight and twilight to see how trade and sieges change the stalls." },
        source: 'src/view3d/cities.mjs',
      },
      {
        title: { zh: "四时市集与治略", en: "Seasonal fairs and the council" },
        description: { zh: "预看一年钱粮，挑一座城立下季券。三十日后交割，围城、易主和邻城关系都可能改变收益。", en: "Review a year of projected accounts and sign one charter per season. Settlement takes 30 days and depends on sieges, ownership and neighboring relations." },
        source: 'src/sim/fair.mjs',
      },
      {
        title: { zh: "就地交战与阅阵", en: "Command and inspect" },
        description: { zh: "暂停战局，在临阵、近观和全军间切换。近看主将的须发和冠饰、护卫的叠甲与车帘云纹。回到指挥视角，追踪军阵穿过烟尘、抵达城门的过程。", en: "Pause and switch between the ranks, a close-up and the whole formation. Look for individual headdresses, layered armour and embroidered curtains. Return to command and follow the convoy through the dust to the city gate." },
        source: 'src/view3d/battle3d.mjs',
      },
      {
        title: { zh: "原生叠加界面与统一时钟", en: "Native overlay and shared clock" },
        description: { zh: "play3dAttached 统一天下图和原生界面的时钟，原生 3D 标记支持互动与语义；演武与回放使用静态 Graphics 纹理烘焙，遮住天下图时停止隐藏的 3D 提交。", en: "play3dAttached shares a clock for the realm and native UI. Native 3D markers support interaction and semantics; trials and replay bake static Graphics textures and skip fully hidden 3D submissions." },
        source: 'src/view3d/native-host.mjs',
      },
    ],
  },
  {
    id: 'jy', folder: 'JY', kind: '3d',
    scenes: [
      { zh: "江湖行旅 · 霞光里的山河", en: "The journey begins · Mountains at dawn" },
      { zh: "小虾米居 · 序章对白", en: "Xiaoxiami’s house · Prologue dialogue" },
      { zh: "擂台切磋 · 野球拳的目标与体力消耗", en: "Practice duel · Target and stamina cost" },
    ],
    zh: "江湖侠客梦", en: "A Wuxia Dream",
    genre: { zh: "武侠角色扮演", en: "Wuxia role-playing" },
    summary: { zh: "在白鹭 7.7.0 重制版里，从小虾米居出发，与林平之切磋，访客栈、结交同伴，寻找十四天书。向《金庸群侠传》、智冠公司与金庸先生致敬。", en: "In this Egret 7.7.0 remake, spar with Lin Pingzhi, meet companions at the inn and seek the fourteen books. A tribute to Heroes of Jin Yong, Soft-World and Jin Yong." },
    features: [
      {
        title: { zh: "原生数据界面与屏幕栈", en: "Native data views and screen stack" },
        description: { zh: "白鹭原生界面将山水画卷与金色题字叠在一起。按住罗盘行走，翻卷回看对白，在行囊里预览物品后再使用。", en: "Native Egret views layer gold calligraphy over painted mountains. Hold the compass to travel, open the scroll to review dialogue and inspect inventory items before use." },
        source: 'web/jyx2/ui/native/front-end.mjs',
      },
      {
        title: { zh: "三维场景与模型加载", en: "3D scenes and model loading" },
        description: { zh: "高像素密度手机按场景分配绘制像素。大地图预绘相邻地块，折返时复用地表。居所和客栈合批绘制木作、石径和茶具。", en: "On high-density phones each scene has its own pixel budget. The world prepares nearby terrain and reuses it on return. Woodwork, stone paths and tea sets draw in batches." },
        source: 'web/jyx2/scene/native-inn-view.mjs',
      },
      {
        title: { zh: "江湖群像与动作", en: "Cast and motion" },
        description: { zh: "从袍摆、发髻到五兽的步态，每个出场入口都能在群像页转身近看、暂停和拖动动作进度。", en: "Inspect robes, hair and the movements of five creatures. Turn each model, pause a clip or scrub through its poses in the cast gallery." },
        source: 'web/dream-gallery.mjs',
      },
      {
        title: { zh: "战场光影与出招预览", en: "Battlefield lighting and attack previews" },
        description: { zh: "武当窗光掠过太极地纹，桃林飘落花瓣。点选落脚点或招式先看目标和消耗，确认后镜头跟随出招。", en: "Window light falls across the yin-yang floor at Wudang. Petals drift through the peach grove. Preview your target and stamina cost, then watch the camera follow the strike." },
        source: 'web/jyx2/scene/native-battle-view.mjs',
      },
      {
        title: { zh: "固定字形与分批网格准备", en: "Fixed glyphs and sliced geometry preparation" },
        description: { zh: "战斗数值共享引擎字形图集；真实战场网格在首次绘制前分批准备，减少首绘工作。", en: "Changing battle numbers share an engine glyph page; live battlefield geometry is prepared in bounded slices before its first draw." },
        source: 'web/jyx2/ui/native/fixed-labels.mjs',
      },
    ],
  },
  {
    id: 'rally', folder: 'Rally', kind: '3d',
    scenes: [
      { zh: "江南烟雨 · 醒狮冲出长街", en: "Misty Jiangnan · Racing down Lantern Street" },
      { zh: "钱塘灯潮 · 月下穿灯门", en: "Tidal Lights · Through the moonlit gates" },
      { zh: "龙井秋山 · 飞驰过茶田", en: "Tea Hills · Past the terraces" },
    ],
    zh: "锦绣飞车", en: "Jinxiu Rally",
    genre: { zh: "卡丁车竞速", en: "Kart racing" },
    summary: { zh: "开着醒狮赛车穿过江南雨巷、钱塘灯市和龙井茶山。贴弯反打，借尾流超车，或在计时赛里挑战自己的影车。", en: "Race a lion kart through misty streets, lantern gates and terraced tea fields. Slipstream rivals, nail the exit or chase your best lap." },
    features: [
      {
        title: { zh: "雨后街景与动态雨丝", en: "Wet paving and local rain" },
        description: { zh: "三条赛道各有一幅环景。切换赛道时按需载入远山天色，近处的雨丝用实例网格随车更新。", en: "Each circuit loads its own panorama on demand. A moving volume of instanced rain keeps the drizzle close to the camera." },
        source: 'src/rain-pass.mjs',
      },
      {
        title: { zh: "弯心与出弯判定", en: "Racing the apex" },
        description: { zh: "从赛道曲率找出弯心，结合车速、侧滑和行驶方向，判断车手是否贴住内线并顺利回正。", en: "Track curvature locates each apex. Speed, slip and heading tell whether the kart held the inside line and straightened out on exit." },
        source: 'src/sim-apex.mjs',
      },
      {
        title: { zh: "分段计时与影车", en: "Splits and ghost laps" },
        description: { zh: "以物理时钟记录分段和车辆姿态。重跑时回放本机最佳圈，影车不碰撞也不抢拾取物。", en: "The simulation clock timestamps split times and kart poses. Your personal best returns as a ghost that cannot collide or take pickups." },
        source: 'src/trial.mjs',
      },
      {
        title: { zh: "原生叠加界面与安全区", en: "Native overlay and safe areas" },
        description: { zh: "菜单、计时和小地图画在 3D 画面上的原生界面里，横竖屏原地重排，静止时按需提交。", en: "Menus, timers and the minimap are native UI over the 3D view, reflowed in place on a turn and drawn on demand when still." },
        source: 'src/ui/host.mjs',
      },
      {
        title: { zh: "多指操控与读屏", en: "Multi-touch driving and semantics" },
        description: { zh: "方向、漂移和道具按键各占一个触点。菜单支持焦点导航，控件有给读屏用的名字。", en: "Steering, drift and items each keep their own contact, and menus support focus navigation with accessible names." },
        source: 'src/ui/race-touch.mjs',
      },
    ],
  },
  {
    id: 'fengshen', folder: 'FengshenChronicle', kind: '2d',
    scenes: [
      { zh: '西岐 · 玄甲、方士、游侠择业', en: 'Xiqi · Choose Vanguard, Ritualist, or Ranger' },
      { zh: '演武旧营 · 方士以九霄雷庭迎战镇将', en: 'Training camp · The Ritualist unleashes Thunder Court' },
      { zh: '朝歌外城 · 镇门将的十字火线', en: 'Chaoge outer city · The Marshal’s crossfire' },
    ],
    zh: '封神 · 西岐战纪', en: 'Fengshen Chronicle',
    genre: { zh: '单机动作角色扮演', en: 'Single-player action RPG' },
    summary: { zh: '化身玄甲、方士或游侠，从西岐一路战至朝歌。搭配法宝与战技，精锻战利品，挑战十二道演武令，集齐金印。', en: 'Fight from Xiqi to Chaoge as a Vanguard, Ritualist or Ranger. Combine artifacts with class skills, forge your loot and earn gold seals in twelve combat challenges.' },
    features: [
      {
        title: { zh: "同画布原生界面", en: "Native UI on the game canvas" },
        description: { zh: "标题、存档、职业选择和战斗控件由白鹭 Play 绘制，与 2D 场景共享画布。转屏时原地重排，静止画面按需提交。", en: "Egret Play draws the title, saves, profession chooser and combat controls on the scene canvas. Rotation reflows it in place and settled screens draw on demand." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "骨骼蒙皮与近战遮挡", en: "Skeletal animation and melee visibility" },
        description: { zh: "Mesh2D 按关节权重带动角色，步幅跟随实际位移。敌人贴身时只淡化挡住主角的部分，保留兵器和出招轮廓。", en: "Mesh2D animates weighted joints, matching strides to distance travelled. In close combat only the area covering the hero fades, keeping the enemy’s weapon and attack silhouette visible." },
        source: 'src/art/skin.mjs',
      },
      {
        title: { zh: "图集与纵深排序", en: "Atlases and depth sorting" },
        description: { zh: "角色姿态、装备和特效打进位图图集，人物、建筑和道具按脚底位置排出前后。", en: "Poses, gear and effects are packed into texture atlases, and actors and scenery sort by where they stand." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "动态图形与共享材质", en: "Vector graphics and shared materials" },
        description: { zh: "Graphics 画潮环、交叉火线和安全区，乾坤圈和受击闪光复用共享 2D 材质。", en: "Graphics draws tide rings, crossing fire lines and safe areas, and ring and hit effects reuse shared 2D materials." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "数据界面的行囊与商店", en: "Inventory and shops as views" },
        description: { zh: "行囊、商店和铁匠铺是按需绘制的白鹭数据界面，有键控列表、图片绑定、滚动和具名焦点。", en: "The pack, shop and forge are on-demand Egret views with keyed rows, bound images, scrolling and named focus." },
        source: 'src/native-rpg-ui.mjs',
      },
    ],
  },
  {
    id: 'teahorse', folder: 'TeaHorseRoad', kind: '3d',
    scenes: [
      { zh: "滇南茶山 · 马帮车队出发", en: "The convoy leaves the tea hills of Yunnan" },
      { zh: "金沙峡谷 · 夕照下的木吊桥", en: "Low sun over the timber bridge in Jinsha Gorge" },
      { zh: "梅里雪山 · 暮色中的垭口", en: "Dusk at the Meili mountain pass" },
    ],
    zh: "茶马古道 · 云巅之路", en: "Tea Horse Road · Above the Clouds",
    genre: { zh: "越野运输", en: "Off-road delivery" },
    summary: { zh: "带三辆六轮货车横越茶山、峡谷和雪岭。接下限时药材或易碎瓷器，沿途集齐七枚路印。", en: "Lead three six-wheel trucks from tea gardens to a snowy pass. Race to deliver medicine, keep porcelain intact and collect seven road seals." },
    features: [
      {
        title: { zh: "六轮越野与驾驶舱", en: "Six-wheel handling and cab view" },
        description: { zh: "在驾驶室里看方向盘随手转动，感受涉水阻力、木桥接缝和雪地打滑。按住油门上滑可以定速，松手解除。", en: "Read the steering wheel from the cab and feel the changing grip on gravel, wood and snow. Slide up on the throttle to hold speed until you let go." },
        source: 'src/play/drivetrain.mjs',
      },
      {
        title: { zh: "山路、光影与摄影", en: "Mountain light and photography" },
        description: { zh: "山路以 192 米为一块随车加载。暂停后选摄影，环绕车队、双指变焦，调整日暮光线，再净屏取景。", en: "The road streams in 192 m tiles. Pause to orbit the convoy, pinch to zoom, adjust the evening light and hide the controls." },
        source: 'src/ui/postcard.mjs',
      },
      {
        title: { zh: "驿站货单与路印", en: "Contracts and road seals" },
        description: { zh: "在驿站接单、换胎，用茶票加固货箱。在茶园岔道、浅滩和吊桥等路段控制车速，收集七枚路印。", en: "Pick a job and tyres at each post, then spend vouchers on repairs. Earn seals for holding a steady pace on the tea trail, ford, suspension bridge and four other stretches." },
        source: 'src/play/dispatch.mjs',
      },
      {
        title: { zh: "山匪与狼的导航群体", en: "Bandits and wolves as a crowd" },
        description: { zh: "每处埋伏把那片地形铺成导航网格，山匪和狼作为一群导航体追车、绕障、互相让开。", en: "Each ambush lays its ground as a navigation mesh, and bandits and wolves move as a crowd that chases trucks, avoids obstacles and gives way." },
        source: 'src/play/threats.mjs',
      },
      {
        title: { zh: "扎营与场景存档", en: "Camps saved as scenes" },
        description: { zh: "在驿站用移动、旋转手柄摆营地物件，营地写成场景文档存进存档，下次路过原样摆好。", en: "At a station, camp pieces are placed with move and turn handles, written into the save as a scene document and set out again on the next pass." },
        source: 'src/play/camp.mjs',
      },
    ],
  },
  {
    id: 'wulin', folder: 'Wulin', kind: '3d',
    scenes: [
      { zh: "雨夜山门 · 开创新局", en: "The moonlit gate · Start a campaign" },
      { zh: "峨嵋 · 双瀑映金顶", en: "Mount Emei · Twin falls at the Golden Summit" },
      { zh: "恒山 · 江湖行帖第一驿", en: "Mount Heng · The first courier stop" },
    ],
    zh: "武林天下", en: "Wulin",
    genre: { zh: "武侠门派经营", en: "Wuxia sect management" },
    summary: { zh: "执掌十二派之一。看弟子晨练、扫庭、入坊当值，选两人参加每季会课。收到来帖，送物资解邻派之急，或循地图走入秘境。", en: "Lead one of twelve sects. Watch students train and work, then pair two for a seasonal trial. Send aid to a visiting school or follow its map to a hidden retreat." },
    features: [
      {
        title: { zh: "大地图实例化", en: "Instanced realm map" },
        description: { zh: "村落、宝塔、稻田、树木、船只和行军队列在天下地图上成批实例化绘制。", en: "Hamlets, pagodas, paddies, trees, junks and marching columns are drawn as instanced batches across the realm map." },
        source: 'src/view/realm.mjs',
      },
      {
        title: { zh: "山门射线点选", en: "Ray picking at the seat" },
        description: { zh: "鼠标或手指的位置投进三维场景，点中山门里的建筑、人物和空地。", en: "The cursor or finger is cast into the scene to pick buildings, people and empty plots in the seat." },
        source: 'src/view/seat.mjs',
      },
      {
        title: { zh: "战斗动作骨骼", en: "Battle animation rigs" },
        description: { zh: "人物是骨骼上的蒙皮身体，招式是关键帧动作，由动画混合器播放。", en: "Figures are skinned bodies on skeletons, their moves keyframed clips played by animation mixers." },
        source: 'src/view/figure.mjs',
      },
      {
        title: { zh: "山门四时与天气", en: "Courtyard weather and light" },
        description: { zh: "在正殿、人物和后院镜头里切换晨昏与天气。雾气、雨丝、落雪和地面涟漪共用场景的深度遮挡。", en: "Frame the hall, a resident or a landmark. Mist, rain, snow and ripples share the scene’s depth test as the light changes." },
        source: 'src/view/court-sky.mjs',
      },
      {
        title: { zh: "原生经营界面与三维同钟", en: "Native management UI and shared 3D clock" },
        description: { zh: "原生数据视图覆盖页面、弹出单、长名册、表单、通知与语义焦点，战斗和山门共用引擎时钟。", en: "Native data views drive screens, dialogs, lists, forms, positioned notices and semantic focus on the same engine clock as the 3D world." },
        source: 'src/ui/native-shell.mjs',
      },
    ],
  },
  {
    id: 'pandas', folder: 'jelly-pandas', kind: '3d',
    scenes: [
      { zh: "竹湾灯会 · 从八只果冻熊猫中选出主角", en: "Lanterns on the Bay · Choose from eight jelly pandas" },
      { zh: "追灯赛 · 沿金环追逐红灯笼", en: "Lantern Run · Follow the gold rings to collect red lanterns" },
      { zh: "经典生存 · 连弹三次，跃出彩虹", en: "Survival · Chain three rebounds for a rainbow leap" },
    ],
    zh: "果冻熊猫", en: "Jelly Pandas",
    genre: { zh: "动作生存", en: "Action survival" },
    summary: { zh: "踩着金鼓跃起，等熊猫落地压扁时松开跳跃键，连弹三次就能飞出一道彩虹。追灯赛每五盏灯为一串，点亮至少五串并坚持三分钟即可过关。经典生存里，升级玩具，守住竹湾，迎战三位糖果首领。", en: "Step on a golden drum and release Jump as your panda squashes on landing. Chain three rebounds for a rainbow leap. In Lantern Run, light at least five strings of five lanterns and survive three minutes. In Survival, upgrade your toys and defend Bamboo Bay against three candy bosses." },
    features: [
      {
        title: { zh: "果冻形变与表情", en: "Jelly motion and expressions" },
        description: { zh: "蓄力时熊猫压低身体，翻滚时收起四肢，落地时耳朵跟着回弹。转弯时，眼睛先看向前方，脑袋再跟上。", en: "Pandas squash down to charge, tuck their paws in to roll and bounce their ears on landing. Their eyes lead each turn before the head follows." },
        source: 'src/panda.mjs',
      },
      {
        title: { zh: "角色控制与刚体", en: "Character motor and rigid bodies" },
        description: { zh: "角色控制器带熊猫跑过起伏的草地。推开木桶和沙滩球，跃起下砸，还能震退围上来的糖果。", en: "A character motor carries each panda over rolling hills. Push barrels and beach balls out of the way, then jump and slam to scatter the candy horde." },
        source: 'src/sim.mjs',
      },
      {
        title: { zh: "灯笼实例与贴地冲击波", en: "Instanced lanterns and shock waves" },
        description: { zh: "红灯笼和金环分两批绘制。拾灯时星光迸出，五灯齐亮后，金色冲击波贴着坡面一圈圈扩散。", en: "Two instanced draws render the red lanterns and their gold rings. Each pickup scatters stars. Collect all five and golden shock waves ripple over the hills." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "原生 3D 叠加界面", en: "Native 3D overlay UI" },
        description: { zh: "原生界面用五盏小灯记录当前灯串，随进度切换通关、银星和金星目标。方向箭头指向身后的灯笼，落地时跳跃键亮起，提示连弹时机。", en: "Five lights track the current string as the goal advances from a clear to silver and gold. An arrow points toward lanterns behind you. The Jump button lights up on landing to cue the next rebound." },
        source: 'src/ui/play-hud.mjs',
      },
      {
        title: { zh: "多指触控与读屏", en: "Multi-touch and semantics" },
        description: { zh: "一根手指操纵摇杆，另一根手指可同时蓄力跳跃、下砸或翻滚。读屏软件能按名称识别各个控件。", en: "Steer with one finger while another charges a jump, slams or rolls. Screen readers can identify each control by name." },
        source: 'src/ui/touch.mjs',
      },
    ],
  },
  {
    id: 'lantern', folder: 'LanternShadows', kind: '2d',
    scenes: [
      { zh: "蟠桃园 · 落英间跃过二郎神", en: "Peach Orchard · Wukong leaps past Erlang under the falling petals" },
      { zh: "南天门 · 悟空对阵脚踏风火轮的哪吒", en: "Southern Gate · Sun Wukong faces Nezha on his Wind-Fire Wheels" },
      { zh: "兜率宫 · 炉火旁迎战太上老君", en: "Tushita Palace · Sun Wukong faces Laozi by the flames" },
    ],
    zh: "灯影·闹天宫", en: "Lantern Shadows",
    genre: { zh: "皮影横版动作", en: "Shadow-puppet action" },
    summary: { zh: "一声锣响，十三具彩绘皮偶登台。挥棍闯南天门，吹毫毛闹蟠桃园，在兜率宫夺回金箍棒。", en: "A gong calls thirteen painted puppets to the stage. Break through the Southern Gate, summon doubles in the Peach Orchard and reclaim your staff in the Tushita Palace." },
    features: [
      {
        title: { zh: "白鹭龙骨皮影戏", en: "Shadow play with Egret Bones" },
        description: { zh: "13 具皮偶、220 根骨骼、97 段动作。悟空的翎羽随步伐摆动，二郎神的披风和老君的长须也有独立关节。", en: "Thirteen puppets perform 97 clips on 220 bones. Separate joints animate Wukong’s plumes, Erlang’s cloak and Laozi’s beard." },
        source: 'src/puppets.mjs',
      },
      {
        title: { zh: "动作分层与百身术", en: "Layered actions and a hundred doubles" },
        description: { zh: "哪吒变身、掷圈时脚步不停。百个分身各自计时，常用姿势共享一张内存图集，动作过渡仍实时计算。", en: "Nezha keeps moving as he transforms and throws his ring. A hundred doubles share a pose atlas while keeping independent clocks and live transitions." },
        source: 'src/clone-cache.mjs',
      },
      {
        title: { zh: "Tiled 瓦片地图", en: "Tiled tile maps" },
        description: { zh: "每一幕是一张 Tiled 地图：引擎画地面，规则从同一个文件读实心格和摆放的东西。", en: "Each act is a Tiled map: the engine draws the ground, and the rules read solid cells and placed things from the same file." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "粒子与正片叠底", en: "Particles and multiply blending" },
        description: { zh: "布景以正片叠底透出幕布纹理。分身交叠时保持本色，火星、尘土和风火轮的火用粒子绘制。", en: "Multiply blending reveals the cloth beneath the scenery. Overlapping doubles keep their colours, with particles for sparks, dust and the wheels of fire." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "原生 UI 与触点会话", en: "Native UI and pointer sessions" },
        description: { zh: "戏单、战斗 HUD、暂停和结算画在同一块白鹭画布上，双指触控各管各的触点，横竖屏都适配。", en: "The playbill, combat HUD, pause and results share the Egret canvas, two-finger touch keeps separate contacts, and both orientations fit." },
        source: 'src/native-ui.mjs',
      },
    ],
  },
  {
    id: 'huizhou', folder: 'OneScroll', kind: '3d',
    portraitGallery: true,
    imageFocus: 'center 22%',
    scenes: [
      { zh: "水亭门 · 落笔成桥", en: "Shuiting Gate · A bridge painted into being" },
      { zh: "徽州印坊 · 校准朱砂版", en: "Huizhou print studio · Registering the vermilion block" },
      { zh: "许国石坊 · 三色套印后穿坊", en: "Xu Guo Memorial Arch · Crossing after the third impression" },
    ],
    zh: "墨印徽州", en: "Huizhou in Ink",
    genre: { zh: "彩墨探险", en: "Ink-wash adventure" },
    summary: { zh: "跟修书人胡伯洋在水亭门画桥，到徽州套印开路，沿途收集六方风物印。研朱砂补印第三版，再去南孔书屋校勘残卷，解锁全彩合卷。", en: "Paint a bridge at Shuiting Gate with book restorer Hu Boyang, print a path through Huizhou and collect six seals along the way. Grind cinnabar for the third block and collate a manuscript at Nankong Reading Hall to unlock the full-colour ending." },
    features: [
      {
        title: { zh: "沿河倒影与湿石微光", en: "Reflections on water and wet stone" },
        description: { zh: "平面反射映出城门与塔影。河面随水波扰动，湿石上只留下淡淡的反光。", en: "A planar reflection catches the gate and pagoda. Ripples break up the image on the river, while wet stone carries a softer glint." },
        source: 'src/world.mjs',
      },
      {
        title: { zh: "原生三色套印与风物印谱", en: "Native three-colour printing and seal album" },
        description: { zh: "白鹭原生界面绘制分色图版、叠印重影和印谱。墨版与花青版叠印开路，朱砂版还可旋转和横移校准。", en: "Egret’s native UI draws the colour blocks, registration previews and seal album. The ink and indigo blocks open a path, and the optional vermilion block can be rotated and shifted into register." },
        source: 'src/scroll-ui.mjs',
      },
      {
        title: { zh: "从行走到人物小像", en: "From walking to a close-up" },
        description: { zh: "打开游记，转动胡伯洋的小像。发带、衣摆与书匣跟随骨骼运动，近看和行走共用同一个角色模型。", en: "Turn Hu Boyang’s portrait in the journal. His sash, robe and book case move with the same skinned model you guide through the streets." },
        source: 'src/figures.mjs',
      },
      {
        title: { zh: "一笔画桥，双指变焦", en: "Draw a bridge or pinch to zoom" },
        description: { zh: "在河面向上划一笔，松手后桥板逐段铺开。第二根手指落下时取消笔迹预览，接管镜头缩放。", en: "Draw upward over the river and release to lay the planks. A second touch cancels the stroke preview and takes over the zoom." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "三幕配乐与分轨混音", en: "Three district scores and audio mixing" },
        description: { zh: "白鹭浏览器混音器分轨播放三幕立体声配乐、街巷环境声和刻印、脚步等拟音。换幕时配乐与环境声交叉淡化。", en: "Egret’s browser mixer separates the three stereo scores, street ambience and effects such as printing and footsteps. Music and ambience crossfade between districts." },
        source: 'src/soundscape.mjs',
      },
    ],
  },
  {
    id: 'fivephases', folder: 'FivePhases', kind: '2d',
    portraitGallery: true,
    scenes: [
      { zh: "消除聚灵 · 五行棋子与主角动作", en: "Gathering energy · Elemental tokens and character animation" },
      { zh: "五行合阵 · 49 格全盘消除", en: "Elemental fusion · All 49 tiles clear" },
      { zh: "开场 · 焰与五行阵图", en: "Title · Yan and the Five Phases seal" },
    ],
    zh: "五行牌阵", en: "Five Phases",
    genre: { zh: "卡牌与三消", en: "Cards and match-three" },
    summary: { zh: "用五色消除积攒能量，搭配牌组，连闯三关。", en: "Build elemental energy through matching, then combo your cards across three stages." },
    features: [
      {
        title: { zh: "数据界面与读屏", en: "Views as data, read aloud" },
        description: { zh: "标题、战况、手牌、奖励和结算是 game.show 数据界面，键盘焦点和读屏语义来自引擎。", en: "The title, battle status, hand, rewards and results are game.show views, with keyboard focus and screen-reader semantics from the engine." },
        source: 'src/ui/hud.mjs',
      },
      {
        title: { zh: "观阵与连锁预演", en: "Preview a cascade" },
        description: { zh: "选中棋子，先看首轮消除、连锁净收益和即将可用的手牌。白鹭 2D 材质还会表现棋子消融和立绘受击。", en: "Select a tile to see the first clear, net energy gains and newly playable cards. Egret 2D materials dissolve tiles and accent hits on characters." },
        source: 'src/view/phase-light.mjs',
      },
      {
        title: { zh: "指针会话", en: "Pointer sessions" },
        description: { zh: "点选和拖格用引擎的指针会话：第一个触点拥有手势，中途取消就不交换。", en: "Tapping and dragging tiles use engine pointer sessions: the first contact owns the gesture, and a cancelled drag swaps nothing." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "纹理图集与共享特效几何", en: "Texture atlas and shared effect geometry" },
        description: { zh: "五行棋子复用图集。横竖光刃、碎光和全盘合击用白鹭的共享 2D 材质与复用节点绘制。", en: "Elemental tiles share an atlas. Line strikes, shards and board-wide fusion use Egret's shared 2D materials and pooled display objects." },
        source: 'src/view/clear-fx.mjs',
      },
      {
        title: { zh: "Spine 4.3 骨骼动画", en: "Spine 4.3 character animation" },
        description: { zh: "消除和合击驱动主角的聚气动作，出牌沿用独立命中时点。浏览器校验骨架、图集和纹理，资源异常时继续播放分层立绘。", en: "Matches and double specials drive gathering poses, while card attacks keep their own impact timing. The browser validates the rig, atlas and texture, with layered portraits available on asset failure." },
        source: 'src/view/spine43-portrait.mjs',
      },
    ],
  },
  {
    id: 'love', folder: 'LoveElective', kind: '2d',
    scenes: [
      { zh: "首页 · 星空祭前的校园", en: "Title screen · Campus before the Star Festival" },
      { zh: "男主衣橱 · 衬衫与西装叠穿", en: "Protagonist's wardrobe · Layered shirt and blazer" },
      { zh: "睡衣派对 · 唐蜜与不加糖的可可", en: "Pyjama party · Unsweetened cocoa with Tang Mi" },
    ],
    zh: "心动选修课", en: "Love Elective",
    genre: { zh: "校园恋爱养成", en: "Campus romance and dress-up" },
    summary: { zh: "在星空祭之前认识一个人，也找到自己的穿搭风格。", en: "Get to know someone before the Star Festival while finding your own style." },
    features: [
      {
        title: { zh: "图层视差", en: "Layered parallax" },
        description: { zh: "背景、角色、近景和粒子分层，以不同幅度平移并一起推近，做出伪 2.5D 的纵深。", en: "Background, characters, foreground and particles shift by different amounts and zoom together for a pseudo-2.5D depth." },
        source: 'src/engine/world.mjs',
      },
      {
        title: { zh: "换装分层合成", en: "Layered wardrobe preview" },
        description: { zh: "服饰、配件和每件单品的配色合成为角色贴图，再由白鹭在舞台上画出全身预览。", en: "Garments, accessories and each item’s colours are composited into a character texture that Egret draws as a full-body preview." },
        source: 'src/engine/world.mjs',
      },
      {
        title: { zh: "昼夜染色", en: "Dusk and night tints" },
        description: { zh: "共享材质的线性光色给角色染上黄昏或夜色，和背景的时段一致。", en: "A shared material’s linear light colour tints the characters for dusk and night, matching the time of day behind them." },
        source: 'src/engine/stage.mjs',
      },
      {
        title: { zh: "逐字显示的对话", en: "Dialogue that writes itself" },
        description: { zh: "同一张文字贴图放进两个裁剪容器，一个显示写完的行，一个显示正在出现的行。", en: "One text texture sits in two clipped containers: one shows the finished lines, the other the line still appearing." },
        source: 'src/engine/ui.mjs',
      },
      {
        title: { zh: "读屏与原生输入", en: "Semantics and native input" },
        description: { zh: "画布上的按钮、页签和弹窗有名称、焦点和读屏投影，指针、悬停和键盘由引擎处理。", en: "Canvas buttons, tabs and dialogs have names, focus and an accessibility projection, with pointer, hover and keys handled by the engine." },
        source: 'src/engine/ui-semantics.mjs',
      },
    ],
  },
  {
    id: 'mechanism', folder: 'MechanismCity', kind: '2d',
    scenes: [
      { zh: "初试机弩 · 月下瞄准", en: "First ballista · Aiming by moonlight" },
      { zh: "弹簧高台 · 预览弹簧板落点", en: "Spring Board · Previewing the landing point on the spring" },
      { zh: "机枢之心 · 配重与杠杆", en: "Heart of the Machine · Counterweights and levers" },
    ],
    zh: "千机巧匠", en: "Mechanism City",
    genre: { zh: "物理解谜", en: "Physics puzzles" },
    summary: { zh: "摆好机关，预判弹道，用反弹和绳索解开关卡。", en: "Arrange mechanisms, track the trajectory and use rebounds and ropes to solve each room." },
    features: [
      {
        title: { zh: "2D 物理与绳索", en: "2D physics and ropes" },
        description: { zh: "弹丸、木块、闸门和吊着的重物都是引擎刚体，吊绳是关节，切断即移除。", en: "Pellets, blocks, gates and hanging weights are engine bodies; ropes are joints, and cutting one removes it." },
        source: 'src/sim/sim.mjs',
      },
      {
        title: { zh: "Tiled 关卡", en: "Tiled levels" },
        description: { zh: "12 关都是 Tiled 地图，带 solid 属性的瓦片生成碰撞体，按相机视野裁剪绘制。", en: "All twelve levels are Tiled maps; tiles marked solid become colliders, and drawing is culled to the camera." },
        source: 'src/play/level.mjs',
      },
      {
        title: { zh: "相机、视差与粒子", en: "Camera, parallax and particles" },
        description: { zh: "2D 相机跟随弹丸、震屏、缩放到全景，配三层视差；碎木、火花和雷光是加亮混合的粒子。", en: "The 2D camera follows the pellet, shakes and zooms out over three parallax layers; splinters, sparks and thunder are additive particles." },
        source: 'src/play/level.mjs',
      },
      {
        title: { zh: "原生控件与键盘", en: "Native controls and keys" },
        description: { zh: "按钮、力度滑条、选关单选、横向滚动和开关都是引擎控件，全部能用键盘操作。", en: "Buttons, the power slider, the level choice, the scrolling strip and switches are engine controls, all usable from the keyboard." },
        source: 'src/ui/kit.mjs',
      },
      {
        title: { zh: "一棵语义树", en: "One semantic tree" },
        description: { zh: "整个游戏一棵语义树，投影给读屏软件：按钮、开关、滑条、对话框和状态播报。", en: "One semantic tree covers the game and is projected for screen readers: buttons, switches, the slider, dialogs and announcements." },
        source: 'src/main.mjs',
      },
    ],
  },
  {
    id: 'canal', folder: 'CanalWatch', kind: '3d',
    scenes: [
      { zh: "虹桥晓渡 · 粮船穿过沿河市集", en: "Rainbow Bridge · Grain barges pass the riverside market" },
      { zh: "暮色汴河 · 按住上闸预判六秒船路", en: "Dusk on the Bian · Holding the upper sluice previews six seconds of traffic" },
      { zh: "汴京夜雨 · 战役与经典演武入口", en: "Bianjing in the rain · Campaign and Challenges" },
    ],
    zh: "汴京·漕运风云", en: "Bianjing · Tides of the Canal",
    genre: { zh: "塔防", en: "Tower defence" },
    summary: { zh: "金标粮船刚过闸，敌船就追了上来。守住汴河三卷十五波，调双闸、开侧渠，护送漕粮入京。", en: "Grain barges slip through the sluice with raiders on their heels. Work two gates and a spillway to feed the capital across three chapters and fifteen waves." },
    features: [
      {
        title: { zh: "汴河三景", en: "Three reaches of the Bian" },
        description: { zh: "白鹭 World3D 用正交相机俯瞰河市。水位改变河面高度，昼夜和雨势随波次更替。", en: "An orthographic camera in Egret World3D looks down on the river markets. The water rises with the gauge, and each wave brings its own light and weather." },
        source: 'src/river/scene.mjs',
      },
      {
        title: { zh: "落闸前看六秒", en: "Six seconds ahead" },
        description: { zh: "按住闸柄，战局暂停。白鹭 Graphics 把粮船的金线、敌船的赤线和船员登陆点叠在河道上。", en: "Hold a gate to freeze the action. Egret Graphics draws gold routes for grain barges, red routes for raiders and markers for possible crew landings." },
        source: 'src/chart.mjs',
      },
      {
        title: { zh: "指尖调度", en: "Controls on the river" },
        description: { zh: "原生界面把可点的塔位对准河岸。竖屏时，双闸和侧渠独占一行，方便按住预判或滑出取消。", en: "Native controls track plots on the riverbanks. In portrait, both sluices and the spillway share a dedicated row for holding a preview or sliding away to cancel." },
        source: 'src/native-field-ui.mjs',
      },
      {
        title: { zh: "市声、桨声与战鼓", en: "Markets, oars and drums" },
        description: { zh: "白鹭分开混合配乐和音效。市声、雨声和桨声随天色、天气与船流变化，旗舰登场时切换战曲。", en: "Egret mixes music and effects separately. Market chatter, rain and oars follow the light, weather and traffic. A new score accompanies the flagship." },
        source: 'src/sound.mjs',
      },
    ],
  },
  {
    id: 'nezha', folder: 'NezhaSea', kind: '2d',
    portraitGallery: true,
    scenes: [
      { zh: "新版标题 · 哪吒的三种形态与选角", en: "Title screen · Three forms of Nezha and character selection" },
      { zh: "第五波 · 乾坤圈迎战龙宫水族", en: "Wave five · The universe ring confronts the sea creatures" },
      { zh: "第十波 · 巡海夜叉首领与法宝特效", en: "Wave ten · The Sea Yaksha boss and treasure effects" },
    ],
    zh: "哪吒闹海", en: "Nezha Stirs the Sea",
    genre: { zh: "割草肉鸽", en: "Survivors-like roguelite" },
    summary: { zh: "操纵哪吒挡住二十波龙宫水族，在集市里买法宝并合成神器。", en: "Steer Nezha through twenty waves of the Dragon King's soldiers, and buy and merge treasures into divine ones." },
    features: [
      {
        title: { zh: "多屏适配与平板布局", en: "Every screen, tablets included" },
        description: { zh: "fit 扩展保住完整战场，uiScale 保持手机上的尺寸，平板有独立的双栏集市和结算布局。", en: "An expanding fit keeps the whole battlefield, uiScale holds phone sizes, and tablets get their own two-column market and results." },
        source: 'src/ui-screens.mjs',
      },
      {
        title: { zh: "数据界面、页签与确认", en: "Views, tabs and confirmations" },
        description: { zh: "标题、设置、暂停、升级和集市是数据界面；页签有选中语义，出售用引擎的确认框。", en: "The title, settings, pause, upgrades and market are views; tabs carry their selected state, and sales ask through the engine’s confirmation." },
        source: 'src/ui-market.mjs',
      },
      {
        title: { zh: "浮动摇杆与拖放合成", en: "Floating stick and drag-to-merge" },
        description: { zh: "移动用引擎的浮动摇杆，独占自己的触点；两件相同的法宝可以拖到一起合成。", en: "Movement uses the engine’s floating stick on its own contact, and two matching treasures can be dragged together to merge." },
        source: 'src/sea-stick.mjs',
      },
      {
        title: { zh: "随招式变化的海面预警", en: "Attack cues on the water" },
        description: { zh: "白鹭 2D 着色器在图集上画出莲花水纹、冲锋箭道和爆炸倒计时。进入危险范围才提示闪避。", en: "Egret 2D shaders draw lotus ripples, charge lanes and blast countdowns on atlas sprites. Dodge cues appear inside the danger zone." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "可由电脑打完的规则", en: "Rules a bot can play" },
        description: { zh: "波次、集市、合成和神器都在不依赖页面的规则里，电脑玩家在 Node 里整局打完来调平衡。", en: "Waves, the market, merging and divine recipes live in page-free rules, played through by a bot in Node to tune the balance." },
        source: 'src/sim/world.mjs',
      },
    ],
  },
  {
    id: 'wardens', folder: 'NightWardens', kind: '2d',
    portraitGallery: true,
    scenes: [
      { zh: "首页 · 月下城楼", en: "Title screen · The moonlit city gate" },
      { zh: "鬼市 · 子时旱魃现身", en: "Ghost market · The Drought Fiend arrives at midnight" },
      { zh: "天雷符 · 雷电击中成群邪祟", en: "Thunder talisman · Lightning strikes a crowd of haunts" },
    ],
    zh: "镇邪司", en: "Night Wardens",
    genre: { zh: "竖屏塔防射击", en: "Tall-screen tower shooter" },
    summary: { zh: "一把会自己瞄准的符弩守城门，三夜挡住纸人、僵尸和鬼新娘，升级时挑符法，子时打倒首领。", en: "One self-aiming talisman crossbow keeps the gate for three nights against paper dolls, jiangshi and the ghost bride; pick a ward at each level and bring down the warden at midnight." },
    features: [
      {
        title: { zh: "图集帧与动画控制器", en: "Atlas frames and a sequence controller" },
        description: { zh: "邪祟从同一张图集的对象池取用，按年纪取走路帧；首领的步伐由动画控制器在引擎时钟上推动。", en: "Haunts come pooled from one atlas, each on the walk frame of its age, and a warden’s steps run on the engine clock through a sequence controller." },
        source: 'src/view/field.mjs',
      },
      {
        title: { zh: "粒子与双色着色", en: "Particles and two-colour tints" },
        description: { zh: "火星、纸屑、鬼火和雾是粒子发射器；命中闪白、冰冻、灼烧和雷击定身是材质的双色着色。", en: "Sparks, paper, ghost fire and mist are particle emitters; hit flashes, frost, fire and the thunder’s stun are two-colour material tints." },
        source: 'src/view/field.mjs',
      },
      {
        title: { zh: "双指操作与手柄震动", en: "Two fingers and rumble" },
        description: { zh: "一指拖动符弩、另一指按天雷，各管各的触点；手柄在受击、天雷和首领倒下时震动。", en: "One finger steers the crossbow while another presses the thunder seal, each its own contact; the gamepad shakes on hits, thunder and a warden’s fall." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "混音器上的合成音效", en: "Made sounds on the mixer" },
        description: { zh: "音效和配乐在代码里合成，交给引擎混音器；冷却和同时发声上限让满屏击杀也听得清。", en: "Sounds and music are synthesized in code for the engine’s mixer, with cooldowns and voice caps keeping a screen full of kills clear." },
        source: 'src/audio/sound.mjs',
      },
      {
        title: { zh: "替身打完的三夜", en: "Nights a stand-in plays through" },
        description: { zh: "出怪、符法、天雷和首领都在不依赖页面的规则里，替身玩家无页面跑完三夜来调平衡。", en: "Spawns, wards, thunder and wardens live in page-free rules, and a stand-in plays all three nights headless to set the balance." },
        source: 'src/sim/world.mjs',
      },
    ],
  },
  {
    id: 'mahjong', folder: 'TaiwanMahjong', kind: '2d',
    scenes: [
      { zh: "島夜雀室 · 三位牌友等你入座", en: "Island Night Mahjong · Three players await" },
      { zh: "牌局 · 胡牌金印與十六張牌面", en: "At the table · Win seal and sixteen-tile hand" },
      { zh: "結算 · 胡牌台數與四家分數", en: "Settlement · Winning tai and scores for all four players" },
    ],
    zh: "島夜雀室", en: "Island Night Mahjong",
    genre: { zh: "台灣十六張麻將", en: "Taiwanese Mahjong" },
    summary: { zh: "到雨夜巷弄裡的牌室，和三位有台灣國語配音的牌友打十六張，補花、吃碰槓、算台數。", en: "Play Taiwanese sixteen-tile mahjong with three voiced opponents in a rain-soaked neighborhood parlor." },
    features: [
      {
        title: { zh: "可由电脑打完的规则", en: "Rules a computer can play" },
        description: { zh: "向听数、对局和台数都在不依赖页面的规则里，四家电脑在 Node 里整将对打来比较难度和性格。", en: "Shanten, play and tai live in page-free rules, and four computer players play whole games in Node to compare levels and characters." },
        source: 'src/sim/game.mjs',
      },
      {
        title: { zh: "牌面图集与叫牌演出", en: "Tile atlas and call effects" },
        description: { zh: "42 种牌面共用一张图集，手牌和飞行的牌用 sourceRect 取图；叫牌时引擎画光纹和粒子。", en: "The 42 faces share one atlas cut by sourceRect for hands and flying tiles, and the engine draws light and particles on each call." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "静态牌桌加引擎动画", en: "A still table under the engine" },
        description: { zh: "桌上静止的牌画在引擎画布下面的页面 canvas 上，只在变化时重画；引擎只画手牌、飞行的牌和大字。", en: "Tiles at rest are painted on a page canvas under the engine’s, only when they change; the engine draws the hand, the flights and the words." },
        source: 'src/felt.mjs',
      },
      {
        title: { zh: "转桌与平板布局", en: "A turned table and tablet layouts" },
        description: { zh: "窄手机把牌桌转九十度、平板直放；座位牌用 game.pin 贴在实际的安全区里。", en: "Narrow phones turn the table a quarter, tablets keep it upright, and seat plates are pinned to the real safe area with game.pin." },
        source: 'src/layout.mjs',
      },
      {
        title: { zh: "数据界面与具名焦点", en: "Views with named focus" },
        description: { zh: "标题、规则、设置、战绩、吃牌组合和结算是数据界面，焦点、弹窗关闭后的复位和列表滚动由引擎管理。", en: "The title, rules, settings, record, chow choices and results are views, with focus, its return after a dialog and list scrolling managed by the engine." },
        source: 'src/screens.mjs',
      },
    ],
  },
  {
    id: 'peach', folder: 'PeachCreek', kind: '2d',
    scenes: [
      { zh: "卷首 · 月下赴任，灯火满桃溪", en: "Opening · Lanterns light the way to Peach Creek" },
      { zh: "南堤春色 · 桃花夹岸，商船过桥", en: "Spring on the south quay · Trading boats and peach blossoms" },
      { zh: "街坊絮语 · 沈禾娘的春分青团要送给谁？", en: "A neighbour’s invitation · Who should share Shen Heniang’s spring equinox rice cakes?" },
    ],
    zh: "桃溪县令", en: "Magistrate of Peach Creek",
    genre: { zh: "宋代放置经营", en: "Song-dynasty idle city-builder" },
    summary: { zh: "从下县县令做起，规划坊区、开产业链、勘探访贤、守城升格，一任三天以上把桃溪治成一州；离开时县城照常运转。", en: "Start as magistrate of a lesser county: plan wards, open trade chains, survey and call on worthies, hold the walls and rise rank by rank to a prefecture over three days or more; the county goes on while you are away." },
    features: [
      {
        title: { zh: "数据界面与屏幕栈", en: "Views and the screen stack" },
        description: { zh: "标题、存档、设置、顶栏、标签和单子是数据界面；设置、存档槽和离线收获经屏幕栈开关并还回焦点。", en: "The title, saves, settings, top bar, tabs and sheets are views; settings, save slots and the offline report open through the screen stack and give focus back." },
        source: 'src/screens.mjs',
      },
      {
        title: { zh: "昼夜流转的桃溪县", en: "A county from dawn to dusk" },
        description: { zh: "县城底图按需在后台重绘。白鹭透明舞台叠加行人、小船与雨雪，百姓随时辰出门、劳作和归家。", en: "The map redraws in the background as needed. A transparent Egret stage animates villagers, boats, rain and snow as the town wakes, works and heads home." },
        source: 'src/view.mjs',
      },
      {
        title: { zh: "真实时间和离线补算", en: "Real time and catching up" },
        description: { zh: "规则按真实秒数推进；离开再回来时按仓廪容量补算收成，先看一张收获清单。", en: "The rules move with real seconds; an absence is counted up to the granaries’ capacity, and a return opens with a list of what came in." },
        source: 'src/sim/world.mjs',
      },
      {
        title: { zh: "模拟玩家调出来的节奏", en: "Pacing set by a simulated player" },
        description: { zh: "替身县令按勤快、常来、偶尔来三种作息玩完一整任，测试保证每种作息都不少于三天。", en: "A stand-in magistrate plays whole terms on three daily habits, and the tests hold every habit to three days or more." },
        source: 'tools/pacing.mjs',
      },
      {
        title: { zh: "引擎的存档库和文字表", en: "The engine’s save store and text table" },
        description: { zh: "整座县城存进有版本的存档，坏档另存后重开；换语言时连地图上的坊名一起重画。", en: "The whole county goes into a versioned save, a broken one set aside, and a change of language repaints even the ward names on the map." },
        source: 'src/saves.mjs',
      },
    ],
  },
  {
    id: 'sand', folder: 'SandScroll', kind: '2d',
    scenes: [
      { zh: "作画 · 同色沙连通两壁，消掉的颜料为手卷上色", en: "Paint · Connect matching sand from wall to wall to colour the scroll" },
      { zh: "拆画 · 看盘底露出的颜色，挑沙桶上带收沙", en: "Unpaint · Match a bucket to an exposed pigment and collect sand along the belt" },
      { zh: "卷首 · 作画、拆画、无尽沙盘与今日试笔", en: "Title · Paint, Unpaint, Endless Tray and Daily Scroll" },
    ],
    zh: "沙画江山", en: "Sand Scroll",
    genre: { zh: "沙画消除", en: "Sand puzzle" },
    summary: { zh: "铺开彩沙，为三卷白描山水上色。也可用传送带上的沙桶逐层拆画，在无尽沙盘挑战更多颜料，或在今日试笔里用当天固定的盘面和积木刷新个人最高分。", en: "Spread coloured sand to paint three ink landscapes. Collect the pigments one layer at a time in Unpaint, take on more colours in the Endless Tray, or try for a personal best on the Daily Scroll's fixed board and piece sequence." },
    features: [
      {
        title: { zh: "一粒沙一个像素", en: "One grain, one pixel" },
        description: { zh: "200×300 的沙盘切成十五条贴图，每帧只重传有沙动过的几条；放大两倍，沙粒仍颗颗分明。", en: "A 200 by 300 tray is cut into fifteen strip textures, and only the strips whose sand moved are uploaded each frame; grains stay sharp at twice their size." },
        source: 'src/view/board.mjs',
      },
      {
        title: { zh: "布景与沙盘分层", en: "Still frame, live sand" },
        description: { zh: "沙框、碟子和装裱画在透明引擎画布下面，只在变化时重画；引擎只画沙粒、积木、粒子和按钮。", en: "The frame, dishes and mount sit under the clear engine canvas and redraw only when they change; the engine draws the sand, pieces, particles and buttons." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "可复跑的沙粒模拟", en: "Replayable sand simulation" },
        description: { zh: "下落、侧滑和同色连通在模拟层里算，同样的种子和操作得到同样结果，可在 Node 中复跑。", en: "Falling, sliding and same-colour connections are computed apart from drawing; the same seed and inputs give the same result, replayable in Node." },
        source: 'src/sim/sand.mjs',
      },
      {
        title: { zh: "从山水里取样的拆画", en: "Pictures to unpaint, sampled from the landscapes" },
        description: { zh: "拆画的画从代码画的山水里截取，按透明度和颜料取沙；每一幅都由替身玩家验证能拆完。", en: "Unpaint pictures are cut from the painted landscapes, sand taken by opacity and pigment, and a stand-in has finished every one." },
        source: 'src/sim/unpaint.mjs',
      },
      {
        title: { zh: "合成配乐与操作反馈", en: "Synthesized music and gameplay cues" },
        description: { zh: "三种模式各一段拨弦与竹笛配乐，落沙、连消和合桶有各自的音效，经引擎混音器分总线播放。", en: "Each mode has a plucked-string and flute theme, and drops, chains and merges have their own cues, played on separate buses of the engine’s mixer." },
        source: 'src/audio/sound.mjs',
      },
    ],
  },
  {
    id: 'drums', folder: 'OperaDrums', kind: '2d',
    scenes: [
      { zh: "选戏 · 起霸、趟马与急急风", en: "Choose a piece · Three Peking opera portraits" },
      { zh: "趟马 · 水袖亮相，五灯齐明", en: "Riding Through · Flowing sleeves under five lit lanterns" },
      { zh: "压轴挑战 · 双锣合击，七秒翻倍", en: "Encore · Strike both gongs for seven seconds of double points" },
    ],
    zh: "锣鼓经", en: "Opera Drums",
    genre: { zh: "京剧锣鼓节奏", en: "Opera percussion rhythm" },
    summary: { zh: "跟着京剧锣鼓经打出满堂灯，双锣合击挑战压轴，失手的八拍可以单独重练。", en: "Light five lanterns to the beat of Peking opera. Strike both gongs in the encore or practise your trickiest eight beats." },
    features: [
      {
        title: { zh: "引擎混音器与曲子时钟", en: "The mixer as the song’s clock" },
        description: { zh: "伴奏是引擎混音器里的一个声部，曲子的时间取自它的位置，再扣除输出延迟。", en: "The backing is one voice of the engine’s mixer, and the song’s time is its position less the output delay." },
        source: 'src/audio/sound.mjs',
      },
      {
        title: { zh: "代码合成的锣鼓与京胡", en: "Gongs, drum and fiddle in code" },
        description: { zh: "单皮鼓、小锣、大锣、铙钹、板和京胡都由数算出，编成 WAV 交给引擎。", en: "The drum, gongs, cymbals, clapper and jinghu are computed and handed to the engine as WAV." },
        source: 'src/audio/synth.mjs',
      },
      {
        title: { zh: "按下那一刻判定", en: "Judged at the press" },
        description: { zh: "敲击区听引擎指针的按下事件，按事件自带的时间戳判定，不等手指抬起。", en: "The pads listen for the engine pointer’s press and judge by the event’s own time stamp, without waiting for the finger to lift." },
        source: 'src/main.mjs',
      },
      {
        title: { zh: "图集身段与连击灯", en: "Stage poses and combo lights" },
        description: { zh: "白鹭按节拍和落槌切换图集里的戏曲身段。连续击中五次，五盏灯笼全部点亮。", en: "Egret selects poses from a sprite sheet on beats and strikes. Five hits in a row light all five lanterns." },
        source: 'src/theatre.mjs',
      },
      {
        title: { zh: "数据界面与读屏", en: "Views as data, read aloud" },
        description: { zh: "标题、设置、校准、暂停、结算和四块敲击区都是数据界面，横竖屏各一套部件，经屏幕栈开关。", en: "The title, settings, delay check, pause, results and the four pads are views with wide and tall layouts, opened through the screen stack." },
        source: 'src/ui/screens.mjs',
      },
    ],
  },
  {
    id: 'inquest', folder: 'InquestScrolls', kind: '2d',
    scenes: [
      { zh: "纸坊悬梁 · 定格在案发瞬间的现场长卷：工头、仵作、坊主和梁上的绳套，红圈是可查的证物", en: "The Beam at the Paper Mill · The scene frozen at the moment of the crime: the foreman, the coroner's aide, the owner and the noose; red rings mark the evidence" },
      { zh: "尸身 · 白描正背人形图上标着伤痕，带下划线的词点一下收进词囊", en: "The body · Wounds marked on the front and back body chart; tap an underlined word to put it in the pouch" },
      { zh: "卷宗 · 把词拖进同色的空位，一页全对，盖上朱印", en: "The dossier · Words dragged into blanks of their colour; a page all right is sealed in red" },
    ],
    zh: "洗冤笔录", en: "The Inquest Scrolls",
    genre: { zh: "宋代刑侦推理", en: "Song-dynasty detective deduction" },
    summary: { zh: "南宋提点刑狱官覆检白蘋县的五份“太干净”的检验格目：在定格的现场长卷里点人、点物、读文书，把人名、器物、痕迹、死因、处所和情由收进词囊，逐页填完卷宗；全对盖印，错两处以内只说“尚有两处以内不实”。六案连成一桩伪造会子的大案，最后亲手写判词。验尸手法依《洗冤集录》，人物与案情原创；网页之外还能导出为微信小游戏。", en: "A Southern Song judicial intendant reopens five inquest forms from Baipin County that are too clean: tap people, things and documents in a frozen handscroll of each scene, gather names, objects, marks, causes, places and motives, and fill the dossier page by page; all right and it is sealed, two or fewer wrong and it says only that. Six cases join into one of forged paper money, and the last verdict is written by hand. The inquest methods follow the Collected Cases of Injustice Rectified; the people and cases are original; it also exports as a WeChat mini game." },
    features: [
      {
        title: { zh: "CanvasKit 段落与文字几何", en: "CanvasKit paragraphs and text geometry" },
        description: { zh: "卷宗和证物由 CanvasKit 段落排版，用文字几何量出空位、找到手指下的词、画下划线。", en: "Dossiers and evidence are CanvasKit paragraphs whose text geometry measures blanks, finds the word under a finger and draws underlines." },
        source: 'src/view/type.mjs',
      },
      {
        title: { zh: "拖词、平移与缩放", en: "Dragging words, panning and pinching" },
        description: { zh: "把词签拖进卷宗空位，空位只收同类的词；现场长卷可拖动平移、双指缩放。", en: "Word slips are dragged into blanks that accept only their kind, and the scene scroll pans by drag and zooms by pinch." },
        source: 'src/view/dossier.mjs',
      },
      {
        title: { zh: "判词与笔录的文字输入", en: "Text input for the verdict and the notes" },
        description: { zh: "判词框放平台文本框，输入法照常可用；笔录是多行编辑器，收起后由段落画出并随存档保留。", en: "The verdict opens a platform text field with input methods, and the notes are a multi-line editor drawn as a paragraph at rest and saved." },
        source: 'src/view/notes.mjs',
      },
      {
        title: { zh: "按案载入与谜题审计", en: "Pictures by case, and the puzzle audit" },
        description: { zh: "每案的图片作为一组载入、一并释放；Node 测试验证每案可解、每个空位只有一个答案。", en: "Each case’s pictures load and unload as one asset group, and Node tests hold that every case is solvable with one answer per blank." },
        source: 'src/sim/audit.mjs',
      },
      {
        title: { zh: "清单载入的子集字体", en: "Subset fonts from a manifest" },
        description: { zh: "宋体与书法两套子集字体按引擎内容工具生成的清单载入，并校验 SHA-256。", en: "A Song face and a calligraphic face, both subset, load from a manifest built by the engine’s content tools and checked by SHA-256." },
        source: 'src/view/type.mjs',
      },
    ],
  },
  {
    id: 'luban', folder: 'LubanBridge', kind: '2d',
    scenes: [
      { zh: "蜀道悬桥 · 青绿山水间，墨书题签下的行人正踏上索桥", en: "The Shu Road · A hand-lettered title above a suspension bridge in the painted mountains" },
      { zh: "赵州桥 · 石拱跨过十六米河面，拱肩上的立柱托起桥面", en: "Zhaozhou Bridge · A stone arch spans sixteen metres, with posts supporting the deck" },
      { zh: "江南试通 · 挑夫和独轮车同上木桥，受力曲线随脚步和车轮起伏", en: "Jiangnan · A porter and a wheelbarrow share the timber bridge as the stress graph rises and falls" },
    ],
    zh: "鲁班造桥", en: "Luban's Bridges",
    genre: { zh: "物理造桥解谜", en: "Physics bridge-building puzzle" },
    summary: { zh: "同一座桥，挑夫走得过，换成运石车呢？从江南小河到蜀道深峡，跟着逐笔指引铺桥面、加斜撑，再试着用自己的图纸挑战五章二十五关。试通时看受力峰值，断桥后循着红圈找到最先断裂的杆件。把车队送到对岸，争取同时拿下过桥、省钱和无损三枚印记。沙盒里还能从六种载荷中自由编排最多三个车位，反复试验同一座桥。", en: "Your bridge holds a porter. Will it take a stone wagon? Follow the guide one stroke at a time, then try your own designs across 25 levels in five regions. Watch the stress peak as the convoy crosses. If the bridge fails, a red ring marks the first break. Earn three seals by getting everyone across within budget and without a single break. In the sandbox, mix six load types in up to three slots and test the same bridge again." },
    features: [
      {
        title: { zh: "逐笔造桥指引", en: "One stroke at a time" },
        description: { zh: "沿虚线拖动，逐段搭起桥面和支撑。换用自己的搭法，进度条仍会检查桥面是否连通两岸。", en: "Trace the dashes to lay the deck and braces. Switch to your own design and the progress meter still tracks the path between the banks." },
        source: 'src/sim/coach.mjs',
      },
      {
        title: { zh: "实时受力与断桥定位", en: "Peak stress and the first break" },
        description: { zh: "试通时用慢放观察杆件变色和受力峰值。回到图纸，红圈标出第一处断裂，提示该分担拉力还是缩短受压的长杆。", en: "Watch the load colours and peak stress in slow motion. Back on the drawing, a red ring marks the first break and a hint suggests how to relieve tension or brace a buckling member." },
        source: 'src/view/build.mjs',
      },
      {
        title: { zh: "沙盒车队编排", en: "Build a test convoy" },
        description: { zh: "三个车位可以选挑夫、独轮车、花轿、马车、牛车或运石车。点按车位切换载荷，比较总重和过桥表现。", en: "Fill up to three slots with porters, wheelbarrows, bridal sedans, horse carts, ox carts or stone wagons. Tap a slot to change its load and compare the results." },
        source: 'src/view/convoy.mjs',
      },
      {
        title: { zh: "2D 刚体与牵引", en: "2D physics and hitches" },
        description: { zh: "车轮在变形的桥面上滚动，牲口通过牵引绳带动车厢。桥断后，碎木和石块继续按刚体运动落水。", en: "Wheels follow the bending deck, and hitches transmit the pull of draft animals. Broken timbers and stones fall into the river as rigid bodies." },
        source: 'src/sim/run.mjs',
      },
      {
        title: { zh: "五地河岸风景", en: "Five riverside landscapes" },
        description: { zh: "水彩远山衬着近岸的石砌桥台、水车与人家。桥梁、车队和波光都由白鹭在游戏中绘制。", en: "Watercolour hills frame masonry abutments, waterwheels and riverside homes. Egret draws the bridge, convoy and glints on the water in the game scene." },
        source: 'src/view/river.mjs',
      },
    ],
  },
  {
    id: 'skyforge', folder: 'SkyforgeBlitz', kind: '3d',
    scenes: [
      { zh: "奥术铁砧 · 巴克带着转轮炮登上浮空平台", en: "Arcane Anvil · Buck and his rotary cannon above the floating islands" },
      { zh: "飞艇船坞 · 三叉戟炮弹越过浮岛", en: "Skyship dock · A Trident volley arcs over the islands" },
      { zh: "熔炉塔 · 巴克与薇拉合战机械巨龙伊格尼斯", en: "Furnace tower · Buck and Vex challenge the Mecha-Drake Ignis" },
    ],
    zh: "天穹轰炸：奥术铁砧", en: "Skyforge Blitz",
    genre: { zh: "2.5D 立体破坏弹射对战", en: "2.5D destructible artillery tactics" },
    summary: { zh: "选四位欧美潮玩火炮英雄之一，在可完全炸穿的三维浮空水晶岛与黑曜熔炉台上算风高抛。管理体力与 CT 行动延迟队列，自由叠加上弹连发、三叉戟、跃迁飞梭与全屏怒气必杀——既能用三叉戟掏空立足点把对手埋入风暴深渊，也能在六关远征终章击碎机械熔岩龙的背部火炮、高抛贯通胸口炉芯弱点。内置逆向风偏求解高智商 AI、同屏双人热座与三项神射靶场试炼。", en: "Command four stylized artillery heroes across destructible 3D floating crystal islands and obsidian forge ledges. Read the wind, balance stamina against the CT turn-delay queue, and stack Volley +2, Trident, Blink-Jet and POW ultimates to excavate enemy footing for pitfall K.O.s or shatter the Colossal Mecha-Drake’s dorsal turrets and exposed furnace core across Campaign, Boss Raid, Tactical AI Skirmish, 2P Hotseat and Trick-Shot Trials." },
    features: [
      {
        title: { zh: "立体岩层挖坑与熔岩焦痕", en: "3D SDF craters and molten rims" },
        description: { zh: "炮弹在距离场中挖开弹坑，岩层和装饰跟着缺口变化。切面上的余烬会随回合冷却。", en: "Shots carve a signed distance field. Cliffs and attached details follow the cut, and embers cool along the crater rim." },
        source: 'src/view/terrain-mesh3d.mjs',
      },
      {
        title: { zh: "关节炮手与熔炉巨龙", en: "Articulated gunners and a furnace-powered dragon" },
        description: { zh: "四名炮手用独立关节表现踏步、瞄准和后坐。机械巨龙的头部、背炮和胸炉分别对准战斗判定位置。", en: "Four gunners step, aim and recoil at separate joints. The dragon’s head, dorsal battery and furnace line up with their individual hit zones." },
        source: 'src/view/heroes3d.mjs',
      },
      {
        title: { zh: "双螺旋尾迹与折射冲击波", en: "Helical trails and shockwave refraction" },
        description: { zh: "飞行炮弹拖出三条交缠的双螺旋霓虹彩带与音爆烟环，爆轰碎石在 SDF 岩面上真实二次弹跳；自定义 GLSL/WGSL 后处理同时在 WebGL2 与 WebGPU 下绘制空气折射冲击波与黑洞引力透镜。", en: "Shells weave triple-ribbon helical plasma trails while 3D rock shards bounce down carved ledges, paired with dual GLSL/WGSL screen-space shockwave chromatic refraction and black-hole lens warping." },
        source: 'src/view/post-fx.mjs',
      },
      {
        title: { zh: "逆向算风 AI 与帧同步协议", en: "Inverse-ballistic AI and lockstep seam" },
        description: { zh: "高阶 AI 用同一套固定步长物理积分反解逆风高抛弹道，懂得用跃迁飞梭跳出深坑、开三叉戟挖穿薄崖；全部操作序列化为带状态校验和的确定性回合指令。", en: "Grandmaster AI integrates wind-drifted high-arc trajectories, escapes craters with Blink-Jet and hunts pitfall K.O.s, all through deterministic checksummed turn commands ready for lockstep transport." },
        source: 'src/sim/tactical-ai.mjs',
      },
      {
        title: { zh: "双模式拉弓与立体声铜管战歌", en: "Dual-mode aiming and synthesized brass" },
        description: { zh: "既可按经典刻度槽配合上回合黄金记忆游标微调力度，也可在触屏上反向拉弓拖拽并发捏合缩放全图；双总线混音器实时合成欧美铜管进行曲、重金属铁砧首领曲与声像定位炮响。", en: "Shoot with a classic power gauge and previous-shot memory tick or drag-slingshot directly on the battlefield with pinch zoom, backed by synthesized stereo brass marches, industrial boss riffs and panned artillery foley." },
        source: 'src/audio/sound.mjs',
      },
    ],
  },
];
