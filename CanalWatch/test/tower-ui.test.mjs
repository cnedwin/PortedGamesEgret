import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { TOWERS, TOWER_KINDS, REFUND } from '../src/sim/data.mjs';
import { planCanalLayout } from '../src/native-layout.mjs';
import { TOWER_INK, crestWidth, drawCrest } from '../src/tower-insignia.mjs';

const { Sprite } = await import('@egret/engine');
const { buildPicker } = await import('../src/native-field-ui.mjs');
const { setLanguage, t } = await import('../src/i18n.mjs');

test('each tower crest fits the reserved native slot at portrait and landscape sizes', () => {
  assert.deepEqual(Object.keys(TOWER_INK),TOWER_KINDS);
  assert.equal(new Set(TOWER_KINDS.map(kind=>TOWER_INK[kind].light)).size,4);
  for (const [w,h] of [[245,72],[179,80],[222,127]]) {
    const size=crestWidth(w,h);
    for (const kind of TOWER_KINDS) {
      const art = new Sprite();
      try {
        drawCrest(art.graphics,kind,10+size/2,h/2,size);
        const box=art.getBounds();
        assert.ok(box.x>=10 && box.y>=5 && box.x+box.width<=10+size && box.y+box.height<=h-5,kind);
        assert.ok(box.width>size*.8 && box.height>size*.8,kind);
      } finally { art.dispose(); }
    }
  }
});

for (const lang of ['zh','en']) test(lang+' tower sheets keep full labels, tap targets and current prices', () => {
  setLanguage(lang);
  for (const [width,height,cssHeight] of [[540,1170,852],[540,973,775],[1474,680,393],[1207,680,320],[1600,680,320]]) {
    const layout=planCanalLayout({width,height,cssHeight}), app={three:true,world:{silver:300}};
    const picker={plot:5,previewKind:'crossbow',stats:''}, position={x:width/2,y:height/2};
    const actions={choose:(kind,event)=>{assert.equal(event.source,'touch');picker.previewKind=kind;}};
    const open=()=>buildPicker({layout,app,picker,position,actions});
    const {description,bind}=open();
    const selected=new Set();
    for (const kind of TOWER_KINDS) {
      const name='kind-'+kind, levels=TOWERS[kind].levels;
      const card=description.root.children.find(p=>p.name===name);
      assert.equal(card.role,'button');
      assert.ok(card.height*cssHeight/height>=44);
      assert.ok(card.children.every(c=>c.x>=crestWidth(card.width,card.height)+11 && c.x+c.width<=card.width));
      assert.ok(bind[name].label().includes(t(kind)) && bind[name].label().includes(t(kind+'Note')));
      bind[name].tap(null,{source:'touch'});
      selected.add(bind[name].color());
      assert.equal(bind['build-confirm'].text(),t('confirmBuild',{cost:levels[0].cost}));
      picker.tower={kind,level:1,paid:levels[0].cost+levels[1].cost};
      const upgrade=open(), get=k=>upgrade.description.root.children.find(p=>p.name===k);
      assert.equal(get('picker-crest').semantic,false);
      assert.equal(upgrade.bind['picker-heading'].color(),TOWER_INK[kind].light);
      for (const [key,words] of [['upgrade',t('upgradeFor',{n:3,cost:levels[2].cost})],
        ['sell',t('sellFor',{n:Math.floor(picker.tower.paid*REFUND)})]]) {
        const action=upgrade.bind[key];
        assert.equal((action.label??action.text)(),words);
        assert.ok(get(key).height*cssHeight/height>=44);
        if(lang==='en') {
          const joined=get(key).children.map(c=>upgrade.bind[c.name].text()).join(' ');
          assert.equal(joined,words.replace(',',''));
        }
      }
    }
    assert.equal(selected.size,4);
    app.three=false;
    assert.ok(!open().description.root.children.some(p=>p.name==='picker-crest'));
  }
});

test('tower hit area covers every solid model through zoom, without expanding empty plots', async () => {
  const { buildModel } = await import('../src/river/models.mjs');
  const { createLens } = await import('../src/river/lens.mjs');
  const { createOrthographicCamera3D } = await import('@egret/engine/world3d');
  const { towerHit, plateDrop, markScale } = await import('../src/tower-hit.mjs');
  const lens=createLens(createOrthographicCamera3D({near:1,far:5300}));
  const tower={plot:6,x:510,y:260};
  assert.equal(towerHit(null,[tower],'portrait',260,450),null);
  for (const [width,height] of [[540,973],[1474,680]]) {
    const {river:field,mode}=planCanalLayout({width,height});
    lens.resize({width,height,field});
    for(const zoom of [1,1.8,2.79,3.5]){
      lens.zoomAt(zoom/lens.zoom);
      const foot=lens.project(tower.x,tower.y);
      const hit=(x,y)=>towerHit(lens,[null,tower],mode,x,y);
      for(const kind of TOWER_KINDS) for(let level=0;level<3;level++) {
        Object.assign(tower,{kind,level});
        const mesh=buildModel(kind,level);
        try {
          const vertices=mesh.attributes.get('position').data;
          for(let v=0;v<vertices.length;v+=3) {
            const p=lens.project(tower.x+vertices[v],tower.y+vertices[v+2],vertices[v+1]);
            assert.equal(hit(p.x,p.y),'plot-6',kind);
          }
        } finally { mesh.dispose(); }
      }
      assert.equal(hit(foot.x,foot.y+plateDrop(lens,markScale(mode))),'plot-6');
      assert.equal(hit(foot.x+40*lens.scale,foot.y),null);
      assert.equal(towerHit(lens,[null],mode,foot.x,foot.y),null);
      const nearer={...tower,plot:7,...lens.unproject(foot.x,foot.y+8)};
      for (const order of [[nearer,tower],[tower,nearer]])
        assert.equal(towerHit(lens,order,mode,foot.x,foot.y),'plot-7');
    }
  }
});
