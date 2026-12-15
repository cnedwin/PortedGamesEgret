import { HEROINE_IDS, HEROINES } from '../data/cast.mjs';
import { cleanLook } from '../lookbook.mjs';
import { setFinish } from '../art/avatar-finishes.mjs';
import { homes } from '../partners.mjs';
import { restorePalette } from '../sim.mjs';
import { letter } from './letter.mjs';

const notes=[
  null,
  ['如果又遇見你，這次換我先說早安。','When we meet again, I’ll be the first to say good morning.'],
  ['我把窗邊的位置留給你。就算一整晚不說話也很好。','I saved you the window seat. We can sit there all evening without a word.'],
  ['下個星期天也留給我，好嗎？這次我帶底片。','Save me another Sunday? I’ll bring the film this time.'],
];

export async function firstPostcard(game) {
  const {memories:{postcard:c},state:s,world,L}=game;
  if(!c||!HEROINE_IDS.includes(c.id)||![1,2,3].includes(c.room))return;
  await world.setScene('room-'+c.room,'day');
  const choice=await letter(game,{tag:'POSTCARD    /    01',title:L(homes[c.room]),caption:L(['寄件人 · ','From '])+L(HEROINES[c.id].name),
    body:L(notes[c.room]),hint:L(['只保留兩人的染色、妝色與耳飾。','Only dyes, makeup and earrings carry over.']),
    rows:[[['keep',L(['帶著配色去上課','Keep our colours']),'primary']],[['back',L(['從新配色開始','Start fresh'])]]]});
  if(choice==='keep'){
    for(const [key,actor] of [['hero',s.hero],[c.id,s.girls[c.id]]]){
      const look=cleanLook(c[key],key==='hero');
      if(!look)continue;
      restorePalette(actor,look.dyes);
      setFinish(actor,look.finish);
    }
  }
  await world.setScene('gate','day');
}
