/* ---------- sharing: a picture of the player's best goal, and a link that carries the challenge ----------
   Nothing goes to a server: the picture is drawn on this device, and the link itself holds the score, the goal, the picked face and the name (if any). */
Object.assign(T.tr,{talk:"Bir laf at",say:["Bunu geç bakalım!", "Şanslıydın!", "Güzel goldü!", "Rövanş isterim!", "Parmakların paslanmış!", "Teneffüs bitmeden gel!", "Selam!", "İyi oyundu!", "Az kalsın!", "Bu sefer bende!", "Hazır mısın?", "Tebrikler!"],chal:'Meydan oku',shr:'Paylaş',cpl:'Linki kopyala',sav:'Görseli indir',cw:'Beni yenebilir misin?',cl:'İntikamımı sen al!',zero:'Gol yemeden!',mw:n=>`Flickademy'de ${n} kazandım! Beni yenebilir misin?`,ml:n=>`Flickademy'de ${n} kaybettim. İntikamımı sen al!`,frnd:'Arkadaşın',chin:n=>`${n} sana meydan okuyor!`,rule:'Kazan ve ondan az gol ye. Eşitlikte daha az vuruş yapan önde.',rulel:'Bu rakibi yen, intikamını al!',acc:'Kabul ediyorum',beat:n=>`${n} geçildi!`,notb:n=>`${n} hâlâ önde`,tie:'Tam berabere!',rev:'İntikam alındı!',back:'Cevabını gönder'});
Object.assign(T.en,{talk:"Say something",say:["Beat this!", "You got lucky!", "Nice goal!", "I want a rematch!", "Your fingers are rusty!", "Hurry, before the bell!", "Hi there!", "Good game!", "So close!", "This one is mine!", "Are you ready?", "Well played!"],chal:'Challenge a friend',shr:'Share',cpl:'Copy the link',sav:'Save the picture',cw:'Can you beat me?',cl:'Win it back for me!',zero:'Clean sheet!',mw:n=>`I won ${n} at Flickademy! Can you beat me?`,ml:n=>`I lost ${n} at Flickademy. Win it back for me!`,frnd:'Your friend',chin:n=>`${n} challenges you!`,rule:'Win and let in fewer goals. If level, fewer flicks wins.',rulel:'Beat this rival and settle the score!',acc:'Challenge accepted',beat:n=>`You beat ${n}!`,notb:n=>`${n} is still ahead`,tie:'Dead level!',rev:'Score settled!',back:'Send your answer'});
const SITE='https://flickademy.com/';
let lamp=null,CH=null,RP=null,card=null,lent=false,quip=0;
/* what players can say to each other: ready-made lines only, so everyone reads them in their own language and nobody can write to a stranger. 0 is silence */
const QN=12,line=q=>q>0&&q<=QN?t('say')[q-1]:'';
/* the goal: where the coins lay, the second hand, and the coin's way as a few corner points with their times */
const recStart=S=>{S.rec=[{x:S.c[S.i].x,y:S.c[S.i].y,t:0}];S.tm=0;S.at0=S.c.map(o=>({x:o.x,y:o.y}))};
const recStep=S=>{if(!S.rec)return;S.tm+=DT;if((S.nn=(S.nn||0)+1)%3===0){const o=S.c[S.i];S.rec.push({x:o.x,y:o.y,t:S.tm})}};
function thin(P,max){const d=(p,a,b)=>{const L=(b.x-a.x)**2+(b.y-a.y)**2||1,k=(b.t-a.t)?(p.t-a.t)/(b.t-a.t):0;return Math.hypot(p.x-a.x-(b.x-a.x)*k,p.y-a.y-(b.y-a.y)*k)};
 const keep=new Set([0,P.length-1]);while(keep.size<Math.min(max,P.length)){const K=[...keep].sort((a,b)=>a-b);let w=6,at=-1;for(let n=1;n<K.length;n++)for(let i=K[n-1]+1;i<K[n];i++){const e=d(P[i],P[K[n-1]],P[K[n]]);if(e>w){w=e;at=i}}if(at<0)break;keep.add(at)}
 return[...keep].sort((a,b)=>a-b).map(i=>P[i])}
function keepGoal(S){if(!S.rec||G.turn!==0)return;const o=S.c[S.i];S.rec.push({x:o.x,y:o.y,t:S.tm+DT});const P=thin(S.rec,12);let len=0;for(let i=1;i<P.length;i++)len+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
 const v=len+(S.bk?700:0);if(G.gl&&G.gl.v>v)return;G.gl={v,o:others(S.i).map(k=>S.at0[k]),p:P,k:kp,w:S.w&&S.bk?{x:S.w.x,y:S.w.y,a:S.w.a}:null}}
const wayAt=(P,t)=>{let i=1;while(i<P.length-1&&P[i].t<t)i++;const a=P[i-1],b=P[i],k=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}};

/* the link: numbers packed into bits, then letters */
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',cl_=(v,a,b)=>Math.max(a,Math.min(b,v));
function pack(D){let s='';const n=(v,b)=>{s+=cl_(Math.round(v)||0,0,2**b-1).toString(2).padStart(b,'0')},xy=o=>{n((o.x+80)/2,10);n((o.y+200)/2,10)};
 n(1,3);n(D.lv,4);n(D.d,2);n(D.s[0],2);n(D.s[1],2);n(D.f,8);n(D.av,4);const g=D.gl;n(g?1:0,1);
 if(g){g.o.forEach(xy);n((g.k+KM)/KM/2*63,6);n(g.w?1:0,1);if(g.w){xy(g.w);n(((g.w.a%6.2832+6.2832)%6.2832)/6.2832*255,8)}n(g.p.length,4);g.p.forEach(p=>{xy(p);n(p.t*40,9)})}
 const b=new TextEncoder().encode(D.un||'');n(b.length,6);b.forEach(v=>n(v,8));if(D.q)n(D.q,5);while(s.length%6)s+='0';return s.replace(/.{6}/g,c=>ABC[parseInt(c,2)])}
function unpack(str){try{if(!/^[\w-]{6,260}$/.test(str))return null;const s=[...str].map(c=>ABC.indexOf(c).toString(2).padStart(6,'0')).join('');let at=0;const n=b=>{if(at+b>s.length)throw 0;const v=parseInt(s.slice(at,at+b),2);at+=b;return v},xy=()=>({x:n(10)*2-80,y:n(10)*2-200});
 if(n(3)!==1)return null;const D={lv:n(4),d:n(2),s:[n(2),n(2)],f:n(8),av:n(4),gl:null};if(D.lv>8||D.d>3||D.av>11||D.s[0]===D.s[1]||Math.max(...D.s)!==GOALS)return null;
 if(n(1)){const g={o:[xy(),xy()],k:n(6)/63*2*KM-KM,w:null,p:[]};if(n(1)){g.w=xy();g.w.a=n(8)/255*6.2832}for(let c=n(4);c--;){const p=xy();p.t=n(9)/40;g.p.push(p)}if(g.p.length>1&&g.p.every((p,i)=>!i||p.t>=g.p[i-1].t))D.gl=g}
 const b=new Uint8Array(n(6));for(let i=0;i<b.length;i++)b[i]=n(8);D.un=cleanUn(new TextDecoder().decode(b));D.q=at+5<=s.length?n(5):0;if(D.q>QN)D.q=0;return D}catch{return null}}
const foeOf=lv=>lv>2?rn(lv-3):t('lv')[lv],chWho=c=>c.un||t('frnd');
const mine=()=>({lv:G.mode==='ai'?G.lv:1,d:G.mode==='net'?0:desk,s:[...G.score],f:G.st[0].shots,av:myAv,un:cleanUn(myUn),gl:G.gl||null,q:quip});
/* against the friend's score: 1 better, 0 level, -1 not yet; a lost match only asks for a win */
function verdict(){const c=G.ch;if(!c)return null;const w=G.score[0]>G.score[1];if(c.s[0]<c.s[1])return w?1:-1;if(!w)return -1;return Math.sign(c.s[1]-G.score[1]||c.f-G.st[0].shots)}
const vText=v=>{const c=G.ch;return v==null?'':c.s[0]<c.s[1]?(v>0?t('rev'):''):v>0?t('beat')(chWho(c)):v?t('notb')(chWho(c)):t('tie')};

/* ---------- the picture ---------- */
const CW=1080,CHH=1350;
/* one still from the 3D classroom, taken low over the desk as the coin flies through the goal */
function still(w,h,gl,rc,o={}){
 const c=document.createElement('canvas');c.width=w;c.height=h;const P=gl?gl.p:null,end=P?P[P.length-1]:{x:W/2+20,y:-30},prev=P?P[P.length-2]:{x:W/2+90,y:500};
 const sx=prev.x<=end.x?1:-1,C=new TH.PerspectiveCamera(o.fov||43,w/h,40,9000);C.position.set(sx*(o.x??230),o.y??430,o.z??60);C.lookAt(sx*(o.lx??-20),o.ly??-105,o.lz??-760);C.updateMatrixWorld();
 const cs=gl?gl.o:[{x:W/2-170,y:520},{x:W/2+190,y:640}];cs.forEach((p,i)=>{coins3[i].position.set(gx(p.x),.4,gz(p.y));coins3[i].rotation.set(0,.5-i*.9,0)});
 const hero=coins3[2],hs_=hero.scale.x;hero.position.set(gx(end.x)+0,112,-H/2-6);hero.scale.setScalar(1.75);hero.rotation.set(0,0,0);hero.lookAt(C.position);hero.rotateX(Math.PI/2);hero.rotateOnAxis(V3(1,0,.45).normalize(),.42);hero.rotateY(.12);
 handG.visible=true;handG.position.set(0,0,-H/2);handG.rotation.y=0;handK.rotation.y=Math.atan2(-(gl?-gl.k:60)-KX,KT-KY);handG.sleeve.color.set(rc||'#e8b21a');
 const hw=gl&&gl.w;handE.visible=!!hw;if(hw){handE.position.set(gx(hw.x),0,gz(hw.y));handE.rotation.y=-(hw.a+(Math.sin(hw.a)>.02?Math.PI:0));handE.sleeve.color.set(mySleeve())}
 goalLine.visible=true;goalLine.position.z=-(H/2-8);
 /* the coin's way as a glowing ribbon lying on the desk, rising into the coin at the end */
 let rib=null;{const Q=P||[prev,end],T0=Q[0].t||0,T1=Q[Q.length-1].t||1,N=90,V=[],K=[],I=[];let px=null;for(let i=0;i<=N;i++){const k=i/N,p=P?wayAt(P,T0+(T1-T0)*k):{x:prev.x+(end.x-prev.x)*k,y:prev.y+(end.y-prev.y)*k},q=P?wayAt(P,T0+(T1-T0)*Math.min(1,k+.02)):end;let dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l<1e-3){[dx,dy]=px||[0,-1]}else{dx/=l;dy/=l}px=[dx,dy];const wd=10+46*k,up=2+Math.max(0,(k-.9)/.1)**2*34;
   for(const s of[-1,-.3,.3,1]){V.push(gx(p.x)-dy*wd*s,up,gz(p.y)+dx*wd*s);const e=Math.abs(s)===1?0:k**1.2*Math.min(1,(1-k)*12);K.push(e,.62*e,.16*e)}if(i)for(let j=0;j<3;j++){const a=4*i-4+j,b=4*i+j;I.push(a,a+1,b,a+1,b+1,b)}}
  const g=new TH.BufferGeometry();g.setAttribute('position',new TH.Float32BufferAttribute(V,3));g.setAttribute('color',new TH.Float32BufferAttribute(K,3));g.setIndex(I);rib=new TH.Mesh(g,new TH.MeshBasicMaterial({vertexColors:true,blending:TH.AdditiveBlending,transparent:true,depthWrite:false,side:TH.DoubleSide,toneMapped:false,fog:false}));rib.renderOrder=2;scene.add(rib)}
 /* confetti, always the same burst */
 {let r=7;const R_=()=>(r=(r*16807)%2147483647)/2147483647,M=new TH.Matrix4(),Q=new TH.Quaternion(),E=new TH.Euler();confM.count=o.win===false?0:90;for(let i=0;i<confM.count;i++){const a=R_()*6.2832,d=90+R_()**.7*560;M.compose(V3(gx(end.x)+Math.cos(a)*d,60+Math.abs(Math.sin(a))*d*.85+R_()*120,-H/2+(R_()-.5)*420),Q.setFromEuler(E.set(R_()*6,R_()*6,R_()*6)),V3(1,1,1).multiplyScalar(.8+R_()*.7));confM.setMatrixAt(i,M)}confM.instanceMatrix.needsUpdate=true}
 lamp.intensity=3.2;lamp.position.copy(C.position).add(V3(-sx*260,330,-60));
 const F=[scene.fog.near,scene.fog.far];scene.fog.near=5200;scene.fog.far=13000;rend.setPixelRatio(1);rend.setSize(w,h,false);rend.render(scene,C);c.getContext('2d').drawImage(cv,0,0,w,h);
 lamp.intensity=0;scene.remove(rib);rib.geometry.dispose();rib.material.dispose();hero.scale.setScalar(hs_);[scene.fog.near,scene.fog.far]=F;size();rend.render(scene,cam);return c}
const FAT=()=>getComputedStyle(document.documentElement).getPropertyValue('--fat')||'sans-serif';
function txt(g,s,x,y,z,max,o={}){const F=o.f||FAT();g.textAlign=o.al||'center';g.textBaseline='middle';g.lineJoin='round';do{g.font=`${o.f?400:800} ${z}px ${F}`;z-=2}while(z>14&&g.measureText(s).width>max);if(o.d)for(let i=o.d;i>=0;i-=2){g.lineWidth=o.sw;g.strokeStyle='#2b120c';g.strokeText(s,x,y+i)}else if(o.sw){g.lineWidth=o.sw;g.strokeStyle='#2b120c';g.strokeText(s,x,y)}g.fillStyle=o.c||'#fff';g.fillText(s,x,y);return g.measureText(s).width}
const grad=(g,y0,y1,...c)=>{const q=g.createLinearGradient(0,y0,0,y1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q};
function box(g,x,y,w,h,r,fill,dy=8,lw=7){g.beginPath();g.roundRect(x,y+dy,w,h,r);g.fillStyle=g.strokeStyle='#2b120c';g.lineWidth=lw;g.fill();g.stroke();g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();g.stroke()}
function mark(g,x,y,k){const F="'Luckiest Guy','Baloo 2',sans-serif";g.save();g.translate(x,y);g.scale(k,k);g.rotate(-.087);txt(g,'FLICK',-42,-48,122,900,{f:F,sw:17,d:10,c:grad(g,-100,0,'#fff','#ffe2a0')});txt(g,'ADEMY',0,56,118,900,{f:F,sw:17,d:10,c:grad(g,5,110,'#ffe45c','#ff9d1f')});g.restore();
 g.save();g.translate(x+154*k,y-76*k);g.scale(k,k);g.fillStyle='#2b120c';g.beginPath();g.arc(0,4,37,0,7);g.fill();g.fillStyle=grad(g,-30,30,'#fff0a8','#f3b52c','#b87409');g.beginPath();g.arc(0,0,30,0,7);g.fill();g.fillStyle='#8a5606';g.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.5708,r=i%2?7:16;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.restore()}
function disc(g,x,y,r,fill,s,emoji,c='#fff'){g.fillStyle='#2b120c';g.beginPath();g.arc(x,y+9,r+7,0,7);g.fill();g.beginPath();g.arc(x,y,r+7,0,7);g.fill();g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#ffffff38';g.beginPath();g.arc(x,y,r-3,3.5,5.9);g.arc(x,y+14,r-3,5.75,3.65,true);g.fill();if(emoji){g.font=`${r*1.12}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText(s,x,y+r*.08)}else txt(g,s,x,y+r*.08,r*1.2,r*1.7,{sw:12,c})}
function drawCard(){
 const w=G.score[0]>G.score[1],r=G.rival,rc=r!=null?RIV[r].c:null,v=verdict(),c=still(CW,CHH,G.gl,rc,{win:w}),g=c.getContext('2d');g.direction=lang==='ar'?'rtl':'ltr';
 g.fillStyle=grad(g,0,330,'#2a0f0bd0','#2a0f0b00');g.fillRect(0,0,CW,330);g.fillStyle=grad(g,690,1350,'#2a0f0b00','#2a0f0bd8','#2a0f0bf5');g.fillRect(0,690,CW,660);
 mark(g,236,150,.92);
 /* top corner: who the match was against */
 if(r==null){const s=G.mode==='net'?t('online'):t('lv')[G.lv];g.font=`800 44px ${FAT()}`;const bw=Math.min(430,Math.max(190,g.measureText(s).width+76));g.save();g.translate(CW-52-bw/2,100);g.rotate(.045);box(g,-bw/2,-40,bw,80,24,rc||['#37ad58','#ff9f1c','#e2442f'][G.lv]||'#2559d6');txt(g,s,0,3,44,bw-44,{sw:9});g.restore()}
 /* the sticker: a clean sheet, or the friend who was just beaten */
 const st=quip?'':v>0?vText(v):w&&!G.score[1]?t('zero'):'';if(st){g.save();g.translate(CW/2,684);g.rotate(-.04);g.font=`800 50px ${FAT()}`;const bw=Math.min(860,g.measureText(st).width+90);box(g,-bw/2,-44,bw,88,44,grad(g,-44,44,'#8be08a','#1f8242'));txt(g,st,0,4,50,bw-60,{sw:10});g.restore()}
 /* or what the player says, from the player's own face */
 if(quip){const q=line(quip);let z=60;do{g.font=`800 ${z}px ${FAT()}`;z-=2}while(g.measureText(q).width>820);const bw=Math.max(260,g.measureText(q).width+84),x=64,y=640;for(const[f,lw]of[['#2b120c',15],['#fff',0]]){g.fillStyle=g.strokeStyle=f;g.lineWidth=lw;g.lineJoin='round';g.beginPath();g.roundRect(x,y,bw,104,40);g.fill();if(lw)g.stroke();g.beginPath();g.moveTo(x+88,y+98);g.lineTo(x+112,y+152);g.lineTo(x+158,y+98);g.closePath();g.fill();if(lw)g.stroke()}txt(g,q,x+bw/2,y+56,z+2,bw-50,{c:'#2b120c'})}
 /* the score */
 const y=915;disc(g,176,y-12,98,grad(g,y-110,y+90,'#8fc0ff','#2559d6'),face(myAv),true);disc(g,CW-176,y-12,98,rc||grad(g,y-110,y+90,'#ffe57a','#ffae1c'),r!=null?[...rn(r)][0]:G.mode==='net'?face(G.av&&G.av[1]):'🎯',r==null);
 g.direction='ltr';txt(g,String(G.score[0]),CW/2-138,y,330,300,{sw:34,d:18,c:grad(g,y-130,y+120,'#fff','#8fc0ff')});txt(g,String(G.score[1]),CW/2+138,y,330,300,{sw:34,d:18,c:grad(g,y-130,y+120,'#fff3b0','#ffb31c')});box(g,CW/2-27,y-16,54,20,9,'#fff',5,8);g.direction=lang==='ar'?'rtl':'ltr';
 const me=cleanUn(myUn);if(me)txt(g,me,176,y+130,42,290,{sw:11});if(r!=null)txt(g,rn(r),CW-176,y+130,42,290,{sw:11});
 /* numbers */
 ['shots','passes','banks'].forEach((k,i)=>{const x=CW/2+(lang==='ar'?1-i:i-1)*326;g.beginPath();g.roundRect(x-152,1072,304,74,24);g.fillStyle='#fff6e322';g.fill();g.strokeStyle='#fff6e355';g.lineWidth=3;g.stroke();const n=String(G.st[0][k]),s=t('st')[k];let z=32;do{g.font=`800 ${z}px ${FAT()}`;z--}while(g.measureText(s).width>200);const a=g.measureText(s).width;g.font=`800 50px ${FAT()}`;const b=g.measureText(n).width,L=x-(a+b+14)/2,R0=lang==='ar';txt(g,n,R0?L+a+14+b/2:L+b/2,1112,50,120,{c:'#ffd23f'});txt(g,s,R0?L+a/2:L+b+14+a/2,1112,z+1,210,{c:'#fff6e3'})});
 /* the dare */
 g.save();g.translate(CW/2,1240);g.rotate(-.012);box(g,-484,-66,968,136,38,w?grad(g,-66,70,'#ffe978','#ffc928','#ff9f1c'):grad(g,-66,70,'#ff8d6b','#ec4a33','#c42d1c'),12,8);txt(g,t(w?'cw':'cl'),0,-17,66,900,{c:w?'#2b120c':'#fff'});g.direction='ltr';txt(g,'flickademy.com',0,42,38,900,{c:w?'#7a2b08':'#ffe2a0'});g.restore();drawFrame(g);return c}
async function makeCard(){const g0=G;card=null;if(!ready3||!G||!G.over||G.mode==='two')return;
 await Promise.race([Promise.all([document.fonts.load("40px 'Luckiest Guy'",'FLICKADEMY'),document.fonts.load('800 40px '+FAT(),['cw','cl','zero','beat'].map(k=>String(t(k))).join('')+line(quip)+Object.values(t('st')).join('')+t('lv').join('')+t('rn').join('')+myUn+'0123')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>0);if(G!==g0)return;
 const D=mine(),w=D.s[0]>D.s[1],url=(APP?SITE:location.hostname==='flickademy.com'?SITE:location.href.split('#')[0])+'#c='+pack(D),msg=t(w?'mw':'ml')(D.s.join('-'));
 try{const c=drawCard();c.toBlob(b=>{if(G!==g0||!b)return;card={url,msg,b,src:URL.createObjectURL(b),file:new File([b],'flickademy.jpg',{type:'image/jpeg'})};const pic_=document.querySelector('.shr .pic');if(pic_){pic_.src=card.src;pic_.alt=card.msg;const sb=document.querySelector('[data-a=shr]');if(sb)sb.disabled=false}const p=$('pol');if(p){p.innerHTML=`<img alt="" src="${card.src}">`;p.hidden=false}},'image/jpeg',.92)}catch(e){console.error(e)}}
const canFile=()=>{try{return!!(card&&navigator.canShare&&navigator.canShare({files:[card.file]}))}catch{return false}};
async function copy(s){try{await navigator.clipboard.writeText(s);return true}catch{}const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}
const flash=(k,s)=>{const b=document.querySelector(`[data-a=${k}]`);if(!b)return;const o=b.textContent;b.textContent=s;setTimeout(()=>{if(b.isConnected)b.textContent=o},1600)};
const saveCard=()=>{const a=document.createElement('a');a.href=card.src;a.download='flickademy.jpg';document.body.append(a);a.click();a.remove()};
Object.assign(NETA,{chal(){if(card)show('card')},
 async shr(){if(!card)return;const s=card.msg+' '+card.url;try{if(canFile())await navigator.share({files:[card.file],text:s});else await navigator.share({title:'Flickademy',text:card.msg,url:card.url})}catch{}},
 async cpl(){if(card&&await copy(card.msg+' '+card.url))flash('cpl',t('copied'))},sav(){if(card)saveCard()},
 quip(i){quip=quip===i?0:i;document.querySelectorAll('[data-a=quip]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===quip));const sb=document.querySelector('[data-a=shr]');if(sb)sb.disabled=true;makeCard()},
 chgo(){if(!CH)return;const c=CH;desk=c.d;lent=true;setDesk();newMatch('ai',c.lv,c.lv>2?c.lv-3:null);G.ch=c},
 chno(){CH=null;show('main')}});
Object.assign(SCREENS,{
 card:()=>`<div class="card shr">${head(t(G&&G.ch?'back':'chal'),'result')}<img class="pic" alt="${esc(card.msg)}" src="${card.src}"><div class="quips" role="group" aria-label="${t('talk')}"><b>💬</b>${t('say').map((s,i)=>`<button data-a="quip" data-i="${i+1}" aria-pressed="${quip===i+1}">${s}</button>`).join('')}</div>${navigator.share?`<button class="y" data-a="shr">${t('shr')}</button>`:''}<div class="two${canFile()?' one':''}"><button class="${navigator.share?'':'y'}" data-a="cpl">${t('cpl')}</button>${canFile()?'':`<button data-a="sav">${t('sav')}</button>`}</div></div>`,
 chal:()=>{const c=CH,lost=c.s[0]<c.s[1],r=c.lv>2?c.lv-3:null;return`<div class="card chc"><h2>${esc(t('chin')(chWho(c)))}</h2>${c.q?`<p class="bubl">${line(c.q)}</p>`:''}<div class="cvs"><i>${face(c.av)}</i><b class="sc"><b>${c.s[0]}</b><span>-</span><b>${c.s[1]}</b></b><i class="${r!=null?'in':''}" style="${r!=null?`background:${RIV[r].c}`:''}">${r!=null?[...rn(r)][0]:'🎯'}</i></div><p class="who">${esc(foeOf(c.lv))} · ${t('dn')[c.d]} · ${c.f} ${t('st').shots}</p><p>${t(lost?'rulel':'rule')}</p><button class="y play" data-a="chgo">${t('acc')}</button><button data-a="chno">${t('mm')}</button></div>`}});
/* the friend's goal, played again and again behind the invitation */
function replay(dt){const want=scr==='chal'&&CH&&CH.gl;if(!want){if(RP){RP=null;fall=[];conf=[];trail=[]}return}if(!RP||RP.g!==CH.gl){fall=[];conf=[];trail=[];RP={g:CH.gl,t:-.9,r:CH.lv>2?CH.lv-3:null}}
 const g=RP.g,P=g.p,T1=P[P.length-1].t,near=RP.t>T1-.35&&RP.t<T1;RP.t+=dt*(near?.45:1);kp=g.k*Math.max(0,Math.min(1,RP.t/T1*1.6));const o=wayAt(P,RP.t);RP.c=[...g.o,o];
 if(RP.t>0&&RP.t<T1){trail.push(o);if(trail.length>30)trail.shift()}else if(trail.length)trail.shift();
 if(RP.t>=T1&&!RP.d){RP.d=1;const a=P[P.length-2],sp=Math.hypot(o.x-a.x,o.y-a.y)||1,vx=(o.x-a.x)/sp*420,vy=(o.y-a.y)/sp*420;fall=[{n:2,x:gx(o.x),y:0,z:gz(o.y),vx,vy:0,vz:vy,t:0,w:8,ax:new THREE.Vector3(vy/420,0,-vx/420)}];party()}
 if(RP.t>T1+2.6){RP=null;fall=[];trail=[]}}
const ownDesk=()=>{if(lent){lent=false;desk=+store.get('desk','0');setDesk()}};
function readLink(){const m=/^#c=([\w-]+)$/.exec(location.hash);if(!m)return false;const c=unpack(m[1]);if(!c)return false;CH=c;return true}
addEventListener('hashchange',()=>{if(readLink()&&(!G||G.over||scr==='main'||scr==='chal')){if(G&&G.mode!=='net')G=null;show('chal')}});
/* the same lines in an online match */
$('emo').insertAdjacentHTML('beforeend','<button data-e="t">💬</button>');
const talk=document.createElement('div');talk.id='talk';talk.hidden=true;$('emo').after(talk);
function openTalk(on){talk.hidden=!on;if(on){talk.dir=lang==='ar'?'rtl':'ltr';talk.innerHTML=t('say').map((s,i)=>`<button data-q="${i+1}">${s}</button>`).join('')}}
talk.onclick=e=>{const b=e.target.closest('button');if(!b)return;const q=+b.dataset.q;tx(NET.room,{t:'q',q});openTalk(false);speak(0,q)};
function speak(p,q){const s=line(q);if(!s)return;const b=document.createElement('div');b.className='bub say b'+p;b.textContent=s;document.querySelectorAll('.say.b'+p).forEach(x=>x.remove());document.body.append(b);setTimeout(()=>b.remove(),2600)}
