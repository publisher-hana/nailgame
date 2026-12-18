const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
const load=n=>{const i=new Image();i.src=`../images/${n}.png`;return i};
const layer=()=>{const c=document.createElement('canvas');c.width=750;c.height=1000;return c.getContext('2d')};
const hand=load('care_hand2'),tipBox=load('ext_box'),glueTube=load('ext_glue'),drillImg=load('ext_drill'),brushImg=load('ext_brush'),dotImg=load('ext_dot'),spongeImg=load('ext_sponge'),penImg=load('ext_pen');
const partImgs=[1,2,3,4].map(n=>load('ext_part'+n)); // 파츠: 1 꽃, 2 진주, 3 리본, 4 하트
const tipImgs=[5,1,2,3,4].map(n=>load('ext_tip'+n)); // 손가락마다 붙일 네일 팁 (엄지, 검지, 중지, 약지, 새끼)

// 손톱 뿌리 x, y, 손가락 기울기(라디안), 손톱 반폭 (순서: 엄지 → 검지 → 중지 → 약지 → 새끼)
const EXT=[[116,500,-.4,19],[248,214,-.05,20],[380,164,0,21],[493,217,.03,20],[612,363,.3,17]];
const GLUE_REST=[575,850],TIP_REST=[150,815],DRILL_REST=[585,700],BRUSH_REST=[530,900],DOT_REST=[560,880],SPONGE_REST=[560,860],PEN_REST=[455,790]; // 도구가 놓여 있는 자리
// 단계: 0 팁 붙이기, 1 드릴로 다듬기, 2 분홍 매니큐어, 3 도트 찍기, 4 스펀지 그라데이션, 5 파츠 붙이기
const MSG={glue:'글루를 동그라미 속 손톱에 짜 주세요',tip:'케이스에서 네일 팁을 끌어다 손톱에 붙여 주세요',
 drill:'드릴로 울퉁불퉁한 팁 가장자리를 매끈하게 다듬어 주세요',polish:'분홍 매니큐어로 손톱을 칠해 주세요',
 dot:'도트 펜으로 동그라미 자리에 콕콕 점을 찍어 주세요',
 sponge:'스펀지로 엄지와 새끼손톱 끝을 슥슥 문질러 그라데이션을 넣어 주세요',
 parts:'펜 끝으로 케이스의 반짝이는 칸을 눌러 파츠를 집고, 동그라미 속 손톱에 붙여 주세요'};
let tips,frosts,pinks; // 팁 그림, 다듬기 전 가루 테두리, 분홍 매니큐어 그림
let cam={cx:375,cy:470,z:1};
let stage,i,phase,glue,tip,drill,paint,dots,grad,dabs,parts,held,ea,stars,pos,down=false,t=0;
const paintLayer=layer(),pinkLayer=layer(); // 칠한 자리, 분홍 손톱

function start(){
 cam={cx:ANCHOR[0],cy:ANCHOR[1],z:1};
 stage=0;i=0;phase='glue';glue=EXT.map(()=>0);tip=EXT.map(()=>0);drill=EXT.map(()=>0);ea=null;stars=[];dots=DOTS.map(()=>0);grad=EXT.map(()=>0);dabs=[];parts=EXT.map(()=>0);held=null;
 paint=EXT.map(()=>new Set());paintLayer.clearRect(0,0,750,1000);
 pos=[...GLUE_REST];down=false;status()
}
const sum=a=>a.reduce((p,q)=>p+q,0);
const painted=n=>Math.min(1,paint[n].size/(PTS[n].length*.85));
function status(){
 const done=stage>5;
 const k=stage==0?(sum(glue)+sum(tip))/(EXT.length*2):stage==1?sum(drill)/EXT.length:stage==2?sum(EXT.map((_,n)=>painted(n)))/EXT.length:stage==3?dots.filter(v=>v).length/DOTS.length:stage==4?sum(GRAD.map(n=>grad[n]))/GRAD.length:parts.filter(v=>v).length/EXT.length;
 const p=done?100:Math.floor(k*100);
 $('bar').value=p;$('next').hidden=!done;
 const say=stage==0?MSG[phase]:[,MSG.drill,MSG.polish,MSG.dot,MSG.sponge,MSG.parts][stage];
 $('msg').textContent=done?'네일 연장 완성! 도트, 그라데이션, 파츠로 꾸민 반짝반짝 손톱이 됐어요 ✨':`${stage+1}단계 ${say} ${p}%`;
 document.querySelectorAll('#navi span').forEach((e,n)=>{e.className=n<stage?'done':n==stage?'now':''});
 fireworks(done)
}
// 카메라: 도트(4단계)와 파츠(6단계)는 지금 꾸미는 손톱을 크게 보여 줍니다. 도구와 파츠 케이스는 화면에 그대로 있습니다
const ANCHOR=[375,470],ZOOM=2.3;
function camGoal(){
 if(stage==3){const k=dots.findIndex(v=>!v);if(k>=0){const n=DOTS[k][0];return{cx:toWorld(n,0,tipWH(n)[1]*.5)[0],cy:toWorld(n,0,tipWH(n)[1]*.5)[1],z:ZOOM}}}
 if(stage==5){const n=parts.findIndex(v=>!v);if(n>=0){const[a,b]=partSpot(n);return{cx:a,cy:b+12,z:ZOOM}}}
 return{cx:ANCHOR[0],cy:ANCHOR[1],z:1}
}
function camTick(){
 const g=camGoal();
 if(stage!=3&&stage!=5&&stage<6){cam=g;return} // 다른 단계는 손 전체 그대로
 const k=.1;cam.cx+=(g.cx-cam.cx)*k;cam.cy+=(g.cy-cam.cy)*k;cam.z+=(g.z-cam.z)*k
}
const camOn=()=>x.setTransform(cam.z,0,0,cam.z,ANCHOR[0]-cam.cx*cam.z,ANCHOR[1]-cam.cy*cam.z);
const screenOn=()=>x.setTransform(1,0,0,1,0,0);
const toPic=([p,q])=>[(p-ANCHOR[0])/cam.z+cam.cx,(q-ANCHOR[1])/cam.z+cam.cy]; // 화면 → 그림 좌표

function nextStage(){
 stage++;i=0;ea=null;down=false;
 const rest=[,DRILL_REST,BRUSH_REST,DOT_REST,SPONGE_REST,PEN_REST][stage];if(rest)pos=[...rest]; // 다 끝나면(완성) 도구 자리는 그대로 둡니다
 status()
}

// 배경: 보라색 테이블과 하늘색 쿠션
function room(){
 x.setTransform(1,0,0,1,0,0);
 x.fillStyle='#c79be0';x.fillRect(0,0,750,1000);
 x.fillStyle='#d8b6ec';x.fillRect(0,0,750,110);
 x.fillStyle='#bcd8f3';x.beginPath();x.roundRect(-40,170,830,760,[170,170,0,0]);x.fill();
 x.fillStyle='#d48ae6';x.beginPath();x.ellipse(375,1010,560,250,0,0,7);x.fill()
}
function ring(a,b,r){const z=cam.z;x.save();x.setLineDash([10/z,8/z]);x.lineDashOffset=-t*.6/z;x.strokeStyle='#fff';x.lineWidth=4/z;x.beginPath();x.arc(a,b,r,0,7);x.stroke();x.restore()}
const ease=k=>k<.5?2*k*k:1-(-2*k+2)**2/2;
const nailMid=n=>{const[a,b,r]=EXT[n];return[a+Math.sin(r)*30,b-Math.cos(r)*30]}; // 손톱 가운데
// 팁 크기: 폭은 손톱과 같고, 길이는 폭의 2.6배
const tipWH=n=>{const W=EXT[n][3]*2.1;return[W,W*2.6]};
// 손톱 기준 좌표(가로 u, 뿌리에서 위로 v)를 화면 좌표로 바꿉니다
const toWorld=(n,u,v)=>{const[a,b,r]=EXT[n];return[a+u*Math.cos(r)+v*Math.sin(r),b+u*Math.sin(r)-v*Math.cos(r)]};
const tipMid=n=>toWorld(n,0,tipWH(n)[1]*.5); // 팁 가운데

// 칠해야 하는 자리: 아몬드 모양 팁 안쪽의 점들 (손톱마다)
const PTS=EXT.map((_,n)=>{
 const[W,H]=tipWH(n),p=[];
 for(let v=6;v<H-8;v+=6){
  const s=v/H,hw=W/2*(s<.4?Math.sqrt(1-((.4-s)/.42)**2):1-((s-.4)/.6)**1.6)*.85;
  for(let u=-hw;u<=hw;u+=6)p.push(toWorld(n,u,v))
 }
 return p
});

// 투명한 팁 그림에 완성 사진처럼 뿌리는 분홍, 끝은 뽀얀 라벤더 빛을 입힙니다
function tint(img){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');
 g.drawImage(img,0,0);g.drawImage(img,0,0); // 살짝만 겹쳐 맑게 비치도록 합니다
 g.globalCompositeOperation='source-atop';
 const gr=g.createLinearGradient(0,c.height,0,0);
 gr.addColorStop(0,'rgba(255,170,198,.32)');gr.addColorStop(.45,'rgba(222,188,246,.4)');gr.addColorStop(.8,'rgba(242,232,255,.58)');gr.addColorStop(1,'rgba(255,255,255,.8)');
 g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
 g.globalCompositeOperation='destination-out'; // 뿌리 쪽은 더 투명하게 해서 분홍 손톱이 비칩니다
 const fade=g.createLinearGradient(0,c.height,0,c.height*.35);
 fade.addColorStop(0,'rgba(0,0,0,.45)');fade.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);
 g.globalCompositeOperation='source-over';g.globalAlpha=.5;g.drawImage(img,0,0); // 윤기는 다시 살립니다
 return c
}
// 팁 모양을 꽉 채운 그림 (투명한 팁을 여러 번 겹쳐 그려 속을 채웁니다)
function solid(img,fill){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');
 for(let k=0;k<8;k++)g.drawImage(img,0,0);
 g.globalCompositeOperation='source-atop';g.fillStyle=fill(g,c);g.fillRect(0,0,c.width,c.height);
 return c
}
// 다듬기 전 팁 가장자리에 붙은 하얀 가루 테두리
const frost=img=>solid(img,()=>'rgba(255,255,255,.95)');
// 반짝이는 분홍 매니큐어
function pink(img){
 const c=solid(img,(g,c)=>{const gr=g.createLinearGradient(0,c.height,0,0);gr.addColorStop(0,'#d9006a');gr.addColorStop(.5,'#ff0f86');gr.addColorStop(1,'#ff2a96');return gr});
 const g=c.getContext('2d');g.globalCompositeOperation='source-atop';
 g.globalAlpha=.3;g.drawImage(img,0,0); // 팁의 윤기
 g.globalAlpha=.8;g.fillStyle='#fff';g.beginPath();g.ellipse(c.width*.33,c.height*.42,c.width*.05,c.height*.26,-.05,0,7);g.fill(); // 하이라이트
 g.globalAlpha=.4;g.beginPath();g.ellipse(c.width*.68,c.height*.62,c.width*.04,c.height*.12,0,0,7);g.fill();
 return c
}
// 팁 그림: 폭은 손톱과 똑같이, 둥근 뿌리는 손톱 뿌리(원점)에 맞추고 뾰족한 끝이 위로 길게 뻗습니다
function drawTip(n,img=tips[n],sx=1,sy=1){
 const[W0,H0]=tipWH(n),W=W0*sx,H=H0*sy;
 x.drawImage(img,-W/2,-H+3,W,H)
}
function drawTipShadowed(n){x.save();x.shadowColor='#6b4a9a44';x.shadowBlur=6;x.shadowOffsetY=2;drawTip(n);x.restore()}
// 붙인 팁은 처음엔 뭉툭하고 뿌옇습니다. 드릴로 다듬을수록(rough → 0) 맑고 날씬해집니다
function drawRoughTip(n,rough){
 if(rough>0){x.globalAlpha=.85*rough;drawTip(n,frosts[n],1+.3*rough,1+.1*rough);x.globalAlpha=1} // 팁보다 살짝 크고 하얀 가루 테두리
 drawTipShadowed(n);
 if(rough>0){x.globalAlpha=.45*rough;drawTip(n,frosts[n]);x.globalAlpha=1} // 뿌옇게 거친 표면
}
// 손톱 위에 짠 분홍 글루 방울 (k: 크기 0~1)
function drawGlue(w,k){
 const s=w*.5*k;if(s<=0)return;
 x.save();x.translate(0,-32);
 const p=new Path2D();
 p.moveTo(0,-s*1.8);p.bezierCurveTo(s*.5,-s*.95,s*1.05,-s*.2,s,s*.3);p.arc(0,s*.3,s,0,Math.PI);p.bezierCurveTo(-s*1.05,-s*.2,-s*.5,-s*.95,0,-s*1.8);
 const g=x.createRadialGradient(-s*.3,-s*.2,1,0,0,s*1.8);g.addColorStop(0,'#ffb3cf');g.addColorStop(1,'#f0487f');
 x.globalAlpha=.88;x.fillStyle=g;x.fill(p);x.globalAlpha=1;
 x.strokeStyle='#d6336b';x.lineWidth=1.5;x.stroke(p);
 x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(-s*.35,-s*.1,s*.18,s*.4,.3,0,7);x.fill();
 x.restore()
}
const atNail=(n,f)=>{const[a,b,r]=EXT[n];x.save();x.translate(a,b);x.rotate(r);f(EXT[n]);x.restore()};
const sparkle=(a,b,c=['#fff','#e7d8ff','#ffd1ef'])=>{for(let k=0;k<14;k++)stars.push({a,b,u:Math.random()*8-4,v:-Math.random()*5,life:24,c:c[k%3]})};

// 손톱들: 글루, 팁, 다듬기 전 가루 테두리, 분홍 매니큐어
function drawNails(){
 EXT.forEach((_,n)=>{
  if(glue[n]&&!tip[n])atNail(n,([,,,w])=>drawGlue(w,glue[n]));
  if(!tip[n])return;
  atNail(n,()=>drawRoughTip(n,1-drill[n]))
 });
 // 분홍 매니큐어: 칠한 자리만 보입니다
 if(stage>=2){
  pinkLayer.globalCompositeOperation='source-over';pinkLayer.clearRect(0,0,750,1000);
  EXT.forEach((_,n)=>{const[a,b,r]=EXT[n];pinkLayer.save();pinkLayer.translate(a,b);pinkLayer.rotate(r);const[W,H]=tipWH(n);pinkLayer.drawImage(pinks[n],-W/2,-H+3,W,H);pinkLayer.restore()});
  pinkLayer.globalCompositeOperation='destination-in';pinkLayer.drawImage(paintLayer.canvas,0,0);
  x.drawImage(pinkLayer.canvas,0,0)
 }
 if(stage>=4)drawGrad();
 if(stage>=3)drawDots();
 if(stage>=5)drawParts()
}

// 도트 자리: 검지(1)와 약지(3) 손톱에 엇갈린 땡땡이 무늬 [손톱 번호, 화면 x, y]
const DOTS=[1,3].flatMap(n=>{
 const[W,H]=tipWH(n);
 // 끝에서부터 1개 → 2개 → 1개 → 2개 → 1개 순서로 엇갈려 찍습니다
 const rows=[[.8,[0]],[.64,[-.34,.34]],[.48,[0]],[.32,[-.36,.36]],[.16,[0]]];
 return rows.flatMap(([s,us])=>{
  const hw=W/2*(s<.4?Math.sqrt(1-((.4-s)/.42)**2):1-((s-.4)/.6)**1.6)*.85;
  return us.map(u=>[n,...toWorld(n,u*hw*1.6,s*H)])
 })
});
const DOT_R=4.6;
// 찍힌 도트: 톡 튀어나오듯 커졌다가 자리를 잡습니다
function drawDots(){
 DOTS.forEach(([,a,b],k)=>{
  if(!dots[k])return;
  const age=t-dots[k],g=age<10?Math.sin(age/10*Math.PI*.5)*(1+.35*Math.sin(age/10*Math.PI)):1,r=DOT_R*g;
  x.save();x.shadowColor='#8a003f66';x.shadowBlur=2;x.shadowOffsetY=1;
  x.fillStyle='#fff0f6';x.beginPath();x.arc(a,b,r,0,7);x.fill();x.restore();
  x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(a-r*.3,b-r*.35,r*.35,0,7);x.fill()
 })
}

// 1단계: 글루 짜기 → 팁 붙이기
function tipStage(){
 x.drawImage(tipBox,25,765,210,230); // 네일 팁 케이스
 if(ea){
  ea.p=Math.min(1,ea.p+(ea.kind=='glue'?.03:.07));
  if(ea.kind=='glue')glue[ea.n]=ea.p;
  if(ea.p>=1){
   if(ea.kind=='glue')phase='tip';
   else{
    const[a,b,,w]=EXT[ea.n];tip[ea.n]=1;phase='glue';sparkle(a,b-w*2.5);
    i=tip.findIndex(v=>!v); // 아직 팁이 없는 다음 손톱
   }
   ea=null;status();
   if(i<0){nextStage();return}
  }
 }
 const[a,b,r]=EXT[i];
 if(!ea){const[u,v]=nailMid(i);ring(u,v,46)}
 if(phase=='glue'){
  if(!down&&!ea){pos[0]+=(GLUE_REST[0]-pos[0])*.2;pos[1]+=(GLUE_REST[1]-pos[1])*.2}
  // 글루: 뾰족한 끝이 손가락이 가리키는 곳에 오고, 짤 때는 꾹꾹 눌립니다
  const h=320,gw=h*glueTube.width/glueTube.height,sq=ea?1-Math.sin(ea.p*Math.PI*6)**2*.08:1;
  x.save();x.translate(...pos);x.rotate(.6);x.scale(sq,1);x.drawImage(glueTube,-gw*.49,-h*.985,gw,h);x.restore()
 }else{
  if(!down&&!ea){pos[0]+=(TIP_REST[0]-pos[0])*.2;pos[1]+=(TIP_REST[1]-pos[1])*.2}
  let q=pos,rr=down?r:-1.2,sc=.85;
  if(ea){const k=ease(ea.p);q=[ea.from[0]+(a-ea.from[0])*k,ea.from[1]+(b-ea.from[1])*k];rr=r;sc=.85+.15*k}
  x.save();x.translate(...q);x.rotate(rr);x.scale(sc,sc);drawRoughTip(i,1);x.restore()
 }
}

// 2단계: 드릴 끝을 팁에 대고 있으면 가루가 날리며 매끈해집니다
function drillStage(){
 const[u,v]=tipMid(i),R=tipWH(i)[1]*.5+8;
 ring(u,v,R);
 const on=down&&Math.hypot(pos[0]-u,pos[1]-v)<R;
 if(on){
  drill[i]=Math.min(1,drill[i]+.011);
  for(let k=0;k<2;k++)stars.push({a:pos[0],b:pos[1],u:Math.random()*6-3,v:-Math.random()*3-1,life:20,c:['#fff','#f3eaff','#e9e2f0'][k%3]});
  if(t%8==0)status();
  if(drill[i]>=1){
   sparkle(u,v);i++;status();
   if(i>=EXT.length){nextStage();return}
  }
 }
 if(!down){pos[0]+=(DRILL_REST[0]-pos[0])*.2;pos[1]+=(DRILL_REST[1]-pos[1])*.2}
 // 드릴: 비트 끝이 손가락이 가리키는 곳에 오고, 돌아갈 때는 부르르 떨립니다
 const h=380,w=h*drillImg.width/drillImg.height,j=on?2.5:down?1:0;
 x.save();x.translate(pos[0]+(Math.random()-.5)*j,pos[1]+(Math.random()-.5)*j);x.rotate(.12);
 x.drawImage(drillImg,-w*.84,-h*.03,w,h);x.restore()
}

// 3단계: 붓으로 문지른 자리에 분홍 매니큐어가 칠해집니다
function polishStage(){
 const[u,v]=tipMid(i);
 ring(u,v,tipWH(i)[1]*.5+8);
 if(!down){pos[0]+=(BRUSH_REST[0]-pos[0])*.2;pos[1]+=(BRUSH_REST[1]-pos[1])*.2}
 const h=330,w=h*brushImg.width/brushImg.height;
 x.save();x.translate(...pos);x.rotate(down?Math.sin(t*.4)*.04:0);x.drawImage(brushImg,-w*.09,-h*.95,w,h);x.restore()
}
function brushAt(a,b){
 const R=20;
 paintLayer.fillStyle='#000';paintLayer.beginPath();paintLayer.arc(a,b,R,0,7);paintLayer.fill();
 EXT.forEach((_,n)=>PTS[n].forEach(([p,q],k)=>{if(Math.hypot(p-a,q-b)<R+2)paint[n].add(k)}));
 // 거의 다 칠한 손톱은 남은 빈틈까지 깔끔하게 채웁니다
 EXT.forEach((_,n)=>{if(painted(n)>=1&&paint[n].size<PTS[n].length){
  PTS[n].forEach((_,k)=>paint[n].add(k));
  const[a2,b2,r]=EXT[n],[W,H]=tipWH(n);paintLayer.save();paintLayer.translate(a2,b2);paintLayer.rotate(r);paintLayer.drawImage(pinks[n],-W/2-1,-H+2,W+2,H+2);paintLayer.restore();
  sparkle(...tipMid(n),['#fff','#ffd1ef','#ff8cc6'])
 }});
 const k=EXT.findIndex((_,n)=>painted(n)<1);
 if(k<0){status();nextStage();return}
 i=k;status()
}

// 4단계: 도트 펜 끝을 동그라미 자리에 대면 하얀 점이 콕 찍힙니다
let press=0;
function dotStage(){
 const k=dots.findIndex(v=>!v);
 if(k>=0)ring(DOTS[k][1],DOTS[k][2],11); // 찍을 자리 (손톱이 크게 보이니 동그라미도 크게 보입니다)
 screenOn();
 if(!down){pos[0]+=(DOT_REST[0]-pos[0])*.2;pos[1]+=(DOT_REST[1]-pos[1])*.2}
 if(press>0)press--;
 // 펜: 아래쪽 동그란 끝이 손가락이 가리키는 곳에 오고, 찍을 때 살짝 눌립니다
 const h=330,w=h*dotImg.width/dotImg.height,pr=press?Math.sin(press/8*Math.PI)*4:0;
 x.save();x.translate(pos[0],pos[1]+pr);x.shadowColor='#4a2d6a44';x.shadowBlur=8;x.shadowOffsetX=4;x.shadowOffsetY=6;
 x.drawImage(dotImg,-w*.015,-h*.985,w,h);x.restore();
 camOn()
}
function dotAt(a0,b0){
 const[a,b]=toPic([a0,b0]); // 펜 끝(화면)을 손 그림 좌표로
 // 아직 안 찍은 자리 중 펜 끝에서 가장 가까운 곳에 찍습니다
 let best=-1,bd=16;
 DOTS.forEach(([,p,q],k)=>{const d=Math.hypot(p-a,q-b);if(!dots[k]&&d<bd){bd=d;best=k}});
 if(best<0)return;
 dots[best]=t||1;press=8;
 const[,p,q]=DOTS[best];for(let s=0;s<6;s++)stars.push({a:p,b:q,u:Math.random()*4-2,v:-Math.random()*3,life:16,c:['#fff','#ffd1ef'][s%2]});
 if(dots.every(v=>v)){nextStage();return}
 status()
}

// 5단계: 스펀지를 끼운 집게로 엄지(0)와 새끼(4) 손톱 끝을 문지르면 연분홍 그라데이션이 번집니다
const GRAD=[0,4],RUB=520; // 손톱마다 약 520px 문지르면 완성
const gradLayer=layer(),gradMask=layer();
const gradZone=n=>{const H=tipWH(n)[1];return[...toWorld(n,0,H*.66),H*.42]}; // 문지를 자리: 손톱 끝쪽 가운데와 반지름
function drawGrad(){
 const g=gradLayer;g.globalCompositeOperation='source-over';g.clearRect(0,0,750,1000);
 GRAD.forEach(n=>{
  if(!grad[n])return;
  const[a,b,r]=EXT[n],[W,H]=tipWH(n);
  g.save();g.translate(a,b);g.rotate(r);
  const gr=g.createLinearGradient(0,-H+3,0,0); // 끝은 뽀얀 연분홍, 뿌리 쪽으로 갈수록 원래 분홍이 비칩니다
  gr.addColorStop(0,'rgba(255,236,244,.95)');gr.addColorStop(.3,'rgba(255,196,222,.8)');gr.addColorStop(.62,'rgba(255,170,205,0)');gr.addColorStop(1,'rgba(255,170,205,0)');
  g.globalAlpha=Math.min(1,grad[n]);g.fillStyle=gr;g.fillRect(-W,-H-4,W*2,H+8);g.globalAlpha=1;
  g.restore()
 });
 dabs.forEach(([p,q,rr,al])=>{g.fillStyle='rgba(255,228,240,'+al+')';g.beginPath();g.arc(p,q,rr,0,7);g.fill()}); // 스펀지 자국 알갱이
 g.globalCompositeOperation='destination-in'; // 손톱 모양 밖으로는 번지지 않습니다
 const m=gradMask;m.clearRect(0,0,750,1000);GRAD.forEach(n=>{const[a,b,r]=EXT[n],[W,H]=tipWH(n);m.save();m.translate(a,b);m.rotate(r);m.drawImage(pinks[n],-W/2,-H+3,W,H);m.restore()});
 g.drawImage(m.canvas,0,0);g.globalCompositeOperation='source-over';
 x.drawImage(g.canvas,0,0);
 // 윤기는 다시 살립니다
 GRAD.forEach(n=>{if(grad[n])atNail(n,()=>{const[W,H]=tipWH(n);x.globalAlpha=.55*Math.min(1,grad[n]);x.fillStyle='#fff';x.beginPath();x.ellipse(-W*.17,-H*.6,W*.05,H*.22,-.05,0,7);x.fill();x.globalAlpha=1})})
}
let squish=0;
function spongeStage(){
 const n=GRAD.find(k=>grad[k]<1);
 if(n!=null){const[u,v,R]=gradZone(n);ring(u,v,R+6)}
 if(!down){pos[0]+=(SPONGE_REST[0]-pos[0])*.2;pos[1]+=(SPONGE_REST[1]-pos[1])*.2}
 if(squish>0)squish--;
 const sq=squish?Math.sin(t*.9)*.5+.5:0; // 문지르는 동안 스펀지가 눌렸다 폈다 합니다
 // 집게: 갈고리 끝이 스펀지를 물고, 스펀지 가운데가 손가락이 가리키는 곳에 옵니다
 const h=340,w=h*spongeImg.width/spongeImg.height,sw=38+sq*6,sh=30-sq*6;
 x.save();x.translate(pos[0],pos[1]);
 x.shadowColor='#4a2d6a44';x.shadowBlur=8;x.shadowOffsetX=4;x.shadowOffsetY=6;
 x.fillStyle='#f4efec';x.beginPath();x.roundRect(-sw/2,-sh/2,sw,sh,8);x.fill();
 x.shadowColor='#0000';
 const sg=x.createLinearGradient(0,-sh/2,0,sh/2);sg.addColorStop(0,'#fffdfb');sg.addColorStop(1,'#ddd3cf');
 x.fillStyle=sg;x.beginPath();x.roundRect(-sw/2,-sh/2,sw,sh,8);x.fill();
 x.fillStyle='#c9bdb8';for(let k=0;k<14;k++){x.beginPath();x.arc(-sw/2+5+((k*37)%28),-sh/2+5+((k*23)%20),1.1,0,7);x.fill()} // 스펀지 구멍
 if(grad.some(v=>v)){x.fillStyle='rgba(255,190,215,.55)';x.beginPath();x.roundRect(-sw/2+3,sh/2-9,sw-6,7,4);x.fill()} // 스펀지 끝에 묻은 분홍
 x.drawImage(spongeImg,-w/2,-h-sh/2+12,w,h);
 x.restore()
}
function rubAt(a0,b0,a,b){
 const n=GRAD.find(k=>grad[k]<1);if(n==null)return;
 const[u,v,R]=gradZone(n);
 if(Math.hypot(a-u,b-v)>R+16)return;
 squish=6;
 grad[n]=Math.min(1,grad[n]+Math.min(30,Math.hypot(a-a0,b-b0))/RUB);
 if(dabs.length<900)for(let k=0;k<3;k++){const d=Math.random()*16,an=Math.random()*7;dabs.push([a+Math.cos(an)*d,b+Math.sin(an)*d,.8+Math.random()*1.6,.25+Math.random()*.35])}
 if(grad[n]>=1)sparkle(u,v,['#fff','#ffd1ef','#ff8cc6']);
 if(GRAD.every(k=>grad[k]>=1)){status();nextStage();return}
 status()
}

// 6단계: 펜 끝으로 케이스의 파츠를 집어 손톱에 붙입니다 (엄지부터 1·2·3·4번, 새끼는 1번)
// 엄지 ext_part1(꽃), 검지 ext_part2(진주), 중지 ext_part3(리본), 약지 ext_part1(꽃), 새끼 ext_part4(하트)
const PART_OF=[0,1,2,0,3],PART_W=[.55,.95,1.35,1.15]; // 손톱마다 붙일 파츠, 파츠 크기(손톱 폭 기준)
const TRAY=[610,880],TRAY_R=90; // 파츠 케이스는 오른쪽 아래에 그대로 있고, 펜만 움직입니다
const slot=k=>{const an=-Math.PI*.75+k*Math.PI/2;return[TRAY[0]+Math.cos(an)*TRAY_R*.52,TRAY[1]+Math.sin(an)*TRAY_R*.52]}; // 케이스 칸 가운데
const partSpot=n=>toWorld(n,0,tipWH(n)[1]*.42);
function drawPart(k,a,b,w,r=0,pop=1){
 const img=partImgs[k],h=w*img.height/img.width;
 x.save();x.translate(a,b);x.rotate(r);x.scale(pop,pop);
 x.shadowColor='#5a1a3a55';x.shadowBlur=4;x.shadowOffsetY=2;
 x.drawImage(img,-w/2,-h/2,w,h);x.restore()
}
function drawParts(){
 EXT.forEach((_,n)=>{
  if(!parts[n])return;
  const age=t-parts[n],pop=age<12?1+.35*Math.sin(age/12*Math.PI):1;
  drawPart(PART_OF[n],...partSpot(n),EXT[n][3]*2.1*PART_W[PART_OF[n]],EXT[n][2],pop)
 })
}
function partsStage(){
 const n=parts.findIndex(v=>!v);
 if(!down){pos[0]+=(PEN_REST[0]-pos[0])*.2;pos[1]+=(PEN_REST[1]-pos[1])*.2}
 if(n>=0){const[a,b]=partSpot(n);ring(a,b,EXT[n][3]*1.6+6)} // 붙일 손톱 (크게 보이는 손 위)
 screenOn();
// 동그란 파츠 케이스 (네 칸)
 x.save();x.shadowColor='#4a2d6a55';x.shadowBlur=14;x.shadowOffsetY=8;
 x.fillStyle='#efe9e4';x.beginPath();x.arc(...TRAY,TRAY_R,0,7);x.fill();x.restore();
 x.fillStyle='#f8f4f0';x.beginPath();x.arc(...TRAY,TRAY_R-9,0,7);x.fill();
 x.strokeStyle='#d8cfc8';x.lineWidth=4;x.beginPath();
 for(let k=0;k<4;k++){const an=k*Math.PI/2;x.moveTo(...TRAY);x.lineTo(TRAY[0]+Math.cos(an)*(TRAY_R-9),TRAY[1]+Math.sin(an)*(TRAY_R-9))}
 x.stroke();x.beginPath();x.arc(...TRAY,TRAY_R-9,0,7);x.stroke();
 for(let k=0;k<4;k++){const[a,b]=slot(k);[[-10,-8],[10,-4],[0,12]].forEach(([u,v])=>drawPart(k,a+u*.82,b+v*.82,k==1?18:25));
  const[na,nb]=[TRAY[0]+(a-TRAY[0])*1.55,TRAY[1]+(b-TRAY[1])*1.55]; // 칸 번호표
  x.fillStyle='#ff5fa2';x.beginPath();x.arc(na,nb,10,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2.5;x.stroke();
  x.fillStyle='#fff';x.font='bold 14px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(k+1,na,nb+1)}
 x.textBaseline='alphabetic';
 if(n>=0){
  if(held==null){const[a,b]=slot(PART_OF[n]);x.save();x.setLineDash([9,6]);x.lineDashOffset=-t*.6;x.strokeStyle="#ff3d8b";x.lineWidth=5;x.beginPath();x.arc(a,b,30+Math.sin(t/8)*3,0,7);x.stroke();x.restore()} // 이번에 집을 칸 (분홍 점선이 반짝여요)
 }
 // 펜: 초록 왁스 끝이 손가락이 가리키는 곳에 오고, 집은 파츠가 끝에 붙어 다닙니다
 const h=340,w=h*penImg.width/penImg.height;
 x.save();x.translate(...pos);x.rotate(-.6);x.shadowColor='#4a2d6a44';x.shadowBlur=8;x.shadowOffsetX=5;x.shadowOffsetY=6;
 x.drawImage(penImg,-w/2,-2,w,h);x.restore();
 if(held!=null&&n>=0){ // 집은 파츠는 펜 끝에 붙어 다닙니다 (손톱에 붙을 크기 그대로)
  const sz=EXT[n][3]*2.1*PART_W[held]*cam.z;drawPart(held,pos[0],pos[1]-sz*.25,sz,EXT[n][2])
 }
 camOn()
}
function partsDown(p){
 const n=parts.findIndex(v=>!v);if(n<0)return;
partsMove(p)
}
function partsMove(p){
 const n=parts.findIndex(v=>!v);if(n<0)return;
 if(held==null){ // 펜 끝을 케이스의 이번 칸에 대면 파츠를 집습니다
  const k=PART_OF[n],[sa,sb]=slot(k);
  if(Math.hypot(p[0]-sa,p[1]-sb)<40){held=k;sparkle(...toPic([sa,sb]))}
  return
 }
 const[a,b]=partSpot(n),q=toPic(p); // 펜 끝(화면)을 손 그림 좌표로
 if(Math.hypot(q[0]-a,q[1]-b)>EXT[n][3]*1.6+10)return;
 parts[n]=t||1;held=null;sparkle(a,b,['#fff','#ffd1ef','#ffe08a']);
 if(parts.every(v=>v)){status();nextStage();return}
 status()
}

function loop(){
 t++;
 room();camTick();camOn();
 x.save();x.shadowColor='#4a2d6a55';x.shadowBlur=30;x.shadowOffsetX=10;x.shadowOffsetY=16;x.drawImage(hand,0,0);x.restore();
 drawNails();
 if(stage==0)tipStage();
 else if(stage==1)drillStage();
 else if(stage==2)polishStage();
 else if(stage==3)dotStage();
 else if(stage==4)spongeStage();
 else if(stage==5)partsStage();
 else{
  screenOn();x.font='44px sans-serif';x.textAlign='center';
  [[110,420],[590,200],[660,600],[170,780]].forEach(([a,b],n)=>x.fillText('✨',a,b+Math.sin(t*.08+n)*6));camOn()
 }
 stars=stars.filter(s=>{s.a+=s.u;s.b+=s.v;s.v+=.3;x.fillStyle=s.c;x.beginPath();x.arc(s.a,s.b,2.5,0,7);x.fill();return--s.life>0});
 requestAnimationFrame(loop)
}

// 손가락에 가려지지 않도록 도구는 손가락보다 위에서 작동합니다
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*1000/r.height-90]}
function move(e){
 const p=point(e),[u0,v0]=pos;pos=p;
 if(stage==2){ // 붓 자국이 끊기지 않게 사이사이를 채웁니다
  const k=Math.ceil(Math.hypot(p[0]-u0,p[1]-v0)/8)||1;
  for(let s=1;s<=k&&stage==2;s++)brushAt(u0+(p[0]-u0)*s/k,v0+(p[1]-v0)*s/k);
  return
 }
 if(stage==3){dotAt(...p);return}
 if(stage==4){rubAt(u0,v0,...p);return} // 스펀지는 문지른 만큼 번집니다
 if(stage==5){partsMove(p);return}
 if(stage!=0||ea)return;
 const[a,b,r]=EXT[i],c=nailMid(i);
 if(phase=='glue'&&Math.hypot(p[0]-c[0],p[1]-c[1])<40){ea={kind:'glue',n:i,p:0};down=false;pos=c}
 // 팁: 뿌리를 손톱 뿌리에 대거나, 팁 그림 가운데를 손톱 위에 올려도 붙습니다
 const m=[p[0]+Math.sin(r)*45,p[1]-Math.cos(r)*45];
 if(phase=='tip'&&(Math.hypot(p[0]-a,p[1]-b)<45||Math.hypot(m[0]-c[0],m[1]-c[1])<45)){ea={kind:'tip',n:i,p:0,from:[...p]};down=false}
}
cv.onpointerdown=e=>{
 if(ea||stage>5)return;cv.setPointerCapture(e.pointerId);down=true;
 if(stage==4)pos=point(e); // 스펀지는 누른 자리부터 문지릅니다
 if(stage==5){pos=point(e);partsDown(pos)}
 if(stage==2)pos=point(e); // 붓은 누른 자리부터 칠합니다
 move(e)};
cv.onpointermove=e=>{if(down)move(e)};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=start;
Promise.all([hand,tipBox,glueTube,drillImg,brushImg,dotImg,spongeImg,penImg,...partImgs,...tipImgs].map(m=>m.decode())).then(()=>{
 tips=tipImgs.map(tint);frosts=tipImgs.map(frost);pinks=tipImgs.map(pink);start();loop()
});
