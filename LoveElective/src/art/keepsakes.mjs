// Keepsakes are drawn at their final resolution. Each pair shares the same
// materials, but uses a different silhouette and the detail from that date.
import { ellipse, heart, rrect, star, stroke } from './draw.mjs';

const ink = '#493854', gold = '#f4bd66', ivory = '#fff9e9', rose = '#ec6379';
const disc = (x, y, r) => ellipse(x, y, r, r);
const rect = (x, y, w, h, r = 2) => rrect(x, y, w, h, r);
const path = p => typeof p === 'string' ? new Path2D(p) : p;

function gradient(g, y, height, ...stops) {
  const fill = g.createLinearGradient(0, y, height * .24, y + height);
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
  return fill;
}

function wash(g, shape, color, line, width = 2) {
  const p = path(shape);
  g.fillStyle = color;
  g.fill(p);
  if (line) stroke(g, p, line, width);
}

function edge(g, shape, color = ink, width = 2) {
  stroke(g, path(shape), color, width);
}

function turn(g, angle, fn) {
  g.save();
  g.translate(64, 64);
  g.rotate(angle);
  g.translate(-64, -64);
  fn();
  g.restore();
}

function paper(g, x, y, w, h, tint = '#ecd6c2', r = 5) {
  wash(g, rect(x + 1, y + 3, w, h, r), tint, ink, 2.3);
  wash(g, rect(x, y, w, h, r), gradient(g, y, h, '#ffffff', ivory, tint), ink, 2.1);
  edge(g, rect(x + 2.5, y + 2.5, w - 5, h - 5, r), '#ffffffac', 1.3);
}

function flash(g, x, y, size, color = '#ffd675') {
  wash(g, star(x, y, size, size * .28, 4), color, '#fff5d1', 1.1);
  wash(g, disc(x - size, y - size * .7, size * .15), color);
}

function seal(g, x, y, r, color) {
  wash(g, disc(x, y + 2, r), '#9e3b63', ink, 1.5);
  wash(g, disc(x, y, r), gradient(g, y - r, 2 * r, '#ffb589', color, '#c33c69'), '#a0395e', 1.6);
  edge(g, disc(x, y, r * .78), '#ffdfb5', 1.3);
  wash(g, heart(x, y - r * .06, r * .64), '#fff1cc');
}

function pass(g) {
  turn(g, .18, () => {
    paper(g, 32, 32, 76, 75, '#b3c6f5');
    wash(g, rect(35, 40, 70, 14), '#7896dd');
    edge(g, 'M43 83H98M43 91H87', '#95a9cf', 2.8);
  });
  turn(g, -.2, () => {
    wash(g, 'M45 14H56L69 39H56Z M85 14H74L57 41H68Z', '#485aa7', ink);
    edge(g, 'M49 17L62 39M81 17L66 39', '#c0d6ff', 1.8);
    paper(g, 17, 37, 86, 66, '#b6d5ff', 7);
    wash(g, rect(20, 40, 80, 17, 5), gradient(g, 36, 24, '#8ba6fa', '#344680'));
    edge(g, 'M22 60H98', '#ebae5f');
    wash(g, rect(53, 33, 17, 15, 4), gradient(g, 33, 12, ivory, '#d78044'), ink, 1.6);
    wash(g, rect(57, 37, 9, 4), '#754f50');
    wash(g, rect(25, 65, 26, 29, 3), '#7689c5');
    wash(g, 'M29 90V87H32V77H29L38 69L47 77H44V87H47V90Z', ivory);
    wash(g, rect(36, 79, 4, 9), '#6e80bc');
    edge(g, 'M57 69H93M57 76H73M57 90H74', '#7889b6', 3);
    edge(g, 'M54 95L77 84', rose, 2.7);
    seal(g, 91, 90, 15, rose);
  });
  flash(g, 100, 25, 9);
}

function leave(g) {
  turn(g, -.11, () => {
    wash(g, rect(23, 17, 76, 96, 9), gradient(g, 17, 92, '#869dea', '#35416d'), ink, 2.8);
    paper(g, 29, 24, 63, 80, '#f9dfc0', 3);
    wash(g, 'M44 31V19H53C53 6 69 6 69 19H77V31Z', gradient(g, 8, 22, ivory, gold, '#c47941'), ink, 1.8);
    wash(g, disc(61, 17, 3), ink);
    edge(g, 'M37 40H83M37 59H82M37 68H82M37 77H73', '#cfb796', 1.7);
    wash(g, rect(37, 45, 7, 7, 1), '#e0e8fc', '#626792', 1.3);
    edge(g, 'M38 47L41 51L48 43', rose, 2.3);
    edge(g, 'M54 48H79', '#6f80b3', 3);
    edge(g, 'M38 94Q52 79 50 90T63 88', '#655f93', 2.3);
    seal(g, 75, 83, 14, rose);
  });
  wash(g, 'M75 93L97 34Q101 27 107 32L110 36L87 97L74 108Z',
    gradient(g, 31, 65, '#927dbe', '#435084', '#34365d'), ink, 2.5);
  wash(g, 'M75 93L87 97L74 108Z M94 43L106 47L108 42L96 38Z', gold, ink, 1.5);
  edge(g, 'M101 51L86 89M109 45L105 62', ivory, 1.7);
  flash(g, 24, 28, 7);
}

function finish(g) {
  turn(g, -.17, () => {
    paper(g, 20, 19, 79, 91, '#ffd5ae', 3);
    wash(g, rect(26, 26, 67, 64), gradient(g, 25, 62, '#6bafe3', '#ffd3a0', '#f08964'), '#955172', 1.5);
    wash(g, disc(76, 42, 11), '#fff7cc');
    wash(g, 'M26 57L44 48L56 53L67 47L93 57V68H26Z', '#d07070');
    wash(g, 'M26 65H93V90H26Z', '#bc5b53');
    edge(g, 'M27 89L58 66L92 88M39 89L59 66L80 89', '#ffe5a9', 1.8);
    wash(g, 'M32 51Q42 34 50 48L65 55L77 53L84 60Q80 70 58 67L49 62L33 62Z',
      gradient(g, 37, 31, '#ffe3b0', '#ef6945'), ink);
    wash(g, 'M31 57L46 57Q73 67 84 58L84 64Q76 73 52 68L31 63Z', ivory, ink, 1.6);
    edge(g, 'M48 46L43 51M54 48L49 53M59 51L55 56', 'white', 2);
    wash(g, heart(38, 99, 6), rose);
    edge(g, 'M48 99H62', '#c37152', 2);
  });
  edge(g, 'M85 68V61M80 60H90M103 70L109 64', ink, 5);
  wash(g, disc(88, 87, 22), gradient(g, 65, 43, '#fff8c7', '#f79647', '#cc5044'), ink, 2.4);
  wash(g, disc(88, 87, 17), ivory, ink, 1.7);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    wash(g, disc(88 + Math.cos(a) * 14, 87 + Math.sin(a) * 14, 1.25), '#765266');
  }
  edge(g, 'M88 75V87L97 81', '#ac4a47', 2.8);
  wash(g, disc(88, 87, 2.6), '#dc5236');
  flash(g, 103, 29, 8);
}

function wristband(g) {
  turn(g, .53, () => {
    wash(g, 'M44 36C47 8 76 5 90 28Q101 42 97 73Q95 113 66 114C42 114 33 94 31 68L48 60Q47 98 65 98C90 98 88 27 67 29Q60 29 59 39Z',
      gradient(g, 18, 96, '#feba63', '#d25132', '#aa4233'), ink, 2.4);
    edge(g, 'M76 19Q99 27 94 67Q94 93 76 105', '#ffa65a', 3);
    wash(g, 'M33 68L64 74L69 98L79 106Q65 117 46 106Q35 98 33 68Z M49 24L70 14Q84 14 89 24L66 48L35 43Z',
      gradient(g, 16, 95, '#ff9d37', '#ffcc66', '#ff7131'), ink, 2.1);
    wash(g, 'M30 37Q31 32 40 32H65Q75 32 75 41V70Q75 80 66 80H37Q28 80 28 70Z M39 44V68Q39 70 42 70H61Q65 70 65 66V45Q65 42 61 42H43Q39 42 39 44Z',
      gradient(g, 30, 48, '#ffdf79', '#ff9846', '#f66636'), ink, 2.2);
    edge(g, 'M33 58V42Q33 36 39 36H66M62 74H39', '#fff4b9', 2);
    edge(g, 'M40 44H64M40 68H64', '#865051', 2.1);
    wash(g, rect(32, 82, 37, 10, 3), gradient(g, 81, 12, '#ffffff', '#b6b0ca', '#64658d'), ink);
    edge(g, 'M38 86H60', '#ea7839', 4);
    for (const [x, y] of [[58, 24], [53, 97], [58, 104]]) wash(g, disc(x, y, 2.5), '#a24b41');
  });
  flash(g, 30, 35, 8);
}

function sketch(g) {
  turn(g, -.12, () => {
    paper(g, 21, 20, 75, 89, '#b9dcce');
    edge(g, 'M33 31V100M38 38H83M38 47H83M38 56H83M38 65H83M38 74H83M38 83H83M38 92H83', '#bddbd1', 1);
    for (let i = 0; i < 5; i++) {
      const x = 34 + i * 12;
      wash(g, disc(x, 26, 2.7), ink);
      edge(g, 'M' + x + ' 26v-10', '#426461', 4.6);
      edge(g, 'M' + x + ' 24v-7', '#e5f8c9', 1.7);
    }
    const lead = '#555266';
    wash(g, 'M55 41Q72 31 78 52L75 63C74 84 92 80 77 91Q51 96 36 83Q51 77 44 60Z', '#9eb8a5', lead, 1.7);
    wash(g, 'M49 51Q60 48 64 43L74 53Q77 65 63 73Q51 70 49 51Z', '#fff6dd', lead, 1.6);
    edge(g, 'M53 58L57 56L59 58M66 57Q69 54 72 56M61 66Q65 68 68 63M46 58Q48 51 57 48M47 62Q54 75 43 80M76 58Q72 70 82 76', lead, 1.6);
    wash(g, 'M39 54Q41 32 61 34Q77 31 82 45Q54 42 39 54Z',
      gradient(g, 34, 21, '#abd7ba', '#528577'), lead, 1.7);
    edge(g, 'M58 34L60 30M41 91Q51 78 56 78L64 85L69 77L80 87', lead, 2.1);
    edge(g, 'M39 97Q47 89 51 95T63 93', '#749279', 1.7);
  });
  wash(g, 'M70 94L98 26L109 31L81 99L69 110Z', '#fbbc6d', ink, 2.1);
  wash(g, 'M73 95L102 28L108 31L80 99Z', '#dc7e47');
  wash(g, 'M70 94L81 99L69 110Z', '#ffe2b9', ink, 1.4);
  wash(g, 'M69 104L74 106L69 110Z', ink);
  wash(g, 'M94 34L99 23Q101 19 106 22L111 24Q114 26 111 30L107 39Z', '#ee8c87', ink, 2);
  edge(g, 'M95 34L106 39', ivory, 3);
  flash(g, 20, 68, 7, '#86d9b3');
}

function tracing(g) {
  turn(g, .18, () => {
    paper(g, 25, 20, 78, 85, '#90c2bf');
    wash(g, rect(29, 24, 70, 76, 3), gradient(g, 22, 77, '#5086a5', '#ffc888', '#cc795c'));
    wash(g, disc(78, 43, 14), '#ffeac5');
    edge(g, 'M32 66H98M32 78H98M52 66L38 99M71 66L89 99', '#8f766b', 1.5);
  });
  turn(g, -.18, () => {
    wash(g, 'M17 26H92V93L76 109H17Z', gradient(g, 26, 76, '#d6fff2dd', '#dff3ebe6', '#ffeab8e8'), '#496773', 2.2);
    edge(g, 'M20 104V29H88', '#ffffff', 1.6);
    wash(g, 'M76 109L77 93H92Z', '#c6f5df', '#568d8a', 1.6);
    wash(g, disc(41, 49, 9), '#30566b');
    wash(g, 'M33 59L44 56L50 68L55 73L53 77L44 70L44 82L49 98L43 99L38 84L35 99L29 98L32 78L27 77Z',
      gradient(g, 55, 43, '#30566b', '#669185'));
    wash(g, 'M57 52Q58 40 68 42Q78 42 78 55L82 65L73 62L70 69L78 86L73 87L73 98L68 99L66 87L64 99H60V87L55 86L62 68L58 76L55 74L60 62L54 65Z',
      gradient(g, 40, 53, '#714967', '#bb776e'));
    wash(g, heart(56, 51, 6), rose);
    wash(g, 'M33 20L74 14L77 26L36 32Z', '#efbd69d9', '#b98958', 1.3);
    edge(g, 'M40 25L65 21', '#fff4d995', 2);
  });
  flash(g, 100, 83, 10);
}

function cassette(g) {
  turn(g, -.2, () => {
    wash(g, rect(14, 29, 100, 68, 9), '#45345f', ink, 2.8);
    wash(g, rect(14, 25, 100, 68, 8), gradient(g, 24, 67, '#c39be2', '#78629b', '#44335e'), ink, 2.5);
    edge(g, 'M19 45V33Q20 29 27 29H103', '#ffedd5', 1.6);
    wash(g, rect(23, 35, 82, 39, 5), gradient(g, 36, 36, '#fff7d4', '#f5b1c4'), '#553867');
    wash(g, rect(24, 47, 80, 20, 3), '#df527e');
    wash(g, rect(24, 67, 80, 4), '#e68956');
    wash(g, rect(32, 49, 64, 16, 8), '#312741');
    wash(g, rect(49, 52, 30, 10, 4), '#a789ba');
    for (const x of [43, 85]) {
      wash(g, disc(x, 57, 10), ivory, ink, 2);
      wash(g, star(x, 57, 7, 4.5, 6), '#594879');
      wash(g, disc(x, 57, 3), '#231e39');
    }
    wash(g, 'M33 92L39 78H90L96 92Z', '#695680', ink, 1.8);
    for (const x of [44, 55, 74, 85]) wash(g, disc(x, 86, 2.2), '#2c253d', '#cfaae1', .8);
    for (const x of [20, 108]) for (const y of [31, 86]) wash(g, disc(x, y, 2.5), ivory, ink, 1.3);
    wash(g, heart(65, 41, 5.5), rose);
  });
  edge(g, 'M47 91C28 114 68 119 70 101C72 89 58 90 61 100S92 116 99 83', '#352846', 4.8);
  edge(g, 'M47 91C28 114 68 119 70 101M74 108Q94 110 99 83', '#d1b3ee', 1.8);
  flash(g, 22, 27, 9, '#fbc4e0');
}

function coaster(g) {
  wash(g, disc(62, 67, 46), '#9f6a70', ink, 2.6);
  wash(g, disc(62, 63, 46), gradient(g, 20, 88, '#ffe1ab', '#d99f74'), ink);
  edge(g, disc(62, 63, 41), '#fff4cc', 1.8);
  wash(g, disc(62, 63, 37), gradient(g, 30, 64, '#a77db4', '#544074', '#392c52'), '#773f60', 1.6);
  edge(g, disc(62, 63, 32), '#ddb2ad', 1.2);
  edge(g, 'M36 66Q56 56 89 53M36 74Q56 64 89 61M39 81Q58 72 86 69', '#e5c1e163', 1.6);
  for (const [x, y] of [[45, 68], [62, 63]]) {
    wash(g, ellipse(x, y, 6, 4.5, -.37), ivory);
    edge(g, 'M' + (x + 5) + ' ' + y + 'v-19', ivory, 3);
  }
  edge(g, 'M50 50L67 45', ivory, 5);
  wash(g, heart(80, 64, 10), '#ff8da6', '#ffe8b2', 1.6);
  for (const a of [-.4, 0, .4]) wash(g, disc(62 + 40 * Math.sin(a), 63 + 40 * Math.cos(a), 2.4), '#945063');
  edge(g, 'M46 90A25 25 0 0 0 75 88', '#e2b587', 1.2);
  flash(g, 92, 30, 10);
  flash(g, 25, 88, 6, '#ffc3d5');
}

function keycaps(g) {
  function key(x, y, light, dark, left) {
    g.save();
    g.translate(x, y);
    g.rotate(left ? -.19 : .2);
    wash(g, 'M-20 -13Q-15 -26 -9 -26H11Q18 -26 20 -18L25 12Q26 18 21 20L4 27Q0 29 -6 26L-22 19Q-27 17 -26 12Z',
      gradient(g, -24, 52, '#ffffff', light, dark), '#414265', 2.4);
    wash(g, 'M-19 0L0 7V25L-23 15Z', '#ffffff4d');
    wash(g, 'M19 0L0 7V25L23 15Z', '#34348b44');
    wash(g, 'M-18 -15L-1 -23L17 -16L18 -3Q18 1 14 2L0 8L-16 2Q-19 1 -19 -3Z',
      gradient(g, -23, 30, ivory, light), 'white', 2.3);
    edge(g, 'M-19 0L-23 13M-1 10V24M19 0L22 14', ivory, 1.8);
    wash(g, left ? star(0, -8, 10.5, 5) : heart(0, -9, 10),
      left ? '#2998ae' : '#965ac7', '#fffaff', 1.3);
    edge(g, 'M-17 7L-7 11M7 13L13 10', '#fff9fb96', 1.6);
    g.restore();
  }
  key(78, 43, '#c6bbff', '#715bbb', false);
  key(40, 77, '#b5f0fc', '#3086b0', true);
  flash(g, 32, 34, 11, '#8becff');
  flash(g, 97, 77, 8);
}

function countdown(g) {
  turn(g, .13, () => {
    wash(g, 'M29 87C5 64 20 20 52 17H77C109 19 121 56 103 79L82 99Q65 104 52 100L32 111Z',
      gradient(g, 22, 85, '#ffffff', '#bee8ea', '#779abb'), '#4e4e75', 2.6);
    wash(g, 'M35 85C12 65 26 25 54 24H74C107 25 111 62 96 75L78 92H51L37 100Z',
      gradient(g, 27, 70, '#76e7ec', '#2393b7', '#5964a7'));
    wash(g, disc(64, 58, 27), '#35345e', '#d9fffe', 2.4);
    wash(g, 'M51 39H77V45L68 58L77 72V77H51V72L60 58L51 45Z', '#ffedd1', '#534362', 1.7);
    wash(g, 'M56 47H72L64 57Z M55 72L64 63L73 72Z', '#fa9b56');
    edge(g, 'M50 40H78M50 76H78', gold, 4.8);
    wash(g, 'M77 99Q79 75 105 76Z', gradient(g, 70, 24, 'white', '#a2d6f1'), '#53748f', 1.5);
    for (const [i, x] of [51, 62, 73].entries()) wash(g, disc(x, 90, 3.1), [ivory, '#ffe59d', '#f97a91'][i]);
  });
  flash(g, 26, 29, 8);
  flash(g, 102, 28, 6, '#9be5f4');
}

function order(g) {
  turn(g, -.17, () => {
    wash(g, 'M23 20H88V104L81 110L74 104L66 110L59 104L52 110L44 104L37 110L30 104L23 110Z',
      gradient(g, 19, 86, '#fffbea', '#ffe9c2', '#fac999'), '#764352', 2.4);
    wash(g, rect(18, 16, 72, 15, 7), gradient(g, 16, 15, '#fff8e9', '#f5bbaf'), '#855664');
    wash(g, ellipse(88, 23.5, 5, 7), '#b05a63', '#875963', 1.6);
    edge(g, 'M29 37H79M29 65H75M29 72H62M29 80H50M29 89H54', '#c99382', 1.7);
    wash(g, heart(53, 48, 9), '#d85d79');
    edge(g, 'M34 48H40M66 48H72', '#ce8566', 2.8);
  });
  wash(g, ellipse(81, 94, 32, 10), '#fca6a6', ink);
  edge(g, 'M57 94Q81 104 104 94', ivory, 1.8);
  edge(g, 'M97 73C116 62 117 89 96 87', ink, 9);
  edge(g, 'M97 73C116 62 117 89 96 87', '#fff3d7', 5);
  wash(g, 'M57 67H103Q103 96 81 96T57 67Z', gradient(g, 68, 29, '#ffeab7', '#f88e8b', '#cc4d73'), ink, 2.2);
  wash(g, ellipse(80, 67, 23, 9), '#fff7da', ink);
  wash(g, ellipse(80, 68, 19, 6), gradient(g, 61, 12, '#7e403d', '#cf804c'));
  wash(g, 'M70 67Q74 63 80 67Q86 63 90 67Q86 71 80 72Q74 71 70 67Z', ivory);
  edge(g, 'M64 79Q66 85 71 88', '#fff2cb', 3);
  edge(g, 'M78 52C66 41 90 41 80 33M90 52C84 45 98 41 94 36', '#f49488', 2.6);
  flash(g, 101, 54, 8);
}

function stampCard(g) {
  turn(g, -.18, () => {
    paper(g, 15, 30, 98, 69, '#f8baca', 8);
    wash(g, rect(18, 33, 92, 20, 6), gradient(g, 32, 22, '#ffaf8c', '#ea5475'));
    edge(g, 'M22 43H46M82 43H105', ivory, 2.1);
    wash(g, heart(64, 42, 9), ivory);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const x = 28 + 18 * col, y = 64 + row * 19, last = row === 1 && col === 4;
        wash(g, disc(x, y, last ? 9 : 7.7), last ? gold : '#ffdfda', last ? '#a05c48' : '#e68795', 1.35);
        wash(g, heart(x, y - .8, last ? 7.9 : 6.7), last ? '#ad365e' : '#e75d78');
      }
    }
    flash(g, 107, 74, 7);
  });
  flash(g, 27, 22, 8, '#fec8d2');
}

function constellation(g) {
  turn(g, .13, () => {
    const body = 'M31 25Q63 8 96 25L105 92Q65 111 22 92Z';
    wash(g, ellipse(63, 95, 41, 14), gradient(g, 85, 23, '#ffdf6e', '#d57247'), ink, 2.2);
    wash(g, body, gradient(g, 13, 85, '#65639d', '#20234c', '#454783'), ink, 2.6);
    wash(g, ellipse(63, 25, 32, 9), '#262040', '#e6b476', 2.4);
    wash(g, ellipse(63, 28, 23, 4), '#ffe697');
    edge(g, 'M28 86Q62 99 99 86M34 32L29 74', '#af9dce', 1.65);
    edge(g, 'M36 69L48 47L65 63L85 44L93 72L65 63L62 80', '#b0ecfa', 1.35);
    for (const [x, y, r] of [[36,69,3], [48,47,5], [65,63,11], [85,44,6], [93,72,4], [62,80,4]]) {
      const glow = g.createRadialGradient(x, y, .1, x, y, r * 2);
      glow.addColorStop(0, '#fff9b2da');
      glow.addColorStop(1, '#ec953900');
      wash(g, disc(x, y, r * 2), glow);
      wash(g, star(x, y, r, r * .35, 4), '#fff3a9', '#fff8db', 1);
    }
    for (const [x, y] of [[44, 77], [75, 39], [85, 82], [68, 49], [56, 70], [79, 62], [36, 53], [57, 42], [48, 87]]) {
      wash(g, disc(x, y, 1.6), '#fff7c6');
    }
    edge(g, 'M33 99Q61 112 94 99', ivory, 2.2);
  });
  flash(g, 20, 42, 9);
  flash(g, 101, 23, 7, '#c7def9');
}

function prints(g) {
  turn(g, .21, () => {
    paper(g, 38, 16, 65, 85, '#a7bde0', 3);
    wash(g, rect(44, 21, 53, 65), gradient(g, 20, 68, '#6288be', '#f6d3aa'));
    wash(g, disc(76, 39, 13), ivory);
  });
  turn(g, -.17, () => {
    paper(g, 19, 27, 76, 83, '#fbd6c6', 3);
    wash(g, rect(25, 33, 64, 58), gradient(g, 33, 58, '#686da8', '#ec92a1', '#ffda90'), '#996476', 1.5);
    wash(g, disc(57, 68, 17), '#ffdeb2');
    wash(g, 'M25 90V80L36 73L39 68Q29 62 34 49L31 45L39 46Q45 39 55 47L53 51L55 57L58 60L54 61L53 66L48 66L49 72L59 79L60 90Z',
      gradient(g, 42, 45, '#352d59', '#664065'));
    wash(g, 'M89 90V78L85 73Q80 63 82 55Q79 42 68 46Q60 49 61 57L58 61L62 62L63 67L67 68L67 72L59 81L58 90Z',
      gradient(g, 43, 43, '#46406b', '#874367'));
    edge(g, 'M66 49Q78 43 78 56L80 75M67 72L61 82M42 71L51 79', '#f9bfab', 1.7);
    wash(g, heart(57, 40, 5), ivory);
    wash(g, star(56, 100, 7, 3.2), '#d59554');
    edge(g, 'M32 100H43M69 100H80', '#ddac84', 1.7);
  });
  flash(g, 97, 83, 9);
}

const icons = {
  qingge: [pass, leave],
  linxia: [finish, wristband],
  wanqing: [sketch, tracing],
  xinglan: [cassette, coaster],
  zhiwei: [keycaps, countdown],
  tangmi: [order, stampCard],
  bailu: [constellation, prints],
};

/** Paint at a top-left origin in the same art context as the item icons. */
export function drawKeepsake(g, scene, x, y, size) {
  const draw = icons[scene?.girl]?.[scene?.side];
  if (typeof draw !== 'function' || !Number.isFinite(size) || size <= 0) return;
  g.save();
  try {
    g.translate(x, y);
    g.scale(size / 128, size / 128);
    // No outer stroke or opaque backing. The paper or the object itself
    // supplies the silhouette against either a light or dark collection.
    draw(g);
  } finally {
    g.restore();
  }
}
