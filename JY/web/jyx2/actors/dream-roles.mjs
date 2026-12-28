// Portrait number, name, stature (cm), years, build, shoulder scale, hair,
// beard, tailoring, gesture, outer silk / lining / sash / distinguishing detail.
// The two directories have independent number spaces (notably 76).
const portraits = [
  [0,'小蝦米',166,23,'man',1,'plume','none','rider','rush','bd7938 234e50 a33127 braid'],
  [1,'胡斐',172,26,'man',1.06,'wrap','stache','fur','sweep','694236 b69c83 c8cbc3'],
  [2,'程靈素',159,20,'woman',.88,'bun','none','lotus','needle','50644b e2dec2 83b564 herb'],
  [3,'苗人鳳',174,47,'man',1.09,'slick','fork','coat','still','303b48 cac9ad 875440'],
  [4,'閻基',168,65,'man',.98,'tonsure','wild','patch','sweep','555350 30393c a98453'],
  [5,'張三丰',168,98,'man',1.02,'sage','flow','cloud','circle','a3a6ab ece4d8 585f75 yin'],
  [6,'滅絕',168,52,'woman',.96,'veil','none','cloud','still','58486c cdc3d1 3d2b4d'],
  [7,'何太沖',168,45,'man',.99,'cap','stache','coat','draw','b57b36 4b3c5f 86503a'],
  [8,'唐文亮',168,46,'man',1.13,'crown','brush','armor','force','702e37 e0bb75 432633'],
  [9,'張無忌',172,24,'man',1.02,'loose','none','scarf','palm','464150 b74034 91342f'],
  [10,'范遙',168,44,'man',1.05,'mane','fork','fur','palm','473934 98694b 704333 scar'],
  [11,'楊逍',168,43,'man',.97,'loose','fork','coat','draw','632f2a 253447 96634b'],
  [12,'殷天正',168,68,'man',1.16,'slick','flow','armor','claw','344763 c6b18a 923e36 eagle'],
  [13,'謝遜',168,53,'man',1.22,'mane','wild','fur','force','714537 c6ac86 402934 lion'],
  [14,'韋一笑',168,44,'man',.89,'fan','fork','mantle','claw','3b354d 607465 906a42'],
  [15,'金花婆婆',160,67,'woman',.94,'sage','none','mantle','needle','696080 d7c7b5 606f77 flower'],
  [16,'胡青牛',168,60,'man',.98,'wrap','flow','coat','needle','3e5284 b08a59 753957 herb'],
  [17,'王難姑',168,43,'woman',1,'bun','none','lotus','needle','84375d 4c8090 3b334c'],
  [18,'成崑',168,56,'man',1.11,'shaved','stache','monk','needle','973f2a d39c4e 553b2b beads'],
  [19,'岳不群',168,48,'man',1.01,'sage','fork','coat','draw','345d50 892e36 4c3546'],
  [20,'莫大',168,58,'man',.91,'plume','brush','patch','sweep','536886 343d56 977147'],
  [21,'定閒',168,69,'woman',.95,'hood','none','monk','still','b18439 75503b 6b3d32 beads'],
  [22,'左冷禪',176,51,'man',1.1,'crown','fork','armor','palm','994335 d08d4a 503134'],
  [23,'天門',168,54,'man',1.06,'sage','brush','mantle','draw','365a7c b7cad1 243952'],
  [24,'余滄海',164,50,'man',.97,'cap','stache','coat','rush','573955 98949c 432e46'],
  [25,'藍鳳凰',168,23,'woman',.94,'fan','none','lotus','circle','28758a c0ced0 733d61 silver'],
  [26,'任我行',181,64,'man',1.17,'mane','flow','mantle','claw','342e3b 436476 852b35'],
  [27,'東方不敗',168,36,'slim',.9,'fan','none','lotus','needle','a32c36 e8b66a 45182b flower'],
  [28,'平一指',168,65,'man',.94,'sage','brush','coat','needle','39577e 809ab0 553436 herb'],
  [29,'田伯光',168,32,'man',1.04,'plume','stache','rider','sweep','944131 4a3030 bc8250'],
  [31,'丹青生',168,47,'man',1.08,'sage','brush','coat','sweep','38563e 8a9b59 754527'],
  [32,'禿筆翁',168,51,'man',1.04,'cap','fork','coat','needle','834535 b68c47 3f3031'],
  [33,'黑白子',168,54,'man',1,'band','fork','cloud','still','dedbcc 43355c 35313d yin'],
  [34,'黃鐘公',168,71,'man',1.03,'slick','flow','armor','circle','415273 b49a60 664135'],
  [35,'令狐沖',173,26,'man',.98,'cap','none','scarf','rush','474264 d6d9db 2d2c41'],
  [36,'林平之',168,21,'slim',.92,'band','none','coat','draw','872e36 421f2a af4a35'],
  [37,'狄雲',168,24,'man',1.02,'crop','none','rider','sweep','333d4a d5a547 544139'],
  [38,'石破天',168,19,'man',1.06,'mane','none','patch','force','667450 514031 8b6d50'],
  [43,'白萬劍',168,61,'man',1.06,'slick','flow','armor','draw','515983 d6c693 444775'],
  [44,'岳老三',168,44,'man',1.25,'tuft','brush','patch','claw','805437 483631 a95738'],
  [45,'薛慕華',168,62,'man',1.01,'slick','fork','coat','needle','547187 37485c 915446 herb'],
  [46,'丁春秋',168,75,'man',1.08,'loose','flow','fur','circle','68447f e3ded6 b58751'],
  [47,'阿紫',168,19,'woman',.9,'twin','none','lotus','claw','713e7c d1a4cb 4e355e flower'],
  [48,'游坦之',168,24,'man',.99,'plume','none','rider','palm','555450 313942 927552 blind'],
  [49,'虛竹',168,23,'man',1,'shaved','none','monk','palm','d9cdb3 3b576e 4a3b37 beads'],
  [50,'喬峰',179,33,'man',1.21,'wrap','brush','fur','force','774837 b19974 43302e'],
  [51,'慕容復',168,27,'man',.96,'crown','none','mantle','draw','ede3c9 292e3d b08c4f'],
  [53,'段譽',172,21,'slim',.94,'sage','none','cloud','needle','dae4e0 6997b6 b39256'],
  [54,'袁承志',168,24,'man',1.04,'plume','none','rider','palm','325c83 327875 78402a'],
  [55,'郭靖',177,33,'man',1.16,'band','none','fur','force','936438 d7c9a6 833729'],
  [56,'黃蓉',161,25,'woman',.9,'bun','none','lotus','sweep','b63732 f2dfb0 73313b flower'],
  [57,'黃藥師',168,57,'man',.97,'sage','fork','cloud','circle','416348 a6bb81 304139'],
  [58,'楊過',168,32,'man',1.05,'loose','none','armor','sweep','514650 e2d3bc 44332e frost'],
  [59,'小龍女',168,25,'woman',.87,'veil','none','cloud','draw','e8e5dd faf6ec 9ababe pearl'],
  [60,'歐陽鋒',177,61,'man',1.16,'mane','wild','fur','claw','826344 513a37 b4a281'],
  [61,'歐陽克',168,31,'man',.97,'slick','none','cloud','claw','c8bfcd 6e527b 683759'],
  [62,'金輪法王',183,57,'man',1.22,'shaved','brush','monk','force','8b3525 d79034 512727 beads'],
  [63,'程英',168,21,'woman',.9,'loose','none','lotus','circle','ce8390 f1d9bc 547d6f flower'],
  [64,'周伯通',168,72,'man',1.02,'tuft','wild','patch','rush','a55a34 637774 89372c'],
  [65,'一燈',168,73,'man',.99,'shaved','flow','monk','needle','b06830 e4c88a 823627 beads'],
  [67,'裘千仞',173,64,'man',1.09,'tonsure','fork','coat','palm','684775 374758 ab8252'],
  [68,'丘處機',168,59,'man',1,'cap','flow','cloud','draw','413c37 ded1b4 88603a yin'],
  [69,'洪七公',168,63,'man',1.05,'tuft','wild','patch','force','776348 423f35 576746'],
  [70,'玄慈',168,69,'man',1.06,'shaved','flow','monk','circle','933329 db9c43 4c322a beads'],
  [71,'洪教主',178,52,'man',1.14,'crown','brush','mantle','force','872f2b 332d2e c88d3c'],
  [73,'南賢',161,73,'man',.96,'slick','flow','cloud','still','d4d1b4 596352 675b47 yin'],
  [74,'北丑',168,48,'man',1.1,'fan','none','fur','rush','8f2931 e1dad0 403444 mask'],
  [76,'王語嫣',160,20,'woman',.89,'twin','none','lotus','still','ba93ae ead4ce 765573 pearl'],
  ['guest','客棧賓客',164,34,'man',1.07,'band','stache','coat','still','819b9c e8d6b1 764438'],
  ['staff','客棧職員',160,28,'man',1.03,'wrap','none','apron','rush','79878c e7dabc 3e4a53'],
  ['weixiaobao','韋小寶',164,20,'man',.98,'round','none','rider','needle','30716c db9d43 992b26 pouch'],
];
const troops = [
  [76,'武當弟子',172,26,'man',.97,'sage','none','cloud','circle','516482 bbcddd 3b3e53 yin'],
  [77,'峨嵋弟子',164,22,'woman',.92,'twin','none','lotus','draw','805688 cfbaca 5b4257'],
  [78,'崑崙弟子',172,24,'man',1,'band','none','coat','draw','475972 bdcbd1 35475f'],
  [79,'崆峒弟子',172,33,'man',1.06,'wrap','stache','rider','force','8f3429 45332e af4b35'],
  [80,'明教弟子',172,25,'man',1.08,'plume','none','fur','palm','8b292a d8ccae 473131'],
  [81,'華山弟子',172,21,'man',.95,'wrap','none','coat','draw','447f79 e3dec8 407573'],
  [82,'衡山弟子',172,28,'man',1.01,'sage','none','rider','sweep','265967 4d93a1 294452'],
  [83,'恆山弟子',164,23,'woman',.94,'hood','none','monk','still','b29258 434351 644833'],
  [84,'嵩山弟子',172,37,'man',1.12,'wrap','brush','armor','sweep','a26932 74432c ac803c'],
  [85,'泰山弟子',172,29,'man',1.03,'plume','none','cloud','draw','2b6354 e1d8b9 478d72'],
  [86,'青城弟子',172,26,'man',1.01,'band','none','rider','rush','687855 966052 5a8768'],
  [87,'五毒教徒',172,32,'man',.95,'band','stache','scarf','claw','684e77 42304b 906b9f blind'],
  [88,'日月教徒',172,26,'man',1.06,'slick','none','scarf','rush','403544 71403a 39252c mask'],
  [90,'雪山弟子',172,27,'man',1.02,'plume','none','fur','draw','314971 c4d0ce 2a364f mask'],
  [91,'番僧',172,33,'man',1.1,'fan','none','monk','force','943d32 c38e40 67222b beads'],
  [92,'星宿門人',172,31,'man',.96,'loose','stache','coat','claw','854966 a66a47 563955'],
  [93,'丐幫弟子',172,35,'man',1.01,'mane','brush','patch','palm','575d43 896841 785340'],
  [94,'鐵掌幫眾',172,30,'man',1.13,'loose','none','scarf','palm','573b34 8b3228 302d2b'],
  [95,'全真教徒',172,23,'woman',.95,'sage','none','cloud','circle','727286 b7bbc8 414556 yin'],
  [96,'少林弟子',172,21,'man',1.03,'shaved','none','monk','force','c18d39 94866a 634839 beads'],
  [97,'神龍教徒',172,38,'man',1.11,'tonsure','brush','armor','sweep','6b493b 345c55 915939'],
];

const cast = new Map();
function register(key, [id,name,height,age,build,width,hair,beard,cut,stance,dyes]) {
  const [outer,lining,sash,detail] = dyes.split(' ');
  const female = build === 'woman', fine = female || build === 'slim';
  const salt = name.codePointAt(0) + name.codePointAt(1);
  const old = age >= 60;
  cast.set(key, {
    key, id, name, height, age, width, hair, beard, cut, stance, detail, female, fine, old,
    main: parseInt(outer,16), trim: parseInt(lining,16), sash: parseInt(sash,16),
    gold: detail === 'silver' || detail === 'pearl' ? 0xd4dfdb : 0xd8af67,
    ink: detail === 'lion' ? 0xb67832 : old ? (age > 68 ? 0xe3e1d9 : 0xa4acaf)
      : age >= 52 ? 0x45444a : [0x1c2230,0x22212c,0x292329,0x19232c][salt % 4],
    skin: fine ? (old ? 0xe4ba99 : 0xffdbc3) : width >= 1.1 ? 0xd79b73
      : [0xf1bf98,0xeab792,0xf5c6a3,0xe2b18c][salt % 4],
    // Temperament changes resting weight, eye angle and phrasing, also within a school.
    bias: ((salt % 13) - 6) / 6, phase: salt % 17 / 17,
  });
}
for (const row of portraits) {
  const id = row[0];
  register(typeof id === 'string' || id === 0 || id === 53 ? 'inn3d-actors/' + id : 'actors/story-' + id, row);
}
for (const row of troops) register('actors/troop-' + row[0], row);
cast.set('home3d-actors/0', cast.get('inn3d-actors/0'));
cast.set('actors/battle-76', cast.get('actors/story-76'));
export const dreamRole = key => cast.get(key);

// Additional non-combat heads, keyed by portrait rather than battle role.
// Preserve the two original model families above, including their aliases.
const visitors = [
  [30,'風清揚',172,76,'man',.93,'sage','flow','cloud','draw','8b8278 e1dcca 704536'],
  [39,'龍島主',170,67,'man',1.11,'slick','flow','coat','palm','ac712a f3ce75 664033'],
  [40,'木島主',168,64,'man',1.02,'cap','fork','cloud','circle','2e4882 b6cad9 544d85'],
  [41,'張三',174,38,'man',1.21,'wrap','stache','rider','force','646439 ba9551 3e4132'],
  [42,'李四',178,36,'man',.90,'band','none','rider','draw','384c36 899577 6c5834'],
  [52,'蘇星河',166,68,'man',.97,'slick','fork','coat','still','385841 c3ba86 2c4547 yin'],
  [66,'瑛姑',161,61,'woman',.89,'bun','none','lotus','palm','805641 b7b49b 794331'],
  [72,'孔八拉',173,52,'man',1.19,'wrap','brush','armor','force','785039 d7aa57 472a30'],
  [75,'廚師',166,44,'man',1.15,'wrap','none','apron','sweep','ded4ba 987041 555b62'],
  [108,'崑崙大夫',162,63,'man',1,'cap','fork','coat','needle','695245 c5b9a0 524536 herb'],
  [110,'少林掃地僧',161,78,'man',.94,'shaved','flow','monk','sweep','6a6a6b bcaa86 42434a beads'],
  [112,'霍青桐',163,22,'woman',.91,'fan','none','scarf','draw','698048 e6b24c 864637 silver'],
  [113,'回族族人',173,30,'man',1.01,'wrap','stache','scarf','still','91432f dca74c 60353a'],
];
for (const row of visitors) register('actors/story-' + row[0], row);
register('actors/troop-89',[89,'白駝山侍女',161,22,'woman',.88,'twin','none','lotus','needle','eee3d5 649796 8b514e pearl']);
