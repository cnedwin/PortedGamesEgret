import {routes} from './sim/hunt.mjs';
import {validTrialPath} from './sim/trial.mjs';

// One compact board per specialization. It never shares a write with the
// campaign checkpoint, title roster or Kui's individual medal.
function key(job,origin){
  if(!validTrialPath(job,origin))throw new RangeError('Invalid hunter');
  return 'shanhai.hunt.v1.'+origin+'.'+job;
}
function clean(m){
  if(!Number.isSafeInteger(m?.ticks)||m.ticks<1||!Number.isInteger(m.rank)||
    m.rank<1||m.rank>3||!Number.isInteger(m.seed)||m.seed<0||m.seed>0xffffffff)return null;
  return {rank:m.rank,ticks:m.ticks,seed:m.seed};
}
export function huntBoard(storage,job,origin=0){
  const id=key(job,origin);
  let board;
  try{board=JSON.parse(storage.getItem(id))}catch{}
  return routes.map((_,i)=>Array.isArray(board)?clean(board[i]):null);
}
export function recordHunt(storage,s){
  if(s.mode!=='huntWin'||!s.victory||s.hunt?.leg!==2)return 'none';
  const {job,origin=0}=s.profile,{route,ticks,seed}=s.hunt;
  const score=clean({rank:s.rank,ticks,seed});
  if(!score||!Number.isInteger(route)||!routes[route]||!validTrialPath(job,origin))return 'none';
  const board=huntBoard(storage,job,origin),prior=board[route];
  if(prior&&(prior.rank>s.rank||prior.rank===s.rank&&prior.ticks<=ticks))return 'kept';
  board[route]=score;
  try{
    storage.setItem(key(job,origin),JSON.stringify(board));
    return storage.persistent===false?'temporary':'earned';
  }catch{return 'temporary'}
}
