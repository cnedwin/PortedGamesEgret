// Prepare the title and controls together, independently of the in-game character collection.
import { W, H } from '../engine/stage.mjs';
import { SERIF } from '../engine/ui.mjs';
import { rgba } from '../art/draw.mjs';
import { drawOrbits, drawInvitation, drawMark, drawLine } from '../art/title-ornament.mjs';
import { toggleFullscreen } from './fullscreen.mjs';
import { loadCover, preloadCharacterArt } from '../art/character-art.mjs';
import { preparePhoneSky } from '../art/campus-art.mjs';
import { endingCount } from './memories.mjs';

function coverImage(g, image) {
  const ratio = Math.max(W / image.width, H / image.height);
  const width = image.width * ratio, height = image.height * ratio;
  g.drawImage(image, (W - width) / 2, (H - height) / 2, width, height);
}

/** Show the title and resolve to the selected way to start. */
export function titleScreen(game, launch) {
  const { ui, stage, world, L } = game;
  return new Promise(resolve => {
    world.calm = false;
    // The cover is opaque. The first visible scene is chosen by New Term,
    // Continue or Memories, so avoid painting a second campus under the cover.
    world.root.visible = false;
    game.hideHud();
    // An opaque base also covers the world while the title textures are prepared.
    const backdrop = stage.rect(ui.layer, 0x10202d);
    const artwork = stage.pic(ui.layer);
    artwork.node.alpha = 0;
    const layout = ({w,h}) => ({x:0,y:0,w,h});
    const scene = ui.panel({ layout, res: 1 });
    const menu = ui.panel({ layout, res: 1.6 });
    const placeCover = ({w,h,portrait}) => {
      backdrop.scaleX = w/W;
      backdrop.scaleY = h/H;
      const scale = portrait ? Math.max(w/W, (h-218)/H) : 1;
      artwork.node.scaleX = artwork.node.scaleY = scale;
      artwork.node.x = (w-W*scale)*.74;
      artwork.node.y = portrait ? Math.min(0, (h-220-H*scale)*.25) : 0;
    };
    placeCover(stage.layout);
    const stopPositioning = stage.onLayout(placeCover);
    let confirmNew = false;
    let ending = false;
    let coverFailed = false, retrying = false;

    function paintScene() {
      scene.paint(p => {
        const g = p.g;
        if (stage.layout.portrait) {
          const { w, h } = scene;
          const night = g.createLinearGradient(0,0,0,h);
          night.addColorStop(0, '#0d152532');
          night.addColorStop(.31, '#1a142a00');
          night.addColorStop(Math.max(.36,(h-370)/h), '#1b1b3a3b');
          night.addColorStop((h-225)/h, '#151b36fc');
          night.addColorStop(1, '#111730');
          g.fillStyle = night;
          g.fillRect(0,0,w,h);
          return;
        }
        const fade = g.createLinearGradient(0, H - 120, 0, H);
        fade.addColorStop(0, rgba('#10202d', 0));
        fade.addColorStop(1, rgba('#10202d', .78));
        g.fillStyle = fade;
        g.fillRect(0, H - 120, W, 120);
        p.text(L(['以新白鷺引擎製作', 'Built with Egret Rebuild']), W - 45, H - 55, {
          size: 14, weight: 400, color: '#f2e6d7', align: 'right',
        });
      });
    }

    const newLabel = () => confirmNew ? L(['確認覆蓋存檔', 'Confirm overwrite']) : L(['開始新學期', 'New Term']);
    const memoriesLabel = () => L(['回憶冊', 'Memories']) + '  ·  ' + endingCount(game.memories);
    const soundLabel = () => game.audio.muted ? L(['聲音關', 'Sound off']) : L(['聲音開', 'Sound on']);
    function startNew() {
      if (game.hasSave() && !confirmNew) {
        confirmNew = true;
        paintMenu();
      } else finish('new');
    }
    function toggleLanguage() {
      game.setLang(game.lang === 'zh' ? 'en' : 'zh');
      paintScene();
      paintMenu();
    }
    function toggleSound() {
      game.audio.setMuted(!game.audio.muted);
      game.savePrefs();
      paintMenu();
    }
    // Keep all lettering in the native UI, including the individually set initials.
    function wordmark(p) {
      const white = '#fff4df', rose = '#ffafba', gold = '#f8d298';
      const roman = 'Georgia, "Times New Roman", serif';
      p.text(L(['白 鷺 學 院    ·    星 空 祭', 'EGRET ACADEMY   ·   STAR FESTIVAL']), 65, 58,
        { family: game.lang === 'zh' ? undefined : roman, size: 16, weight: 400, color: gold });
      if (game.lang === 'zh') {
        p.text('心', 46, 97, { family: SERIF, size: 108, color: rose, weight: 650 });
        p.text('動', 155, 112, { family: SERIF, size: 87, color: white, weight: 650 });
        p.text('選修課', 244, 133, { family: SERIF, size: 66, color: white, weight: 650 });
        p.text('L O V E    E L E C T I V E', 82, 232,
          { family: roman, size: 19, color: gold });
      } else {
        p.text('Love', 58, 79, { family: roman, size: 90, weight: 500, color: rose });
        p.text('Elective', 135, 157, { family: roman, size: 78, weight: 500, color: white });
      }
      p.text(L(['星空祭之前，我想認真認識你。', 'Before the Star Festival,\nI want to get to know you.']), 69, game.lang === 'zh' ? 299 : 290,
        { size: game.lang === 'zh' ? 21 : 22, family: game.lang === 'zh' ? SERIF : roman, weight: 400, color: '#ffe9dc', lineH: 28 });
    }

    function paintHandset(p, primary, secondary, utility) {
      const {g, panel:{w,h}} = p;
      const mid = w/2, base = h-214, zh = game.lang==='zh';
      const warm = '#ffedd8', blush = '#ffb6be';
      const frame = Math.min(470, w-32), left = mid-frame/2;
      const mark = zh ? '心動選修課' : 'Love Elective';
      const titleSize = Math.min(zh?53:50, Math.floor(52*frame / p.measure(mark,52,750,SERIF)));
      p.text(mark,mid,base-119,{family:SERIF,size:titleSize,color:warm,weight:750,align:'center'});
      p.text(zh?'L O V E   E L E C T I V E':'E G R E T   A C A D E M Y',mid,base-50,
        {family:'Georgia, serif',size:15,color:blush,weight:600,align:'center'});
      drawLine(g,left+20,base-15,frame-40);
      const width = Math.min(352,frame);
      drawInvitation(g,mid-width/2,base-5,width,78);
      p.text(primary.label,mid+10,base+13,{size:26,weight:700,color:'#61243b',family:SERIF,align:'center'});
      p.hit(mid-width/2,base,width,68,primary.tap,{label:primary.label});
      const tools = [...utility];
      if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
        tools.push({label: L(document.fullscreenElement?['退出全螢幕','Windowed']:['全螢幕','Full screen']),
          tap:()=>toggleFullscreen().then(()=>{if (!ending) paintMenu();})});
      }
      [secondary,tools].forEach((items,row) => {
        const span=frame/items.length;
        const y=base+74+row*62;
        items.forEach(({label,tap,icon},i)=>{
          const x=left+i*span;
          const showIcon = Boolean(icon) && p.measure(label,16,600)+43 <= span;
          const size = Math.min(row?16:18,Math.floor(18*(span-(showIcon?38:8))/p.measure(label,18,600)));
          if (showIcon) drawMark(g,icon,x+(span-p.measure(label,size,600))/2-11,y+27,.72);
          p.text(label,x+span/2+(showIcon?13:0),y+(54-size*1.38)/2,{size,align:'center',weight:600,color:row?'#ffdec7':'#fff5ef'});
          p.hit(x+1,y,span-2,55,tap,{label});
          if(i) {g.fillStyle='#ead4ad66';g.fillRect(x,y+17,1,20);}
        });
        if(!row)drawLine(g,left,y+58,frame);
      });
    }

    function paintMenu() {
      const canContinue = game.hasSave();
      const newTerm = { label: newLabel(), tap: startNew, icon: 'new' };
      const primary = canContinue ? { label: L(['繼續學期', 'Continue']), tap: () => finish('continue') } : newTerm;
      const album = { label: memoriesLabel(), tap: () => finish('album'), icon: 'album' };
      const secondary = canContinue ? [newTerm, album] : [album];
      const utility = [
        { label: game.lang === 'zh' ? 'English' : '中文', tap: toggleLanguage, icon: 'language' },
        { label: soundLabel(), tap: toggleSound, icon: game.audio.muted ? 'muted' : 'sound' },
      ];
      menu.title = L(['心動選修課', 'Love Elective']);
      menu.paint(p => {
        if (coverFailed) {
          const portrait = stage.layout.portrait;
          const w = portrait ? 252 : 328, h = portrait ? 60 : 82;
          const x = portrait ? (menu.w - w) / 2 : menu.w - w - 50;
          const label = retrying ? L(['載入中…', 'Loading…']) : L(['重試載入封面', 'Retry cover art']);
          p.sheet(x, 38, w, h, { dark: true });
          p.text(label, x + w / 2, 38 + h / 2 - (portrait ? 13 : 16),
            { size: portrait ? 19 : 24, align: 'center', color: '#ffdfab', weight: 650 });
          if (!retrying) p.hit(x, 38, w, h, retryCover, { label });
        }
        if (stage.layout.portrait) return paintHandset(p, primary, secondary, utility);
        const g = p.g;
        drawOrbits(g);
        wordmark(p);
        const y = canContinue ? 359 : 392;
        drawInvitation(g, 53, y, 358, 84);
        p.text(primary.label, 219, y + 18, {
          size: 31, family: SERIF, weight: 650, align: 'center', color: '#6d2a40',
        });
        p.hit(53, y, 358, 84, primary.tap, { label: primary.label });
        secondary.forEach(({ label, icon, tap }, i) => {
          const top = y + 88 + 82 * i;
          drawMark(g, icon, 106, top + 40);
          drawLine(g, 52, top + 81, 340);
          p.text(label, 151, top + 21, { size: 24, weight: 500, color: '#fff1de', family: SERIF });
          p.hit(59, top, 345, 82, tap, { label });
        });
        utility.forEach(({ label, icon, tap }, i) => {
          const x = 63 + i * 172, top = 614;
          drawMark(g, icon, x + 38, top + 41);
          p.text(label, x + 66, top + 24, { size: 19, weight: 400, color: '#fff0e6', family: SERIF });
          p.hit(x, top, 168, 82, tap, { label });
        });
      });
    }

    function revealCover() {
      let elapsed = 0;
      let previous;
      function frame(now) {
        if (ending) return;
        // The cover is shown on display frames. Catch-up time from a blocked
        // startup frame should not skip the visible transition.
        if (previous !== undefined) elapsed += Math.min(now - previous, 34);
        previous = now;
        const progress = Math.min(1, elapsed / 280);
        artwork.node.alpha = progress * progress * (3 - 2 * progress);
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    async function finish(result) {
      if (ending) return;
      ending = true;
      stopPositioning();
      ui.keys = null;
      scene.enabled = menu.enabled = false;
      const waitNotice = setTimeout(() => {
        menu.paint(p => {
          if (stage.layout.portrait) {
            p.text(L(['正在準備角色立繪…','Preparing character artwork…']),menu.w/2,menu.h-146,{size:20,color:'#fff3e4',align:'center'});
            return;
          }
          p.sheet(52, 274, 590, 164, { dark: true });
          p.text(L(['正在準備角色立繪…', 'Preparing character artwork…']), 347, 327, {
            color: '#fff3e4', align: 'center', size: 37, weight: 650,
          });
        });
      }, 220);
      try {
        let ready=await preloadCharacterArt();
        clearTimeout(waitNotice);
        if(ready===false){
          const { letter }=await import('./letter.mjs');
          while(!ready){
            const option=await letter(game,{
              title:L(['角色立繪未載入','Portraits unavailable']),
              caption:L(['學期進度還在。','Your save is safe.']),
              body:L(['檢查網路後再試一次，也可以先讀劇情。','Check your connection and retry, or keep reading with fallback art.']),
              tag:'LOVE ELECTIVE',
              rows:[[['retry',L(['重新載入立繪','Retry portraits']),'primary']],[['back',L(['先繼續','Continue anyway'])]]],
            });
            if(option!=='retry')break;
            ready=await preloadCharacterArt(true);
          }
        }
        if (result === 'album') await world.setScene('gate', 'dusk');
        await game.fadeOut();
        artwork.destroy();
        ui.layer.removeChild(backdrop);
        backdrop.dispose();
        world.root.visible = true;
        scene.close();
        menu.close();
        resolve(result);
      } catch (error) {
        clearTimeout(waitNotice);
        stage.fail(error);
      }
    }

    launch?.stage('ui');
    paintScene();
    paintMenu();
    async function showCover() {
      const image = await loadCover();
      if (ending) return;
      if (!image) {
        coverFailed = true;
        retrying = false;
        paintMenu();
        return;
      }
      await artwork.paint(W, H, 1, g => coverImage(g, image));
      if (!ending && artwork.bitmap) {
        const retried = retrying;
        if (retrying) {
          coverFailed = retrying = false;
          paintMenu();
        }
        if ((launch && !retried) || stage.native.reducedMotion) artwork.node.alpha = 1;
        else revealCover();
      }
    }
    function retryCover() {
      if (ending || retrying) return;
      retrying = true;
      paintMenu();
      void showCover().catch(stage.fail);
    }
    const cover = showCover().catch(stage.fail);
    ui.keys = key => {
      if (key === 'Enter') finish(game.hasSave() ? 'continue' : 'new');
    };
    // On first entry the page curtain owns the transition. Never wait on
    // the unrelated collection of character portraits or the user's choice.
    if (launch) {
      void Promise.all([cover, scene.painted(), game.fadeIn(0)]).then(() => menu.painted())
        .then(() => launch.ready())
        .then(() => {
          // Give the cover and playable menu first use of the connection.
          game.titleReady = true;
          void preloadCharacterArt();
          void preparePhoneSky();
        }).catch(stage.fail);
    } else game.fadeIn(.65);
  });
}
