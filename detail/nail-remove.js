const $=i=>document.getElementById(i),cv=$('cv'),x=cv.getContext('2d');
const photo=new Image();
const PATHS=[
'M101 1065C100 1040 140 1030 160 1045C190 1070 225 1125 235 1160C242 1195 200 1222 172 1220C150 1205 110 1120 101 1065Z',
'M477 420C480 385 545 370 560 405C570 440 578 490 576 520C573 575 500 575 487 530C478 490 473 450 477 420Z',
'M785 295C790 245 875 245 880 300C885 345 882 390 877 420C868 458 796 458 787 420C780 380 782 330 785 295Z',
'M1062 430C1075 395 1140 395 1145 440C1147 480 1137 530 1130 560C1115 600 1050 590 1046 545C1047 505 1052 460 1062 430Z',
'M1400 825C1420 802 1458 815 1454 845C1445 885 1425 930 1405 950C1385 968 1355 945 1360 920C1368 885 1385 845 1400 825Z'
];
let N,stain,pad=[375,720],down=false;

function start(){
 stain=0;
 N=PATHS.map(d=>{
  const p=new Path2D();p.addPath(new Path2D(d),new DOMMatrix().scale(750/1663));
  const layer=document.createElement('canvas');layer.width=750;layer.height=1000;
  const g=layer.getContext('2d'),pts=[];
  for(let a=0;a<750;a+=6)for(let b=0;b<1000;b+=6)if(x.isPointInPath(p,a,b))pts.push([a,b]);
  g.save();g.clip(p);g.fillStyle='#c30f24';g.fill(p);
  // 벗겨진 자국
  g.globalCompositeOperation='destination-out';
  for(let i=0;i<7;i++){const[a,b]=pts[Math.random()*pts.length|0];g.beginPath();g.arc(a,b,3+Math.random()*5,0,7);g.fill()}
  g.restore();
  return{p,g,layer,pts,left:new Set(pts.keys()),clean:false}
 });
 $('next').hidden=true;draw();status()
}
function draw(){
 x.drawImage(photo,0,0,750,1000);
 N.forEach(n=>{
  x.drawImage(n.layer,0,0);
  const[a,b]=n.pts[n.pts.length/2|0];
  x.font='30px sans-serif';x.textAlign='center';
  if(n.clean)x.fillText('✨',a+38,b-30);
  else{x.setLineDash([12,10]);x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.ellipse(a,b,48,60,0,0,7);x.stroke();x.setLineDash([])}
 });
 // 화장솜
 const[a,b]=pad;
 x.fillStyle='#fff';x.strokeStyle='#c9c3d6';x.lineWidth=3;x.beginPath();x.arc(a,b,55,0,7);x.fill();x.stroke();
 x.setLineDash([3,8]);x.beginPath();x.arc(a,b,45,0,7);x.stroke();x.setLineDash([]);
 const s=x.createRadialGradient(a,b,0,a,b,42);
 s.addColorStop(0,`rgba(195,15,36,${Math.min(.8,stain/300)})`);s.addColorStop(1,'rgba(195,15,36,0)');
 x.fillStyle=s;x.beginPath();x.arc(a,b,42,0,7);x.fill()
}
function wipe(a,b){
 N.forEach(n=>{
  if(n.clean)return;
  let hit=0;
  n.left.forEach(i=>{const[u,v]=n.pts[i];if(Math.hypot(u-a,v-b)<34){n.left.delete(i);hit++}});
  if(!n.pts.some(([u,v])=>Math.hypot(u-a,v-b)<34))return;
  stain+=hit;
  n.g.save();n.g.clip(n.p);n.g.globalCompositeOperation='destination-out';
  n.g.beginPath();n.g.arc(a,b,34,0,7);n.g.fill();n.g.restore();
  if(n.left.size<n.pts.length*.06){n.clean=true;n.g.clearRect(0,0,750,1000)}
 })
}
function status(){
 const total=N.reduce((s,n)=>s+n.pts.length,0),left=N.reduce((s,n)=>s+(n.clean?0:n.left.size),0);
 const done=N.every(n=>n.clean),pct=done?100:Math.floor((1-left/total)*100);
 $('bar').value=pct;$('msg').textContent=done?'손톱이 깨끗해졌어요! ✨':`솜으로 손톱을 문질러 주세요 ${pct}%`;
 $('next').hidden=!done;fireworks(done)
}
function point(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*750/r.width,(e.clientY-r.top)*1000/r.height]}
function move(e){
 const p=point(e),[a,b]=pad,k=Math.ceil(Math.hypot(p[0]-a,p[1]-b)/10)||1;
 for(let i=1;i<=k;i++)wipe(a+(p[0]-a)*i/k,b+(p[1]-b)*i/k);
 pad=p;draw();status()
}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);down=true;pad=point(e);move(e)};
cv.onpointermove=e=>{if(down)move(e)};
cv.onpointerup=cv.onpointercancel=()=>down=false;
$('again').onclick=()=>{pad=[375,720];start()};
photo.onload=start;photo.src='../images/hand.jpg';
