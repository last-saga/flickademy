/* ---------- coins: real values, metals and two-tone builds; the drawings on them are our own ---------- */
const cG='#ffc23a',cS='#e6ebf0',cC='#e2814c',cB='#eeb44e',cA='#c9d2db';
/* three coins worth 1 each. Every currency has its own enamel colour and big sign, so they can be told apart on a phone */
const CSETS=[['try',cG,'#d3202c','#fff4dc','₺'],['eur',cG,'#1f4fc0','#ffd84a','€'],['usd',cS,'#1f8a4c','#f4fff0','$'],['gbp',cG,'#5f2b91','#ffe9a8','£'],['brl',cS,'#ffd21f','#0b7a3b','R$'],['mxn',cS,'#d42f86','#fff0f7','$'],['rub',cS,'#58aee8','#ffffff','₽'],['sar',cG,'#fbf6e6','#00401f','SR'],['cny',cC,'#ffbf2e','#b3121d','元'],['jpy',cA,'#ffffff','#a80010','円'],['inr',cS,'#ff8a1c','#26307a','₹'],['krw',cA,'#17306f','#ffffff','₩'],['fl',cC,'#2b120c','#ffc928','✦']].map(([k,r,m,ink,s])=>({k,r,m,ink,s}));
/* the coin's name in the player's language, in the order of CSETS */
const CNAME={tr:'Türk Lirası|Euro|Amerikan Doları|İngiliz Sterlini|Brezilya Reali|Meksika Pesosu|Rus Rublesi|Suudi Riyali|Çin Yuanı|Japon Yeni|Hindistan Rupisi|Güney Kore Wonu',
 en:'Turkish Lira|Euro|US Dollar|British Pound|Brazilian Real|Mexican Peso|Russian Ruble|Saudi Riyal|Chinese Yuan|Japanese Yen|Indian Rupee|South Korean Won',
 es:'Lira turca|Euro|Dólar estadounidense|Libra esterlina|Real brasileño|Peso mexicano|Rublo ruso|Riyal saudí|Yuan chino|Yen japonés|Rupia india|Won surcoreano',
 pt:'Lira turca|Euro|Dólar americano|Libra esterlina|Real brasileiro|Peso mexicano|Rublo russo|Rial saudita|Yuan chinês|Iene japonês|Rupia indiana|Won sul-coreano',
 fr:'Livre turque|Euro|Dollar américain|Livre sterling|Réal brésilien|Peso mexicain|Rouble russe|Riyal saoudien|Yuan chinois|Yen japonais|Roupie indienne|Won sud-coréen',
 de:'Türkische Lira|Euro|US-Dollar|Britisches Pfund|Brasilianischer Real|Mexikanischer Peso|Russischer Rubel|Saudi-Riyal|Chinesischer Yuan|Japanischer Yen|Indische Rupie|Südkoreanischer Won',
 ru:'Турецкая лира|Евро|Доллар США|Фунт стерлингов|Бразильский реал|Мексиканское песо|Российский рубль|Саудовский риял|Китайский юань|Японская иена|Индийская рупия|Южнокорейская вона',
 ar:'ليرة تركية|يورو|دولار أمريكي|جنيه إسترليني|ريال برازيلي|بيزو مكسيكي|روبل روسي|ريال سعودي|يوان صيني|ين ياباني|روبية هندية|وون كوري',
 zh:'土耳其里拉|欧元|美元|英镑|巴西雷亚尔|墨西哥比索|俄罗斯卢布|沙特里亚尔|人民币|日元|印度卢比|韩元',
 ja:'トルコリラ|ユーロ|米ドル|英ポンド|ブラジルレアル|メキシコペソ|ロシアルーブル|サウジリヤル|中国元|日本円|インドルピー|韓国ウォン',
 hi:'तुर्की लीरा|यूरो|अमेरिकी डॉलर|ब्रिटिश पाउंड|ब्राज़ीली रियाल|मेक्सिकन पेसो|रूसी रूबल|सऊदी रियाल|चीनी युआन|जापानी येन|भारतीय रुपया|कोरियाई वॉन',
 ko:'튀르키예 리라|유로|미국 달러|영국 파운드|브라질 헤알|멕시코 페소|러시아 루블|사우디 리얄|중국 위안|일본 엔|인도 루피|대한민국 원'};
const cName=k=>(CNAME[lang]||CNAME.en).split('|')[CSETS.findIndex(c=>c.k===k)]||'Flickademy',cOne=()=>lang==='ar'?'١':'1',cFull=k=>k==='fl'?'Flickademy':cOne()+' '+cName(k);
const CLANG={tr:'try',en:'usd',es:'eur',pt:'brl',fr:'eur',de:'eur',ru:'rub',ar:'sar',zh:'cny',ja:'jpy',hi:'inr',ko:'krw'},coinSet=k=>CSETS.find(c=>c.k===k)||CSETS[0];
let coinKey=store.get('coin','auto'),coinM=[];
function faceTex({k,r:rim,m:mid,ink,s:sign}){if(k==='sar'&&lang==='ar')sign='ر.س';const S=512,RM=182,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');return[c,g]},F=getComputedStyle(document.documentElement).getPropertyValue('--fat'),name=cFull(k).toLocaleUpperCase(lang),joined=lang==='ar'||lang==='hi';
 /* sign in the enamel, name round the metal rim; scripts whose letters join stay straight, under the sign */
 const word=g=>{g.textAlign='center';g.textBaseline='middle';if(joined){let z=60;do{g.font=`800 ${z}px ${F}`;z-=2}while(g.measureText(name).width>268);g.fillText(name,0,112);return 0}
  let z=52,w,L=[...name],sum=()=>w.reduce((a,b)=>a+b,0);do{g.font=`800 ${z}px ${F}`;w=L.map(q=>g.measureText(q).width+3);z-=1}while(sum()>216*5.2);const tot=sum()/216;let a=-tot/2;L.forEach((q,i)=>{const h=w[i]/216;g.save();g.rotate(a+h/2);g.fillText(q,0,-215);g.restore();a+=h});return tot},
  big=g=>{g.textAlign='center';g.textBaseline='alphabetic';let z=joined?230:330;do{g.font=`800 ${z}px ${F}`;z-=6}while(g.measureText(sign).width>262);const q=g.measureText(sign);g.fillText(sign,0,(q.actualBoundingBoxAscent-q.actualBoundingBoxDescent)/2-(joined?46:0))};
 const[c,g]=mk();g.fillStyle='#707070';g.fillRect(0,0,S,S);g.translate(S/2,S/2);g.fillStyle='#585858';g.beginPath();g.arc(0,0,RM,0,7);g.fill();g.strokeStyle='#e8e8e8';g.lineWidth=9;g.beginPath();g.arc(0,0,RM+2,0,7);g.stroke();g.fillStyle='#f4f4f4';const half=word(g)/2+.13;for(let i=0;i<44;i++){let a=i/44*6.2832;if(a>Math.PI)a-=6.2832;if(!joined&&Math.abs(a)<half)continue;g.beginPath();g.arc(Math.sin(a)*217,-Math.cos(a)*217,7,0,7);g.fill()}big(g);
 const[b,q]=mk();q.filter='blur(2px)';q.drawImage(c,0,0);const bt=new TH.CanvasTexture(b);
 const[m,r]=mk();r.fillStyle=rim;r.fillRect(0,0,S,S);r.translate(S/2,S/2);r.fillStyle='#2a1303c0';if(!joined)word(r);r.fillStyle=mid;r.beginPath();r.arc(0,0,RM-3,0,7);r.fill();if(k!=='jpy'&&k!=='sar'){r.globalCompositeOperation='multiply';r.fillStyle=mid;r.globalAlpha=.75;r.fill();r.globalCompositeOperation='source-over';r.globalAlpha=1}r.fillStyle=ink;big(r);if(joined)word(r);const mt=new TH.CanvasTexture(m);mt.colorSpace=TH.SRGBColorSpace;
 /* metal rim, glossy enamel centre */
 const[e,x]=mk();x.fillStyle='#0070ff';x.fillRect(0,0,S,S);x.translate(S/2,S/2);x.fillStyle='#007000';x.beginPath();x.arc(0,0,RM-3,0,7);x.fill();const et=new TH.CanvasTexture(e);for(const o of[bt,mt,et])o.anisotropy=8;return[bt,mt,et]}
let coinT=null,rim96,rim12;
function setCoins(){if(!ready3)return;const set=coinSet(coinKey==='auto'?CLANG[lang]:coinKey),old=coinT,[b,m,e]=coinT=faceTex(set);coins3.forEach(o=>{o.children[0].geometry=set.k==='gbp'?rim12:rim96});for(const[A,B]of coinM){A.color.set(set.r);B.map=m;B.bumpMap=b;B.metalnessMap=B.roughnessMap=e;B.needsUpdate=true}old?.forEach(x=>x.dispose())}
function makeCoins(){const reed=document.createElement('canvas');reed.width=1024;reed.height=4;const g=reed.getContext('2d');for(let x=0;x<1024;x+=8){g.fillStyle='#fff';g.fillRect(x,0,4,4);g.fillStyle='#555';g.fillRect(x+4,0,4,4)}const rt=new TH.CanvasTexture(reed);
 const prof=[[R-2.5,0],[R,2],[R,10],[R-2,12],[R-4.5,12],[R-6,10]].map(p=>new TH.Vector2(...p)),side=rim96=new TH.LatheGeometry(prof,96),face=new TH.CircleGeometry(R-5.8,64);rim12=new TH.LatheGeometry(prof.map(p=>new TH.Vector2(p.x*1.035,p.y)),12);
 for(let n=0;n<3;n++){const o=new TH.Group(),A=new TH.Mesh(side,new TH.MeshStandardMaterial({metalness:1,roughness:.3,bumpMap:rt,bumpScale:.6})),B=new TH.Mesh(face,new TH.MeshStandardMaterial({metalness:1,roughness:.62,bumpScale:1.4}));B.rotation.x=-Math.PI/2;B.position.y=10;A.castShadow=true;A.receiveShadow=B.receiveShadow=true;const C=B.clone();C.rotation.x=Math.PI/2;C.position.y=.2;o.add(A,B,C);scene.add(o);coins3.push(o);coinM.push([A.material,B.material])}}
