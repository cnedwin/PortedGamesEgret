// A shop on the shopping street: clothes, presents, supplies or hairstyles.
import { THEME, SERIF } from '../engine/ui.mjs';
import { NAVY, IVORY, GOLD, glint } from '../art/campus-ui.mjs';
import { catalogue, mount, plate, ribbon, pageArrow } from '../art/shop-catalogue.mjs';
import { drawItemIcon } from '../art/icons.mjs';
import { drawGarmentIcon } from '../art/garments.mjs';
import { drawMannequin } from '../art/figure.mjs';
import { CLOTHES, GIFTS, SUPPLIES, HAIRSTYLES, SHOPS, SLOTS, STYLES } from '../data/items.mjs';
import * as sim from '../sim.mjs';
import { shopLayout, portraitBook, portraitSwatch, portraitDetail } from './portrait-shop.mjs';

const PER_PAGE = 6;
const CATEGORIES = { gifts: ['禮物', 'Gifts'], supplies: ['日用品', 'Supplies'], hair: SLOTS.hair };

/** Open a shop by id (see SHOPS). Resolves when the player leaves. */
export function openShop(game, shopId) {
  const { ui, L } = game,
    s = game.state,
    shop = SHOPS[shopId];
  const table = { clothes: CLOTHES, gifts: GIFTS, supplies: SUPPLIES, hair: HAIRSTYLES }[shop.kind];
  return new Promise(resolve => {
    const view = { page: 0, selected: shop.stock[0] };
    // The binder leaves the street and tea counter in view on the right.
    const panel = ui.panel({ x: 16, y: 38, w: 911, h: 644, res: 1.2, layout: shopLayout, modal: true, title: L(shop.name) });
    const pages = Math.ceil(shop.stock.length / PER_PAGE);
    game.hideHud();
    const close = () => {
      panel.close();
      game.showHud();
      resolve();
    };
    panel.dismiss = close;

    function drawIcon(p, id, x, y, size) {
      const g = p.g;
      if (shop.kind === 'clothes') {
        g.save();
        g.translate(x, y);
        drawGarmentIcon(g, id, size, null, drawMannequin);
        g.restore();
      } else if (shop.kind === 'hair') {
        p.image(game.face('hero', 'smile', { hair: { ...s.hero.hair, bangs: id } }), x, y, size, size, { r: size / 2 });
      } else drawItemIcon(g, table[id].icon, x, y, size);
    }

    function caption(id) {
      if (shop.kind === 'clothes') return table[id].only === 'f'
        ? L(['女裝 · 送給學姊後，\n就能在她的衣櫥換上。', 'For the seniors: buy it as a present and it joins her wardrobe.'])
        : L(['買好就能在宿舍的衣櫥換上。', 'Try it on in your dormitory wardrobe after purchase.']);
      if (shop.kind === 'gifts') return L([
        '每位學姊喜歡的禮物都不同，\n留心她不經意說過的話。',
        'A present for a senior. Tastes differ; listen for hints in what each of them says.',
      ]);
      if (shop.kind === 'supplies') return L(['在手機的背包裡使用。', 'Use it from the bag in your phone.']);
      return L(['換個髮型吧。\n在宿舍的衣櫥隨時都能換髮色。', 'A new hairstyle. Hair colour can be changed any time in the dormitory wardrobe.']);
    }

    function paintStock(p, book) {
      const first = view.page * PER_PAGE;
      const items = shop.stock.slice(first, first + PER_PAGE);
      items.forEach((id, i) => {
        const y = 99 + Math.floor(i / 3) * 209;
        const rowSize = Math.min(3, items.length - Math.floor(i / 3) * 3);
        const cx = 282 + (i % 3 - (rowSize - 1) / 2) * 163;
        const picked = id === view.selected, def = table[id], qty = s.bag[id] || 0;
        const owned = sim.owns(s, shop.kind, id);
        const price = owned ? L(['已擁有', 'Owned']) : '¥ ' + def.price;
        const name = L(def.name);
        const colour = owned ? THEME.mint : s.money < def.price ? '#676376' : picked ? THEME.rose : '#384766';
        let bounds;
        if (book) {
          bounds = portraitSwatch(p, book, {
            i, rowSize, name, price, colour, picked, qty, icon: (x, y, size) => drawIcon(p, id, x, y, size),
          });
        } else {
          const size = Math.min(20, 20 * 150 / p.measure(name, 20, 500));
          mount(p.g, cx, y + 65, picked);
          drawIcon(p, id, cx - 58, y + 7, 116);
          p.text(name, cx, y + 130, {
            size: Math.floor(size), align: 'center', color: picked ? THEME.rose : NAVY,
          });
          ribbon(p.g, cx, y + 175, colour);
          p.text(price, cx, y + 161, { size: 17, color: IVORY, align: 'center' });
          if (qty) p.chip('×' + qty, cx + 29, y + 6, { color: THEME.violet, size: 14, h: 24 });
          bounds = [cx - 79, y, 158, 196];
        }
        p.hit(...bounds, () => {
          view.selected = id;
          panel.paint(paint);
        }, { label: [name, price, qty ? '×' + qty : ''].filter(Boolean).join(' · '), selected: picked });
      });

      const centre = book?.centre ?? 282, pagerY = book?.pagerY ?? 554;
      if (pages > 1) {
        for (const dir of [-1, 1]) {
          const x = centre + dir * (book ? book.w * .265 : 142);
          pageArrow(p.g, x, pagerY, dir);
          const bounds = book ? [x - 50, pagerY - 25, 100, 50] : [x - 61, 514, 122, 82];
          p.hit(...bounds, () => {
            view.page = (view.page + dir + pages) % pages;
            // Keep the buy target visible, even on a partially filled last page.
            view.selected = shop.stock[view.page * PER_PAGE];
            panel.paint(paint);
          }, { label: dir < 0 ? L(['上一頁', 'Previous page']) : L(['下一頁', 'Next page']) });
        }
      }
      p.text((view.page + 1) + '  /  ' + pages, centre, pagerY - (book ? 14 : 17), {
        size: 21, family: SERIF, align: 'center', color: THEME.gold,
      });
    }

    function facingPage(p, { id, heading, name, bonus, style }) {
      glint(p.g, 593, 59, 7);
      p.text(heading, 614, 43, { size: 21, family: SERIF, color: GOLD });
      plate(p.g, 721, 205);
      drawIcon(p, id, 632, 116, 178);
      const size = Math.floor(Math.min(28, 28 * 288 / p.measure(name, 28, 600, SERIF)));
      p.text(name, 721, 322, { size, family: SERIF, color: IVORY, align: 'center', weight: 600 });
      const center = { maxW: 282, align: 'center', color: GOLD };
      let notesY = 385;
      if (shop.kind === 'clothes') {
        p.text(bonus, 721, 365, { ...center, size: 20 });
        const used = p.text(style, 721, 397, { ...center, size: 17, lineH: 20, color: '#ffd4c7' });
        notesY = 405 + used;
      } else if (shop.kind === 'supplies') {
        p.text(bonus, 721, 375, { ...center, size: 20, lineH: 25 });
        notesY = 423;
      }
      p.text(caption(id), 721, notesY, { ...center, size: 18, lineH: 22, color: IVORY });
      return [585, 506, 272, 82];
    }

    function paintDetail(p, book) {
      const id = view.selected, def = table[id];
      const owned = sim.owns(s, shop.kind, id), poor = s.money < def.price;
      const name = L(def.name), clothes = shop.kind === 'clothes';
      const detail = {
        id, name, heading: clothes ? L(SLOTS[def.slot]) : L(CATEGORIES[shop.kind]),
        bonus: clothes ? L(['魅力', 'Charm']) + ' +' + def.charm : shop.kind === 'supplies' ? L(def.desc) : '',
        style: clothes ? Object.entries(def.styles)
          .map(([tag, points]) => L(STYLES[tag]) + ' +' + points).join(book ? '   ' : '    ') : '',
      };
      const bounds = book ? portraitDetail(p, book, {
        ...detail, caption: caption(id), icon: (x, y, size) => drawIcon(p, id, x, y, size),
      }) : facingPage(p, detail);
      p.button(...bounds, owned ? L(['已擁有', 'Owned']) : L(['購買', 'Buy']) + '  ¥ ' + def.price,
        () => {
          if (sim.buy(s, shopId, id)) {
            game.audio.play('good');
            game.toast(L(['買下了', 'Bought']) + ' ' + name, 'good');
            game.save();
          }
          panel.paint(paint);
        }, { kind: 'primary', disabled: owned || poor,
          sub: poor && !owned ? L(['錢不夠', 'Not enough money']) : undefined, size: 23 });
    }

    function paint(p) {
      const leave = L(['離開', 'Leave']);
      if (game.stage.layout.portrait) {
        const book = portraitBook(p, shopId, L(shop.name), s.money, leave, close);
        paintStock(p, book);
        paintDetail(p, book);
        return;
      }
      catalogue(p.g, shopId);
      p.text(L(shop.name), 122, 34, { family: SERIF, size: 31, weight: 600, color: NAVY });
      p.text('¥', 425, 47, { size: 17, weight: 700, align: 'center', color: IVORY });
      p.text(String(s.money), 452, 44, { size: 21, color: NAVY });
      p.text(leave, 810, 39, { size: 18, color: IVORY, align: 'center' });
      p.hit(769, 10, 101, 86, close, { label: leave });
      paintStock(p);
      paintDetail(p);
    }
    panel.paint(paint);
  });
}
