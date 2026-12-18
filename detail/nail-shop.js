const cv=document.getElementById('cv'),x=cv.getContext('2d'),msg=document.getElementById('msg');
const H=1000;cv.height=H;
const photo=new Image();
const N=[
'M101 1065C100 1040 140 1030 160 1045C190 1070 225 1125 235 1160C242 1195 200 1222 172 1220C150 1205 110 1120 101 1065Z',
'M477 420C480 385 545 370 560 405C570 440 578 490 576 520C573 575 500 575 487 530C478 490 473 450 477 420Z',
'M785 295C790 245 875 245 880 300C885 345 882 390 877 420C868 458 796 458 787 420C780 380 782 330 785 295Z',
'M1062 430C1075 395 1140 395 1145 440C1147 480 1137 530 1130 560C1115 600 1050 590 1046 545C1047 505 1052 460 1062 430Z',
'M1400 825C1420 802 1458 815 1454 845C1445 885 1425 930 1405 950C1385 968 1355 945 1360 920C1368 885 1385 845 1400 825Z'
].map(d=>{
 const p=new Path2D();p.addPath(new Path2D(d),new DOMMatrix().scale(750/1663));
 const layer=document.createElement('canvas');layer.width=750;layer.height=H;
 const pts=[];for(let a=0;a<750;a+=7)for(let b=0;b<H;b+=7)if(x.isPointInPath(p,a,b))pts.push([a,b]);
 const pl=document.createElement('canvas');pl.width=750;pl.height=H;
 const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),bx=[Math.min(...xs)-4,Math.min(...ys)-4,Math.max(...xs)+4,Math.max(...ys)+4];
 return{p,layer,g:layer.getContext('2d'),pl,pg:pl.getContext('2d'),pc:new Set,bx,col:null,st:[],pts,cells:new Set}
});
let color='#19c3d6',tool='paint',down=false,last=null,stage=1,pat='heart',autoNext=null;
// 2단계 무늬: [이름, 파일, 한 개짜리 무늬인지]
const PATS=[['하트','heart',1],['별','star',1],['반짝이','sparkle'],['작은 하트','hearts'],['리본','ribbon',1],['불꽃','flame'],['줄무늬','stripe'],['물방울','dot'],['W','letter',1],['꽃','flower'],['스마일','smile'],['호피','leopard']];
const TEX={},TINT={};
PATS.forEach(([,f])=>{TEX[f]=new Image();TEX[f].src='../images/pattern_'+f+'_tex.png'});
function lum(c){const v=parseInt(c.slice(1),16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255}
// 칠한 매니큐어가 어두우면 흰 무늬, 밝거나 안 칠했으면 보라 무늬
function motifColor(n){if(!n.col||n.cells.size<n.pts.length*.3)return'#9b22e8';return lum(n.col)<.6?'#ffffff':'#7a2fc0'}
function tinted(f,c){
 const k=f+c;if(TINT[k])return TINT[k];
 const t=document.createElement('canvas');t.width=t.height=256;const g=t.getContext('2d');
 g.drawImage(TEX[f],0,0,256,256);g.globalCompositeOperation='source-in';g.fillStyle=c;g.fillRect(0,0,256,256);
 return TEX[f].complete?(TINT[k]=t):t
}

const inside=(n,a,b)=>x.isPointInPath(n.p,a,b);
function shape(u,v,type){
 x.save();x.translate(u,v);
 if(type=='flower'){x.fillStyle='#fff';for(let i=0;i<6;i++){x.rotate(Math.PI/3);x.beginPath();x.ellipse(0,-8,4,7,0,0,7);x.fill()}x.fillStyle='#ffc926';x.beginPath();x.arc(0,0,4,0,7);x.fill()}
 else{x.fillStyle='#ffe66d';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?5:12;x.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}x.closePath();x.fill();x.stroke()}
 x.restore()
}
function draw(){
 x.drawImage(photo,0,0,750,H);
 N.forEach(n=>{
  x.save();x.clip(n.p);x.globalAlpha=.92;x.drawImage(n.layer,0,0);x.globalAlpha=1;x.drawImage(n.pl,0,0);
  if(n.cells.size){x.strokeStyle='#fff7';x.lineWidth=4;x.translate(-7,0);x.stroke(n.p)}
  x.restore();
  n.st.forEach(s=>shape(s.u,s.v,s.t))
 })
}
function paintPattern(n,px,py){
 const g=n.pg;g.save();g.clip(n.p);g.beginPath();g.arc(px,py,18,0,7);g.clip();
 if(tool=='erase')g.clearRect(0,0,750,H);
 else{
  const one=PATS.find(q=>q[1]==pat)[2],[x0,y0,x1,y1]=n.bx,w=x1-x0,h=y1-y0,sz=one?Math.min(w,h)*.92:Math.max(w,h);
  g.drawImage(tinted(pat,motifColor(n)),x0+(w-sz)/2,y0+(h-sz)/2,sz,sz)
 }
 g.restore();
 n.pts.forEach(([a,b],i)=>{if(Math.hypot(a-px,b-py)<18)tool=='erase'?n.pc.delete(i):n.pc.add(i)})
}
function paint(px,py){
 N.forEach(n=>{
  if(!n.pts.some(([a,b])=>Math.hypot(a-px,b-py)<18))return;
  if(stage==2)return paintPattern(n,px,py);
  if(tool!='erase')n.col=color;
  const g=n.g;g.save();g.clip(n.p);
  if(tool=='erase'){g.globalCompositeOperation='destination-out';n.st=[]}
  g.fillStyle=color;g.beginPath();g.arc(px,py,18,0,7);g.fill();
  if(tool=='glitter')for(let i=0;i<16;i++){g.fillStyle=['#fff','#fff3a8','#ffd1ef'][i%3];g.fillRect(px+Math.random()*30-15,py+Math.random()*30-15,2.5,2.5)}
  g.restore();
  n.pts.forEach(([a,b],i)=>{if(Math.hypot(a-px,b-py)<18)tool=='erase'?n.cells.delete(i):n.cells.add(i)})
 })
}
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*H/r.height]}
function status(){
 if(stage==2){
  const d2=N.filter(n=>n.pc.size>n.pts.length*.85).length;
  fireworks(d2==5);
  msg.textContent=d2==5?'완성! 무늬까지 넣은 멋진 네일이에요 ✨':`무늬 넣은 손톱 ${d2} / 5`;
  return
 }
 const done=N.filter(n=>n.cells.size>n.pts.length*.85).length;
 fireworks(done==5);
 msg.textContent=done==5?'완성! 이제 무늬를 넣으러 가요 ✨':`칠한 손톱 ${done} / 5`;
 if(done==5&&!autoNext)autoNext=setTimeout(()=>setStage(2),1800)
}
cv.onpointerdown=e=>{
 cv.setPointerCapture(e.pointerId);const[px,py]=point(e);
 if(tool=='flower'||tool=='star')N.forEach(n=>{if(inside(n,px,py))n.st.push({u:px,v:py,t:tool})});
 else{down=true;last=[px,py];paint(px,py)}
 draw();status()
};
cv.onpointermove=e=>{
 if(!down)return;const p=point(e),d=Math.hypot(p[0]-last[0],p[1]-last[1]);
 for(let i=1;i<=d/6+1;i++){const t=Math.min(1,i*6/(d||1));paint(last[0]+(p[0]-last[0])*t,last[1]+(p[1]-last[1])*t)}
 last=p;draw();status()
};
cv.onpointerup=cv.onpointercancel=()=>down=false;

function btn(box,label,on,pick){
 const b=document.createElement('button');b.textContent=label;b.onclick=on;
 if(pick!==undefined)b.setAttribute('aria-pressed',pick);
 document.getElementById(box).append(b);return b
}
function press(box,b){document.querySelectorAll('#'+box+' [aria-pressed]').forEach(o=>o.setAttribute('aria-pressed',o==b))}
// 매니큐어 병: 고르면 뚜껑이 열린 병으로 바뀝니다
[['빨강','#d81f36','red'],['연보라','#c29af0','lavender'],['보라','#8b3fd1','purple'],['파랑','#2457d6','blue'],['민트','#19c3d6','mint'],['초록','#62c232','green'],['노랑','#f6b81c','yellow'],['주황','#ff7a1a','orange'],['분홍','#ec1f7b','pink']].forEach(([name,c,file])=>{
 const b=btn('colors','',()=>{color=c;press('colors',b);bottles();if(tool!='glitter')tools.paint.click()},c==color);
 b.className='polish';b.setAttribute('aria-label',name);b.dataset.file=file;
 const img=document.createElement('img');img.alt='';b.append(img)
});
function bottles(){document.querySelectorAll('#colors .polish').forEach(b=>{b.firstChild.src='../images/polish_'+b.dataset.file+(b.getAttribute('aria-pressed')=='true'?'_open':'')+'.png'})}
bottles();
const tools={};
[['paint','바르기'],['glitter','반짝이'],['erase','지우기']].forEach(([id,label])=>{
 const b=tools[id]=btn('tools',label,()=>{tool=id;press('tools',b)},id==tool)
});
btn('tools','처음부터',()=>{N.forEach(n=>{if(stage==2){n.pg.clearRect(0,0,750,H);n.pc.clear()}else{n.g.clearRect(0,0,750,H);n.st=[];n.cells.clear();n.col=null}});draw();status()});
// 2단계 무늬 버튼 (자리가 모자라면 옆으로 밀어서 보기)
const patBox=document.getElementById('patterns');
PATS.forEach(([name,f])=>{
 const b=btn('patterns','',()=>{if(patBox.dragged)return;pat=f;press('patterns',b);if(tool=='glitter'||tool=='erase')tools.paint.click()},f==pat);
 b.className='pattern';b.setAttribute('aria-label',name+' 무늬');
 const img=document.createElement('img');img.alt='';img.src='../images/pattern_'+f+'.png';b.append(img)
});
// 마우스로도 끌어서 넘길 수 있게
{let sx=null,sl=0;
 patBox.addEventListener('pointerdown',e=>{if(e.pointerType!='mouse')return;sx=e.clientX;sl=patBox.scrollLeft;patBox.dragged=false});
 addEventListener('pointermove',e=>{if(sx==null)return;const d=e.clientX-sx;if(Math.abs(d)>6){patBox.dragged=true;patBox.style.scrollSnapType='none'}patBox.scrollLeft=sl-d});
 addEventListener('pointerup',()=>{if(sx==null)return;sx=null;patBox.style.scrollSnapType='';setTimeout(()=>patBox.dragged=false,0)})}
function setStage(s){
 stage=s;clearTimeout(autoNext);
 document.getElementById('colors').hidden=s!=1;patBox.hidden=s!=2;tools.glitter.hidden=s!=1;
 if(s==2&&tool=='glitter')tools.paint.click();
 document.querySelectorAll('#navi span').forEach((e,i)=>e.className=i+1==s?'now':i+1<s?'done':'');
 msg.textContent=s==2?'무늬를 고르고 손톱을 문질러 보세요':'색을 고르고 손톱을 문질러 보세요';
 draw();if(s==2)status()
}
document.querySelectorAll('#navi span').forEach((e,i)=>{e.onclick=()=>setStage(i+1);e.onkeydown=k=>{if(k.key=='Enter'||k.key==' ')setStage(i+1)}});
if(document.body.dataset.start)setStage(+document.body.dataset.start);
photo.onload=draw;photo.src='../images/hand.jpg';
