import { observeDisplay } from '@egret/engine/display';
// 驾驶时的叠加层：左上是这段路的名字和一条从茶山到高原的进度线；右上是车上还剩几捆茶和暂停键；桌面右下和移动端左下是速度表
// （位图字体的数字）和里程表；中下是说话的字幕。手机上再加一组触屏控件：左边一条方向滑条（createRangeControl，
// 松手回中），右边油门、刹车两个踏板和喇叭、视角、扶正几个按钮（createActionControl，按住算踩下）。
//
// The overlay while driving: top left, the name of this stretch and a line from the tea hills to the plateau with the
// convoy on it; top right, the bundles still carried and the pause key; beside the controls, the speedometer (bitmap-font
// figures) and the odometer; lower middle, the subtitles. On a touch screen there are also on-screen controls: a
// steering slider on the left (`createRangeControl`, centred again on release), and on the right the throttle and brake
// pedals and buttons for the horn, the camera and righting the truck (`createActionControl`, held while pressed).
import { DisplayObjectContainer, Sprite, animate } from '@egret/engine';
import { createBitmapText } from '@egret/engine/bitmapfont';
import { createActionControl, createControlKeys, createRangeControl } from '@egret/engine/ui';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { FLAG_RED, FONT, INK, PAPER, SAFFRON, SANS, CONTROL, TURQUOISE, controlScale } from './kit.mjs';
import { glyph, diamond } from './engraving.mjs';
import { CALLS, relayPrompt, zoneStart } from '../play/relay.mjs';
import { createHaulPanel } from './haul.mjs';
import { trail } from '../play/dispatch.mjs';
import { SPEAKERS } from '../play/story.mjs';

import { goals, speechLines } from './language.mjs';

const roadEnglish = { dirt: 'Dirt', verge: 'Verge', ford: 'Ford', bridge: 'Bridge', gravel: 'Gravel', snow: 'Snow' };
const roadNames = { dirt: '土路', verge: '软肩', ford: '涉水', bridge: '吊桥', gravel: '碎石', snow: '雪地' };

export function surfaceNotice(drive, english = false) {
  if (drive?.surface === 'ford') return (english ? 'Ford ' : '涉水 ') + Math.max(0, Math.round((drive.depth ?? 0) * 10) / 10).toFixed(1) + 'm';
  if (drive?.slip > 0.56) return english ? 'Slip' : '打滑';
  if (drive?.braking) return english ? 'Brake' : '制动';
  if (english) return roadEnglish[drive?.surface] ?? 'Dirt';
  return roadNames[drive?.surface] ?? '土路';
}

export function remainingClock(time) {
  if (!Number.isFinite(time)) return '';
  const left = Math.max(0, Math.ceil(time));
  return Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
}

const stops = (...pairs) => pairs.map(([offset, color, alpha = 1]) => ({ offset, color, alpha }));
export const HUD_SEMANTICS = 'driving-hud';

// The challenge uses exact speed. 11.9 and 12 can have the same numeral
// on the dial while only one of them earns distance towards the seal.
export function trailPace(onTrail, kmh) {
  if (!onTrail) return 'off';
  return kmh < trail.min ? 'slow' : kmh > trail.max ? 'fast' : 'steady';
}

export function paintPaceLamp(g, state) {
  g.clear();
  if (state === 'off') return;
  const tint = state === 'steady' ? TURQUOISE : state === 'fast' ? FLAG_RED : SAFFRON;
  g.smoothing = .5;
  g.beginRadialGradientFill(0, 0, 10, stops([0, PAPER, .95], [.35, tint, .96], [1, tint, 0]))
    .drawRoundRect(-13, -10, 26, 20, 9).endFill();
  if (state !== 'steady') {
    const dir = state === 'slow' ? -1 : 1;
    g.lineStyle(2, PAPER).moveTo(-5, -dir * 2).lineTo(0, dir * 3).lineTo(5, -dir * 2).lineStyle(0);
  }
}

/**
 * Build the HUD on the engine's live stage. `stations` are `{ s, name }` along the road of `length` metres.
 * `touch` adds the on-screen controls, which write into `controls` (`steer`, `throttle`, `brake`). The callbacks are
 * for the buttons.
 */
export async function createHud(game, scope, kit, { english=false, font, fontPages, stations, length, touch, controls, semantics, onManifest, onChoose, onPause, onHorn, onCamera, onRecover }) {
  const root = scope.use(new DisplayObjectContainer()),
    keyboard = game.keyboard;
  root.visible = false;
  game.stage.addChild(root);
  kit.own(semantics.add({
    id: HUD_SEMANTICS,
    role: 'group',
    describe: () => ({ hidden: !root.visible, bounds: { x: 0, y: 0, width: game.screen.width, height: game.screen.height } })
  }));

  // The route and dial have separate moving parts. The engraved ticks and plates stay on the stage.
  const bitmap = (holder, text, x, y, width, scale, align = 'left') => {
    const made = scope.use(createBitmapText({ font, pages: fontPages, text, align, maxWidth: width }));
    holder.addChild(made.display);
    made.display.x = x;
    made.display.y = y;
    made.display.scaleX = made.display.scaleY = scale;
    return made;
  };
  const routeHolder = root.addChild(scope.use(new DisplayObjectContainer())),
    route = routeHolder.addChild(scope.use(new Sprite())),
    routeWidth = 226,
    lineY = 73;
  const map = route.graphics;
  map.smoothing = 0.7;
  map.beginLinearGradientFill(0, 0, 282, 0, stops([0, INK, 0.91], [0.79, INK, 0.76], [1, INK, 0]))
    .drawRoundRect(0, 0, 282, 90, 8).endFill();
  glyph(map, 'pass', 31, 30, SAFFRON, 1.02);
  map.lineStyle(2, PAPER, 0.55).moveTo(16, lineY).lineTo(16 + routeWidth, lineY).lineStyle(0);
  for (const stop of stations) diamond(map, 16 + (stop.s / length) * routeWidth, lineY, 5, PAPER);
  const distanceBar = routeHolder.addChild(scope.use(new Sprite())),
    location = routeHolder.addChild(scope.use(new Sprite()));
  distanceBar.graphics.beginFill(SAFFRON).drawRect(16, lineY - 1.5, routeWidth, 3).endFill();
  distanceBar.anchorOffsetX = 16;
  distanceBar.x = 16;
  location.y = lineY;
  location.graphics.smoothing = 0.8;
  location.graphics.lineStyle(2, PAPER).beginFill(FLAG_RED).drawCircle(0, 0, 5).endFill().lineStyle(0);
  const place = await kit.label(routeHolder, '', { x: 58, y: 5, size: 23, maxWidth: 205, color: PAPER, weight: 700 });
  const next = await kit.label(routeHolder, '', { x: 58, y: 36, size: 17, color: SAFFRON, family: SANS, maxWidth: 175 });
  const relayPanel = routeHolder.addChild(scope.use(new Sprite()));
  relayPanel.visible = false;
  relayPanel.graphics.beginFill(INK, .92).drawRoundRect(0, 0, 260, 36, 7).endFill()
    .beginFill(PAPER, .32).drawRect(10, 30, 240, 3).endFill()
    .beginFill(TURQUOISE).drawRect(10 + 240 * zoneStart, 30, 240 * (1 - zoneStart), 3).endFill();
  const cursor = relayPanel.addChild(scope.use(new Sprite()));
  diamond(cursor.graphics, 0, 31, 5, SAFFRON);
  const calls = CALLS.map((_, i) => {
    const dot = relayPanel.addChild(scope.use(new Sprite()));
    dot.x = 15 + i * 16; dot.y = 15;
    return dot;
  });
  const relayLine = await kit.label(relayPanel, '', { x: 57, y: 3, size: 18, weight: 600,
    maxWidth: 196, color: PAPER, family: SANS });
  let lastCue = '', previousCall;
  function showRelay(cue) {
    relayPanel.visible = Boolean(cue);
    next.display.visible = !cue || relayPanel.y > 80;
    if (!cue) return;
    cursor.x = 10 + cue.progress * 240;
    if (previousCall?.index === cue.index && previousCall.state === cue.state && previousCall.hits === cue.hits) return;
    previousCall = cue;
    lastCue = relayPrompt(cue, english, touch);
    void relayLine.set(lastCue);
    calls.forEach((dot, i) => {
      dot.graphics.clear();
      const color = cue.hits & (1 << i) ? TURQUOISE : i === cue.index ? SAFFRON : PAPER;
      dot.alpha = i < cue.index && !(cue.hits & (1 << i)) ? .25 : 1;
      diamond(dot.graphics, 0, 0, i === cue.index ? 7 : 4, color);
    });
  }
  kit.own(semantics.add({ id: 'hud-relay', parent: HUD_SEMANTICS, role: 'status',
    describe: () => ({ name: lastCue, hidden: !root.visible || !relayPanel.visible, bounds: semanticBoundsOf(relayPanel) })
  }));
  function paintRoute(s) {
    distanceBar.scaleX = Math.max(0, Math.min(1, s / length));
    location.x = 16 + routeWidth * distanceBar.scaleX;
  }

  // One thumb opens the waybill. The cargo, time and progress remain live without recreating a card.
  const teaHolder = root.addChild(scope.use(new DisplayObjectContainer())),
    teaPanel = teaHolder.addChild(scope.use(new Sprite())),
    teaWidth = 236, teaHeight = CONTROL + 2;
  const tea = bitmap(teaHolder, '72/72', 47, 0, 160, 0.67);
  const timer = bitmap(teaHolder, '', 144, 6, 154, 0.46);
  const orderLabel = await kit.label(teaHolder, '', { x: 16, y: 41, size: 17, weight: 500, color: PAPER, family: SANS, maxWidth: teaWidth - 44 });
  const orderGoal = teaHolder.addChild(scope.use(new DisplayObjectContainer())),
    progressBase = orderGoal.addChild(scope.use(new Sprite())),
    progress = orderGoal.addChild(scope.use(new Sprite()));
  orderGoal.y = teaHeight + 3;
  orderGoal.visible = false;
  progressBase.graphics.beginLinearGradientFill(0, 0, teaWidth, 0, stops([0, INK, 0.72], [1, INK, 0.89]))
    .drawRoundRect(0, 0, teaWidth, 39, 7).endFill()
    .beginFill(PAPER, 0.3).drawRect(12, 31, teaWidth - 24, 2).endFill();
  progress.graphics.beginFill(TURQUOISE).drawRect(0, 0, teaWidth - 24, 3).endFill();
  progress.x = 12; progress.y = 30;
  const goalLabel = await kit.label(orderGoal, '', { x: 10, y: 4, width: teaWidth - 20, align: 'center', size: 17, color: SAFFRON, family: SANS });
  let manifest, manifestKeys;
  function paintTea() {
    const g = teaPanel.graphics, pressed = manifest?.pressed || manifestKeys?.pressed;
    g.clear();
    g.smoothing = 0.8;
    g.beginFill(INK, 0.001).drawRect(0, 0, teaWidth, teaHeight).endFill();
    g.lineStyle(1.25, SAFFRON, 0.66).beginLinearGradientFill(0, 0, teaWidth, teaHeight,
      stops([0, pressed ? 0x23584f : INK, 0.92], [1, INK, 0.82])).drawRoundRect(2, 2, teaWidth - 4, teaHeight - 4, 10).endFill().lineStyle(0);
    glyph(g, 'crate', 28, 22, SAFFRON, 0.89);
    if (onManifest) g.lineStyle(2, SAFFRON).moveTo(216, 28).lineTo(223, 35).lineTo(216, 42).lineStyle(0);
    const focus = keyboard?.getSnapshot();
    if (focus?.focusedId === 'hud-manifest' && focus.focusVisible) {
      g.lineStyle(3, 0xffe08a).drawRoundRect(2, 2, teaWidth - 4, teaHeight - 4, 10).lineStyle(0);
    }
  }
  if (onManifest) {
    teaPanel.touchEnabled = true;
    teaPanel.hitArea = { x: 0, y: 0, width: teaWidth, height: teaHeight };
    manifest = kit.own(createActionControl({ input: game.pointer, target: teaPanel, onPressChange: paintTea, onActivate: onManifest }));
    if (keyboard) {
      kit.own(keyboard.registerTarget({ id: 'hud-manifest', target: teaPanel }));
      manifestKeys = kit.own(createControlKeys({ keyboard, target: teaPanel, kind: 'action', control: manifest, onPressChange: paintTea }));
    }
    kit.own(semantics.add({ id: 'hud-manifest', parent: HUD_SEMANTICS, role: 'button',
      onActivate: () => manifest.enabled && (manifest.press(), manifest.release()),
      onFocus: () => keyboard?.focus('hud-manifest', { visible: true }),
      describe: () => ({ name: english ? 'Manifest' : '货单 Manifest', bounds: semanticBoundsOf(teaPanel),
        disabled: !manifest.enabled, focused: keyboard?.getSnapshot().focusedId === 'hud-manifest' }) }));
  }
  kit.onRepaint(paintTea);
  paintTea();
  const pause = await kit.button({ x: 0, y: 0, width: CONTROL, height: CONTROL, text: english ? 'Pause' : '暂停', icon: 'pause', name: english ? 'Pause' : '暂停 Pause', onActivate: onPause, container: root, small: true });

  // The digital speed and gear use a single bitmap page. A shallow dial leaves room for the truck on phones.
  const gauge = root.addChild(scope.use(new DisplayObjectContainer())),
    dial = gauge.addChild(scope.use(new Sprite())),
    needle = gauge.addChild(scope.use(new Sprite())),
    from = Math.PI * 0.77, sweep = Math.PI * 1.46, radius = 84,
    bg = dial.graphics;
  bg.smoothing = 0.8;
  if (touch) {
    bg.lineStyle(1, SAFFRON, 0.65).beginFill(INK, 0.84).drawRoundRect(-103, -31, 206, 63, 14).endFill().lineStyle(0);
    for (let i = 0; i <= 20; i++) {
      const x = -90 + 9 * i;
      bg.lineStyle(i % 5 ? 1 : 2, i >= 16 ? FLAG_RED : PAPER, 0.8).moveTo(x, 14).lineTo(x, i % 5 ? 16 : 20);
    }
    bg.lineStyle(0).beginFill(PAPER, 0.24).drawRect(-90, 23, 180, 3).endFill();
    needle.graphics.beginFill(SAFFRON).drawRect(0, 0, 180, 3).endFill();
    needle.x = -90; needle.y = 23;
  } else {
    bg.lineStyle(1.5, SAFFRON, 0.75).beginRadialGradientFill(0, -40, 124, stops([0, 0x204842, 0.78], [1, 0x041c21, 0.95]))
      .drawCircle(0, 0, 94).endFill().lineStyle(0);
    for (let i = 0; i <= 40; i++) {
      const t = from + i / 40 * sweep, long = i % 5 === 0, inner = radius - (long ? 13 : 6);
      bg.lineStyle(long ? 2.8 : 1.5, i >= 32 ? FLAG_RED : PAPER, 0.85)
        .moveTo(Math.cos(t) * inner, Math.sin(t) * inner).lineTo(Math.cos(t) * radius, Math.sin(t) * radius);
    }
    bg.lineStyle(0);
    needle.graphics.smoothing = 0.8;
    needle.graphics.beginFill(SAFFRON).moveTo(62, 0).lineTo(87, -5).lineTo(87, 5).endFill();
  }
  const shiftX = touch ? -73 : 0, shiftY = touch ? -8 : -50;
  bg.lineStyle(1, SAFFRON, 0.8).beginFill(INK, 0.72).drawRoundRect(shiftX - 15, shiftY - 15, 30, 30, 8).endFill().lineStyle(0);
  const band=gauge.addChild(scope.use(new Sprite()));
  band.visible=false;
  const ink=band.graphics;
  ink.lineStyle(4,TURQUOISE,.95);
  for(let k=trail.min;k<=trail.max;k++){
    const t=from+sweep*k/80;
    const x=touch?-90+180*k/80:Math.cos(t)*radius;
    const y=touch?16:Math.sin(t)*radius;
    if(k===trail.min)ink.moveTo(x,y);else ink.lineTo(x,y);
  }
  const lamp = orderGoal.addChild(scope.use(new Sprite()));
  lamp.x = 15;
  lamp.y = 17;
  let lampState = 'off';
  const gear = bitmap(gauge, 'N', shiftX - 13, shiftY - 14, 50, 0.52, 'center');
  const speed = bitmap(gauge, '0', touch ? -53 : -70, touch ? -33 : -34, touch ? 88 : 140, touch ? 0.9 : 1, 'center');
  const odometer = bitmap(gauge, '0.00 km', -55, 44, 220, 0.5, 'center');
  odometer.display.visible = !touch;
  await kit.label(gauge, 'km/h', { x: touch ? 32 : -40, y: touch ? -28 : 18, size: 14, color: PAPER, family: SANS, align: 'center', width: touch ? 57 : 80 });
  const roadContext = await kit.label(gauge, '', { x: touch ? 23 : -88, y: touch ? -10 : -125, width: touch ? 72 : 176, size: 17, color: SAFFRON, family: SANS, align: 'center', weight: 600 });
  if (!touch) bg.beginFill(INK, 0.83).drawRoundRect(-73, -130, 146, 32, 12).endFill();
  function paintDial(kmh) {
    const f = Math.max(0, Math.min(1, kmh / 80));
    if (touch) needle.scaleX = f;
    else needle.rotation = (from + sweep * f) * 180 / Math.PI;
  }

  // ---- subtitles ------------------------------------------------------------------------------------------------
  const subtitle = root.addChild(scope.use(new DisplayObjectContainer()));
  const subtitleBack = subtitle.addChild(scope.use(new Sprite()));
  const who = await kit.label(subtitle, '', { x: 0, y: 0, size: 16, color: SAFFRON, family: SANS, weight: 700 });
  const said = await kit.label(subtitle, '', { x: 0, y: 24, size: english ? 19 : 24, color: PAPER, family: FONT });
  const saidEn = await kit.label(subtitle, '', { x: 0, y: english ? 50 : 60, size: english ? 19 : 15, color: english ? PAPER : 0xc8c0aa, family: english ? FONT : SANS });
  subtitle.alpha = 0;
  let subtitleTween = null,
    subtitleFor = 0,
    subtitleWidth = 48,
    activeSpeech = 0;
  async function say(line, seconds = 5) {
    const turn = ++activeSpeech, speaker = SPEAKERS[line.who ?? 'road'];
    const [first, second] = english ? speechLines(line.en) : [line.zh, line.en ?? ''];
    await Promise.all([who.set(english ? speaker.en : speaker.zh ? `${speaker.zh} · ${speaker.en}` : ''), said.set(first), saidEn.set(second)]);
    if (turn !== activeSpeech || !root.parent) return;
    const w = subtitleWidth = Math.max(said.display.width, saidEn.display.width, who.display.width) + 40;
    for (const part of [who, said, saidEn]) part.display.x = -part.display.width / 2;
    subtitleBack.graphics.clear();
    const start = speaker.zh ? -7 : 16;
    subtitleBack.graphics.beginLinearGradientFill(-w / 2, 0, w / 2, 0, stops([0, INK, 0.58], [0.19, INK, 0.91], [0.81, INK, 0.91], [1, INK, 0.58]))
      .drawRoundRect(-w / 2, start, w, 84 - start, 8).endFill();
    layout(game.screen);
    subtitleTween?.stop?.();
    subtitle.alpha = 0;
    subtitleTween = animate(game.engine, scope, subtitle).to({ alpha: 1 }, 0.25).start();
    subtitleFor = seconds;
    lastLine = english ? [speaker.en, line.en].filter(Boolean).join(': ') : `${speaker.zh ? speaker.zh + '：' : ''}${line.zh}`;
  }
  let lastLine = '';

  // ---- the keys, for those at a keyboard ----------------------------------------------------------------------------
  let hint = null,
    hintFor = 14;
  if (!touch) {
    hint = root.addChild(scope.use(new DisplayObjectContainer()));
    const panel = hint.addChild(scope.use(new Sprite())).graphics;
    const keys = await kit.label(hint, english?'W/S Gas & brake   A/D Steer   Shift Cruise   H Horn   C View   R Reset   Esc Pause':'W/S 油门与刹车   A/D 转向   Shift 定速   H 喇叭   C 视角   R 扶正   Esc 暂停   ·   手柄 RT/LT 左摇杆', {
      x: 13, y: 7, size: 15, color: PAPER, family: SANS });
    panel.beginFill(INK, 0.77).drawRoundRect(0, 0, keys.display.width + 26, 33, 8).endFill();
  }

  // ---- touch controls -------------------------------------------------------------------------------------------
  const touchParts = [];
  const driveControls = manifest ? [manifest] : [];
  let recover = null, wheel, throttle, brake, horn, camera;
  const steerLength = 188, steerPad = 39, pedalHeight = 126, brakeWidth = 96, throttleWidth = 110, pedalGap = 12;
  if (touch) {
    // Steering: a wide slider on the left, from full left to full right; it springs back to the middle.
    const length = steerLength;
    wheel = root.addChild(scope.use(new DisplayObjectContainer()));
    const track = wheel.addChild(scope.use(new Sprite())),
      knob = wheel.addChild(scope.use(new Sprite()));
    track.touchEnabled = true;
    track.hitArea = { x: -steerPad, y: -58, width: length + 2 * steerPad, height: 108 };
    const steer = kit.own(
      createRangeControl({
        input: game.pointer,
        target: track,
        length,
        min: -1,
        max: 1,
        step: 0.01,
        value: 0,
        onChange: (value) => {
          controls.steer = -value;
          paintWheel();
        },
        onDragChange: (dragging) => {
          if (!dragging) steer.setValue(0);
          paintWheel();
        }
      })
    );
    driveControls.push(steer);
    if (keyboard) {
      kit.own(keyboard.registerTarget({ id: 'hud-steer', target: track }));
      kit.own(createControlKeys({ keyboard, target: track, kind: 'range', control: steer, page: 25 }));
    }
    // The wheel itself rotates under the thumb. Keep the pressure track static while dragging.
    const trackInk = track.graphics, knobInk = knob.graphics;
    trackInk.smoothing = knobInk.smoothing = 0.8;
    trackInk.beginFill(INK, 0.001).drawRect(-steerPad, -58, length + 2 * steerPad, 108).endFill();
    trackInk.lineStyle(1.6, SAFFRON, 0.65).beginFill(INK, 0.72).drawRoundRect(-35, -34, length + 70, 68, 68).endFill().lineStyle(0);
    for (let i = 0; i <= 16; i++) {
      const x = i / 16 * length, h = i % 4 === 0 ? 10 : 5;
      trackInk.lineStyle(1.6, PAPER, i % 4 === 0 ? 0.74 : 0.36).moveTo(x, -h).lineTo(x, h).lineStyle(0);
    }
    for (const [side, sign] of [[-22, 1], [length + 22, -1]]) {
      trackInk.lineStyle(2.8, SAFFRON).moveTo(side + 8 * sign, -8).lineTo(side, 0).lineTo(side + 8 * sign, 8).lineStyle(0);
    }
    knobInk.lineStyle(2, INK).beginRadialGradientFill(-8, -12, 55, stops([0, 0xffe8bd], [1, 0xeaa959])).drawCircle(0, 0, 37).endFill().lineStyle(0);
    glyph(knobInk, 'wheel', 0, 0, INK, 1.4);
    function paintWheel() {
      knob.x = steer.fraction * length;
      knob.rotation = steer.value * 91;
      knob.alpha = steer.dragging ? 1 : 0.94;
    }
    paintWheel();
    for (const right of [false,true]) {
      const text=english?(right?'Right':'Left'):(right?'向右':'向左');
      await kit.label(track,text,{x:right?length-50:0,y:-29,width:50,size:14,align:'center',color:PAPER,family:SANS});
    }
    touchParts.push({ id: 'hud-steer', name: english ? 'Steering' : '方向 Steering', target: track, role: 'slider', range: () => ({ min: -1, max: 1, now: steer.value }) });

    // Pedals and buttons on the right, sized for thumbs.
    const pedal = async (x, y, w, h, text, sub, colour, onHold, name) => {
      const holder = root.addChild(scope.use(new DisplayObjectContainer())),
        face = holder.addChild(scope.use(new Sprite()));
      holder.x = x;
      holder.y = y;
      face.touchEnabled = true;
      face.hitArea = { x: 0, y: 0, width: w, height: h };
      await kit.label(holder, english?sub:text, { x: 0, y: h / 2 - 24, size: english?17:23, color: PAPER, weight: 700, align: 'center', width: w });
      await kit.label(holder, name==="throttle"?(english?"↑ Cruise":"↑ 上滑定速"):(english?"Hold to reverse":"停稳倒车"), { x: 0, y: h / 2 + 5, size: 14, color: 0xe7ddc3, family: SANS, align: 'center', width: w });
      let finger, startY;
      const action = kit.own(createActionControl({ input: game.pointer, target: face, onPressChange: down => {
        onHold(down);
        if (!down && name === 'throttle') {
          finger = undefined;
          controls.holdSpeed = false;
        }
        paint();
      }}));
      if (name === 'throttle') {
        kit.own(face.on(game.pointer.events.begin, ({ payload }) => {
          if (finger !== undefined) return;
          finger = payload.session;
          startY = payload.globalY;
        }));
        kit.own(face.on(game.pointer.events.move, ({ payload }) => {
          if (finger !== payload.session || !action.pressed) return;
          const rise = (startY - payload.globalY) * game.screen.scale;
          if (!controls.holdSpeed && rise >= 22) controls.holdSpeed = true;
          else if (controls.holdSpeed && rise < 9) controls.holdSpeed = false;
        }));
      }
      driveControls.push(action);
      function paint() {
        const g = face.graphics;
        g.clear();
        const down = action.pressed;
        g.smoothing = 0.8;
        g.beginFill(INK, 0.001).drawRect(0, 0, w, h).endFill();
        g.lineStyle(2, down ? PAPER : colour, 0.94).beginLinearGradientFill(0, 0, 0, h,
          stops([0, down ? (name === 'brake' ? 0xb44328 : 0x197069) : 0x204a43, 0.93], [1, INK, 0.87]))
          .drawRoundRect(2, 2, w - 4, h - 4, 28).endFill().lineStyle(0);
        for (let i = -2; i <= 2; i++) {
          const x = w / 2 + i * 12;
          g.lineStyle(3.5, down ? PAPER : colour, down ? 1 : 0.7).moveTo(x - 3, h - 9).lineTo(x + 2, h - 14).lineStyle(0);
        }
        if (name === 'throttle') {
          for (const y of [16, 25]) g.lineStyle(2.7, down ? PAPER : colour).moveTo(w / 2 - 11, y + 5).lineTo(w / 2, y - 1).lineTo(w / 2 + 11, y + 5).lineStyle(0);
        } else g.beginFill(down ? PAPER : colour).drawRoundRect(w / 2 - 14, 13, 28, 4, 4).endFill();
      }
      paint();
      let release;
      kit.own({ dispose: () => clearTimeout(release) });
      touchParts.push({ id: `hud-${name}`, name: english ? sub : `${text} ${sub}`, target: face, role: 'button', press: () => {
        clearTimeout(release);
        action.press();
        release = setTimeout(() => action.release(), 300);
      } });
      return { holder, action };
    };
    throttle = await pedal(0, 0, throttleWidth, pedalHeight, '油门', 'Throttle', TURQUOISE, (down) => (controls.throttle = down ? 1 : 0), 'throttle');
    brake = await pedal(0, 0, brakeWidth, 93, '刹车', 'Brake', FLAG_RED, (down) => (controls.brake = down ? 1 : 0), 'brake');
    const small = async (x, y, text, sub, icon, onActivate) => {
      const made = await kit.button({ x, y, width: CONTROL, height: CONTROL, text, sub, icon, onActivate, name: english ? sub : `${text} ${sub}`, container: root, small: true });
      driveControls.push(made.action);
      return made;
    };
    horn = await small(0, 0, '喇叭', 'Horn', 'horn', onHorn);
    camera = await small(0, 0, '视角', 'View', 'view', onCamera);
    recover = await small(0, 0, '扶正', 'Recover', 'recover', onRecover);
    recover.root.visible = false;
  }

  const ticket = await createHaulPanel({ root, scope, kit, semantics, parent: HUD_SEMANTICS, english, touch, bitmap, onChoose });

  // The semantic nodes of what the HUD shows: the place, the tea, the speed and the subtitle.
  const status = { place: '', tea: '', speed: 0, road: '', order: '', next: '' };
  kit.own(semantics.add({ id: 'hud-status', parent: HUD_SEMANTICS, role: 'status', describe: () => ({ name: english ? `${status.place}. Tea ${status.tea}. ${status.order}. ${status.speed} km/h. ${status.road}. ${lastLine}` : `${status.place}。茶 ${status.tea}。${status.order}。时速 ${status.speed} 公里。${status.road}。${lastLine}`, bounds: semanticBoundsOf(route) }) }));
  for (const part of touchParts)
    kit.own(
      semantics.add({
        id: part.id,
        parent: HUD_SEMANTICS,
        role: part.role,
        onActivate: part.press,
        describe: () => ({ name: part.name, bounds: semanticBoundsOf(part.target), ...(part.range ? { range: part.range() } : {}) })
      })
    );

  let lastKmh = -1,
    lastTea = '',
    lastOdo = '',
    lastGoal = '',
    lastClock = '',
    lastGear = '',
    lastStreak = -1,
    lastS = -1;
  function layout(screen) {
    const { safe, scale } = screen,
      f = controlScale(screen), margin = 12 / scale,
      left = safe.x + margin, right = safe.x + safe.width - margin,
      top = safe.y + margin, bottom = safe.y + safe.height - margin,
      middle = (left + right) / 2,
      size = (node, x, y, sx = f, sy = sx) => {
        node.x = x; node.y = y; node.scaleX = sx; node.scaleY = sy;
      };
    size(routeHolder, left, top);
    size(ticket.box, left, top);
    size(pause.root, right - CONTROL * f, top);
    const free = (right - left) / f, narrowTop = free < 598;
    relayPanel.y = narrowTop ? 34 : 91;
    size(teaHolder, narrowTop ? right - teaWidth * f : right - (CONTROL + teaWidth + 11) * f,
      narrowTop ? top + 98 * f : top);
    if (touch) {
      // In a narrow portrait window keep the steering and pedal touch areas on separate rows.
      const steeringBox = steerLength + 2 * steerPad, pedals = brakeWidth + pedalGap + throttleWidth,
        stack = free < steeringBox + pedals + 12;
      size(wheel, left + steerPad * f, bottom - (stack ? 200 : 50) * f);
      size(throttle.holder, right - throttleWidth * f, bottom - pedalHeight * f);
      size(brake.holder, right - pedals * f, bottom - 93 * f);
      const accessoriesY = bottom - (pedalHeight + pedalGap + CONTROL) * f;
      size(camera.root, right - (CONTROL + 10) * f, accessoriesY);
      size(horn.root, right - (CONTROL * 2 + pedalGap + 10) * f, accessoriesY);
      // Place the instruments over the steering thumb. The rear wheels stay visible even on a 21:9 phone.
      size(gauge, left + steeringBox * 0.5 * f, wheel.y - 82 * f);
      size(recover.root, middle - CONTROL * f / 2, bottom - (stack ? 390 : 210) * f);
    } else {
      size(gauge, right - 98 * f, bottom - 96 * f, f * 0.9);
      const hintScale = Math.min(f, (right - left - 195 * f) / Math.max(1, hint.getBounds().width));
      hint.visible = hintScale > f * 0.65;
      if (hint.visible) size(hint, left, bottom - hint.getBounds().height * hintScale, hintScale);
    }
    // Speech lives above the road, clear of the lead truck, the dial and the driver's thumbs.
    const gap = free - 598, fits = gap > subtitleWidth * 0.7;
    const textX = fits ? left + (268 + gap / 2) * f : middle;
    const textY = top + (fits ? 7 : narrowTop ? 225 : 128) * f;
    const subtitleScale = Math.min(f, (fits ? gap * f : right - left) / subtitleWidth);
    size(subtitle, textX, textY, subtitleScale);
  }
  const drive = kit.own(driveGate(root, driveControls, controls));
  kit.onScreenChange(layout);
  return {
    root,
    say,
    async setPlace(name, nextName, nextDistance) {
      const distance = nextDistance >= 1000 ? `${(nextDistance / 1000).toFixed(1)} km` : `${Math.round(nextDistance)} m`;
      if (name !== status.place) {
        status.place = name;
        await place.set(name);
      }
      const label = nextName ? `${nextName} · ${distance}` : '';
      if (status.next !== label) {
        status.next = label;
        await next.set(label);
      }
    },
    setUpset(on) {
      if (recover && recover.root.visible !== on) {
        recover.root.visible = on;
        layout(game.screen);
      }
    },
    update(seconds, { s, kmh, cargo, capacity, odometerKm, drive, order, pace, relay, haul }) {
      showRelay(relay);
      routeHolder.visible = !ticket.draw(haul, s, order?.timeLeft > 0);
      const indicator = drive?.gear ?? 'N';
      if (indicator !== lastGear) gear.text = lastGear = indicator;
      const road = pace ? (english ? 'Cruise ' : '定速 ') + pace : surfaceNotice(drive, english);
      if (status.road !== road) {
        status.road = road;
        void roadContext.set(road);
      }
      band.visible=!!order?.onTrail;
      const state = trailPace(band.visible, kmh);
      if (lampState !== state) {
        lampState = state;
        paintPaceLamp(lamp.graphics, state);
      }
      const orderName = touch&&hintFor>0&&s<95?(english?'Tap for jobs & tyres':'点货单换货、换胎'):english&&order?'Cargo  ·  '+order.condition+'%':order ? `${order.tag}  ·  完好 ${order.condition}%` : english ? 'Manifest' : '货单  ·  Manifest';
      if (orderName !== status.order) {
        status.order = orderName;
        void orderLabel.set(orderName);
      }
      const clock = remainingClock(order?.timeLeft);
      if (clock !== lastClock) timer.text = lastClock = clock;
      let goal = order?.goal ? order.goal + ' km/h' : '';
      if (english && goal) goal = goal.replace(/^\S+/, key => goals[key] ?? key);
      if (goal !== lastGoal) {
        lastGoal = goal;
        orderGoal.visible = Boolean(goal);
        if (goal) void goalLabel.set(goal);
      }
      const streak = Math.round(Math.max(0, Math.min(1, order?.streak ?? 0)) * 100);
      if (streak !== lastStreak) {
        lastStreak = streak;
        progress.scaleX = streak / 100;
      }
      const k = Math.round(kmh);
      if (k !== lastKmh) {
        lastKmh = k;
        status.speed = k;
        speed.text = String(k);
        paintDial(kmh);
      }
      const t = `${cargo}/${capacity}`;
      if (t !== lastTea) {
        lastTea = t;
        status.tea = t;
        tea.text = t;
      }
      const o = touch ? '' : `${odometerKm.toFixed(2)} km`;
      if (o !== lastOdo) {
        lastOdo = o;
        odometer.text = o;
      }
      if (lastS < 0 || Math.abs(s - lastS) > 2) {
        lastS = s;
        paintRoute(s);
      }
      if (subtitleFor > 0) {
        subtitleFor -= seconds;
        if (subtitleFor <= 0) subtitleTween = animate(game.engine, scope, subtitle).to({ alpha: 0 }, 0.6).start();
      }
      if (touch && hintFor>0) hintFor-=seconds;
      if (hint && hintFor > 0) {
        hintFor -= seconds;
        if (hintFor <= 0) animate(game.engine, scope, hint).to({ alpha: 0 }, 1).start();
      }
    },
    set visible(on) {
      root.visible = on;
    },
    setDriving(on) {
      drive.setDriving(on);
      if (!on) {
        ticket.draw(null);
        routeHolder.visible = true;
      }
    },
    focusFirst: () => pause.focus()
  };
}

// The dashboard can be reattached while the manifest or pause screen owns
// input. Remember that choice, but never carry a pedal or cruise over a swap.
export function driveGate(root, actions, controls) {
  let attached = true, driving = true;
  function sync() {
    const enabled = attached && driving;
    for (const action of actions) action.setEnabled(enabled);
    if (!enabled) {
      controls.steer = controls.throttle = controls.brake = 0;
      controls.holdSpeed = false;
    }
  }
  const dispose = observeDisplay(root, {
    removedFromStage() { attached = false; sync(); },
    addedToStage() { attached = true; sync(); }
  });
  return { dispose, setDriving(on) { driving = on; sync(); } };
}
