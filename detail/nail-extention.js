const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
const load=n=>{const i=new Image();i.src=`../images/${n}.png`;return i};
const hand=load('care_hand2'),tipBox=load('ext_box'),glueTube=load('ext_glue');
const tipImgs=[1,2,3,4,5].map(n=>load('ext_tip'+n)); // 손가락마다 붙일 네일 팁 (검지, 중지, 약지, 새끼, 엄지)

// 손톱 뿌리 x, y, 손가락 기울기(라디안), 손톱 반폭 (붙이는 순서: 검지 → 중지 → 약지 → 새끼 → 엄지)
const EXT=[[250,212,-.13,24],[379,162,0,25],[492,215,.1,24],[615,360,.49,20],[123,498,-.73,26]];
let tips; // 분홍·라벤더 빛을 입힌 팁 그림
const GLUE_REST=[575,850],TIP_REST=[150,815]; // 글루와 네일 팁이 놓여 있는 자리
const MSG={glue:'글루를 동그라미 속 손톱에 짜 주세요',tip:'케이스에서 네일 팁을 끌어다 손톱에 붙여 주세요'};
let i,phase,glue,tip,ea,stars,pos,down=false,t=0;

function start(){
 i=0;phase='glue';glue=EXT.map(()=>0);tip=EXT.map(()=>0);ea=null;stars=[];
 pos=[...GLUE_REST];down=false;status()
}
function status(){
 const done=i>=EXT.length;
 const p=done?100:Math.floor((glue.reduce((a,b)=>a+b)+tip.reduce((a,b)=>a+b))/(EXT.length*2)*100);
 $('bar').value=p;$('next').hidden=!done;
 $('msg').textContent=done?'네일 연장 완성! 길고 예쁜 손톱이 됐어요 ✨':`${MSG[phase]} ${p}%`;
 document.querySelectorAll('#navi span').forEach(e=>{e.className=done?'done':'now'});
 fireworks(done)
}

// 배경: 보라색 테이블과 하늘색 쿠션
function room(){
 x.fillStyle='#c79be0';x.fillRect(0,0,750,1000);
 x.fillStyle='#d8b6ec';x.fillRect(0,0,750,110);
 x.fillStyle='#bcd8f3';x.beginPath();x.roundRect(-40,170,830,760,[170,170,0,0]);x.fill();
 x.fillStyle='#d48ae6';x.beginPath();x.ellipse(375,1010,560,250,0,0,7);x.fill()
}
function ring(a,b,r){x.save();x.setLineDash([10,8]);x.lineDashOffset=-t*.6;x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(a,b,r,0,7);x.stroke();x.restore()}
const ease=k=>k<.5?2*k*k:1-(-2*k+2)**2/2;
const nailMid=n=>{const[a,b,r]=EXT[n];return[a+Math.sin(r)*30,b-Math.cos(r)*30]}; // 손톱 가운데

// 투명한 팁 그림에 완성 사진처럼 뿌리는 분홍, 끝은 뽀얀 라벤더 빛을 입힙니다
function tint(img){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');
 g.drawImage(img,0,0);g.globalCompositeOperation='source-atop';
 const gr=g.createLinearGradient(0,c.height,0,0);
 gr.addColorStop(0,'rgba(255,185,210,.45)');gr.addColorStop(.45,'rgba(236,200,240,.4)');gr.addColorStop(.8,'rgba(240,232,255,.55)');gr.addColorStop(1,'rgba(255,255,255,.85)');
 g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
 g.globalCompositeOperation='source-over';g.globalAlpha=.6;g.drawImage(img,0,0); // 윤기는 다시 살립니다
 return c
}
// 팁 그림: 둥근 뿌리가 손톱 뿌리(원점)에 오고, 뾰족한 끝이 위로 갑니다
function drawTip(n,w){
 const c=tips[n],W=w*2.25,H=W*c.height/c.width;
 x.save();x.shadowColor='#6b4a9a44';x.shadowBlur=6;x.shadowOffsetY=2;
 x.drawImage(c,-W/2,-H+10,W,H);x.restore()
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

function loop(){
 t++;
 room();
 x.save();x.shadowColor='#4a2d6a55';x.shadowBlur=30;x.shadowOffsetX=10;x.shadowOffsetY=16;x.drawImage(hand,0,0);x.restore();
 // 붙인 팁과 짜 놓은 글루
 EXT.forEach((_,n)=>{
  if(glue[n]&&!tip[n])atNail(n,([,,,w])=>drawGlue(w,glue[n]));
  if(tip[n])atNail(n,([,,,w])=>drawTip(n,w));
 });
 const done=i>=EXT.length;
 if(!done)x.drawImage(tipBox,25,765,210,230); // 네일 팁 케이스
 if(ea){
  ea.p=Math.min(1,ea.p+(ea.kind=='glue'?.03:.07));
  if(ea.kind=='glue')glue[ea.n]=ea.p;
  if(ea.p>=1){
   if(ea.kind=='glue')phase='tip';
   else{
    const[a,b,,w]=EXT[ea.n];tip[ea.n]=1;i++;phase='glue';
    for(let k=0;k<14;k++)stars.push({a,b:b-w*2.5,u:Math.random()*8-4,v:-Math.random()*5,life:24,c:['#fff','#e7d8ff','#ffd1ef'][k%3]});
   }
   ea=null;status()
  }
 }
 if(!done){
  const[a,b,r,w]=EXT[i];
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
   x.save();x.translate(...q);x.rotate(rr);x.scale(sc,sc);drawTip(i,w);x.restore()
  }
 }else{
  x.font='44px sans-serif';x.textAlign='center';
  [[110,420],[590,200],[660,600],[170,780]].forEach(([a,b],n)=>x.fillText('✨',a,b+Math.sin(t*.08+n)*6))
 }
 stars=stars.filter(s=>{s.a+=s.u;s.b+=s.v;s.v+=.3;x.fillStyle=s.c;x.beginPath();x.arc(s.a,s.b,2.5,0,7);x.fill();return--s.life>0});
 requestAnimationFrame(loop)
}

// 손가락에 가려지지 않도록 도구는 손가락보다 위에서 작동합니다
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*1000/r.height-90]}
function move(e){
 const p=point(e);pos=p;
 if(ea||i>=EXT.length)return;
 const[a,b]=EXT[i],c=nailMid(i);
 if(phase=='glue'&&Math.hypot(p[0]-c[0],p[1]-c[1])<40){ea={kind:'glue',n:i,p:0};down=false;pos=c}
 if(phase=='tip'&&Math.hypot(p[0]-a,p[1]-b)<45){ea={kind:'tip',n:i,p:0,from:[...p]};down=false}
}
cv.onpointerdown=e=>{if(ea||i>=EXT.length)return;cv.setPointerCapture(e.pointerId);down=true;move(e)};
cv.onpointermove=e=>{if(down)move(e)};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=start;
Promise.all([hand,tipBox,glueTube,...tipImgs].map(m=>m.decode())).then(()=>{tips=tipImgs.map(tint);start();loop()});
