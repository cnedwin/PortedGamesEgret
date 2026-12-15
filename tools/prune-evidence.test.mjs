import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import test from 'node:test';
import {pruneEvidence} from './prune-evidence.mjs';

const clip='A/test/evidence/old clip.mp4',picture='A/test/visual-comparison/proof.png';
const page='A/QUALITY.md';

function fixture(t){
  const root=mkdtempSync(join(tmpdir(),'egret-retention-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.com',
    '-c','commit.gpgsign=false','-c','core.hooksPath=/dev/null',...args],{cwd:root,encoding:'utf8'}).trim();
  const put=(name,body=name)=>{
    mkdirSync(dirname(join(root,name)),{recursive:true});
    writeFileSync(join(root,name),body);
  };
  function commit(title,...files){
    for(const path of files)put(path,title);
    git('add','.');git('commit','-qm',title);
    return git('rev-parse','HEAD');
  }
  const publish=()=>git('update-ref','refs/remotes/origin/main','HEAD');
  git('init','-q','-b','main');
  for(const game of ['A','B']){
    put(game+'/index.html');put(game+'/vendor/runtime.js');
  }
  put(page,'[movie](test/evidence/old%20clip.mp4) [folder](test/visual-comparison/)\n[shot]: test/visual-comparison/proof.png\n');
  const protectedPaths=['A/test/baseline/ok.png','A/test/evidence/baseline-title.jpg',
    'A/assets/intro.mov','A/test/evidence/result.json','A/test/fixtures/ok.webp','showcase/media/A/cover.webp'];
  for(const file of protectedPaths)put(file);
  const sha=commit('Original captures (#1)',clip,picture);
  commit('Different game (#2)','B/src/play.mjs');
  commit('work in progress','A/src/other.mjs');
  commit('Documentation and tests (#3)','A/README.md','A/test/test.mjs');
  commit('First update (#4)','A/src/a.mjs','A/src/b.mjs','A/assets/a.png');
  git('switch','-qc','feature');
  commit('asset adjustment','A/assets/room.jpg');
  commit('follow-up','A/src/c.mjs');
  git('switch','-q','main');
  git('merge','--no-ff','-qm','Merge pull request #5 from fixture/feature','feature');
  publish();
  const third=()=>{commit('Third update (#6)','A/index.html');publish()};
  return {root,put,git,commit,publish,third,sha,protectedPaths};
}

test('three later same-game PRs qualify both video and image, and preview never writes',t=>{
  const {root,git,third,sha,protectedPaths}=fixture(t);
  assert.equal(pruneEvidence(root).count,0);
  third();
  const draft=pruneEvidence(root);
  assert.equal(draft.count,2);
  assert.deepEqual(draft.files[0].later,['6','5','4']);
  assert.equal(git('status','--porcelain'),'');
  pruneEvidence(root,{apply:true});
  assert.ok(!existsSync(join(root,clip))&&!existsSync(join(root,picture)));
  for(const path of protectedPaths)assert.ok(existsSync(join(root,path)));
  const text=readFileSync(join(root,page),'utf8');
  const url='https://github.com/cnedwin/PortedGamesEgret/';
  assert.ok(text.includes(url+'blob/'+sha+'/A/test/evidence/old%20clip.mp4'));
  assert.ok(text.includes(url+'tree/'+sha+'/A/test/visual-comparison'));
  assert.ok(text.includes(url+'blob/'+sha+'/'+picture));
  assert.equal(pruneEvidence(root,{apply:true}).count,0);
  assert.equal(git('diff','--cached','--name-only'),'');
});

test('a replaced capture restarts its clock and a local commit cannot qualify a file',t=>{
  const {root,commit,publish}=fixture(t);
  commit('New recording (#6)',clip,'A/src/play.mjs');
  publish();
  commit('Only on a development branch (#7)',picture,'A/src/play.mjs','A/test/evidence/unmerged.png');
  assert.equal(pruneEvidence(root,{apply:true}).count,0);
  assert.ok(existsSync(join(root,clip)));
  assert.ok(existsSync(join(root,picture)));
});

test('uncommitted edits, staged edits, live fixtures and modified documentation are protected',t=>{
  const {root,third,put,git}=fixture(t);
  third();
  put(clip,'local');
  put(picture,'staged');git('add',picture);
  assert.equal(pruneEvidence(root).count,0);
  git('restore','--source=HEAD','--staged','--worktree',clip,picture);
  put('A/src/player.mjs',"load('../test/visual-comparison/proof.png')");
  assert.deepEqual(pruneEvidence(root).files.map(f=>f.file),[clip]);
  put(page,'[changed](test/evidence/old%20clip.mp4)');
  assert.equal(pruneEvidence(root,{apply:true}).count,0);
});

test('incomplete history refuses application',t=>{
  const {root,git,put,third}=fixture(t);
  third();
  put('.git/shallow',git('rev-parse','HEAD')+'\n');
  assert.throws(()=>pruneEvidence(root,{apply:true}),/Full Git history/);
  assert.ok(existsSync(join(root,clip)));
});
