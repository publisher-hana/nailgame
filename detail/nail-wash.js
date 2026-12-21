const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
// 손 모양(기본.png 기준)에서 젤·면도·거품을 해야 할 자리: [x, y0, y1, y0, y1, ...] (세로 10칸 간격)
const HANDCELLS=[[70,560,560],[80,550,590],[90,550,610],[100,560,630],[110,560,660],[120,570,680],[130,580,710],[140,590,730],[150,610,760],[160,630,790],[170,650,800],[180,680,820],[190,700,840],[200,710,850],[210,320,350,720,860],[220,290,460,710,880],[230,290,520,680,900],[240,300,910],[250,320,910],[260,360,930],[270,420,950],[280,460,980],[290,530,990],[300,570,990],[310,580,990],[320,580,990],[330,270,990],[340,250,990],[350,240,990],[360,240,990],[370,260,990],[380,400,990],[390,570,990],[400,580,990],[410,560,990],[420,460,990],[430,380,990],[440,320,990],[450,300,990],[460,300,990],[470,300,490,620,900,980,990],[480,630,870],[490,620,840],[500,610,800],[510,590,760],[520,570,700],[530,550,660],[540,530,630],[550,500,610],[560,480,590],[570,470,560],[580,460,530],[590,450,510]].flatMap(([a,...r])=>{const o=[];for(let i=0;i<r.length;i+=2)for(let b=r[i];b<=r[i+1];b+=10)o.push([a,b]);return o});
// 큐티클 단계에서 긁어야 할 손톱 끝 자리와 손톱 가운데
const NAILCELLS=[[64,545],[64,548],[64,551],[69,550],[69,553],[70,544],[70,547],[75,543],[75,546],[75,549],[80,545],[80,548],[80,551],[85,554],[86,548],[86,551],[90,556],[91,553],[96,556],[212,296],[212,301],[212,305],[216,291],[216,296],[217,300],[221,291],[221,295],[221,300],[225,291],[225,295],[225,300],[230,291],[230,296],[230,300],[234,296],[234,305],[235,301],[239,297],[239,301],[239,306],[244,307],[334,247],[334,252],[339,237],[339,242],[339,247],[344,237],[344,242],[345,247],[350,237],[350,242],[350,247],[355,237],[355,242],[355,247],[361,238],[361,243],[361,248],[361,253],[367,249],[367,254],[367,259],[373,261],[445,300],[445,305],[450,295],[450,300],[454,290],[454,294],[454,299],[459,289],[459,294],[459,299],[463,289],[463,294],[463,299],[468,294],[468,299],[473,300],[473,305],[576,455],[580,458],[581,454],[585,452],[585,456],[586,448],[589,458],[590,447],[590,450],[590,454],[594,449],[594,453],[594,457],[594,460],[599,455]];
const NAILCENT=[[75,546],[224,294],[351,241],[460,292],[591,449]];
const STEPS=[
 ['쉐이빙 젤','젤을 손 전체에 뿌려 주세요',34],
 ['면도날','면도날로 젤과 털을 밀어 주세요',29],
 ['클렌저','손을 눌러 클렌저를 짜 주세요',0],
 ['전동 솔','전동 솔로 거품을 내 주세요',44],
 ['샤워기','물로 거품을 헹궈 주세요',42],
 ['수건','수건으로 물기를 닦아 주세요',44],
 ['큐티클 푸셔','푸셔로 손톱 끝의 때를 긁어 주세요',15]
];
// 기본.png는 손이 작고 아래쪽에 있어서, 손 장면을 키워 가운데에 그려요 (손목은 화면 아래에 붙게)
const VIEW={k:1.13,x:0,y:-131};
const TS=.8;                // 도구 그림 크기 (손 장면을 키운 만큼 도구는 줄여요)
const GEL_NEED=1;           // 클렌저를 몇 번 짜야 다음 단계로 가는지
const CENTER=[350,733];     // 클렌저가 짜지는 자리 (손등 가운데)
// 그림을 바꾸면 VER 숫자를 올려 주세요: 브라우저가 예전 그림을 캐시에서 꺼내 쓰지 않고 새로 받아요
const VER=8;
const load=n=>{const i=new Image();i.src=`../images/${n}.png?v=${VER}`;return i};
// 손 그림 (wash-base는 기본.png 그대로, 나머지는 모두 wash-base와 손 모양이 딱 겹치도록 맞춰 둔 그림)
// wash-base 기본 → wash-spray 스프레이완료 → wash-shaved 면도완료 → wash-suds 거품완료
// → wash-wet 샤워완료 → wash-dry 수건완료 → wash-cuticle 큐티클 시작 → wash-done 최종
const base=load('wash-base'),photo=load('wash-spray'),shavedImg=load('wash-shaved'),suds=load('wash-suds');
const wetImg=load('wash-wet'),dryImg=load('wash-dry'),cutImg=load('wash-cuticle'),done=load('wash-done');
const can=load('gel'),bottle=load('cleanser'),blobImg=load('cleanser-gel'),water=load('shower-water');
// 모든 단계의 손을 이 윤곽 하나로 잘라서 그려요 (그림마다 테두리가 달라 생기는 그림자를 없애요)
const mask=load('wash-mask');
// 도구 그림, 그림 안의 작용점(가로, 세로 비율), 화면에 그릴 높이 (2번 클렌저는 따로 그립니다)
const TOOLS=[null,[load('func2'),.394,.167,420],null,[load('func3'),.498,.258,400],[load('func4'),.46,.131,520],[load('func5'),.5,.51,230],[load('cuticle-tool'),.4,.99,420]];
const layer=()=>{const c=document.createElement('canvas');c.width=750;c.height=1000;return c.getContext('2d')};
const skin=layer(),tmp=layer();
// 손 그림 층 (아래 → 위): 최종, 큐티클 시작, 수건완료, 샤워완료, 면도완료, 스프레이완료(hair), 거품(foam)
let finL,cutL,dryL,wetL,shv,hair,foam,gel,fresh,bits,blobs,press,area,left,step,pos,tilt=0,t=0,down=false,swap=0,dryFade=1;
const rnd=n=>Math.random()*n;
const dot=(g,a,b,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(a,b,r,0,7);g.fill()};
const wipe=g=>g.clearRect(0,0,750,1000);
const bit=(a,b,c,s)=>bits.push({a,b,c,s,u:rnd(6)-3,v:-rnd(3),life:30});
const onHand=(a,b)=>HANDCELLS.some(([u,v])=>Math.hypot(u-a,v-b)<12);
const fill=img=>{const g=layer();g.drawImage(img,0,0);return g};

// 가운데는 진하고 가장자리는 부드러운 둥근 붓
function soft(g,a,b,r,k){const m=g.createRadialGradient(a,b,0,a,b,r);m.addColorStop(0,`rgba(255,255,255,${k})`);m.addColorStop(.6,`rgba(255,255,255,${k*.8})`);m.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=m;g.beginPath();g.arc(a,b,r,0,7);g.fill()}
// 그림(img)을 둥근 붓 모양으로 g에 덧칠합니다 (붓 크기만큼만 그려서 가볍게)
function paint(g,img,a,b,r){
 const x0=Math.max(0,Math.floor(a-r)),y0=Math.max(0,Math.floor(b-r)),w=Math.min(750,Math.ceil(a+r))-x0,h=Math.min(1000,Math.ceil(b+r))-y0;if(w<=0||h<=0)return;
 tmp.clearRect(x0,y0,w,h);soft(tmp,a,b,r,1);
 tmp.globalCompositeOperation='source-in';tmp.drawImage(img,x0,y0,w,h,x0,y0,w,h);tmp.globalCompositeOperation='source-over';
 g.drawImage(tmp.canvas,x0,y0,w,h,x0,y0,w,h)
}
// 둥근 붓 모양으로 지우기 (가장자리가 부드럽게)
function rub(g,a,b,r){g.save();g.globalCompositeOperation='destination-out';soft(g,a,b,r,1);g.restore()}
function begin(){area=step==6?NAILCELLS:HANDCELLS;left=new Set(area.keys())}
function start(){
 step=0;pos=[375,700];bits=[];blobs=[];press=-99;swap=0;dryFade=1;
 [finL,cutL,dryL,wetL,shv,hair]=[done,cutImg,dryImg,wetImg,shavedImg,photo].map(fill);
 [foam,gel,fresh]=[layer(),layer(),layer()];
 const only=+document.body.dataset.start||0;
 if(only){step=only;[hair,shv,wetL].forEach(wipe)}
 begin();$('next').hidden=true;status()
}
// 클렌저 한 번 짜기: 어디를 눌러도 손 가운데에 짜집니다
function squeeze(a,b){
 if(blobs.length>=GEL_NEED||!onHand(a,b))return;
 press=t;blobs.push({a:CENTER[0]+blobs.length*30,b:CENTER[1]-blobs.length*20,born:t,k:1})
}
function apply(a,b){
 if(step==null||step>6||step==2)return; // 그림을 다 불러오기 전에는 아무것도 하지 않아요
 const R=STEPS[step][2];let hit=0;
 left.forEach(i=>{const[u,v]=area[i];if(Math.hypot(u-a,v-b)<R){left.delete(i);hit++}});
 const erase=g=>{g.save();g.globalCompositeOperation='destination-out';dot(g,a,b,R,'#000');g.restore()};
 // 젤: 뿌린 자리(gel)는 스프레이완료 그림을 드러내는 가림막, fresh는 막 뿌린 하얀 거품 (서서히 가라앉음)
 if(step==0){soft(gel,a,b,R*1.25,1);soft(fresh,a,b,R*.9,.55)}
 // 면도: 스프레이완료 그림을 밀어 내면 밑에 면도완료 그림이 드러납니다
 if(step==1){erase(hair);if(hit){bit(a,b,'#fff',7);bit(a,b,'#f4f6fa',5);bit(a,b,'#3b2314',2)}}
 // 거품기: 문지른 자리에 거품완료 그림이 덮이고, 짜 둔 클렌저는 거품으로 풀립니다
 if(step==3){paint(foam,suds,a,b,R*1.2);blobs.forEach(o=>{if(Math.hypot(o.a-a,o.b-b)<R+40)o.k=Math.max(0,o.k-.05)});if(hit&&rnd(1)<.5)bit(a+rnd(40)-20,b+rnd(40)-20,'#ffffffcc',3+rnd(4))}
 // 샤워: 거품을 씻어 내면 샤워완료 그림 (파란 물방울이 튀어요)
 if(step==4){rub(foam,a,b,R*1.15);if(hit)for(let i=0;i<2;i++)bit(a+rnd(60)-30,b+rnd(40)-20,['#8fd6ffcc','#cdeeffdd','#5fbff0bb'][i%3],3+rnd(5))}
 // 수건: 물기를 닦으면 수건완료 그림
 if(step==5)rub(wetL,a,b,R*1.15);
 // 큐티클 푸셔: 손톱 끝 때를 긁으면 최종 손톱이 드러납니다
 if(step==6){erase(cutL);if(hit)bit(a,b,'#3a2a1c',3)}
 if(left.size<area.length*(step==6?.04:.08)){
  if(step==1)wipe(hair);
  if(step==3){wipe(shv);wipe(foam);foam.drawImage(suds,0,0);blobs=[]}
  if(step==4)wipe(foam);
  if(step==5)wipe(wetL);
  if(step==6)wipe(cutL);
  if(step==0)swap=1; // 덜 뿌린 자리까지 스프레이완료 그림으로 서서히 채워집니다
  step++;down=false;if(step<7)begin()
 }
}
function status(){
 const fin=step>6,pct=fin?100:step==2?Math.floor(blobs.length/GEL_NEED*100):Math.floor((1-left.size/area.length)*100);
 $('bar').value=pct;$('next').hidden=!fin;fireworks(fin);
 $('msg').textContent=fin?'손과 손톱이 모두 깨끗해졌어요! ✨':`${step+1}단계 ${STEPS[step][0]}: ${STEPS[step][1]} ${pct}%`;
 document.querySelectorAll('#navi span').forEach((e,i)=>{e.className=i<step?'done':i==step?'now':'';e.setAttribute('aria-current',i==step?'step':'false')})
}
function box(a,b,w,h,r,c){x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
function tool(a,b){
 x.save();
 if(step==2){[a,b]=CENTER;x.translate(a,b+Math.sin(t*.06)*3)}else x.translate(a,b); // 클렌저 병은 손 가운데에 떠 있어요
 x.scale(TS,TS);
 if(step==0){
  if(down){const m=x.createLinearGradient(90,0,-10,0);m.addColorStop(0,'#ffffffee');m.addColorStop(.6,'#ffffff88');m.addColorStop(1,'#ffffff00');
   x.fillStyle=m;x.beginPath();x.moveTo(90,-4);x.lineTo(90,4);x.quadraticCurveTo(30,30,-10,34);x.lineTo(-10,-34);x.quadraticCurveTo(30,-30,90,-4);x.fill();
   x.fillStyle='#ffffffcc';for(let i=0;i<14;i++){const k=(t*.09+i*.071)%1,u=90-k*105,v=(i%2?1:-1)*((i*13)%30)*k;x.beginPath();x.arc(u,v,1+k*2.5,0,7);x.fill()}}
  x.drawImage(can,88,-17,can.width*420/can.height,420)
 }
 if(step==2){ // 클렌저 병: 펌프 끝이 짜는 자리의 오른쪽 위, 누르면 꾹 눌렸다가 돌아옵니다
  const h=330,w=bottle.width*h/bottle.height,p=t-press,sq=p>=0&&p<14?Math.sin(p/14*Math.PI)*.07:0;
  x.translate(70,-85);x.rotate(.18);x.translate(-w*.012,-h*.026);
  x.translate(0,h*sq*.3);x.drawImage(bottle,0,0,w,h*(1-sq*.3))
 }
 if(step==1||step>2){
  const[img,fx,fy,h]=TOOLS[step],w=img.width*h/img.height;
  const put=()=>x.drawImage(img,-w*fx,-h*fy,w,h);
  if(step==1){x.rotate(-.15+tilt+(down?Math.sin(t*.7)*.04:0));put()}
  if(step==3){ // 손잡이는 떨리고 솔 머리는 회전
   if(down)x.translate(rnd(3)-1.5,rnd(3)-1.5);put();
   if(down){x.beginPath();x.arc(0,0,60,0,7);x.clip();x.rotate(t*.45);put()}
  }
  if(step==4){
   if(down)for(let i=0;i<4;i++){ // 물줄기: 샤워기 머리(60,-60)에서 나온 물방울 덩어리가 커지며 손으로 쏟아져요
    const k=(t*.05+i/4)%1,u=60-75*k,v=-60+80*k,w=60+170*k,h=w*water.height/water.width;
    x.save();x.globalAlpha=Math.min(1,k*4)*(1-k*.5);x.translate(u,v);x.rotate(i*1.7+t*.01);x.drawImage(water,-w/2,-h/2,w,h);x.restore()}
   x.translate(60,-60);x.rotate(-.35+tilt);put()
  }
  if(step==5){x.rotate(tilt*1.5);if(down)x.scale(1+Math.sin(t*.5)*.07,1-Math.sin(t*.5)*.07);put()}
  if(step==6){if(down)x.translate(0,Math.sin(t*.9)*5);x.rotate(-.1+tilt*.5);put()} // 손톱 위쪽에서 내려와 끝으로 긁어요
 }
 x.restore()
}
// 짜 놓은 클렌저 덩어리: 펌프에서 떨어져 톡 하고 퍼집니다
function drawBlobs(){
 blobs.forEach(o=>{
  if(o.k<=0)return;const p=t-o.born,W=100,H=W*blobImg.height/blobImg.width;
  if(p<8){dot(x,o.a+56*(1-p/8),o.b-68*(1-p/8),5,'#7fd0f6');return} // 펌프에서 떨어지는 방울
  const s=Math.min(1,.3+(p-8)/10*.7),sy=s*(1+Math.max(0,1-(p-8)/10)*.15);
  x.globalAlpha=o.k;x.drawImage(blobImg,o.a-W*s/2,o.b-H*sy*.75,W*s,H*sy);x.globalAlpha=1
 })
}
function room(){ // 배경은 hand-care처럼 .stage 보라색 그라데이션이 비쳐 보여요
 x.clearRect(0,0,750,1000)
}
// 기본 손 + 뿌린 젤 (젤은 손 모양 안에만 보입니다)
function drawBase(){
 x.drawImage(base,0,0);
 // 뿌린 자리만 스프레이완료 그림
 wipe(skin);skin.drawImage(gel.canvas,0,0);
 skin.globalCompositeOperation='source-in';skin.drawImage(photo,0,0);skin.globalCompositeOperation='source-over';
 x.drawImage(skin.canvas,0,0);
 // 막 뿌린 거품 (손 모양 안에만)
 wipe(skin);skin.drawImage(fresh.canvas,0,0);
 skin.globalCompositeOperation='destination-in';skin.drawImage(photo,0,0);skin.globalCompositeOperation='source-over';
 x.drawImage(skin.canvas,0,0);
 fresh.save();fresh.globalCompositeOperation='destination-out';fresh.fillStyle='rgba(0,0,0,.03)';fresh.fillRect(0,0,750,1000);fresh.restore()
}
function loop(){
 t++;tilt*=.85;
 x.setTransform(1,0,0,1,0,0);room();x.setTransform(VIEW.k,0,0,VIEW.k,VIEW.x,VIEW.y);
 if(step==0){drawBase();tool(...pos);requestAnimationFrame(loop);return}
 // 큐티클 단계가 되면 수건완료 손이 서서히 큐티클 시작 손으로 바뀝니다
 if(step>=6)dryFade=Math.max(0,dryFade-.04);
 wipe(skin);
 [finL,cutL].forEach(g=>skin.drawImage(g.canvas,0,0));
 skin.globalAlpha=dryFade;skin.drawImage(dryL.canvas,0,0);skin.globalAlpha=1;
 [wetL,shv,hair,foam].forEach(g=>skin.drawImage(g.canvas,0,0));
 skin.globalCompositeOperation='destination-in';skin.drawImage(mask,0,0);skin.globalCompositeOperation='source-over';
 x.drawImage(skin.canvas,0,0);
 drawBlobs();
 if(step==2&&blobs.length>=GEL_NEED&&t-press>40){step++;begin();status()} // 다 짜면 거품기로
 if(swap){swap=Math.max(0,swap-.04);x.globalAlpha=swap;drawBase();x.globalAlpha=1;if(!swap)wipe(gel)}
 // 큐티클 단계: 긁어야 할 손톱 끝을 점선으로 알려 줘요
 if(step==6){x.strokeStyle='#fff';x.lineWidth=3;x.setLineDash([8,7]);NAILCENT.forEach(([a,b])=>{x.beginPath();x.ellipse(a,b+4,25,19,0,0,7);x.stroke()});x.setLineDash([])}
 bits=bits.filter(p=>{p.a+=p.u;p.b+=p.v;p.v+=.4;dot(x,p.a,p.b,p.s,p.c);return--p.life>0});
 if(step<7)tool(...pos);
 else{x.font='44px sans-serif';[[180,330],[520,200],[600,640],[190,720]].forEach(([a,b])=>x.fillText('✨',a,b))}
 requestAnimationFrame(loop)
}
// 손가락에 가려지지 않도록 도구는 손가락보다 위에서 작동합니다
function point(e){const r=cv.getBoundingClientRect(),u=(e.clientX-r.left)*750/r.width,v=(e.clientY-r.top)*1000/r.height;return[(u-VIEW.x)/VIEW.k,(v-VIEW.y)/VIEW.k-72]}
cv.onpointerdown=e=>{if(step==null)return;cv.setPointerCapture(e.pointerId);down=true;pos=point(e);if(step==2)squeeze(...pos);else apply(...pos);status()};
cv.onpointermove=e=>{
 if(!down)return;const p=point(e),[u,v]=pos,k=Math.ceil(Math.hypot(p[0]-u,p[1]-v)/15)||1;
 for(let i=1;i<=k&&down;i++)apply(u+(p[0]-u)*i/k,v+(p[1]-v)*i/k);
 tilt=Math.max(-.3,Math.min(.3,(p[0]-u)*.006));pos=p;status()
};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=start;
Promise.all([mask,water,base,photo,shavedImg,suds,wetImg,dryImg,cutImg,done,can,bottle,blobImg,...TOOLS.filter(v=>v).map(v=>v[0])].map(i=>i.decode())).then(()=>{start();loop()});
