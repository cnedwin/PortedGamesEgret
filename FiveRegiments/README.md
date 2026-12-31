# 帝国竞技场 · Imperial Arena

## 简介 · Introduction

**烽火令与军功簿**　从「破关行」选择烽火令，在石门、粮仓和关城完成传烽、守粮、擒将。五营分别记录战功、配招、军阶和功勋印记。卷首可续最近一战，军功簿可选择其他营、路线和难度的存档。详见[行军与续战](docs/COURT.md)。

**Beacon Orders and the service book** · Open Expedition, then Beacon Orders. Light the beacons, hold the depot and defeat the commander. Each regiment keeps its own kit, merit and insignia. Resume the last campaign from the title or choose a checkpoint in the service book.

帝国竞技场是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的第三人称冷兵器对决游戏 Demo。从五营里选一营：羽林卫（单手刀与盾，重甲）、虎步（单手剑，轻甲）、陷阵营（双手长斧，重甲）、银翎卫（方天戟，骑披甲战马，重甲）、武射史（短弓与狩猎刀，轻甲）。每营带两个职业技能、最多四个天赋上阵，依次在县城校场、桃林溪畔、竹林古道、雪原关隘单挑另外四营的电脑对手，最后在王城宫前以一敌二，两人都倒下就是「双杀」。

**新玩法 · 五营擂台**　从卷首进入，挑一营连战五场。胜后查看下一名对手，决定是先疗伤，还是为后面的对局积攒怒气和体力。集齐五营的擂主印记。详见[擂台规则和训练指南](docs/COURT.md)。

**Five Banners** · Win five duels in a row with one regiment. Preview the next opponent before choosing healing, rage or stamina. Collect a title for each regiment. See the [rules and training guide](docs/COURT.md).

- 职业、技能、天赋、战技的名字和数值来自原作的公开版本公告和游戏内物品面板，生命值按原作（羽林卫 18000、虎步 12000、陷阵营 20000、银翎卫 13000、武射史 11000）；公告里没有的数都在 [docs/DESIGN.md](docs/DESIGN.md) 里标明是本作自定。
- 伤害公式按武器面板、重甲轻甲面板和生命值推算：普通一刀掉对方 6%–13% 的血，大招暴击最多三成，不会被一刀秒，一场打四十秒左右、来回好几次。
- 五营都能在步战近身模式下手动选八向。银翎卫可以骑乘跳跃。武射史全程步战。
- 武器带战技，怒气满了按 X 放（羽林卫的盾牌战技按 Z）；R、T 放职业技能。
- 银翎卫骑马作战：E 上马下马，U 召唤战马，马上以挥砍为主、也能刺，马跑起来按 X 架枪；职业技能要下马才能放。
- 银翎卫玩家默认下马后按 R 或点「回马枪」侧撤踏定、转身送枪，按 T 或点「猪突猛进」向前冲刺。上步挥砍仍可在征途的配招界面装备。 · On foot, the Silver Wing Guard can sidestep and turn back with Returning Spear (R), or charge with Ferocious Charge (T). Forward Slash can still be equipped on the road.
- 按键和界面按原作 PC 版的布局：顶上罗盘、对手头顶名牌、左下生命体力数值、底部 1–0 物品栏和技能、战技与怒气条。
- 人物、战马、兵器和场景物件是 3D 模型，人物和战马骨骼绑定；人的站、走、跑、侧移、后退用动作捕捉数据，挥砍、格挡、技能是按兵器写的姿态加反向动力学，马的走、小跑、疾驰按落蹄顺序用代码驱动。
- 五处对决场和三处战役场地各有天空、光照、雾和调色，有阴影、环境光遮蔽、泛光，以及落花、飘雪、竹林薄雾、宫前火星这些天气粒子。

Imperial Arena is a third-person cold-steel duelling demo made on its own with
[Egret Rebuild](https://github.com/cnedwin/Egret_rebuild), the new Egret engine. Choose one of five regiments — the
Imperial Guard (sabre and shield, heavy armour), the Tiger Step (sword, light armour), the Berserker Battalion
(two-handed long axe, heavy armour), the Silver Wing Guard (fangtian ji on an armoured horse, heavy armour) or the
Martial Archery Expert (short bow and hunting knife, light armour) — fit two of its skills and up to four talents, and
fight one AI opponent from each of the other four, one at a time; then two at once before the palace, where felling
both is the "double kill".

- The professions, skills, talents and weapon arts, their names and numbers, come from the original's published notes
  and in-game item cards, the health from the original; whatever the notes do not give is marked as this demo's own
  in docs/DESIGN.md.
- A basic hit typically costs 6–13% health. The damage curve caps even the strongest critical hits.
- All five regiments support eight-way melee input on foot. Silver Wing Guard can jump on horseback. The Archer always fights on foot.
  Holding a guard at the right moment deflects a blow. Stamina governs every swing.
- A weapon art goes with X when the rage is full (the shield's with Z); R and T are the profession skills.
- The Silver Wing Guard fights from the saddle, mostly cutting and sometimes thrusting, and couches the ji with X once
  the horse is running; his profession skills need his feet on the ground.
- The keys and the panels follow the original's PC layout.
- Fighters, horse, props and buildings are 3D models. The characters and horse are rigged. For the fighters, standing,
  walking, running, side steps and backing off are motion capture; cuts, guards and skills are poses written for each
  weapon, reached with inverse kinematics; the horse's walk, trot and gallop move its legs in code by their footfalls.
- Each of the eight places has its own sky, light, fog and grade, with shadows, ambient occlusion and bloom, and
  weather: falling petals, snow, mist among the bamboo, sparks before the palace.

[在线试玩 · Play online](https://cnedwin.github.io/PortedGamesEgret/FiveRegiments/)

## 玩法与操作 · How to play

擂台败北后选「拆这一招」，慢看对手起手和双方距离，再亲自格挡或走位。暂停可退出。练习后回原战果，军功、连胜与补给不变。实战右侧只提示当前一招，完整按键表在卷首「操作」。

After an arena loss, choose Train defence. Watch the windup in slow motion, then defend from the original positions. Pause to leave. No rewards or supplies change. Find all bindings under Controls.


**[校场试招 · Training](docs/COURT.md)**

卷首点「校场试招」直接开始，或点「五营演武」选双方、场景、难度和规则，支持同营。暂停或结算后可半速回看最近三秒、重试或换营。演武不影响征途评等。

Choose Training for a quick start or Custom training to set both sides, venue, difficulty and rules. Mirror matches are allowed. Pause or finish to watch the last three seconds at half speed, retry or swap roles. Training leaves ratings intact.

**一局怎么走 · A run**

1. 选营：五个人站在校场上，左右键或点击切换，看兵器、生命和打法。 · Choose: the five stand on the drill ground; the arrows or a click turn between them.
2. 配技能：从本营技能里选两个，天赋最多四个（有默认搭配）；同一页列出本营的战技。 · Fit: two skills and up to four talents, with a default set; the weapon arts are listed on the same page.
3. 征途的前四场为单挑，每营有固定的对手顺序和关卡配置。胜出后满血进入下一场，重试不改变难度。 · Each regiment has a fixed sequence of four duels and its own opponent presets. Wins restore health. Retries keep the same difficulty.
4. 王城终局以一敌二，按玩家所选营别，两名对手各以 48% 至 60% 生命入场。用 C 切换锁定目标。 · The palace finale pits you against two opponents starting at 48–60% health depending on the route. Press C to switch targets.
5. 结算：用时、剩余生命、弹刀、破防、被击中次数折成分数，按甲乙丙丁评等，每营记最好的一次。 · The tally: time, health left, deflections, guards broken and blows taken make the score, marked 甲 乙 丙 丁; the best of each regiment is kept.
6. 自由对决：任选自己和一到两个对手、任选场景。 · Free duel: any regiment against one or two others, in any place.

**破关行 · Expedition**

选营、配招后沿石门关、赤旗粮仓、照夜内城逐关推进。守兵会随路线迎战，清敌后沿发亮的关门标记进入下一关。粮仓都尉和照夜镇将会在战中换招。初玩可选「行军」，熟悉格挡和走位后可选「死战」。步兵和弓手可沿坡登上高台，在矮墙边朝墙移动并按跳跃也能翻上。

Choose a regiment and make your way through Stonegate Pass, Red Banner Depot and Nightwatch Citadel. Defeat the sentries, then follow the illuminated gate. Both commanders switch stances during the fight. Start with March or choose Veteran for the harder encounters. Foot fighters can use the ramps or vault low ledges by moving into them and jumping.

**三局两胜 · Best of three**

选定对手和首轮场地，先赢两轮者获胜。每轮换到另一张场地。 · Choose one opponent and the opening arena. The next round changes fields. The first fighter to win two rounds wins the series.

**手感 · Handling**

- 手动选向时，按住左键划向，松开出招，起势时按 Q 撤回。触屏可远滑后回到起点松开撤招。 · In Directional mode hold the left button, move to aim and release. Cancel the preparation with Q or slide out and back on touch.
- 格挡：按住右键。方向对上才挡得住；挡偏了只卸一半（盾牌挡偏了漏两成半，且更耗体力）。刚举起的 0.2 秒内接住是弹刀：不耗体力，对方踉跄。双手兵器蓄满的重劈弹不开。 · Guard: hold the right button. Only the right line holds; a wrong one takes half (a shield on a wrong line lets a quarter through and costs more stamina). Caught in the first 0.2 s it is a deflection. A fully wound two-handed cut cannot be deflected.
- 「格挡辅助」（默认开）：按住右键时自动对准最近的来刀；关掉后全靠自己读刀。 · Guard assist (on by default) turns a held guard to the blow coming; turned off, you read the direction.
- 虎步回旋击挥过后，准星的虚线环或手机格挡键的亮边提示可接格挡。此时新按右键或触屏格挡，松开后可接已装备的挥砍。 · After Tiger Step's Spin, the dashed reticle ring or outlined touch button signals a fresh guard press. Release guard to follow with Triple Cut if equipped.
- 踢：F，踢中正在格挡的人破防。 · Kick: F breaks a held guard.
- 重击按住蓄力再松开。羽林卫和虎步默认可在收招最后 100 毫秒预输入下一次普通攻击。 · Hold to charge and release for a heavy attack. Imperial Guard and Tiger Step accept the next basic attack in the last 100 ms of recovery by default.
- 体力：出手、冲刺、跳、被挡都耗体力；见底时举不住兵器。 · Stamina: every swing, sprint, jump and guarded blow costs it; with none left you cannot hold a guard.
- 战技与怒气：打中、挨打、格挡、弹刀都会涨怒气；战技框下面是怒气条，满了框就亮，按 X 放（羽林卫的盾牌战技按 Z）。 · Rage builds as blows land, are taken, guarded and deflected; the bar under an art fills and the art lights when it can go: X (the Imperial Guard's shield art Z).
- 护甲：重甲挡得多、跑得慢；轻甲挡得少，但有三成三的几率偏斜、这一下只吃一半，跑得快。 · Armour: heavy takes more off and is slower; light takes less but deflects a third of blows to half, and is quicker.
- 弓（武射史）：按住左键拉弓，松开放箭，箭朝准星飞；拉满更准更疼，满弓拉太久会抖。弓在手上时右键不举挡，被贴身按 2 换狩猎刀、1 换回弓。 · The bow: hold to draw, let go to loose at the crosshair; held long at full draw it shakes. 2 takes up the knife, 1 the bow.
- 只有银翎卫可以骑乘。E 上下马，U 召马，空格骑乘跳跃，职业技能在下马后开放。武射史全程步战，1 和 2 切换远近两种模式，Q 可取消蓄力。 · Only Silver Wing Guard can ride. Use E to mount or dismount, U to call the horse and Space to jump. Dismount to use profession skills. The Archer stays on foot. Use 1 and 2 to change range and Q to cancel a draw.
- 绷带：按 3，一秒半包好，回两成生命，一场两卷。 · Bandage: 3, a second and a half, a fifth of your health back, two a fight.
- 连击（B）：开着时按住左键就一刀接一刀，不再蓄力。 · Continuous attack (B): while on, a held button strikes blow after blow instead of winding up.

| | 键盘与鼠标 · Keyboard and mouse | 手柄 · Gamepad | 触屏 · Touch |
|---|---|---|---|
| 移动 · Move | WASD / 方向键 · arrows | 左摇杆 · left stick | 左下摇杆 · stick, lower left |
| 转镜头、定刀路 · Turn, set the line | 移动鼠标（开打时鼠标锁在画面里） · move the mouse (held in the page while fighting) | 右摇杆 · right stick | 右侧拖动转镜头，在「出手」上滑动选向 · drag on the right to turn and swipe on Strike to aim |
| 攻击 / 拉弓 · Strike / draw | 左键按住预备，松开出手 · hold left button to ready, release to strike | RT | 「出手」，按住不动是蓄力或拉弓 · Strike; held still, a heavy blow or the draw |
| 格挡 · Guard | 右键 · right button | LT | 「格挡」 · Guard |
| 踢 · Kick | F | X | 「踢」 · Kick |
| 跳 · Jump | 空格 · Space | B | 「跳」 · Jump |
| 冲刺 · Sprint | 左 Shift | 按下左摇杆 · L3 | — |
| 职业技能 · Profession skills | R / T | LB / RB | 两个技能键 · two skill buttons |
| 战技 · Weapon art | X（羽林卫的盾牌战技 Z） · X (the shield's: Z) | Y（盾牌战技 十字右） · Y (shield: d-pad right) | 「战技」「盾牌战技」 · Art, Shield art |
| 出手方向 · Direction | 小键盘 1–9，5 除外 · keypad 1–9 except 5 | — | — |
| 切换锁定目标 · Next target | C | — | — |
| 单击 / 连击 · Single or continuous | B | — | — |
| 物品栏 · The bar | 1 2 兵器、3 绷带 · 1 2 weapons, 3 bandage | A 换兵器、十字下 绷带 · A weapons, d-pad down bandage | 「换刀」「绷带」 · Knife, Bandage |
| 上马 / 下马 · Mount or dismount | E | 十字上 · d-pad up | 「上马」「下马」 · Mount, Dismount |
| 召唤战马 · Call the horse | U | 十字左 · d-pad left | — |
| 视角 · View | V 第一/第三人称，滚轮远近 · V first or third person, wheel nearer or further | — | — |
| 锁定 · Lock on | 中键 · middle button | Y / R3 | 默认锁定单个对手 · on by default against one foe |
| 界面 · Panels | Tab 隐藏，Ctrl+H 按键提示 · Tab hides them, Ctrl+H key hints | — | — |
| 菜单 · Menu | Esc | Start | 「暂停」 · Pause |

设置：画质（低 / 中 / 高，首次按设备自动选）、操作方式（方向 / 经典）、格挡辅助、血雾、声音、上下反转、鼠标灵敏度；中英文在卷首切换。羽林卫和虎步在触屏上也可以手动选向，手柄用右摇杆选向。 · Settings: picture quality (chosen by the device at first), the control scheme, guard assist, blood, sound, invert Y and mouse sensitivity; the language is switched on the title. Imperial Guard and Tiger Step support directional touch controls. Aim with the right stick on a gamepad.

**五营 · The five regiments**

| 营 · Regiment | 兵器 · Arms | 护甲 · Armour | 生命 · Health | 默认技能（R、T） · Default skills | 战技 · Weapon arts |
|---|---|---|---|---|---|
| 羽林卫 · Imperial Guard | 环首刀（单手利刃）、盾 · sabre, shield | 重甲 · heavy | 18000 | 冲锋突刺、蛮牛冲击 | X 终结打击，Z 盾牌猛击 |
| 虎步 · Tiger Step | 汉剑（单手利刃） · sword | 轻甲 · light | 12000 | 回旋击、挥砍 | X 终结打击 |
| 陷阵营 · Berserker Battalion | 长斧（双手斧钺） · long axe | 重甲 · heavy | 20000 | 下劈、剑气斩 | X 斧钺猛击 |
| 银翎卫 · Silver Wing Guard | 方天戟（长杆斧钺）、披甲战马 · fangtian ji, horse | 重甲 · heavy | 13000 | 回马枪、猪突猛进（下马） | 步战 X 斧钺猛击，马上 X 架枪 |
| 武射史 · Martial Archery Expert | 短弓、狩猎刀 · bow, knife | 轻甲 · light | 11000 | 扇形射击、飓风箭 | X 多重射击 |

每营的全部技能（共二十一个）、天赋、战技、伤害公式和每个数的出处见 [docs/DESIGN.md](docs/DESIGN.md)。 · All the skills (twenty-one), talents, weapon arts, the damage formula and where every number comes from are in docs/DESIGN.md.

## 美术、声音与平衡 · Art, sound and balance

- 羽林卫与虎步的精确判定对局默认以正常速度运行。添加 `tempo=0.9` 可对比旧版 0.90 倍节奏。两种节奏都按每秒 60 次模拟步进。 · Precision play runs at normal speed. Add `tempo=0.9` to compare the earlier pacing. Both use 60 steps per simulation second.
- 普通移动动作采用闭合循环及归一化动作混合；同一东方色系的装饰性发光圆环、星芒和数字铜饰使用固定复用池，减少动效设置可关闭新增扩散与漂移。一次性合成音频仅在必要时保留峰值余量及柔和尾端，不改曲目、音量与播放事件。 / Closed locomotion cycles and normalized blending improve visual continuity. The decorative halo/star motifs and floating plates stay within bounded pools; reduced motion suppresses the added motion. One-shot audio mastering preserves headroom and smooth endpoints when needed without changing playback events or loop music.
- 角色既有姿态组合完成后，独立的头部装饰通道以有界四元数过渡衔接普通移动和已有表现状态；位置、其他已测骨骼及原动画事件时序均保持。标题、选营镜头独立缓动，入场与结算提示牌保持原显示区和时长并统一演出。 / A bounded render-only quaternion transition on the independent head channel links the existing display poses without changing positions, other tested bones or event times. Menu staging and scene notice composition use separate cinematic easing; their timing and interaction stay unchanged.
- 实战角色增加独立的非闪光式表面色调动画，同一套有界渐变应用于现有表现状态和反馈，增加独立头部装饰性的非写实表情过渡；原模型贴图、非装饰骨骼、位置、事件和规则不变，共享队伍材质不改动。既有装饰环与星纹加入展开、旋转、收束，数字卡错层并让开画面主体，维持原复用池、寿命及减少动效。 / In-match owned character surfaces have a restrained independent color animation, with a separate decorative head expression; original textures, nondecorative bone transforms, positions, event timing and rules remain unchanged. Shared troop materials are untouched. The existing decorative motifs unfurl and settle, and overlapping feedback plates use bounded safe-area lanes without changing their lifetime. Authored interactive pose libraries are retained.
- 卷首和选营使用独立的挺拔展示姿态、自适应镜头与错相的真实待机动作，固定截图和减少动效保留原姿态，不修改实战骨骼动作或判定。五套真实步态保留，并优化普通移动的起停、转向衔接。 / The title and selection use a composed preview-only posture, screen-aware camera and phase-offset captured idle. Fixed captures and reduced motion retain the original pose; combat motion and rules remain independent. Captured locomotion transitions are retained.
- 县城校场使用雨后晨光、远山与湿泥积水。场景按需加载物件，原生 HUD 为手机安全区域留白。 · Dawn over wet clay and distant ridges sets the county scene. Each location loads its own props. The native HUD respects device safe areas.

- 五营均为成年角色。羽林卫、陷阵营、银翎卫为男性，虎步、武射史为女性。[五人和战马](tools/assets/imperial/README.md)与 [32 类场景物件](tools/assets/courtyard/README.md)均由本地脚本分三档建模，旧骨架与动作许可见[素材来源](docs/ASSETS.md)。 · Local scripts build three tiers for the five adult characters, horse and 32 props. Tiger Step and the Martial Archery Expert are women. The other three fighters are men. See the asset credits for skeletons and motion licenses.
- 道具由 `src/view/weapons.mjs` 建模。银翎卫的双月方天画戟采用演义化造型。 · The game builds hand props in code. The Silver Wing Guard’s design draws on the romanticized Three Kingdoms tradition.
- 战马的步态用代码驱动：走是四拍、小跑是对角两拍、疾驰是旋转式，各有自己的落蹄顺序、步幅和摆幅，按马速混合；身体随步态起伏俯仰，头随之点动；受重击人立，被砍倒侧翻。骑手按马鞍的位置坐上去，大腿分开夹住马腹，上身朝鼠标方向扭转。 · The horse's gaits are driven in code: a four-beat walk, a two-beat trot and a rotary gallop, each with its own footfalls, stride and swing, blended by speed; the body rises and pitches over them and the head nods; it rears at a hard blow and goes down on its side when killed. The rider sits where the saddle is, legs astride, his chest turning toward where the mouse looks.
- 站、走、跑、后退、侧移来自 CMU 动作捕捉库，用 `tools/retarget.mjs` 离线重定向到每个人物（对齐静止姿势的骨骼方向、去掉根部转向、截出循环段，侧移的另一边是镜像）。 · Standing, walking, running, backing off and side steps are CMU motion capture, retargeted offline onto each fighter by `tools/retarget.mjs`.
- 实战的 23 个技能展示槽各自绑定不同的授权幻想全身剪辑，五类卡通反应也独立绑定。另有 31 个座姿分层合成片段（含闲置、上/下马）；下肢使用真实动画源的有界装饰旋转，不再以固定遮罩屏蔽。原有游戏姿态、附件和鞍座约束继续处理，源根位移不用于游戏。减少动效及可选资源缺失时回退；仅在对局加载，座姿库只给骑乘角色加载。 · Each of the 23 art slots selects a distinct licensed fantasy clip, with five distinct cartoon responses and 31 independently encoded seated compositions. The existing attachment, seat and game state constraints remain authoritative. Optional assets load for matches and retain the original fallback. See [asset credits](docs/ASSETS.md).
- 左右劈、上劈和突刺按兵器使用独立姿态。蓄力保持蓄势，放手时腰身与手臂接续发力，重兵器有更明显的随势收招。近战站姿用脚掌作落地参考，双手兵器按实际掌心调整握点。 · Side cuts, overhead and thrust use per-weapon poses. A charge holds its wind-up until release, with torso-led motion and a longer follow-through for heavier weapons. Grounded poses reference the ball of the foot, and the second hand follows the weapon at its palm grip.
- 刀风对齐出手时刻。格挡、弹刀、护甲命中和重击有各自的声画反馈，火花按当前帧的兵器与防守者位置绘制。 · Swing audio follows the release, and blocks, parries, armour hits and heavy blows have distinct cues. Contact effects use the current frame's weapon and defender positions.
- 天空与地表以 Poly Haven 的 CC0 全景和扫描素材为基础。校场另行烘焙晨曦和雨后的地表。 · Poly Haven CC0 panoramas and scans provide the sky and ground sources. The drill ground adds a custom dawn and wet clay bake.
- 音乐、脚步和交锋声均由代码合成。校场试招使用独立的 24 秒曲目，菜单和其他对决沿用拨弦和战鼓。 · All sound is synthesized. Training has its own 24-second loop. The menus and regular fights retain plucked strings and war drums.
- 伤害公式用 `node tools/formula.mjs` 推算和实测：它列出每对营之间普通一刀、蓄力一刀、最大技能或战技暴击各掉对方多少血，再让电脑对电脑打 200 场，量每一下实际掉多少（中位数 7.8%，最大 28.8%）、一场多长（平均 41 秒）、领先方换手几次（平均 2.3 次）。 · The damage formula is worked out and checked with `node tools/formula.mjs`: the table of what each blow takes, then 200 bouts measured (a landed blow a median 7.8% of health, the biggest 28.8%, 41 s a bout, the lead changing hands 2.3 times).
- 旧版平衡测试用 `node tools/trial.mjs` 让电脑和电脑在 18 米的场地上对打。两边强度都是 0.6、每对打 60 场时，五营的总胜率在 35%–63% 之间（羽林卫 53%、虎步 49%、陷阵营 63%、银翎卫 51%、武射史 35%）；强度 0.42 时在 40%–65% 之间。调的只是本作自定的数（出手快慢、箭本身的伤害、电脑的打法），官方和面板上的数没动。克制关系明显：穿轻甲、跑得快的虎步几乎压死武射史。 · Balance by the computer fighting itself: at strength 0.6 every regiment wins 35–63% overall, at 0.42, 40–65%. Only this demo's own numbers were tuned. The quick, light-armoured Tiger Step all but always beats the Archer.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `@egret/engine/world3d` · `createSurfaceMaterial3D` (7.4) | 斧柄和箭杆使用物体坐标，转身、挥斧和射箭时木纹跟随武器。 · The grain stays on axe handles and arrows as the wielder turns, swings or shoots. | `src/view/weapons.mjs` |
| `@egret/engine/play` · `game.text` (7.5) | 伤害数字按界面缩放调整描边，在明亮战场上保持一像素的深色轮廓。 · Damage numbers keep a dark one-CSS-pixel outline as the HUD scales against bright scenery. | `src/hud.mjs` |
| `@egret/engine/webgpu/world3d` · `createWorld3DApp` | 3D 渲染器、资源生命周期与画质档位；默认 WebGL2，`?backend=webgpu` 用 WebGPU · renderer, resource ownership and quality tiers; WebGL2 by default, WebGPU on request | `src/main.mjs` |
| `play3dAttached`, `game.show`, `createUiScreenStack` | 3D 与原生界面共用活动帧时钟、菜单与模态栈 · one active frame clock, native menus and modal stack | [main.mjs](src/main.mjs)、[screens.mjs](src/screens.mjs) |
| `createUiSemantics`, `createBrowserSemantics`, `createUiTester` | 具名控件、读屏投影及自动验收 · named controls, accessible projection and acceptance checks | [main.mjs](src/main.mjs)、[accept.mjs](test/accept.mjs) |
| `fit: 'expand'`, `portrait`, `uiScale` | 横竖屏布局、可触控大小和安全区适配 · screen geometry, physical control sizes and safe areas | [main.mjs](src/main.mjs)、[hud.mjs](src/hud.mjs) |
| `createMovementControl`, `createActionControl`, `game.pointer`, `game.keys` | 触屏和原生鼠标锁定/键盘输入 · native touch controls, pointer lock and keyboard input | [hud.mjs](src/hud.mjs)、[input.mjs](src/input.mjs) |
| `loadGltf3D`（GLB） | 五个带骨骼的人物、带四足骨骼的战马和三十二件场景物件，各三档 · five rigged fighters, the rigged horse and thirty-two props, three sets each | `src/main.mjs`、`src/view/stage.mjs` |
| 骨骼节点（`Object3D` 的位置与旋转） | 每帧把动作捕捉姿态写进人的骨骼，再叠加反向动力学和腰身扭转；战马的腿骨按步态逐帧转动 · each frame the captured pose is written to the fighters’ bones with IK and the twist laid over it; the horse's leg bones are turned by its gait | `src/view/motion.mjs`、`src/view/rig.mjs`、`src/view/figure.mjs`、`src/view/horse.mjs` |
| `Object3D.localToWorld` | 从战马的脊骨取马鞍位置，骑手每帧坐上去；第一人称取人物头部位置 · the saddle's place from the horse's spine for the rider each frame; the head's place for the first-person view | `src/view/horse.mjs`、`src/view/figure.mjs` |
| `createGeometry3D`、`createCylinderGeometry3D`、`createStandardMaterial3D` | 按尺寸建模的八种兵器、弓弦、箭，钢刃双面 · the eight weapons, the string and arrows modelled to size | `src/view/weapons.mjs`、`src/view/figure.mjs` |
| `createCubeTextureFromEquirect3D` + `scene.environment` / `background` | 五张天空全景图做背景和基于图像的环境光 · five panoramas as sky and image-based light | `src/view/stage.mjs` |
| `Texture3D`（`repeat`、各向异性、mipmap） | 扫描材质铺在 1600 米的地面和城墙、宫墙上 · scanned materials over the ground and walls | `src/view/stage.mjs` |
| `createDirectionalLight3D`（级联阴影）、`createHemisphereLight3D`、`createPointLight3D` | 太阳和阴影（高画质两级级联）、天光、火盆的火光、命中闪光 · the sun and its shadows, sky light, braziers, the flash of a hit | `src/view/stage.mjs`、`src/view/effects.mjs` |
| `scene.fog`（指数雾） | 每个场景的雾，竹林最浓 · each place's fog, thickest among the bamboo | `src/view/stage.mjs` |
| `renderer.postProcess`、`renderer.exposure` | 泛光、环境光遮蔽（高画质）、FXAA、暗角、饱和度、对比度、亮度，每个场景一套 · bloom, SSAO, FXAA, vignette and a grade per place | `src/view/stage.mjs` |
| `createParticleEmitter3D` | 火花、血雾、尘土、毒雾、火盆的火 · sparks, blood, dust, poison, fire | `src/view/effects.mjs` |
| `createGpuParticles3D` | 落花、飘雪、薄雾里的光尘、宫前的火星 · petals, snow, motes and embers | `src/view/effects.mjs` |
| 动态几何（`Attribute3D` 的 `dynamic` 与 `touch()`）、`createRingGeometry3D`、`createUnlitMaterial3D` | 刀光拖尾、剑气、蛛网、落地冲击波 · blade trails, the flying cut, the web, the ring of a slam | `src/view/effects.mjs` |
| `projectToViewport3D` | 伤害数字，对手头顶的名牌和血条 · damage numbers, the nameplates and health over the foes | `src/main.mjs`、`src/hud.mjs` |
| `@egret/engine/input/gamepad` · `createGamepadInput` | 手柄：每个物理帧把浏览器的手柄读进来，按标准布局的按钮名（`a`、`r2`、`l3`……）取键，摇杆去掉死区并拉满行程 · the pad, read each tick, its buttons by the standard layout's names and its sticks with the dead zone taken off | `src/input.mjs` |
| `@egret/engine/kit` · `createSaveStore` + `@egret/engine/web/kit` · `browserSaveStorage` | 设置与每营最好评等；坏档另存后重新开始，写不进时卷首提示 · settings and each regiment's best; a broken save set aside, a refused write said on the title | `src/saves.mjs`、`src/main.mjs` |
| `@egret/engine/kit` · `encodeWav` + `@egret/engine/web/audio` · `createBrowserAudio` | 合成音效和音乐 · synthesized sound and music | `src/audio.mjs` |

## 已验证 · Verified

- 白鹭 7.5.0 · 在 Windows 的无头 Chromium 156（WebGL2、SwiftShader）中单独绘制并回读战斧。此项未覆盖真机性能。 · On Windows, headless Chromium 156 with WebGL2 and SwiftShader rendered the axe in isolation and read back the pixels. Device performance was outside this check.

本轮校场复查命令见[验收与诊断](docs/COURT.md#verification)。以下旧版记录及 [QUALITY.md](QUALITY.md) 中的帧率、下载量和测试项数仅对应各自的构建。新版重做了所有角色与场景物件，需单独测量。

See [training verification](docs/COURT.md#verification) for repeatable checks. The results below and in QUALITY.md describe earlier builds. Remeasure frame times and downloads for this revision.

- WebKit 首场景追加验证：初次进入的实际 3D 场景已恢复，移动 Apple WebKit 稳定背缓冲，其他画质及玩法不变；173/173 Node。真实 iPhone 性能未测，详见 QUALITY。 / First-world-scene pixels now appear after the mobile Apple WebKit fixed-back-buffer fallback; 173/173 Node checks. Physical iPhone performance untested; see QUALITY.

- 2026-11-28：Windows Playwright WebKit iPhone 15 Pro 配置下修复启动兼容问题，标题截图及触摸设置通过，172/172 Node 测试通过；不是 iPhone 真机验收。见 [QUALITY.md](QUALITY.md)。 · Startup, title screenshot and touch Settings pass on Windows Playwright WebKit in an iPhone 15 Pro profile; 172/172 Node tests pass. Not a physical iPhone test. See QUALITY.md.

- `node --test test/*.test.mjs`（Node 22）：32 项全过——对决规则 17 项（轻击与蓄力、刀路对上才挡得住、弹刀、踢和体力见底破防、蛮牛冲击让人 4 秒不能攻防并撞人落马、箭与盾、毒瘴按秒掉血并传给身边同伴再免疫、每个战技要够怒气才能放并打中后进入冷却、盾牌猛击击倒、终结打击击杀后刷新、每个职业技能都能跑完、任意两营打到分出胜负且同种子同结果、一打二两人都倒下算赢、骑马加速疾驰和大弯、马跑起来才能架枪而职业技能要下马、架枪打马头右前方而不打正前方、骑手与马分担伤害和战马被砍倒落马、金戈铁马与龙精虎猛、伤害公式里普通一击掉 4%–20% 而最大一击也打不到 40%、绷带），存档 6 项、征途 2 项、人物与动作资源 3 项、文字 2 项、引擎副本 2 项。 · 32 pass, 17 of them on the fight rules: the Bull Charge, the poison, every weapon art and its rage, the couched ji taking a man off the horse's right front, the talents, and the damage formula's promise that an ordinary blow takes 4–20% and no single blow reaches 40%.
- `node test/accept.mjs`（无头 Chromium + SwiftShader，1024×600）：21 项全过——卷首、键盘选营、配技能（虎步的两个天赋可去可回、战技列在同页）、阵前、开打、替身打完、结算、回卷首、设置里关血雾并存档、切英文、地址直接进一场以一敌二并打完、三张截图基线，全程无控制台错误、无缺文件。 · 21 pass in headless Chromium, the whole road and a one-against-two fight played out, with no console errors or missing files.
- 电脑对电脑的平衡数字见上节；终局一打二用电脑替身当主角跑过每一营。 · The balance figures above; the last fight was run with a stand-in hero for every regiment.
- 五个场景、五个人物的站立与走路、准备、格挡、出刀、突刺、拉弓姿态都截图看过（高画质与低画质）。 · Every place, and every fighter standing, walking, ready, guarding, striking, thrusting and drawing, was looked at in screenshots.
- 品质验收见 [QUALITY.md](QUALITY.md)。 · Quality results are in QUALITY.md.

## 已知问题 · Known issues

- 受限网速下仍需等待首屏的场景与五个角色下载、解码、着色程序准备。见 [L1](QUALITY.md)。 · On a throttled link, first entry still has to download and decode the drill ground and all five figures, then finish program preparation. See [L1](QUALITY.md).

- 旧版无头浏览器的软件渲染数据不能推断当前设备帧率。触控响应和真实手柄需分别验收。 · Software rendering on older builds cannot predict current device frame rates. Validate touch and physical controllers separately.
- 鼠标划向、指针锁定与按住蓄力的自动化测试仅覆盖输入流程。真人体验还需结合鼠标灵敏度与帧率评价。 · Automated pointer checks cover input handling. Assess perceived response separately with the intended mouse sensitivity and frame rate.
- 手柄映射需要用实体手柄复核，混音也需要扬声器试听。 · Physical gamepad and speaker checks remain separate from the automated browser tests.
- WebGPU：无头 Chromium 里 `?backend=webgpu` 的界面正常，但 3D 画面是空白的，原因没有查明，所以默认用 WebGL2（ENGINE-NOTES 3）。 · WebGPU: in headless Chromium the interface draws but the 3D scene is blank; the cause is not found, so WebGL2 is the default.
- 五营征途按职业分别校准。64 组留出种子下，五营的自动控制器各赢下终局 19 至 34 次。真人难度还需要实玩评估。 · Across 64 held-out seeds per regiment, automated fighters won 19–34 finales. Player difficulty still needs playtesting.
- 伤害公式是本作推算的（原作没有公布）：等级与熟练度加成 2.8、护甲常数 6000、单次上限曲线 0.4 都是为手感定的；武器、护甲、生命和技能百分比用的是原作的数。只拿到一套百炼重甲、一套百炼轻甲和每种武器一件的面板，锤锻词条（如「抵挡挥砍伤害」）没有算进去。 · The damage formula is this demo's (the original does not publish one): its three constants are set for the feel, while the weapon, armour, health and skill numbers are the original's. Only one high-quality armour set of each kind and one weapon of each kind were on cards, and their forged extras are left out.
- 原作的战技来自武器的锤锻属性，同一种武器可能锤出别的战技；本作每种武器只用截图里的那一个。双手利刃（如斩马刀）等没有截图的武器种类，战技没做。 · In the original a weapon's art comes from its forging and may differ; each weapon here has the one on its card.
- 一部分官方技能、天赋没做，因为公告只有名字或只写了改动（列在 DESIGN）。 · Some official skills and talents are left out because the notes give only their names or changes (listed in DESIGN).
- 演出使用动作捕捉与手工姿态混合，平地有脚步约束。台阶和斜坡仍可能穿插。 · Captured motion and authored poses share flat-ground foot constraints. Steps and slopes can still cause clipping.
- 同一画质下，不同场地与阵容的实际下载量取决于场景物件与缓存状态。 · Downloads vary with the location, roster and cache state.
- 界面布局和按键按公开的按键表和沙盒战争类 PC 游戏的常见布局做，没有对着原作截图逐像素比对；手上没有截图可对，罗盘、名牌、物品栏的样式是自己画的。 · The panels and keys follow published key lists and the usual layout of sandbox-war PC games, not a pixel comparison with screenshots; the compass, nameplates and bar are drawn here.
- 战马右后腿的源骨架活动范围仍有限。 · The horse rig still limits articulation of the right hind leg.
- 旧版品质验收未达标 · Earlier quality check failures（[QUALITY.md](QUALITY.md)，2026-11-29，无头 Chromium + SwiftShader · headless, software rendering）：F1 桌面帧时间 p95 ≤ 16.7 ms（p95 83.4 ms over 62 frames）。

## 已解决 · Solved

- **选营读招**　武器和生命并排，招式说明按页切换，每页给出冷却时间。选营保持不变，可用触摸、鼠标或键盘逐招查看。固定步重放同时固定光栅尺寸，避免重复截图时世界分辨率不同。 · **Skill preview** shows weapon and HP side by side and cycles through one skill and its cooldown per page. The selection stays put while browsing by touch, mouse or keyboard. Fixed-step replay keeps the same raster dimensions across captures.

- **兵器拿反了**：手的坐标系用左手系拼出旋转，得到的四元数是错的，刀从手背穿出来。改成 `basis(cross(along, fingers), along, fingers)` 的右手系后五种兵器都握对。 · **Weapons held wrong**: a left-handed basis made a garbage rotation; a right-handed one fixed all of them.
- **骨骼空间差了一个转身**：求骨骼世界变换时把人物外层的朝向节点也乘了进去。改成沿 `parent` 只走到模型自己的根节点。 · **Bone space off by the holder's turn**: world transforms now stop at the model's own root.
- **弓手一家独大**：箭伤降低、只有 80 以上的箭才打出硬直、后退走得慢；电脑对弓手会之字形走位、满弓时闪步冲刺，盾牌在箭放出后多举 0.5 秒。弓手的总胜率降到 57%。 · **The Archer dominated**: lighter arrows, stagger only from heavy ones, slower backing off, and foes that zigzag and shield after a loose; now 57% overall.
- **羽林卫太强、陷阵营太弱**：盾牌挡偏了漏两成半伤害且更耗体力；双手兵器蓄满的重劈弹不开；陷阵营打盾更伤体力，生命和刀伤重调。 · **Yulin too strong, Vanguard too weak**: a shield on the wrong line lets damage through; full heavy two-handed cuts cannot be deflected.
- **主角转身比电脑快一倍**：主角和电脑原来的转身速度不同。每个人都有自己的转身速度（默认 10，玩家 14）。 · **The hero turned twice as fast**: each fighter now has a turn rate.
- **终局打不赢**：加了独战两人的加成、终局对手七成生命、弓手放箭节奏（同伴贴身时放慢），两人用一个令牌轮流压上。 · **The last fight unwinnable**: the lone bonus, foes at 70% health, a slower archer when an ally is close, and a token so they take turns.
- **毒雾里一直中毒**：每团毒雾对每个人只毒一次。 · **Poisoned for ever inside the mist**: each cloud poisons each fighter once.
- **触屏玩不了弓手、也停不下来**：「出手」只在松手时发一下轻击，拉不了弓；在按钮上划的刀路又被轮流刀路盖掉；没有换刀和暂停按钮；键盘的技能栏压在血条上。现在按住不动就是蓄力或拉弓，划过就按划的方向出刀，弓手多一个「换刀」，左上角有「暂停」，触屏时键盘技能栏让位，技能冷却画在技能按钮上。 · **Touch could not use the bow or pause**: a held press now draws or winds up, a swipe sets the line, the Archer has a knife button, there is a pause button, and the key row gives way to the buttons.
- **按住拉弓却拉不开**：在受击或收招的那一刻按下的左键会被吞掉，一直按着也不会开始拉弓。现在只要按着、人一空下来就开始拉。 · **A held draw that never started**: a press made while staggered or recovering was lost; the draw now starts as soon as the archer is free.
- **切到后台再回来已经输了**：对决中页面被隐藏时自动暂停，按住的键全部松开（引擎的声音本来就会在后台暂停）。 · **Back from another tab to a lost fight**: hiding the page now pauses the fight and lets go of held keys.
- **刀光像一整张白纸**：拖尾从刀柄铺到刀尖、按叠加混合全亮，技能放多久就铺多久，挥一刀就留下一大片白色平面。现在只拖刀身外侧四成、只在刀尖移动够快时才铺，内缘透明、外缘半亮，按时间在五分之一秒里褪掉。 · **Trails like sheets of paper**: the ribbon ran hilt to tip at full additive brightness for the whole of a skill; it now covers the outer two-fifths of the blade, only while the point moves fast, and fades in a fifth of a second.
- **旧版中低画质建筑贴图拉花 · Texture seams**　早期压缩合并了贴图接缝。现有场景生成器分档建模，各档独立分配纹理坐标。 · The earlier compression merged texture seams. The scenery generator now creates geometry and UVs separately for each tier.
- **对决截图基线不稳**：骑马的银翎卫跑得快，截图早一两帧晚一两帧画面就差 3%，超过 2% 的门槛。页面加了 `holdAt(秒)`，验收时把战斗停在第 2.5 秒再截。 · **An unsteady fight baseline**: the galloping rider moved enough in a tick or two to differ by 3%; the page now offers `holdAt(seconds)` and the walk stands the fight still at 2.5 s before the capture.
- **毒瘴从来没掉过血**：中毒每一帧扣的血不到 1 点，四舍五入成 0。现在零头攒够一点才扣，测试里核对毒瘴掉的总血。 · **Poison never hurt**: each tick's share rounded to nothing; the fractions are now carried until they make a whole point.
- **有的天赋和机制不是原作的**：第一版的大部分天赋、跳起一瞬无敌、金疮药都不是原作里的。现在技能、天赋、战技一律按公告和物品面板，查不到的不收；回血道具换成原作有的绷带。 · **Talents and rules not from the original**: most of the first version's talents, the untouchable jump and the wound dressing were not the original's; skills, talents and arts now follow the notes and item cards, what cannot be found is left out, and the mending item is the original's bandage.
- **骑兵太强**：第一版骑马的银翎卫总胜率 86%：马挡一半伤害、轻击打不晃、马上横扫又宽又疼，步兵还一路冲刺追马把体力耗光。马的生命降到 420，马上出手和冲锋的伤害下调；步兵不再追马，站定等马过来、预判马速出手、看准冲锋侧闪；弓手被贴身时会侧跳躲横扫。总胜率降到 57%。 · **Cavalry too strong**: at first the mounted Silver Plume won 86%; the horse's health and the saddle blows came down, fighters on foot stopped chasing the horse and learned to stand, time their blow to its speed and sidestep a charge; now 57%.
- **粒子是方块**：给粒子发射器传了画在小画布上的圆点和花瓣贴图（ENGINE-NOTES 2）。 · **Square particles**: given round dot and petal sprites.
- **盾背面看不见**：车削出来的盾背绕序反了，背面被剔除。 · **The back of the shield invisible**: the lathe winding was reversed.

## 未完成 · Unfinished

- 当前为单机对决。攻城、联机、捏脸、装备掉落和建造尚未实现。 · This single-player demo has no sieges, online play, character editor, loot or construction.
- 独立幻想演出是原动作的全身显示基底，并非实录兵器动作；骑乘变体由授权幻想源和有动作的座姿源离线组合，而非 31 段单独录制的骑马素材。原动作约束与减少动效路径保留。 · Licensed fantasy performances are the full-body display base; seated compositions combine authored sources rather than claim 31 separate rider recordings. They retain the original attachment constraints.
- 脚下贴地、受击方向的布娃娃式倒地。 · Planted feet and directional falls.

## 目录结构 · Layout

| 路径 · Path | 用途 · What it is for |
|---|---|
| `index.html`、`style.css` | 画布容器、import map 和启动回退文本 · canvas containers, import map and bootstrap fallback |
| `src/career.mjs` | 战功、称号、续关和补给选择 · merit, titles, checkpoints and supplies |
| `src/main.mjs` | 入口：渲染、场景、人物、征途、对决循环、镜头、存档、地址参数 · the entry |
| `src/sim/fight.mjs` | 对决规则：刀路、格挡、弹刀、踢、跳、体力、伤害公式、技能、战技与怒气、天赋、箭、毒、骑马、胜负 · the fight rules |
| `src/sim/regiments.mjs` | 五营的兵器、护甲、生命、技能、天赋、战技、伤害公式的常数和每个数的出处 · the five regiments and where their numbers come from |
| `src/sim/brain.mjs` | 电脑对手：读刀、假动作、踢盾、放技能、一打二配合、弓手走位 · computer opponents |
| `src/sim/road.mjs` | 征途：对手顺序、场景、强度、终局、评分 · the road and the marks |
| `src/view/figure.mjs`、`src/view/rig.mjs`、`src/view/motion.mjs` | 人物：动作播放与混合、反向动力学、姿态表、技能动作、弓、骑乘坐姿 · characters in motion, and in the saddle |
| `src/view/horse.mjs` | 战马：步态、起伏、人立、倒地、马鞍位置 · the horse: gaits, rearing, falling, the saddle |
| `src/view/weapons.mjs` | 按尺寸建模的兵器 · the weapons |
| `src/view/stage.mjs` | 八处场景的天空、光、雾、材质、物件布置与调色 · eight settings |
| `src/view/effects.mjs` | 刀光、火花、血雾、箭、剑气、蛛网、天气 · effects and weather |
| `src/view/camera.mjs` | 越肩镜头、锁定、震动、避开柱子 · the camera |
| `src/input.mjs`、`src/hud.mjs`、`src/screens.mjs` | 键鼠（沙盒战争 PC 键位）、手柄、触屏；罗盘、名牌、物品栏、技能栏、按键提示；各个页面 · input, the HUD, the pages |
| `src/audio.mjs`、`src/i18n.mjs`、`src/saves.mjs` | 合成声音、中英文字、存档（设置与每营最好评等，读不出或写不进时卷首会说明） · sound, words and the save |
| `assets/` | 人物、物件、动作、天空、材质（来源见 [docs/ASSETS.md](docs/ASSETS.md)） · models, motion, skies, materials |
| `docs/DESIGN.md` | 设计：数值出处、五营、伤害公式、技能、战技、天赋、手感、征途、场景 · the design, and where every number comes from |
| [docs/COURT.md](docs/COURT.md) | 五营演武、三秒回看、破关补给与验证 · custom training, replay, supplies and checks |
| `docs/ASSETS.md` | 素材来源与许可 · where the assets come from, and their terms |
| `test/` | Node 测试和浏览器验收 · tests and the acceptance walk |
| `tools/trial.mjs` | 电脑对电脑的平衡试验 · the balance trials |
| `tools/formula.mjs` | 伤害公式的推算表和实测 · the damage formula's table, and what happens in play |
| `tools/retarget.mjs` | 动作捕捉重定向（离线） · offline retargeting |
| `tools/assets/` | 角色、战马和场景的本地生成器，天空与材质的转换脚本 · local model generators and texture tools |
| `tools/look.html`、`tools/duel.html`、`tools/horse.html` | 看人物动作、定格对决姿态、看战马步态和任一模型的开发页 · development viewers |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game FiveRegiments
```

- 白鹭 7.7.0 提交 [`8bf75d8048779bd53515ecd39a01f39942d65e81`](https://github.com/cnedwin/Egret_rebuild/commit/8bf75d8048779bd53515ecd39a01f39942d65e81)，见 [vendor/SOURCE.md](vendor/SOURCE.md)。 · Egret 7.7.0 commit `8bf75d80`.
- 生成命令（在引擎仓库里）· Made with, in the engine repository:

```sh
node tools/vendor-game.mjs ../PortedGamesEgret/FiveRegiments @egret/engine @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/kit @egret/engine/web/kit @egret/engine/audio @egret/engine/web/audio @egret/engine/input/gamepad @egret/engine/play @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/bitmapfont @egret/engine/paragraph @egret/engine/web/paragraph @egret/engine/ui/view @egret/engine/display
```

- 游戏代码直接用到的入口：`@egret/engine/world3d`、`@egret/engine/webgpu/world3d`（`tools/look.mjs` 用 `@egret/engine/webgl2/world3d`）、`@egret/engine/kit`、`@egret/engine/web/kit`、`@egret/engine/web/audio`、`@egret/engine/input/gamepad`。 · Entries the game imports itself are listed above.

- **浏览器发布构建 · Browser release bundle**：试玩页面使用已生成的静态 ESM 入口，无需玩家安装 Node.js 或 npm。开发维护者在 `FiveRegiments/` 中执行 `npm ci`、`npm run bundle`（esbuild 锁定为 0.28.2）；已有对应工具时也可以指定环境变量 `ESBUILD` 为其绝对 JS 模块路径，再执行 `node tools/bundle.mjs`。更新 `src/` 或官方 `vendor/` 后应重新生成构建。运行 `node --test test/bundle.test.mjs` 可校验源文件、独立资源 worker、官方导入映射与生成物的 SHA，不需要安装 esbuild。 / The published game loads its generated static ESM entry directly in the browser; players do not need Node.js or npm. Maintainers run `npm ci` and `npm run bundle` in this directory (esbuild 0.28.2). With that tool already available, its absolute JS module path can be supplied in `ESBUILD` before running `node tools/bundle.mjs`. Rebuild after source or official vendor changes. The bundle consistency test verifies source, separate asset worker, official import map and generated artifact hashes without installing esbuild.
