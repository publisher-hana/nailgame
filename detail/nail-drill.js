const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
const photo=new Image();
const PATHS=[
'M101 1065C100 1040 140 1030 160 1045C190 1070 225 1125 235 1160C242 1195 200 1222 172 1220C150 1205 110 1120 101 1065Z',
'M477 420C480 385 545 370 560 405C570 440 578 490 576 520C573 575 500 575 487 530C478 490 473 450 477 420Z',
'M785 295C790 245 875 245 880 300C885 345 882 390 877 420C868 458 796 458 787 420C780 380 782 330 785 295Z',
'M1062 430C1075 395 1140 395 1145 440C1147 480 1137 530 1130 560C1115 600 1050 590 1046 545C1047 505 1052 460 1062 430Z',
'M1400 825C1420 802 1458 815 1454 845C1445 885 1425 930 1405 950C1385 968 1355 945 1360 920C1368 885 1385 845 1400 825Z'
];
let N,chips=[],pos=[375,640],down=false,grab=[0,0];
const R=20; // 드릴 날이 갈아내는 크기

function start(){
 chips=[];pos=[375,640];
 N=PATHS.map(d=>{
  const p=new Path2D();p.addPath(new Path2D(d),new DOMMatrix().scale(750/1663));
  const layer=document.createElement('canvas');layer.width=750;layer.height=1000;
  const g=layer.getContext('2d'),pts=[];
  for(let a=0;a<750;a+=6)for(let b=0;b<1000;b+=6)if(x.isPointInPath(p,a,b))pts.push([a,b]);
  g.save();g.clip(p);g.fillStyle='#7a4b32';g.fill(p);
  for(let i=0;i<25;i++){const[a,b]=pts[Math.random()*pts.length|0];g.fillStyle=i%2?'#a87b55aa':'#4d2c1daa';g.beginPath();g.arc(a,b,2+Math.random()*7,0,7);g.fill()}
  g.restore();
  return{p,g,layer,pts,left:new Set(pts.keys()),clean:false}
 });
 $('next').hidden=true;status()
}
function grind(a,b){
 N.forEach(n=>{
  if(n.clean||!n.pts.some(([u,v])=>Math.hypot(u-a,v-b)<R))return;
  let hit=0;
  n.left.forEach(i=>{const[u,v]=n.pts[i];if(Math.hypot(u-a,v-b)<R){n.left.delete(i);hit++}});
  n.g.save();n.g.clip(n.p);n.g.globalCompositeOperation='destination-out';
  n.g.beginPath();n.g.arc(a,b,R,0,7);n.g.fill();n.g.restore();
  for(let i=0;i<Math.min(hit,4);i++)chips.push({x:a,y:b,vx:Math.random()*10-5,vy:-Math.random()*7,t:35});
  if(n.left.size<n.pts.length*.06){n.clean=true;n.g.clearRect(0,0,750,1000)}
 })
}
function status(){
 const total=N.reduce((s,n)=>s+n.pts.length,0),left=N.reduce((s,n)=>s+(n.clean?0:n.left.size),0);
 const done=N.every(n=>n.clean),pct=done?100:Math.floor((1-left/total)*100);
 $('bar').value=pct;$('msg').textContent=done?'낡은 젤을 모두 갈아냈어요! ✨':`드릴을 끌어 손톱을 갈아 주세요 ${pct}%`;
 $('next').hidden=!done;fireworks(done)
}
function box(a,b,w,h,r,c){x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
const pen=new Image();pen.src='../images/drill.png';
function drill(a,b){
 const w=pen.width*440/pen.height||0;
 if(w)x.drawImage(pen,a-w/2+(down?Math.random()*3-1.5:0),b-8,w,440)
}
function loop(){
 x.drawImage(photo,0,0,750,1000);
 N.forEach(n=>{
  x.drawImage(n.layer,0,0);
  const[a,b]=n.pts[n.pts.length/2|0];
  if(n.clean){x.font='30px sans-serif';x.fillText('✨',a+24,b-30)}
  else{x.setLineDash([12,10]);x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.ellipse(a,b,48,60,0,0,7);x.stroke();x.setLineDash([])}
 });
 if(down){grind(...pos);status()}
 x.fillStyle='#8a5a3c';
 chips=chips.filter(c=>{c.x+=c.vx;c.y+=c.vy;c.vy+=.5;x.fillRect(c.x,c.y,5,5);return--c.t>0});
 drill(...pos);
 requestAnimationFrame(loop)
}
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*1000/r.height]}
// 손가락에 가려지지 않도록 드릴 날은 손가락보다 위에 둡니다
function move(e){const[a,b]=point(e),p=[a,b-110];const k=Math.ceil(Math.hypot(p[0]-pos[0],p[1]-pos[1])/10)||1,[u,v]=pos;
 for(let i=1;i<=k;i++)grind(u+(p[0]-u)*i/k,v+(p[1]-v)*i/k);pos=p;status()}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const[a,b]=point(e);pos=[a,b-110];down=true};
cv.onpointermove=e=>{if(down)move(e)};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=start;
photo.onload=()=>{start();loop()};photo.src='../images/hand.jpg';
