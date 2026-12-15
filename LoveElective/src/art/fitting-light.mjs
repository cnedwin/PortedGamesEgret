import { ellipse, star } from './draw.mjs';

// Local coordinates are centred on the actor's planted feet. Keep this on
// the preview layer, never in the walking mesh or the dialogue illustrations.
export function makeFittingLight(stage, group, x, feet) {
  const light = stage.pic(group);
  light.node.x = x - 301;
  light.node.y = feet - 675;
  const art = stage.canvas(602, 744, 1.45, g => {
    g.translate(301, 675);
    const glow = g.createRadialGradient(0, -266, 28, 0, -266, 300);
    glow.addColorStop(0, '#fff3dcf0');
    glow.addColorStop(.61, '#fff5e3bb');
    glow.addColorStop(1, '#fff7ed00');
    g.save();
    g.scale(1, 1.38);
    g.fillStyle = glow;
    g.fillRect(-301, -510, 602, 584);
    g.restore();
    g.lineWidth = 1.2;
    g.strokeStyle = '#ffdfadbb';
    g.beginPath();
    g.ellipse(0, -315, 188, 260, -.29, 0, Math.PI * 2);
    g.stroke();
    for (const [x,y,s] of [[-154,-493,8],[180,-201,6],[125,-540,5],[-190,-311,4]]) {
      g.fillStyle = '#fff6d8';
      g.fill(star(x,y,s,s*.25,4));
    }
    const rim = g.createLinearGradient(-196, 0, 196, 0);
    for (const [i,c] of ['#725558','#ecc8a1','#ffe9ce','#cb9b73','#755963'].entries()) rim.addColorStop(i/4,c);
    g.shadowColor = '#200d37a1'; g.shadowBlur = 24; g.shadowOffsetY = 9;
    g.fillStyle = rim;
    g.fill(ellipse(0, 14, 196, 33));
    g.shadowColor = 'transparent'; g.shadowOffsetY = 0;
    const silk = g.createLinearGradient(0,-32,0,39);
    silk.addColorStop(0,'#d6bdb8'); silk.addColorStop(1,'#fff3e2');
    g.fillStyle = silk;
    g.fill(ellipse(0, 2, 196, 33));
    g.strokeStyle = '#fff5cf'; g.lineWidth = 2;
    g.stroke(ellipse(0, 2, 195, 32));
    g.strokeStyle = rim; g.lineWidth = 1;
    g.stroke(ellipse(0, 2, 177, 26));
  });
  light.show(art, art.res, 'atelier:light');
  return light;
}
