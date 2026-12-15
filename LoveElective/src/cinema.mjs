import { HEROINE_IDS } from './data/cast.mjs';
import { hasProject } from './electives.mjs';

export const conditions=[
  ['履行一次約定','Keep a promise'],['接聽她的電話','Take her call'],
  ['交換秘密，或和好','Confide or reconcile'],['完成共同作品','Finish a class project'],
  ['一起去郊遊','Go on a trip'],['讀完第四章','Finish chapter 4'],
  ['兩情相悅','Become a couple'],['一起走向未來','Graduate together'],
];
export const filmId=(id,index)=>'highlight-'+id+'-'+index;
export function parseFilm(key) {
  const m=/^highlight-([a-z]+)-([0-7])$/.exec(key);
  return m && HEROINE_IDS.includes(m[1]) ? {girl:m[1],index:Number(m[2])} : null;
}
export function earned(s,id) {
  const g=s.girls[id],b=g.bond??{};
  return [b.kept||g.meeting?.status==='met',b.called,b.secret||b.repaired,hasProject(s,id),
    Object.keys(g.trips??{}).length,g.chapter>=4,s.partner===id,false]
    .flatMap((ok,n)=>ok?[filmId(id,n)]:[]);
}
