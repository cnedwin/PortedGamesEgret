// A neighbour remembers decisions, not translated prose, elapsed time or a mutable plot index.
// The letter album owns every keepsake. Displaying one in town only refers to its tile.
import { letters } from './governance.mjs';
import { NEIGHBOR_WORDS } from './i18n.mjs';
import { PLOTS_PER_DISTRICT, seasonOf, wardIsOpen } from './world.mjs';

const preferences = [['paddy'], ['forest'], ['market'], ['school', 'house']];
const decision = (n) => n === 0 || n === 1;
const validId = (id) => Number.isInteger(id) && id >= 0 && id < preferences.length;
const blank = () => ({
  meet: null, invitation: null, first: null, season: null, event: null, tile: null, replacing: false, chat: 0
});

function site(state, id) {
  for (const kind of preferences[id]) {
    const forest = kind === 'forest';
    const list = forest ? state.nodes : state.plots;
    let best;
    list.forEach((building, key) => {
      if (building.kind !== kind || !(building.level > 0)) return;
      if (forest ? !building.found : !wardIsOpen(state, Math.floor(key / PLOTS_PER_DISTRICT))) return;
      if (!best || best.level < building.level) {
        best = { type: forest ? 'node' : 'plot', key, kind, level: building.level };
      }
    });
    if (best) return best;
  }
  return { type: 'yamen', key: 0, kind: 'yamen', level: state.rank + 1 };
}

function firstGift(letter) {
  const openings = letter.album.filter((item) => item.chapter === 1);
  // Tiles 2–3 follow the first ruling, 4–5 the second. A replay can revisit either one.
  const route = Math.floor((letter.choices[0].tile % 6) / 2) - 1;
  return openings.find((item) => item.choice === route) ?? openings.at(-1);
}

function closingGift(letter) {
  return letter.phase === 'done' ? letter.choices[letter.choice] : letter.album.filter((item) => item.chapter === 2).at(-1);
}

// Preserve the longest valid prefix when a single optional record is missing or damaged.
function history(state, letter) {
  const h = blank();
  const saved = Array.isArray(state.neighbors) && state.neighbors[letter.id];
  if (!decision(saved?.meet)) return h;
  h.meet = saved.meet;
  if (!decision(saved.invitation) || !letter.album.some((g) => g.chapter === 1 && g.tile === saved.first)) return h;
  h.first = saved.first;
  h.invitation = saved.invitation;
  if (!Number.isInteger(saved.season) || saved.season < 0 || saved.season > 3) return h;
  h.season = saved.season;
  if (!decision(saved.event)) return h;
  h.event = saved.event;
  if (!closingGift(letter) || !letter.album.some((g) => g.tile === saved.tile)) return h;
  h.tile = saved.tile;
  h.replacing = saved.replacing === true;
  if (Number.isSafeInteger(saved.chat) && saved.chat > 0) h.chat = saved.chat;
  return h;
}

function progress(h, first, last) {
  if (h.meet === null) return ['meet', 0];
  if (!first) return ['letter', 1];
  if (h.invitation === null) return ['invite', 2];
  if (h.season === null) return ['visit', 2];
  if (h.event === null) return ['season', 3];
  if (!last) return ['letter', 4];
  return [h.tile === null || h.replacing ? 'place' : 'close', 5];
}

function view(state, letter, lang) {
  const { id, name, job } = letter;
  const words = NEIGHBOR_WORDS[lang], story = words.stories[id];
  const h = history(state, letter), first = firstGift(letter), last = closingGift(letter);
  const [phase, bond] = progress(h, first, last);
  const spot = site(state, id);
  const [building, small, larger, largest] = words.places[spot.kind];
  const growth = spot.level >= 5 ? largest : spot.level >= 2 ? larger : small;
  const ward = spot.type === 'plot' && words.ward(Math.floor(spot.key / PLOTS_PER_DISTRICT) + 1);
  const place = [ward, building, words.level(spot.level)].filter(Boolean).join(' · ');
  const gifts = letter.album.map(({ tile, gift }) => ({ tile, gift }));
  const token = gifts.find((g) => g.tile === h.tile) ?? null;
  const season = h.season ?? seasonOf(state);
  const seasonName = words.seasons[season];
  const join = (...lines) => lines.filter(Boolean).join(lang === 'en' ? ' ' : '');
  const recall = (tile) => story.recollections[tile % 6];
  const greeting = h.meet !== null && story.meet[1 + h.meet][1];
  const plan = h.invitation !== null && story.invite[1 + h.invitation];
  const event = h.event !== null && story.event[1 + h.event][1];
  const notes = [
    greeting,
    first && recall(h.first ?? first.tile),
    h.season !== null && plan[2],
    event && story.days[season] + ' · ' + event,
    last && recall(last.tile)
  ].filter(Boolean);
  const labels = (conversation) => conversation.slice(1).map(([label]) => label);
  let body, choices;
  switch (phase) {
    case 'meet':
      body = story.meet[0];
      choices = labels(story.meet);
      break;
    case 'letter':
      body = join(event || greeting, letter.phase === 'ready' ? words.reply : words.letter(letter.title));
      choices = [];
      break;
    case 'invite':
      body = join(recall(first.tile), story.invite[0]);
      choices = labels(story.invite);
      break;
    case 'visit':
      body = plan[1];
      choices = [words.attend];
      break;
    case 'season':
      body = join(plan[2], story.event[0]);
      choices = labels(story.event);
      break;
    case 'place':
      body = join(recall(last.tile), words.leave);
      choices = gifts.map(({ gift }) => gift);
      break;
    case 'close': {
      const talks = [words.kept(token.gift), plan[2], event, greeting, growth,
        ...gifts.filter((g) => g.tile !== h.tile).map((g) => recall(g.tile))];
      body = h.chat ? talks[h.chat % talks.length] : join(words.kept(token.gift), recall(h.tile));
      choices = [...words.chat];
      break;
    }
  }
  return {
    id, name, job, phase, bond, bondName: words.bonds[bond],
    title: phase === 'season' ? story.days[season] : words.headings[phase],
    body, choices, spot, place, growth, token, gifts, notes, season, seasonName
  };
}

/** Four detached cards. Reading an old save does not create any new fields. */
export function neighbors(state, language = 'zh') {
  const lang = language === 'en' ? 'en' : 'zh';
  return letters(state, lang).map((letter) => view(state, letter, lang));
}

/** Select one visible action. A letter can only be fulfilled through the original county rules. */
export function visitNeighbor(state, id, index = 0) {
  if (!state || !validId(id) || !Number.isInteger(index) || index < 0) return { why: 'none' };
  const mail = letters(state), letter = mail[id], h = history(state, letter);
  const card = view(state, letter, 'zh');
  if (card.phase === 'letter') return { why: 'letter' };
  if (index >= card.choices.length) return { why: 'none' };
  switch (card.phase) {
    case 'meet': h.meet = index; break;
    case 'invite':
      h.invitation = index;
      h.first = firstGift(letter).tile;
      break;
    case 'visit': h.season = seasonOf(state); break;
    case 'season': h.event = index; break;
    case 'place':
      h.tile = card.gifts[index].tile;
      h.replacing = false;
      h.chat = 0;
      break;
    case 'close':
      if (index === 1) h.replacing = true;
      else h.chat = (h.chat + 1) % (4 + card.gifts.length);
      break;
  }
  if (!Array.isArray(state.neighbors) || state.neighbors.length !== mail.length) {
    state.neighbors = mail.map((item) => history(state, item));
  }
  state.neighbors[id] = h;
  return {};
}

/** Call after promotion has carried the letter albums. The new county supplies its own live meeting places. */
export function carryNeighbors(state, next) {
  if (!next || !Array.isArray(state?.neighbors)) return;
  next.neighbors = letters(next).map((letter) => history(state, letter));
}
