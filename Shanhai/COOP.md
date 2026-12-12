# 山海·夺天 · 组队规则演示 / Co-op rules

这是供白鹭游戏服务 EGS 接入的离线规则示例。当前网页仍是单人游戏。独立运行 `PARTY_REPORT=1 node --test test/party*.test.mjs` 可复核以下数据，无需登录或连网。

This offline EGS example runs independently of the single-player web game. The command above reproduces the measurements without accounts or networking.

## 人数与难度 / Party size and difficulty

创建房间时按唯一账号固定 1–4 席，断线和重新接入都不重算难度。每增加一席，按原始生命值分别增加 40%、58%、70%，新出现的援兵同样适用。只缩短最后一段攻击后的休整，保留全部预警、伤害和阶段阈值。单人直接执行原游戏逻辑。

Lock one to four distinct accounts at creation. Extra seats raise base HP, including reinforcements. Only the recovery after the last impact shortens. Damage, telegraphs and phase thresholds stay unchanged. A reconnect never rescales an encounter. Solo uses the original simulation.

| 人数 / Seats | 普通 / Mob | 守卫 / Guard | 首领 / Boss | 休整 / Rest | 夔 / Kui HP · 秒 / s · 次 / casts | 烛阴 / Zhuyin HP · 秒 / s · 次 / casts |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 100% | 100% | 100% | 100% | 3050 · 27.07 · 13 | 6700 · 47.82 · 16 |
| 2 | 140% | 158% | 170% | 96% | 5185 · 44.85 · 21 | 11390 · 83.45 · 27 |
| 3 | 180% | 216% | 240% | 92% | 7320 · 64.48 · 31 | 16080 · 117.52 · 37 |
| 4 | 220% | 274% | 310% | 88% | 9455 · 80.05 · 39 | 20770 · 150.50 · 48 |

对照实验固定种子 722、一名 60 级镇岳神将、单守卫路线与三重祭坛。每次只有一个自动角色输出，用来测压力上限。八场均零阵亡。四人若能同时保持同等输出，人均承担的首领血量为单人的 77.5%。实际队伍的时长、职业差异和容错仍需联机实测。

The control uses seed 722, one level 60 Stone Marshal, one guardian and depth III. Only one bot attacks at every size to stress the encounter. All eight runs finished without a death. At four equal damage dealers the theoretical HP share is 77.5% of solo. Live timings and class balance remain unmeasured.

## 个人奖励 / Personal loot

- 首领和守卫分别记账。有效输出、治疗、抵挡、目标、救援或反击均计入，至少两次且间隔半秒以上，最后一次距击杀不超过 15 秒。挂机过久重新累计。击杀时锁定资格，短暂断线可保留，最后一击无特权。
- 每人使用账号与房间种子独立抽取，复用章节宝箱的装备保底、折金、掉落和进度。合格者各获完整一份。普通击杀和秘藏向最近 15 秒活跃者发放，满架沿用主线折金规则。
- 击杀和开箱分别入账，重试只确认同一份收据。账本键由对局、章节、宝箱与账号组成。换主须恢复整个私有快照。观众只见公开进度。

Two effective actions at least half a second apart qualify a contributor per boss. Damage, healing, blocking, objectives, rescues and counters count equally. Fifteen seconds without activity resets credit. Eligibility locks at defeat, including a short disconnect. Each participant gets a full personal chest roll with normal guarantees and overflow conversion. Regular kills and caches use recent activity. Delivery retries acknowledge the same receipt keyed by match, chapter, chest and account. Restore the entire private snapshot on handover. Spectators see public progress only.

## 服务端入口 / Host entry

```js
import {partyRules} from './src/party-session.mjs';
const config={matchId:'demo-722',chapter:1,members:[{id:'rain'},{id:'sun'}]};
const ctx={seed:722,seq:'1',config};
const first=partyRules.step(null,{seat:'system',type:'init'},ctx);
const next=partyRules.step(first.state,{
  seat:'system',type:'tick',payload:{intent:{attack:true},effects:[]}
},{...ctx,seq:'2'});
const privateView=partyRules.view(next.state,'p2');
```

宿主提供唯一对局、账号档案、随机种子、递增序号与已验证席位。系统每 1/60 秒发送一次 `tick`。示例以首席驱动真实章节，首席离线时暂停。其他席位由可信战斗服务提供有效事件 `{seat,source,kind,amount}`，仅参与结算。系统用 `presence` 更新 `{seat,online}`。玩家只能用 `claim` 确认本席收据，例如 `{source:'kuiChest'}`。只提交 `members` 中的个人档案，严禁把对局内部的 `world.profile` 叠加入账。

The host provides the match ID, trusted profiles, seed, ordered sequence and authenticated seats. System ticks run at 60 Hz. Seat one drives the actual chapter and disconnecting it pauses this example. Other seats submit no direct stats. A trusted combat service supplies validated effects for settlement only. System presence changes connectivity. A player may acknowledge only their own receipt. Commit member profiles once and exclude the internal world profile.

还需实现 EGS 玩法注册、各席同步移动和命中裁决、版本检查、房间快照与账号奖励的原子持久化。示例不会连接外部网络或写入浏览器旧档。

EGS game registration, synchronized movement, multi-actor hit resolution, version checks and atomic durable commits of room and account state remain integration work. This example never connects to a server or writes browser saves.
