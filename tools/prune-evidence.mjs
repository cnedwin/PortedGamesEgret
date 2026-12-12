// Preview with node tools/prune-evidence.mjs. Only --apply changes files.
// Walk the integration history once. A changed path is dated by its last
// merge into main, including a later replacement under the same filename.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,unlinkSync,writeFileSync} from 'node:fs';
import {join,posix,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gameFolders,ROOT} from './check-standard.mjs';
import {TEST_CAPTURE_DIRECTORIES,TEST_CAPTURE_EXTENSIONS} from './pages-release.mjs';

const directories=new Set(TEST_CAPTURE_DIRECTORIES.filter(name=>name!=='baseline'));
const media=new RegExp('\\.('+TEST_CAPTURE_EXTENSIONS.join('|')+')$','i');
const runtime=/^(?:src\/|assets\/|web\/|media\/|data\/|index\.html$|style\.css$)/;
const repository='https://github.com/cnedwin/PortedGamesEgret';
const branch='refs/remotes/origin/main';
const minimum=3;

function git(root,args,input){
  const r=spawnSync('git',['--no-replace-objects',...args],{
    cwd:root,input,encoding:'utf8',maxBuffer:128*1024*1024,
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_NO_LAZY_FETCH:'1'}
  });
  if(r.error)throw r.error;
  if(r.status!==0&&!(args[0]==='grep'&&r.status===1))throw Error(r.stderr.trim()||'git '+args[0]+' failed');
  return r.stdout;
}
const paths=output=>output.split('\0').filter(Boolean);
function capture(file,games){
  const [game,test,folder,...tail]=file.split('/');
  return games.has(game)&&test==='test'&&directories.has(folder)&&media.test(file)&&
    !tail.some(part=>/^(?:baselines?|assets|fixtures|golden)(?:[._-]|$)/i.test(part))&&!/[\x00-\x1f\\]/.test(file);
}

// Never follow a symlink, even in an intermediate component. Compare raw
// bytes to the remote snapshot independently of Git's index stat cache.
function clean(root,file,object){
  let path=root;
  for(const part of file.split('/')){
    path=join(path,part);
    const st=lstatSync(path,{throwIfNoEntry:false});
    if(!st||st.isSymbolicLink()||(!st.isDirectory()&&(!st.isFile()||st.nlink!==1)))return false;
  }
  const data=readFileSync(path);
  return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')===object;
}

function history(root,main,games,candidates){
  const changes=git(root,['log','--first-parent','--full-history','--diff-merges=first-parent',
    '--no-renames','--format=@%H %s','--name-only','-z',main,'--',...games]);
  const releases=new Map([...games].map(g=>[g,new Set()]));
  let sha,pr;
  const current=new Set();
  for(const token of paths(changes)){
    const header=token.match(/^@([a-f0-9]{40}) (.*)$/);
    if(header){
      if(pr)for(const game of current)releases.get(game).add(pr);
      current.clear();
      sha=header[1];
      const title=header[2];
      pr=title.match(/^Merge pull request #(\d+)\b/)?.[1]??title.match(/\(#(\d+)\)$/)?.[1];
      continue;
    }
    const file=token.replace(/^\n/,'');
    const [game]=file.split('/');
    if(!games.has(game))continue;
    if(runtime.test(file.slice(game.length+1)))current.add(game);
    const item=candidates.get(file);
    if(item&&!item.sha){
      item.sha=sha;
      item.pr=pr;
      item.later=[...releases.get(game)].filter(id=>id!==pr);
    }
  }
}

function markdown(text,doc,targets){
  // Inline and reference links, with optional query, fragment and title.
  return text.replace(/(\]\(<?|^[ \t]{0,3}\[[^\]]+\]:[ \t]*<?)([^)\s>]+)/gm,(all,prefix,link)=>{
    if(/^(?:[a-z]+:|\/\/|#)/i.test(link))return all;
    const [raw]=link.split(/[?#]/);
    let file;
    try{file=posix.normalize(posix.join(raw.startsWith('/')?'':posix.dirname(doc),decodeURIComponent(raw))).replace(/^\/|\/$/g,'')}
    catch{return all}
    const item=targets.get(file);
    if(!item)return all;
    const url=repository+'/'+(item.directory?'tree':'blob')+'/'+item.sha+'/'+file.split('/').map(encodeURIComponent).join('/');
    return prefix+url+link.slice(raw.length);
  });
}

export function pruneEvidence(root=ROOT,{apply=false}={}){
  const run=(...args)=>git(root,args);
  if(run('rev-parse','--is-shallow-repository').trim()!=='false')throw Error('Full Git history required');
  const main=run('rev-parse','--verify',branch+'^{commit}').trim();
  // A branch behind main might still be using an older copy or old links.
  run('merge-base','--is-ancestor',main,'HEAD');
  const games=new Set(gameFolders(root).filter(g=>/^[\w-]+$/.test(g)));
  const objects=new Map(),candidates=new Map();
  for(const row of paths(run('ls-tree','-r','-z','-l',main))){
    const m=row.match(/^100(?:644|755) blob ([a-f0-9]{40}) +(\d+)\t(.+)$/);
    if(!m)continue;
    const [,object,size,file]=m;
    objects.set(file,object);
    if(capture(file,games))candidates.set(file,{file,bytes:Number(size)});
  }
  const dirty=new Set(['HEAD','--cached',''].flatMap(target=>paths(run('diff','--name-only','--no-renames','-z',
    main,...(target?[target]:[]),'--'))));
  const safe=file=>objects.has(file)&&!dirty.has(file)&&clean(root,file,objects.get(file));
  const active=new Set([...candidates.keys()].map(f=>f.split('/')[0]));
  if(active.size)history(root,main,active,candidates);
  const eligible=new Map(),protectedFiles=[];
  function keep(file,reason){
    eligible.delete(file);
    protectedFiles.push({file,reason});
  }
  for(const [file,item] of candidates){
    if(!item.pr||item.later.length<minimum)continue;
    if(!safe(file))keep(file,'changed');
    else eligible.set(file,item);
  }

  // A capture still used by a script, fixture or runtime asset stays local.
  // JSON receipts alongside the captures are historical records, not code.
  const docs=new Map();
  if(eligible.size){
    const needles=new Set();
    for(const file of eligible.keys()){
      needles.add(posix.basename(file));
      needles.add(encodeURIComponent(posix.basename(file)));
      needles.add(file.split('/').slice(1,3).join('/'));
    }
    const files=paths(git(root,['grep','--untracked','-z','-l','-I','-F','-f','-','--','.',
      ':(exclude)**/vendor/**',':(exclude)shared/egret/**'],[...needles].join('\n')+'\n'));
    for(const doc of files){
      if(media.test(doc)||/\/test\/[^/]+\/.*\.json$/i.test(doc)&&directories.has(doc.split('/')[2]))continue;
      const isDoc=/\.(?:md|markdown)$/i.test(doc);
      const text=readFileSync(join(root,doc),'utf8');
      if(isDoc&&safe(doc)){docs.set(doc,text);continue}
      for(const file of eligible.keys()){
        const [game,,folder]=file.split('/'),name=posix.basename(file);
        const local=doc.startsWith(game+'/');
        if(text.includes(game+'/test/'+folder+'/')||text.includes(file)||text.includes(encodeURI(file))||
           local&&(text.includes(name)||text.includes(encodeURIComponent(name))||text.includes('test/'+folder+'/')))
          keep(file,'referenced by '+doc);
      }
    }
  }
  // Verify that every historical link would resolve to the SAME bytes.
  // Missing objects or a truncated log must never authorize a deletion.
  if(eligible.size){
    const items=[...eligible.values()];
    const queries=items.map(({sha,file})=>sha+':'+file+'\n').join('');
    const hashes=git(root,['cat-file','--batch-check=%(objectname)'],queries).trim().split('\n');
    for(const [i,{file}] of items.entries()){
      if(hashes[i]!==objects.get(file))throw Error('Cannot verify merged capture: '+file);
    }
  }
  // Also pin links to a folder which would otherwise disappear from Git.
  const targets=new Map(eligible);
  for(const {file} of eligible.values()){
    for(let folder=posix.dirname(file);folder.includes('/test/');folder=posix.dirname(folder)){
      if(targets.has(folder))continue;
      const children=[...objects.keys()].filter(f=>f.startsWith(folder+'/'));
      if(children.every(child=>eligible.has(child))){
        const revisions=new Set(children.map(f=>eligible.get(f).sha));
        targets.set(folder,{directory:true,sha:revisions.size===1?revisions.values().next().value:main});
      }
    }
  }
  const edits=new Map();
  for(const [doc,text] of docs){
    const revised=markdown(text,doc,targets);
    if(revised!==text)edits.set(doc,revised);
  }
  if(apply){
    if(run('rev-parse',branch).trim()!==main)throw Error('origin/main moved, preview again');
    for(const file of [...edits.keys(),...eligible.keys()])if(!safe(file))throw Error('Changed during preview: '+file);
    for(const [doc,text] of edits)writeFileSync(join(root,doc),text);
    for(const file of eligible.keys())unlinkSync(join(root,file));
  }
  const files=[...eligible.values()];
  return {apply,main,examined:candidates.size,count:files.length,bytes:files.reduce((s,f)=>s+f.bytes,0),
    files,documents:[...edits.keys()],protectedFiles};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  if(args.length&&!(args.length===1&&args[0]==='--apply'))throw Error('Usage: node tools/prune-evidence.mjs [--apply]');
  console.log(JSON.stringify(pruneEvidence(ROOT,{apply:args[0]==='--apply'}),null,2));
}
