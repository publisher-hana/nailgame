const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
const load=n=>{const i=new Image();i.src=`../images/${n}.png`;return i};
const layer=()=>{const c=document.createElement('canvas');c.width=750;c.height=1000;return c.getContext('2d')};
const pusherImg=load('clip_pusher'),nipperImg=load('clip_nipper'),scraperImg=load('clip_scraper'),clipperImg=load('clip_clipper');
// 손 그림: 처음 손 → 푸셔 끝 → 니퍼 끝 → 큐티클(스크래퍼) 끝 → 손톱깎이 끝 (모두 같은 자리에 맞춰 둔 그림)
// 단계마다 앞 그림에서 시작하고, 손톱 하나를 끝낼 때마다 그 손톱만 다음 그림으로 바뀝니다
const HANDS=['clip_hand','clip_pusher_end','clip_nipper_end','clip_cuticle_end','clip_final'].map(load);

// 손톱 뿌리 x, y, 손가락 기울기(라디안), 손톱 반폭, 손톱 길이(뿌리 → 손톱 끝) (순서: 엄지 → 검지 → 중지 → 약지 → 새끼)
const NAILS=[[142,540,-.4,21,66],[266,281,-.08,21,58],[387,233,0,22,62],[488,277,.03,21,57],[608,423,.1,17.5,50]];
const REST=[690,640]; // 도구가 놓여 있는 자리 (화면 좌표, 도구 끝)
// 단계: 푸셔로 큐티클 밀기 → 니퍼로 가스러기 자르기 → 스크래퍼로 손톱 밑 때 긁기 → 손톱깎이로 깎기
// 모든 도구는 손톱 위 동그라미에 한 번 올리면 알아서 작업합니다
const PUSH=0,NIP=1,SCRAPE=2,CLIP=3,STAGES=4;
const MSG=['푸셔를 동그라미 속 손톱 위에 올려 주세요. 큐티클을 쭉쭉 밀어 줘요',
 '니퍼를 동그라미 속 손톱에 올려 주세요. 옆에 일어난 가스러기를 톡톡 잘라 줘요',
 '큐티클 스크래퍼를 동그라미 속 손톱 끝에 올려 주세요. 손톱 밑 때를 싹싹 긁어내요',
 '손톱깎이를 동그라미 속 손톱 끝에 올려 주세요. 톡! 하고 깎아 줘요'];
let stage,i,dust,pos,down=false,t=0,cam,flaps,snip,pieces,auto,fadeA=0;

// 손톱 기준 좌표(가로 u, 뿌리에서 위로 v)를 그림 좌표로 바꿉니다
const toWorld=(n,u,v)=>{const[a,b,r]=NAILS[n];return[a+u*Math.cos(r)+v*Math.sin(r),b+u*Math.sin(r)-v*Math.cos(r)]};
const nail=n=>NAILS[Math.min(n,NAILS.length-1)];

// 지금 그림 = 이번 단계 시작 그림 × (1 − 틀) + 다음 그림 × 틀
const mask=layer(),now=layer(),tmp=layer(),fade=layer();
// 흐릿한 가장자리로 모양을 칠합니다 (그림자로 번지게 그려서 어느 브라우저든 같습니다)
function softFill(g,n,blur,draw){
 const[a,b,r]=NAILS[n];
 g.save();g.setTransform(1,0,0,1,0,0);g.shadowColor=g.fillStyle;g.shadowBlur=blur;g.shadowOffsetX=2000;g.translate(-2000+a,b);g.rotate(r);
 draw(g);g.restore()
}
// 단계마다 바뀌는 자리 (손톱 좌표: 가로 u, 위쪽이 −v)
function area(c,n,from=-1,to=1){
 const[,,,w,L]=NAILS[n],W=w+9,x0=-W+(from+1)*W,x1=-W+(to+1)*W;
 c.beginPath();
 if(stage==PUSH||stage==NIP)c.rect(x0,-L*.8,x1-x0,L*.8+16); // 손톱 뿌리와 둘레 살
 else if(stage==SCRAPE)c.rect(x0,-(L+18),x1-x0,L+34); // 손톱 전체 (손톱 밑 때가 빠집니다)
 else c.rect(x0,-(L+18),x1-x0,L*.5+18); // 손톱 끝 (깎여 나가는 부분)
 c.fill()
}
function reveal(n,alpha=1,from,to){mask.fillStyle=`rgba(0,0,0,${alpha})`;softFill(mask,n,5,c=>area(c,n,from,to));dirtyMask=true}
let dirtyMask=true;
function composeHand(){
 if(!dirtyMask)return;dirtyMask=false;
 const s=Math.min(stage,STAGES);
 now.globalCompositeOperation='source-over';now.clearRect(0,0,750,1000);
 if(s>=STAGES){now.drawImage(HANDS[STAGES],0,0);return}
 now.drawImage(HANDS[s+1],0,0);now.globalCompositeOperation='destination-in';now.drawImage(mask.canvas,0,0);
 tmp.globalCompositeOperation='source-over';tmp.clearRect(0,0,750,1000);tmp.drawImage(HANDS[s],0,0);
 tmp.globalCompositeOperation='destination-out';tmp.drawImage(mask.canvas,0,0);
 now.globalCompositeOperation='lighter';now.drawImage(tmp.canvas,0,0); // 더하기로 합쳐야 경계가 비쳐 보이지 않습니다
 now.globalCompositeOperation='source-over'
}

const FLAP_AT=[-1,1];
const flapPos=f=>{const[,,,w,L]=NAILS[f.n];return toWorld(f.n,FLAP_AT[f.k]*(w+2),L*.2)}; // 니퍼로 집을 자리
// 일어난 껍질 모양: 손톱 옆 살 선을 따라 휘어진 가는 띠 (손톱 좌표)
function flapPath(c,n,s){
 const[,,,w,L]=NAILS[n];
 c.beginPath();c.moveTo(s*(w*.55),L*.04);c.quadraticCurveTo(s*(w+4),L*.02,s*(w+3),-L*.2);c.quadraticCurveTo(s*(w+5),-L*.36,s*(w+1),-L*.48)
}
// 잘린 가스러기: 돌돌 말린 채 손가락 위로 떨어지다 사라집니다
function drawFlap(f){
 const[a,b,r]=NAILS[f.n],s=FLAP_AT[f.k],[p,q]=flapPos(f),al=Math.min(1,(70-(t-f.cut))/20);
 x.save();x.globalAlpha=al;x.translate(f.dx,f.dy);x.translate(p,q);x.rotate(f.spin);x.translate(-p,-q); // 잘린 자리를 중심으로 돌며 떨어집니다
 x.translate(a,b);x.rotate(r);
 x.lineCap='round';flapPath(x,f.n,s);
 x.strokeStyle='#c27466';x.lineWidth=4;x.stroke();x.strokeStyle='#f4c6b8';x.lineWidth=2.2;x.stroke();
 x.restore()
}
// 아직 안 자른 가스러기 자리: 콩닥콩닥 뛰는 작은 분홍 동그라미
function hintFlap(f){
 const[p,q]=flapPos(f),k=1+Math.sin(t*.15)*.15;
 x.save();x.setLineDash([4/cam.z,3/cam.z]);x.strokeStyle='#ff5fa2';x.lineWidth=2.5/cam.z;x.beginPath();x.arc(p,q,9*k,0,7);x.stroke();x.restore()
}
// 밀려서 떨어지는 큐티클: 손톱 뿌리 모양대로 휜 하얀 껍질
function cuticlePath(c,w,L){c.beginPath();c.moveTo(-(w-1),-L*.14);c.quadraticCurveTo(-(w+1),5,0,5);c.quadraticCurveTo(w+1,5,w-1,-L*.14)}
let peels=[];
function drawPeels(){
 peels=peels.filter(p=>{
  const[a,b,r,w,L]=NAILS[p.n];p.dx+=p.vx;p.dy+=p.vy;p.vy+=.2;p.spin+=.03;
  x.save();x.globalAlpha=Math.min(1,p.life/20);x.translate(a+p.dx,b+p.dy);x.rotate(r+p.spin);x.lineCap='round';
  cuticlePath(x,w,L);x.strokeStyle='#cf9a8c';x.lineWidth=4.5;x.stroke();x.strokeStyle='#fbe6de';x.lineWidth=2.5;x.stroke();x.restore();
  return--p.life>0
 })
}

function start(){
 stage=0;i=0;dust=[];down=false;pos=[...REST];snip=0;pieces=[];peels=[];auto=null;fadeA=0;
 flaps=NAILS.flatMap((_,n)=>FLAP_AT.map((_,k)=>({n,k,cut:0})));
 mask.clearRect(0,0,750,1000);dirtyMask=true;
 cam={...camFor(0)};status()
}
// 한 단계가 끝나면 손 전체가 그 단계의 끝 그림으로 스르륵 바뀝니다
function nextStage(){
 composeHand();fade.clearRect(0,0,750,1000);fade.drawImage(now.canvas,0,0);fadeA=1;
 stage++;i=0;down=false;pos=[...REST];auto=null;
 mask.clearRect(0,0,750,1000);dirtyMask=true;
 status()
}
// 손톱 하나를 마치고 다음 손톱(또는 다음 단계)으로
function nextNail(){i++;if(i>=NAILS.length)nextStage();else status()}
function status(){
 const fin=stage>=STAGES;
 const p=fin?100:Math.floor(Math.min(1,(i+(auto?auto.p:0))/NAILS.length)*100);
 $('bar').value=p;
 $('msg').textContent=fin?'손톱 관리 끝! 짧고 깨끗한 손톱이 됐어요 ✨':`${stage+1}단계 ${MSG[stage]} ${p}%`;
 document.querySelectorAll('#navi span').forEach((e,n)=>{e.className=n<stage?'done':n==stage?'now':''});
 fireworks(fin)
}

// 카메라: 손가락 몇 개가 보이도록 조금 크게 보여 주고, 손톱 순서대로 옮겨 갑니다 (엄지일 때는 검지까지 함께)
const Z=1.8,ANCHOR=[375,430];
function camFor(n){
 if(stage>=STAGES||n>=NAILS.length)return{cx:375,cy:500,z:1};
 const L=NAILS[n][4],[p,q]=toWorld(n,0,L*.5);
 if(n==0){const[p2,q2]=toWorld(1,0,NAILS[1][4]*.5);return{cx:(p+p2)/2+10,cy:(q+q2)/2,z:Z}} // 엄지와 검지가 함께 보이게
 return{cx:p,cy:q,z:Z}
}
function camTick(){
 const g=camFor(i),k=.08;
 cam.cx+=(g.cx-cam.cx)*k;cam.cy+=(g.cy-cam.cy)*k;cam.z+=(g.z-cam.z)*k
}
// 화면 ↔ 그림 좌표
const toPic=([p,q])=>[(p-ANCHOR[0])/cam.z+cam.cx,(q-ANCHOR[1])/cam.z+cam.cy];
const toScr=([p,q])=>[(p-cam.cx)*cam.z+ANCHOR[0],(q-cam.cy)*cam.z+ANCHOR[1]];
const camOn=()=>x.setTransform(cam.z,0,0,cam.z,ANCHOR[0]-cam.cx*cam.z,ANCHOR[1]-cam.cy*cam.z);

// 배경: 보라색 테이블과 하늘색 쿠션
function room(){
 x.setTransform(1,0,0,1,0,0);
 x.fillStyle='#c79be0';x.fillRect(0,0,750,1000);
 x.fillStyle='#d8b6ec';x.fillRect(0,0,750,110);
 x.fillStyle='#bcd8f3';x.beginPath();x.roundRect(-40,170,830,760,[170,170,0,0]);x.fill();
 x.fillStyle='#d48ae6';x.beginPath();x.ellipse(375,1010,560,250,0,0,7);x.fill()
}
function ring(a,b,r){x.save();x.setLineDash([10/cam.z,8/cam.z]);x.lineDashOffset=-t*.6/cam.z;x.strokeStyle='#fff';x.lineWidth=4/cam.z;x.beginPath();x.arc(a,b,r,0,7);x.stroke();x.restore()}
const sparkle=(a,b,c=['#fff','#ffe9f3','#fff3c4'])=>{for(let k=0;k<16;k++)dust.push({a,b,u:(Math.random()*4-2),v:-Math.random()*3,life:26,c:c[k%3],s:1.3})};
// 지금 손질할 자리: 가운데 x, y와 반지름 (그림 좌표)
function zone(){
 const n=Math.min(i,NAILS.length-1),[,,,w,L]=nail(n);
 if(stage==PUSH)return[...toWorld(n,0,L*.32),w+14];
 if(stage==NIP)return[...toWorld(n,0,L*.25),w+20];
 if(stage==CLIP)return[...toWorld(n,0,L*.93),w+8];
 return[...toWorld(n,0,L*.82),w+8]
}
const inZone=p=>{const[u,v,R]=zone();return Math.hypot(p[0]-u,p[1]-v)<R+8};


// ── 자동 작업: 도구를 손톱 위 동그라미에 한 번 올리면 알아서 합니다 ──
const AUTO_FRAMES=[110,90,100,50]; // 푸셔 약 1.8초(세 번 밀기), 니퍼 1.5초(양쪽 싹둑), 스크래퍼 1.7초(두 번 긁기), 손톱깎이 0.8초
function startAuto(pic){
 if(auto||stage>=STAGES||!inZone(pic))return;
 auto={n:i,p:0,step:0};down=false
}
function runAuto(){
 if(!auto)return;
 const n=auto.n,[a,b,r,w,L]=NAILS[n];
 auto.p=Math.min(1,auto.p+1/AUTO_FRAMES[stage]);
 const go=(target,k=.25)=>{const s=toScr(target);pos[0]+=(s[0]-pos[0])*k;pos[1]+=(s[1]-pos[1])*k}; // 도구가 그 자리로 스르륵
 if(stage==PUSH){ // 손톱 가운데 위에서 뿌리 쪽으로 세 번 쭉쭉 → 큐티클이 조금씩 밀려납니다
  const ph=(auto.p*3)%1,v=L*.62*(1-ph);
  pos=toScr(toWorld(n,0,v));
  reveal(n,.03);
  if(v<L*.28&&t%2==0){const[p,q]=toWorld(n,(Math.random()-.5)*w*1.4,-2);dust.push({a:p,b:q,u:Math.random()*2-1,v:-Math.random()*1.2,life:22,c:['#fff4ee','#f6d2c4','#ffffff'][t%3],s:1.1})}
 }
 if(stage==NIP){ // 왼쪽 가스러기 → 싹둑 → 오른쪽 가스러기 → 싹둑
  const f=flaps.find(f=>f.n==n&&f.k==(auto.p<.5?0:1));
  go(flapPos(f));
  if(!f.cut&&auto.p>=(f.k?.8:.3))cutFlap(f)
 }
 if(stage==SCRAPE){ // 손톱 끝 밑을 왼쪽 → 오른쪽으로 두 번 긁어서 때를 빼냅니다
  const ph=(auto.p*2)%1,u=(-1+2*ph)*(w-2),sweep=Math.min(1,auto.p*2);
  go(toWorld(n,u,L*.8),.35); // 스크래퍼 끝이 손톱 끝 밑으로 쏙 들어갑니다
  reveal(n,1,-1,-1+2*sweep);if(auto.p>.5)reveal(n,.04);
  if(t%2==0){const[p,q]=toWorld(n,u+(Math.random()-.5)*6,L+2),sp=1+Math.random()*1.5;dust.push({a:p,b:q,u:Math.sin(r)*sp+(Math.random()-.5),v:-Math.cos(r)*sp-.5,life:26,c:['#8a5a3c','#6b4429','#b98b68'][t%3],s:1.4})} // 빠져나온 때가 톡톡 튀어요
 }
 if(stage==CLIP){ // 손톱 끝으로 가서 톡!
  go(toWorld(n,0,L*.93),.3);
  if(!auto.step&&auto.p>=.5){auto.step=1;clipNail(n)}
 }
 if(snip>0)snip--;
 if(t%6==0)status();
 if(auto.p>=1){
  reveal(n,1); // 손톱 하나가 다음 그림으로 완전히 바뀝니다
  if(stage==PUSH)peels.push({n,dx:0,dy:0,vx:(Math.random()-.5)*.8,vy:-1.2,spin:0,life:60}); // 밀린 큐티클이 톡 떨어집니다
  sparkle(...toWorld(n,0,stage==PUSH?L*.05:L*.7));
  auto=null;nextNail()
 }
}
// 니퍼: 싹둑! 일어난 껍질이 잘려 떨어지고, 그쪽 옆자리가 매끈해집니다
function cutFlap(f){
 f.cut=t||1;f.dx=0;f.dy=0;f.spin=0;f.vx=FLAP_AT[f.k]*(.3+Math.random()*.3);f.vy=-1;
 reveal(f.n,1,f.k?0:-1,f.k?1:0);
 snip=10;sparkle(...flapPos(f),['#fff','#ffe9f3','#ffd6c4'])
}

// 손톱깎이: 톡! 깎인 손톱 끝(지금 그림에는 있고 다 깎은 그림에는 없는 부분)이 떨어집니다
function clipNail(n){
 const[a,b,r,w,L]=NAILS[n],tip=toWorld(n,0,L),W=2*w+40,H=60;
 const pc=document.createElement('canvas');pc.width=W;pc.height=H;const q=pc.getContext('2d');
 const toLocal=()=>{q.setTransform(1,0,0,1,0,0);q.translate(W/2,H/2);q.rotate(-r);q.translate(-tip[0],-tip[1])};
 toLocal();q.translate(a,b);q.rotate(r);q.fillStyle='#000';area(q,n); // 손톱 끝 자리만
 toLocal();q.globalCompositeOperation='source-in';q.drawImage(HANDS[CLIP],0,0);
 q.globalCompositeOperation='destination-out';q.drawImage(HANDS[STAGES],0,0);
 pieces.push({n,pc,W,H,dx:0,dy:0,vx:(Math.random()-.5)*1.2,vy:-1.5,spin:0,life:70});
 reveal(n,1);
 snip=12;sparkle(...toWorld(n,0,L*.93))
}
function drawPieces(){ // 깎인 손톱 조각은 빙글 돌며 떨어집니다
 pieces=pieces.filter(s=>{
  const[,,r,,L]=NAILS[s.n],[p,q]=toWorld(s.n,0,L);s.dx+=s.vx;s.dy+=s.vy;s.vy+=.22;s.spin+=.08;
  x.save();x.translate(p+s.dx,q+s.dy);x.rotate(r+s.spin);x.globalAlpha=Math.min(1,s.life/20);x.drawImage(s.pc,-s.W/2,-s.H/2);x.restore();
  return--s.life>0
 })
}

// 도구가 기다리는 자리: 손톱깎이는 지금 손톱 바로 위에 둥실 떠 있고, 나머지는 오른쪽 아래
function restPos(){
 if(stage==CLIP){const n=Math.min(i,NAILS.length-1),[p,q]=toScr(toWorld(n,0,nail(n)[4]+38));return[p+18,q+Math.sin(t*.08)*5]}
 return REST
}
// 도구 그리기 (화면 좌표): 도구 끝이 손가락이 가리키는 곳에 옵니다
function drawTool(){
 x.setTransform(1,0,0,1,0,0);
 if(!down&&!auto){const g=restPos();pos[0]+=(g[0]-pos[0])*.2;pos[1]+=(g[1]-pos[1])*.2}
 const img=[pusherImg,nipperImg,scraperImg,clipperImg][stage],h=[400,290,420,320][stage],w=h*img.width/img.height;
 const r=nail(i)[2];
 x.save();x.shadowColor='#4a2d6a44';x.shadowBlur=10;x.shadowOffsetX=6;x.shadowOffsetY=8;
 if(stage==PUSH){ // 푸셔: 숟가락 머리가 아래로, 손톱 위에서는 손가락 방향에 맞춰 섭니다
  x.translate(...pos);x.rotate(auto?r:.04);x.drawImage(img,-w/2,-h*.995,w,h)
 }else if(stage==NIP){ // 니퍼: 날이 왼쪽, 손잡이가 오른쪽. 자를 때 꽉 쥐듯 오므라듭니다
  const sq=snip?1-Math.sin(snip/10*Math.PI)*.18:1;
  x.translate(...pos);x.rotate(-Math.PI/2+.25);x.scale(sq,1);x.drawImage(img,-w*.52,-h*.005,w,h)
 }else if(stage==CLIP){ // 손톱깎이: 날(그림 왼쪽 아래)이 손톱 끝에 오고, 깎을 때 꾹 눌립니다
  const sq=snip?Math.sin(snip/12*Math.PI):0;
  x.translate(...pos);x.rotate(-.12+sq*.05);x.scale(1,1-sq*.06);x.drawImage(img,-w*(15/770),-h*(778/900),w,h)
 }else{ // 스크래퍼: 손잡이가 위로, 긁을 때 살짝 흔들립니다
  const j=auto?Math.sin(t*.9)*1.5:0;
  x.translate(pos[0]+j,pos[1]);x.rotate(auto?r:.08);x.drawImage(img,-w/2,-h*.995,w,h)
 }
 x.restore();
 if(stage==SCRAPE&&auto){ // 손톱 끝을 도구 위에 다시 그려서, 도구 끝이 손톱 밑에 들어간 것처럼 보이게
  const[a,b,r2,w2,L]=NAILS[auto.n];
  x.save();camOn();x.translate(a,b);x.rotate(r2);x.beginPath();x.roundRect(-(w2-1),-(L+20),2*(w2-1),L*.26+20,[w2,w2,0,0]);x.rotate(-r2);x.translate(-a,-b);x.clip();
  x.drawImage(now.canvas,0,0);x.restore()
 }
}

function loop(){
 t++;
 room();camTick();composeHand();
 camOn();
 x.save();x.shadowColor='#4a2d6a55';x.shadowBlur=30;x.shadowOffsetX=10;x.shadowOffsetY=16;x.drawImage(now.canvas,0,0);x.restore();
 if(fadeA>0){x.save();x.globalAlpha=fadeA;x.drawImage(fade.canvas,0,0);x.restore();fadeA=Math.max(0,fadeA-.04)} // 단계가 바뀔 때 스르륵
 flaps.forEach(f=>{
  if(!f.cut){if(stage==NIP&&f.n==i&&!(auto&&auto.p>(f.k?.8:.3)))hintFlap(f);return}
  if(t-f.cut>70)return;f.dx+=f.vx;f.dy+=f.vy;f.vy+=.22;f.spin+=.04*FLAP_AT[f.k];drawFlap(f) // 잘린 가스러기는 돌며 떨어집니다
 });
 if(stage<STAGES&&!auto){const[u,v,R]=zone();ring(u,v,R)}
 runAuto();
 drawPieces();drawPeels();
 dust=dust.filter(s=>{s.a+=s.u;s.b+=s.v;s.v+=.12;x.fillStyle=s.c;x.beginPath();x.arc(s.a,s.b,s.s,0,7);x.fill();return--s.life>0});
 if(stage>=STAGES){
  x.setTransform(1,0,0,1,0,0);x.font='44px sans-serif';x.textAlign='center';
  [[90,330],[660,250],[680,640],[110,800]].forEach(([a,b],n)=>x.fillText('✨',a,b+Math.sin(t*.08+n)*6))
 }else drawTool();
 requestAnimationFrame(loop)
}

// 손가락에 가려지지 않도록 도구는 손가락보다 위에서 작동합니다 (화면 좌표)
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*1000/r.height-90]}
cv.onpointerdown=e=>{if(stage>=STAGES||auto)return;cv.setPointerCapture(e.pointerId);
 const p=point(e);if(stage==CLIP&&Math.hypot(p[0]-pos[0],p[1]-pos[1]+60)<110){auto={n:i,p:0,step:0};return} // 손톱 위에 떠 있는 손톱깎이를 톡 누르면 바로 깎아요
 down=true;pos=p;startAuto(toPic(pos))};
cv.onpointermove=e=>{if(!down||auto)return;pos=point(e);startAuto(toPic(pos))};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=start;
Promise.all([pusherImg,nipperImg,scraperImg,clipperImg,...HANDS].map(m=>m.decode())).then(()=>{start();loop()});
