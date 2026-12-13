/* BIRBot v1 — local UI assistant, no external service and no record writes. */
(function(){
'use strict';
const t=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
const $b=(s,root=document)=>root?.querySelector(s);
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const button=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
/* Illustrated BIRBot collection. Every character has a square safe area,
   original vector artwork and independently namespaced gradient definitions. */
const mascotLabels=[
 ['bee','Arı robot','Bee robot'],['cow','İnek','Cow'],['chicken','Tavuk','Chicken'],['rooster','Horoz','Rooster'],['sheep','Koyun','Sheep'],['goat','Keçi','Goat'],['pig','Domuz','Pig'],['fish','Balık','Fish'],['rabbit','Tavşan','Rabbit'],['cat','Kedi','Cat'],['dog','Köpek','Dog'],['owl','Baykuş','Owl'],['fox','Tilki','Fox'],['panda','Panda','Panda'],['robot','Robot','Robot'],['scientist','Laboratuvar uzmanı','Laboratory scientist'],['manager','Yönetici','Manager'],['vet','Veteriner','Veterinarian'],['logistics','Lojistik uzmanı','Logistics specialist'],['agronomist','Ziraat uzmanı','Agricultural specialist'],
 ["sales","Satış uzmanı","Sales specialist"],
 ["export","Dış ticaret uzmanı","Foreign trade specialist"],
 ["customs","Gümrük uzmanı","Customs specialist"],
 ["accounting","Muhasebe uzmanı","Accounting specialist"],
 ["finance","Finans uzmanı","Finance specialist"],
 ["purchasing","Satın alma uzmanı","Purchasing specialist"],
 ["quality","Kalite kontrol uzmanı","Quality control specialist"],
 ["warehouse","Depo sorumlusu","Warehouse supervisor"],
 ["production","Üretim sorumlusu","Production supervisor"],
 ["support","Müşteri temsilcisi","Customer service representative"],
 ["it","Bilgi işlem uzmanı","IT specialist"],
 ["hr","İnsan kaynakları uzmanı","HR specialist"],
 ["marketing","Pazarlama uzmanı","Marketing specialist"]
];
const outline='#344351';
function tint(hex,amount){
 const x=hex.replace('#','');const rgb=[0,2,4].map(i=>parseInt(x.slice(i,i+2),16));
 return '#'+rgb.map(n=>Math.round(amount>=0?n+(255-n)*amount:n*(1+amount)).toString(16).padStart(2,'0')).join('');
}
function makeMascot(kind,gender='male'){
 let defs='',seq=0;
 const grad=(c,soft=.25,deep=.16)=>{
  const id='__MASCOT__g'+seq++;
  defs+='<linearGradient id="'+id+'" x1="0" y1="0" x2=".78" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="'+tint(c,soft)+'"/><stop offset=".48" stop-color="'+c+'"/><stop offset="1" stop-color="'+tint(c,-deep)+'"/></linearGradient>';
  return 'url(#'+id+')';
 };
 const el=(x,y,rx,ry,f,st='none',w=2.2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke="'+st+'" stroke-width="'+w+'"/>';
 const ci=(x,y,r,f,st='none',w=2.2)=>el(x,y,r,r,f,st,w);
 const p=(d,f,st='none',w=2.3)=>'<path d="'+d+'" fill="'+f+'" stroke="'+st+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
 const rr=(x,y,w,h,r,f,st='none',sw=2.2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+st+'" stroke-width="'+sw+'"/>';
 const group=(s,transform)=>'<g transform="'+transform+'">'+s+'</g>';
 const shine=(x,y,rx,ry)=>el(x,y,rx,ry,'#ffffff76');
 const shadow=el(72,136,40,4,'#172d4120');
 const eyes=(x1=54,x2=90,y=63,iris='#80523a',large=1)=>{
  // Restrained, horizontal eyes; less exaggerated highlights and lower eyebrows.
  const eye=x=>p('M'+(x-7.2*large)+' '+y+' Q'+x+' '+(y-8*large)+' '+(x+7.2*large)+' '+y+' Q'+x+' '+(y+7*large)+' '+(x-7.2*large)+' '+y+'Z','#fbf9f4','#514a44',1.25)+el(x+.5,y,4.35*large,4.9*large,grad(iris,.17,.25))+el(x+.5,y,2.45*large,3.1*large,'#27323a')+ci(x-1,y-1.6,1.05*large,'#fff');
  return '<g class="bk-bot-eye">'+eye(x1)+eye(x2)+'</g>'+p('M'+(x1-6)+' '+(y-10)+' Q'+x1+' '+(y-12)+' '+(x1+6)+' '+(y-10)+' M'+(x2-6)+' '+(y-10)+' Q'+x2+' '+(y-12)+' '+(x2+6)+' '+(y-10),'none','#63554a',1.5);
 };
 const blush=()=>''; // no cartoon blush marks
 const smile=(y=83)=>p('M64 '+(y+1)+' Q72 '+(y+6)+' 80 '+(y+1),'none','#655049',1.8);
 const nose=(y=77)=>p('M65 '+y+' Q72 '+(y-3)+' 79 '+y+' Q77 '+(y+5)+' 72 '+(y+6)+' Q67 '+(y+5)+' 65 '+y+'Z','#dc8a91','#9b5d67',1.3);
 const scarf=(c='#4779b8')=>p('M45 93 Q72 104 99 93 L98 106 Q74 113 52 105 L40 116 L45 104 Q34 107 31 100Z',grad(c),tint(c,-.35),1.7)+p('M57 100 Q73 105 91 100','none','#ffffff55',2)+ci(48,101,5,grad(c),tint(c,-.3),1.5);
 const paws=(c,foot='#ffffff33')=>el(51,126,17,10,grad(c),outline,1.6)+el(93,126,17,10,grad(c),outline,1.6)+el(51,123,10,3,foot)+el(93,123,10,3,foot);
 const badge=(x=89,y=111)=>rr(x-7,y-6,14,12,3,'#f4f9fb','#38516c',1.4)+p('M'+(x-3)+' '+(y+3)+'v-4 M'+x+' '+(y+3)+'v-7 M'+(x+3)+' '+(y+3)+'v-5','none','#4a82bd',1.8);
 const tablet=(x=38,y=107)=>group(rr(x,y,25,28,5,grad('#465d76'),'#304255',1.6)+rr(x+3,y+3,19,20,3,'#c9edf1')+p('M'+(x+7)+' '+(y+19)+'v-6 M'+(x+12)+' '+(y+19)+'v-10 M'+(x+17)+' '+(y+19)+'v-13','none','#508aaa',2.8), 'rotate(-11 '+(x+12)+' '+(y+14)+')');
 const body=(coat,accessory='',belly='#ffffff50')=>el(72,110,32,24,grad(coat),outline,2)+el(72,113,20,17,belly)+paws(coat)+el(42,111,11,14,grad(coat),outline,1.7)+el(102,111,11,14,grad(coat),outline,1.7)+accessory;
 const face=(coat,y=61,rx=40,ry=36)=>el(72,y,rx,ry,grad(coat),outline,2.1)+shine(50,y-21,8,2.6);
 const pointEars=(c,inner='#e8a8ac',tall=false)=>{
  const y=tall?9:16;
  return p('M33 47 Q25 27 25 '+y+' Q46 '+(y+3)+' 59 36Z',grad(c),outline,2.2)+p('M111 47 Q119 27 119 '+y+' Q98 '+(y+3)+' 85 36Z',grad(c),outline,2.2)+p('M34 34 L32 '+(y+9)+' L49 36Z',grad(inner),tint(inner,-.2),1)+p('M110 34 L112 '+(y+9)+' L95 36Z',grad(inner),tint(inner,-.2),1);
 };
 const floppy=(c)=>p('M44 36 Q20 20 16 46 Q9 72 24 82 Q38 86 43 61Z',grad(c),outline,2.2)+p('M100 36 Q124 20 128 46 Q135 72 120 82 Q106 86 101 61Z',grad(c),outline,2.2);
 const roundEars=(c,inner)=>ci(38,34,16,grad(c),outline,2)+ci(106,34,16,grad(c),outline,2)+ci(38,34,9,grad(inner))+ci(106,34,9,grad(inner));
 const tuft=(c)=>p('M53 30 Q61 17 76 20 Q68 23 70 28 Q82 18 91 27 Q86 28 85 34Z',grad(c),outline,1.5);
 let out='';
 if(kind==='rabbit'){
  const coat='#f2f0f4',pink='#e69aaa';
  // Both ears remain inside y=5..63; the previous negative coordinates are gone.
  const ears=p('M45 58 C25 41 22 12 35 7 C52 1 64 33 65 54Z',grad(coat),'#6b6578',2.2)+p('M79 54 C80 33 92 1 109 7 C122 12 119 41 99 58Z',grad(coat),'#6b6578',2.2)+p('M48 46 C34 33 31 16 38 15 C46 12 56 36 57 49Z',grad(pink),'#cd8799',1.2)+p('M87 49 C88 36 98 12 106 15 C113 16 110 33 96 46Z',grad(pink),'#cd8799',1.2);
  out=shadow+body(coat,tablet(39,104)+badge(94,113))+ears+face(coat,70,40,33)+group(tuft(coat),'translate(0 15) scale(1 .9)')+eyes(54,90,68,'#79503e')+el(72,83,18,10,'#fffafd')+nose(78)+smile(85)+scarf('#3979c7');
 }else if(kind==='cow'){
  const c='#f5eee2';
  const ears=el(26,45,18,11,grad('#7f5a45'),outline)+el(118,45,18,11,grad('#7f5a45'),outline)+el(26,45,10,5,'#dbac9b')+el(118,45,10,5,'#dbac9b')+p('M42 35 Q28 22 37 9 Q40 23 55 26 M89 26 Q104 23 107 9 Q116 22 102 35Z',grad('#ecd3a5'),outline,2);
  out=shadow+body(c,badge(), '#e2cfc0')+ears+face(c)+p('M33 47 Q40 27 61 27 Q67 43 52 54 L43 68 Q27 64 33 47Z',grad('#81614e'))+tuft(c)+eyes(54,90,62)+el(72,83,29,16,grad('#e7b4b3'),'#af8181',1.5)+el(58,81,4.3,5.2,'#9f666b')+el(86,81,4.3,5.2,'#9f666b')+p('M65 88Q72 94 79 88','none','#80525c',2)+scarf('#5c8e6b');
 }else if(kind==='chicken'||kind==='rooster'){
  const rooster=kind==='rooster',c=rooster?'#dfa56c':'#fff0cc',comb=rooster?'#ca4842':'#e66b59';
  const tail=rooster?p('M43 115 Q9 102 11 70 Q26 58 37 82 Q15 43 36 40 Q57 59 54 99Z',grad('#37857e'),outline,2):p('M43 116 Q19 102 21 88 Q34 89 46 99Z',grad(c),outline,1.8);
  out=shadow+tail+el(72,109,34,26,grad(c),outline)+el(45,127,15,7,grad('#e6aa56'),'#a36c34',1.6)+el(99,127,15,7,grad('#e6aa56'),'#a36c34',1.6)+el(47,109,15,18,grad(c),outline,1.7)+el(97,109,15,18,grad(c),outline,1.7)+p(rooster?'M43 34 Q30 14 43 12 L57 20 Q54 4 66 5 Q80 5 77 20 Q95 7 102 17 Q107 26 93 36Z':'M49 34 Q35 12 50 13 Q59 9 64 23 Q72 5 82 13 Q91 14 88 27 Q98 19 101 26 L94 36Z',grad(comb),'#aa4a42',1.7)+face(c,62,39,35)+eyes(55,89,60,'#80542f')+p('M59 75 Q72 70 85 75 L72 90Z',grad('#e8a747'),'#b67c31',1.8)+p('M66 89 Q61 101 72 102 Q83 101 78 89Z',grad(comb),'#ac4d44',1.4)+blush(76)+badge(93,116);
 }else if(kind==='sheep'){
  const wool='#f6eee0',skin='#b69b86';
  const curls=[[37,43,15],[43,27,16],[59,22,17],[76,21,18],[94,26,17],[107,42,16],[109,67,14],[35,67,14]];
  out=shadow+body(wool,badge())+el(22,52,18,9,grad(skin),outline)+el(122,52,18,9,grad(skin),outline)+curls.map(([x,y,r])=>ci(x,y,r,grad(wool),'#b9b0a2',1.4)).join('')+face(skin,63,32,36)+eyes(56,88,63,'#705449',.88)+el(72,82,20,13,grad('#d9c2ae'))+nose(78)+smile(84)+blush(79)+scarf('#7693ad');
 }else if(kind==='goat'){
  const c='#d6c1aa';
  out=shadow+body(c,badge())+el(25,47,16,9,grad(c),outline)+el(119,47,16,9,grad(c),outline)+p('M40 37 Q25 23 37 7 Q48 14 55 30 M89 30 Q96 14 107 7 Q119 23 104 37Z',grad('#b28f64'),'#725d47',2)+p('M40 18L48 23M38 25L51 29M104 18L96 23M106 25L93 29','none','#79624b',1.8)+face(c)+tuft(c)+eyes()+el(72,81,23,14,grad('#f1e2d0'))+nose(78)+smile(83)+p('M64 92 Q65 112 72 119 Q80 109 80 92Z',grad('#eee0cc'),'#8f7968',1.6)+blush()+scarf('#437d81');
 }else if(kind==='pig'){
  const c='#efb9c3';
  out=shadow+body(c,badge())+pointEars(c,'#da8ea4')+face(c)+eyes(54,90,61,'#895764')+el(72,81,23,15,grad('#de91a6'),'#ae6f83',1.8)+el(62,80,4,5,'#8d5369')+el(82,80,4,5,'#8d5369')+p('M65 93 Q72 99 79 93','none','#875061',2.3)+blush(76)+scarf('#658cc3');
 }else if(kind==='fish'){
  const c='#65bfc5';
  out=shadow+p('M43 63 Q21 37 9 44 Q18 66 13 80 Q7 99 10 105 Q32 101 43 83Z',grad('#efa95d'),'#9f7041',2)+p('M58 43 Q63 16 86 19 Q96 23 101 46Z',grad('#e4ba62'),'#9d8347',2)+el(80,77,46,36,grad(c),'#387e8a',2.4)+p('M55 63 Q39 83 62 99 Q76 92 71 78Z',grad('#4d9ea8'),'#387e8a',1.8)+p('M48 56 Q40 66 48 76 M58 50 Q50 59 57 69','none','#e0f2ec88',2)+eyes(82,106,66,'#317d91',.83)+p('M86 88 Q98 99 109 87','none','#37525b',2.5)+shine(64,47,12,4)+ci(119,27,7,'#b7e9eb','#75bac4',1.5)+ci(132,14,4,'#b7e9eb','#75bac4',1.3)+badge(86,109);
 }else if(kind==='cat'||kind==='fox'||kind==='dog'||kind==='panda'){
  const fox=kind==='fox',dog=kind==='dog',panda=kind==='panda',c=fox?'#de9255':dog?'#d6ab81':panda?'#f4f2ef':'#dca46e';
  const ears=dog?floppy('#8c6045'):panda?roundEars('#4b505c','#6d7380'):pointEars(c,fox?'#f4c0a5':'#e8b4a7',fox);
  const mask=fox?p('M31 63 Q49 59 72 81 Q95 59 113 63 Q109 94 72 99 Q35 94 31 63Z',grad('#fff0dc')):panda?el(53,63,13,15,grad('#535965'))+el(91,63,13,15,grad('#535965')):'';
  const marks=kind==='cat'?p('M72 31V42 M60 31L64 42 M84 31L80 42 M34 66L43 69 M34 76L43 76 M110 66L101 69 M110 76L101 76','none','#9c693d',2.6):'';
  const tail=fox?p('M100 123 Q128 124 132 101 Q136 83 125 83 Q122 103 99 105Z',grad(c),outline,1.7)+p('M122 104 Q129 95 125 83 Q137 84 132 102Z','#fff0dc'):dog?p('M101 119 Q126 117 124 99','none','#946b4e',10):'';
  out=shadow+tail+body(panda?'#777b84':c,tablet(39,105)+badge(),panda?'#f4f2ef':'#ffffff45')+ears+face(c)+marks+mask+eyes(54,90,62,panda?'#645b57':'#865840')+el(72,82,20,13,grad(panda?'#fcfaf6':fox?'#fff1db':'#f7dfc5'))+p('M64 76 Q72 73 80 76 L72 83Z','#5f4542','#5f4542',1.2)+p('M72 82V86 M63 86Q68 91 72 86Q76 91 81 86','none','#6b4b46',2)+smile(90)+blush(80)+scarf(fox?'#517fa6':panda?'#6d9b91':'#437eae');
 }else if(kind==='owl'){
  const c='#ad886b';
  out=shadow+el(72,104,35,29,grad(c),outline,2)+el(72,105,24,24,grad('#ecd5b4'))+el(40,105,14,21,grad('#8f6f59'),outline,1.7)+el(104,105,14,21,grad('#8f6f59'),outline,1.7)+p('M36 37L28 12L55 29 Q72 23 89 29L116 12L108 37Q122 66 106 87Q72 106 38 87Q22 66 36 37Z',grad(c),outline,2)+el(51,60,18,19,grad('#eee2cf'),'#91735b',1.3)+el(93,60,18,19,grad('#eee2cf'),'#91735b',1.3)+eyes(51,93,60,'#ad8045',1.05)+p('M64 78 Q72 73 80 78 L72 91Z',grad('#e0ad56'),'#a57736',1.5)+p('M52 129L44 136H61L62 129 M82 129L83 136H100L92 129Z',grad('#e0ad56'),'#a57736',1.5)+p('M56 108l6 5 6-5 M76 108l6 5 6-5','none','#bfa78b',2)+badge(93,111);
 }else if(kind==='bee'||kind==='robot'){
  const bee=kind==='bee',c=bee?'#f5b74f':'#a0c8d9',dark=bee?'#bd762f':'#52758c';
  const wings=bee?'<g class="bk-bot-wing">'+p('M40 77Q12 73 8 51Q7 29 25 35Q43 41 51 70Z',grad('#c9edf5'),'#8ab8ca',1.8)+p('M23 45L39 65','none','#91bbcf',1.7)+'</g><g class="bk-bot-wing r">'+p('M104 77Q132 73 136 51Q137 29 119 35Q101 41 93 70Z',grad('#c9edf5'),'#8ab8ca',1.8)+p('M121 45L105 65','none','#91bbcf',1.7)+'</g>':'';
  out=shadow+wings+el(72,108,32,26,grad(c),dark,2.2)+paws(c)+el(38,109,11,14,grad(c),dark,1.8)+el(106,109,11,14,grad(c),dark,1.8)+(bee?p('M43 110Q72 121 101 110L98 121Q72 131 46 121Z','#41505d'):'')+p(bee?'M55 35L43 12 M89 35L101 12':'M72 31V12','none','#465968',4)+(bee?ci(42,11,6,grad('#f18b45'),dark,1.4)+ci(102,11,6,grad('#f18b45'),dark,1.4):ci(72,11,6,grad('#efb353'),dark,1.4))+rr(22,49,14,31,7,grad(c),dark,2)+rr(108,49,14,31,7,grad(c),dark,2)+rr(30,26,84,67,25,grad(c),dark,2.5)+rr(40,38,64,43,15,grad('#304e63',.1,.32),'#1f3447',1.5)+p('M46 44Q62 36 87 44','none','#9cdaeb44',2.5)+'<g class="bk-bot-eye">'+rr(51,54,12,8,3.5,grad('#9df1f1'),'#76cbd2',.8)+rr(81,54,12,8,3.5,grad('#9df1f1'),'#76cbd2',.8)+ci(54,56,1.2,'#fff')+ci(84,56,1.2,'#fff')+'</g>'+p('M66 70Q72 73 78 70','none','#d5fcfa',2)+rr(61,103,22,15,5,'#d9eef1','#55768b',1.6)+ci(67,110,2.4,'#6da6aa')+ci(77,110,2.4,'#e6a14e');
 }else{
  const professionalPalette={"sales":["#456d84","#d9ae8b","#504238"],"export":["#54657e","#be9475","#3e3835"],"customs":["#5e6b7b","#e4bf9f","#635046"],"accounting":["#657c6e","#deb392","#594b3f"],"finance":["#324f69","#c79b7f","#403b36"],"purchasing":["#7b7561","#d3ab88","#695344"],"quality":["#719390","#edd0b5","#51433b"],"warehouse":["#8f7755","#c8a07a","#483f36"],"production":["#687d89","#d5b091","#4b433e"],"support":["#64849c","#e6bc9d","#765548"],"it":["#536579","#d4af91","#46413d"],"hr":["#7e6e81","#e2b99b","#594840"],"marketing":["#8b7367","#bf987d","#4c423b"]}[kind];
  const skin=professionalPalette?.[1]||(kind==='manager'?'#b98969':kind==='vet'?'#f0c6a9':'#dcb18e'),hair=professionalPalette?.[2]||(kind==='vet'?'#795344':'#574238');
  const jacket=professionalPalette?.[0]||({scientist:'#eaf1f4',manager:'#3e5878',vet:'#75a69c',logistics:'#e4a044',agronomist:'#7c986b'}[kind]||'#7794ad');
  const clothes=p('M36 135Q32 107 48 98 L61 92H83L96 98Q112 107 108 135Z',grad(jacket),outline,2)+p('M61 94L72 113L83 94Z','#f9f4eb','#667782',1.4)+rr(68,87,8,14,4,grad(skin))+p('M48 105L51 133M96 105L93 133','none',tint(jacket,-.24),1.8);
  const female=gender==='female';
  const hairBack=female?p('M34 66Q24 22 63 17Q103 11 111 44L115 89Q115 104 103 114L91 99L91 57L51 57L51 99L38 114Q27 106 29 89Z',grad(hair),'#5e493e',1.8):'';
  const head=el(36,67,8,12,grad(skin),'#9e755d',1.5)+el(108,67,8,12,grad(skin),'#9e755d',1.5)+rr(39,27,66,69,29,grad(skin),'#9e755d',1.8)+p(female?'M36 59Q29 20 65 18Q110 14 109 59L100 51Q92 41 85 32Q69 45 48 42L44 65Z':kind==='vet'?'M36 58Q29 20 65 19Q111 16 109 61L100 50Q92 34 85 33Q68 43 49 42L45 65Z':'M37 54Q30 20 69 18Q111 18 107 54L98 48L90 34Q68 46 45 40L43 55Z',grad(hair), '#5e493e',1.8)+shine(60,27,11,3)+eyes(58,86,61,'#705040',.88)+p('M72 68L68 75Q72 78 76 75','none','#b48770',1.7)+blush(78)+smile(82);
  let detail='';
  if(kind==='scientist')detail=p('M54 99L47 112L60 117L55 135 M90 99L97 112L84 117L89 135','none','#849ca9',1.8)+rr(47,52,22,19,5,'#e6f6fc40','#3e647a',2)+rr(75,52,22,19,5,'#e6f6fc40','#3e647a',2)+p('M69 61H75','none','#3e647a',2)+p('M98 121L105 109V101H112V109L120 124Q121 131 115 131H103Q97 131 98 121Z',grad('#a3dbca'),'#537e82',1.7)+p('M101 121H118','none','#537e82',1.8)+badge(89,120);
  else if(kind==='manager')detail=p('M54 97L49 111L60 116L57 135M90 97L95 111L84 116L87 135','none','#293f58',2)+p('M69 102H75L79 128L72 135L65 128Z',grad('#cf8746'),'#a86639',1.4)+tablet(41,107);
  else if(kind==='vet')detail=p('M53 103V114Q53 126 64 126Q75 126 75 114V107M89 103V123','none','#365866',3)+ci(89,125,5,'#e8f1f0','#365866',1.8)+rr(94,104,13,17,3,'#ecf5f0')+p('M100.5 108V117M96 112.5H105','none','#5e9a87',2);
  else if(kind==='logistics')detail=p('M43 101L47 135M101 101L97 135','none','#fff1ae',5)+p('M37 40Q38 11 72 9Q106 11 107 40Z',grad('#edbd57'),'#a67a35',2)+rr(31,37,82,8,4,grad('#f5ce70'),'#a67a35',1.7)+p('M72 12V35','none','#c7953e',2)+badge(88,116);
  else if(kind==='agronomist')detail=p('M40 38L48 13Q72 5 96 13L104 38Z',grad('#d9be8a'),'#987e55',2)+el(72,40,48,7,grad('#c9ab75'),'#987e55',1.6)+p('M48 32H96','none','#8c714a',3)+p('M94 125V108M94 117Q81 117 85 109Q94 110 94 117M94 120Q107 120 103 110Q94 112 94 120Z',grad('#a4cc80'),'#537b49',1.5)+tablet(42,107);
  else{
   const clipboard=(x=91,y=106,check=false)=>rr(x,y,25,30,4,grad('#a68e73'),outline,1.6)+rr(x+3,y+3,19,24,2,'#f8f5ed')+rr(x+7,y-2,11,5,2,'#778794',outline,1)+p('M'+(x+6)+' '+(y+10)+'h13 M'+(x+6)+' '+(y+15)+'h13 M'+(x+6)+' '+(y+20)+'h9','none','#89949a',1.5)+(check?p('M'+(x+10)+' '+(y+19)+'l3 4 7 -8','none','#54826c',2):'');
   const calculator=()=>rr(92,104,23,32,4,grad('#43546a'),outline,1.6)+rr(96,108,15,7,2,'#cee2d8')+[0,1,2].map(i=>[0,1,2].map(j=>rr(96+i*5,119+j*5,3.6,3.6,1,'#d6dee5')).join('')).join('');
   const folder=(c='#b5a077')=>p('M82 110V105H93L97 110H116V133H82Z',grad(c),outline,1.5)+p('M82 115H119L114 135H79Z',grad(c,.28,.14),outline,1.5)+p('M87 119H105','none','#f7f3e6',2);
   const globe=()=>ci(101,119,15,grad('#88b3bb'),'#426878',1.7)+el(101,119,7,15,'none','#426878',1.4)+p('M86 119H116 M90 112Q101 116 112 112 M90 126Q101 122 112 126','none','#426878',1.3);
   const box=()=>p('M84 114L101 105L118 114L101 124Z',grad('#d3b486'),'#947957',1.4)+p('M84 114V130L101 137V124Z',grad('#bca077'),'#947957',1.4)+p('M101 124L118 114V130L101 137Z',grad('#c5a77a'),'#947957',1.4)+p('M93 110L110 119V127','none','#f4e6c6',2.3);
   const hardhat=(c='#c9a461')=>p('M37 40Q38 11 72 9Q106 11 107 40Z',grad(c),'#806d49',2)+rr(31,37,82,8,4,grad(c,.38,.12),'#806d49',1.6)+p('M72 13V35','none',tint(c,-.18),2);
   const spectacles=rr(47,54,22,14,4,'none','#526372',1.7)+rr(75,54,22,14,4,'none','#526372',1.7)+p('M69 61H75','none','#526372',1.6);
   const tie=(c)=>p('M69 102H75L78 126L72 134L66 126Z',grad(c),tint(c,-.2),1.1);
   const headset=p('M34 67V55Q34 27 72 27Q110 27 110 55V66','none','#405465',3)+rr(29,59,11,19,5,grad('#52677b'),outline,1.4)+rr(104,59,11,19,5,grad('#52677b'),outline,1.4)+p('M110 76Q108 87 89 88','none','#405465',2.4)+ci(87,88,3,'#52677b');
   const screen=rr(85,107,36,25,3,grad('#536b7e'),outline,1.6)+rr(89,111,28,17,2,'#dcecef')+p('M95 115L91 119L95 123 M111 115L115 119L111 123 M105 114L101 124','none','#426c7d',1.7)+p('M103 132V135 M92 136H114','none','#405465',2.4);
   const chart=rr(85,105,33,31,4,'#f1f4f2',outline,1.5)+p('M90 129H113 M91 111V129','none','#84919a',1.2)+rr(95,120,4,8,1,'#729a94')+rr(102,115,4,13,1,'#6285a4')+rr(109,110,4,18,1,'#b99768')+p('M94 117L102 110L111 108','none','#52677b',1.4);
   const gear=ci(104,121,13,grad('#b9c5cb'),'#566a77',2)+[0,45,90,135,180,225,270,315].map(a=>group(rr(101,104,6,6,1,'#a5b3bd','#566a77',.9),'rotate('+a+' 104 121)')).join('')+ci(104,121,5,'#687d89','#566a77',1);
   const idcard=rr(87,107,25,29,4,'#eef3f4','#6f7f8b',1.4)+ci(99.5,116,4,'#8198a7')+p('M93 124Q99.5 119 106 124V128H93Z','#8198a7')+p('M92 132H107','none','#9ba8b0',1.4);
   if(kind==='sales')detail=tie('#547b85')+chart;
   else if(kind==='export')detail=tie('#8b9a9c')+globe;
   else if(kind==='customs')detail=tie('#77879b')+clipboard(90,105,true);
   else if(kind==='accounting')detail=spectacles+calculator();
   else if(kind==='finance')detail=tie('#8d8067')+chart+spectacles;
   else if(kind==='purchasing')detail=folder('#b5a281')+badge(66,117);
   else if(kind==='quality')detail=clipboard(90,105,true)+spectacles;
   else if(kind==='warehouse')detail=hardhat('#d2ab61')+box();
   else if(kind==='production')detail=hardhat('#a5b6c3')+gear;
   else if(kind==='support')detail=headset+badge(89,119);
   else if(kind==='it')detail=spectacles+screen;
   else if(kind==='hr')detail=idcard+folder('#ab9aa6');
   else if(kind==='marketing')detail=p('M86 113L115 103V128L86 118Z',grad('#d8b17e'),outline,1.6)+rr(81,112,9,9,2,'#60788a',outline,1.3)+p('M94 120L97 134H104L102 122','none','#60788a',4)+p('M119 109L126 105 M120 116H128 M119 123L126 127','none','#8b7a65',2);
  }
  out=shadow+hairBack+clothes+head+detail;
 }
 return '<svg class="bk-bot-art" viewBox="0 0 144 144" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>'+defs+'</defs>'+out+'</svg>';
}
const mascots=mascotLabels.map(([id,tr,en])=>[id,tr,en,makeMascot(id,'male')]);
const femaleMascots=new Map(mascotLabels.slice(15).map(([id])=>[id,makeMascot(id,'female')]));
const genderFor=value=>['female','male'].includes(value)?value:'';
const artFor=(m,gender)=>gender==='female'?(femaleMascots.get(m[0])||m[3]):m[3];
let mascotArtSequence=0;
const mascotMarkup=svg=>svg.replaceAll('__MASCOT__','bkMascot'+(++mascotArtSequence)+'_');
const mascotFor=id=>mascots.find(m=>m[0]===id)||mascots[0];
function mascotPicker(selected,gender){
 const card=m=>{const [id,tr,en]=m;return '<button type="button" class="bk-mascot-card" data-bot-mascot="'+id+'" aria-pressed="'+(id===selected)+'">'+mascotMarkup(artFor(m,gender))+'<span>'+t(tr,en)+'</span><span class="bk-mascot-check" aria-hidden="true">✓</span></button>'};
 const group=(tr,en,items)=>'<div class="bk-mascot-category"><h4>'+t(tr,en)+'</h4><div class="bk-mascot-grid" role="group" aria-label="'+t(tr,en)+'">'+items.map(card).join('')+'</div></div>';
 const genderButton=(id,tr,en)=>'<button type="button" class="bk-mascot-gender-btn" data-bot-gender="'+id+'" aria-pressed="'+(gender===id)+'">'+t(tr,en)+'</button>';
 return '<section class="bk-mascot-picker"><div class="bk-mascot-heading"><div><strong>'+t('Kişisel maskotunuz','Your personal mascot')+'</strong><small>'+t('Önce meslek karakterinizin görünümünü seçin. Hayvan ve robot maskotları bu tercihten bağımsızdır.','Choose the appearance of your professional character first. Animals and robots are independent of this preference.')+'</small></div></div><div class="bk-mascot-gender" role="group" aria-label="'+t('Maskot cinsiyeti','Mascot gender')+'"><span>'+t('Maskot cinsiyeti','Mascot gender')+'</span><div>'+genderButton('female','Kadın','Female')+genderButton('male','Erkek','Male')+'</div></div>'+(gender?group('Meslek karakterleri','Professional characters',mascots.slice(15)):'<p class="bk-mascot-gender-note">'+t('Meslek karakterlerini görmek için kadın veya erkek seçin.','Choose female or male to view professional characters.')+'</p>')+group('Hayvanlar ve robotlar','Animals and robots',mascots.slice(0,15))+'</section>';
}
function applyMascot(id,gender){
 const m=mascotFor(id),g=genderFor(gender);
 if(root.dataset.mascot!==m[0]||root.dataset.mascotGender!==g){launcher.innerHTML=mascotMarkup(artFor(m,g));avatar.innerHTML=mascotMarkup(artFor(m,g));root.dataset.mascot=m[0];root.dataset.mascotGender=g}
 for(const b of document.querySelectorAll('[data-bot-mascot]'))b.setAttribute('aria-pressed',String(b.dataset.botMascot===m[0]));
}

const root=make('div','');root.id='bkBirBot';root.hidden=true;
const panel=make('section','bk-bot-panel');panel.id='bkBirBotPanel';panel.hidden=true;panel.setAttribute('aria-label','BİRBot');
const head=make('div','bk-bot-head'),avatar=make('span');avatar.innerHTML=mascotMarkup(mascots[0][3]);
const headCopy=make('div');headCopy.append(make('b','','BİRBot'),make('small','',''));
const closeButton=button('×',()=>setOpen(false),'bk-bot-close');closeButton.setAttribute('aria-label','Kapat / Close');
head.append(avatar,headCopy,closeButton);const body=make('div','bk-bot-body');panel.append(head,body);
const speech=make('span','bk-bot-sr');speech.setAttribute('role','status');speech.setAttribute('aria-live','polite');
const greeting=button('',()=>setOpen(true),'bk-bot-greeting');greeting.hidden=true;
const launcher=button('',()=>setOpen(!opened),'bk-bot-launch');launcher.innerHTML=mascotMarkup(mascots[0][3]);launcher.setAttribute('aria-controls',panel.id);launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','BİRBot — yardım / help');
root.append(panel,speech,greeting,launcher);document.body.append(root);
let opened=false,view='home',stepIndex=0,contextKey='',owner='',greeted=false,noticeTimer=0,highlightTimer=0,highlight=null,lastNotice=null,scheduled=false,scanTimer=0,question='',articleId='',articleBack='library',lastGreeting=0,roleKey='';
const activeUser=()=>{try{return session?.user?.id&&memberRole&&!$b('.shell')?.classList.contains('hidden')?session.user.id:''}catch{return ''}};
const context=()=>window.BK?.helpContext?.()||{page:document.documentElement.dataset.panelPage||'home'};
const prefsKey=()=>{const id=activeUser();return id?'bk-birbot-v1:'+id:null};
const defaults=()=>({enabled:true,motion:true,alerts:true,mascot:'bee',mascotGender:''});
function read(){try{const p=JSON.parse(localStorage.getItem(prefsKey())||'{}');return {enabled:p.enabled!==false,motion:p.motion!==false,alerts:p.alerts!==false,mascot:mascotFor(p.mascot)[0],mascotGender:genderFor(p.mascotGender)}}catch{return defaults()}}
function write(p){const key=prefsKey();if(!key)return false;try{localStorage.setItem(key,JSON.stringify(p));return true}catch{return false}}
function settingsHTML(){
 const p=read(),row=(k,a,b)=>'<label><input type="checkbox" data-bot-pref="'+k+'" '+(p[k]?'checked':'')+'> <span>'+t(a,b)+'</span></label>';
 return '<div class="bk-bot-settings">'+row('enabled','BİRBot görünsün','Show BİRBot')+row('motion','Maskot animasyonu','Mascot animation')+row('alerts','Otomatik hata ve yardım uyarıları','Automatic error and help alerts') +mascotPicker(p.mascot,p.mascotGender)+'<button class="btn" type="button" data-bot-reset>'+t('Varsayılan ayarlar','Default settings')+'</button><small>'+t('Tercihler bu cihazda hesabınıza özeldir. Sesli komut desteklenen tarayıcıda mikrofonla çalışır; komut önce metne çevrilir, Sor düğmesiyle onaylanır. BİRBot otomatik kayıt değiştirmez.','Preferences are personal to this device. BİRBot does not change records.')+'</small></div>';
}
function setOpen(next){
 if(!next){stopVoice();stopSpokenAnswer()}if(next&&root.hidden)return;
 opened=!!next;panel.hidden=!opened;root.dataset.open=String(opened);launcher.setAttribute('aria-expanded',String(opened));
 hideSpeech();if(opened){draw();window.BKCompanyKnowledge?.refresh().then(()=>{if(opened&&['answer','library','article'].includes(view))draw()}).catch(()=>{})}
}
function hideSpeech(){clearTimeout(noticeTimer);if(speech.textContent)speech.textContent='';greeting.hidden=true;root.dataset.notice='false'}
function say(message,kind='info',duration=8500){
 if(root.hidden)return;clearTimeout(noticeTimer);
 if(kind==='error')setAlert(true);
 if(!opened){speech.textContent=message;greeting.textContent=message;greeting.hidden=false;root.dataset.notice='true'}
 noticeTimer=setTimeout(hideSpeech,duration);
}
function setAlert(active){
 launcher.dataset.alert=String(active);
 launcher.setAttribute('aria-label',active?t('BİRBot — kontrol edilmesi gereken alanlar var','BİRBot — items need attention'):t('BİRBot — yardım aç','BİRBot — open help'));
}
function clearHighlight(){clearTimeout(highlightTimer);if(highlight)highlight.classList.remove('bk-bot-target');highlight=null}
function reset(){setOpen(false);hideSpeech();clearHighlight();lastNotice=null;setAlert(false);view='home';stepIndex=0;contextKey='';owner='';greeted=false;lastGreeting=0;question='';articleId='';roleKey='';root.hidden=true;if(root.parentElement!==document.body)document.body.append(root)}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}
function sync(){
 const id=activeUser(),c=context(),p=read();
 if(!id){if(owner||!root.hidden)reset();return}applyMascot(p.mascot,p.mascotGender);
 if(id!==owner||roleKey!==memberRole){owner=id;roleKey=memberRole;contextKey='';greeted=false;lastGreeting=0;lastNotice=null;question='';articleId='';setAlert(false);view='home';stepIndex=0}
 const dock=$b('#drawerRoot .drawer'),dh=dock?.querySelector('.drawer-head');
 const hidden=!p.enabled||c.page==='vault'||c.drawerType==='vault'||document.documentElement.dataset.bkMobileMenu==='open'||!!$b('dialog[open],#bkGuide')||!$b('#panelBoot')?.classList.contains('hidden');
 if(hidden){setOpen(false);hideSpeech();root.hidden=true;return}
 if(dh){const mobile=matchMedia('(max-width:780px)').matches,tools=dh.querySelector('.bk-inline');if(mobile&&tools){if(root.parentElement!==tools)tools.append(root)}else if(root.parentElement!==dock||dh.nextElementSibling!==root)dh.after(root);root.classList.add('bk-bot-drawer');root.style.setProperty('--bk-bot-drawer-bottom',Math.max(54,(dock.querySelector('.drawer-foot')?.offsetHeight||54)+8)+'px')}
 else{if(root.parentElement!==document.body)document.body.append(root);root.classList.remove('bk-bot-drawer')}
 root.hidden=false;root.dataset.motion=p.motion?'on':'off';headCopy.lastElementChild.textContent=t('Dış Ticaret Asistanı','Foreign Trade Assistant');
 const k=[c.page,c.drawerType,c.hasDraft,c.purpose,c.docTab,c.crmTab,c.quotesTab].join('|');
 if(k!==contextKey){contextKey=k;view='home';stepIndex=0;lastNotice=null;setAlert(false);clearHighlight();if(opened)draw()}
 if(!greeted){greeted=true;lastGreeting=Date.now();if(p.alerts&&!opened&&c.page==='home')say(t('Hoş geldin! Bir konuda yardıma ihtiyacın var mı?','Welcome! Need help with anything?'),'info',5500)}
}
const allowedControl=el=>!!el&&!el.disabled&&!el.readOnly&&!['hidden','password','file','button','submit','reset','image'].includes(el.type);
function fieldLabel(el){
 const label=el.getAttribute('aria-label')||el.labels?.[0]?.textContent||el.closest('.field')?.querySelector('label')?.textContent||el.closest('label')?.textContent||el.name||t('Alan','Field');
 return String(label).replace(/\s+/g,' ').trim().slice(0,100);
}
function nativeMessage(el){
 const v=el.validity,name=fieldLabel(el);
 if(v?.valueMissing||(el.required&&typeof el.value==='string'&&!el.value.trim()))return name+': '+t('bu alanı doldurun.','complete this field.');
 if(v?.typeMismatch)return name+': '+t('giriş biçimini kontrol edin.','check the input format.');
 if(v?.rangeUnderflow||v?.rangeOverflow||v?.stepMismatch||v?.badInput)return name+': '+t('izin verilen sayı aralığını veya birimi kontrol edin.','check the allowed number range or unit.');
 return name+': '+t('geçerli bir değer girin.','enter a valid value.');
}
function scan(){
 const c=context(),scope=$b('#drawerRoot #editForm')||(c.page==='documents'&&c.hasDraft?$b('#content'):null);
 if(!scope||c.page==='vault'||c.drawerType==='vault'||memberRole==='viewer')return {issues:[],scope:false,review:false};
 const doc=c.page==='documents'&&c.hasDraft&&!c.drawerType?window.BK?.assistantIssues?.():null;
 const issues=[],seen=new Set();
 for(const issue of doc?.issues||[]){const el=$b(issue.selector,scope);issues.push({selector:issue.selector,el,message:issue.message});if(el)seen.add(el)}
 for(const el of scope.querySelectorAll('input,select,textarea')){if(!allowedControl(el)||seen.has(el)||!el.willValidate)continue;if(!el.validity.valid||(el.required&&typeof el.value==='string'&&!el.value.trim())){seen.add(el);issues.push({el,message:nativeMessage(el)})}}
 if(c.drawerType==='contacts'){const el=$b('[name="email"]',scope);if(allowedControl(el)&&!seen.has(el)&&el.value.trim()&&typeof contactEmails==='function'&&!contactEmails(el.value).length)issues.push({el,message:t('En az bir geçerli e-posta adresi girin.','Enter at least one valid email address.')})}
 return {issues,scope:true,review:!!doc?.review};
}
function targetOf(selector){if(!selector)return null;try{return $b(selector,$b('#drawerRoot .drawer'))||$b(selector,$b('#content'))||$b(selector)}catch{return null}}
function reveal(el,message,focus=true){
 if(!el||!el.isConnected||el.closest('#authGate')||el.type==='password'||el.closest('#bkBirBot'))return false;
 setOpen(false);hideSpeech();clearHighlight();
 for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 if(!el.getClientRects().length&&el.closest('#bkMobileActionPanel')){$b('[data-mobile-actions]')?.click()}
 if(!el.getClientRects().length)return false;
 el.scrollIntoView({block:'center',inline:'nearest',behavior:read().motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
 highlight=el;el.classList.add('bk-bot-target');highlightTimer=setTimeout(clearHighlight,9000);
 if(focus&&!el.disabled&&!el.readOnly&&el.matches('input,select,textarea,button,a[href]')){try{el.focus({preventScroll:true})}catch{el.focus()}}
 if(message)say(message,'info',6500);
 return true;
}
function openIssue(issue){
 const el=issue.el?.isConnected?issue.el:targetOf(issue.selector);
 if(!reveal(el,t('Bu alanı kontrol edin.','Check this field.'))){view='problem';lastNotice={message:t('Bu alan şu anda görünmüyor. İlgili belge veya kayıt bölümünü açın.','This field is not currently visible. Open the related document or record section.'),kind:'info'};setOpen(true)}
}
function guideFor(){
 const c=context(),h=window.BKHelp;
 if(c.drawerType&&h?.drawerGuides?.[c.drawerType]){const g=h.drawerGuides[c.drawerType];return window.BKI18n?.englishGuide?.(c,g,'all')||g}
 if(c.page==='documents'&&c.hasDraft&&c.purpose==='proforma')return {title:t('Proforma hazırlama','Prepare a quotation'),intro:t('Müşteri, ürün ve fiyat bilgilerini tamamlayın.','Complete the customer, product and price information.'),steps:[{title:t('Müşteri ve belge bilgisi','Customer and document details'),body:t('Firma, ülke, referans ve proforma tarihini kontrol edin.','Check company, country, reference and quotation date.'),target:'[data-df="company"]'},{title:t('Ürün ve fiyat','Product and price'),body:t('Ürün, HS kodu, net kg ve satış fiyatını girin.','Enter product, HS code, net weight and sales price.'),target:'.bk-products'},{title:t('Çıktı ve kayıt','Export and save'),body:t('Bilgileri doğrulayın ve mevcut kaydetme veya Excel/PDF düğmelerini kullanın.','Verify the information and use the existing save or export buttons.'),target:'.bk-v35-quick-output'}]};
 if(c.page==='documents'&&c.hasDraft&&h?.docGuides?.[c.docTab]){const g=h.docGuides[c.docTab];return window.BKI18n?.englishGuide?.(c,g,c.docTab)||g}
 if(c.page==='settings')return {title:t('Ayarlar','Settings'),intro:t('Görünüm, bildirimler, şirket ve BİRBot tercihlerini yönetin.','Manage display, alerts, company and BİRBot preferences.'),steps:[{title:t('Görünüm','Appearance'),body:t('Temayı ve dili seçin.','Choose theme and language.'),target:'#bkSettingsTheme'},{title:t('Bildirimler','Notifications'),body:t('Bildirim türlerini ve hatırlatma sürelerini seçin.','Choose alerts and lead times.'),target:'[data-enhancement="notification-settings"]'},{title:'BİRBot',body:t('Asistanın hareketini veya uyarılarını kapatabilirsiniz.','You can turn off the assistant animation or alerts.'),target:'.bk-bot-settings'}]};
 const g=h?.pageGuides?.[c.page]||h?.pageGuides?.home;
 return g&&(window.BKI18n?.englishGuide?.(c,g,'all')||g);
}
function showStep(s){
 const c=context();
 if(!s)return;
 if(c.page==='quotes'&&s.section&&['quotes','contacts'].includes(s.section)&&c.quotesTab!==s.section)$b('[data-action="tab-'+s.section+'"]')?.click();
 if(c.page==='crm'&&s.section&&['customers','opportunities','activities','followups','follow'].includes(s.section)&&c.crmTab!==s.section)$b('[data-bk="crm-tab"][data-bkid="'+s.section+'"]')?.click();
 requestAnimationFrame(()=>{let el=targetOf(s.target);const after=context();if(!el&&after.page==='documents'&&!after.hasDraft)el=targetOf('[data-bk="doc-new"]');if(!reveal(el,t('İlgili işlem burada.','The related action is here.'),false)){view='guide';setOpen(true);body.append(make('p','bk-bot-note',t('Bu alan için önce ilgili kaydı veya mobil detay kartını açın.','Open the related record or mobile detail card first.')))}});
}
function menuRow(label,fn){const b=button('',fn,'');b.append(make('span','',label),make('span','','›'));return b}
function sectionTitle(label){body.append(make('h3','',label))}
function back(){view='home';draw()}
function knowledgeData(){
 const permitted=!!activeUser(),sales=permitted&&['admin','editor'].includes(memberRole);
 if(!permitted)return {sales:false};
 const only=a=>Array.isArray(a)?a:[];
 return {sales,documents:sales?only(state.documents):[],products:sales?only(state.products):[],customers:sales?only(state.customers):[],warranties:sales?only(state.doc_settings).filter(x=>typeof x.id==='string'&&x.id.startsWith('warranty-')&&Array.isArray(x.rows)):[],orders:only(state.orders),quotes:only(state.quotes),ports:only(state.ports),contacts:only(state.contacts),shortcuts:only(state.shortcuts),labels:only(state.labels),tasks:sales?only(state.dashboard_tasks):[],stock:x=>stock(x),quoteParts:x=>quoteParts(x),quoteGroup:x=>quoteGroup(x),today:localDate(),calc:d=>window.BK.calcDoc(d)};
}
function feedbackIntent(value){
 const q=String(value||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 if(/\b(?:oneri(?:m|yi|si)? (?:var|gonder|bildir)|iyilestirme onerisi|geri bildirim (?:gonder|ver)|ozellik istegi|suggestion|feature request)\b/.test(q))return 'suggestion';
 if(/\b(?:sorun bildir|hata bildir|bug report|report (?:a )?(?:bug|issue|problem)|(?:burada|surada|bu sayfada|bu ekranda|burasi) (?:bir )?(?:hata|sorun|problem|sikinti)(?: var| oluyor| olustu)?|(?:hata|sorun|problem|sikinti) var|calismiyor|kaydetmiyor|acilmiyor|yuklenmiyor|gozukmuyor|gorunmuyor|hata aliyorum|hata veriyor)\b/.test(q))return 'bug';
 return '';
}
function openFeedback(mode='new',text='',category='bug'){
 const feedback=window.BKFeedback;if(!feedback)return;
 const context=feedback.currentContext();setOpen(false);
 const subject=text.trim().slice(0,160);
 feedback.open(mode,context,text?{category,subject,description:text}:null);
}
function openOperations(kind){if(!window.BKOperations||window.BKFeatureCenter?.available(kind,true)===false)return;setOpen(false);window.BKOperations.open(kind)}
function ask(value){question=String(value||'').trim().slice(0,300);if(!question)return;const opq=question.toLocaleLowerCase('tr');const qnorm=opq.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');if(['admin','editor'].includes(memberRole)&&window.BKOpsSuite&&/evrak.*(?:karsilastir|okuma|oku|dosya)|(?:fatura|packing|konşimento|konsimento|beyanname|sertifika).*karsilastir/.test(qnorm)&&!/revizyon/.test(qnorm)){setOpen(false);window.BKOpsSuite.documentCheck();return}if(window.BKFlow&&['admin','editor'].includes(memberRole)){const q=opq.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');let action='',seed={};if(/fiyat gecmisi|fiyat artisi|onceki fiyat|eski fiyat|fiyat.*ne kadar.*art/.test(q)){action='prices';const matches=(state.products||[]).filter(p=>[p.name,p.code].some(n=>String(n||'').length>3&&q.includes(String(n).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'))));if(matches.length===1)seed.id=matches[0].id}else if(/revizyon|evrak.*karsilastir/.test(q))action='revision';else if(/siparis.*gorev|kontrol listesi|siparis.*kontrol adim|zaman cizelgesi|yukleme plani/.test(q))action='tasks';else if(/forwarder.*performans|forwarder.*istatistik/.test(q))action='performance';else if(/booking.*talep|rezervasyon.*talep/.test(q)&&drawer?.type==='orders'&&!drawer.isNew){action='booking';seed.id=drawer.id}if(action){if(window.BKFeatureCenter?.available(action,true)===false)return;setOpen(false);window.BKFlow.show(action,seed);return}}if(/günlük (?:iş|çalışma) özeti|bugün ne yapmalıyım|günlük özet/.test(opq)){openOperations('daily');return}if(/navlun (?:tekliflerini |fiyatlarını )?karşılaştır|navlun karşılaştırması/.test(opq)){openOperations('compare');return}if(/satış analizi|satış analisti|satış raporu/.test(opq)&&['admin','editor'].includes(memberRole)){openOperations('sales');return}if(/personel eğitimi|eğitim merkezi/.test(opq)){openOperations('training');return}if(/(?:e-posta|email|outlook|mail) (?:hazırla|oluştur)|(?:fiyat|navlun) (?:talebi|iste)/.test(opq)&&['admin','editor'].includes(memberRole)){setOpen(false);window.BKOperations?.open('mail',{kind:/ürün|tedarikçi|hammadde/.test(opq)?'product':'freight'});return}if(/evrak denetimi|evrak kontrolü|evrakları kontrol et|belgeleri kontrol et/i.test(question)){view='audit';draw();return}const category=feedbackIntent(question);if(category&&window.BKFeedback){openFeedback('new',question,category);question='';return}view='answer';draw()}
let speechRecognition=null;
function stopVoice(){try{speechRecognition?.abort()}catch{}speechRecognition=null}
let spokenButton=null;
function stopSpokenAnswer(){if(spokenButton){try{window.speechSynthesis?.cancel()}catch{}spokenButton.textContent=t('Cevabı sesli oku','Read answer aloud');spokenButton=null}}
function readAnswerControl(text){
 const b=button(t('Cevabı sesli oku','Read answer aloud'),()=>{
  if(spokenButton===b){stopSpokenAnswer();return}
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast(t('Tarayıcı sesli okumayı desteklemiyor.','Speech synthesis is unavailable.'));return}
  const lang=window.BKI18n?.lang()==='en'?'en':'tr',voices=window.speechSynthesis.getVoices().filter(v=>v.localService===true),voice=voices.find(v=>v.lang.toLowerCase().startsWith(lang));
  if(!voice){toast(t('Bu dil için cihazda yerel ses bulunamadı. Gizli şirket verisi dış ses hizmetine gönderilmez.','No local voice is available for this language. Company data is not sent to a remote voice service.'));return}
  stopSpokenAnswer();const u=new SpeechSynthesisUtterance(String(text).slice(0,6000));u.voice=voice;u.lang=voice.lang;u.rate=.95;spokenButton=b;b.textContent=t('Sesli okumayı durdur','Stop reading');u.onend=u.onerror=()=>{if(spokenButton===b){spokenButton=null;b.textContent=t('Cevabı sesli oku','Read answer aloud')}};try{window.speechSynthesis.speak(u)}catch{stopSpokenAnswer()}
 },'btn');return b;
}
function questionBox(){
 const f=make('form','bk-bot-question'),label=make('label','',''+t('BİRBot’a sor','Ask BİRBot'));label.htmlFor='bkBotQuestion';
 const input=make('input');input.id='bkBotQuestion';input.type='search';input.maxLength=300;input.autocomplete='off';input.placeholder=t('Örn. Konşimento nedir?','E.g. What is a bill of lading?');input.value=question;
 const submit=make('button','btn primary',t('Sor','Ask'));submit.type='submit';
 const row=make('div','bk-bot-question-row');row.append(input);const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(Recognition&&window.BKFeatureCenter?.enabled('voice')!==false){const voice=make('button','btn bk-bot-voice','🎙');voice.type='button';voice.title=t('Sesli komut','Voice input');voice.setAttribute('aria-label',voice.title);voice.addEventListener('click',()=>{if(speechRecognition){stopVoice();voice.textContent='🎙';return}if(!confirm(t('Tarayıcının ses tanıma hizmeti kullanılacak; ses tarayıcı sağlayıcısı tarafından işlenebilir. Devam edilsin mi?','Use browser speech recognition? Audio may be processed by the browser provider. Continue?')))return;try{const who=activeUser(),rec=new Recognition();speechRecognition=rec;rec.lang=window.BKI18n?.lang()==='en'?'en-US':'tr-TR';rec.continuous=false;rec.interimResults=false;rec.onresult=e=>{if(speechRecognition!==rec||!opened||who!==activeUser())return;input.value=String(e.results[0][0].transcript||'').slice(0,300);input.focus()};rec.onerror=()=>{if(speechRecognition===rec){speechRecognition=null;voice.textContent='🎙';toast(t('Ses algılanamadı veya mikrofon izni yok.','Speech unavailable or microphone permission denied.'))}};rec.onend=()=>{if(speechRecognition===rec)speechRecognition=null;voice.textContent='🎙'};rec.start();voice.textContent='■'}catch(e){stopVoice();voice.textContent='🎙';toast(t('Sesli komut bu tarayıcıda çalışmadı.','Voice input did not work in this browser.'))}});row.append(voice)}row.append(submit);f.append(label,row);
 f.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();ask(input.value)});body.append(f)
}
function visit(p){if(!activeUser()||!panelPageAllowed(p))return;setOpen(false);navigate(p)}
function linkButton(label,url){const href=window.BKBirKnowledge?.safeUrl(url);if(!href)return null;const a=make('a','bk-bot-link',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function appendLinks(host,links){if(!links?.length)return;const wrap=make('div','bk-bot-source-links');for(const [label,url] of links){const a=linkButton(label,url);if(a)wrap.append(a)}host.append(wrap)}
function allArticles(){return [...(window.BKBirArticles?.articles||[]),...(window.BKCompanyKnowledge?.articles()||[])]}
function findArticle(id){return allArticles().find(a=>a.id===id)}
function openArticle(id,from){if(!findArticle(id))return;articleId=id;articleBack=from;view='article';draw()}
function articleRows(ids,from){const list=make('div','bk-bot-list');for(const id of ids){const a=findArticle(id);if(a)list.append(menuRow(a.title,()=>openArticle(id,from)))}body.append(list)}
async function openRecord(r){
 const user=activeUser(),kind=r.kind;const p={documents:'documents',products:'products',customers:'crm',orders:'orders',contacts:'quotes',quotes:'quotes',labels:'labels'}[kind];
 if(!user||!p||!panelPageAllowed(p))return;
 if($b('#drawerRoot .drawer')&&!await requestDrawerClose())return;
 if(user!==activeUser()||!panelPageAllowed(p))return;
 const row=Array.isArray(state[kind])?state[kind].find(x=>String(x.id)===r.id):null;
 if(!row||row.deletedAt){toast(t('Kayıt artık bulunamıyor. Tekrar sorgulayın.','The record is no longer available. Search again.'));return}
 setOpen(false);if(kind==='documents'){window.BK?.openDoc(row);return}
 openDrawer(kind,row);
}
function answerView(){
 questionBox();const k=window.BKBirKnowledge;if(!k){body.append(make('p','',t('Bilgi kütüphanesi yüklenemedi.','The knowledge library did not load.')));return}
 let result;try{result=k.search(question,knowledgeData())}catch{body.append(make('p','',t('Sorgu tamamlanamadı. Kayıtları yenileyip tekrar deneyin.','Query failed. Refresh records and try again.')));return}
 const box=make('article','bk-bot-answer');box.append(make('h3','',result.title));for(const p of result.paragraphs||[])box.append(make('p','',p));
 appendLinks(box,result.links);body.append(box);if(window.speechSynthesis)body.append(readAnswerControl([result.title,...(result.paragraphs||[])].join('. ')));
 if(result.records?.length){sectionTitle(t('Kaynak kayıtlar','Source records'));for(const r of result.records){const card=make('div','bk-bot-record');const p={documents:'documents',products:'products',customers:'crm',orders:'orders',contacts:'quotes',quotes:'quotes',labels:'labels'}[r.kind],canOpen=!!(r.id&&p&&panelPageAllowed(p));const summary=canOpen?button('',()=>void openRecord(r),'bk-record-content-click'):make('div','bk-record-content');summary.append(make('b','',r.title||t('Kayıt','Record')),make('span','bk-record-detail',r.detail));card.append(summary);const tools=make('div','bk-bot-toolbar');const a=linkButton(t('Kayıtlı web sitesi','Saved website'),r.link);if(a)tools.append(a);if(tools.childElementCount)card.append(tools);body.append(card)}}
 if(result.articleIds?.length){sectionTitle(t('Ayrıntılı rehberler','Detailed guides'));articleRows(result.articleIds,'answer')}
 body.append(button(t('Bilgi kütüphanesini aç','Open knowledge library'),()=>{view='library';draw()}),button(t('Yardım menüsüne dön','Back to help menu'),back));
}
function libraryView(){
 questionBox();const a=allArticles();sectionTitle(t('Dış ticaret bilgi kütüphanesi','Foreign trade knowledge library'));body.append(make('p','bk-bot-note',a.length+' '+t('konu rehberi. Bilgiler genel çalışma kılavuzu niteliğindedir; resmi şartlar güncel kaynaklardan teyit edilir.','guides. Verify current official requirements with the cited sources.')));articleRows(a.map(x=>x.id),'library');body.append(button(t('Yardım menüsüne dön','Back to help menu'),back));
}
function articleView(){
 const a=findArticle(articleId);if(!a){view='library';libraryView();return}
 const article=make('article','bk-bot-article');article.append(make('h2','',a.title),make('p','bk-bot-article-intro',a.summary));
 for(const [title,content] of a.sections){article.append(make('h3','',title),make('p','',content))}
 if(a.links.length){article.append(make('h3','',t('Kaynaklar / güncel teyit','Sources / current verification')));appendLinks(article,a.links)}
 body.append(article);
 const bar=make('div','bk-bot-toolbar');
 if(a.page&&panelPageAllowed(a.page))bar.append(button(t('İlgili sayfaya git','Open related page'),()=>visit(a.page)));
 bar.append(button(t('Rehberi metin olarak indir','Export guide as text'),()=>{const text=[a.title,a.summary,...a.sections.map(([h,p])=>h+'\n'+p),...a.links.map(([n,u])=>n+': '+u)].join('\n\n');download('\ufeff'+text,'BIRBot-'+a.id+'.txt','text/plain;charset=utf-8')}));
 body.append(bar,button(t('Geri dön','Back'),()=>{view=articleBack;draw()}));
}
function auditView(){
 sectionTitle(t('Evrak denetçisi','Document auditor'));
 let a;try{a=window.BK?.assistantAudit()}catch(e){body.append(make('p','bk-bot-note',t('Denetim tamamlanamadı. Evrak kaydını kontrol edin.','Audit could not finish. Check document record.')));a=null}
 if(!a){body.append(make('p','',t('Önce Evrak Hazırlama bölümünde bir sipariş veya proforma açın.','First open an order or quotation in Documents.')));if(panelPageAllowed('documents'))body.append(button(t('Evrak Hazırlama','Documents'),()=>visit('documents')))}
 else{
 const total=a.results.reduce((n,r)=>n+r.errors.length,0);
 body.append(make('h3','',[a.reference,a.company].filter(Boolean).join(' · ')),make('p','',total?t(total+' belge bazlı kontrol uyarısı',total+' document-level warnings'):t('Otomatik denetimde uyarı bulunmadı.','No automatic audit warnings.')));
 const box=make('div','bk-bot-answer');for(const [name,v] of [['Net kg',a.net],['Brüt kg',a.gross],['Paket',a.bags],['Toplam '+a.currency,a.total]])box.append(make('p','',name+': '+(v==null?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(v))));body.append(box);
 for(const r of a.results){const d=make('details','bk-bot-record');d.open=!!r.errors.length;d.append(make('summary','',r.title+' · '+(r.errors.length||t('Uygun','Passed'))));for(const e of r.errors)d.append(make('p','',e));body.append(d)}
 if(a.fields.length){sectionTitle(t('Doldurulacak alanlar','Fields to complete'));for(const f of a.fields)body.append(button(f.message,()=>{const e=targetOf(f.selector);if(e){for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;reveal(e,f.message)}else toast(t('Bu alan ilgili evrak bölümünde açılmalıdır.','Open the related document section.'))}))}
 body.append(make('p','bk-bot-note',t('Denetim mevcut kayıt ve oluşturulan belge modellerini kapsar. Harici PDF, imzalı evrak ve resmi onay doğrulanmaz. Aynı uyarı farklı belgelerde tekrarlanabilir.','Checks cover current data and generated models, not external PDFs or official approval. Warnings may repeat across documents.')));body.append(button(t('Tekrar denetle','Check again'),draw))
 }
 body.append(button(t('Yardım menüsüne dön','Back'),back))
}
function draw(){
 if(!opened)return;stopVoice();stopSpokenAnswer();body.replaceChildren();const c=context(),g=guideFor();
 if(view==='home'){
  body.append(make('p','',''+(g?.intro||t('Hangi işlemde yardımcı olayım?','How can I help?'))));
  if(window.BKFeedback){const feedback=make('div','bk-bot-feedback-actions');feedback.append(button(t('Sorun bildir / Öneri gönder','Report an issue / Suggestion'),()=>openFeedback('new'),'btn primary'),button(t('Bildirimlerim','My reports'),()=>openFeedback('list'),'btn'));body.append(feedback)}
  body.append(button(t('Evrak denetçisi','Document auditor'),()=>{view='audit';draw()}));
  if(['admin','editor'].includes(memberRole)&&window.BKOpsSuite){body.append(button(t('Akıllı evrak karşılaştırma','Smart document comparison'),()=>{setOpen(false);window.BKOpsSuite.documentCheck()}));}
  if(memberRole==='admin'&&window.BKSystem){body.append(button(t('Sistem sağlığı ve oturumlar','System health and sessions'),()=>{setOpen(false);window.BKSystem.open()}));}
  questionBox();
  if(window.BKOperations){
   sectionTitle(t('İş araçları','Work tools'));const tools=make('div','bk-bot-list');
   if(['admin','editor'].includes(memberRole)){for(const [key,label,fn] of [['mail',t('Outlook · E-posta hazırla','Outlook · Compose email'),()=>openOperations('mail')],['sales',t('Satış analizi','Sales analysis'),()=>openOperations('sales')],['prices',t('Ürün fiyat geçmişi','Product price history'),()=>{setOpen(false);window.BKFlow?.show('prices')}],['tasks',t('Sipariş zaman çizelgesi','Order timeline'),()=>{setOpen(false);window.BKFlow?.show('tasks')}],['revision',t('Evrak revizyonu','Document revision'),()=>{setOpen(false);window.BKFlow?.show('revision')}]] )if(window.BKFeatureCenter?.enabled(key)!==false)tools.append(menuRow(label,fn))}
   for(const [key,label,fn] of [['daily',t('Günlük çalışma özeti','Daily work summary'),()=>openOperations('daily')],['compare',t('Navlun karşılaştırması','Freight comparison'),()=>openOperations('compare')],['search',t('Gelişmiş kayıt arama','Advanced record search'),()=>{setOpen(false);window.BKEnhance?.openSearch()}],['training',t('Personel eğitim merkezi','Staff training'),()=>openOperations('training')]])if(window.BKFeatureCenter?.enabled(key)!==false)tools.append(menuRow(label,fn));
   body.append(tools)
  }
  const quick=make('div','bk-bot-suggestions');for(const example of ['Konşimento nedir?','Nijerya evrakları nasıl hazırlanır?','Nijerya’ya en son kaç ton sattık?','Bacillus subtilis hangi üründe var?'])quick.append(button(example,()=>ask(example),'bk-bot-chip'));body.append(quick);
  body.append(button(t('Bilgi kütüphanesi · tüm rehberler','Knowledge library · all guides'),()=>{view='library';draw()}));
  const menu=make('div','bk-bot-list');
  menu.append(menuRow(t('Bu sayfada beni yönlendir','Guide me on this page'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Eksik alanları kontrol et','Check missing fields'),()=>{view='issues';draw()}),menuRow(t('Bir sorun yaşıyorum','I have a problem'),()=>{view='problem';draw()}),menuRow(t('Kullanım kılavuzu','User guide'),()=>{setOpen(false);window.BKHelp?.openManual()}));
  body.append(menu);
  if(!c.drawerType){sectionTitle(t('Bir bölüme git','Go to a section'));const nav=make('div','bk-bot-nav');for(const [id,tr,en] of [['orders','Lojistik','Logistics'],['quotes','Navlun teklifleri','Freight quotes'],['documents','Evrak hazırlama','Documents'],['labels','Etiket stoku','Label stock'],['crm','CRM & Satış','CRM & Sales'],['products','Ürün kataloğu','Products'],['settings','Ayarlar','Settings']]){if(typeof panelPageAllowed==='function'&&!panelPageAllowed(id))continue;nav.append(button(t(tr,en),()=>{setOpen(false);navigate(id)},''))}body.append(nav)}
 }else if(view==='audit'){auditView();
 }else if(view==='answer'){answerView();
 }else if(view==='library'){libraryView();
 }else if(view==='article'){articleView();
 }else if(view==='guide'){
  const steps=g?.steps||[];if(!steps.length){body.append(make('p','',t('Bu ekran için ayrı bir rehber yok.','There is no separate guide for this screen.')))}
  else{stepIndex=Math.max(0,Math.min(stepIndex,steps.length-1));const s=steps[stepIndex];body.append(make('p','bk-bot-note',t('Adım ','Step ')+(stepIndex+1)+' / '+steps.length));const card=make('div','bk-bot-step');card.append(make('b','',s.title),make('p','',s.body));if(s.example)card.append(make('small','',s.example));body.append(card);if(s.target)body.append(button(t('Ekranda göster','Show on screen'),()=>showStep(s),'btn primary'));const bar=make('div','bk-bot-toolbar');const prev=button(t('Önceki','Previous'),()=>{stepIndex--;draw()});prev.disabled=stepIndex===0;bar.append(prev,button(stepIndex===steps.length-1?t('Bitir','Finish'):t('Sonraki','Next'),()=>{if(stepIndex===steps.length-1)back();else{stepIndex++;draw()}}));body.append(bar)}
  body.append(button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='issues'){
  const result=scan();sectionTitle(t('Alan kontrolü','Field review'));
  if(result.review)body.append(make('p','bk-bot-note',t('Proforma hazırlık kontrolü: bazı alanlar taslak kaydetmek için zorunlu olmayabilir.','Quotation readiness review: some fields may not be mandatory for saving a draft.')));
  if(!result.scope)body.append(make('p','',t('Önce düzenlenebilir bir kayıt veya evrak açın.','First open an editable record or document.')));
  else if(!result.issues.length){setAlert(false);body.append(make('p','',t('Bu kontrolde eksik veya geçersiz alan bulunmadı. Son kayıt ve çıktı kontrolleri ayrıca yapılır.','No missing or invalid fields found in this check. Final save and export checks still apply.')))}
  else{body.append(make('p','',result.issues.length+' '+t('kontrol edilmesi gereken alan bulundu.','fields need review.')));const list=make('div','bk-bot-list');for(const issue of result.issues)list.append(menuRow(issue.message,()=>openIssue(issue)));body.append(list);if(window.BKFeedback)body.append(button(t('Bu sorunları bildir','Report these issues'),()=>openFeedback('new',result.issues.map(x=>x.message).join('\n').slice(0,5000),'bug')))}
  body.append(button(t('Tekrar kontrol et','Check again'),draw),button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='problem'){
  sectionTitle(t('Sorun giderme','Troubleshooting'));if(lastNotice)body.append(make('p','',lastNotice.message));if(window.BKFeedback)body.append(button(t('Bu sorunu bildir','Report this issue'),()=>openFeedback('new',lastNotice?.message||'','bug'),'btn primary'),button(t('Bildirimlerim','My reports'),()=>openFeedback('list')));
  const list=make('div','bk-bot-list');
  list.append(menuRow(t('Kaydetme veya eksik alan sorunu','Saving or missing field issue'),()=>{view='issues';draw()}),menuRow(t('Bağlantı ve güncel kayıtlar','Connection and current records'),()=>{body.append(make('p','bk-bot-note',t('İnternet bağlantısını kontrol edin. Açık değişiklikleri kaydedip kapattıktan sonra Verileri yenile düğmesini kullanın. Kaydedilmemiş bilgileri silmeyin.','Check your connection. Save and close edits before using Refresh data. Do not discard unsaved changes.')));const el=targetOf('[data-action="refresh"]');if(el)body.append(button(t('Yenile düğmesini göster','Show refresh button'),()=>reveal(el,'',false)))}),menuRow(t('Bu ekranı nasıl kullanırım?','How do I use this page?'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Bildirimleri ve uyarıları aç','Open notifications'),()=>{setOpen(false);window.BKEnhance?.openAlerts()}));
  body.append(list,button(t('Yardım menüsüne dön','Back to help menu'),back));
 }
 body.append(make('p','bk-bot-note',t('BİRBot panel kurallarıyla çalışır. Verileri kendiliğinden doldurmaz veya kaydetmez.','BİRBot follows panel rules. It never fills or saves records by itself.')));
}
function validation(issues){
 if(!read().alerts||root.hidden||!issues?.length)return;
 lastNotice={kind:'error',message:t('Bazı alanlar eksik veya geçersiz. Kontrol ederek düzeltebilirsiniz.','Some fields are missing or invalid. Review and correct them.')};
 view='issues';setAlert(true);if(opened)draw();else say(issues.length+' '+t('alanı kontrol etmelisiniz. Bana tıklayın.','fields need review. Click me.'),'error',11000);
}
function toastNotice(message){
 if(root.hidden||!read().alerts)return;const s=String(message||'');let text='';
 if(/başka bir kullanıcı|another user|kayıt sürümü|record version|kayıt değişti|record changed/i.test(s))text=t('Kayıt değişmiş olabilir. Değişikliklerinizi kaybetmeden güncel kaydı kontrol edin.','The record may have changed. Review the latest record without losing your changes.');
 else if(/bağlantı hatası|bağlantı kurulamadı|failed to fetch|network error|network request|load failed/i.test(s))text=t('Bağlantıyı kontrol edin; sonra Verileri yenile ile kayıtları yeniden yükleyin.','Check the connection, then reload records using Refresh data.');
 else if(/yetkiniz yok|yetkiniz kaldırıldı|izin verilmiyor|permission denied|not authorized|access denied/i.test(s))text=t('Bu işlem için erişim yetkinizi yöneticinizle kontrol edin.','Check your access permission with your administrator.');
 else if(/geçerli e-posta|valid email|önce bir liman|add a port|zorunlu alan|mandatory field|firma ve referans|company and reference|miktarını kontrol|container quantity|girilmel[iı]|must be positive|alanları tamamla|complete.*fields/i.test(s))text=t('İşlemi tamamlamak için gerekli bilgileri kontrol edin.','Review the required information to complete the action.');
 if(!text)return;lastNotice={kind:'error',message:text};view='problem';setAlert(true);if(opened)draw();else say(text,'error',10000);
}
document.addEventListener('invalid',e=>{const el=e.target;if(!allowedControl(el)||!el.closest('#drawerRoot #editForm,#content')||context().page==='vault'||!read().alerts||root.hidden)return;const r=scan();validation(r.issues.length?r.issues:[{el,message:nativeMessage(el)}])},true);
document.addEventListener('input',e=>{
 if(view!=='issues'||!e.target.closest('#content,#drawerRoot'))return;
 clearTimeout(scanTimer);scanTimer=setTimeout(()=>{const result=scan();if(result.scope&&!result.issues.length)setAlert(false);if(opened)draw()},250);
});
document.addEventListener('change',e=>{
 const k=e.target.dataset.botPref;if(!['enabled','motion','alerts'].includes(k))return;const p=read();p[k]=e.target.checked;if(!write(p)){e.target.checked=!e.target.checked;toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}if(k==='alerts'&&!p.alerts){hideSpeech();lastNotice=null;setAlert(false)}sync();
});
document.addEventListener('click',e=>{const genderChoice=e.target.closest('[data-bot-gender]');if(genderChoice){const p=read(),g=genderFor(genderChoice.dataset.botGender);if(!g)return;p.mascotGender=g;if(write(p)){const picker=genderChoice.closest('.bk-mascot-picker');if(picker){picker.outerHTML=mascotPicker(p.mascot,g);document.querySelector('[data-bot-gender="'+g+'"]')?.focus({preventScroll:true})}sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}const choice=e.target.closest('[data-bot-mascot]');if(choice){const p=read();p.mascot=mascotFor(choice.dataset.botMascot)[0];if(femaleMascots.has(p.mascot)&&!p.mascotGender)return;if(write(p)){applyMascot(p.mascot,p.mascotGender);sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}if(e.target.closest('[data-bot-reset]')){if(write(defaults())){render();sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!$b('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();setOpen(false);launcher.focus()}},true);
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-panel-page','data-bk-mobile-menu']});
const drawerRoot=$b('#drawerRoot');if(drawerRoot)new MutationObserver(schedule).observe(drawerRoot,{childList:true});
const shell=$b('.shell');if(shell)new MutationObserver(schedule).observe(shell,{attributes:true,attributeFilter:['class']});
const boot=$b('#panelBoot');if(boot)new MutationObserver(schedule).observe(boot,{attributes:true,attributeFilter:['class']});
new MutationObserver(schedule).observe(document.body,{childList:true});
document.addEventListener('focusin',schedule);window.addEventListener('resize',schedule);
// Short, infrequent messages only when the user is not typing or editing a modal.
setInterval(()=>{
 if(document.hidden||root.hidden||opened||!activeUser()||!read().alerts||launcher.dataset.alert==='true'||Date.now()-lastGreeting<180000||$b('#drawerRoot .drawer,dialog[open],#bkGuide')||document.activeElement?.matches('input,select,textarea,[contenteditable="true"]'))return;
 const options=[t('Bir sorunuz varsa buradayım.','I am here if you have a question.'),t('Geçmiş siparişleri birlikte bulabiliriz.','We can find past orders.'),t('Bir dış ticaret terimini merak mı ettiniz?','Curious about a trade term?'),t('Evrak hazırlarken yardım edebilirim.','I can help with document preparation.')];
 lastGreeting=Date.now();say(options[Math.floor(lastGreeting/180000)%options.length],'info',5200);
},30000);
window.addEventListener('resize',schedule,{passive:true});window.BKBirBot={sync:schedule,reset,settingsHTML,validation,toastNotice};schedule();
})();