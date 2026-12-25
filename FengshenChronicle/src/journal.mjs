// The journal and the seal album share one paused scene. A new order only
// takes effect on explicit acceptance, never while leafing through a map.
import { t } from './locale.mjs';

const byId = id => document.getElementById(id);
const node = (tag, content, className) => {
  const item = document.createElement(tag);
  if (content) item.textContent = t(content);
  if (className) item.className = className;
  return item;
};
function button(text, action, selected) {
  const item = node('button', text);
  item.type = 'button';
  item.addEventListener('click', action);
  if (selected !== undefined) item.setAttribute('aria-pressed', String(selected));
  return item;
}

export function createJournal({ renderStories, read, choose, follow }) {
  const stories = byId('journal-entries'), orders = byId('oath-book');
  const storyTab = byId('story-tab'), orderTab = byId('oath-tab');
  let book, mapId;

  function pages(focusMap = false) {
    const maps = new Map(book.rows.map(row => [row.mapId, row.mapName]));
    const mapTabs = node('div', '', 'order-maps');
    for (const [id, name] of maps) {
      const tab = button(name, () => { mapId = id; pages(true); }, id === mapId);
      tab.dataset.map = id;
      mapTabs.append(tab);
    }
    const cards = node('div', '', 'order-cards');
    const rows = book.rows.filter(row => row.mapId === mapId);
    const first = rows[0];
    const instruction = first.lockReason || '每战领一令。首领初次出招或受击时开始，归营再战可晋印。';
    const intro = node('div', '', 'order-line');
    intro.append(node('p', instruction), node('span', '金印 ' + book.mastered + ' / ' + book.total));
    for (const row of rows) {
      const card = node('article', '', 'order-card');
      card.dataset.rank = row.rank;
      card.classList.toggle('current', row.selected);
      const header = node('div', '', 'order-line');
      header.append(node('h3', row.name), node('span', row.rank + ' · ' + row.seal));
      card.append(header, node('p', row.goal), node('p', row.hint, 'tactics'));
      if (row.wins) {
        const detail = node('details');
        detail.append(node('summary', '印记 ' + row.verses.length + '/3　最快 ' + row.bestTime.toFixed(2) + ' 秒'));
        for (const verse of row.verses) detail.append(node('p', verse));
        card.append(detail);
      }
      const actions = node('div', '', 'order-actions');
      const take = button(row.selected ? '追踪此令' : !row.unlocked ? '待解锁' : '领令追踪',
        () => row.selected ? follow() : choose(row.id));
      take.id = 'order-' + row.id;
      take.disabled = !row.selectable && !row.selected;
      take.className = 'primary';
      take.setAttribute('aria-label', t(row.name) + ' · ' + take.textContent);
      actions.append(take);
      if (row.selected && row.selectable) actions.append(button('撤令', () => choose(null)));
      card.append(actions);
      cards.append(card);
    }
    orders.replaceChildren(mapTabs, intro, cards,
      node('p', '铜、银、金三重印，每胜一次，读一段军中旧事。失手仍可照常通关。', 'order-note'));
    if (focusMap) mapTabs.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    orders.scrollTop = 0;
  }
  function setPage(order) {
    orderTab.setAttribute('aria-pressed', String(order));
    storyTab.setAttribute('aria-pressed', String(!order));
    orders.hidden = !order;
    stories.hidden = order;
    if (order) pages();
    else {
      renderStories();
      const tracked = stories.querySelector('button:disabled')?.parentElement;
      if (tracked) stories.prepend(tracked);
      stories.scrollTop = 0;
    }
  }
  storyTab.addEventListener('click', () => setPage(false));
  orderTab.addEventListener('click', () => setPage(true));
  return {open(active) {
    book = read();
    mapId = book.rows.find(row => row.selected)?.mapId ?? book.rows[0].mapId;
    orderTab.textContent = t('演武令　') + book.earned + '/' + book.total;
    setPage(active);
  }};
}
