// An optional line of inquiry, independent of blanks, hint levels and verdicts.
// Each question can be investigated from the start. Only a pair of read sources
// can unlock its observation. Neither the words nor the answer key are granted.
export const QUESTIONS = {
  c1: ['body', 'form', '初检写的痕数，和覆检相合吗？', 'Does the number of marks agree with the report?',
    '一痕写进格目，另一痕去了哪里？再看两痕的颜色。', 'One mark made it into the report. What became of the other? Compare their colours.'],
  c2: ['gourd', 'form', '那晚的酒，果真喝了吗？', 'Was the wine actually drunk that night?',
    '格目写着酒醉。船头那一壶，封口却还完好。', 'The report says he was drunk. Yet the flask at the bow is still sealed.'],
  c3: ['jianzhan', 'ewer', '茶从瓶到盏，哪一处变了样？', 'What changed between the pour and the cup?',
    '一瓶点四盏。倘若白末来自瓶中，其余三盏也该有。', 'Four cups from one ewer. If the powder came from it, should it be in the other three?'],
  c4: ['lamp', 'oiljar', '最先起火的地方，离灯有多远？', 'Did the fire start near the lamp?',
    '灯盏还稳，梁柱却先从墙角塌下。两处烧得并不一样。', 'The lamp stood upright. The beams failed first in the corner. The damage tells two stories.'],
  c5: ['flysickle', 'roll', '谁能替镰柄上的记号作证？', 'Where could the mark on the handle be checked?',
    '名册记得清楚。认刀之前，先分清刻上去的和缠上去的。', 'Check the register carefully. A carved mark and a tied cord are not the same.'],
  c6: ['inkstone', 'desk', '这份认罪书真是县尉亲笔吗？', 'Did the sheriff really write this confession?',
    '纸上墨还湿，笔毫却早已硬结。再看末尾少了什么。', 'The ink is wet, the brush already stiff. What is missing at the end?']
};

export function inquiry(c, st, lang) {
  const [a, b, zh, en, observation, translation] = QUESTIONS[c.id];
  const linked = st.inference === true && st.seen.includes(a) && st.seen.includes(b);
  return { linked, question: lang === 'zh' ? zh : en, finding: linked ? (lang === 'zh' ? observation : translation) : '' };
}

export function widthFinding(c,st,lang) {
  if(c.id!=='c1'||st.widthCompared!==true||!st.seen.includes('rope')||!st.seen.includes('vat')) return '';
  return lang==='zh'?'麻绳粗如小指，青布腰带阔一寸。回看项下两道勒痕。':
    'Hemp as thick as a little finger. Blue sash one inch wide. Revisit the two neck marks.';
}
export function linkedSpot(c,st,id) {
  return (QUESTIONS[c.id].slice(0,2).includes(id) && inquiry(c,st,'zh').linked)
    || (['rope','vat'].includes(id) && Boolean(widthFinding(c,st,'zh')));
}
export function isPair(c, st, left, right) {
  if (left === right || ![left, right].every(id => Object.hasOwn(c.spots, id) && st.seen.includes(id))) return false;
  const [a, b] = QUESTIONS[c.id];
  if(c.id==='c1' && [left,right].every(id=>id==='rope'||id==='vat'))return true;
  return a === left && b === right || b === left && a === right;
}

export function compare(c, st, left, right) {
  if (!isPair(c, st, left, right)) return false;
  if (c.id==='c1' && [left,right].includes('rope'))st.widthCompared=true;
  else st.inference = true;
  return true;
}
