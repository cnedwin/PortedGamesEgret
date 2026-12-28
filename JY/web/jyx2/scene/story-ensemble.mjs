// Mode 3 uses doubled SMAP picture numbers. The same clothes can occur in
// different sects, including speaking and silent roles. Resolve a picture
// ONLY in its recorded scene and slot. Leave corpses, statues, letters and
// special action frames to the original events, irrespective of who speaks.
export function addStoryEnsemble(placements) {
  function put(scene, slots, role, direction, first, last = first, extra) {
    for (const slot of Array.isArray(slots) ? slots : [slots]) {
      placements.push([scene, slot, first, last, { role, direction, ...extra }]);
    }
  }
  const line = (start,end) => Array.from({length:end-start+1},(_,i)=>start+i);
  // For a company with several facings use [raw picture, direction, slots].
  // Portrait 76 in troop dialogue is a Wudang disciple. Story model 76 is
  // Wang Yuyan (portrait 109), and must never be used as a substitute.
  function company(scene, portrait, ...groups) {
    for (const [raw,facing,slots] of groups) put(scene,slots,'troop-'+portrait,facing,raw);
  }
  const sit = {pose:'sit'};
  const chair = {pose:'sit'};
  const injured = {pose:'sit'};

  // A seat can be split into two or three image strips. Remove only the
  // strips which belong to the seated figure currently occupying its slot.
  function seated(scene,slot,role,direction,pic,parts,offset=[0,0],last=pic) {
    put(scene,slot,role,direction,pic,last,{...sit,parts,visualOffset:offset});
  }
  seated(16,3,62,3,6814,[[2,6812],[4,6816]]);
  seated(26,0,27,1,5720,[[1,5718]],[0,.48]);
  seated(26,0,26,1,5910,[[1,5908]],[0,.48]);
  seated(27,54,22,1,5706,[[53,5704]],[0,.48]);
  seated(29,1,23,1,5710,[[0,5708]],[0,.48]);
  seated(31,0,21,3,5714,[[1,5716]],[.49,0]);
  put(32,0,75,3,7448,7490,{parts:[[1,7492,7534]],visualOffset:[.5,-.56]});
  put(32,5,75,3,5100);
  seated(35,0,46,3,6362,[[1,6360],[2,6364]]);
  seated(48,0,67,3,6100,[[1,6102]]);
  put(55,6,32,3,5768,5782,{parts:[[5,5766]],visualOffset:[.5,-.5]});
  put(55,13,34,3,5810,5834,{parts:[[12,5784,5808],[14,5836,5860]],visualOffset:[0,-.56]});
  seated(58,10,20,3,5700,[[9,5698],[11,5702]]);
  seated(60,15,49,3,6604,[[2,6650,6694]],[.5,-.253],6648);
  seated(69,0,61,3,6080,[[1,6082]],[.49,0]);
  seated(71,3,71,3,6792,[[2,6790],[4,6794]]);
  seated(76,1,72,3,7444,[[0,7442],[2,7446]]);
  // Three secondary inns have the same original 2x2 dining groups.
  for (const [scene,keeper,waiter] of [[3,0,1],[40,1,2],[60,1,0]]) {
    put(scene,keeper,'staff',3,5106,5116,{visualOffset:[0,-.49]});
    put(scene,waiter,'staff',1,5118,5130);
  }
  for (const [scene,left,top,right,bottom,pic,head] of [
    [3,9,10,11,12,6558,86],[40,13,14,15,16,6550,90],[60,7,9,8,10,6558,86],
  ]) {
    const role='troop-'+head;
    seated(scene,left,role,1,pic,[],[-.25,-.49]);
    seated(scene,top,role,3,pic+2,[],[.5,-.25]);
    seated(scene,right,role,2,pic+4,[],[.25,.49]);
    seated(scene,bottom,role,0,pic+6,[],[-.5,.25]);
  }
  for (const [scene,slot] of [[3,2],[40,17]]) {
    seated(scene,slot,'troop-79',1,6566,[[slot+2,6570]],[-.25,-.49]);
    seated(scene,slot+1,'troop-79',3,6568,[],[.5,-.25]);
  }
  for (const [scene,top,left,right,empty] of [[3,5,6,8,7],[40,9,10,12,11],[60,3,4,5,6]]) {
    seated(scene,top,'troop-93',3,6284,[[empty,6288]],[.5,-.25]);
    seated(scene,left,'troop-93',1,6290,[],[-.25,-.49]);
    seated(scene,right,'troop-93',2,6286,[],[.25,.49]);
  }
  seated(40,7,38,1,6410,[[8,6412]]);
  // Mountain passes and the northern monasteries. The snow beasts and
  // spiders are silent, independently animated individuals guarding caves.
  company(5,99,[5258,1,[1,3,5]],[5260,3,2],[5262,0,4]);
  put(7,6,58,1,6190,6190,injured); // 394, before the cure
  put(7,6,58,1,6186);             // 396, 990
  company(8,91,[6756,1,line(0,4)]);
  put(8,8,37,1,6764,6764,sit);   // 599
  company(9,94,[6092,1,2]);       // 61
  company(9,97,[6788,2,3]);
  company(9,88,[5892,0,4]);
  company(10,101,[5276,1,[3,6,13,17,21,23,32,33,36]],[5278,3,[5,10,11,18,20,24,37,39,40]],
    [5280,0,[4,22,34]],[5282,2,[12,19,26,35,38]]);

  // Bright Summit. Event 90 stages the six schools. Later 81, 89, 115
  // move the survivors. Fallen disciples in the same sequence stay fallen.
  put(11,1,12,1,5316);
  put(11,2,14,0,5330);
  put(11,3,11,1,5452,5452,sit);
  put(11,4,12,1,5454,5454,sit);
  put(11,5,14,1,5456,5456,sit);
  put(11,[6,90],10,3,5334);
  put(11,9,70,2,5378);
  put(11,10,6,2,5362);
  company(11,78,[5412,1,line(11,18)]);
  company(11,79,[5404,1,line(20,27)]);
  company(11,81,[5182,0,line(29,35)]);
  company(11,96,[5426,2,line(36,46)]);
  company(11,77,[5402,2,line(48,56)]);
  company(11,76,[5392,0,line(58,64)]);
  company(11,80,[5302,3,[77,78,85,95]],[5300,1,[86,87]],[5306,2,[88,89]]);
  put(11,[91,102],12,3,5318);
  put(11,[92,103],14,1,5324);
  put(11,[93,104],11,3,5342);
  put(11,94,13,3,5294);
  put(11,101,15,3,5288);
  put(12,0,11,1,5340); // 76. The second speaker enters later.
  company(12,80,[5300,1,[1,2,3]],[5302,3,[4,5,6]],[5304,0,[7,8,9]]);
  company(16,91,[6758,3,[...line(5,11),12,13]]);
  put(17,0,112,3,6810);
  put(17,1,113,3,6806);
  put(17,2,113,2,6808);
  put(18,0,58,3,6188);
  put(18,1,59,3,6068);
  put(19,0,68,3,6116);
  company(19,95,[6108,3,[1,2,3,4]],[6112,2,5],[6106,1,6],[6114,3,1]);
  put(20,4,64,1,6154);
  put(20,14,65,3,6152);
  put(20,13,66,3,6158);
  put(21,1,66,3,6158);
  put(21,2,64,1,6154);
  put(23,0,69,1,6126,6148);
  put(23,0,69,1,6122);
  // 30 identifies the six armed assailants as Shenlong disciples.
  company(24,97,[5224,2,[2,3]],[5220,3,[4,5]],[5222,0,6],[5218,1,7]);

  // Tournament, Black Wood Cliff and the Five Mountains. Use only
  // confirmed participants and their visible turns, never a slot range
  // covering the intervening banners or a hidden event.
  put(25,25,70,3,5372);
  put(25,26,19,1,5958); // 936, tournament host
  put(25,27,26,3,6078);
  put(25,28,34,3,6072);
  put(25,29,33,3,6064);
  put(25,30,31,3,6048);
  put(25,31,32,3,6056);
  put(25,34,13,1,7974);
  put(25,35,10,3,7976);
  put(25,36,12,1,7978);
  put(25,37,11,1,7982);
  put(25,38,14,1,7984);
  put(25,39,15,3,7980);
  put(25,44,56,3,8004);
  put(25,48,69,0,8000);
  put(25,50,7,0,5352);
  put(25,51,8,0,5368);
  put(25,52,22,2,5946);
  put(25,53,20,0,5954);
  put(25,54,23,0,5970);
  put(25,55,21,0,5938);
  company(25,81,[5178,1,[24,...line(63,68)]],[5182,0,[58,60,61,62]],[5180,3,[59,69,70,71]]);
  put(26,2,34,1,6070);
  put(26,3,32,1,6054);
  put(26,4,33,1,6062);
  put(26,5,31,1,6046);
  company(26,88,[5890,3,[...line(6,16),82]],[5892,0,line(17,27)],[5888,1,[...line(28,35),82]]);
  put(26,55,26,3,6078);
  put(26,56,19,2,5964);
  put(26,57,20,2,5956);
  put(26,58,21,2,5940);
  put(26,59,22,0,5948);
  put(26,60,23,2,5972);
  company(26,84,[5208,2,line(61,66)]);
  company(26,82,[5192,2,line(67,69)]);
  company(26,81,[5184,2,line(70,72)]);
  company(26,83,[5200,2,line(73,75)]);
  company(26,85,[5176,2,line(76,81)]);
  company(27,84,[5202,1,[1,2,3,...line(29,34),51,52]],[5206,0,line(14,17)],[5204,3,line(18,23)]);
  put(27,24,20,0,5230);
  put(27,25,21,0,5232);
  put(27,26,19,1,5226);
  put(27,27,23,3,5228);
  put(27,28,22,3,5234);
  company(27,82,[5190,0,line(35,38)]);
  company(27,83,[5198,0,line(39,42)]);
  company(27,81,[5180,3,line(43,46)]);
  company(27,85,[5172,3,line(47,50)]);
  company(28,96,[5420,1,[3,4,5,6,7,8,9]],[5424,0,[6,13]]);
  put(28,[10,11],'troop-96',1,6526,6546,{action:'guard'});
  put(28,[3,12],70,3,5372); // 511 and 514
  put(28,14,110,1,6388,6408,{action:'guard'});
  company(29,85,[5170,1,[2,6]],[5172,3,3],[5174,0,4],[5176,2,5]);
  put(30,0,28,3,5904,5904,chair);
  company(31,83,[5194,1,[2,7]],[5200,2,3],[5196,3,[4,5,6]]);

  // Emei, Kongtong, Xingxiu, Qingcheng, Five Poisons, Snow Mountain.
  put(33,2,6,3,5358);
  company(33,77,[5396,1,line(3,6)],[5402,2,line(7,10)],[5398,3,[4,6,8,10]]);
  company(34,79,[5404,1,[1,2,5,6]],[5406,3,[3,7]],[5408,0,4]);
  company(35,92,[6368,3,[3,4,6,8]],[6366,1,[5,12]],[6372,2,[7,9,13,14]],[6370,0,10]);
  company(36,86,[6040,3,[0,2]],[6038,1,[1,3]],[6044,2,0]);
  put(36,4,24,3,5928);
  company(37,87,[6796,1,[0,2]],[6800,0,[1,4]],[6798,3,3]);
  put(37,5,25,1,6804);
  put(38,0,38,3,5154,5164,injured);
  put(38,0,38,3,5152);
  company(39,90,[5266,3,[0,1,2]],[5264,1,[5,6]],[5270,2,[7,8]]);
  put(39,9,43,1,5274);
  put(39,10,42,0,5144);
  put(39,11,41,0,5150);
  put(42,6,76,1,6296);
  put(42,7,53,1,6308); // 530, distinct from the stone statue at slot 1
  company(42,102,[6752,3,2]);
  company(43,76,[5388,1,[0,1]],[5390,3,2],[5394,2,3]);
  put(43,4,5,3,5380);
  put(44,0,16,1,5286);
  put(44,1,17,1,5290);
  put(45,0,63,1,6120);
  put(47,0,65,1,6150);
  company(48,94,[6094,3,[2,3]],[6092,1,[2,4,6,7,8]],[6098,2,[3,5,9,10,11]]);

  // Beggars' Sect, Plum Manor, Hengshan and the scattered households.
  company(51,93,[6274,3,[0,19]],[6280,0,[1,8,17]],[6266,3,2],[6264,1,[3,4,12,13]],
    [6278,3,[5,10,15]],[6272,1,[6,16]],[6276,1,7],[6282,2,[9,11,18]]);
  put(51,22,51,0,6306);
  put(51,23,76,3,6298);
  put(51,24,53,2,6314);
  put(53,0,52,3,6340,6340,chair);
  put(53,3,52,2,6342);
  put(53,2,49,3,6522,6522,sit);
  put(54,0,45,3,6416);
  put(55,3,31,1,5750,5764);
  put(55,9,33,1,6062);
  put(55,8,31,3,6048);
  put(55,10,32,1,6054);
  put(55,[11,21],31,0,6050);
  put(55,16,33,3,6064);
  put(55,[17,20],32,2,6060);
  put(55,18,31,1,6046);
  put(55,22,33,1,6062);
  put(55,23,34,0,6074);
  company(57,81,[5180,3,2],[5184,2,3],[5182,0,[4,5]],[5178,1,6]);
  company(58,82,[5188,3,[0,1,2,20]],[5186,1,[12,20]],[5192,2,[0,13]]);
  company(58,81,[5178,1,3]);
  company(58,85,[5176,2,4]);
  company(58,83,[5198,0,5]);
  company(58,84,[5206,0,[14,15,16]],[5208,2,14],[5202,1,[15,16]]);
  put(59,0,29,3,5912,5924);
  put(62,3,47,1,6374);
  put(62,4,48,3,6382,6382,{action:'guard'});
  put(62,4,48,3,6378);
  company(68,78,[5412,1,[3,6]],[5414,3,4],[5416,0,5]);
  put(68,8,108,1,5458,5458,sit);
  company(69,89,[6086,3,[2,3,6]],[6084,1,[4,5]]);
  company(71,97,[6782,1,[5,6,...line(11,14)]],[6784,3,[7,9]],[6788,2,[8,10,...line(15,18)]]);
  put(72,2,13,1,5292);
  put(73,0,15,3,5288);
  put(73,1,17,1,5290);
  put(74,0,41,1,5148);
  put(74,0,41,3,5146);
  put(74,1,42,1,5140);
  put(74,2,39,1,5132);
  put(74,3,40,1,5136);
  put(74,12,39,1,5134,5134,sit);
  put(74,13,40,1,5138,5138,sit);
  put(74,14,41,1,5148);
  put(74,15,42,3,5142);
  put(74,7,8,0,5368);
  put(74,8,7,2,5354);
  put(74,9,21,2,5940);
  put(74,10,23,0,5970);
  put(74,11,20,0,5954);
  put(77,0,44,1,6414);
  put(78,0,54,3,6818);
  put(80,1,59,3,6068);
  put(81,2,30,1,5896);
  put(82,1,26,3,6078);
}
