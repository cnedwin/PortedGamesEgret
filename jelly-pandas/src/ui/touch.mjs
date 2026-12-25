// The visible mobile controls use engine contacts and control state; the scene's
// separate camera drag is handled by input.mjs through the overlay passthrough.
import { Sprite, DisplayObjectContainer } from '@egret/engine';
import { createActionControl, createMovementControl } from '@egret/engine/ui';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { RUN } from '../data.mjs';

const ACTIONS = ['jump', 'slam', 'roll', 'pause'];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// Native touch sizes are CSS pixels, while HUD positions are stage units.
// Share the same strip after every safe-area change, including split views.
export function controlStrip(screen) {
  const safe=screen.safe, scale=screen.scale, width=safe.width*scale, height=safe.height*scale;
  const short=width>height && height<=430, narrow=Math.min(width,height);
  const pocket=width>height&&(height<287||width<560);
  const size=pocket?46:clamp(narrow*.13,48,64), pad=pocket?58:short?clamp(narrow*.20,70,86):clamp(narrow*.24,86,110);
  const gap=clamp(narrow*.02,6,12);
  // Leave space for a full build (six toys and six charms), even if a tiny
  // logical width forces the HUD chips onto two lines.
  const chipSize=safe.width<560?25:28, columns=Math.max(1,Math.floor((safe.width-16)/chipSize));
  const gearRows=Math.ceil((RUN.toySlots+RUN.charmSlots)/columns);
  const bottom=pocket?Math.max(23,(4+gearRows*chipSize*.62)*scale+3):Math.max(short?42:52,(8+gearRows*chipSize)*scale+4);
  return {safe,scale,width,height,pocket,size,pad,gap,bottom,
    left:(pocket?6:12)+pad, right:width-12-3*size-2*gap};
}

/** Fixed-circle geometry is local to its display; its visual radius is also the input radius. */
function stickGeometry(box) {
  const radius = box ? Math.min(box.width, box.height) * 0.31 : 32;
  return {
    radius, deadZone: radius * 0.12,
    center: box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: 0, y: 0 },
  };
}

/**
 * Bind native fixed-centre movement and pointer activation policies to game input.
 * Only the gameplay-specific cancel-vs-release of a charged action needs its own terminal bookkeeping.
 */
export function bindNativeTouchControls({ pointer, stick, actions, onMovement, onAction, scale = 1 }, input) {
  const disposables = [], held = new Map(), controls = new Map();
  let active = false, tapScale = scale, paintedValue, paintedPressed;
  const own = cleanup => (disposables.push(cleanup), cleanup);
  function movePaint(value, pressed) {
    input.touchMovement(value.x, value.y);
    if (value.x === paintedValue?.x && value.y === paintedValue?.y && pressed === paintedPressed) return;
    paintedValue = value; paintedPressed = pressed;
    onMovement?.(value, pressed);
  }
  const movement = createMovementControl({
    input: pointer, target: stick, ...stickGeometry(stick.hitArea),
    onMovement(value) { movePaint(value, movement.active); },
  });
  own(() => movement.dispose());
  // A down exactly at the centre and its release do not change the direction;
  // repaint the held ring from the engine's active state, without a second contact owner.
  const syncStick = () => movePaint(movement.value, movement.active);
  own(stick.on(pointer.events.begin, syncStick));

  function makeAction(key) {
    return createActionControl({
      input: pointer, target: actions[key],
      ...(key === 'pause' ? { activation: 'tap', tapTolerance: 12 / tapScale } : {}),
      onPressChange(pressed) {
        if (key !== 'pause') input.touchAction(key, pressed);
        onAction?.(key, pressed);
      },
      onActivate() {
        if (key === 'pause' && active) input.onCommand?.('menu');
      },
    });
  }
  for (const key of ACTIONS) {
    const target = actions[key];
    // Preserve the game's primary-mouse policy. Only held gameplay actions
    // need a session to distinguish a cancelled jump charge from a release.
    own(target.on(pointer.events.begin, event => {
      if (!active || held.has(key)) return;
      const contact = event.payload;
      if (contact.session.pointerType === 'mouse' && !(contact.buttons & 1)) {
        event.stopImmediatePropagation();
        return;
      }
      if (key !== 'pause') held.set(key, contact.session);
    }));
    controls.set(key, makeAction(key));
    own(() => controls.get(key).dispose());
  }
  own(pointer.observe(notification => {
    if (notification.kind !== 'cancel' && notification.kind !== 'end') return;
    syncStick();
    const session = notification.contact.session;
    for (const [key, owner] of held) {
      if (owner !== session) continue;
      held.delete(key);
      if (notification.kind === 'cancel' || notification.delivered === false) input.cancelTouchAction(key);
    }
  }));
  function enable(next) {
    active = next;
    movement.setEnabled(next);
    stick.touchEnabled = next;
    for (const [key, control] of controls) {
      control.setEnabled(next);
      actions[key].touchEnabled = next;
    }
    if (!next) {
      held.clear();
      syncStick();
    }
  }
  const reset = () => {
    if (!active) return;
    enable(false); enable(true); // A resumed control requires an entirely new down.
  };
  own(input.bindTouchReset(reset));
  enable(false);
  return {
    setActive(next) { next = !!next; if (active !== next) enable(next); },
    layout(nextScale = tapScale) {
      movement.setGeometry(stickGeometry(stick.hitArea));
      syncStick();
      // This engine's tap tolerance uses stage units. The circle art uses CSS
      // equivalents, so recreate only the stateless Pause action if the scale
      // changes; its old held contact is retired, and 12 CSS pixels stay 12.
      if (nextScale !== tapScale) {
        controls.get('pause').dispose();
        tapScale = nextScale;
        const pause = makeAction('pause'); pause.setEnabled(active);
        controls.set('pause', pause);
      }
    },
    // A semantic button action uses the same native scripted activation state.
    activate(key) {
      const control = controls.get(key);
      if (!active || !control || control.pressed) return;
      control.press(); control.release();
    },
    dispose() {
      enable(false);
      for (const cleanup of disposables.reverse()) cleanup();
    },
  };
}

/** Mobile control art in the native overlay; dimensions and offsets stay in CSS-pixel equivalents. */
export async function createTouchUi({ game, root, semantics, t, onChanged = () => {}, scope = game.scope }, input) {
  const pointer = game.pointer, own = node => scope.use(node);
  const stickHolder = root.addChild(own(new DisplayObjectContainer()));
  const stick = stickHolder.addChild(own(new Sprite()));
  const thumb = stickHolder.addChild(own(new Sprite()));
  const actions = {}, holders = {}, labels = {}, semanticHandles = [];
  let bump=false,perfect=false;
  let active = false, current = { x: 0, y: 0 }, stickPressed = false;
  const pressed = Object.fromEntries(ACTIONS.map(key=>[key,false]));
  root.visible = false;
  const makeLabel = async (key, holder) => {
    const label = await game.createLabel({
      scope, text: t(key), fontSize: 13, fontWeight: 700, color: 0xfff6e4,
      fontFamily: 'Arial',
    });
    holder.addChild(label.display);
    await label.ready;
    return label;
  };
  for (const key of ACTIONS) {
    const holder = root.addChild(own(new DisplayObjectContainer()));
    holders[key] = holder;
    actions[key] = holder.addChild(own(new Sprite()));
    labels[key] = await makeLabel(key,holder);
  }
  // Prepare both labels once. Ground/air transitions must not race asynchronous
  // font uploads or replace the control owning the active contact.
  const ground=await makeLabel('trickBump',holders.slam);
  ground.display.visible=false;
  // The stick's ring is fixed. Button outlines change only on repaint.
  const controlBounds = new Map();
  function boundsOf(node) {
    if (!controlBounds.has(node)) controlBounds.set(node, semanticBoundsOf(node));
    return controlBounds.get(node);
  }
  let ringWidth,ringPressed;
  function paintStick() {
    const box = stick.hitArea;
    if (!box) return;
    const w = box.width, radius = w * 0.31;
    // A drag only translates the thumb. Retain both native circle meshes.
    if (ringWidth !== w || ringPressed !== stickPressed) {
      stick.graphics.clear().lineStyle(2, stickPressed ? 0xffe29d : 0xaafde4, 0.87)
        .beginFill(stickPressed ? 0x374785 : 0x382455, 0.74).drawCircle(w/2,w/2,w/2-2).endFill();
      ringPressed = stickPressed;
    }
    if (ringWidth !== w) {
      thumb.graphics.clear().lineStyle(2,0xfff4c3,1).beginFill(0x17beae)
        .drawCircle(0,0,w*.195).endFill();
      ringWidth = w;
    }
    thumb.x = w/2 + current.x * radius; thumb.y = w/2 + current.y * radius;
  }
  function paintAction(key) {
    const face = actions[key], box = face.hitArea;
    if (!box) return;
    controlBounds.delete(face);
    const accent = {jump:0xffea9f,slam:0xffcfff,roll:0xa5ffff,pause:0xffda86}[key];
    const [bright,dark] = {jump:[0xff783d,0xd62148],slam:[0xc769d6,0x67278d],roll:[0x18bfb6,0x00638a],pause:[0x6f4fa2,0x311d59]}[key];
    const r=box.width/2,v=box.height/2,hot=key==='jump'&&perfect;
    const g=face.graphics.clear().lineStyle(hot?3:2,pressed[key]?0xffffff:accent,.98)
      .beginLinearGradientFill(0,0,0,box.height,[
        {offset:0,color:hot?0x39e6b4:pressed[key]?dark:bright,alpha:.93},
        {offset:1,color:hot?0x0b798b:pressed[key]?bright:dark,alpha:.97}
      ]);
    if (key === 'pause') g.drawRoundRect(1,1,box.width-2,box.height-2,24,24);
    else g.drawCircle(r,r,r-2);
    g.endFill().lineStyle();
    if(key!=='pause'){
      g.beginFill(0xffffff,pressed[key]?.18:.59).drawRoundRect(.63*r,.26*r,.66*r,.1*r,3).endFill();
      if(hot)g.beginFill(0xffe66c).drawCircle(r,5,4).endFill();
    }
    const position=label=>{
      label.scaleX=label.scaleY=1;
      const k=Math.min(1,(box.width-8)/Math.max(1,label.width));
      label.scaleX=label.scaleY=k;
      label.x=(box.width-label.width)/2;
      label.y=v-label.height/2+(pressed[key]?2:0);
    };
    position(labels[key].display);
    if(key==='slam'){
      position(ground.display);
      ground.display.visible=bump;labels.slam.display.visible=!bump;
    }
  }
  const native = bindNativeTouchControls({
    pointer, stick, actions, scale: game.screen.scale,
    onMovement(value, held) { current = value; stickPressed = held; paintStick(); },
    onAction(key, held) { pressed[key] = held; paintAction(key); },
  }, input);

  if (semantics) {
    semanticHandles.push(semantics.add({
      id: 'touch-controls', role: 'group',
      describe: () => ({ hidden: !active, bounds: { x: 0, y: 0, width: game.screen.width, height: game.screen.height } }),
    }));
    semanticHandles.push(semantics.add({
      id: 'touch-move', parent: 'touch-controls', role: 'group',
      describe: () => ({ name: t('touchMove'), bounds: boundsOf(stick) }),
    }));
    for (const key of ACTIONS) {
      semanticHandles.push(semantics.add({
        id: 'touch-'+key, parent:'touch-controls', role:'button',
        describe: () => ({ name:t(key==='slam'&&bump?'trickBump':key), bounds:boundsOf(actions[key]), disabled:!active }),
        onActivate: () => native.activate(key),
      }));
    }
  }
  function layout(screen = game.screen) {
    controlBounds.clear();
    const {safe,scale,width,height,pocket,size,pad,gap,bottom}=controlStrip(screen);
    root.x=safe.x; root.y=safe.y; root.scaleX=root.scaleY=1/scale;
    stickHolder.x=pocket?6:12; stickHolder.y=height-bottom-pad;
    stick.hitArea={x:0,y:0,width:pad,height:pad};
    for (const [i,key] of ACTIONS.slice(0,3).entries()) {
      holders[key].x=width-12-(3-i)*size-(2-i)*gap; holders[key].y=height-bottom-size;
      actions[key].hitArea={x:0,y:0,width:size,height:size};
    }
    holders.pause.x=pocket?5:12; holders.pause.y=pocket?4:42;
    actions.pause.hitArea={x:0,y:0,width:pocket?46:54,height:45};
    native.layout(scale);
    paintStick(); for (const key of ACTIONS) paintAction(key); onChanged();
  }
  async function refreshLanguage() {
    stick.name=t('touchMove');
    for (const key of ACTIONS) {
      actions[key].name=t(key);
      labels[key].text=t(key);
    }
    ground.text=t('trickBump')==='Belly bump'?'Bump':t('trickBump');
    await Promise.all([ground.ready,...ACTIONS.map(key=>labels[key].ready)]);
    for (const key of ACTIONS) paintAction(key); onChanged();
  }
  layout(); await refreshLanguage();
  return {
    setActive(next) {
      next=!!next; if (active===next) return;
      active=next; root.visible=active; native.setActive(active); onChanged();
    },
    layout, refreshLanguage,
    update(panda){
      if(!active||!panda)return;
      if(bump!==panda.grounded){
        bump=panda.grounded;actions.slam.name=t(bump?'trickBump':'slam');
        paintAction('slam');onChanged();
      }
      const available=panda.rebound>0;
      // The perfect-jump rim grows by one pixel, changing accessible bounds.
      if(available!==perfect){perfect=available;paintAction('jump');onChanged();}
    },
    dispose() {
      active=false; root.visible=false;
      native.dispose();ground.dispose();
      for (const handle of semanticHandles.reverse()) handle.remove();
      for (const label of Object.values(labels)) label.dispose();
    },
  };
}
