import { ELEMENT_INFO } from '../core/cards.mjs';

const EN = { fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water', wood: 'Wood' };

export function forecastWords(english) {
  const word = (zh, en) => english ? en : zh;
  const hint = word('观阵', 'Hint');
  const next = word('再看', 'Next');
  const confirm = word('交换', 'Swap');
  const unavailable = word('此格无解', 'No match');
  const note = word('点棋预览，不耗步', 'Preview a move');
  const guide = word('点棋预览，沿金箭头交换。也可按「观阵」选一手，按「交换」确认。攒够能量，点手牌出牌。',
    'Hold to preview. Follow the gold arrow, or use Hint, then Swap. Spend energy on cards.');
  function detail(move, board) {
    const { from, to, total, chain, gains, unlocks } = move;
    const row = 1 + Math.floor(from / board.size), col = 1 + from % board.size;
    const direction = to === from + 1 ? 0 : to === from - 1 ? 1 : to > from ? 2 : 3;
    const glyph = ['→', '←', '↓', '↑'][direction];
    const where = word(['右', '左', '下', '上'], ['right', 'left', 'down', 'up'])[direction];
    const charge = Object.entries(gains).filter(([, n]) => n > 0)
      .map(([e, n]) => word(ELEMENT_INFO[e].name, EN[e]) + '+' + n).join(' ');
    return {
      origin: word(row + '行' + col + '列 ', 'R' + row + ' C' + col + ' ') + glyph,
      result: word(total + '格 · ' + chain + '连', total + ' tiles ×' + chain),
      label: word('交换，第' + row + '行第' + col + '列向' + where + '，共消' + total + '格，连锁' + chain +
        '层，' + (charge || '能量不变') + '，新增可出牌' + unlocks.length + '张',
        'Swap row ' + row + ' column ' + col + ' ' + where + ', clear ' + total + ' in ' + chain +
        ' waves, ' + (charge || 'no energy gain') + ', unlock ' + unlocks.length),
    };
  }
  return { hint, next, confirm, unavailable, note, guide, detail,
    energy: word('本手能量收益', 'Energy gains'), playable: word('换后可出', 'Unlock'),
    again: word('再选一格', 'Pick another'), play: word('出牌或结束回合', 'Play or end turn') };
}
