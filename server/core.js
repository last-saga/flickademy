// Generated from the game: do not edit by hand.
const W=900,H=1400,R=38,GW=165,KM=78,KR=22,KX=-14,KY=-165,KT=16,FR=27,FL=48,ACC=900,VMAX=1300,HARD=1.4,HERR=.16,DT=1/240,GOALS=3,SHOTS=7,NEED=2,HL=101,HT=25,PULL=270;
let kp=0,sf=1;
function kickCoins(p){const y=p?230:H-230,s=p?1:-1;return[{x:W/2,y},{x:W/2-R-1,y:y+s*(R*1.74+1)},{x:W/2+R+1,y:y+s*(R*1.74+1)}]}
const others=i=>[0,1,2].filter(k=>k!==i);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function isFree(c,kick){return kick||![0,1,2].some(i=>{const[a,b]=others(i),A=c[a],B=c[b],m={x:(A.x+B.x)/2,y:(A.y+B.y)/2};return dist(A,B)>2*R+14&&Math.abs(side(A,B,c[i]))/(dist(c[i],m)||1)>2*R+8})}

function makeShot(c,i,vx,vy,p,kick,open,w){const[a,b]=others(i);return{w:w||null,k:kp,y0:c[i].y,f:sf,c:c.map((o,k)=>({x:o.x,y:o.y,vx:k===i?vx:0,vy:k===i?vy:0,off:0})),i,p,free:isFree(c,kick),kick,open,g:[{x:c[a].x,y:c[a].y},{x:c[b].x,y:c[b].y}],pass:false,hit:false,foul:false,goal:false,fell:false,ev:null}}
const wallDist=(w,p)=>{const u=Math.cos(w.a),v=Math.sin(w.a),l=w.l||HL,k=Math.max(-l,Math.min(l,(p.x-w.x)*u+(p.y-w.y)*v)),nx=p.x-w.x-u*k,ny=p.y-w.y-v*k;return{d:Math.hypot(nx,ny),nx,ny}};
const handOK=(w,c,m=0)=>c.every(o=>wallDist(w,o).d>R+HT+m);
const side=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
function step(S){let moving=false;
 for(let k=0;k<3;k++){const o=S.c[k];if(o.off)continue;const v=Math.hypot(o.vx,o.vy);if(!v)continue;
  const nv=Math.max(0,v-ACC*S.f*DT);o.vx*=nv/v;o.vy*=nv/v;const q={x:o.x,y:o.y};o.x+=o.vx*DT;o.y+=o.vy*DT;if(nv)moving=true;
  if(k===S.i&&!S.pass&&!S.hit){const[a,b]=S.g;if(side(a,b,q)*side(a,b,o)<=0&&side(q,o,a)*side(q,o,b)<0)S.pass=true}
  /* the defending fingers */
  const ey=S.p?H:0,dir=S.p?-1:1;
  for(const sx of[-GW,GW]){const fx=W/2+sx,fy=S.p?Math.min(Math.max(o.y,H-FL),H+90):Math.max(Math.min(o.y,FL),-90);const dx=o.x-fx,dy=o.y-fy,d=Math.hypot(dx,dy);
   if(d<R+FR&&d>0){const nx=dx/d,ny=dy/d,vn=o.vx*nx+o.vy*ny;o.x=fx+nx*(R+FR);o.y=fy+ny*(R+FR);if(vn<0){o.vx-=1.55*vn*nx;o.vy-=1.55*vn*ny;S.ev&&S.ev('post',-vn)}}}
  /* the goalkeeper finger, swinging from its knuckle */
  if(S.p?o.y>H-90:o.y<90){const m=S.p?-1:1,ax=W/2+KX*m,ay=S.p?H-KY:KY,bx=W/2+S.k,by=S.p?H-KT:KT,ux=bx-ax,uy=by-ay,t=Math.max(0,Math.min(1,((o.x-ax)*ux+(o.y-ay)*uy)/(ux*ux+uy*uy))),dx=o.x-ax-ux*t,dy=o.y-ay-uy*t,d=Math.hypot(dx,dy);
   if(d<R+KR&&d>0){const nx=dx/d,ny=dy/d,vn=o.vx*nx+o.vy*ny;o.x+=nx*(R+KR-d);o.y+=ny*(R+KR-d);if(vn<0){o.vx-=1.6*vn*nx;o.vy-=1.6*vn*ny;if(k===S.i)S.saved=true;S.ev&&S.ev('save',-vn)}}}
  if(S.w){const q=wallDist(S.w,o);if(q.d<R+HT&&q.d>0){const nx=q.nx/q.d,ny=q.ny/q.d,vn=o.vx*nx+o.vy*ny;o.x+=nx*(R+HT-q.d);o.y+=ny*(R+HT-q.d);if(vn<0){o.vx-=1.82*vn*nx;o.vy-=1.82*vn*ny;S.ev&&S.ev('wall',-vn)}}}
  /* things lying on the desk in the puzzles: they stay where they are, and touching them is no foul */
  if(S.b)for(const w of S.b){const q=wallDist(w,o),r=R+w.t;if(q.d<r&&q.d>0){const nx=q.nx/q.d,ny=q.ny/q.d,vn=o.vx*nx+o.vy*ny;o.x+=nx*(r-q.d);o.y+=ny*(r-q.d);if(vn<0){o.vx-=1.7*vn*nx;o.vy-=1.7*vn*ny;S.ev&&S.ev('block',-vn)}}}
  if(o.x<0||o.x>W||o.y<0||o.y>H){o.off=1;const inG=(S.p?o.y>H:o.y<0)&&Math.abs(o.x-W/2)<GW;
   if(inG&&k===S.i&&S.open&&S.pass&&!S.hit)S.goal=true;else{S.fell=true;if(inG&&k===S.i)S.nog=S.hit?'hit':S.open?'miss':'nog'}
   S.ev&&S.ev(S.goal?'goal':'fall',0,o,k)}
 }
 for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const p=S.c[a],q=S.c[b];if(p.off||q.off)continue;const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
  if(d<2*R&&d>0){const nx=dx/d,ny=dy/d,o=(2*R-d)/2;p.x-=nx*o;p.y-=ny*o;q.x+=nx*o;q.y+=ny*o;const vn=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
   if(vn>0){const j=vn*.94;p.vx-=j*nx;p.vy-=j*ny;q.vx+=j*nx;q.vy+=j*ny;moving=true;S.ev&&S.ev('clink',vn)}
   /* a touch at any moment of the flick spoils it, also after the gap or off the hand */
   if(a===S.i||b===S.i){S.hit=true;if(!S.free)S.foul=true}}}
 return moving&&!S.goal}

export { W,H,R,GW,VMAX,HARD,HERR,DT,GOALS,SHOTS,NEED,KM,kickCoins,isFree,makeShot,step,handOK };
