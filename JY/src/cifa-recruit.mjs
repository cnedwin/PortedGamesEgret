import { hostInteger, parseCifaScript, runCifaScript } from './cifa-trainer.mjs';

const operations = new Map([
  ['talk', [4, 'talk']],
  ['modifyevent', [13, 'modifyEvent']],
  ['askjoin', [0, 'askJoin']],
  ['checkrolemorality', [3, 'checkRoleMorality']],
  ['teamisfull', [0, 'teamIsFull']],
  ['exit', [0]],
  ['darkscene', [0, 'darkScene']],
  ['lightscene', [0, 'lightScene']],
  ['join', [1, 'join']],
]);
const arities = new Map(Array.from(operations, ([name, [arity]]) => [name, arity]));

/** Parse the original Duan Yu recruitment events 476 and 477. */
export function parseRecruitScript(source) {
  return parseCifaScript(source, arities);
}

// Observe completed script calls only. The event remains responsible for
// dialogue, rewards, and saving. A polite excuse need not explain the gate.
export function invitationNotes() {
  let invited = false;
  let pending;
  return {
    answer(value) {
      invited = Boolean(value);
      pending = undefined;
      return value;
    },
    gate(kind, value) {
      if (invited && (kind === 'full' ? value : !value)) pending = kind;
      return value;
    },
    dialogue(text) {
      if (!pending) return;
      const explained = pending === 'full'
        ? /(?:隊|队|陣容|阵容|位置|名額|名额).{0,8}(?:滿|满|足|夠|够)|人手.{0,5}(?:足|夠|够)|騰出|腾出|沒有空位|没有空位|party.{0,6}full|no room/i
        : /戾氣|戾气|善事|善行|惡行|恶行|正直|道德|風評|风评|品行|作為|作为|邪道|魔道|正道|品德|為人|为人|行徑|行径|為惡|为恶|morality|reputation|good deeds/i;
      if (explained.test(text)) pending = undefined;
    },
    joined() { invited = false; pending = undefined; },
    key() { return pending && 'join.' + pending; },
  };
}

export async function runRecruitScript(program, host) {
  const notes = invitationNotes();
  await runCifaScript(program, async (name, values) => {
    const method = operations.get(name)?.[1];
    if (!method) throw new Error(`Unsupported recruitment host call: ${name}`);
    if (name === 'talk') {
      const [text, ...args] = values;
      if (typeof text !== 'string') throw new TypeError('Recruitment dialogue must be a string');
      notes.dialogue(text);
      return host.talk(text, ...args.map(hostInteger));
    }
    const result = await host[method](...values.map(hostInteger));
    if (name === 'askjoin') notes.answer(result);
    if (name === 'teamisfull') notes.gate('full', result);
    if (name === 'checkrolemorality') notes.gate('stance', result);
    if (name === 'join') notes.joined();
    return result;
  });
  return notes.key();
}
