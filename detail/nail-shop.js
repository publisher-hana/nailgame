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
 return{p,layer,g:layer.getContext('2d'),st:[],pts,cells:new Set}
});
let color='#19c3d6',tool='paint',down=false,last=null;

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
  x.save();x.clip(n.p);x.globalAlpha=.92;x.drawImage(n.layer,0,0);x.globalAlpha=1;
  if(n.cells.size){x.strokeStyle='#fff7';x.lineWidth=4;x.translate(-7,0);x.stroke(n.p)}
  x.restore();
  n.st.forEach(s=>shape(s.u,s.v,s.t))
 })
}
function paint(px,py){
 N.forEach(n=>{
  if(!n.pts.some(([a,b])=>Math.hypot(a-px,b-py)<18))return;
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
 const done=N.filter(n=>n.cells.size>n.pts.length*.85).length;
 fireworks(done==5);
 msg.textContent=done==5?'완성! 정말 예쁜 손이 됐어요 ✨':`칠한 손톱 ${done} / 5`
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
[['분홍','#ec2f7b'],['주황','#ff8a1f'],['노랑','#ffcc1a'],['초록','#62c232'],['민트','#19c3d6'],['파랑','#2457d6'],['보라','#8b3fd1'],['연보라','#c29af0'],['빨강','#d81f36']].forEach(([name,c])=>{
 const b=btn('colors','',()=>{color=c;press('colors',b);if(tool!='glitter')tools.paint.click()},c==color);
 b.className='c';b.style.background=c;b.setAttribute('aria-label',name)
});
const tools={};
[['paint','바르기'],['glitter','반짝이'],['flower','꽃'],['star','별'],['erase','지우기']].forEach(([id,label])=>{
 const b=tools[id]=btn('tools',label,()=>{tool=id;press('tools',b)},id==tool)
});
btn('tools','처음부터',()=>{N.forEach(n=>{n.g.clearRect(0,0,750,H);n.st=[];n.cells.clear()});draw();status()});
photo.onload=draw;photo.src='../images/hand.jpg';
