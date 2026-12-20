import { Bitmap, createSharedMaterial2D } from '@egret/engine';
import { createUiScreenStack } from '@egret/engine/ui';
import { alignLabelPixels } from './display-density.mjs';
import { amount, getLanguage, t } from './i18n.mjs';

const SCALE = 0.75;
const PAPER = 0xfcf8ee;
const INK = 0x293b38;
const SOFT = 0x586e65;
const RED = 0x9c493b;
const JADE = 0x345d4d;
const LINE = 0xdbceb5;
// The carved peach insignia is part of the illustration in either language.
const TITLE_SEAL = String.fromCodePoint(0x6843);
const SANS = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const FONTS = {
  serif: ['STKaiti', 'KaiTi', 'Noto Serif SC', 'Songti SC', 'STSong', 'Noto Serif TC', 'SimSun', 'Georgia', 'Noto Serif'],
  sans: ['Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans', 'Roboto', 'Arial']
};
const SAVE_FAILURES = ['corrupt', 'unreadable', 'invalid', 'too-new', 'too-old', 'migration-failed'];
const TITLE_MATERIAL = createSharedMaterial2D({ filter: 'linear', mipmapFilter: 'linear' });

const panel = (name, x, y, w, h, decorate) => ({ type: 'panel', name, x, y, w, h, decorate });
const text = (name, x, y, w, h, words, size, extra) => ({ type: 'text', name, x, y, w, h, text: words, size, color: INK, ...extra });
const button = (name, x, y, w, h, words, action, extra) => ({
  type: 'button', name, x, y, w, h, text: words, action, size: 16, color: PAPER, textColor: INK,
  decorate: plainButton, ...extra
});
const stop = (offset, color, alpha = 1) => ({ offset, color, alpha });

function plainButton(node, { w, h }) {
  node.graphics.clear().lineStyle(SCALE, LINE).beginFill(PAPER).drawRoundRect(0, 0, w, h, 20 * SCALE).endFill();
}

function primaryButton(node, { w, h }) {
  const inset = 4 * SCALE;
  node.graphics.clear()
    .lineStyle(SCALE, 0xffda8c)
    .beginLinearGradientFill(0, 0, 0, h, [stop(0, 0xc74e2e), stop(1, 0x8d281e)])
    .drawRoundRect(0, 0, w, h, 16 * SCALE).endFill()
    .lineStyle(SCALE, 0xffd779, 0.66)
    .drawRoundRect(inset, inset, w - 2 * inset, h - 2 * inset, 11 * SCALE);
}

function modalPaper(node, { w, h }) {
  const inset = 5 * SCALE;
  node.graphics.clear()
    .lineStyle(3 * SCALE, 0x6d513a, 0.15)
    .beginLinearGradientFill(0, 0, w, h, [stop(0, 0xfff7e6), stop(1, 0xf5e7cb)])
    .drawRoundRect(0, 0, w, h, 18 * SCALE).endFill()
    .lineStyle(SCALE, 0xc8b189)
    .drawRoundRect(inset, inset, w - 2 * inset, h - 2 * inset, 9 * SCALE);
}

function slotPaper(occupied) {
  return (node, { w, h }) => {
    node.graphics.clear().lineStyle(SCALE, 0xbdab83)
      .beginFill(occupied ? 0xfff9e9 : 0xf6edda).drawRoundRect(0, 0, w, h, 12 * SCALE).endFill()
      .lineStyle(0).beginFill(occupied ? 0x58806a : 0xbaa681).drawRect(SCALE, 5 * SCALE, 3 * SCALE, h - 10 * SCALE).endFill();
  };
}

async function loadIllustration(game, layer) {
  const lease = await game.browser.loadTexture(new URL('../assets/title-watercolor.webp', import.meta.url).href);
  const bitmap = game.scope.use(new Bitmap(lease));
  bitmap.sharedMaterial = TITLE_MATERIAL;
  // Cover cropping follows the expanded frame, including portrait.
  layer.addChild(bitmap);
}

/** Title, save slots, settings and offline harvest, using the engine's screen stack. */
export function createScreens(game, ui, { slots, problems, preferences, uiDensity, isPlaying, isCompact, onOpen, onEnter, onSetting, onReturnTitle, onAwayClose }) {
  const screens = createUiScreenStack({ onError: console.error });
  // Public WebKit can retain an artwork-only frame when the first retry precedes
  // async label admission. Wait for the real native label queue, then present once more.
  let screenRefresh;
  function present() {
    clearTimeout(screenRefresh);
    const deadline = performance.now() + 3000;
    game.invalidate();
    const settle = () => {
      const status = game.browser.getLabelStatus();
      const pending = status.drawing || status.queued || status.atlasPending || status.cache?.pendingJobs;
      if (pending && performance.now() < deadline) {
        screenRefresh = setTimeout(settle, 100);
        return;
      }
      game.invalidate();
      screenRefresh = setTimeout(() => game.invalidate(), 250);
    };
    screenRefresh = setTimeout(settle, 500);
  }
  const measure = document.createElement('canvas').getContext('2d');
  const art = game.sprite(undefined, game.ui);
  const artwork = game.sprite(undefined, art);
  const finish = game.sprite(undefined, art);
  game.ui.setChildIndex(art, 0);
  art.visible = false;
  let titleVisible = false;
  let current = null;
  let returnPending = false;
  let awayLines = [];
  let artworkStatus = 'loading';
  const labels = new WeakMap();
  const mounting = new Set();
  const fonts = Object.fromEntries(Object.entries(FONTS).map(([style, choices]) => [style, availableFont(choices)]));
  const ready = prepareIllustration();

  async function prepareIllustration() {
    artworkStatus = 'loading';
    if (titleVisible) renderTitle();
    try {
      await loadIllustration(game, artwork);
      artworkStatus = 'ready';
    } catch (error) {
      artworkStatus = 'failed';
      console.warn('The title illustration could not be loaded.', error);
    }
    if (titleVisible) renderTitle();
  }

  async function retryIllustration() {
    if (artworkStatus !== 'failed') return;
    const restoreFocus = ui.focused === 'retryTitleArtwork';
    await prepareIllustration();
    if (titleVisible && restoreFocus) ui.focus(artworkStatus === 'failed' ? 'retryTitleArtwork' : 'startButton');
  }

  function availableFont(choices) {
    if (!measure) return choices[0];
    const sample = `${TITLE_SEAL} wide ii MW`;
    measure.font = '20px monospace';
    const baseline = measure.measureText(sample);
    return choices.find((family) => {
      measure.font = `20px "${family}", monospace`;
      const candidate = measure.measureText(sample);
      return candidate.width !== baseline.width || candidate.actualBoundingBoxAscent !== baseline.actualBoundingBoxAscent;
    }) ?? choices.at(-1);
  }

  function wrap(words, size, width) {
    if (!measure) return words;
    measure.font = `${size}px ${SANS}`;
    return words.split('\n').map((paragraph) => {
      const units = [...new Intl.Segmenter(getLanguage(), { granularity: 'word' }).segment(paragraph)].map(({ segment }) => segment);
      const lines = [];
      let row = '';
      for (const unit of units) {
        if (row && measure.measureText(row + unit).width > width) {
          lines.push(row.trimEnd());
          row = unit.trimStart();
        } else row += unit;
      }
      return [...lines, row.trimEnd()].join('\n');
    }).join('\n');
  }

  function nativeLabel(words, size, lineHeight, { family = 'serif', weight = 700, color = INK, align = 'left', decorate } = {}) {
    return (node, rect) => {
      decorate?.(node, rect);
      const locale = /[\u4e00-\u9fff]/u.test(words) ? 'zh' : 'en';
      const spec = { text: words, fontFamily: fonts[family], fontSize: size * SCALE,
        lineHeight: lineHeight * SCALE, fontWeight: weight, locale, color };
      const key = JSON.stringify(spec);
      const place = (entry) => {
        if (!entry.label) return;
        const { display } = entry.label;
        display.x = align === 'center' ? (entry.rect.w - display.width) / 2 : 0;
        display.y = (entry.rect.h - display.height) / 2;
        alignLabelPixels(display, node, game.browser.frame, uiDensity);
      };
      const previous = labels.get(node);
      if (previous?.key === key) {
        previous.rect = rect;
        place(previous);
        return;
      }
      previous?.label?.dispose();
      const next = { key, rect, label: null };
      labels.set(node, next);
      const mounted = game.browser.createLabel(spec).then(async (label) => {
        try {
          await label.ready;
          if (!node.isDisposed && labels.get(node) === next) {
            next.label = label;
            node.addChild(label.display);
            place(next);
            present(); // The actual label mount can finish after the initial screen retry.
          } else label.dispose();
        } catch (error) {
          label.dispose();
          throw error;
        }
      }).catch((error) => {
        if (node.isDisposed || labels.get(node) !== next) return;
        console.warn('Title typography fell back to the standard game font.', error);
        return game.text(words, { size: size * SCALE, bold: true, color, align, layer: node, baseline: 'middle',
          x: align === 'center' ? rect.w / 2 : 0, y: rect.h / 2 }).ready;
      });
      mounting.add(mounted);
      mounted.then(() => mounting.delete(mounted), () => mounting.delete(mounted));
    };
  }

  function bodyText(name, x, y, w, h, words, size, { color = INK, lineHeight = size * 1.25 } = {}) {
    return text(name, x, y, w, h, words, size, { hideText: true,
      decorate: nativeLabel(words, size, lineHeight, { family: 'sans', weight: 400, color }) });
  }

  function menuButton(name, x, y, w, h, words, action, extra = {}) {
    return button(name, x, y, w, h, words, action, { ...extra, hideText: true,
      decorate: nativeLabel(words, isCompact() ? 18 : 16, isCompact() ? 23 : 20, { family: 'sans', weight: 600, align: 'center', color: extra.textColor,
        decorate: plainButton }) });
  }

  function placeCover() {
    const { x, y, width, height } = game.screen;
    const upright = height > width;
    art.x = x; art.y = y;
    const image = artwork.numChildren ? artwork.getChildAt(0) : null;
    const dark = 0x071f25;
    art.graphics.clear().beginFill(dark).drawRect(0, 0, width, height).endFill();
    if (image) {
      image.scaleX = image.scaleY = 1;
      const originalW = image.width, originalH = image.height;
      const scale = Math.max(width / originalW, height * (upright ? .75 : 1) / originalH);
      image.scaleX = image.scaleY = scale;
      image.x = (width - originalW * scale) * (upright ? .98 : .5);
      image.y = upright ? 0 : (height - originalH * scale) * .5;
    }
    const gradient = upright
      ? [stop(0, dark, 0), stop(.37, dark, 0), stop(.61, dark, .72), stop(.745, dark), stop(1, 0x102d30)]
      : [stop(0, dark, .62), stop(.28, dark, .32), stop(.58, dark, 0), stop(1, dark, 0)];
    const g = finish.graphics.clear().beginLinearGradientFill(0, 0, upright ? 0 : width, upright ? height : 0, gradient);
    g.drawRect(0, 0, width, height).endFill().lineStyle(.9, 0xeac17b, .61).drawRect(12,12,width-24,height-24);
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const x0 = dx < 0 ? width-16 : 16, y0 = dy < 0 ? height-16 : 16;
      g.lineStyle(1,0xf5ce8a,.88).moveTo(x0,y0+30*dy).lineTo(x0,y0).lineTo(x0+30*dx,y0)
        .moveTo(x0,y0+8*dy).lineTo(x0+8*dx,y0+8*dy).lineTo(x0+8*dx,y0);
    }
  }

  function renderTitle() {
    placeCover();
    const w = game.screen.width / SCALE, h = game.screen.height / SCALE;
    const tall = h > w, zh = getLanguage() === 'zh', compact = isCompact() || tall;
    const warnings = [SAVE_FAILURES.some((problem) => problems.has(problem)) ? t('saveBroken') : '', problems.has('write-failed') ? t('saveRefused') : ''].filter(Boolean);
    const area = tall ? Math.min(500, w - 80) : Math.min(500, w * .39);
    const left = tall ? (w - area) / 2 : w * .068;
    const notice = wrap(warnings.join(' '), 17, area);
    const warningH = notice ? 24 * notice.split('\n').length + 10 : 0;
    const needsArt = artworkStatus !== 'ready';
    const target = Math.max(44, Math.ceil(44 * w / game.canvas.getBoundingClientRect().width));
    const bh = Math.max(compact ? 78 : 62, target);
    const small = Math.max(compact ? 72 : 48, target);
    const bottom = Math.max(55, (game.screen.y + game.screen.height - game.safe.y - game.safe.height) / SCALE + 24);
    const y = (tall ? h - bottom - bh - small - 60 : h * .59) - (needsArt ? small+9 : 0) - warningH;
    const middle = tall ? 'center' : 'left';
    const titleH = zh ? 118 : 141;
    const top = y - (tall ? 121 : 132) - titleH;
    const title = zh ? t('title') : t('title').replace(/ (Peach Creek)$/u, '\n$1');
    const start = slots.some((slot) => slot.data.county) ? t('continue') : t('start');
    const gold = 0xffdf99, white = 0xfff3d5;
    const motif = (node, { w, h }) => {
      const g = node.graphics.clear().lineStyle(1,0xefd498,.75);
      for (const d of [-1,1]) {
        const mid = w / 2;
        g.moveTo(mid + 81*d, h/2).lineTo(mid + 126*d,h/2);
        g.lineStyle(0).beginFill(0xe5bb6a).moveTo(mid+129*d,h/2-3).lineTo(mid+132*d,h/2).lineTo(mid+129*d,h/2+3).lineTo(mid+126*d,h/2).endFill();
        g.lineStyle(1,0xefd498,.75);
      }
    };
    const rowW = Math.min(area, tall ? 450 : 376), x = left + (tall ? (area-rowW)/2 : 0);
    const normal = (name, u, v, width, words, action, extra) => button(name,u,v,width,small,words,action,{
      hideText:true, color:0x123638, ...extra,
      decorate:nativeLabel(words,compact?23:18,32,{family:'sans',color:white,align:'center',
        decorate(node,{w,h}){
          node.graphics.clear().lineStyle(1,0xc39b5e).beginFill(0x0e3537).drawRoundRect(0,0,w,h,8).endFill();
        }})
    });
    document.title = t('pageTitle');
    const items = [
      text('era',left,top-45,area,36,t('era'),20,{hideText:true,
        decorate:nativeLabel(t('era'),zh?21:17,31,{color:gold,align:middle,decorate:tall?motif:undefined})}),
      text('titleName',left,top,area,titleH,t('title'),65,{hideText:true,role:'heading',level:1,
        decorate:nativeLabel(title,zh?Math.min(108,area/4.36):62,zh?115:68,{color:white,align:middle,weight:800})}),
      ...(!tall && zh ? [panel('titleSeal',left+446,top+16,43,46,nativeLabel(TITLE_SEAL,27,35,{color:white,align:'center',decorate(node,{w,h}){
        node.graphics.clear().lineStyle(1,0xe9b675).beginFill(0xad3527).drawRect(0,0,w,h).endFill()
          .lineStyle(1,0xf8bd90,.8).drawRect(3,3,w-6,h-6);
      }}))]:[]),
      text('tagline',left,top+titleH+8,area,78,t('tagline'),21,{hideText:true,
        decorate:nativeLabel(t('tagline'),zh?24:20,34,{color:0xffdfb3,align:middle,weight:500})}),
      button('startButton',x,y+warningH,rowW,bh,start,openSlots,{hideText:true,color:RED,
        decorate:nativeLabel(start,compact?31:26,38,{color:white,align:'center',decorate:primaryButton})}),
      normal('titleSettings',x,y+warningH+bh+12,(rowW-12)/2,t('settings'),()=>openSettings('titleSettings')),
      normal('languageButton',x+(rowW+12)/2,y+warningH+bh+12,(rowW-12)/2,languageValue(),()=>{onSetting('language');refresh()},{label:t('switchLanguage')}),
      text('demoLine',left,h-bottom-10,area,26,t('demo'),13,{hideText:true,
        decorate:nativeLabel(t('demo'),tall?16:14,23,{color:0xc4d4c5,weight:400,family:'sans',align:middle})})
    ];
    if(needsArt)items.push(normal('retryTitleArtwork',x,y+warningH+bh+small+24,rowW,t(artworkStatus==='failed'?'retryTitleArtwork':'loadingTitleArtwork'),
        ()=>void retryIllustration(),{disabled:artworkStatus==='loading'}));
    if(notice)items.push(bodyText('saveNotice',left,y-10,area,warningH,notice,17,{color:white,lineHeight:24}));
    ui.show('title', { label:t('title'),items });
  }
  function languageValue() { return getLanguage() === 'zh' ? t('english') : t('chinese'); }

  function modalCard(key, title, height, rows, heading = title) {
    const width = game.screen.width / SCALE, surface = game.screen.height / SCALE;
    const scale = Math.min((width - 36) / 440, (surface - 24) / height,
      width < surface ? 1.28 : isCompact() ? 1.5 : 1.05);
    const x = (width - scale * 440) / 2, y = (surface - height * scale) / 2;
    const place = item => ({
      ...item, x: x + item.x * scale, y: y + item.y * scale, w: item.w * scale, h: item.h * scale,
      decorate(node) {
        node.scaleX = node.scaleY = scale;
        item.decorate(node, { w:item.w * SCALE, h:item.h * SCALE });
      }
    });
    const extraHeading = 40 * (heading.split('\n').length - 1);
    ui.show(key, { modal: true, label: title, skin: { dim: 0 }, items: [
      panel(`${key}Shade`, 0, 0, width, surface, (node, { w, h }) => {
        node.graphics.clear().beginFill(0x051c1e, .63).drawRect(0, 0, w, h).endFill();
      }),
      ...[panel(`${key}Paper`, 0, 0, 440, height, modalPaper),
      text(`${key}Title`, 25, 24, 390, 39 + extraHeading, title, 27, { hideText: true, role: 'heading',
        decorate: nativeLabel(heading, 27, 39) }),
      ...rows(25, 79 + extraHeading)].map(place)
    ] });
  }

  function renderSlots(context) {
    const compact = isCompact();
    const rowH = compact ? 82 : 68, closeH = compact ? 68 : 44;
    modalCard('slots', t('saveSlotsTitle'), compact ? 450 : 396, (x, y) => [
      ...slots.flatMap((slot, index) => {
        const county = slot.data.county;
        const title = t('saveSlot', { n: index + 1 });
        const detail = county ? t('saveSlotCounty', { rank: t('r' + county.rank), term: (county.term ?? 0) + 1, people: amount(county.pop ?? 0) }) : t('saveSlotEmpty');
        const name = `saveSlot${index + 1}`;
        const top = y + index * (rowH + 9);
        return [
          button(name, x, top, 390, rowH, title, ({ via } = {}) => context.close({ index, keyboard: via !== 'pointer' }), {
            label: `${title} ${detail}`, hideText: true, color: county ? 0xfff9e9 : 0xf6edda, decorate: slotPaper(Boolean(county))
          }),
          text(undefined, x + 17, top + 8, 356, compact ? 31 : 26, title, compact ? 23 : 18, {
            hideText: true, decorate: nativeLabel(title, compact ? 23 : 18, compact ? 30 : 24)
          }),
          bodyText(undefined, x + 17, top + (compact ? 43 : 37), 356, 24, detail, compact ? 18 : 15, { color: SOFT })
        ];
      }),
      menuButton('closeSaveSlots', x, y + 3 * (rowH + 9) + 8, compact ? 80 : 61, closeH, t('close'), () => context.close())
    ]);
  }

  async function returnToTitle() {
    if (returnPending) return;
    returnPending = true;
    refresh();
    try { await onReturnTitle(); }
    finally {
      returnPending = false;
      if (!game.ui.isDisposed) refresh();
    }
  }

  function renderSettings(context) {
    const compact = isCompact();
    const h = compact ? 68 : 44;
    const rows = ['sound', 'music', 'reducedMotion', 'language'];
    modalCard('settings', t('settings'), compact ? 472 : 361, (x, y) => [
      ...rows.flatMap((key, i) => {
        const label = key === 'language' ? t('switchLanguage') : t(key);
        const value = key === 'language' ? languageValue() : t(preferences.data[key] ? 'on' : 'off');
        const top = y + i * (h + 8);
        const name = `setting${key[0].toUpperCase()}${key.slice(1)}`;
        return [bodyText(undefined, x, top, 275, h, label, compact ? 18 : 16),
          menuButton(name, x + (compact ? 278 : 298), top, compact ? 112 : 92, h, value, () => { onSetting(key); refresh(); }, { label: `${label} ${value}` })];
      }),
      menuButton('closeSettings', x, y + 4 * (h + 8) + 5, compact ? 80 : 61, h, t('close'), () => context.close()),
      ...(isPlaying() ? [menuButton('returnToTitle', x + (compact ? 90 : 68), y + 4 * (h + 8) + 5, 216, h, t('returnToTitle'), () => {
        void returnToTitle().catch(console.error);
      }, { textColor: JADE, disabled: returnPending })] : [])
    ]);
  }

  function renderAway(context) {
    const closeH = isCompact() ? 72 : 44;
    const title = t('welcomeBack');
    const zh = getLanguage() === 'zh';
    const heading = zh ? title : title.replace(/ (Creek)$/u, '\n$1');
    const headingExtra = 40 * (heading.split('\n').length - 1);
    const rows = awayLines.map((line) => {
      const words = typeof line === 'string' ? line : line.text;
      const wrapped = wrap(words, 16, 390);
      return { words: wrapped, muted: typeof line !== 'string' && line.muted, height: 21 * wrapped.split('\n').length };
    });
    const total = rows.reduce((sum, row) => sum + row.height + 19, 0);
    modalCard('away', title, 105 + total + closeH + headingExtra, (x, y) => {
      let top = y;
      const items = rows.map((line, index) => {
        const item = bodyText(`awayLine${index + 1}`, x, top, 390, line.height, line.words, 16, { color: line.muted ? SOFT : INK });
        top += line.height + 19;
        return item;
      });
      return [...items, menuButton('awayOk', x, top, isCompact() ? 96 : zh ? 46 : 54, closeH, t('ok'), () => context.close())];
    }, heading);
  }

  function defineModal(id, render, firstFocus) {
    return { id, layer: 'modal', open(context) {
      return {
        show() { current = { id, context, render }; render(context); present(); },
        activate() { ui.focus(firstFocus()); },
        close() { ui.hide(id); current = null; present(); }
      };
    } };
  }

  const titlePage = { id: 'title', layer: 'page', back: 'none', open() {
    return {
      show() { titleVisible = true; art.visible = true; renderTitle(); ui.focus('startButton'); present(); },
      close() { titleVisible = false; art.visible = false; ui.hide('title'); }
    };
  } };
  const slotsModal = defineModal('slots', renderSlots, () => {
    const firstUsed = slots.findIndex((slot) => slot.data.county);
    return `saveSlot${Math.max(0, firstUsed) + 1}`;
  });
  const settingsModal = defineModal('settings', renderSettings, () => 'settingSound');
  const awayModal = defineModal('away', renderAway, () => 'awayOk');

  function openSlots() {
    if (screens.isOpen(slotsModal)) return;
    onOpen?.();
    void screens.open(slotsModal).then((result) => {
      if (result) onEnter(result.index, result.keyboard);
      // A modal that waited behind this one (Away) may already be in front and hold the focus.
      else if (!current) ui.focus('startButton');
    }).catch(console.error);
  }

  function openSettings(from = 'titleSettings') {
    if (screens.isOpen(settingsModal)) return;
    // Since Egret 7.3 a modal that waited behind Settings (Away) is in front before this runs; leave it the focus.
    void screens.open(settingsModal).then(() => { if (!current) ui.focus(from); }).catch(console.error);
  }

  function refresh() {
    if (titleVisible) renderTitle();
    current?.render(current.context);
  }

  return {
    ready,
    async showTitle() {
      // The stack opens the page immediately, but its promise resolves on close.
      void screens.open(titlePage).catch(console.error);
      while (mounting.size) await Promise.allSettled(mounting);
    },
    hideTitle() { void screens.close(titlePage).catch(console.error); },
    openSlots,
    openSettings,
    showAway(lines) {
      awayLines = lines;
      if (screens.isOpen(awayModal)) {
        if (current?.id === 'away') current.render(current.context);
        return;
      }
      void screens.open(awayModal).then(onAwayClose).catch(console.error);
    },
    refresh,
    back() {
      if (!current) return false;
      if (!returnPending) void screens.back().catch(console.error);
      return true;
    },
    get modal() {
      if (current) return current.id;
      return [slotsModal, settingsModal, awayModal].find((modal) => screens.isOpen(modal))?.id ?? null;
    }
  };
}
