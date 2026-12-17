// 완성 폭죽: 게임 캔버스(#cv) 위에 투명한 캔버스를 겹쳐서 터뜨립니다.
// 사용법: 완성 여부가 바뀔 때마다 fireworks(done)을 부르면,
//         false → true로 바뀌는 순간 터지고, false가 되면 (처음부터) 지워집니다.
const fireworks=(()=>{
 const cv=document.getElementById('cv');
 const fc=document.createElement('canvas'),x=fc.getContext('2d');
 fc.setAttribute('aria-hidden','true');
 fc.style.cssText='position:absolute;pointer-events:none;z-index:5';
 document.body.appendChild(fc);
 const COLORS=['#ff2d6f','#ffcc00','#1fc8ff','#4be36a','#a35cff','#ff7a1a','#ff5ad8','#ffffff','#00e0c0'];
 const pick=()=>COLORS[Math.random()*COLORS.length|0];
 let W,H,S,fw=[],rockets=[],t=0,on=false,running=false;

 // 게임 캔버스와 같은 자리, 같은 크기로 맞춥니다
 function fit(){
  const r=cv.getBoundingClientRect();
  W=cv.width;H=cv.height;S=W/750;
  if(fc.width!=W)fc.width=W;if(fc.height!=H)fc.height=H;
  Object.assign(fc.style,{left:r.left+scrollX+'px',top:r.top+scrollY+'px',width:r.width+'px',height:r.height+'px'})
 }
 function launch(){rockets.push({a:W*(.15+Math.random()*.7),b:H+10,u:(Math.random()-.5)*2.4*S,v:-(15+Math.random()*4.5)*S*Math.sqrt(H/1000/S),top:H*(.13+Math.random()*.3),c:pick()})}
 function burst(a,b){
  const c1=pick(),c2=pick(),kind=Math.random()*3|0,n=130+(Math.random()*60|0),spd=(7.5+Math.random()*3.5)*S;
  for(let i=0;i<n;i++){
   const d=i/n*Math.PI*2+Math.random()*.08;
   const s=kind==0?spd*(.94+Math.random()*.12)     // 동그란 고리
          :kind==1?spd*Math.sqrt(Math.random())    // 꽉 찬 국화
          :spd*(.55+.45*Math.abs(Math.sin(d*2.5))); // 꽃잎 모양
   fw.push({a,b,u:Math.cos(d)*s,v:Math.sin(d)*s,c:i%3?c1:c2,life:70+Math.random()*30,max:100,glit:Math.random()<.3})
  }
  for(let i=0;i<40;i++){const d=Math.random()*7,s=Math.random()*3*S;fw.push({a,b,u:Math.cos(d)*s,v:Math.sin(d)*s,c:'#fff6c8',life:40+Math.random()*40,max:80,glit:true})} // 가운데 반짝이
  fw.push({a,b,flash:12}) // 터지는 순간 번쩍
 }
 function frame(){
  if(!on&&!fw.length&&!rockets.length){running=false;x.clearRect(0,0,W,H);return}
  fit();t++;
  if(on){
   if(t<360?t%13==0:t%70==0)launch(); // 처음 6초는 화려하게, 그 뒤에는 가끔
   if(t<360&&t%45==0){launch();launch()}
  }
  x.clearRect(0,0,W,H);x.save();x.lineCap='round';
  rockets=rockets.filter(r=>{
   r.a+=r.u;r.b+=r.v;r.v+=.22*S;
   x.strokeStyle=r.c;x.lineWidth=4*S;x.beginPath();x.moveTo(r.a-r.u*3,r.b-r.v*3);x.lineTo(r.a,r.b);x.stroke();
   x.fillStyle='#fff';x.beginPath();x.arc(r.a,r.b,3*S,0,7);x.fill();
   if(Math.random()<.6)fw.push({a:r.a,b:r.b,u:Math.random()-.5,v:1+Math.random(),c:'#ffe7a3',life:14,max:14});
   if(r.v>-2*S||r.b<r.top){burst(r.a,r.b);return false}
   return true
  });
  fw=fw.filter(p=>{
   if(p.flash){const R=90*S;x.globalAlpha=p.flash/12;const g=x.createRadialGradient(p.a,p.b,0,p.a,p.b,R);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.beginPath();x.arc(p.a,p.b,R,0,7);x.fill();x.globalAlpha=1;return--p.flash>0}
   const px=p.a,py=p.b;
   p.u*=.965;p.v*=.965;p.v+=.07*S;p.a+=p.u;p.b+=p.v;
   const k=p.life/p.max;
   if(p.glit&&k<.5&&Math.random()<.5)return--p.life>0; // 반짝반짝 깜빡입니다
   x.globalAlpha=Math.min(1,k*1.4);x.strokeStyle=p.c;x.lineWidth=4.5*S;
   x.beginPath();x.moveTo(px-p.u*2.5,py-p.v*2.5);x.lineTo(p.a,p.b);x.stroke();
   x.fillStyle=p.glit?'#fff':p.c;x.beginPath();x.arc(p.a,p.b,(p.glit?2.6:3.4)*S,0,7);x.fill();
   return--p.life>0
  });
  x.restore();
  requestAnimationFrame(frame)
 }
 return done=>{
  if(done&&!on){
   on=true;t=0;fit();
   [[.27,.33],[.73,.28],[.5,.2]].forEach(([a,b],i)=>setTimeout(()=>on&&burst(W*a,H*b),i*180));
   for(let i=0;i<4;i++)launch();
   if(!running){running=true;requestAnimationFrame(frame)}
  }
  if(!done&&on){on=false;fw=[];rockets=[]} // 처음부터: 바로 지웁니다
 }
})();
