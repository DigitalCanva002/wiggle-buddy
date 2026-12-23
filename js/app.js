{
const PI=Math.PI;
// screen formats: the world keeps the same look, the frame changes
const FMTS={land:{key:'land',w:1280,h:720,charH:.8,follow:false,n:'YouTube 16:9',out:'1920×1080'},port:{key:'port',w:720,h:1280,charH:.6,follow:true,n:'Shorts 9:16',out:'1080×1920'}};
let FMT=FMTS.land,LW=1280,LH=720,GROUND=662,CHARH=576,BGX={s:1.28,ox:0,oy:-176};
const cv=document.getElementById('cv');let ctx=cv.getContext('2d');
const dpr=1.5; // 1280×720 → 1920×1080 full HD (portrait 1080×1920)
cv.width=LW*dpr; cv.height=LH*dpr;
const $=id=>document.getElementById(id);

const JOINTS=['hip','neck','head','shoulderL','elbowL','handL','shoulderR','elbowR','handR','hipL','kneeL','footL','hipR','kneeR','footR'];
const MINOR={shoulderL:1,shoulderR:1,hipL:1,hipR:1};
const JC={shoulderL:'#9B5DE5',shoulderR:'#9B5DE5',hipL:'#FF9F1C',hipR:'#FF9F1C',hip:'#FF9F1C',neck:'#9B5DE5',head:'#FF6B4A',elbowL:'#4CC9F0',handL:'#4CC9F0',elbowR:'#4CC9F0',handR:'#4CC9F0',kneeL:'#52C77A',footL:'#52C77A',kneeR:'#52C77A',footR:'#52C77A'};
const BONES=[['spine','hip','neck',null],['head','neck','head','spine'],['clavL','neck','shoulderL','spine'],['uarmL','shoulderL','elbowL','clavL'],['larmL','elbowL','handL','uarmL'],['clavR','neck','shoulderR','spine'],['uarmR','shoulderR','elbowR','clavR'],['larmR','elbowR','handR','uarmR'],['pelvL','hip','hipL',null],['ulegL','hipL','kneeL','pelvL'],['llegL','kneeL','footL','ulegL'],['pelvR','hip','hipR',null],['ulegR','hipR','kneeR','pelvR'],['llegR','kneeR','footR','ulegR']].map(([n,a,b,p])=>({n,a,b,p}));
const BI={}; BONES.forEach((b,i)=>BI[b.n]=i); BONES.forEach(b=>b.pi=b.p?BI[b.p]:-1);
const JB={}; BONES.forEach((b,i)=>JB[b.b]=i);
const NB=BONES.length;

const V={z:1,x:0,y:0,pan:false};
const viewOn=()=>!(S.frozen||S.snapClean||S.movieRec||S.renderFr);
function vT(){const v=viewOn()?V:{z:1,x:0,y:0};ctx.setTransform(dpr*v.z,0,0,dpr*v.z,-((S.cam||0)+v.x)*v.z*dpr,-v.y*v.z*dpr)}
const S={step:1,srcOrig:null,src:null,alpha:null,w:0,h:0,ox:0,oy:0,joints:null,rig:null,pose:null,keys:[],play:null,preset:null,t0:0,speed:1,face:'none',chatter:false,cover:true,bg:'park',dots:true,recording:false,lastRec:0,skin:'#FFD9BF',jver:0,part:null,partFor:-1,undo:[],cur:3,tool:'wand',brush:14,pop:false,layers:null,hover:null,hair:{a:0,v:0,ph:null},mode:'draw',keyIdx:0,bgs:[{at:0,bg:'park',fit:'fill'}],vfx:[],props:[]};

const normA=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const PTK=['body','armL','armR','legL','legR'];
const mixPT=(a,b,f)=>{const o={};for(const k of PTK)o[k]=f((a||{})[k]||0,(b||{})[k]||0);return o};
const newPose=()=>({off:new Array(NB).fill(0),rx:0,ry:0,rot:0,flip:1,prof:0,ank:[0,0],yaw:0,turn:0,pt:{}});
const clonePose=p=>({off:p.off.slice(),rx:p.rx,ry:p.ry,rot:p.rot,flip:p.flip??1,prof:p.prof||0,ank:(p.ank||[0,0]).slice(),yaw:p.yaw||0,turn:p.turn||0,pt:{...(p.pt||{})}});
const lerpPose=(a,b,u)=>{const fa=a.flip??1,fb=b.flip??1,aa=a.ank||[0,0],ab=b.ank||[0,0];return{off:a.off.map((v,i)=>v+normA(b.off[i]-v)*u),rx:a.rx+(b.rx-a.rx)*u,ry:a.ry+(b.ry-a.ry)*u,rot:a.rot+normA(b.rot-a.rot)*u,flip:fa+(fb-fa)*u,prof:u<.5?a.prof||0:b.prof||0,ank:[0,1,2,3].map(j=>(aa[j]||0)+((ab[j]||0)-(aa[j]||0))*u),yaw:(a.yaw||0)+((b.yaw||0)-(a.yaw||0))*u,turn:(a.turn||0)+normA((b.turn||0)-(a.turn||0))*u,pt:mixPT(a.pt,b.pt,(x,y)=>x+(y-x)*u)}};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

let toastT;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}

/* ---------- seeded random + backgrounds ---------- */
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const BGS={};
function makeBG(kind){
  const c=document.createElement('canvas');c.width=Math.ceil(1000*BGX.s*dpr);c.height=Math.ceil(700*BGX.s*dpr);const g=c.getContext('2d');g.scale(dpr*BGX.s,dpr*BGX.s);const r=rng(7);
  const circ=(x,y,rad,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,rad,0,2*PI);g.fill()};
  const grad=(y0,y1,a,b)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q};
  if(kind==='plain'){g.fillStyle='#FFF8EC';g.fillRect(0,0,1000,700);for(let i=0;i<70;i++)circ(r()*1000,r()*600,2+r()*3,'#F4E3C4');g.fillStyle='#F3E2C3';g.beginPath();g.ellipse(500,690,520,70,0,0,2*PI);g.fill()}
  if(kind==='park'){g.fillStyle=grad(0,600,'#7FD3FF','#E3F7FF');g.fillRect(0,0,1000,700);
    circ(860,110,58,'#FFD23F');g.strokeStyle='#FFD23F';g.lineWidth=8;g.lineCap='round';for(let i=0;i<10;i++){const a=i/10*2*PI;g.beginPath();g.moveTo(860+Math.cos(a)*75,110+Math.sin(a)*75);g.lineTo(860+Math.cos(a)*95,110+Math.sin(a)*95);g.stroke()}
    [[180,110],[480,70],[660,160]].forEach(([x,y])=>{circ(x,y,34,'#fff');circ(x+36,y-10,40,'#fff');circ(x+76,y,30,'#fff');g.fillStyle='#fff';g.fillRect(x,y,76,30)});
    g.fillStyle='#9BE3A3';g.beginPath();g.ellipse(220,600,420,140,0,PI,2*PI);g.fill();g.beginPath();g.ellipse(820,610,380,120,0,PI,2*PI);g.fill();
    g.fillStyle=grad(590,700,'#5CCB7F','#3FAE63');g.fillRect(0,590,1000,110);
    for(let i=0;i<26;i++){const x=r()*1000,y=605+r()*85;const col=['#FF6B4A','#FFC93C','#fff','#9B5DE5'][i%4];for(let k=0;k<5;k++){const a=k/5*2*PI;circ(x+Math.cos(a)*6,y+Math.sin(a)*6,5,col)}circ(x,y,4,'#FFC93C')}}
  if(kind==='sea'){g.fillStyle=grad(0,440,'#FFB38A','#FFF0D2');g.fillRect(0,0,1000,700);circ(500,430,90,'#FF8A5B');
    g.fillStyle=grad(430,600,'#3BB6E3','#1D8FC9');g.fillRect(0,430,1000,170);g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=4;g.lineCap='round';
    for(let y=455;y<590;y+=30){g.beginPath();for(let x=-20;x<1000+40;x+=40){g.moveTo(x+((y/30)%2)*20,y);g.quadraticCurveTo(x+10+((y/30)%2)*20,y-8,x+20+((y/30)%2)*20,y)}g.stroke()}
    g.fillStyle=grad(590,700,'#F9DCA0','#EFC27A');g.beginPath();g.moveTo(0,600);g.quadraticCurveTo(500,570,1000,600);g.lineTo(1000,700);g.lineTo(0,700);g.fill();
    for(let i=0;i<10;i++)circ(r()*1000,630+r()*60,4+r()*4,'#fff')}
  if(kind==='space'){g.fillStyle=grad(0,700,'#120F2E','#35206B');g.fillRect(0,0,1000,700);for(let i=0;i<160;i++)circ(r()*1000,r()*600,r()*2.2+.4,'rgba(255,255,255,'+(.4+r()*.6)+')');
    circ(820,150,62,'#FF9F6B');g.strokeStyle='#FFD3A8';g.lineWidth=8;g.beginPath();g.ellipse(820,150,105,26,-.3,0,2*PI);g.stroke();circ(160,130,26,'#7FE0D4');
    g.fillStyle='#BDB8D6';g.beginPath();g.ellipse(500,760,760,190,0,0,2*PI);g.fill();[[200,640,30],[700,660,40],[480,690,22],[880,630,18]].forEach(([x,y,s])=>{g.fillStyle='#A39DC2';g.beginPath();g.ellipse(x,y,s,s*.4,0,0,2*PI);g.fill()})}
  if(kind==='room'){g.fillStyle='#FFE1DA';g.fillRect(0,0,1000,600);g.fillStyle='#FFD3C9';for(let x=0;x<1000;x+=60)g.fillRect(x,0,26,600);
    g.fillStyle='#fff';g.fillRect(660,90,250,200);g.fillStyle=grad(100,280,'#7FD3FF','#DFF6FF');g.fillRect(675,105,220,170);g.fillStyle='#fff';g.fillRect(781,105,8,170);g.fillRect(675,186,220,8);
    g.fillStyle='#FFC93C';g.fillRect(90,140,120,90);g.fillStyle='#FF6B4A';g.beginPath();g.moveTo(110,215);g.lineTo(150,160);g.lineTo(190,215);g.fill();
    g.fillStyle=grad(600,700,'#D4975F','#B87A45');g.fillRect(0,600,1000,100);g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=3;for(let x=0;x<1000;x+=110){g.beginPath();g.moveTo(x,600);g.lineTo(x-40,700);g.stroke()}
    g.fillStyle='#9B5DE5';g.beginPath();g.ellipse(500,665,300,34,0,0,2*PI);g.fill()}
  return c;
}
const bgImg=k=>BGS[k]||(BGS[k]=makeBG(k));

/* ---------- image processing ---------- */
function removeBg(id){
  const {width:w,height:h,data:d}=id;
  let tr=0;for(const [x,y] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]])if(d[(y*w+x)*4+3]<20)tr++;
  if(tr>=2)return false;
  let R=0,G=0,B=0,n=0;const add=i=>{R+=d[i*4];G+=d[i*4+1];B+=d[i*4+2];n++};
  for(let x=0;x<w;x+=3){add(x);add((h-1)*w+x)}for(let y=0;y<h;y+=3){add(y*w);add(y*w+w-1)}
  R/=n;G/=n;B/=n;
  const nr=i=>{const a=i*4;return(d[a]-R)**2+(d[a+1]-G)**2+(d[a+2]-B)**2};
  const nb=(i,j)=>{const a=i*4,c=j*4;return(d[a]-d[c])**2+(d[a+1]-d[c+1])**2+(d[a+2]-d[c+2])**2};
  const T1=26*26,T2=110*110,seen=new Uint8Array(w*h),st=new Int32Array(w*h);let sp=0;
  const seed=i=>{if(!seen[i]&&nr(i)<T2){seen[i]=1;st[sp++]=i}};
  for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x)}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1)}
  while(sp){const i=st[--sp],x=i%w;const nbrs=[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w];for(const j of nbrs){if(j<0||j>=w*h||seen[j])continue;if(nb(i,j)<T1&&nr(j)<T2){seen[j]=1;st[sp++]=j}}}
  let rem=0;for(let i=0;i<w*h;i++)if(seen[i])rem++;
  if(rem<0.02*w*h||rem>0.97*w*h)return false;
  for(let i=0;i<w*h;i++)if(seen[i])d[i*4+3]=0;
  // keep only big pieces (drop specks of paper noise)
  const lab=new Int32Array(w*h).fill(-1),sizes=[];
  for(let i=0;i<w*h;i++){if(d[i*4+3]<40||lab[i]>=0)continue;const id2=sizes.length;let cnt=0;sp=0;st[sp++]=i;lab[i]=id2;
    while(sp){const k=st[--sp],x=k%w;cnt++;for(const j of [x>0?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){if(j<0||j>=w*h||lab[j]>=0||d[j*4+3]<40)continue;lab[j]=id2;st[sp++]=j}}sizes.push(cnt)}
  const big=Math.max(...sizes,1);
  for(let i=0;i<w*h;i++)if(lab[i]>=0&&sizes[lab[i]]<big*0.04)d[i*4+3]=0;
  return true;
}
function processImage(){
  const im=S.srcOrig,IW=im.naturalWidth||im.width,IH=im.naturalHeight||im.height;
  // pass 1 finds the character; pass 2 redraws just that area big, so empty space around it doesn't shrink the buddy
  let sx=0,sy=0,sw=IW,sh=IH,c,x,id,w,h,x0,y0,x1,y1;
  for(let pass=0;pass<2;pass++){
    const s=Math.min(LW*.56/sw,CHARH*.94/sh);w=Math.max(8,Math.round(sw*s));h=Math.max(8,Math.round(sh*s));
    c=document.createElement('canvas');c.width=w;c.height=h;x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,sx,sy,sw,sh,0,0,w,h);
    id=x.getImageData(0,0,w,h);if($('cutBg').checked&&!S.preCut)removeBg(id);
    x0=w;y0=h;x1=-1;y1=-1;
    for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++)if(id.data[(y*w+xx)*4+3]>24){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0||pass||(x1-x0+1)*(y1-y0+1)>w*h*.6)break;
    const m=.04,bw=(x1-x0+1)/s,bh=(y1-y0+1)/s;sx=Math.max(0,sx+x0/s-bw*m);sy=Math.max(0,sy+y0/s-bh*m);sw=Math.min(IW-sx,bw*(1+2*m));sh=Math.min(IH-sy,bh*(1+2*m))}
  if(x1<0){x0=0;y0=0;x1=w-1;y1=h-1}
  x0=Math.max(0,x0-4);y0=Math.max(0,y0-4);x1=Math.min(w-1,x1+4);y1=Math.min(h-1,y1+4);
  x.putImageData(id,0,0);
  const cw=x1-x0+1,ch=y1-y0+1,out=document.createElement('canvas');out.width=cw;out.height=ch;
  const ox=out.getContext('2d',{willReadFrequently:true});ox.drawImage(c,x0,y0,cw,ch,0,0,cw,ch);
  const od=ox.getImageData(0,0,cw,ch).data,al=new Uint8Array(cw*ch);for(let i=0;i<cw*ch;i++)al[i]=od[i*4+3];
  Object.assign(S,{src:out,alpha:al,srcData:od,w:cw,h:ch,ox:Math.round((LW-cw)/2),oy:Math.round(GROUND-ch)});
  guessJoints();aiJoints();
}
function guessJoints(){
  const {w,h,alpha:a}=S,op=(x,y)=>a[y*w+x]>40;
  const spans=y=>{y=Math.max(0,Math.min(h-1,Math.round(y)));const r=[];let st=-1;for(let x=0;x<w;x++){if(op(x,y)){if(st<0)st=x}else if(st>=0){if(x-st>2)r.push([st,x-1]);st=-1}}if(st>=0)r.push([st,w-1]);return r};
  const ctr=y=>{const s=spans(y);if(!s.length)return w/2;let sum=0,n=0;s.forEach(([p,q])=>{sum+=(p+q)/2*(q-p);n+=q-p});return sum/n};
  let top=0;while(top<h-1&&!spans(top).length)top++;let bot=h-1;while(bot>top&&!spans(bot).length)bot--;
  const H=bot-top,Y=f=>top+H*f;
  const head=[ctr(Y(.19)),Y(.19)],neck=[ctr(Y(.34)),Y(.34)],hip=[ctr(Y(.52)),Y(.52)];
  let lx=w,ly=Y(.4),rx=-1,ry=Y(.4);
  for(let y=Y(.32);y<=Y(.6);y+=2){const s=spans(y);if(!s.length)continue;if(s[0][0]<lx){lx=s[0][0];ly=y}if(s[s.length-1][1]>rx){rx=s[s.length-1][1];ry=y}}
  const cx=ctr(Y(.4));
  if(cx-lx<w*.12){lx=cx-w*.25;ly=Y(.5)}if(rx-cx<w*.12){rx=cx+w*.25;ry=Y(.5)}
  const handL=[lx+10,ly],handR=[rx-10,ry];
  const sy=Y(.4),ss=spans(sy);let sp0=ss.find(q=>q[0]<=neck[0]&&q[1]>=neck[0])||[neck[0]-w*.15,neck[0]+w*.15];
  const shoulderL=[Math.max(neck[0]-w*.18,sp0[0]+(neck[0]-sp0[0])*.2),sy],shoulderR=[Math.min(neck[0]+w*.18,sp0[1]-(sp0[1]-neck[0])*.2),sy];
  const elbowL=[(shoulderL[0]+handL[0])/2,(shoulderL[1]+handL[1])/2+H*.03],elbowR=[(shoulderR[0]+handR[0])/2,(shoulderR[1]+handR[1])/2+H*.03];
  const fs=spans(Y(.95));let footL,footR;
  if(fs.length>=2){footL=[(fs[0][0]+fs[0][1])/2,Y(.95)];footR=[(fs[fs.length-1][0]+fs[fs.length-1][1])/2,Y(.95)]}
  else{const d=Math.max(14,w*.1);footL=[hip[0]-d,Y(.95)];footR=[hip[0]+d,Y(.95)]}
  const hipL=[hip[0]*.45+footL[0]*.55,Y(.66)],hipR=[hip[0]*.45+footR[0]*.55,Y(.66)];
  const kneeL=[hip[0]*.25+footL[0]*.75,Y(.81)],kneeR=[hip[0]*.25+footR[0]*.75,Y(.81)];
  const lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const J={hip,neck,head,shoulderL,elbowL,handL:lp(elbowL,handL,.78),shoulderR,elbowR,handR:lp(elbowR,handR,.78),hipL,kneeL,footL:lp(kneeL,footL,.88),hipR,kneeR,footR:lp(kneeR,footR,.88)};
  for(const k in J)J[k]=[J[k][0]+S.ox,J[k][1]+S.oy];
  S.joints=J;S.jver++;
}

/* ---------- AI dots: RTMPose-s (body7, trained with cartoons and drawings) finds the joints ---------- */
const POSE={sess:null,busy:false};
async function poseSess(){if(POSE.sess)return POSE.sess;if(!window.ort){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='lib/ort/ort.wasm.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
  ort.env.wasm.wasmPaths=new URL('lib/ort/',location.href).href;
  const b=await (await fetch('lib/pose_s.onnx')).arrayBuffer();return POSE.sess=await ort.InferenceSession.create(new Uint8Array(b),{executionProviders:['wasm']})}
// run the model on any picture with see-through background; returns 17 COCO points [x,y,conf] in that picture's pixels
async function poseRun(src,w,h,al){
  let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(al[y*w+x]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;
  const cx=(x0+x1)/2,cy=(y0+y1)/2;let bw=(x1-x0+1)*1.25,bh=(y1-y0+1)*1.25;if(bw/bh>192/256)bh=bw*256/192;else bw=bh*192/256;
  const c=document.createElement('canvas');c.width=192;c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,192,256);
  g.drawImage(src,cx-bw/2,cy-bh/2,bw,bh,0,0,192,256);const d=g.getImageData(0,0,192,256).data,N=192*256,t=new Float32Array(3*N);
  const M=[123.675,116.28,103.53],SD=[58.395,57.12,57.375];for(let i=0;i<N;i++)for(let k=0;k<3;k++)t[k*N+i]=(d[i*4+k]-M[k])/SD[k];
  const ss=await poseSess(),o=await ss.run({[ss.inputNames[0]]:new ort.Tensor('float32',t,[1,3,256,192])}),ox=o[ss.outputNames[0]].data,oy=o[ss.outputNames[1]].data;
  const P=[];for(let k=0;k<17;k++){let bx=0,vx=-1e9,by=0,vy=-1e9;for(let i=0;i<384;i++){const v=ox[k*384+i];if(v>vx){vx=v;bx=i}}for(let i=0;i<512;i++){const v=oy[k*512+i];if(v>vy){vy=v;by=i}}
    P.push([cx-bw/2+bx/2/192*bw,cy-bh/2+by/2/256*bh,Math.min(vx,vy)])}
  return P}
// turn the 17 points into Wiggle Buddy dots (L/R = the side you see on the screen) and keep each dot on the drawing
function poseToJoints(P,w,h,al,old){
  const op=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<w&&y<h&&al[y*w+x]>40};
  const snap=(p,rad=30)=>{if(op(p[0],p[1]))return p;let best=null,bd=1e9;for(let dy=-rad;dy<=rad;dy+=2)for(let dx=-rad;dx<=rad;dx+=2){const q=dx*dx+dy*dy;if(q<bd&&op(p[0]+dx,p[1]+dy)){bd=q;best=[p[0]+dx,p[1]+dy]}}return best||p};
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],ext=(a,b,f)=>[b[0]+(b[0]-a[0])*f,b[1]+(b[1]-a[1])*f];
  const flip=P[5][0]>P[6][0];const L=(l,r)=>flip?P[r]:P[l],R=(l,r)=>flip?P[l]:P[r];// COCO "left" is the character's left
  const ok=i=>P[i][2]>.25,o=k=>[old[k][0]-S.ox,old[k][1]-S.oy];
  const sL=L(5,6),sR=R(5,6),hL=L(11,12),hR=R(11,12);
  const neck=mid(sL,sR),hip=mid(hL,hR),earM=mid(P[3],P[4]),eyeM=mid(P[1],P[2]);
  let head=mid(earM,eyeM);const up=[head[0]-neck[0],head[1]-neck[1]];head=[head[0]+up[0]*.15,head[1]+up[1]*.15];
  const J={hip,neck,head,shoulderL:sL,shoulderR:sR,elbowL:L(7,8),elbowR:R(7,8),handL:L(9,10),handR:R(9,10),
    hipL:mid(mid(hL,hip),hL),hipR:mid(mid(hR,hip),hR),kneeL:L(13,14),kneeR:R(13,14),footL:L(15,16),footR:R(15,16)};
  // weak points: keep the old guess for that dot
  const src={hip:[11,12],neck:[5,6],head:[0,1,2,3,4],shoulderL:[5,6],shoulderR:[5,6],elbowL:[7,8],elbowR:[7,8],handL:[9,10],handR:[9,10],hipL:[11,12],hipR:[11,12],kneeL:[13,14],kneeR:[13,14],footL:[15,16],footR:[15,16]};
  let weak=0;for(const k in J){if(!src[k].some(ok)){J[k]=o(k);weak++}else J[k]=snap(J[k])}
  for(const k in J)J[k]=[J[k][0]+S.ox,J[k][1]+S.oy];return {J,weak}}
async function aiJoints(quiet){
  if(S.mode!=='draw'||!S.src)return false;if(POSE.busy){POSE.again=true;return false}POSE.busy=true;const my=S.src;
  try{if(!quiet)toast('🤖 Finding the joints…');const P=await poseRun(S.src,S.w,S.h,S.alpha);if(!P||S.src!==my)return false;
    const avg=P.reduce((a,p)=>a+p[2],0)/17;if(avg<.3){if(!quiet)toast('🤔 The AI was not sure. Drag the dots to fix them.');return false}
    const {J,weak}=poseToJoints(P,S.w,S.h,S.alpha,S.joints);S.joints=J;S.jver++;S.part=null;
    toast(weak>4?'🤖 Some dots placed by AI. Check the rest.':'🤖 Dots placed by AI. Drag any that look wrong.');return true}
  catch(e){console.warn('pose',e);return false}finally{POSE.busy=false;if(POSE.again){POSE.again=false;setTimeout(()=>aiJoints(true),0)}}}

/* ---------- parts: slicing the drawing ---------- */
const PARTS=[null,
 {k:'body',e:'👕',n:'Body',t:'Body',bone:'spine',col:'#52C77A',z:3},
 {k:'head',e:'🙂',n:'Head',t:'Head',bone:'head',col:'#FF8C69',z:6},
 {k:'hair',e:'💇',n:'Hair',t:'Hair',bone:'head',col:'#9B5DE5',z:7,rigid:1},
 {k:'eyes',e:'👀',n:'Eyes',t:'',bone:'head',col:'#1E6BFF',z:8,rigid:1},
 {k:'mouth',e:'👄',n:'Mouth',t:'',bone:'head',col:'#FF2E63',z:8,rigid:1},
 {k:'uarmL',e:'💪',n:'Upper arm',t:'Upper arm',bone:'uarmL',col:'#FFC93C',z:4,side:'L'},
 {k:'larmL',e:'✋',n:'Lower arm',t:'Lower arm',bone:'larmL',col:'#FF8A00',z:5,side:'L'},
 {k:'uarmR',e:'💪',n:'Upper arm',t:'Upper arm',bone:'uarmR',col:'#FFC93C',z:4,side:'R'},
 {k:'larmR',e:'✋',n:'Lower arm',t:'Lower arm',bone:'larmR',col:'#FF8A00',z:5,side:'R'},
 {k:'ulegL',e:'🦵',n:'Thigh',t:'Thigh',bone:'ulegL',col:'#4CC9F0',z:1,side:'L'},
 {k:'llegL',e:'🦶',n:'Lower leg',t:'Lower leg',bone:'llegL',col:'#3A5BFF',z:2,side:'L'},
 {k:'ulegR',e:'🦵',n:'Thigh',t:'Thigh',bone:'ulegR',col:'#4CC9F0',z:1,side:'R'},
 {k:'llegR',e:'🦶',n:'Lower leg',t:'Lower leg',bone:'llegR',col:'#3A5BFF',z:2,side:'R'},
 {k:'handL',e:'🤚',n:'Hand',t:'Hand',bone:'larmL',col:'#E63946',z:5.5,side:'L',end:2},
 {k:'handR',e:'🤚',n:'Hand',t:'Hand',bone:'larmR',col:'#E63946',z:5.5,side:'R',end:3},
 {k:'footL',e:'👟',n:'Foot',t:'Foot',bone:'llegL',col:'#7209B7',z:2.5,side:'L',end:0},
 {k:'footR',e:'👟',n:'Foot',t:'Foot',bone:'llegR',col:'#7209B7',z:2.5,side:'R',end:1}];
const PK={};PARTS.forEach((p,i)=>{if(p){PK[p.k]=i;p.rgb=[1,3,5].map(o=>parseInt(p.col.slice(o,o+2),16))}});
const BONE2PART={spine:'body',clavL:'body',clavR:'body',pelvL:'body',pelvR:'body',head:'head'};
const JOINTDEF=[['neck','body','head'],['shoulderL','body','uarmL'],['shoulderR','body','uarmR'],['elbowL','uarmL','larmL'],['elbowR','uarmR','larmR'],['hipL','body','ulegL'],['hipR','body','ulegR'],['kneeL','ulegL','llegL'],['kneeR','ulegR','llegR'],['handL','larmL','handL'],['handR','larmR','handR'],['footL','llegL','footL'],['footR','llegR','footR']];
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const lum=(d,k)=>.3*d[k]+.59*d[k+1]+.11*d[k+2];
function segDist(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1;let t=((px-a[0])*dx+(py-a[1])*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-t*dx,py-a[1]-t*dy)}
const nb4=(i,w,n)=>{const x=i%w;return[x>0?i-1:-1,x<w-1?i+1:-1,i>=w?i-w:-1,i+w<n?i+w:-1]};

function autoCut(){
  const {w,h,alpha}=S,N=w*h,J=S.joints,d=S.srcData,part=new Uint8Array(N);
  const BACK={head:1,uarmL:1,uarmR:1,ulegL:1,ulegR:1};
  // "ink" = thin dark outlines only. Thick dark areas (black trousers, dark hair) are colour, not lines.
  const ink=inkLines(w,h,alpha,d);let nInk=0,nOp=0;for(let i=0;i<N;i++)if(alpha[i]>24){nOp++;if(ink[i])nInk++}
  const lineArt=nInk>nOp*.6; // stick-figure drawings: no coloured areas to follow
  const D=new Int32Array(N).fill(1e9),bk=[];const headR=.85*dist(J.neck,J.head);
  const seedLine=(a,b,pk,t1=1,back=false)=>{const ax=a[0]-S.ox,ay=a[1]-S.oy,bx=b[0]-S.ox,by=b[1]-S.oy,n=Math.ceil(Math.hypot(bx-ax,by-ay))+1;let prev=-1,cnt=0;
    for(let s=0;s<=n;s++){const t=t1*(back?1-s/n:s/n),x=Math.round(ax+(bx-ax)*t),y=Math.round(ay+(by-ay)*t);if(x<0||y<0||x>=w||y>=h)continue;const i=y*w+x;
      if(alpha[i]<=24)continue;
      if(pk!=='head'&&pk!=='body'&&Math.hypot(x+S.ox-J.head[0],y+S.oy-J.head[1])<headR)continue;// an arm drawn across the face doesn't steal the face
      if(back&&cnt>2&&(ink[i]&&!lineArt||(prev>=0&&((d[prev*4]-d[i*4])**2+(d[prev*4+1]-d[i*4+1])**2+(d[prev*4+2]-d[i*4+2])**2)>2500)))break;
      if((!ink[i]||lineArt)&&!part[i]){part[i]=PK[pk];D[i]=0;(bk[0]||(bk[0]=[])).push(i);prev=i;cnt++}}};
  seedLine(J.hip,J.neck,'body',.7);seedLine(J.hipL,J.hipR,'body');
  {const hx=J.head[0]-S.ox,hy=J.head[1]-S.oy,rr=headR*.55;for(let y=Math.max(0,Math.floor(hy-rr));y<=Math.min(h-1,hy+rr);y++)for(let x=Math.max(0,Math.floor(hx-rr));x<=Math.min(w-1,hx+rr);x++){const i=y*w+x;if(alpha[i]<=24||part[i]||(x-hx)**2+(y-hy)**2>rr*rr||(ink[i]&&!lineArt))continue;part[i]=PK.head;D[i]=0;(bk[0]||(bk[0]=[])).push(i)}}
  for(const b of BONES){if(BONE2PART[b.n]==='body')continue;seedLine(J[b.a],J[b.b],BONE2PART[b.n]||b.n,1,!!BACK[b.n])}
  // phase 1: flood the coloured areas; pencil lines are walls, a sudden colour change is a steep hill
  for(let c=0;c<bk.length;c++){const B=bk[c];if(!B)continue;for(let k=0;k<B.length;k++){const i=B[k];if(D[i]!==c)continue;const a4=i*4;
    for(const j of nb4(i,w,N)){if(j<0||alpha[j]<=24||(ink[j]&&!lineArt))continue;const b4=j*4,nd=c+(((d[a4]-d[b4])**2+(d[a4+1]-d[b4+1])**2+(d[a4+2]-d[b4+2])**2)>2500?200:1);
      if(nd<D[j]){D[j]=nd;part[j]=part[i];(bk[nd]||(bk[nd]=[])).push(j)}}}bk[c]=null}
  // phase 2: share each pencil line between the pieces on either side
  let q=[];for(let i=0;i<N;i++)if(part[i])q.push(i);
  while(q.length){const nq=[];for(const i of q)for(const j of nb4(i,w,N))if(j>=0&&!part[j]&&alpha[j]>24){part[j]=part[i];nq.push(j)}q=nq}
  for(let i=0;i<N;i++){if(part[i]||alpha[i]<=24)continue;const x=i%w+S.ox,y=(i/w|0)+S.oy;let best=PK.body,bd=1e9;
    for(const b of BONES){const dd=segDist(x,y,J[b.a],J[b.b]);if(dd<bd){bd=dd;best=PK[BONE2PART[b.n]||b.n]}}part[i]=best}
  cutJoints(part,J);cutShoulders(part,J);cleanIslands(part,D);splitEnds(part,J);
  S.part=part;S.partFor=S.jver;S.undo=[];S.layers=null;
  return findFace();
}

function chamfer(mask,w,h){const N=w*h,D=new Float32Array(N);for(let i=0;i<N;i++)D[i]=mask[i]?1e6:0;const a=1,b=1.414;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!D[i])continue;let v=D[i];if(x>0)v=Math.min(v,D[i-1]+a);if(y>0){v=Math.min(v,D[i-w]+a);if(x>0)v=Math.min(v,D[i-w-1]+b);if(x<w-1)v=Math.min(v,D[i-w+1]+b)}D[i]=v}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!D[i])continue;let v=D[i];if(x<w-1)v=Math.min(v,D[i+1]+a);if(y<h-1){v=Math.min(v,D[i+w]+a);if(x<w-1)v=Math.min(v,D[i+w+1]+b);if(x>0)v=Math.min(v,D[i+w-1]+b)}D[i]=v}
  return D}
function inkLines(w,h,alpha,d){const N=w*h,dark=new Uint8Array(N);for(let i=0;i<N;i++)dark[i]=alpha[i]>24&&lum(d,i*4)<85?1:0;
  const T=chamfer(dark,w,h),core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=T[i]>=3.2?0:1;// 0 = middle of a thick dark area
  const F=chamfer(core,w,h),ink=new Uint8Array(N);for(let i=0;i<N;i++)ink[i]=dark[i]&&F[i]>3.5?1:0;return ink}
// straight cut through elbows and knees: the line halfway between the two bone directions
function cutJoints(part,J){const {w,h}=S,N=w*h;
  for(const [a,jn,b,pk,ck] of [['shoulderL','elbowL','handL','uarmL','larmL'],['shoulderR','elbowR','handR','uarmR','larmR'],['hipL','kneeL','footL','ulegL','llegL'],['hipR','kneeR','footR','ulegR','llegR']]){
    const A=J[a],B=J[jn],C=J[b],l1=dist(A,B)||1,l2=dist(B,C)||1;let nx=(B[0]-A[0])/l1+(C[0]-B[0])/l2,ny=(B[1]-A[1])/l1+(C[1]-B[1])/l2;const nl=Math.hypot(nx,ny);
    if(nl<.2){nx=(C[0]-B[0])/l2;ny=(C[1]-B[1])/l2}else{nx/=nl;ny/=nl}
    const R=.75*Math.min(l1,l2),P=PK[pk],Q=PK[ck],jx=B[0]-S.ox,jy=B[1]-S.oy;
    for(let y=Math.max(0,Math.floor(jy-R));y<=Math.min(h-1,jy+R);y++)for(let x=Math.max(0,Math.floor(jx-R));x<=Math.min(w-1,jx+R);x++){const i=y*w+x,q=part[i];if(q!==P&&q!==Q)continue;
      const dx=x-jx,dy=y-jy;if(dx*dx+dy*dy>R*R)continue;part[i]=dx*nx+dy*ny>0?Q:P}}}
// shoulders: body pixels only join the upper arm if they sit inside the arm's own width
function cutShoulders(part,J){const {w,h,alpha}=S,N=w*h,B=PK.body;
  for(const sd of ['L','R']){const sh=J['shoulder'+sd],el=J['elbow'+sd],ha=J['hand'+sd],U=PK['uarm'+sd],F=PK['larm'+sd];
    // arm half-width: measured across the forearm, where the arm is usually clear of the body
    const fx=ha[0]-el[0],fy=ha[1]-el[1],fl=Math.hypot(fx,fy)||1,px=-fy/fl,py=fx/fl,ws=[];
    for(const t of [.3,.45,.6]){const cx=el[0]+fx*t-S.ox,cy=el[1]+fy*t-S.oy;let n=0;for(const sg of [1,-1])for(let k=1;k<60;k++){const x=Math.round(cx+px*k*sg),y=Math.round(cy+py*k*sg);if(x<0||y<0||x>=w||y>=h||alpha[y*w+x]<=40||(part[y*w+x]!==F&&part[y*w+x]!==U))break;n++}ws.push(n/2)}
    ws.sort((a,b)=>a-b);const ul=dist(sh,el),hw=Math.max(3,Math.min(.4*ul,ws[1]*1.15));
    const cl=dist(J.neck,sh)||1,c1=[(sh[0]-J.neck[0])/cl,(sh[1]-J.neck[1])/cl],u1=[(el[0]-sh[0])/(ul||1),(el[1]-sh[1])/(ul||1)];let nx=c1[0]+u1[0],ny=c1[1]+u1[1];const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    const R=ul+hw*2,jx=sh[0]-S.ox,jy=sh[1]-S.oy;
    for(let y=Math.max(0,Math.floor(jy-R));y<=Math.min(h-1,jy+R);y++)for(let x=Math.max(0,Math.floor(jx-R));x<=Math.min(w-1,jx+R);x++){const i=y*w+x,q=part[i];if(q!==B&&q!==U)continue;
      const X=x+S.ox,Y=y+S.oy,inArm=segDist(X,Y,sh,el)<hw*1.3&&((X-sh[0])*nx+(Y-sh[1])*ny>-hw*.3);
      if(q===U&&!inArm)part[i]=B;else if(q===B&&inArm&&segDist(X,Y,sh,el)<hw*.9)part[i]=U}}}
function splitEnds(part,J){const {w,h}=S;
  for(const [a,b,from,to] of [['elbowL','handL','larmL','handL'],['elbowR','handR','larmR','handR'],['kneeL','footL','llegL','footL'],['kneeR','footR','llegR','footR']]){
    const A=J[a],B=J[b],L=dist(A,B)||1,ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,F=PK[from],T=PK[to],R=1.3*L,bx=B[0]-S.ox,by=B[1]-S.oy;
    for(let y=Math.max(0,Math.floor(by-R));y<=Math.min(h-1,by+R);y++)for(let x=Math.max(0,Math.floor(bx-R));x<=Math.min(w-1,bx+R);x++){const i=y*w+x;if(part[i]!==F)continue;
      if((x-bx)*ux+(y-by)*uy>0)part[i]=T}}}
// stray bits that are not joined to their own bone go to the piece they touch most
// ✂️ cut line and ➰ lasso
function finishCut(d){const P=d.path,{w,h,part,alpha}=S,N=w*h,cur=S.cur;if(!part)return;
  if(d.cut==='lasso'){if(P.length<3){toast('Draw a loop around the area');return}
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
    const m=g.getImageData(0,0,w,h).data;pushUndo();let n=0;for(let i=0;i<N;i++)if(m[i*4+3]>127&&alpha[i]>24&&part[i]){part[i]=cur;n++}
    if(!n){S.undo.pop();toast('Nothing inside the loop');return}S.layers=null;buildOverlay();toast(`➰ ${n>50?'Done':'A little bit'}: inside the loop is now ${PARTS[cur].n}`);return}
  const A=P[0],B=P[1];if(!B||Math.hypot(B[0]-A[0],B[1]-A[1])<6){toast('Draw a line across the part (press, drag, let go)');return}
  // which piece does the line cross?
  const cnt={},L=Math.hypot(B[0]-A[0],B[1]-A[1]);for(let k=0;k<=L;k++){const x=Math.round(A[0]+(B[0]-A[0])*k/L),y=Math.round(A[1]+(B[1]-A[1])*k/L);if(x<0||y<0||x>=w||y>=h)continue;const q=part[y*w+x];if(q)cnt[q]=(cnt[q]||0)+1}
  const ord=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(e=>+e[0]);let other=ord.find(q=>q!==cur);if(other==null){toast('The line must cross a part');return}
  // "far" side = the side away from the middle of the body
  let nx=-(B[1]-A[1])/L,ny=(B[0]-A[0])/L;const J=S.joints,bc=[(J.neck[0]+J.hip[0])/2-S.ox,(J.neck[1]+J.hip[1])/2-S.oy];if((bc[0]-A[0])*nx+(bc[1]-A[1])*ny>0){nx=-nx;ny=-ny}
  const side=i=>{const x=i%w,y=i/w|0;return(x-A[0])*nx+(y-A[1])*ny},inBand=i=>{const x=i%w,y=i/w|0,t=((x-A[0])*(B[0]-A[0])+(y-A[1])*(B[1]-A[1]))/(L*L);return t>-.15&&t<1.15};
  pushUndo();const seen=new Uint8Array(N),far=[],near=[];
  for(let k=0;k<=L;k++){const x=Math.round(A[0]+(B[0]-A[0])*k/L),y=Math.round(A[1]+(B[1]-A[1])*k/L);for(const [dx,dy] of [[nx,ny],[-nx,-ny]]){const X=Math.round(x+dx*2),Y=Math.round(y+dy*2);if(X<0||Y<0||X>=w||Y>=h)continue;const i=Y*w+X;if(!seen[i]&&(part[i]===other||part[i]===cur)){seen[i]=1;(side(i)>0?far:near).push(i)}}}
  // far side: the crossed piece (and the picked piece) beyond the line become the picked piece
  let n=0;const st=far.slice();while(st.length){const i=st.pop();if(part[i]===other){part[i]=cur;n++}for(const j of nb4(i,w,N)){if(j<0||seen[j]||side(j)<=0||!(part[j]===other||part[j]===cur))continue;if(side(j)<3&&!inBand(j))continue;seen[j]=1;st.push(j)}}
  // near side: picked-piece pixels that spilled over the line go back to the crossed piece
  const st2=near.slice();while(st2.length){const i=st2.pop();if(part[i]===cur){part[i]=other;n++}for(const j of nb4(i,w,N)){if(j<0||seen[j]||side(j)>0||part[j]!==cur)continue;if(side(j)>-3&&!inBand(j))continue;seen[j]=1;st2.push(j)}}
  if(!n){S.undo.pop();toast(`Nothing changed: pick the piece first (now: ${PARTS[cur].n}), then draw the line across where it should start`);return}
  S.layers=null;buildOverlay();toast(`✂️ Cut! Past the line is now ${PARTS[cur].n}${PARTS[cur].side?(PARTS[cur].side===S.sideL?' (left)':' (right)'):''}`)}
function cleanIslands(part,D){const {w,h}=S,N=w*h;
  for(let pass=0;pass<2;pass++){const lab=new Int32Array(N).fill(-1);let id=0;
    for(let i=0;i<N;i++){if(!part[i]||lab[i]>=0)continue;const p=part[i],st=[i],px=[];lab[i]=id;let seed=false;const touch={};
      while(st.length){const k=st.pop();px.push(k);if(D[k]===0)seed=true;for(const j of nb4(k,w,N)){if(j<0)continue;if(part[j]===p){if(lab[j]<0){lab[j]=id;st.push(j)}}else if(part[j])touch[part[j]]=(touch[part[j]]||0)+1}}
      id++;if(seed)continue;const best=Object.entries(touch).sort((a,b)=>b[1]-a[1])[0];if(best)px.forEach(k=>part[k]=+best[0])}}}
function components(test,isEdge){
  const {w,h}=S,N=w*h,lab=new Uint8Array(N),st=new Int32Array(N),out=[];
  for(let i=0;i<N;i++){if(lab[i]||!test(i))continue;let sp=0,n=0,sx=0,sy=0,edge=false,x0=w,y0=h,x1=0,y1=0;const px=[];st[sp++]=i;lab[i]=1;
    while(sp){const k=st[--sp],x=k%w,y=k/w|0;px.push(k);n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(const j of nb4(k,w,N)){if(j<0){edge=true;continue}if(lab[j])continue;if(test(j)){lab[j]=1;st[sp++]=j}else if(isEdge(j))edge=true}}
    out.push({n,cx:sx/n,cy:sy/n,x0,y0,x1,y1,edge,px})}
  return out;
}
function grow(p,r,allow){const {w,h,part,alpha}=S,N=w*h;for(let it=0;it<r;it++){const add=[];for(let i=0;i<N;i++){if(part[i]!==p)continue;for(const j of nb4(i,w,N))if(j>=0&&part[j]!==p&&alpha[j]>24&&allow(j))add.push(j)}add.forEach(j=>part[j]=p)}}
// "magic" face finder: eyes = matching pair of small dark spots, mouth = dark spot below, hair = colourful top of head
function findFace(){
  const {w,h,part,srcData:d}=S,N=w*h,H=PK.head;let x0=w,y0=h,x1=0,y1=0,area=0;
  for(let i=0;i<N;i++)if(part[i]===H){const x=i%w,y=i/w|0;area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(area<200)return 0;
  const hw=x1-x0+1,hh=y1-y0+1,fc=[S.joints.head[0]-S.ox,S.joints.head[1]-S.oy];
  let R=0,G=0,B=0,n=0;for(let y=Math.round(fc[1]-12);y<=fc[1]+12;y++)for(let x=Math.round(fc[0]-12);x<=fc[0]+12;x++){if(x<0||y<0||x>=w||y>=h)continue;const i=y*w+x,k=i*4;if(part[i]===H&&lum(d,k)>90){R+=d[k];G+=d[k+1];B+=d[k+2];n++}}
  if(!n)return 0;R/=n;G/=n;B/=n;
  const ok=components(i=>part[i]===H&&lum(d,i*4)<95,i=>part[i]!==H).filter(c=>!c.edge&&c.n>=6&&c.n<area*.05);
  let best=null,found=0;
  for(let a=0;a<ok.length;a++)for(let b=a+1;b<ok.length;b++){const A=ok[a],Bc=ok[b];
    if(Math.abs(A.cy-Bc.cy)>hh*.12||Math.abs(A.cx-Bc.cx)<hw*.1||Math.max(A.n,Bc.n)/Math.min(A.n,Bc.n)>3)continue;
    if(Math.max(A.cy,Bc.cy)>fc[1]+hh*.2)continue;
    const sc=A.n+Bc.n;if(!best||sc>best.sc)best={sc,A,B:Bc}}
  if(best){
    for(const c of [best.A,best.B]){const rx=(c.x1-c.x0)/2+1,ry=(c.y1-c.y0)/2+1,cx=(c.x0+c.x1)/2,cy=(c.y0+c.y1)/2;
      for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++){const i=y*w+x;if(part[i]===H&&((x-cx)/rx)**2+((y-cy)/ry)**2<=1)part[i]=PK.eyes}
      c.px.forEach(i=>part[i]=PK.eyes);
      // take the white of the eye too (and its outline), so a closed or squinting eye leaves no white behind
      const R2=(2.4*Math.max(rx,ry))**2,st=[];for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++)if(part[y*w+x]===PK.eyes)st.push(y*w+x);
      const white=k=>{const mx=Math.max(d[k],d[k+1],d[k+2]),mn=Math.min(d[k],d[k+1],d[k+2]);return lum(d,k)>165&&mx-mn<55},near=i=>{const x=i%w,y=i/w|0;return(x-cx)**2+(y-cy)**2<=R2};
      while(st.length){const i=st.pop();for(const j of nb4(i,w,N)){if(j<0||part[j]!==H||!near(j))continue;if(white(j*4)){part[j]=PK.eyes;st.push(j)}}}
      for(let pass=0;pass<4;pass++){const ring=[];for(let y=Math.max(0,Math.floor(cy-2.6*ry));y<=Math.min(h-1,cy+2.6*ry);y++)for(let x=Math.max(0,Math.floor(cx-2.6*rx));x<=Math.min(w-1,cx+2.6*rx);x++){const i=y*w+x;if(part[i]!==H||!near(i)||lum(d,i*4)>=110)continue;if(nb4(i,w,N).some(j=>j>=0&&part[j]===PK.eyes))ring.push(i)}
      ring.forEach(i=>part[i]=PK.eyes)}}
    found++;
    const ey=Math.max(best.A.cy,best.B.cy),lx=Math.min(best.A.cx,best.B.cx)-hw*.1,rx=Math.max(best.A.cx,best.B.cx)+hw*.1;
    const m=ok.filter(c=>c!==best.A&&c!==best.B&&c.cy>ey+hh*.06&&c.cx>lx&&c.cx<rx).sort((p,q)=>q.n-p.n)[0];
    if(m){m.px.forEach(i=>part[i]=PK.mouth);grow(PK.mouth,1,i=>part[i]===H);found++}
    grow(PK.eyes,1,i=>part[i]===H)}
  const hairC=components(i=>{if(part[i]!==H||(i/w|0)>y0+hh*.5)return false;const k=i*4;return lum(d,k)>60&&((d[k]-R)**2+(d[k+1]-G)**2+(d[k+2]-B)**2)>95*95},()=>false);
  let hairN=0;hairC.forEach(c=>{if(c.n>area*.01){c.px.forEach(i=>part[i]=PK.hair);hairN+=c.n}});
  if(hairN){found++;grow(PK.hair,3,i=>part[i]===H&&lum(d,i*4)<95)}
  return found;
}
function buildOverlay(){
  const {w,h,part}=S,N=w*h,c=S.ovl||(S.ovl=document.createElement('canvas'));c.width=w;c.height=h;
  const g=c.getContext('2d'),id=g.createImageData(w,h),o=id.data;S.counts=new Array(PARTS.length).fill(0);
  for(let i=0;i<N;i++){const p=part[i];if(!p)continue;S.counts[p]++;const r=PARTS[p].rgb,k=i*4;o[k]=r[0];o[k+1]=r[1];o[k+2]=r[2];o[k+3]=p===S.cur?185:100;
    const x=i%w;if((x<w-1&&part[i+1]&&part[i+1]!==p)||(i+w<N&&part[i+w]&&part[i+w]!==p)){o[k]=o[k+1]=o[k+2]=255;o[k+3]=255}}
  g.putImageData(id,0,0);
  const cx=new Float64Array(PARTS.length),cy=new Float64Array(PARTS.length);for(let i=0;i<N;i++){const p=part[i];if(p){cx[p]+=i%w;cy[p]+=i/w|0}}
  S.ctr=PARTS.map((P,p)=>P&&S.counts[p]>30?[cx[p]/S.counts[p],cy[p]/S.counts[p]]:null);renderChips();
}
function drawCutLabels(){if(!S.ctr)return;ctx.save();ctx.font='800 12px "Baloo 2",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(let p=1;p<PARTS.length;p++){const P=PARTS[p],c=S.ctr[p];if(!c||!P.t)continue;const sel=S.cur===p,txt=P.t+(P.side?(P.side===S.sideL?' ⬅':' ➡'):'');
    const x=S.ox+c[0],y=S.oy+c[1],tw=ctx.measureText(txt).width+12;ctx.globalAlpha=sel?1:.88;ctx.fillStyle=sel?'#2B2340':'#fff';ctx.strokeStyle=P.col;ctx.lineWidth=2.5;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(x-tw/2,y-9,tw,18,9):ctx.rect(x-tw/2,y-9,tw,18);ctx.fill();ctx.stroke();ctx.fillStyle=sel?'#fff':'#2B2340';ctx.fillText(txt,x,y+1)}
  ctx.restore()}
function buildLayers(){
  const {w,h,part,srcData:d}=S,N=w*h,H=PK.head,L=[];
  let R=0,G=0,B=0,n=0;for(let i=0;i<N;i++)if(part[i]===H&&lum(d,i*4)>110){R+=d[i*4];G+=d[i*4+1];B+=d[i*4+2];n++}
  const fill=n?[R/n,G/n,B/n]:[255,220,200];
  for(let p=1;p<PARTS.length;p++){
    let cnt=0,sx=0,sy=0;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),id=g.createImageData(w,h),o=id.data;
    for(let i=0;i<N;i++){const q=part[i];if(!q)continue;let use=q===p,fil=false;
      if(p===H&&!use){if(q===PK.hair)use=true;else if(q===PK.eyes||q===PK.mouth){use=true;fil=true}}
      if(!use)continue;const k=i*4;
      if(fil){o[k]=fill[0];o[k+1]=fill[1];o[k+2]=fill[2]}else{o[k]=d[k];o[k+1]=d[k+1];o[k+2]=d[k+2]}o[k+3]=d[k+3];
      if(q===p){cnt++;sx+=i%w;sy+=i/w|0}}
    if(!cnt){L[p]=null;continue}
    g.putImageData(id,0,0);
    const blobs=(p===PK.eyes||p===PK.mouth)?components(i=>part[i]===p,()=>false).filter(b=>b.n>3):null;
    L[p]={c,cnt,cx:sx/cnt,cy:sy/cnt,blobs};
  }
  S.layers=L;
}
function wand(x,y){
  const {w,h,alpha,srcData:d,part}=S,N=w*h;
  if(x<0||y<0||x>=w||y>=h||alpha[y*w+x]<=40){toast('Tap on your buddy! 👆');return false}
  const s=(y*w+x)*4,sel=new Uint8Array(N),st=[y*w+x];sel[y*w+x]=1;let n=0;const T=70*70;
  while(st.length){const i=st.pop();n++;for(const j of nb4(i,w,N)){if(j<0||sel[j]||alpha[j]<=40)continue;const k=j*4;if((d[k]-d[s])**2+(d[k+1]-d[s+1])**2+(d[k+2]-d[s+2])**2<T){sel[j]=1;st.push(j)}}}
  let tot=0;for(let i=0;i<N;i++)if(alpha[i]>24)tot++;
  if(n>tot*.5){toast('That is too big! Try 🖌️ Paint');return false}
  for(let it=0;it<2;it++){const add=[];for(let i=0;i<N;i++){if(!sel[i])continue;for(const j of nb4(i,w,N))if(j>=0&&!sel[j]&&alpha[j]>24)add.push(j)}add.forEach(j=>sel[j]=1)}
  for(let i=0;i<N;i++)if(sel[i])part[i]=S.cur;
  return true;
}
function paint(x0,y0,x1,y1){
  const {w,h,alpha,part}=S,r=S.brush,steps=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/(r/3)));
  for(let s=0;s<=steps;s++){const cx=x0+(x1-x0)*s/steps,cy=y0+(y1-y0)*s/steps;
    for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(h-1,cy+r);y++)for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(w-1,cx+r);x++){if((x-cx)**2+(y-cy)**2>r*r)continue;const i=y*w+x;if(alpha[i]>24)part[i]=S.cur}}
}
function pushUndo(){S.undo.push(S.part.slice());if(S.undo.length>30)S.undo.shift();S.redo=[]}
function cutUndo(){if(!S.undo.length){toast('Nothing to undo');return}(S.redo=S.redo||[]).push(S.part.slice());S.part=S.undo.pop();S.layers=null;buildOverlay();if(S.pop)buildLayers()}
function cutRedo(){if(!S.redo||!S.redo.length){toast('Nothing to redo');return}S.undo.push(S.part.slice());S.part=S.redo.pop();S.layers=null;buildOverlay();if(S.pop)buildLayers()}
function renderChips(){
  const sideWord=sd=>sd===S.sideL?'⬅️ left':'right ➡️';
  const chip=k=>{const i=PK[k],p=PARTS[i];return`<button class="btn chip${S.cur===i?' on':''}${S.counts&&!S.counts[i]?' dim':''}" data-p="${i}" title="${p.n}${p.side?' ('+sideWord(p.side)+' side as you see it)':''}"><span class="e">${p.e}</span><span class="lb"><i class="sw" style="background:${p.col}"></i>${p.n}</span></button>`};
  const L=S.sideL,R=S.sideR;
  $('chipsFace').innerHTML=['head','hair','eyes','mouth'].map(chip).join('');
  $('chipsBody').innerHTML=chip('body')+
    `<div class="sidegrp"><div class="sideh">⬅️ Left side <small>(as you see it)</small></div><div class="row">${['uarm'+L,'larm'+L,'hand'+L,'uleg'+L,'lleg'+L,'foot'+L].map(chip).join('')}</div></div>`+
    `<div class="sidegrp"><div class="sideh">Right side ➡️ <small>(as you see it)</small></div><div class="row">${['uarm'+R,'larm'+R,'hand'+R,'uleg'+R,'lleg'+R,'foot'+R].map(chip).join('')}</div></div>`;
}

/* ---------- rig: one bendy mesh per piece, smooth at the joints ---------- */
function buildRig(){
  const J=S.joints;
  const bones=BONES.map(b=>({len:Math.max(4,dist(J[b.a],J[b.b])),wr:Math.atan2(J[b.b][1]-J[b.a][1],J[b.b][0]-J[b.a][0])}));
  bones.forEach((b,i)=>b.lr=b.wr-(BONES[i].pi>=0?bones[BONES[i].pi].wr:0));
  buildLayers();
  const {w,h,part}=S,cell=Math.max(6,Math.round(Math.sqrt(w*h/650))),nx=Math.ceil(w/cell),ny=Math.ceil(h/cell),cm=new Uint32Array(nx*ny);
  for(let i=0;i<w*h;i++){const p=part[i];if(p)cm[Math.floor((i/w|0)/cell)*nx+Math.floor((i%w)/cell)]|=1<<p}
  const headBits=(1<<PK.head)|(1<<PK.hair)|(1<<PK.eyes)|(1<<PK.mouth);
  const ownW=(pk,x,y)=>{if(pk==='body'){const H=J.hip,Nk=J.neck,dx=Nk[0]-H[0],dy=Nk[1]-H[1],t=((x-H[0])*dx+(y-H[1])*dy)/(dx*dx+dy*dy||1),ws=sm(-.15,.35,t);return{[BI.spine]:ws,[BI.pelvL]:1-ws}}return{[BI[PARTS[PK[pk]].bone]]:1}};
  const mix=(A,a,B,b)=>{const o={};for(const k in A)o[k]=(o[k]||0)+A[k]*a;for(const k in B)o[k]=(o[k]||0)+B[k]*b;return o};
  const lenOf=pk=>pk==='body'?bones[BI.spine].len:bones[BI[PARTS[PK[pk]].bone]].len;
  const weights=(pk,x,y)=>{let W=ownW(pk,x,y);
    for(const [jn,P,C] of JOINTDEF){if(P!==pk&&C!==pk)continue;const Jp=J[jn],R=Math.max(12,.5*Math.min(lenOf(P),lenOf(C))),d=Math.hypot(x-Jp[0],y-Jp[1]);if(d>=R)continue;
      const f=sm(R,R*.5,d),cb=bones[BI[PARTS[PK[C]].bone]],s=(x-Jp[0])*Math.cos(cb.wr)+(y-Jp[1])*Math.sin(cb.wr),b=sm(-.45*R,.45*R,s);
      W=mix(W,1-f,mix(ownW(P,x,y),1-b,ownW(C,x,y),b),f)}
    const e=Object.entries(W).map(([k,v])=>[+k,v]).filter(p=>p[1]>1e-4).sort((p,q)=>q[1]-p[1]).slice(0,4),t=e.reduce((s,p)=>s+p[1],0);return e.map(p=>[p[0],p[1]/t])};
  const pieces=[];
  for(let p=1;p<PARTS.length;p++){const L=S.layers[p],P=PARTS[p];if(!L||P.rigid)continue;
    const bits=p===PK.head?headBits:(1<<p),vid=new Int32Array((nx+1)*(ny+1)).fill(-1),uv=[],tris=[];
    const V=(i,j)=>{const k=j*(nx+1)+i;if(vid[k]<0){vid[k]=uv.length/2;uv.push(Math.min(i*cell,w),Math.min(j*cell,h))}return vid[k]};
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!(cm[j*nx+i]&bits))continue;const a=V(i,j),b=V(i+1,j),c=V(i+1,j+1),dd=V(i,j+1);tris.push(a,b,c,a,c,dd)}
    const nv=uv.length/2,rp=new Float32Array(nv*2),wi=new Int8Array(nv*4),wv=new Float32Array(nv*4);
    for(let v=0;v<nv;v++){const x=uv[v*2]+S.ox,y=uv[v*2+1]+S.oy;rp[v*2]=x;rp[v*2+1]=y;weights(P.k,x,y).forEach(([bi,ww],k)=>{wi[v*4+k]=bi;wv[v*4+k]=ww})}
    pieces.push({p,z:P.z,img:L.c,uv:new Float32Array(uv),rp,wi,wv,tris:new Uint32Array(tris),nv,def:new Float32Array(nv*2)})}
  if(!S.meshLimbs){makeSolid(pieces,J,bones);if(S.bendy!==false)makeBendy(pieces,J)}
  pieces.sort((a,b)=>a.z-b.z);
  const hx=Math.round(J.head[0]-S.ox),hy=Math.round(J.head[1]-S.oy);let R=0,G=0,B=0,n=0;
  for(let y=hy-6;y<=hy+6;y++)for(let x=hx-6;x<=hx+6;x++){if(x<0||y<0||x>=w||y>=h)continue;const k=(y*w+x)*4;if(S.srcData[k+3]>200){R+=S.srcData[k];G+=S.srcData[k+1];B+=S.srcData[k+2];n++}}
  if(n)S.skin=`rgb(${R/n|0},${G/n|0},${B/n|0})`;
  S.rig={bones,pieces,restS:BONES.map(b=>J[b.a])};
  S.groundY=Math.max(J.footL[1],J.footR[1]);S.hair={a:0,v:0,ph:null,px:null,py:null};
  if(!S.pose)S.pose=newPose();
}

/* ---------- solid pieces with round joint caps (paper cut-out style): bends stay closed, nothing tears ---------- */

/* ---------- bendy arms and legs: one continuous piece per arm/leg on a fine mesh, smooth elbow and knee (no visible cut) ---------- */
function makeBendy(pieces,J){
  for(const [up,lo,jn,ja,jb] of [['uarmL','larmL','elbowL','shoulderL','handL'],['uarmR','larmR','elbowR','shoulderR','handR'],['ulegL','llegL','kneeL','hipL','footL'],['ulegR','llegR','kneeR','hipR','footR']]){
    const iu=pieces.findIndex(q=>q.solid&&q.p===PK[up]),il=pieces.findIndex(q=>q.solid&&q.p===PK[lo]);if(iu<0||il<0)continue;
    const U=pieces[iu],Lo=pieces[il],x0=Math.min(U.sx,Lo.sx),y0=Math.min(U.sy,Lo.sy),x1=Math.max(U.sx+U.sw,Lo.sx+Lo.sw),y1=Math.max(U.sy+U.sh,Lo.sy+Lo.sh),cw=Math.ceil(x1-x0),ch=Math.ceil(y1-y0);
    const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(U.simg,U.sx-x0,U.sy-y0);g.drawImage(Lo.simg,Lo.sx-x0,Lo.sy-y0);
    const A=J[ja],B=J[jn],C=J[jb],l1=dist(A,B)||1,l2=dist(B,C)||1;let nx=(B[0]-A[0])/l1+(C[0]-B[0])/l2,ny=(B[1]-A[1])/l1+(C[1]-B[1])/l2;const nl=Math.hypot(nx,ny);if(nl<.2){nx=(C[0]-B[0])/l2;ny=(C[1]-B[1])/l2}else{nx/=nl;ny/=nl}
    // limb thickness at the joint sets how wide the soft bend is
    const al=g.getImageData(0,0,cw,ch).data;let th=0;for(const sg of [1,-1])for(let k=1;k<80;k++){const x=Math.round(B[0]-x0-ny*k*sg),y=Math.round(B[1]-y0+nx*k*sg);if(x<0||y<0||x>=cw||y>=ch||al[(y*cw+x)*4+3]<60)break;th++}
    const zone=Math.max(4,Math.min(.45*Math.min(l1,l2),th*.55));
    // mesh: small cells only where the picture has paint
    const cell=Math.max(3,Math.round(Math.min(cw,ch)/40)),gx=Math.ceil(cw/cell)+1,gy=Math.ceil(ch/cell)+1,vid=new Int32Array(gx*gy).fill(-1),P=[],T=[],Wt=[];
    const paint=(cx,cy)=>{for(let y=Math.max(0,cy*cell-cell);y<Math.min(ch,cy*cell+2*cell);y+=2)for(let x=Math.max(0,cx*cell-cell);x<Math.min(cw,cx*cell+2*cell);x+=2)if(al[(y*cw+x)*4+3]>8)return true;return false};
    const V=(i,j)=>{const k=j*gx+i;if(vid[k]<0){vid[k]=P.length/2;const X=x0+i*cell,Y=y0+j*cell;P.push(X,Y);const d=(X-B[0])*nx+(Y-B[1])*ny,t=Math.max(0,Math.min(1,(d+zone)/(2*zone)));Wt.push(t*t*(3-2*t))}return vid[k]};
    for(let j=0;j<gy-1;j++)for(let i=0;i<gx-1;i++){if(!paint(i,j))continue;const a=V(i,j),b=V(i+1,j),c2=V(i,j+1),d=V(i+1,j+1);T.push(a,b,d,a,d,c2)}
    const bend={solid:true,bendy:true,p:U.p,z:Math.max(U.z,Lo.z),bi:U.bi,bc:Lo.bi,simg:c,sx:x0,sy:y0,sw:cw,sh:ch,P:new Float32Array(P),W:new Float32Array(Wt),T:new Uint16Array(T),
      Q:new Float32Array(P.length),def:new Float32Array(8),nv:4,parts:[U,Lo]};
    if(P.length/2>65000)continue;pieces.splice(Math.max(iu,il),1);pieces.splice(Math.min(iu,il),1);pieces.push(bend)}}
// tiny WebGL helper that draws one textured mesh
const BG3={};
function bendGL(){if(BG3.ok!==undefined)return BG3.ok;try{const c=document.createElement('canvas'),gl=c.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:true});if(!gl)throw 0;
    const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 uv;uniform vec4 R;varying vec2 v;void main(){v=uv;gl_Position=vec4((p.x-R.x)/R.z*2.0-1.0,1.0-(p.y-R.y)/R.w*2.0,0.0,1.0);}'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;uniform sampler2D tx;void main(){gl_FragColor=texture2D(tx,v);}'));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw 0;
    Object.assign(BG3,{c,gl,pr,bp:gl.createBuffer(),bu:gl.createBuffer(),bi:gl.createBuffer(),lp:gl.getAttribLocation(pr,'p'),lu:gl.getAttribLocation(pr,'uv'),lR:gl.getUniformLocation(pr,'R'),tex:new WeakMap(),ok:true});
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);return true}catch(e){console.warn('bend gl',e);return BG3.ok=false}}
function skinBendy(pc,M){const a=M[pc.bi],b=M[pc.bc],P=pc.P,Q=pc.Q,W=pc.W;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0,n=P.length/2;i<n;i++){const X=P[2*i],Y=P[2*i+1],w=W[i];
    const ax=a[0]*(X-a[2])-a[1]*(Y-a[3])+a[4],ay=a[1]*(X-a[2])+a[0]*(Y-a[3])+a[5],bx=b[0]*(X-b[2])-b[1]*(Y-b[3])+b[4],by=b[1]*(X-b[2])+b[0]*(Y-b[3])+b[5];
    const x=ax+(bx-ax)*w,y=ay+(by-ay)*w;Q[2*i]=x;Q[2*i+1]=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  pc.bb=[x0-2,y0-2,x1+2,y1+2];const d=pc.def;d[0]=x0;d[1]=y0;d[2]=x1;d[3]=y0;d[4]=x1;d[5]=y1;d[6]=x0;d[7]=y1}
function drawBendy(pc){if(!bendGL()){for(const q of pc.parts){skinPiece(q,S._M);drawPiece(q)}return}
  const {gl,c}=BG3,T=ctx.getTransform(),sc=Math.min(3,Math.max(1,Math.hypot(T.a,T.b))),[x0,y0,x1,y1]=pc.bb,bw=x1-x0,bh=y1-y0;if(bw<=0||bh<=0)return;
  const W=Math.min(2048,Math.ceil(bw*sc)),H=Math.min(2048,Math.ceil(bh*sc));if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(BG3.pr);
  let tx=BG3.tex.get(pc.simg);if(!tx){tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pc.simg);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);BG3.tex.set(pc.simg,tx)}
  else gl.bindTexture(gl.TEXTURE_2D,tx);
  if(!pc.UV){const U=new Float32Array(pc.P.length);for(let i=0;i<U.length;i+=2){U[i]=(pc.P[i]-pc.sx)/pc.sw;U[i+1]=(pc.P[i+1]-pc.sy)/pc.sh}pc.UV=U}
  gl.bindBuffer(gl.ARRAY_BUFFER,BG3.bp);gl.bufferData(gl.ARRAY_BUFFER,pc.Q,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(BG3.lp);gl.vertexAttribPointer(BG3.lp,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,BG3.bu);gl.bufferData(gl.ARRAY_BUFFER,pc.UV,gl.STATIC_DRAW);gl.enableVertexAttribArray(BG3.lu);gl.vertexAttribPointer(BG3.lu,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,BG3.bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,pc.T,gl.STATIC_DRAW);gl.uniform4f(BG3.lR,x0,y0,bw,bh);
  gl.drawElements(gl.TRIANGLES,pc.T.length,gl.UNSIGNED_SHORT,0);ctx.drawImage(c,0,0,W,H,x0,y0,bw,bh)}
const affMul=(A,B)=>[A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]];
const affPt=(A,p)=>[A[0]*p[0]+A[2]*p[1]+A[4],A[1]*p[0]+A[3]*p[1]+A[5]];
function fillHoles(o,hole,w,h){let left=0;for(let i=0;i<w*h;i++)if(hole[i])left++;
  for(const skipDark of [true,false]){let guard=0;while(left&&guard++<400){const nx=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!hole[i])continue;let r=0,g=0,b=0,n=0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(hole[j]||o[j*4+3]<200||skipDark&&o[j*4]+o[j*4+1]+o[j*4+2]<240)continue;r+=o[j*4];g+=o[j*4+1];b+=o[j*4+2];n++}
      if(n)nx.push([i,r/n,g/n,b/n])}
    if(!nx.length)break;for(const [i,r,g,b] of nx){o[i*4]=r;o[i*4+1]=g;o[i*4+2]=b;o[i*4+3]=255;hole[i]=0;left--}}}}
function makeSolid(pieces,J,bones){
  const {w,h,part,srcData:d,alpha}=S,N=w*h,headBits=new Set([PK.head,PK.hair,PK.eyes,PK.mouth]);
  const owns=(p,q)=>p===PK.head?headBits.has(q):q===p,faceOwn=q=>q===PK.eyes&&S.layers&&S.layers[PK.eyes]||q===PK.mouth&&S.layers&&S.layers[PK.mouth];
  // body: the chest/belly behind the arms gets painted back in, so a lifted arm leaves clothes behind, not a hole
  const under=new Uint8Array(N);{const xs=[J.shoulderL[0],J.shoulderR[0],J.hipL[0],J.hipR[0]].map(v=>v-S.ox),xa=Math.min(...xs),xb=Math.max(...xs),ya=J.neck[1]-S.oy,yb=Math.max(J.hipL[1],J.hipR[1])-S.oy,arms=new Set([PK.uarmL,PK.uarmR,PK.larmL,PK.larmR]);
    for(let y=Math.max(0,Math.floor(ya));y<=Math.min(h-1,yb);y++)for(let x=Math.max(0,Math.floor(xa));x<=Math.min(w-1,xb);x++){const i=y*w+x;if(arms.has(part[i]))under[i]=1}}
  for(const pc of pieces){const P=PARTS[pc.p];
    const bi=BI[P.bone],caps=[];
    for(const [jn,Pp,Cc] of JOINTDEF){if(Pp!==P.k&&Cc!==P.k)continue;const pa=PK[Pp],ch=PK[Cc],jx=J[jn][0]-S.ox,jy=J[jn][1]-S.oy;
      // radius = how far the limb reaches around the joint before leaving the drawing
      let rr=0;const rmax=Math.max(5,.45*Math.min(bones[BI[PARTS[ch].bone]].len,Pp==='body'?bones[BI.spine].len:bones[BI[PARTS[pa].bone]].len));
      const rays=[];for(let a=0;a<16;a++){const ca=Math.cos(a*Math.PI/8),sa=Math.sin(a*Math.PI/8);let t=0;for(;t<rmax*1.6;t+=1){const x=Math.round(jx+ca*t),y=Math.round(jy+sa*t);if(x<0||y<0||x>=w||y>=h||alpha[y*w+x]<=40)break;const q=part[y*w+x];if(!(owns(pa,q)||owns(ch,q)))break}rays.push(Math.min(t,rmax));rr+=Math.min(t,rmax)}
      // wrist/ankle: the cap only covers the limb's thickness, never the whole hand or foot (that made a second hand/foot)
      if(PARTS[ch].end!=null){rays.sort((a,b)=>a-b);rr=Math.max(3,Math.min(rays[4]*1.05,.22*bones[BI[PARTS[pa].bone]].len))}
      else rr=Math.max(4,Math.min(rmax,rr/16*1.15));caps.push([jx,jy,rr,pa,ch])}
    // copy own pixels + cap pixels into a small canvas
    let x0=w,y0=h,x1=-1,y1=-1;const inCap=(x,y,q)=>{for(const [cx,cy,rr,pa,ch] of caps)if((x-cx)**2+(y-cy)**2<=rr*rr&&(owns(pa,q)||owns(ch,q)))return true;return false};
    const take=new Uint8Array(N);
    for(let i=0;i<N;i++){if(alpha[i]<=24)continue;const q=part[i];const x=i%w,y=i/w|0;if(owns(pc.p,q)||inCap(x,y,q)||pc.p===PK.body&&under[i]){take[i]=1;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    if(x1<0)continue;const cw=x1-x0+1,ch=y1-y0+1,c=document.createElement('canvas');c.width=cw;c.height=ch;
    const src=pc.img.getContext('2d').getImageData(x0,y0,cw,ch).data,g=c.getContext('2d'),id=g.createImageData(cw,ch),o=id.data;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=(y+y0)*w+x+x0;if(!take[i])continue;const k=i*4,kk=(y*cw+x)*4;
      if(src[kk+3]){o[kk]=src[kk];o[kk+1]=src[kk+1];o[kk+2]=src[kk+2];o[kk+3]=src[kk+3]}else{o[kk]=d[k];o[kk+1]=d[k+1];o[kk+2]=d[k+2];o[kk+3]=d[k+3]}}
    if(pc.p===PK.body){const hole=new Uint8Array(cw*ch);let any=0;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=(y+y0)*w+x+x0;if(take[i]&&under[i]&&!inCap(x+x0,y+y0,part[i])){hole[y*cw+x]=1;any=1}}if(any)fillHoles(o,hole,cw,ch)}
    if(pc.p===PK.head){const hole=new Uint8Array(cw*ch);let any=0;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=(y+y0)*w+x+x0;if(take[i]&&faceOwn(part[i])){hole[y*cw+x]=1;any=1}}
      if(any){// grow a 2px ring so outlines of the eyes go too, then fill from the edges inward with nearby skin
        const h2=hole.slice();for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(hole[y*cw+x])for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<cw&&Y<ch&&o[(Y*cw+X)*4+3]>200)h2[Y*cw+X]=1}
        fillHoles(o,h2,cw,ch)}}
    g.putImageData(id,0,0);
    Object.assign(pc,{solid:true,bi,simg:c,sx:x0+S.ox,sy:y0+S.oy,sw:cw,sh:ch,def:new Float32Array(8),nv:4});
    if(P.end!=null){const jv=J[P.k];let far=-1,tx=jv[0],ty=jv[1];for(let i=0;i<N;i++)if(part[i]===pc.p){const X=i%w+S.ox,Y=(i/w|0)+S.oy,dd=(X-jv[0])**2+(Y-jv[1])**2;if(dd>far){far=dd;tx=X;ty=Y}}
      pc.end=P.end;pc.piv=[jv[0],jv[1]];pc.tip=[jv[0]+(tx-jv[0])*.8,jv[1]+(ty-jv[1])*.8]}}
}
function fk(P){
  const R=S.rig,wa=new Float64Array(NB),s=[],e=[],root=[S.joints.hip[0]+P.rx,S.joints.hip[1]+P.ry];
  for(let i=0;i<NB;i++){const b=BONES[i];wa[i]=(b.pi>=0?wa[b.pi]:P.rot)+R.bones[i].lr+P.off[i];const st=b.pi>=0?e[b.pi]:root;s[i]=st;e[i]=[st[0]+R.bones[i].len*Math.cos(wa[i]),st[1]+R.bones[i].len*Math.sin(wa[i])]}
  const jp={hip:root};for(const j of JOINTS)if(j!=='hip')jp[j]=e[JB[j]];
  return{wa,s,e,jp};
}
const boneMats=f=>BONES.map((b,i)=>{const d=f.wa[i]-S.rig.bones[i].wr;return[Math.cos(d),Math.sin(d),S.rig.restS[i][0],S.rig.restS[i][1],f.s[i][0],f.s[i][1],d]});
function skinPiece(pc,M){
  if(pc.bendy){S._M=M;skinBendy(pc,M);return}
  if(pc.solid){const m=M[pc.bi];let A=[m[0],m[1],-m[1],m[0],m[4]-(m[0]*m[2]-m[1]*m[3]),m[5]-(m[1]*m[2]+m[0]*m[3])];
    if(pc.end!=null){const an=((S._P&&S._P.ank)||[])[pc.end]||0;if(an){const ca=Math.cos(an),sa=Math.sin(an),[jx,jy]=pc.piv,R=[ca,sa,-sa,ca,jx-ca*jx+sa*jy,jy-sa*jx-ca*jy];A=affMul(A,R)}}
    pc.A=A;const c=[[pc.sx,pc.sy],[pc.sx+pc.sw,pc.sy],[pc.sx+pc.sw,pc.sy+pc.sh],[pc.sx,pc.sy+pc.sh]];c.forEach(([px,py],k)=>{pc.def[k*2]=A[0]*px+A[2]*py+A[4];pc.def[k*2+1]=A[1]*px+A[3]*py+A[5]});pc.M=m;return}
  for(let v=0;v<pc.nv;v++){const px=pc.rp[v*2],py=pc.rp[v*2+1];let x=0,y=0;
    for(let k=0;k<4;k++){const w=pc.wv[v*4+k];if(!w)continue;const m=M[pc.wi[v*4+k]],dx=px-m[2],dy=py-m[3];x+=w*(m[0]*dx-m[1]*dy+m[4]);y+=w*(m[1]*dx+m[0]*dy+m[5])}
    pc.def[v*2]=x;pc.def[v*2+1]=y}
}
function drawPiece(pc){
  if(pc.bendy){drawBendy(pc);return}
  if(pc.solid){const A=pc.A;if(!A)return;ctx.save();ctx.transform(A[0],A[1],A[2],A[3],A[4],A[5]);ctx.drawImage(pc.simg,pc.sx,pc.sy);ctx.restore();return}
  const img=pc.img,d=pc.def,uv=pc.uv,T=pc.tris,IW=img.width,IH=img.height;
  for(let k=0;k<T.length;k+=3){
    const i0=T[k]*2,i1=T[k+1]*2,i2=T[k+2]*2;
    const x0=d[i0],y0=d[i0+1],x1=d[i1],y1=d[i1+1],x2=d[i2],y2=d[i2+1],u0=uv[i0],v0=uv[i0+1],u1=uv[i1],v1=uv[i1+1],u2=uv[i2],v2=uv[i2+1];
    const du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,det=du1*dv2-du2*dv1;if(!det)continue;
    const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3;
    ctx.save();ctx.beginPath();
    [[x0,y0],[x1,y1],[x2,y2]].forEach(([x,y],q)=>{const dx=x-cx,dy=y-cy,L=Math.hypot(dx,dy)||1;const X=x+dx/L*1.1,Y=y+dy/L*1.1;q?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});
    ctx.closePath();ctx.clip();
    const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0;
    const a=(dx1*dv2-dx2*dv1)/det,b=(dy1*dv2-dy2*dv1)/det,c=(dx2*du1-dx1*du2)/det,e=(dy2*du1-dy1*du2)/det;
    ctx.transform(a,b,c,e,x0-a*u0-c*v0,y0-b*u0-e*v0);
    const su=Math.max(0,Math.floor(Math.min(u0,u1,u2))-1),sv=Math.max(0,Math.floor(Math.min(v0,v1,v2))-1);
    const sw=Math.min(IW,Math.ceil(Math.max(u0,u1,u2))+1)-su,sh=Math.min(IH,Math.ceil(Math.max(v0,v1,v2))+1)-sv;
    if(sw>0&&sh>0)ctx.drawImage(img,su,sv,sw,sh,su,sv,sw,sh);
    ctx.restore();
  }
}
// hair, eyes and mouth ride on the head as stiff stickers: hair bounces, eyes blink, mouth talks
// how each emotion reshapes the character's OWN eyes and mouth: [eye sx, eye sy, mouth sx, mouth sy, mouth tilt, one-eye wink]
const EMO={none:[1,1,1,1,0,0],happy:[1.02,.72,1.18,1.12,0,0],sad:[.96,.85,.9,-.8,0,0],wow:[1.15,1.25,.7,1.7,0,0],grr:[1.05,.55,.95,.55,0,0],sleepy:[1,.12,.85,.6,0,0],silly:[1,1,1.1,1.25,.18,1]};
function drawFaceParts(M,t){
  const fr1=FR(),L=S.layers,m=M[BI.head],ex=fr1?fr1.face||'none':S.face,E=EMO[ex]||EMO.none,chat1=fr1?!!fr1.chatter:S.chatter,fx=S.joints.head[0],fy=S.joints.head[1];
  ctx.save();ctx.translate(m[4],m[5]);ctx.rotate(m[6]);ctx.translate(-m[2],-m[3]);
  if(L[PK.hair]){ctx.save();ctx.translate(fx,fy);ctx.rotate(S.hair.a);ctx.translate(-fx,-fy);ctx.drawImage(L[PK.hair].c,S.ox,S.oy);ctx.restore()}
  const blob=(lay,b,sx,sy,rot)=>{const cx=S.ox+b.cx,cy=S.oy+b.cy,x=Math.max(0,b.x0-2),y=Math.max(0,b.y0-2),bw=Math.min(S.w,b.x1+3)-x,bh=Math.min(S.h,b.y1+3)-y;if(bw<=0||bh<=0)return;
    ctx.save();ctx.translate(cx,cy);if(rot)ctx.rotate(rot);ctx.scale(sx,sy);ctx.translate(-cx,-cy);ctx.drawImage(lay.c,x,y,bw,bh,S.ox+x,S.oy+y,bw,bh);ctx.restore()};
  if(L[PK.eyes]){const blink=ex!=='sleepy'&&(t%3.4)<.13,bl=L[PK.eyes].blobs,wink=E[5]?bl.reduce((a,b)=>b.cx>a.cx?b:a,bl[0]):null;
    for(const b of bl){const sy=blink||b===wink?.12:E[1];blob(L[PK.eyes],b,E[0],sy,0)}}
  if(L[PK.mouth]){const mo=chat1?Math.abs(.5+.5*Math.sin(t*16)*Math.sin(t*5.3)):0;
    for(const b of L[PK.mouth].blobs){const bw=b.x1-b.x0+1;if(mo>.05){ctx.fillStyle='#5A1020';ctx.beginPath();ctx.ellipse(S.ox+b.cx,S.oy+b.cy,Math.max(4,bw*.38),2+mo*Math.max(8,bw*.32),0,0,2*PI);ctx.fill()}
      blob(L[PK.mouth],b,E[2],E[3]*(1+mo*.5),E[4])}}
  ctx.restore();
}

/* ---------- magic moves ---------- */
function presetPose(name,t){
  const P=newPose(),R=S.rig,A=S.sideR,Bs=S.sideL;
  const wOf=i=>(BONES[i].pi>=0?wOf(BONES[i].pi):P.rot)+R.bones[i].lr+P.off[i];
  const setW=(n,ang)=>{const i=BI[n],pw=BONES[i].pi>=0?wOf(BONES[i].pi):P.rot;P.off[i]=normA(ang-pw-R.bones[i].lr)};
  const mixW=(n,ang,k)=>{const r=wOf(BI[n]);setW(n,r+normA(ang-r)*k)};
  const add=(n,v)=>P.off[BI[n]]+=v;
  // right-side helpers; the screen-left side is mirrored
  const sideAdd=(base,side,v)=>add(base+side,side===A?v:-v);
  const sideW=(base,side,ang)=>setW(base+side,side===A?ang:PI-ang);
  const sideMix=(base,side,ang,k)=>mixW(base+side,side===A?ang:PI-ang,k);
  const s=Math.sin;
  if(name==='wave'){P.ry=-3*Math.abs(s(t*4));add('head',.12*s(t*2));sideW('uarm',A,-.75);sideW('larm',A,-PI/2+.5*s(t*9))}
  if(name==='dance'){const b=t*4.2;P.ry=-Math.abs(s(b))*16;P.rot=.07*s(b);add('spine',.06*s(b));add('head',-.18*s(b));
    sideW('uarm',A,-.2-.9*(.5+.5*s(b)));sideAdd('larm',A,-.6*s(b*2));sideW('uarm',Bs,-.2-.9*(.5-.5*s(b)));sideAdd('larm',Bs,-.6*s(b*2));
    const kA=Math.max(0,s(b)),kB=Math.max(0,-s(b));sideAdd('uleg',A,-.15*kA);sideAdd('lleg',A,.3*kA);sideAdd('uleg',Bs,-.15*kB);sideAdd('lleg',Bs,.3*kB)}
  if(name==='jump'){const p=(t*1.3)%1,q=s(p*2*PI),air=Math.max(0,q),cr=Math.max(0,-q);P.ry=-air*110+cr*18;
    for(const sd of [A,Bs]){sideAdd('uleg',sd,-.45*cr);sideAdd('lleg',sd,.9*cr);sideMix('uarm',sd,-1.0,air)}add('head',-.1*air)}
  if(name==='walk'){const b=t*5,la=Math.max(0,s(b)),lb=Math.max(0,-s(b));P.ry=-5*Math.abs(s(b));P.rot=.03*s(b);
    sideAdd('uleg',A,-.3*la);sideAdd('lleg',A,.7*la);sideAdd('uleg',Bs,-.3*lb);sideAdd('lleg',Bs,.7*lb);
    sideAdd('uarm',A,.35*s(b));sideAdd('uarm',Bs,-.35*s(b));add('head',.05*s(b*2))}
  if(name==='wiggle'){for(let i=0;i<NB;i++)if(!/clav|pelv/.test(BONES[i].n))P.off[i]+=.18*s(t*6+i*.9);P.rot=.05*s(t*3);P.ry=-6*Math.abs(s(t*6))}
  if(name==='spin'){P.rot=normA(t*3);P.ry=-30-20*Math.abs(s(t*3))}
  return P;
}
const MOVES=[['wave','👋','Wave'],['dance','💃','Dance'],['jump','🦘','Jump'],['walk','🚶','March'],['wiggle','🤪','Wiggle'],['spin','🌀','Spin']];
const FACES=[['none','🫥','My face'],['happy','🙂','Happy'],['sad','😢','Sad'],['wow','😮','Wow'],['grr','😠','Grr'],['sleepy','😴','Sleepy'],['silly','😜','Silly'],['chatter','🗣️','Talk']];
const PLACES=[['plain','⬜','Paper'],['park','🌳','Park'],['sea','🏖️','Beach'],['space','🚀','Space'],['room','🏠','Room']];
const btns=(list,id)=>{$(id).innerHTML=list.map(([k,e,l])=>`<button class="btn" data-k="${k}"><span class="e">${e}</span>${l}</button>`).join('')};
btns(MOVES,'moves');btns(FACES,'faces');btns(PLACES,'places');

/* ---------- face ---------- */
function drawFace(f,t){
  const fr0=FR(),ex=fr0?(fr0.face||'none'):S.face,chat=fr0?!!fr0.chatter:S.chatter,ownMouth=S.layers&&S.layers[PK.mouth];if(S.layers&&(S.layers[PK.eyes]||S.layers[PK.mouth]))return;if(ex==='none'&&(!chat||ownMouth))return;
  const hi=BI.head,u=Math.max(16,S.rig.bones[hi].len*1.2),p=f.jp.head;
  const kind=ex==='none'?'happy':ex,ink='#2B2340',blink=(t%3.4)<.13;
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(f.wa[hi]+PI/2);ctx.lineCap='round';ctx.lineJoin='round';
  if(S.cover){ctx.fillStyle=S.skin;ctx.beginPath();ctx.ellipse(0,.08*u,.72*u,.62*u,0,0,2*PI);ctx.fill()}
  ctx.strokeStyle=ink;ctx.lineWidth=Math.max(2.5,u*.07);
  const ey=-.12*u,exo=.3*u,er=.15*u*(kind==='wow'?1.3:1);
  const eye=(x,closed)=>{if(closed||(blink&&kind!=='wow')){ctx.beginPath();ctx.arc(x,ey,er*.8,.15*PI,.85*PI);ctx.stroke();return}
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,ey,er,0,2*PI);ctx.fill();ctx.stroke();
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x+er*.15,ey+er*.1,er*.55,0,2*PI);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+er*.3,ey-er*.15,er*.18,0,2*PI);ctx.fill()};
  const line=(a,b,c,d)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()};
  const sleepy=kind==='sleepy';
  eye(-exo,sleepy||kind==='silly');eye(exo,sleepy);
  if(kind==='sad'){line(-.48*u,-.3*u,-.16*u,-.42*u);line(.48*u,-.3*u,.16*u,-.42*u)}
  if(kind==='grr'){line(-.48*u,-.44*u,-.14*u,-.3*u);line(.48*u,-.44*u,.14*u,-.3*u)}
  if(kind==='wow'){ctx.beginPath();ctx.arc(-exo,ey-.12*u,er*1.2,1.2*PI,1.8*PI);ctx.stroke();ctx.beginPath();ctx.arc(exo,ey-.12*u,er*1.2,1.2*PI,1.8*PI);ctx.stroke()}
  ctx.fillStyle='rgba(255,105,140,.35)';[-1,1].forEach(sg=>{ctx.beginPath();ctx.arc(sg*.45*u,.12*u,.1*u,0,2*PI);ctx.fill()});
  ctx.fillStyle='#B3261E';
  if(chat){const m=.5+.5*Math.sin(t*16)*Math.sin(t*5.3);ctx.beginPath();ctx.ellipse(0,.32*u,.18*u,.04*u+.18*u*Math.abs(m),0,0,2*PI);ctx.fill();ctx.stroke()}
  else if(kind==='happy'||kind==='silly'){ctx.beginPath();ctx.arc(0,.2*u,.24*u,.1*PI,.9*PI);ctx.closePath();ctx.fill();ctx.stroke();
    if(kind==='silly'){ctx.fillStyle='#FF8FA3';ctx.beginPath();ctx.ellipse(.06*u,.48*u,.09*u,.12*u,0,0,2*PI);ctx.fill();ctx.stroke()}}
  else if(kind==='sad'){ctx.beginPath();ctx.arc(0,.5*u,.2*u,1.15*PI,1.85*PI);ctx.stroke();ctx.fillStyle='#4CC9F0';const ty=(t*.6%1)*.4*u;ctx.beginPath();ctx.arc(exo,ey+er+.06*u+ty,.06*u,0,2*PI);ctx.fill()}
  else if(kind==='wow'){ctx.beginPath();ctx.ellipse(0,.32*u,.12*u,.16*u,0,0,2*PI);ctx.fill();ctx.stroke()}
  else if(kind==='grr'){ctx.fillStyle='#fff';ctx.beginPath();ctx.rect(-.22*u,.24*u,.44*u,.14*u);ctx.fill();ctx.stroke();for(let i=-1;i<=1;i++)line(i*.11*u,.24*u,i*.11*u,.38*u)}
  else if(sleepy){ctx.beginPath();ctx.arc(0,.32*u,.06*u,0,2*PI);ctx.stroke();ctx.fillStyle=ink;ctx.font=`800 ${.32*u}px "Baloo 2",sans-serif`;
    for(let i=0;i<2;i++){const ph=(t*.7+i*.5)%1;ctx.globalAlpha=1-ph;ctx.fillText('z',.6*u+ph*.3*u,-.5*u-ph*.6*u)}ctx.globalAlpha=1}
  ctx.restore();
}

/* ---------- drawing ---------- */
function drawRig(jp,small){
  ctx.lineCap='round';
  for(const b of BONES){const a=jp[b.a],c=jp[b.b];ctx.strokeStyle='#2B2340';ctx.lineWidth=small?8:11;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=small?3.5:6;ctx.stroke()}
  for(const j of JOINTS){if(small&&MINOR[j])continue;const p=jp[j],r=MINOR[j]?(small?9:12):(small?14:18);ctx.fillStyle=JC[j];ctx.strokeStyle='#2B2340';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p[0],p[1],r,0,2*PI);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p[0],p[1],r*.32,0,2*PI);ctx.fill()}
}
function currentPose(t){
  if(S.play==='preset')return presetPose(S.preset,(t-S.t0)*S.speed);
  if(S.play==='mocap'&&S.moc)return mocPose(S.moc,(t-S.t0)*S.speed);
  if(S.play==='frames'&&S.keys.length){const n=S.keys.length,N=Math.max(n,CH&&CH.N||0),x=Math.max(0,(t-S.t0)*S.fps),g=Math.floor(x)%N,i=Math.min(g,n-1);if(i!==S.keyIdx){S.keyIdx=i;if(!(CH&&CH.other))markPlaying(i)}
    const fr=S.keys[i];if(S.smooth&&n>1&&i<n-1&&g===i){const u=x-Math.floor(x),K_=S.keys;return curvePose(K_[Math.max(0,i-1)].pose,fr.pose,K_[i+1].pose,K_[Math.min(n-1,i+2)].pose,u)}return fr.pose}
  return S.pose;
}
// smooth curve through the frames: keeps moving through each frame (no stop-start), never overshoots
function herm(v0,v1,v2,v3,u){const d1=v2-v1;if(Math.abs(d1)<1e-9)return v1;let m1=(v2-v0)/2,m2=(v3-v1)/2;
  if(m1*d1<=0)m1=0;if(m2*d1<=0)m2=0;const a=m1/d1,b=m2/d1,h=a*a+b*b;if(h>9){const t=3/Math.sqrt(h);m1*=t;m2*=t}
  const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*v1+(u3-2*u2+u)*m1+(-2*u3+3*u2)*v2+(u3-u2)*m2}
function hermA(a0,a1,a2,a3,u){const b0=a1+normA(a0-a1),b2=a1+normA(a2-a1),b3=b2+normA(a3-a2);return herm(b0,a1,b2,b3,u)}
function curvePose(p0,p1,p2,p3,u){const g=(p,k,d=0)=>p[k]??d,A=p=>p.ank||[0,0],f1=p1.flip??1,f2=p2.flip??1;
  return{off:p1.off.map((v,i)=>hermA(p0.off[i],v,p2.off[i],p3.off[i],u)),rx:herm(g(p0,'rx'),g(p1,'rx'),g(p2,'rx'),g(p3,'rx'),u),ry:herm(g(p0,'ry'),g(p1,'ry'),g(p2,'ry'),g(p3,'ry'),u),
    rot:hermA(g(p0,'rot'),g(p1,'rot'),g(p2,'rot'),g(p3,'rot'),u),flip:f1+(f2-f1)*u,prof:u<.5?p1.prof||0:p2.prof||0,
    ank:[0,1,2,3].map(j=>hermA(A(p0)[j]||0,A(p1)[j]||0,A(p2)[j]||0,A(p3)[j]||0,u)),yaw:herm(g(p0,'yaw'),g(p1,'yaw'),g(p2,'yaw'),g(p3,'yaw'),u),turn:hermA(g(p0,'turn'),g(p1,'turn'),g(p2,'turn'),g(p3,'turn'),u),pt:(()=>{const o={};for(const k of PTK){const f=q=>(q.pt||{})[k]||0;o[k]=herm(f(p0),f(p1),f(p2),f(p3),u)}return o})()}}
let lastF=null;
function mirJ(jp,P){const fl=P.flip??1;if(fl>=0)return jp;const hx=jp.hip[0],o={};for(const k in jp)o[k]=[hx-(jp[k][0]-hx),jp[k][1]];return o}
function drawScene(P,fr,t,alpha){const pd=propDyn();try{return drawScene0(P,fr,t,alpha)}finally{propUndo(pd)}}
function drawScene0(P,fr,t,alpha){const f=fk(P),M=boneMats(f);S.renderFr=fr||null;S.dp=P;ctx.save();if(alpha)ctx.globalAlpha=alpha;
  const fl=P.flip??1;if(fl!==1){const hx=f.jp.hip[0];ctx.translate(hx,0);ctx.scale(Math.sign(fl||1)*Math.max(.04,Math.abs(fl)),1);ctx.translate(-hx,0)}
  if(S.rig.kit)drawKitTurn(P,M,t);else{S._P=P;for(const pc of S.rig.pieces)skinPiece(pc,M);for(const pc of S.rig.pieces)drawPiece(pc);drawFaceParts(M,t);drawFace(f,t);drawBoneProps(M);drawEndHandles()}
  ctx.restore();S.renderFr=null;S.dp=null;return f}
function render(now){if(!S.frozen)draw(now);requestAnimationFrame(render)}
function draw(now){
  const t=now/1000;if(CH)chTick(t);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  let cam=0;if(FMT.follow&&S.step>=4&&S.rig){const P0=currentPose(t),hx=fk(P0).jp.hip[0];cam=Math.max(BGX.ox,Math.min(BGX.ox+1000*BGX.s-LW,hx-LW/2))}
  S.cam=cam;if(viewOn()&&(V.z<1||V.y<0||V.x<0)){ctx.fillStyle='#E9E1F7';ctx.fillRect(0,0,LW,LH)}vT();if(CH)camApply(t);
  if(S.snapClean){ctx.fillStyle='#fff';ctx.fillRect(-10,-10,LW+20,LH+20);drawKit(null,now/1000);return}
  drawBG();if(CH)drawStageProps(false,t);
  const shadow=(x,sc)=>{ctx.fillStyle='rgba(43,35,64,.15)';ctx.beginPath();ctx.ellipse(x,(S.step>=4&&S.groundY||GROUND)+6,(S.mode==='kit'?260:S.w)*.33*sc,12*sc,0,0,2*PI);ctx.fill()};
  if(S.mode==='kit'&&S.step===3&&S.testing&&S.rig&&S.rig.kit){const P=presetPose('wiggle',(t-S.t0)*.8),f=fk(P);shadow(f.jp.hip[0],1);drawKit(boneMats(f),t);drawRig(f.jp,true)}
  else if(S.mode==='kit'&&S.step<4){shadow(LW/2,1);if(S.step===2&&!K.blast&&K.guide!==false)drawZones(t);if(S.step===3)ctx.globalAlpha=.75;drawKit(null,t);ctx.globalAlpha=1;if(S.step===2)drawGroupSel();if(K.pivots||S.step===3){drawRig(K.joints,false);if(S.step===3&&K.sel){const b=BONES[BI[K.st[K.sel].bone||KS[K.sel].bone]],A=K.joints[b.a],B=K.joints[b.b];ctx.strokeStyle='#9B5DE5';ctx.lineWidth=12;ctx.lineCap='round';ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke();ctx.globalAlpha=1}}}
  else if(!S.src&&S.mode!=='kit'){ctx.save();ctx.translate(LW/2-500,LH/2-360);ctx.setLineDash([18,14]);ctx.strokeStyle='#2B2340';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(300,170,400,380,40);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.roundRect(305,175,390,370,36);ctx.fill();
    ctx.fillStyle='#2B2340';ctx.textAlign='center';ctx.font='110px sans-serif';ctx.fillText('🖍️',500,360+Math.sin(t*3)*8);
    ctx.font='800 34px "Baloo 2",sans-serif';ctx.fillText('Drop a drawing here',500,450);ctx.font='600 22px "Baloo 2",sans-serif';ctx.fillText('or tap a button on the right',500,490);ctx.textAlign='left';ctx.restore()}
  else if(S.step<3){shadow(S.ox+S.w/2,1);
    ctx.drawImage(S.src,S.ox,S.oy);if(S.step===2){ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(0,0,LW,LH);drawRig(S.joints,false)}}
  else if(S.step===3){shadow(S.ox+S.w/2,1);
    if(S.pop&&S.layers){const L=S.layers,amp=26*(.5+.5*Math.sin(t*3)),b=L[PK.body]||{cx:S.w/2,cy:S.h/2},hd=L[PK.head]||b;
      const off=(l,ref)=>{const dx=l.cx-ref.cx,dy=l.cy-ref.cy,n=Math.hypot(dx,dy);return n<1?[0,0]:[dx/n*amp,dy/n*amp]},ho=off(hd,b);
      PARTS.map((p,i)=>i).filter(i=>i&&L[i]).sort((a,c)=>PARTS[a].z-PARTS[c].z).forEach(i=>{
        const o=PARTS[i].rigid?[ho[0]+off(L[i],hd)[0]*.7,ho[1]+off(L[i],hd)[1]*.7-amp*.25]:i===PK.head?ho:off(L[i],b);
        ctx.drawImage(L[i].c,S.ox+o[0],S.oy+o[1])})}
    else{ctx.drawImage(S.src,S.ox,S.oy);ctx.drawImage(S.ovl,S.ox,S.oy);if(S.cutLabels!==false)drawCutLabels()}
    if(S.cutPath){const P=S.cutPath.path;if(P.length>1){ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.setLineDash([]);const go=()=>{ctx.beginPath();P.forEach(([x,y],i)=>i?ctx.lineTo(S.ox+x,S.oy+y):ctx.moveTo(S.ox+x,S.oy+y));if(S.cutPath.cut==='lasso')ctx.closePath()};go();ctx.lineWidth=5;ctx.stroke();go();ctx.lineWidth=2.5;ctx.strokeStyle=PARTS[S.cur].col;ctx.setLineDash([8,5]);ctx.stroke();ctx.restore()}}
    if(S.hover&&S.tool==='brush'&&!S.pop){ctx.strokeStyle='#2B2340';ctx.lineWidth=2.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(S.hover[0],S.hover[1],S.brush,0,2*PI);ctx.stroke();ctx.setLineDash([])}}
  else{
    if(S.thumbFor!=null){S.thumbQ.push(S.thumbFor);S.thumbFor=null}
    if(S.thumbQ.length&&!S.play&&S.step===4){const i=S.thumbQ.shift(),fr=S.keys[i];if(fr){ctx.setTransform(dpr,0,0,dpr,-S.cam*dpr,0);drawBG(i);drawScene(fr.pose,fr,t);fr.img=thumb();S.keysDirty=true;ctx.setTransform(dpr,0,0,dpr,0,0);if(viewOn()&&V.z!==1){ctx.fillStyle='#E9E1F7';ctx.fillRect(0,0,LW,LH)}vT();if(CH)camApply(t);drawBG()}}
    else if(!S.play&&S.step===4&&chThumbOther(t)){ctx.setTransform(dpr,0,0,dpr,0,0);if(viewOn()&&V.z!==1){ctx.fillStyle='#E9E1F7';ctx.fillRect(0,0,LW,LH)}vT();if(CH)camApply(t);drawBG()}
    if((S.keysDirty||CH.thumbDirty)&&!S.thumbQ.length){S.keysDirty=false;CH.thumbDirty=false;renderKeys()}
    if(fxOn())lastF=drawCast(t)||lastF;else{chDrawOthers(t,-1);ctx.save();chPlace(chA());
    const P=currentPose(t),f0=fk(P);
    if(!S.rig.kit){const Hh=S.hair,hw=f0.wa[BI.head],hx=f0.jp.hip[0],hy=f0.jp.hip[1];
      if(Hh.ph!==null){Hh.v+=-normA(hw-Hh.ph)*.5-(hx-Hh.px)*.004+(hy-Hh.py)*.002-Hh.a*.12;Hh.v*=.86;Hh.a=Math.max(-.35,Math.min(.35,Hh.a+Hh.v))}Hh.ph=hw;Hh.px=hx;Hh.py=hy}
    shadow(f0.jp.hip[0],Math.max(.4,1-Math.max(0,-P.ry)/180));
    if(S.onion&&!S.play&&S.fi>0&&S.keys[S.fi-1])drawScene(S.keys[S.fi-1].pose,S.keys[S.fi-1],t,.28);
    const f=drawScene(P,null,t);lastF=f;
    if(S.dots&&!S.play&&!S.movieRec)drawRig(mirJ(f.jp,P),true);
    if(drag&&S.readout)drawReadout();
    ctx.restore();chDrawOthers(t,1);drawStageProps(true,t);}
    if(S.movieRec&&!S.frozen){ctx.fillStyle='#FF3B30';ctx.beginPath();ctx.arc(30,30,10+2*Math.sin(t*8),0,2*PI);ctx.fill()}
  }
}

/* ---------- keys / timeline ---------- */
function thumb(){const c=document.createElement('canvas'),tw=LW>LH?148:72,th=Math.round(tw*LH/LW);c.width=tw;c.height=th;c.getContext('2d').drawImage(cv,0,0,tw,th);return c.toDataURL('image/jpeg',.6)}
Object.assign(S,{fi:-1,fps:6,onion:true,smooth:false,thumbFor:null,thumbQ:[],renderFr:null,keyIdx:-1});
const snapSw=()=>S.mode==='kit'?Object.fromEntries(KSLOTS.map(x=>[x.k,K.st[x.k].act])):null;
const mkFrame=()=>({pose:clonePose(S.pose),sw:snapSw(),face:S.face,chatter:S.chatter,img:'',vis:null});
const FR=()=>S.renderFr||(S.play==='frames'?S.keys[S.keyIdx]:null);
function addFrame(){if(S.keys.length>=1500){toast('The film strip is full! 🎞️');return}stopPlay();const at=S.fi>=0?S.fi+1:S.keys.length;S.keys.splice(at,0,mkFrame());S.fi=at;S.thumbFor=at;renderKeys();syncUI()}
function selectFrame(i){const fr=S.keys[i];if(!fr)return;if(S.play)stopPlay();S.fi=i;S.pose=clonePose(fr.pose);S.face=fr.face||'none';S.chatter=!!fr.chatter;
  if(fr.sw)KSLOTS.forEach(x=>{if(fr.sw[x.k]!=null)K.st[x.k].act=fr.sw[x.k]});renderTree();renderKeys();syncUI()}
function onEdit(thumbNow){if(S.step!==4||S.play||S.fi<0||!S.keys[S.fi])return;const fr=S.keys[S.fi];fr.pose=clonePose(S.pose);fr.sw=snapSw();fr.face=S.face;fr.chatter=S.chatter;fr.vis=null;if(thumbNow)S.thumbFor=S.fi}
function renderKeys(){
  const el=$('frames');const many=!!(CH&&(document.body.classList.contains('hasdock')||CH.list.length>1||(S.vfx&&S.vfx.length)||S.bgs.length>1));finfoUpd();el.classList.toggle('multi',many);if(many){renderRows(el);return}
  if(!S.keys.length){el.innerHTML='<span class="empty">No frames yet. Tap ➕ Frame, then move your buddy.</span>';return}
  el.innerHTML=S.keys.map((k,i)=>`<div class="frame${i===S.fi?' cur':''}" data-i="${i}">${k.img?`<img alt="" src="${k.img}">`:''}<span class="n">${i+1}</span></div>`).join('');
  const c=el.querySelector('.cur');if(c)el.scrollLeft=c.offsetLeft-el.clientWidth/2+40;
}
const markPlaying=i=>document.querySelectorAll('#frames .frame').forEach(f=>f.classList.toggle('playing',+f.dataset.i===i&&(f.dataset.c==null||!CH||+f.dataset.c===CH.cur)));
$('frames').addEventListener('click',e=>{const l=e.target.closest('.tlab[data-c]');if(l){chSwitch(+l.dataset.c);return}const sc=e.target.closest('.scell');if(sc){if(S.keys.length)selectFrame(Math.min(+sc.dataset.g,S.keys.length-1));return}const f=e.target.closest('.frame');if(!f)return;if(f.dataset.c!=null&&+f.dataset.c!==CH.cur)chSwitch(+f.dataset.c,+f.dataset.i);else selectFrame(+f.dataset.i)});
$('fLeft').onclick=()=>{const i=S.fi;if(i>0){[S.keys[i-1],S.keys[i]]=[S.keys[i],S.keys[i-1]];S.fi--;renderKeys()}};
$('fRight').onclick=()=>{const i=S.fi;if(i>=0&&i<S.keys.length-1){[S.keys[i+1],S.keys[i]]=[S.keys[i],S.keys[i+1]];S.fi++;renderKeys()}};
$('fDup').onclick=()=>{if(S.fi<0){addFrame();return}const c=S.keys[S.fi];S.keys.splice(S.fi+1,0,{...c,pose:clonePose(c.pose),sw:c.sw&&{...c.sw}});S.fi++;renderKeys()};
$('fDel').onclick=()=>{if(S.fi<0)return;S.keys.splice(S.fi,1);S.fi=Math.min(S.fi,S.keys.length-1);if(S.fi>=0)selectFrame(S.fi);else renderKeys()};
$('addFrameBtn').onclick=()=>{addFrame();toast(`➕ Frame ${S.fi+1}: now move your buddy`)};
$('onionBtn').onclick=()=>{S.onion=!S.onion;syncUI()};
$('autoNextBtn').onclick=()=>{S.autoNext=!S.autoNext;if(S.autoNext&&S.fi<0)addFrame();syncUI();toast(S.autoNext?'🔁 Each move you finish makes a new frame':'🔁 Auto frame off')};
$('turnBtn').onclick=()=>{S.turn=!S.turn;syncUI()};
$('movieBtn').onclick=()=>makeMovie();
$('smoothBtn').onclick=()=>{S.smooth=!S.smooth;syncUI()};
$('fps').oninput=e=>{S.fps=+e.target.value;$('fpsVal').textContent=S.fps+' fps'};
function bakeFrames(list){if(!list.length)return;stopPlay();const at=S.fi>=0?S.fi+1:S.keys.length;S.keys.splice(at,0,...list);S.fi=at;
  for(let i=0;i<list.length;i++)S.thumbQ.push(at+i);selectFrame(at);toast(`📥 Added ${list.length} frames`)}
$('bakeBtn').onclick=()=>{if(S.play==='mocap'&&S.moc){const m=S.moc,dur=m.frames.length/m.fps/S.speed,n=Math.min(180,Math.max(4,Math.round(dur*S.fps))),out=[];for(let i=0;i<n;i++){const fr=mkFrame();fr.pose=mocPose(m,i/S.fps*S.speed);out.push(fr)}bakeFrames(out);return}
  if(S.play!=='preset'){toast('Tap a Real move or Magic move first, then put it into frames');return}const name=S.preset,n=Math.max(4,Math.round(2*S.fps)),out=[];
  for(let i=0;i<n;i++){const fr=mkFrame();fr.pose=presetPose(name,i/S.fps*S.speed);out.push(fr)}bakeFrames(out)};
$('sayBakeBtn').onclick=()=>{const txt=$('sayTxt').value.trim()||'Hello friends!';const seq=textVis(txt),out=seq.map(v=>{const fr=mkFrame();fr.vis=v;fr.chatter=false;return fr});
  S.fps=12;$('fps').value=12;$('fpsVal').textContent='12 fps';bakeFrames(out)};
function stopPlay(){const was=S.play;S.play=null;S.preset=null;S.moc=null;markPlaying(-1);if(was==='frames'&&S.keys[S.fi])selectFrame(S.fi);syncUI()}
function stopRec(){}
function syncUI(){try{syncYaw()}catch(e){}
  try{if(S.step>=5)renderFX();if(S.step===7)renderVFX()}catch(e){}$('playBtn').innerHTML=S.play==='frames'?'<span class="e">⏹️</span>Stop':'<span class="e">▶️</span>Play';
  $('playBtn').classList.toggle('on',S.play==='frames');$('autoNextBtn').classList.toggle('on',!!S.autoNext);$('turnBtn').innerHTML=S.turn?'<span class="e">🔄</span>Turn':'<span class="e">🎯</span>Reach';$('testBtn').classList.toggle('on',!!S.testing);
  document.querySelectorAll('#mocap .btn').forEach(b=>b.classList.toggle('on',S.play==='mocap'&&S.moc===MOTIONS[+b.dataset.m]));$('onionBtn').classList.toggle('on',S.onion);$('smoothBtn').classList.toggle('on',S.smooth);
  document.querySelectorAll('#moves .btn').forEach(b=>b.classList.toggle('on',S.play==='preset'&&S.preset===b.dataset.k));
  document.querySelectorAll('#faces .btn').forEach(b=>b.classList.toggle('on',b.dataset.k==='chatter'?S.chatter:S.face===b.dataset.k));
  document.querySelectorAll('#places .btn').forEach(b=>b.classList.toggle('on',curScene().bg===b.dataset.k));
  const h=$('hint');
  document.querySelectorAll('#tools [data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===S.tool));$('popBtn').classList.toggle('on',S.pop);$('brushRow').classList.toggle('hidden',S.tool!=='brush');
  if(S.step===3&&S.part)renderChips();cv.style.cursor=S.step===3?'crosshair':'grab';
  $('pivBtn').classList.toggle('on',K.pivots);$('blastBtn').classList.toggle('on',!!K.blast);$('multiBtn').classList.toggle('on',!!K.multi);$('groupBtn').disabled=!(K.msel&&K.msel.length>=2);$('ungroupBtn').disabled=!K.selG;$('snapBtn2').classList.toggle('on',!!K.snap);$('guideBtn').classList.toggle('on',K.guide!==false);
  h.textContent=S.mode==='kit'&&S.step===3?(K.tap?tapHint():S.aiSkel?'🤖 Claude is finding the joints…':S.testing?'🤸 Testing the bends…':'🦴 Drag each dot onto a joint'):S.mode==='kit'&&S.step===2?(K.multi?'☑️ Tap parts to pick them, then 🔗 Group':K.selG?'🔗 Group picked: drag, ⤡ resize, ↻ turn':K.blast?'💥 Blast! Every part on its own':K.pick?'👆 Tap where this part goes':'🧩 Drag parts from the library onto the body'):S.step===1?'👋 Pick a picture to start!':S.step===2?'Drag the dots onto your buddy!':S.step===3?(S.pop?'💥 Pop! Here are all the pieces':S.tool==='wand'?'🪄 Pick a piece, then tap your buddy':'🖌️ Pick a piece, then paint your buddy'):S.filming?'🎬 Filming…':S.play?'🎬 Showtime!':S.fi>=0?`🎞️ Frame ${S.fi+1}: drag dots or parts to pose`:'Tap ➕ Frame, then drag the dots';
}

/* ---------- steps ---------- */
function goStep(n){
  const kit=S.mode==='kit';if(n!==3&&K.tap){K.tap=null;syncTap()}
  if(n>1&&!S.src&&!kit)return;
  if(kit&&n>=3&&!(K.st.torso.items.length||K.st.head.items.length)){toast('Add a body or a head picture first 🙂');n=2}
  if(kit)S.joints=K.joints;
  if(S.joints){S.sideR=S.joints.handR[0]>=S.joints.handL[0]?'R':'L';S.sideL=S.sideR==='R'?'L':'R'}
  if(!kit&&n>=3&&(!S.part||S.partFor!==S.jver)){const found=autoCut();if(n===3)toast(found?'✂️ I cut your buddy into pieces! Found the face too ✨':'✂️ I cut your buddy into pieces!')}
  if(!kit&&n===3){buildOverlay();if(S.pop)buildLayers()}
  if(n>=4)kit?buildKitRig():buildRig();
  if(n<4||n!==S.step){stopPlay();stopRec()}
  S.step=n;
  const show={p1:n===1,p2:n===2&&!kit,p2k:n===2&&kit,p3:n===3&&!kit,p3k:n===3&&kit,p4:n===4,p5:n===5,p6:n===6,p7:n===7,p8:n===8};if(kit&&n===3&&(!K.jman||K.partsDirty&&!K.jedit)){fitSkeleton();K.partsDirty=false}if(kit&&n===3)renderRig();S.testing=false;
  for(const id in show)$(id).classList.toggle('hidden',!show[id]);
  const tree=kit&&n>=2;$('tree').classList.toggle('hidden',!tree);$('main').classList.toggle('kit',tree);
  $('kitPlay').classList.toggle('hidden',!kit);$('coverRow').classList.toggle('hidden',kit);
  const lab={2:kit?'2 · Parts 🧩':'2 · Dots 🦴',3:kit?'3 · Skeleton 🦴':'3 · Cut ✂️',4:'4 · Animate 🎬',5:'5 · Lights 💡',6:'6 · Camera 🎥',7:'7 · VFX ✨',8:'8 · Props 🎒'};
  document.querySelectorAll('.pill').forEach(p=>{const k=+p.dataset.step;if(lab[k])p.innerHTML=pillHTML(lab[k]);p.classList.toggle('on',k===n);p.disabled=k>1&&!S.src&&!kit||k>4&&!kit&&!(S.rig||S.keys.length);p.classList.toggle('hidden',false)});
  if(n===4)renderKeys();
  if(kit){renderTree();updateSel();renderAnat();if(n===4){renderKitPlay();renderPickers();renderScenes();renderTV();renderHV();renderM3()}}$('sceneCard').classList.toggle('hidden',!(kit&&n===4));
  {const kit2=S.mode==='kit';document.body.classList.toggle('hasdock',n>=4);if(window.stepDock)stepDock(n);if(kit2&&n!==S._lastStep){if(n>=4)setLib(false);else if(n===2||n===3)setLib(true)}S._lastStep=n;if(n>=4)renderKeys();syncRail();}
  if(CH){renderChars();if(n===4)renderBgScenes();if(n>=5)renderFX();if(n===7)renderVFX();if(n===8)renderProps()}syncUI();
}
function buildKitRig(){
  const J=K.joints;S.joints=J;
  const bones=BONES.map(b=>({len:Math.max(4,dist(J[b.a],J[b.b])),wr:Math.atan2(J[b.b][1]-J[b.a][1],J[b.b][0]-J[b.a][0])}));
  bones.forEach((b,i)=>b.lr=b.wr-(BONES[i].pi>=0?bones[BONES[i].pi].wr:0));
  S.rig={bones,pieces:[],restS:BONES.map(b=>J[b.a]),kit:true};
  let g=Math.max(J.footL[1],J.footR[1]);for(const k of ['shoeL','shoeR','llegL','llegR']){const o=K.st[k],im=kitImgOf(k);if(im)g=Math.max(g,o.y+im.height*o.s/2-4)}
  S.groundY=g;S.hair={a:0,v:0,ph:null,px:null,py:null};if(!S.pose)S.pose=newPose();
}
document.querySelectorAll('.pill[data-step]').forEach(p=>p.addEventListener('click',()=>goStep(+p.dataset.step)));
function useImage(im){S.mode='draw';S.srcOrig=im;S.pose=newPose();S.keys=[];S.face='none';S.chatter=false;S.part=null;S.pop=false;processImage();goStep(2);if($('cutBg').checked&&!seeThrough(im))aiCutPicture(im)}
function seeThrough(im){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,32,32);const d=g.getImageData(0,0,32,32).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<200)n++;return n>20}
async function aiCutPicture(im){const IW=im.naturalWidth||im.width,IH=im.naturalHeight||im.height,sc=Math.min(1,1400/Math.max(IW,IH)),W=Math.round(IW*sc),H=Math.round(IH*sc);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);
  toast('✂️ AI is cutting out your buddy…');S.aiCut=true;syncUI();
  try{const A=await u2mask(c,W,H);if(S.srcOrig!==im||S.mode!=='draw')return;const id=g.getImageData(0,0,W,H);
    let keep=0;for(let i=0;i<W*H;i++){const a=A[i]<.15?0:A[i]>.6?1:(A[i]-.15)/.45;id.data[i*4+3]=Math.round(id.data[i*4+3]*a);if(a>.5)keep++}
    if(keep<W*H*.02)return;g.putImageData(id,0,0);S.srcOrig=c;S.preCut=true;try{processImage()}finally{S.preCut=false}S.part=null;S.layers=null;
    toast('✂️ Cut out by AI!')}
  catch(e){console.warn('cut',e)}finally{S.aiCut=false;syncUI()}}
function loadFile(file){if(!file||!file.type.startsWith('image/')){toast('That is not a picture 🙈');return}
  const im=new Image();im.onload=()=>useImage(im);im.onerror=()=>toast('Hmm, I could not open that picture');im.src=URL.createObjectURL(file)}
$('pickBtn').onclick=()=>$('file').click();
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
$('stagewrap').addEventListener('dragover',e=>e.preventDefault());
$('stagewrap').addEventListener('dragover',e=>{if(S.mode==='kit'&&S.step===2){const m=toL(e);K.hoverZone=zoneAt(m)}});
$('stagewrap').addEventListener('dragleave',()=>{K.hoverZone=null});
$('stagewrap').addEventListener('drop',e=>{e.preventDefault();K.hoverZone=null;const tx=e.dataTransfer.getData('text/plain');
  if(tx&&S.mode==='kit'){const m=toL(e);if(S.step!==2)goStep(2);if(tx.startsWith('v:')){const [,k,i]=tx.split(':');dropAt(k,+i,m)}else if(tx[0]==='f'){const f=K.files.find(x=>x.id===+tx.slice(1)),z=zoneAt(m);if(f&&z){let o=K.st[z],i=o.items.findIndex(it=>it.f===f);if(i<0){assignTo(f,z);i=o.items.length-1}dropAt(z,i,m)}else toast('Drop it nearer the body outline')}return}
  const fl=[...e.dataTransfer.files];if(S.mode==='kit'||fl.length>1||fl.some(f=>/\.zip$/i.test(f.name)))ingest(fl);else loadFile(fl[0])});
$('sampleBtn').onclick=()=>useImage(sampleBuddy());
$('cutBg').onchange=()=>{if(S.srcOrig){S.part=null;processImage();if(S.step>1)goStep(2)}};
$('guessBtn').onclick=async()=>{guessJoints();if(!await aiJoints())toast('✨ New guess!')};
$('readyBtn').onclick=()=>goStep(3);
$('cutDoneBtn').onclick=()=>goStep(4);
$('chipsFace').onclick=$('chipsBody').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;S.cur=+b.dataset.p;if(S.pop){S.pop=false}buildOverlay();syncUI()};
$('tools').onclick=e=>{const b=e.target.closest('[data-tool]');if(!b)return;S.tool=b.dataset.tool;S.pop=false;syncUI()};
$('undoBtn').onclick=cutUndo;$('redoBtn').onclick=cutRedo;
document.addEventListener('keydown',e=>{if(S.mode!=='draw'||S.step!==3||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();if(mod&&k==='z'&&!e.shiftKey){e.preventDefault();cutUndo()}else if(mod&&(k==='y'||k==='z'&&e.shiftKey)){e.preventDefault();cutRedo()}});
$('popBtn').onclick=()=>{S.pop=!S.pop;if(S.pop)buildLayers();syncUI()};
$('autoBtn').onclick=()=>{pushUndo();const u=S.undo;const found=autoCut();S.undo=u;buildOverlay();if(S.pop)buildLayers();toast(found?'✨ Cut again, face found!':'✨ Cut again!')};
$('brush').oninput=e=>S.brush=+e.target.value;
$('playBtn').onclick=()=>{if(S.play==='frames'){stopPlay();return}
  if(S.keys.length<2){toast(S.keys.length?'Add one more frame ➕':'Add 2 frames first, or put a Magic move into frames');return}
  S.play='frames';S.preset=null;S.t0=performance.now()/1000;S.keyIdx=-1;syncUI()};
$('resetBtn').onclick=()=>{if(S.play)stopPlay();S.pose=newPose();onEdit(true)};
$('clearBtn').onclick=()=>{stopPlay();S.keys=[];S.fi=-1;renderKeys();syncUI()};
$('speed').oninput=e=>S.speed=+e.target.value;
$('moves').onclick=e=>{const b=e.target.closest('.btn');if(!b)return;stopRec();
  if(S.play==='preset'&&S.preset===b.dataset.k){stopPlay();return}S.play='preset';S.preset=b.dataset.k;S.t0=performance.now()/1000;syncUI()};
$('faces').onclick=e=>{const b=e.target.closest('.btn');if(!b)return;if(b.dataset.k==='chatter')S.chatter=!S.chatter;else{S.face=b.dataset.k;if(S.mode==='kit')applyExpr(S.face)}onEdit(true);syncUI()};
$('places').onclick=e=>{const b=e.target.closest('.btn');if(!b)return;curScene().bg=b.dataset.k;S.bg=S.bgs[0].bg;bgThumbs();renderBgScenes();syncUI()};
$('cover').onchange=e=>S.cover=e.target.checked;
$('dots').onchange=e=>S.dots=e.target.checked;

/* ---------- pointer ---------- */
let drag=null;
const toL=e=>{const r=cv.getBoundingClientRect(),v=viewOn()?V:{z:1,x:0,y:0};let x=(e.clientX-r.left)*LW/r.width/v.z+v.x+(S.cam||0),y=(e.clientY-r.top)*LH/r.height/v.z+v.y;if(S.step===4&&S.mode==='kit'&&CH){const p=chA().place||{x:0,s:1};x=(x-LW/2-p.x)/p.s+LW/2;y=(y-GROUND)/p.s+GROUND}return[x,y]};
function nearest(jp,m,rad,skipMinor){let best=null,bd=rad;for(const j of JOINTS){if(skipMinor&&MINOR[j])continue;const d=dist(jp[j],m);if(d<bd){bd=d;best=j}}return best}
cv.addEventListener('pointerdown',e=>{
  if(!S.src&&S.mode!=='kit'){$('file').click();return}
  const m=toL(e);
  if(S.step===2&&S.mode!=='kit'){const j=nearest(S.joints,m,40);if(j)drag={j,dx:S.joints[j][0]-m[0],dy:S.joints[j][1]-m[1]}}
  else if(S.mode==='kit'&&S.step===3&&K.tap){tapPlace(m)}
  else if(S.mode==='kit'&&S.step===3){S.testing=false;const j=nearest(K.joints,m,30);if(j){drag={kj:j,dx:K.joints[j][0]-m[0],dy:K.joints[j][1]-m[1]};K.jedit=true}else{K.sel=slotHit(m);renderRig()}syncUI()}
  else if(S.mode==='kit'&&S.step===2&&K.pick){const f=K.files.find(x=>x.id===K.pick),z=zoneAt(m);K.pick=null;if(f&&z)placeFile(f,z);else toast('Tap inside the body outline 👆');renderTree()}
  else if(S.mode==='kit'&&S.step===2){if(K.blast){K.blast=false;syncUI()}
    const gh=gHandleAt(m);if(gh){const keys=selKeys(),G=gBaseOf(keys);drag={gh,keys,m0:m,c:G.c,base:G.base};cv.setPointerCapture(e.pointerId);return}
    const hd=K.selG?null:handleAt(m);if(hd){const o=K.st[K.sel];drag={hd,k:K.sel,m0:m,s0:o.s,r0:o.rot,c:[o.x,o.y]};cv.setPointerCapture(e.pointerId);return}
    const j=K.pivots?nearest(K.joints,m,34):null;
    if(j)drag={kj:j,dx:K.joints[j][0]-m[0],dy:K.joints[j][1]-m[1]};
    else{const k=slotHit(m);
      if(K.multi||e.shiftKey){if(k){const g=grpOf(k),add=g?g.m:[k];K.msel=K.msel.includes(k)?K.msel.filter(x=>!add.includes(x)):[...new Set([...K.msel,...add])]}K.selG=null;K.sel=K.msel[K.msel.length-1]||null;renderTree();updateSel();syncUI();return}
      const g=k&&grpOf(k);K.selG=g?g.id:null;K.gBase=null;K.msel=[];K.sel=k;renderTree();updateSel();syncUI();
      if(k){const grp=g?g.m.filter(q=>K.st[q].act>=0):KS[k].bone==='head'&&k==='head'?KSLOTS.filter(x=>x.bone==='head').map(x=>x.k):[k];drag={ks:grp,m0:m,st:grp.map(q=>[K.st[q].x,K.st[q].y])}}}}
  else if(S.step===3){if(S.pop){S.pop=false;syncUI();return}
    const ix=Math.round(m[0]-S.ox),iy=Math.round(m[1]-S.oy);
    if(S.tool==='line'||S.tool==='lasso'){drag={cut:S.tool,path:[[ix,iy]]};S.cutPath=drag;cv.setPointerCapture(e.pointerId);return}
    pushUndo();
    if(S.tool==='wand'){if(!wand(ix,iy))S.undo.pop();else S.layers=null;buildOverlay()}
    else{paint(ix,iy,ix,iy);S.layers=null;buildOverlay();drag={brush:true,last:[ix,iy]}}}
  else if(S.step===4){if(S.play)stopPlay();const f=fk(S.pose);if((S.pose.flip??1)<0){const hx=f.jp.hip[0];m[0]=hx-(m[0]-hx)}let j=nearest(f.jp,m,40,true);
    if(!j){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;if(S.rig.kit)for(const q of JOINTS){x0=Math.min(x0,f.jp[q][0]-60);x1=Math.max(x1,f.jp[q][0]+60);y0=Math.min(y0,f.jp[q][1]-90);y1=Math.max(y1,f.jp[q][1]+40)}
      for(const pc of S.rig.pieces){const d=pc.def;for(let i=0;i<d.length;i+=2){x0=Math.min(x0,d[i]);x1=Math.max(x1,d[i]);y0=Math.min(y0,d[i+1]);y1=Math.max(y1,d[i+1])}}
      if(m[0]>x0&&m[0]<x1&&m[1]>y0&&m[1]<y1)j='move'}
    if(j)drag={j,m0:m,rx:S.pose.rx,ry:S.pose.ry}}
  if(drag){cv.setPointerCapture(e.pointerId);if(!drag.brush)cv.style.cursor='grabbing'}
});
cv.addEventListener('pointermove',e=>{const m=toL(e);if(drag&&drag.j&&S.step===4&&(S.pose.flip??1)<0){const hx=fk(S.pose).jp.hip[0];m[0]=hx-(m[0]-hx)}S.hover=m;if(!drag)return;
  if((drag.kj||drag.ks||drag.hd||drag.gh)&&!drag.pushed){pushHist();drag.pushed=true}
  if(drag.gh){const c=drag.c;if(drag.gh==='scale'){const d0=Math.hypot(drag.m0[0]-c[0],drag.m0[1]-c[1])||1;applyG(drag.keys,drag.base,c,Math.max(.1,Math.hypot(m[0]-c[0],m[1]-c[1])/d0),0)}else applyG(drag.keys,drag.base,c,1,Math.atan2(m[1]-c[1],m[0]-c[0])-Math.atan2(drag.m0[1]-c[1],drag.m0[0]-c[0]));K.gBase=null;return}
  if(drag.kj){K.joints[drag.kj]=[m[0]+drag.dx,m[1]+drag.dy];K.jman=true;K.jedit=true;return}
  if(drag.hd){const o=K.st[drag.k],c=drag.c;if(drag.hd==='scale'){const d0=Math.hypot(drag.m0[0]-c[0],drag.m0[1]-c[1])||1;o.s=Math.max(.05,drag.s0*Math.hypot(m[0]-c[0],m[1]-c[1])/d0)}else{o.rot=drag.r0+Math.atan2(m[1]-c[1],m[0]-c[0])-Math.atan2(drag.m0[1]-c[1],drag.m0[0]-c[0])}o.manual=true;K.partsDirty=true;updateSel();return}
  if(drag.ks){K.partsDirty=true;drag.ks.forEach((q,i)=>{const o=K.st[q];o.x=drag.st[i][0]+m[0]-drag.m0[0];o.y=drag.st[i][1]+m[1]-drag.m0[1];o.manual=true});return}
  if(drag.cut){const q=[Math.round(m[0]-S.ox),Math.round(m[1]-S.oy)];if(drag.cut==='line')drag.path[1]=q;else{const l=drag.path[drag.path.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>3)drag.path.push(q)}return}
  if(drag.brush){const ix=Math.round(m[0]-S.ox),iy=Math.round(m[1]-S.oy);paint(drag.last[0],drag.last[1],ix,iy);drag.last=[ix,iy];buildOverlay();return}
  if(S.step===2){S.joints[drag.j]=[Math.max(0,Math.min(LW,m[0]+drag.dx)),Math.max(0,Math.min(LH,m[1]+drag.dy))];S.jver++;return}
  poseDrag(drag,m)});
const endDrag=()=>{const was=drag;drag=null;if(was&&was.cut){S.cutPath=null;finishCut(was);return}if(was&&(was.ks||was.hd)&&!K.selG&&S.mode==='kit'&&S.step===2){const k=was.ks?was.ks[0]:was.k,w=hiddenBehind(k);if(w)toast(`🙈 ${KS[k].n} is behind the ${KS[w.k].n.toLowerCase()}: tap ⏫ To front if you want it on top`);renderLayers()}S.readout=null;cv.style.cursor=S.step===3&&S.mode!=='kit'?'crosshair':'grab';
  if(was&&S.step===4&&was.j){onEdit(true);if(S.autoNext&&S.fi>=0){addFrame();toast(`📸 Frame ${S.fi} kept · now frame ${S.fi+1}`)}}};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('pointerleave',()=>S.hover=null);
function poseDrag(dg,m){
  const P=S.pose,R=S.rig,f=fk(P),j=dg.j;
  const setW=(bi,ang)=>{const pw=BONES[bi].pi>=0?f.wa[BONES[bi].pi]:P.rot;P.off[bi]=normA(ang-pw-R.bones[bi].lr)};
  if(j==='hip'||j==='move'){P.rx=Math.max(-LW/2+50,Math.min(LW/2-50,dg.rx+m[0]-dg.m0[0]));P.ry=Math.max(-400,Math.min(120,dg.ry+m[1]-dg.m0[1]));S.readout=null;return}
  const bi=JB[j];
  if(S.turn||['neck','head','elbowL','elbowR','kneeL','kneeR'].includes(j)){const st=f.s[bi];setW(bi,Math.atan2(m[1]-st[1],m[0]-st[0]));clampOff(P);S.readout=angleReadout(j);return}
  // hands and feet: two-bone reach, keeping the way the elbow or knee is bent right now
  const up=BONES[bi].pi,S0=f.s[up],l1=R.bones[up].len,l2=R.bones[bi].len,E=f.e[up],H=f.e[bi];
  let cr=(H[0]-S0[0])*(E[1]-S0[1])-(H[1]-S0[1])*(E[0]-S0[0]);
  if(Math.abs(cr)<l1*l2*.05){const J=S.joints,A=J[BONES[up].a],E0=J[BONES[up].b],H0=J[j];cr=(H0[0]-A[0])*(E0[1]-A[1])-(H0[1]-A[1])*(E0[0]-A[0]);if(Math.abs(cr)<1)cr=j.startsWith('foot')?(j.endsWith('L')?-1:1):(j.endsWith('L')?1:-1)}
  const sg=Math.sign(cr);
  const d=Math.max(Math.abs(l1-l2)+1,Math.min(l1+l2-.5,dist(m,S0))),base=Math.atan2(m[1]-S0[1],m[0]-S0[0]);
  const a1=base+sg*Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));
  setW(up,a1);const Ex=S0[0]+l1*Math.cos(a1),Ey=S0[1]+l1*Math.sin(a1);
  P.off[bi]=normA(Math.atan2(m[1]-Ey,m[0]-Ex)-a1-R.bones[bi].lr);clampOff(P);S.readout=angleReadout(j);
}

/* ---------- parts kit: a layered puppet with swap folders ---------- */
let KSLOTS=[
 {f:'Head',k:'head',n:'Head',bone:'head',z:20},
 {f:'Head',k:'nose',n:'Nose',bone:'head',z:21},
 {f:'Head',k:'eyeL',n:'Left eye',bone:'head',z:22,set:'eyes'},
 {f:'Head',k:'eyeR',n:'Right eye',bone:'head',z:22,set:'eyes'},
 {f:'Head',k:'browL',n:'Left brow',bone:'head',z:23,set:'brows'},
 {f:'Head',k:'browR',n:'Right brow',bone:'head',z:23,set:'brows'},
 {f:'Head',k:'mouth',n:'Mouth',bone:'head',z:22,set:'mouth'},
 {f:'Head',k:'hair',n:'Hair',bone:'head',z:24},
 {f:'Head',k:'glasses',n:'Glasses / hat',bone:'head',z:25},
 {f:'Body',k:'torso',n:'Body',bone:'spine',z:10},
 {f:'Left arm',k:'uarmL',n:'Upper arm',bone:'uarmL',z:9.6},
 {f:'Left arm',k:'larmL',n:'Lower arm',bone:'larmL',z:9.4,set:'arms'},
 {f:'Left arm',k:'handL',n:'Hand',bone:'larmL',z:9.2,set:'hands'},
 {f:'Right arm',k:'uarmR',n:'Upper arm',bone:'uarmR',z:9.6},
 {f:'Right arm',k:'larmR',n:'Lower arm',bone:'larmR',z:9.4,set:'arms'},
 {f:'Right arm',k:'handR',n:'Hand',bone:'larmR',z:9.2,set:'hands'},
 {f:'Left leg',k:'ulegL',n:'Upper leg',bone:'ulegL',z:4},
 {f:'Left leg',k:'llegL',n:'Lower leg',bone:'llegL',z:3},
 {f:'Left leg',k:'shoeL',n:'Shoe',bone:'llegL',z:5},
 {f:'Right leg',k:'ulegR',n:'Upper leg',bone:'ulegR',z:4},
 {f:'Right leg',k:'llegR',n:'Lower leg',bone:'llegR',z:3},
 {f:'Right leg',k:'shoeR',n:'Shoe',bone:'llegR',z:5}];
let KS={};KSLOTS.forEach(s=>KS[s.k]=s);
const KFOLD=['Head','Body','Left arm','Right arm','Left leg','Right leg','Extra'],KFICON={'Head':'🙂','Body':'👕','Left arm':'💪','Right arm':'💪','Left leg':'🦵','Right leg':'🦵','Extra':'⭐'};
const KBASE=KSLOTS.length;
const VAR={
 eyes:{open:['open','normal','idle'],happy:['happy','smile','joy'],blink:['blink','closed','close','shut','sleep','squint'],angry:['angry','mad','grr'],wide:['wide','surprised','wow','big'],sad:['sad','cry']},
 brows:{normal:['normal','neutral'],up:['up','raised','high'],down:['down','low','angry','frown']},
 mouth:{smile:['smile','happy','grin','laugh','rest','neutral'],sad:['sad','frown'],worried:['worried','wavy','nervous'],wow:['wow','surprised'],ah:['ah','aa','a'],oh:['oh','o'],ee:['ee','e','i'],oo:['oo','u','w','ooh'],mbp:['mbp','m','b','p'],fv:['fv','f','v'],lth:['lth','l','th','t','d','tongue'],shock:['shock','shocked','gasp','scream','yell']},
 hands:{relaxed:['relaxed','open','normal','rest','palm'],wave:['wave','hi'],thumbs:['thumbs','thumb','like','ok'],peace:['peace','victory','two'],point:['point','pointing','finger'],fist:['fist','punch']},
 arms:{straight:['straight','normal'],bent:['bent','bend']}};
const VDEF={eyes:'open',brows:'normal',mouth:'smile',hands:'relaxed',arms:'straight'};
const VFALL={ah:['ah','shock','wow','oh'],oh:['oh','wow','oo','ah'],ee:['ee','smile'],oo:['oo','oh','wow'],mbp:['mbp','smile'],fv:['fv','ee','mbp'],lth:['lth','ee'],rest:['mbp','smile']};
const HANDE={relaxed:'✋',wave:'👋',thumbs:'👍',peace:'✌️',point:'👉',fist:'✊',straight:'💪',bent:'💪'};
const KEXPR={none:{eyes:['open'],brows:['normal'],mouth:['smile']},happy:{eyes:['happy','open'],brows:['up','normal'],mouth:['smile']},sad:{eyes:['sad','open'],brows:['up','normal'],mouth:['sad','worried']},
 wow:{eyes:['wide','open'],brows:['up','normal'],mouth:['wow','oh','shock','ah']},grr:{eyes:['angry','open'],brows:['HIDE'],mouth:['worried','mbp','sad']},sleepy:{eyes:['blink','happy'],brows:['down','normal'],mouth:['mbp','smile']},silly:{eyes:['happy','open'],brows:['up','normal'],mouth:['lth','smile']}};
let K={files:[],st:{},joints:null,pick:null,sel:null,pivots:false,target:null,say:null,uid:0,open:{},jman:false};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toks=p=>p.toLowerCase().replace(/\.[a-z0-9]+$/,'').split(/[^a-z0-9]+/).filter(Boolean);
function kitReset(){K.tv={};K.hv={};K.m3={};K.flat=false;KSLOTS.splice(KBASE).forEach(x=>delete KS[x.k]);K.xn=0;K.groups=[];K.selG=null;K.msel=[];K.multi=false;K.gBase=null;K.hist=[];K.redo=[];K.fmap={};K.hT=0;K.files=[];K.st={};KSLOTS.forEach(s=>K.st[s.k]={items:[],act:-1,last:0,x:0,y:0,s:1,s0:1,rot:0,flip:false,manual:false,zo:0});K.joints=null;K.pick=null;K.sel=null;K.jman=false;K.pivots=false}
kitReset();
const findVar=(o,names)=>{for(const n of names){const i=o.items.findIndex(it=>it.name===n);if(i>=0)return i}return-1};
function varName(set,t){if(!set)return null;for(const [k,al] of Object.entries(VAR[set]))if(al.some(a=>t.includes(a)))return k;return null}
function guessSlot(path){
  const t=toks(path),has=(...w)=>w.some(x=>t.includes(x)),side=has('left','l','lft')?'L':has('right','r','rgt')?'R':null;
  const arm=has('arm','arms','sleeve'),leg=has('leg','legs','pant','pants','trouser');
  const C={
    glasses:has('glasses','glass','specs','spectacles','hat','cap','accessory'),mouth:has('mouth','lip','lips','viseme','phoneme'),
    brow:has('brow','brows','eyebrow','eyebrows'),eye:has('eye','eyes')&&!has('eyebrow','eyebrows'),nose:has('nose'),hair:has('hair','fringe','bangs'),head:has('head','face','skull'),
    hand:has('hand','hands','palm','fist','thumb','finger'),uarm:has('upperarm','bicep','shoulder')||arm&&has('upper','top'),larm:has('forearm','lowerarm')||arm&&has('lower','bottom','fore'),
    uleg:has('thigh','upperleg')||leg&&has('upper','top'),lleg:has('shin','calf','lowerleg')||leg&&has('lower','bottom'),shoe:has('shoe','shoes','foot','feet','boot','boots','sneaker'),
    torso:has('torso','chest','shirt','tshirt','hoodie','jacket','dress','top')||has('body')&&!has('part')};
  let cats=Object.keys(C).filter(k=>C[k]);
  if(cats.includes('head')&&cats.length>1&&cats.every(c=>['head','eye','mouth','brow','nose','glasses','hair'].includes(c)))cats=cats.filter(c=>c!=='head');
  if(cats.length!==1)return null;
  const c=cats[0];if(['glasses','mouth','nose','head','torso','hair'].includes(c))return[c];
  if(c==='hand'||c==='shoe'||c==='uarm'||c==='larm'||c==='uleg'||c==='lleg'||c==='eye'||c==='brow'){const base=c;return side?[base+side]:[base+'L',base+'R']}
  return null;
}
function assignTo(f,k,name,flip){
  const o=K.st[k],s=KS[k];if(o.items.some(i=>i.f===f&&(!name||i.name===name)))return;
  let nm=name||varName(s.set,toks(f.name));
  if(!nm)nm=s.set?(o.items.length?String(o.items.length+1):VDEF[s.set]):String(o.items.length+1);
  const first=o.items[0]&&o.items[0].f.img,kf=s.set==='hands'&&first?Math.max(first.width,first.height)/Math.max(f.img.width,f.img.height):1;
  o.items.push({f,name:nm,k:kf});if(o.act<0&&K.wear)o.act=0;if(flip)o.flip=true;
}
const inTray=f=>!f.tv&&!KSLOTS.some(s=>K.st[s.k].items.some(i=>i.f===f));
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
function loadJSZip(){return window.JSZip?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=res;s.onerror=()=>rej(new Error('zip'));document.head.appendChild(s)})}
const isImg=n=>/\.(png|jpe?g|webp|gif)$/i.test(n);
async function addFiles(arr,target,quiet){
  let sorted=0,tray=0;const made=[];
  for(const a of arr){let img,url=a.url||URL.createObjectURL(a.blob);try{img=await loadImg(url);const cl=cleanSpecks(img);if(cl){url=cl;img=await loadImg(cl)}}catch(e){continue}
    const f={id:++K.uid,name:a.name,url,img};K.files.push(f);(K.fmap||(K.fmap={}))[f.id]=f;made.push(f);
    if(a.map){a.map.forEach(([k,n,fl])=>assignTo(f,k,n,fl));a.map.length?sorted++:tray++;continue}
    if(target){assignTo(f,target);sorted++;continue}
    const g=guessSlot(f.name);if(g){g.forEach(k=>assignTo(f,k));sorted++}else tray++}
  autoArrange();renderTree();setTimeout(()=>autoSave(true),400);
  const fresh=made.filter(inTray);
  if(!quiet&&!arr.some(a=>a.map))toast(tray?`📂 Sorted ${sorted} · ${tray} waiting in “New files”`:`📂 Sorted ${sorted} pictures into folders!`);
  return fresh;
}
function kitImgOf(k){const o=K.st[k];return o.items.length?o.items[Math.max(0,o.act)].f.img:null}
const ANAT={kid:{n:'Cartoon kid (your boy)',head:1,torso:1.07,uleg:.55,lleg:.52,uarm:.48,larm:.45,shoulder:.75,hip:.42,shoe:.3},
  chibi:{n:'Chibi',head:1,torso:.8,uleg:.36,lleg:.34,uarm:.36,larm:.34,shoulder:.7,hip:.42,shoe:.24},
  teen:{n:'Teen',head:1,torso:1.5,uleg:1.05,lleg:1.0,uarm:.8,larm:.75,shoulder:1.3,hip:.8,shoe:.3},
  adult:{n:'Adult',head:1,torso:2.4,uleg:1.9,lleg:1.8,uarm:1.4,larm:1.25,shoulder:1.9,hip:1.3,shoe:.35}};
function setAnat(a,name){pushHist();K.anat=a;K.anatName=name;K.jman=false;KSLOTS.forEach(x=>{K.st[x.k].manual=false;K.st[x.k].rot=0});kitChanged();renderAnat()}
function renderAnat(){const a=K.anat||ANAT.kid,tot=(a.head+a.torso+a.uleg+a.lleg+a.shoe).toFixed(1);$('anatShort').textContent=`${K.anatName||ANAT.kid.n} · ${tot} heads`;$('anatInfo').textContent=`${K.anatName||ANAT.kid.n}: ${tot} heads tall · body ${a.torso.toFixed(2)} · leg ${(a.uleg+a.lleg).toFixed(2)} · arm ${(a.uarm+a.larm).toFixed(2)} heads`;
  $('anatSel').value=Object.keys(ANAT).find(k=>ANAT[k]===a)||'learned'}
const ANAT_PROMPT=`Look at this full-body cartoon character standing. Give the pixel positions (x,y from the top-left of the image, in the image's own pixels) of these points on the character:
headTop (top of the hair), chin, shoulderL, shoulderR, elbowL, elbowR, wristL, wristR, hipL, hipR, kneeL, kneeR, ankleL, ankleR, soleL, soleR (bottom of the shoes). L means the side on the viewer's left.
If an arm is bent or hidden, give where that joint would be. Answer with JSON only: {"w":imageWidth,"h":imageHeight,"p":{"headTop":[x,y],...}}`;
async function learnAnat(file){let img;try{img=await loadImg(URL.createObjectURL(file))}catch(e){toast('Could not open that picture');return}
  toast('📏 Measuring the body…');
  try{const sc=Math.min(1,700/Math.max(img.width,img.height)),w=Math.round(img.width*sc),h=Math.round(img.height*sc),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,w,h);
    const id=g.getImageData(0,0,w,h);removeBg(id);g.putImageData(id,0,0);const al=new Uint8Array(w*h);for(let i=0;i<w*h;i++)al[i]=id.data[i*4+3];
    const P=await poseRun(c,w,h,al);if(!P)throw new Error('none');let top=h,bot=0;for(let i=0;i<w*h;i++)if(al[i]>40){const y=i/w|0;if(y<top)top=y;if(y>bot)bot=y}
    const d=(i,j)=>Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]),av=(i,j)=>(d(i,j)+d(i+1,j+1))/2,shY=(P[5][1]+P[6][1])/2,hipY=(P[11][1]+P[12][1])/2,ankY=(P[15][1]+P[16][1])/2;
    const H=(shY-top)*.88,chin=top+H;if(!(H>5))throw new Error('no head');
    const a={head:1,torso:(hipY-chin)/H,uleg:av(11,13)/H,lleg:av(13,15)/H,uarm:av(5,7)/H,larm:av(7,9)/H,shoulder:d(5,6)/H,hip:d(11,12)/H,shoe:Math.max(.1,(bot-ankY)/H)};
    for(const k in a)if(!(a[k]>.05&&a[k]<4))throw new Error('odd '+k);
    setAnat(a,'Learned from '+file.name.slice(0,20));toast('📏 Learned! Outline, snap spots and skeleton now follow this body')}
  catch(e){console.warn(e);toast('📏 Could not measure that picture: try a clear full-body drawing')}}
function autoArrange(){
  // anatomy in head units, from the chosen body type (or learned from a picture)
  const AN=K.anat||ANAT.kid,tot=AN.head+AN.torso+AN.uleg+AN.lleg+AN.shoe,Hu=CHARH/tot,cx=LW/2,ground=GROUND-10;
  const st=K.st,T=AN.torso*Hu,torso=kitImgOf('torso'),tw=torso?Math.min(torso.width*T/torso.height,AN.shoulder*Hu*1.15):AN.shoulder*Hu;
  const LL=AN.lleg*Hu,UL=AN.uleg*Hu,UA=AN.uarm*Hu,LA=AN.larm*Hu,footY=ground-AN.shoe*Hu*.55,kneeY=footY-LL,hipY=kneeY-UL,top=hipY+.1*T-T,neckY=top+.08*T,shY=top+.17*T;
  const head=kitImgOf('head'),HH=AN.head*Hu*1.08,hwid=head?head.width*HH/head.height:HH*.9,hb={x:cx-hwid/2,y:neckY+.1*T-HH,w:hwid,h:HH};
  if(!K.jman||!K.joints){const J={hip:[cx,hipY-.05*T],neck:[cx,neckY],head:[cx,hb.y+hb.h*.6]},sh=AN.shoulder*Hu/2,hp=AN.hip*Hu/2;
    for(const [sd,sg] of [['L',-1],['R',1]]){J['shoulder'+sd]=[cx+sg*sh,shY];J['elbow'+sd]=[cx+sg*(sh+.07*Hu),shY+UA];J['hand'+sd]=[cx+sg*(sh+.12*Hu),shY+UA+LA];
      J['hip'+sd]=[cx+sg*hp,hipY];J['knee'+sd]=[cx+sg*hp*1.05,kneeY];J['foot'+sd]=[cx+sg*hp*1.1,footY]}
    K.joints=J}
  const J=K.joints,i0=k=>st[k].items[0]&&st[k].items[0].f.img;
  const CAP={uarm:.38,larm:.32,uleg:.46,lleg:.42,hand:.5},put=(k,x,y,s)=>{const o=st[k];if(o.manual||!o.items.length)return;const cp=CAP[k.slice(0,-1)],im=o.items[0].f.img;if(cp&&im.width*s>cp*tw)s=cp*tw/im.width;o.x=x;o.y=y;o.s=o.s0=s};
  const byH=(k,h)=>{const i=i0(k);return i?h/i.height:1},byW=(k,w)=>{const i=i0(k);return i?w/i.width:1};
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  put('torso',cx,top+T/2,byH('torso',T));put('head',cx,hb.y+HH/2,byH('head',HH));
  const unit=(a,b)=>{const d=len(a,b)||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]},angOf=d=>-Math.atan2(d[0],d[1]);
  const scl=(k,L,cap)=>{const im=i0(k);if(!im)return null;let s=L*1.32/im.height;if(im.width*s>cap*tw)s=cap*tw/im.width;return{s,len:im.height*s}};
  const put2=(k,c,s,rot)=>{const o=st[k];if(o.manual||!o.items.length)return;o.x=c[0];o.y=c[1];o.s=o.s0=s;o.rot=rot};
  // build each limb down the chain so the pieces always meet at the joints
  const chain=(ja,jb,jc,k1,k2,cap1,cap2)=>{const A=J[ja],d1=unit(A,J[jb]),d2=unit(J[jb],J[jc]),u=scl(k1,len(A,J[jb]),cap1);
    const B=u?[A[0]+d1[0]*u.len*.8,A[1]+d1[1]*u.len*.8]:J[jb];if(u)put2(k1,[A[0]+d1[0]*u.len*.38,A[1]+d1[1]*u.len*.38],u.s,angOf(d1));
    const l=scl(k2,len(J[jb],J[jc]),cap2),C=l?[B[0]+d2[0]*l.len*.85,B[1]+d2[1]*l.len*.85]:J[jc];if(l)put2(k2,[B[0]+d2[0]*l.len*.4,B[1]+d2[1]*l.len*.4],l.s,angOf(d2));
    if(!K.jman){J[jb]=B;J[jc]=C}return{C:K.jman?J[jc]:C,d2}};
  for(const sd of ['L','R']){const sg=sd==='L'?-1:1;
    const arm=chain('shoulder'+sd,'elbow'+sd,'hand'+sd,'uarm'+sd,'larm'+sd,.38,.32),hd=i0('hand'+sd);
    if(hd){let hs=AN.larm*Hu*.75/hd.height;if(hd.width*hs>.5*tw)hs=.5*tw/hd.width;put2('hand'+sd,[arm.C[0]+arm.d2[0]*hd.height*hs*.38,arm.C[1]+arm.d2[1]*hd.height*hs*.38],hs,angOf(arm.d2))}
    const leg=chain('hip'+sd,'knee'+sd,'foot'+sd,'uleg'+sd,'lleg'+sd,.46,.42),ft=leg.C;
    put('shoe'+sd,ft[0]+sg*.08*Hu,ft[1]+AN.shoe*Hu*.3,byW('shoe'+sd,AN.shoe*Hu*2.1));
    put('eye'+sd,cx+sg*hb.w*.17,hb.y+hb.h*.6,byW('eye'+sd,hb.w*.25));
    put('brow'+sd,cx+sg*hb.w*.17,hb.y+hb.h*.49,byW('brow'+sd,hb.w*.25))}
  put('glasses',cx,hb.y+hb.h*.6,byW('glasses',hb.w*.8));put('hair',cx,hb.y+hb.h*.3,byW('hair',hb.w*1.02));put('mouth',cx,hb.y+hb.h*.83,byW('mouth',hb.w*.3));put('nose',cx,hb.y+hb.h*.71,byW('nose',hb.w*.08));
  // anatomy guide: where every part belongs, even before it has a picture
  const Z={},J0=K.joints,zz=(k,c,w,h,r=0)=>Z[k]={x:c[0],y:c[1],w,h,rot:r},mid2=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],rr=(a,b)=>-Math.atan2(b[0]-a[0],b[1]-a[1]);
  zz('torso',[cx,top+T/2],tw,T);zz('head',[cx,hb.y+HH/2],hb.w,HH);zz('hair',[cx,hb.y+hb.h*.22],hb.w*.95,hb.h*.4);zz('glasses',[cx,hb.y+hb.h*.6],hb.w*.8,hb.w*.25);
  zz('mouth',[cx,hb.y+hb.h*.83],hb.w*.3,hb.w*.15);zz('nose',[cx,hb.y+hb.h*.71],hb.w*.1,hb.w*.1);
  for(const sd of ['L','R']){const sg=sd==='L'?-1:1,P=n=>J0[n+sd];
    zz('eye'+sd,[cx+sg*hb.w*.17,hb.y+hb.h*.6],hb.w*.24,hb.w*.18);zz('brow'+sd,[cx+sg*hb.w*.17,hb.y+hb.h*.49],hb.w*.24,hb.w*.08);
    zz('uarm'+sd,mid2(P('shoulder'),P('elbow')),tw*.3,len(P('shoulder'),P('elbow'))*1.15,rr(P('shoulder'),P('elbow')));
    zz('larm'+sd,mid2(P('elbow'),P('hand')),tw*.26,len(P('elbow'),P('hand'))*1.1,rr(P('elbow'),P('hand')));
    zz('hand'+sd,[P('hand')[0]+sg*.03*Hu,P('hand')[1]+.15*Hu],.32*Hu,.36*Hu,rr(P('elbow'),P('hand')));
    zz('uleg'+sd,mid2(P('hip'),P('knee')),tw*.4,len(P('hip'),P('knee'))*1.1,rr(P('hip'),P('knee')));
    zz('lleg'+sd,mid2(P('knee'),P('foot')),tw*.34,len(P('knee'),P('foot'))*1.05,rr(P('knee'),P('foot')));
    zz('shoe'+sd,[P('foot')[0]+sg*.08*Hu,P('foot')[1]+AN.shoe*Hu*.3],AN.shoe*Hu*2.1,AN.shoe*Hu*.95)}
  K.zones=Z;
  S.joints=K.joints;
}
const FARL=/^(uarm|larm|hand|uleg|lleg|shoe)L$/,NEARA=/^(uarm|larm|hand)R$/,kz=(s,prof)=>s.z+K.st[s.k].zo-(prof&&FARL.test(s.k)?12:0)+(prof&&NEARA.test(s.k)?6:0);
const kitOrder=prof=>KSLOTS.slice().sort((a,b)=>kz(a,prof)-kz(b,prof));
function curVis(t){
  if(K.say){const i=Math.floor((t-K.say.t0)*K.say.rate);if(i<K.say.seq.length)return K.say.seq[i];K.say=null}
  const fr=FR();if(fr?fr.chatter:S.chatter)return['ah','ee','oh','mbp','oo','lth','ah','fv','ee','oh','rest'][Math.floor(t*9)%11];
  return null;
}
function kitItem(s,t,swap){
  const o=K.st[s.k];let a=swap&&swap[s.k]!=null?swap[s.k]:o.act;if(a<0||!o.items[a])return null;
  if(s.set==='eyes'&&S.step>=4&&S.blink!==false&&!S.renderFr&&(t%3.4)<.13&&o.items[a].name!=='blink'){const b=findVar(o,['blink']);return b>=0?{it:o.items[b]}:{it:o.items[a],sy:.12}}
  if(s.k==='mouth'&&S.step>=4){const fr=FR(),v=fr&&fr.vis?fr.vis:curVis(t);if(v){const b=findVar(o,VFALL[v]);if(b>=0)return{it:o.items[b]};if(v!=='rest')return{it:o.items[a],vec:v}}}
  return{it:o.items[a]};
}
function slotXf(o,sy=1){ctx.translate(o.x,o.y);ctx.rotate(o.rot);ctx.scale(o.s*(o.flip?-1:1),o.s*sy*(o.flipV?-1:1))}
function drawKit(M,t,swapO){
  const fr=FR(),swap=swapO||(fr?fr.sw:null),bl=!M&&K.blast&&S.step===2?62*(.7+.3*Math.sin(t*3)):0,to=K.st.torso,hc=K.st.head;
  const dp=M?S.dp:null,prof=dp&&dp.prof,yaw=dp&&!prof?dp.yaw||0:0,TA=dp&&!prof?dp.turn||0:0,TU=(M&&(TA||yaw))?turnSetup(M,TA,yaw):null,lift=!M&&S.step===2&&drag&&(drag.ks||drag.hd)?new Set(drag.ks||[drag.k]):null;
  let ord=TU?turnOrder(TU,prof):kitOrder(prof);if(lift)ord=ord.filter(x=>!lift.has(x.k)).concat(ord.filter(x=>lift.has(x.k)));
  for(const s of ord){const r=kitItem(s,t,swap);if(!r)continue;const o=K.st[s.k],img=r.it.f.img;
    if(S.headAl!=null&&(o.bone||s.bone)==='head'){if(S.headAl<=.01)continue}
    ctx.save();if(S.headAl!=null&&(o.bone||s.bone)==='head')ctx.globalAlpha*=S.headAl;let TW=null;if(TU){TW=turnPart(TU,s,o,M);if(!TW){ctx.restore();continue}}if(M){const m=M[BI[o.bone||s.bone]];ctx.translate(m[4],m[5]);ctx.rotate(m[6]);ctx.translate(-m[2],-m[3])}
    if(bl){const ref=s.bone==='head'&&s.k!=='head'?hc:to,dx=o.x-ref.x,dy=o.y-ref.y,n=Math.hypot(dx,dy);let ox=n>1?dx/n*bl:0,oy=n>1?dy/n*bl:0;if(s.bone==='head'){const hx=hc.x-to.x,hy=hc.y-to.y,hn=Math.hypot(hx,hy)||1;ox=ox*.6+hx/hn*bl;oy=oy*.6+hy/hn*bl}ctx.translate(ox,oy)}
    if(dp&&(s.k==='shoeL'||s.k==='shoeR')){const sd=s.k.slice(-1),fj=K.joints['foot'+sd],a=(dp.ank||[0,0])[sd==='L'?0:1];if(fj&&a){ctx.translate(fj[0],fj[1]);ctx.rotate(a);ctx.translate(-fj[0],-fj[1])}}
    slotXf(o,r.sy);if(prof&&s.k==='shoeL'){ctx.scale(-1,1)}const kk=r.it.k||1;if(kk!==1)ctx.scale(kk,kk);if(r.vec)drawMouthShape(ctx,r.vec,img.width,'#2B2340','#C9876B');else if(TW&&TW.head)headDraw(img,o,kk,TU,s.k,TW);else ctx.drawImage(img,-img.width/2,-img.height/2);
    if(!M&&!K.selG&&K.sel===s.k){const q=o.s*kk,w=img.width,h=img.height;ctx.strokeStyle='#9B5DE5';ctx.lineWidth=3/q;ctx.setLineDash([10/q,7/q]);ctx.strokeRect(-w/2,-h/2,w,h);ctx.setLineDash([]);
      if(S.step===2){const hs=11/q;ctx.fillStyle='#fff';ctx.lineWidth=3/q;ctx.beginPath();ctx.rect(w/2-hs,h/2-hs,hs*2,hs*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-h/2);ctx.lineTo(0,-h/2-30/q);ctx.stroke();ctx.beginPath();ctx.arc(0,-h/2-30/q,hs,0,2*PI);ctx.fill();ctx.stroke()}}
    ctx.restore()}
}
function alphaAt(img,x,y){try{if(!img._a){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);img._a=g.getImageData(0,0,c.width,c.height).data}return img._a[((y|0)*img.width+(x|0))*4+3]}catch(e){return 255}}
function slotHit(m){
  for(const s of kitOrder().reverse()){const r=kitItem(s,0,null);if(!r)continue;const o=K.st[s.k],img=r.it.f.img,c=Math.cos(o.rot),sn=Math.sin(o.rot),dx=m[0]-o.x,dy=m[1]-o.y;
    const lx=(dx*c+dy*sn)/(o.s*(o.flip?-1:1))+img.width/2,ly=(-dx*sn+dy*c)/(o.s*(o.flipV?-1:1))+img.height/2;
    if(lx>=0&&ly>=0&&lx<img.width&&ly<img.height&&alphaAt(img,lx,ly)>20)return s.k}
  return null;
}
function applyExpr(name){const E=KEXPR[name]||KEXPR.none;
  for(const s of KSLOTS){if(!s.set||!E[s.set])continue;const o=K.st[s.k];if(!o.items.length)continue;
    if(E[s.set][0]==='HIDE'){o.act=-1;continue}const i=findVar(o,E[s.set]);if(i>=0)o.act=i}renderTree()}
function setHands(n){for(const k of ['handL','handR']){const o=K.st[k],i=findVar(o,[n]);if(i>=0)o.act=i}renderTree()}
function renderKitPlay(){
  const names=[];for(const k of ['handL','handR'])K.st[k].items.forEach(i=>{if(!names.includes(i.name))names.push(i.name)});
  $('hands').innerHTML=names.length?names.map(n=>`<button class="btn" data-h="${esc(n)}"><span class="e">${HANDE[n]||'✋'}</span>${esc(n)}</button>`).join(''):'<span class="empty">Add hand pictures to the Arm folders.</span>';
}
function textVis(s){const out=[];s=s.toLowerCase();
  for(let i=0;i<s.length;i++){const c=s[i],n=s[i+1]||'';let v;
    if(c==='t'&&n==='h'){v='lth';i++}else if('a'===c)v='ah';else if('ei'.includes(c))v='ee';else if(c==='o')v='oh';else if('uwq'.includes(c))v='oo';
    else if('mbp'.includes(c))v='mbp';else if('fv'.includes(c))v='fv';else if('ltdn'.includes(c))v='lth';else if(/[a-z0-9]/.test(c))v='ee';else v='rest';out.push(v)}
  out.push('rest');return out}
function updateSel(){
  if(K.selG&&!(K.groups||[]).some(g=>g.id===K.selG&&g.m.includes(K.sel)))K.selG=null;
  syncHist();
  const s=K.sel&&KS[K.sel],o=s&&K.st[s.k],G=K.selG&&selKeys();
  $('selName').textContent=G?`🔗 Group: ${G.map(k=>KS[k].n).join(', ')}`:s?`${s.f} › ${s.n}`:'Tap a part on the stage';
  ['selSize','selRot','selFlip','selFlipV','selUp','selDown','selTop','selBottom','selClear'].forEach(id=>$(id).disabled=!s);renderLayers();
  if(G){if(!K.gBase){$('selSize').value=1;$('selRot').value=0}}else if(o){$('selSize').value=o.s/o.s0;$('selRot').value=Math.round(o.rot*180/PI)}syncDeg();
  document.querySelectorAll('.rb,#selDeg').forEach(b=>b.disabled=!s);
}
function renderTree(){
  if(S.mode!=='kit')return;
  const tray=K.files.filter(inTray);
  let h=`<div class="tray"><div class="trayh"><div class="sec" style="margin:0">📥 New files${tray.length?' ('+tray.length+')':''}</div>${tray.length&&!K.aiBusy?'<button class="mini wide" id="aiBtn">✨ Sort with AI</button>':''}</div>${tray.length&&!K.aiBusy?'<button class="mini wide" data-cutall="1" style="margin:2px 0 6px" title="Remove the background from every new picture that has one">✂️ Cut out all backgrounds</button>':''}${K.aiBusy?`<p class="aibusy">${esc(K.aiMsg||'🤖 Sorting…')}</p>`:''}<div class="traythumbs">${tray.length?tray.map(f=>`<img draggable="true" class="tt${K.pick===f.id?' pick':''}" data-f="${f.id}" src="${f.url}" title="${esc(f.name)}" alt="${esc(f.name)}">`).join(''):'<span class="empty">Drop pictures here or use the buttons. Names like <b>mouth_ah.png</b> or <b>arm_upper_left.png</b> sort themselves.</span>'}</div>${K.pick?'<p class="tiny">Now tap a slot below to put it there 👇 <button class="mini wide" data-cutf="'+K.pick+'">✂️ Cut out this picture</button></p>':''}</div>`;
  for(const fo of KFOLD){const sl=KSLOTS.filter(s=>s.f===fo),n=sl.reduce((a,s)=>a+K.st[s.k].items.length,0);if(fo==='Extra'&&!sl.length)continue;
    h+=`<details class="fold" data-fo="${fo}"${K.open[fo]===false?'':' open'}><summary>📁 ${KFICON[fo]} ${fo}<span class="cnt">${n}</span></summary>`;
    for(const s of sl){const o=K.st[s.k],ai=o.act>=0?o.items[o.act]:null;
      h+=`<div class="slot${K.sel===s.k?' sel':''}${K.pick?' drop':''}" data-s="${s.k}"><div class="sh"><b>${s.n}</b><span>${o.items.length?`<button class="mini" data-hide="${s.k}" title="Show or hide">${o.act<0?'🙈':'👁️'}</button>`:''}${ai?`<button class="mini" data-cut="${s.k}" title="Cut out the background of this picture">✂️</button>`:''}<button class="mini" data-add="${s.k}" title="Add pictures">＋</button></span></div>
        <div class="vars">${o.items.length?o.items.map((it,i)=>`<span class="var${i===o.act?' on':''}" data-s="${s.k}" data-i="${i}"><img draggable="true" src="${it.f.url}" alt=""><em>${esc(it.name)}</em>${i===o.act?`<button class="x" data-rm="${s.k}" data-i="${i}" title="Take off the stage (the picture stays here)" aria-label="Take off">✕</button>`:s.f!=='Extra'?`<button class="x2" data-dup="${s.k}" data-i="${i}" title="Also put this one on the stage, as an extra layer" aria-label="Add as extra layer">⧉</button>`:''}</span>`).join(''):'<span class="empty">empty · drop a picture</span>'}</div>
        ${s.set&&ai?`<label class="nmrow">This one is <select class="nm" data-nm="${s.k}">${[...new Set([...Object.keys(VAR[s.set]),ai.name])].map(v=>`<option${v===ai.name?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`:''}</div>`}
    h+='</details>'}
  h='<p class="sidenote">⬅️ Left and Right ➡️ = the side you see on the screen</p>'+h;
  $('treeBody').innerHTML=h;
}
function kitChanged(){autoArrange();renderTree();updateSel()}
const PAIRK={eyeL:'eyeR',eyeR:'eyeL',browL:'browR',browR:'browL'};
function snapK(){const fm=K.fmap||(K.fmap={});K.files.forEach(f=>fm[f.id]=f);const st={};
  for(const s of KSLOTS){const o=K.st[s.k];o.items.forEach(it=>fm[it.f.id]=it.f);st[s.k]={...o,items:o.items.map(it=>({id:it.f.id,name:it.name,k:it.k}))}}
  return JSON.stringify({m3:K.m3||{},flat:!!K.flat,hv:K.hv||{},tv:K.tv||{},xs:KSLOTS.slice(KBASE).map(x=>({...x})),xn:K.xn||0,st,files:K.files.map(f=>f.id),joints:K.joints,jman:K.jman,sel:K.sel,anat:K.anat||null,anatName:K.anatName||null,groups:K.groups||[]})}
function restoreK(js){const d=JSON.parse(js),fm=K.fmap||{};
  KSLOTS.splice(KBASE).forEach(x=>{delete KS[x.k];delete K.st[x.k]});(d.xs||[]).forEach(x=>{KSLOTS.push(x);KS[x.k]=x});K.xn=d.xn||0;
  for(const s of KSLOTS){const o=d.st[s.k]||{items:[],act:-1,last:0,x:0,y:0,s:1,s0:1,rot:0,flip:false,manual:false,zo:0};o.items=o.items.map(it=>({f:fm[it.id],name:it.name,k:it.k})).filter(it=>it.f);if(o.act>=o.items.length)o.act=o.items.length-1;K.st[s.k]=o}
  K.files=d.files.map(id=>fm[id]).filter(Boolean);K.tv=JSON.parse(JSON.stringify(d.tv||{}));K.flat=!!d.flat;K.m3=JSON.parse(JSON.stringify(d.m3||{}));K.hv=JSON.parse(JSON.stringify(d.hv||{}));K.joints=d.joints;S.joints=K.joints;K.jman=d.jman;K.sel=d.sel;K.anat=d.anat||undefined;K.anatName=d.anatName||undefined;K.pick=null;K.groups=d.groups||[];K.selG=null;K.msel=[];K.gBase=null;
  renderTree();updateSel();renderAnat();if(S.step===3)renderRig();try{renderTV();renderHV();renderM3()}catch(e){}syncUI()}
function pushHist(){if(S.mode!=='kit')return;const now=performance.now();if(now-(K.hT||0)<150)return;K.hT=now;(K.hist=K.hist||[]).push(snapK());if(K.hist.length>80)K.hist.shift();K.redo=[];syncHist()}
function undoK(){if(!K.hist||!K.hist.length){toast('Nothing to undo');return}(K.redo=K.redo||[]).push(snapK());restoreK(K.hist.pop());K.hT=0;toast('↩️ Undone');syncHist()}
function redoK(){if(!K.redo||!K.redo.length){toast('Nothing to redo');return}(K.hist=K.hist||[]).push(snapK());restoreK(K.redo.pop());K.hT=0;toast('↪️ Redone');syncHist()}
function syncHist(){const u=!(K.hist&&K.hist.length),r=!(K.redo&&K.redo.length);['undoBtn2','undoBtn3'].forEach(id=>$(id).disabled=u);['redoBtn2','redoBtn3'].forEach(id=>$(id).disabled=r);$('delBtn').disabled=!(K.pick||K.sel&&K.st[K.sel]&&K.st[K.sel].act>=0)}
function syncFace(){(K.groups||[]).forEach(g=>{if(!g.face)return;const other=new Set(K.groups.filter(x=>!x.face).flatMap(x=>x.m));g.m=KSLOTS.filter(x=>x.bone==='head'&&K.st[x.k].act>=0&&!other.has(x.k)).map(x=>x.k)})}
const grpOf=k=>{syncFace();return(K.groups||[]).find(g=>g.m.includes(k))};
const selKeys=()=>{syncFace();if(K.selG){const g=(K.groups||[]).find(x=>x.id===K.selG);if(g)return g.m.filter(k=>K.st[k].act>=0)}return K.sel&&K.st[K.sel].act>=0?[K.sel]:[]};
function partBox(k){const c=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([a,b])=>slotPt(k,a,b)).filter(Boolean);if(!c.length)return null;return[Math.min(...c.map(p=>p[0])),Math.min(...c.map(p=>p[1])),Math.max(...c.map(p=>p[0])),Math.max(...c.map(p=>p[1]))]}
function groupBox(keys){let b=null;for(const k of keys){const x=partBox(k);if(!x)continue;b=b?[Math.min(b[0],x[0]),Math.min(b[1],x[1]),Math.max(b[2],x[2]),Math.max(b[3],x[3])]:x}return b}
const gBaseOf=keys=>{const b=groupBox(keys);return{c:[(b[0]+b[2])/2,(b[1]+b[3])/2],base:keys.map(k=>{const o=K.st[k];return{x:o.x,y:o.y,s:o.s,s0:o.s0,rot:o.rot}})}};
function applyG(keys,base,c,f=1,a=0){const cs=Math.cos(a),sn=Math.sin(a);keys.forEach((k,i)=>{const o=K.st[k],b=base[i],dx=b.x-c[0],dy=b.y-c[1];
  o.x=c[0]+f*(dx*cs-dy*sn);o.y=c[1]+f*(dx*sn+dy*cs);o.s=b.s*f;o.s0=b.s0*f;o.rot=b.rot+a;o.manual=true});K.partsDirty=true}
function gHandleAt(m){if(!K.selG)return null;const b=groupBox(selKeys());if(!b)return null;
  if(Math.hypot(m[0]-b[2]-6,m[1]-b[3]-6)<22)return'scale';if(Math.hypot(m[0]-(b[0]+b[2])/2,m[1]-(b[1]-36))<22)return'rot';return null}
function drawGroupSel(){
  if(K.msel&&K.msel.length)for(const k of K.msel){const b=partBox(k);if(!b)continue;ctx.strokeStyle='#2E9E5B';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.strokeRect(b[0]-3,b[1]-3,b[2]-b[0]+6,b[3]-b[1]+6);ctx.setLineDash([])}
  if(!K.selG)return;const b=groupBox(selKeys());if(!b)return;const x0=b[0]-6,y0=b[1]-6,x1=b[2]+6,y1=b[3]+6,cx=(x0+x1)/2;
  ctx.strokeStyle='#9B5DE5';ctx.lineWidth=3;ctx.setLineDash([10,7]);ctx.strokeRect(x0,y0,x1-x0,y1-y0);ctx.setLineDash([]);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.rect(x1-11,y1-11,22,22);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(cx,y0);ctx.lineTo(cx,y0-30);ctx.stroke();ctx.beginPath();ctx.arc(cx,y0-30,11,0,2*PI);ctx.fill();ctx.stroke();
  ctx.fillStyle='#9B5DE5';ctx.font='800 15px "Baloo 2",sans-serif';ctx.fillText('🔗 group',x0+4,y0-8)}
function makeGroup(keys,label,face){keys=[...new Set(keys)].filter(k=>K.st[k].act>=0);if(keys.length<2){toast('Pick at least 2 parts first: ☑️ Select many, then tap them');return}pushHist();
  K.groups=(K.groups||[]).filter(g=>!(face&&g.face)).map(g=>({...g,m:g.m.filter(k=>!keys.includes(k))})).filter(g=>g.m.length>1);
  const id='g'+Date.now();K.groups.push(face?{id,m:keys,face:true}:{id,m:keys});K.selG=id;K.sel=keys[0];K.msel=[];K.multi=false;K.gBase=null;renderTree();updateSel();syncUI();
  toast(`🔗 ${label||'Group'}: ${keys.length} parts now move, resize and turn together`)}
function deleteSel(){
  if(K.selG){const keys=selKeys();pushHist();keys.forEach(k=>{if(KS[k].f==='Extra')removeExtra(k);else{const o=K.st[k];o.last=o.act;o.act=-1}});
    K.groups=K.groups.filter(g=>g.id!==K.selG);K.selG=null;K.sel=null;kitChanged();syncHist();toast(`🗑️ Removed the group from the stage (${keys.length} parts) · the pictures stay in the library`);return}
  if(K.pick){const f=K.files.find(x=>x.id===K.pick);if(f){pushHist();K.files=K.files.filter(x=>x!==f);K.pick=null;renderTree();syncHist();toast('🗑️ Picture deleted · ↩️ Undo brings it back')}return}
  const k=K.sel,o=k&&K.st[k];if(!o||o.act<0){toast('Tap a part first, then 🗑️ Delete');return}
  pushHist();if(KS[k].f==='Extra')removeExtra(k);else{o.last=o.act;o.act=-1}
  K.sel=null;kitChanged();syncHist();toast(`🗑️ Removed ${KS[k]?KS[k].n.toLowerCase():'it'} from the stage · the picture stays in the library`)}
document.addEventListener('keydown',e=>{if(S.mode!=='kit'||S.step<2||S.step>3)return;if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  if(mod&&key==='g'&&S.step===2){e.preventDefault();if(e.shiftKey)$('ungroupBtn').click();else makeGroup(K.msel.length?K.msel:selKeys());return}
  if(mod&&key==='d'&&S.step===2){e.preventDefault();duplicateSel();return}
  if(!mod&&S.step===2&&(e.code==='BracketLeft'||e.code==='BracketRight')){e.preventDefault();rotateBy((e.code==='BracketLeft'?-1:1)*(e.shiftKey?15:1));return}
  if(mod&&key==='z'&&!e.shiftKey){e.preventDefault();undoK()}else if(mod&&(key==='y'||key==='z'&&e.shiftKey)){e.preventDefault();redoK()}
  else if((e.key==='Delete'||e.key==='Backspace')&&S.step===2){e.preventDefault();deleteSel()}});
function wear(k,i){const o=K.st[k];if(!o||!o.items[i])return;pushHist();o.act=i;K.partsDirty=true;const pk=PAIRK[k];
  if(pk){const p=K.st[pk],j=findVar(p,[o.items[i].name]);if(j>=0)p.act=j}
  K.sel=k;K.blast=false;onEdit&&S.step===4&&onEdit(true);kitChanged();syncUI()}
function zoneAt(m){const Z=K.zones||{};let best=null,bd=1e9;
  for(const s of kitOrder().reverse()){const z=Z[s.k];if(!z)continue;const c=Math.cos(z.rot),sn=Math.sin(z.rot),dx=m[0]-z.x,dy=m[1]-z.y,lx=dx*c+dy*sn,ly=-dx*sn+dy*c;
    if(Math.abs(lx)<=z.w/2&&Math.abs(ly)<=z.h/2){const a=z.w*z.h;if(a<bd){bd=a;best=s.k}}}
  if(best)return best;for(const [k,z] of Object.entries(Z)){const d=Math.hypot(m[0]-z.x,m[1]-z.y);if(d<bd&&d<110){bd=d;best=k}}return best}
function slotPt(k,lx,ly){const o=K.st[k],r=kitItem(KS[k],0,null);if(!r)return null;const im=r.it.f.img,q=o.s*(r.it.k||1),sx=q*(o.flip?-1:1),c=Math.cos(o.rot),sn=Math.sin(o.rot);
  const X=lx*im.width*sx,Y=ly*im.height*q*(o.flipV?-1:1);return[o.x+X*c-Y*sn,o.y+X*sn+Y*c,im,q]}
function handleAt(m){const k=K.sel;if(!k||K.st[k].act<0)return null;const br=slotPt(k,.5,.5);if(!br)return null;const q=br[3],im=br[2],hs=Math.max(16,11);
  if(Math.hypot(m[0]-br[0],m[1]-br[1])<hs+8)return'scale';const o=K.st[k],c=Math.cos(o.rot),sn=Math.sin(o.rot),Y=(-im.height*q/2-30)*(o.flipV?-1:1);const rx=o.x-Y*sn,ry=o.y+Y*c;
  if(Math.hypot(m[0]-rx,m[1]-ry)<hs+8)return'rot';return null}
function dropAt(k,i,m){wear(k,i);setTimeout(()=>{const w=hiddenBehind(k);if(w){layerMove(k,'top');toast(`⏫ Put the ${KS[k].n.toLowerCase()} in front of the ${KS[w.k].n.toLowerCase()} so you can see it. ⏬ To back tucks it under again`)}},50);if(!m||K.snap)return;const o=K.st[k];o.x=m[0];o.y=m[1];o.manual=true;K.partsDirty=true;
  const pk=PAIRK[k];if(pk&&K.st[pk].act>=0&&!K.st[pk].manual){}kitChanged()}
function placeFile(f,k){let o=K.st[k],i=o.items.findIndex(it=>it.f===f);if(i<0){assignTo(f,k);i=o.items.length-1}wear(k,i);toast(`👍 ${KS[k].f} › ${KS[k].n}`)}
function drawZones(t){const Z=K.zones;if(!Z)return;
  for(const s of KSLOTS){const z=Z[s.k],o=K.st[s.k];if(!z||o.act>=0||s.k==='nose'||s.k==='glasses'||s.k==='hair')continue;const hov=K.hoverZone===s.k;
    ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.rot);ctx.fillStyle=hov?'rgba(155,93,229,.35)':'rgba(255,255,255,.5)';ctx.strokeStyle=hov?'#9B5DE5':'rgba(43,35,64,.7)';ctx.lineWidth=hov?4:2.5;ctx.setLineDash([8,6]);
    ctx.beginPath();ctx.roundRect(-z.w/2,-z.h/2,z.w,z.h,Math.min(z.w,z.h)*.45);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.restore();
    if(Math.min(z.w,z.h)>26){ctx.font=`${Math.min(26,Math.min(z.w,z.h)*.55)|0}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=hov?1:.75;ctx.fillText(PARTS_EMO[s.k]||'•',z.x,z.y);ctx.globalAlpha=1;ctx.textAlign='left';ctx.textBaseline='alphabetic'}}}
const PARTS_EMO={head:'🙂',torso:'👕',eyeL:'👁️',eyeR:'👁️',browL:'〰️',browR:'〰️',mouth:'👄',uarmL:'💪',uarmR:'💪',larmL:'💪',larmR:'💪',handL:'✋',handR:'✋',ulegL:'🦵',ulegR:'🦵',llegL:'🦵',llegR:'🦵',shoeL:'👟',shoeR:'👟'};
$('anatSel').innerHTML=Object.entries(ANAT).map(([k,a])=>`<option value="${k}">${a.n}</option>`).join('')+'<option value="learned" disabled>Learned from a picture</option>';
$('anatSel').onchange=e=>{const a=ANAT[e.target.value];if(a)setAnat(a,a.n)};
$('anatLearnBtn').onclick=()=>$('anatFile').click();
$('anatFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)learnAnat(f)};
$('buildBtn').onclick=()=>{pushHist();let n=0;KSLOTS.forEach(s=>{const o=K.st[s.k];if(!o.items.length||o.act>=0)return;const i=s.set?Math.max(0,o.items.findIndex(it=>it.name===VDEF[s.set])):0;o.act=i;n++});K.blast=false;kitChanged();toast(n?`✨ Put on ${n} parts: swap any of them from the library`:'Everything is already on 🙂')};
$('blastBtn').onclick=()=>{K.blast=!K.blast;syncUI()};
$('multiBtn').onclick=()=>{K.multi=!K.multi;if(K.multi){K.msel=[];K.selG=null;K.sel=null;updateSel()}else if(K.msel.length<2)K.msel=[];renderLayers();syncUI();toast(K.multi?'☑️ Tap parts to pick them (green), then 🔗 Group':'☑️ Select many: off')};
$('groupBtn').onclick=()=>makeGroup(K.msel.length?K.msel:selKeys());
$('faceGrpBtn').onclick=()=>makeGroup(KSLOTS.filter(x=>x.bone==='head').map(x=>x.k),'Face group',true);
$('ungroupBtn').onclick=()=>{if(!K.selG){toast('Tap a group first');return}pushHist();K.groups=K.groups.filter(g=>g.id!==K.selG);K.selG=null;K.gBase=null;renderTree();updateSel();syncUI();toast('⛓️ Ungrouped: the parts move one by one again')};
$('snapBtn2').onclick=()=>{K.snap=!K.snap;syncUI();toast(K.snap?'🧲 Parts drop straight into their body spot':'🧲 Off: parts land where you drop them')};
$('guideBtn').onclick=()=>{K.guide=K.guide===false;syncUI()};
$('takeOffBtn').onclick=()=>{if(K.selG){const keys=selKeys();pushHist();keys.forEach(k=>{const o=K.st[k];o.last=o.act;o.act=-1});K.groups=K.groups.filter(g=>g.id!==K.selG);K.selG=null;K.sel=null;kitChanged();toast(`✂️ Took off the group (${keys.length} parts): they are still in the library`);return}const o=K.sel&&K.st[K.sel];if(!o||o.act<0){toast('Tap a part on the stage first, then ✂️');return}pushHist();o.last=o.act;o.act=-1;toast(`✂️ Took off ${KS[K.sel].n}: it is still in the library`);K.sel=null;kitChanged()};
$('clearAllBtn').onclick=()=>{pushHist();KSLOTS.forEach(s=>K.st[s.k].act=-1);K.sel=null;K.blast=false;kitChanged();toast('🧹 Empty body: drag parts back on')};
// tree events
$('treeBody').addEventListener('click',e=>{
  if(e.target.closest('#aiBtn')){aiSort(K.files.filter(inTray));return}
  {const c=e.target.closest('[data-cut]');if(c){const o=K.st[c.dataset.cut];if(o&&o.act>=0)cutOpen(o.items[o.act].f);return}const cf=e.target.closest('[data-cutf]');if(cf){const f=K.files.find(x=>x.id===+cf.dataset.cutf);if(f)cutOpen(f);return}if(e.target.closest('[data-cutall]')){cutAll();return}}
  const tt=e.target.closest('.tt');if(tt){K.pick=K.pick===+tt.dataset.f?null:+tt.dataset.f;renderTree();return}
  const rm=e.target.closest('[data-rm]');if(rm){const k=rm.dataset.rm;pushHist();if(KS[k].f==='Extra'){removeExtra(k);kitChanged();toast('✕ Extra layer removed (the picture is still in its folder)');return}const o=K.st[k];o.last=o.act;o.act=-1;if(K.sel===k)K.sel=null;kitChanged();toast(`✂️ Took ${KS[k].n.toLowerCase()} off the stage: the picture stays in the folder`);return}
  const dp=e.target.closest('[data-dup]');if(dp){const k=dp.dataset.dup,it=K.st[k].items[+dp.dataset.i];if(it){pushHist();const nk=addExtra(it,k);K.sel=nk;K.selG=null;kitChanged();toast('⧉ Added as an extra layer: drag it where you want')}return}
  const ad=e.target.closest('[data-add]');if(ad){K.target=ad.dataset.add;$('kitFiles').click();return}
  const hd=e.target.closest('[data-hide]');if(hd){pushHist();const o=K.st[hd.dataset.hide];if(o.act<0)o.act=Math.min(o.last,o.items.length-1);else{o.last=o.act;o.act=-1}renderTree();return}
  if(e.target.closest('select'))return;
  const v=e.target.closest('.var');if(v){wear(v.dataset.s,+v.dataset.i);return}
  const sl=e.target.closest('.slot');if(sl){if(K.pick){const f=K.files.find(x=>x.id===K.pick);if(f)assignTo(f,sl.dataset.s);K.pick=null;kitChanged()}else{K.sel=sl.dataset.s;renderTree();updateSel()}}
});
$('treeBody').addEventListener('change',e=>{const s=e.target.closest('[data-nm]');if(!s)return;pushHist();const o=K.st[s.dataset.nm];if(o.act>=0)o.items[o.act].name=s.value;renderTree()});
$('treeBody').addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.fo)K.open[d.dataset.fo]=d.open},true);
$('treeBody').addEventListener('dragstart',e=>{const tt=e.target.closest('.tt');if(tt){e.dataTransfer.setData('text/plain','f'+tt.dataset.f);return}const v=e.target.closest('.var');if(v)e.dataTransfer.setData('text/plain','v:'+v.dataset.s+':'+v.dataset.i)});
$('tree').addEventListener('dragover',e=>{e.preventDefault();document.querySelectorAll('.slot.hov').forEach(x=>x.classList.remove('hov'));const sl=e.target.closest('.slot');if(sl)sl.classList.add('hov')});
$('tree').addEventListener('drop',async e=>{e.preventDefault();const sl=e.target.closest('.slot'),tgt=sl&&sl.dataset.s,txt=e.dataTransfer.getData('text/plain');
  if(txt&&txt[0]==='f'&&tgt){const f=K.files.find(x=>x.id===+txt.slice(1));if(f){assignTo(f,tgt);kitChanged()}return}
  const fl=[...e.dataTransfer.files];if(fl.length)await ingest(fl,tgt)});
async function ingest(list,target){
  const out=[];let man=null;
  for(const f of list)if(/(^|\/)parts\.json$/i.test(f.webkitRelativePath||f.name)){try{man=JSON.parse(await f.text())}catch(e){}}for(const f of list){if(/\.zip$/i.test(f.name)){try{await loadJSZip();const z=await JSZip.loadAsync(f);for(const [p,en] of Object.entries(z.files)){if(/(^|\/)parts\.json$/i.test(p)&&!en.dir){try{man=JSON.parse(await en.async('string'))}catch(e){}continue}if(en.dir||!isImg(p)||/__MACOSX|(^|\/)\./.test(p))continue;out.push({name:p,blob:await en.async('blob')})}}catch(er){toast('Could not open that zip 🙈')}}
    else if(isImg(f.name)||/^image\//.test(f.type))out.push({name:f.webkitRelativePath||f.name,blob:f})}
  if(!out.length){toast('No pictures found');return}
  if(S.mode!=='kit'){startKit();}
  pushHist();K.hT=0;
  if(man&&Array.isArray(man.parts)){const strip=n=>n.replace(/^.*?(Head|Body|Arm_left|Arm_right|Leg_left|Leg_right)\//i,'$1/').toLowerCase();
    const byFile={};man.parts.forEach(p=>{if(KS[p.slot])(byFile[strip(p.file)]=byFile[strip(p.file)]||[]).push(p)});
    out.forEach(o=>{const m=byFile[strip(o.name)];if(m)o.map=m.map(p=>[p.slot,p.variant||null])});
    const fresh=await addFiles(out,target,true);placeFromManifest(man.parts.filter(p=>KS[p.slot]),man.joints);toast(`📦 Parts kit loaded: ${out.length} pictures, skeleton included`);if(fresh&&fresh.length)await aiSort(fresh);return}
  const fresh=await addFiles(out,target);
  if(fresh&&fresh.length)await aiSort(fresh);
}
$('kImgBtn').onclick=()=>{K.target=null;$('kitFiles').click()};
$('kDirBtn').onclick=()=>$('kitDir').click();
$('kZipBtn').onclick=()=>$('kitZip').click();
['kitFiles','kitDir','kitZip'].forEach(id=>$(id).onchange=async e=>{const fl=[...e.target.files];e.target.value='';const t=id==='kitFiles'?K.target:null;K.target=null;if(fl.length)await ingest(fl,t)});
const gSlide=(f,a)=>{const keys=selKeys();if(!keys.length)return;if(!K.gBase||K.gBase.id!==K.selG){K.gBase={id:K.selG,keys,...gBaseOf(keys),f:1,a:0}}const G=K.gBase;if(f!=null)G.f=f;if(a!=null)G.a=a;applyG(G.keys,G.base,G.c,G.f,G.a)};
$('selSize').oninput=e=>{if(K.selG){gSlide(+e.target.value,null);return}const o=K.st[K.sel];if(o){o.s=o.s0*+e.target.value;o.manual=true}};
$('selRot').oninput=e=>{if(K.selG){gSlide(null,+e.target.value*PI/180);syncDeg();return}const o=K.st[K.sel];if(o){o.rot=+e.target.value*PI/180;o.manual=true}syncDeg()};
const normD=d=>{d=((d+180)%360+360)%360-180;return Math.round(d*10)/10};
function curDeg(){if(K.selG){const k=selKeys()[0];return k?normD(K.st[k].rot*180/PI):0}const o=K.sel&&K.st[K.sel];return o?normD(o.rot*180/PI):0}
function syncDeg(){const el=$('selDeg');if(el&&document.activeElement!==el)el.value=Math.round(curDeg())}
// turn by some degrees: one part turns on its centre, a group turns around the group's centre
function rotateBy(deg,abs){const keys=selKeys();if(!keys.length){toast('Tap a part or a group first');return}pushHist();
  if(keys.length>1||K.selG){const G=gBaseOf(keys),a=(abs?deg-curDeg():deg)*PI/180;applyG(keys,G.base,G.c,1,a);K.gBase=null}
  else{const o=K.st[keys[0]];o.rot=abs?deg*PI/180:o.rot+deg*PI/180;o.manual=true;$('selRot').value=Math.round(normD(o.rot*180/PI))}
  K.partsDirty=true;syncDeg()}
document.querySelectorAll('.rb').forEach(b=>b.onclick=()=>{const d=+b.dataset.rot;d===0?rotateBy(0,true):rotateBy(d)});
$('selDeg').onchange=e=>{const v=+e.target.value;if(isFinite(v))rotateBy(normD(v),true)};
$('selFlip').onclick=()=>{if(K.selG){const keys=selKeys(),b=groupBox(keys);if(!b)return;pushHist();const cx=(b[0]+b[2])/2;keys.forEach(k=>{const o=K.st[k];o.x=2*cx-o.x;o.flip=!o.flip;o.rot=-o.rot;o.manual=true});K.gBase=null;return}const o=K.st[K.sel];if(o){pushHist();o.flip=!o.flip;o.manual=true}};
$('selFlipV').onclick=()=>{if(K.selG){const keys=selKeys(),b=groupBox(keys);if(!b)return;pushHist();const cy=(b[1]+b[3])/2;keys.forEach(k=>{const o=K.st[k];o.y=2*cy-o.y;o.flipV=!o.flipV;o.rot=-o.rot;o.manual=true});K.gBase=null;return}const o=K.st[K.sel];if(o){pushHist();o.flipV=!o.flipV;o.manual=true}};
['selSize','selRot'].forEach(id=>{$(id).addEventListener('pointerdown',()=>pushHist());$(id).addEventListener('keydown',()=>pushHist())});
$('undoBtn2').onclick=$('undoBtn3').onclick=()=>undoK();$('redoBtn2').onclick=$('redoBtn3').onclick=()=>redoK();$('delBtn').onclick=()=>deleteSel();
const worn=()=>kitOrder(false).filter(x=>K.st[x.k].act>=0);
function layerMove(k,how){pushHist();const L=worn(),i=L.findIndex(x=>x.k===k);if(i<0)return;const o=K.st[k],zOf=x=>kz(x,false);
  if(how==='top')o.zo+=zOf(L[L.length-1])-zOf(L[i])+.1;
  else if(how==='bottom')o.zo-=zOf(L[i])-zOf(L[0])+.1;
  else if(how==='up'&&i<L.length-1)o.zo+=zOf(L[i+1])-zOf(L[i])+.05;
  else if(how==='down'&&i>0)o.zo-=zOf(L[i])-zOf(L[i-1])+.05;
  renderLayers()}
function renderLayers(){const L=worn().reverse();$('layerList').innerHTML=L.length?L.map(x=>{const o=K.st[x.k];const g=grpOf(x.k);return`<div class="lyr${(K.selG?g&&g.id===K.selG:K.sel===x.k)?' sel':''}${K.msel.includes(x.k)?' pick':''}" data-l="${x.k}">${g?'<b title="In a group">🔗</b>':''}<img alt="" src="${o.items[o.act].f.url}"><span>${esc(x.f)} › ${esc(x.n)}</span><button class="mini" data-lm="up" aria-label="Move up">⬆</button><button class="mini" data-lm="down" aria-label="Move down">⬇</button></div>`}).join(''):'<span class="empty">Parts you put on show here.</span>'}
$('layerList').onclick=e=>{const r=e.target.closest('.lyr');if(!r)return;const b=e.target.closest('[data-lm]');if(b){layerMove(r.dataset.l,b.dataset.lm);return}const k=r.dataset.l;
  if(K.multi||e.shiftKey){K.msel=K.msel.includes(k)?K.msel.filter(x=>x!==k):[...K.msel,k];K.selG=null;K.sel=k;renderTree();updateSel();syncUI();return}
  const g=grpOf(k);K.selG=g?g.id:null;K.gBase=null;K.msel=[];K.sel=k;renderTree();updateSel();syncUI()};
const gLayer=how=>{const ks=selKeys().sort((a,b)=>kz(KS[a],false)-kz(KS[b],false));(how==='top'||how==='down'?ks:ks.reverse()).forEach(k=>layerMove(k,how))};
$('selTop').onclick=()=>K.selG?gLayer('top'):K.sel&&layerMove(K.sel,'top');$('selBottom').onclick=()=>K.selG?gLayer('bottom'):K.sel&&layerMove(K.sel,'bottom');
$('selUp').onclick=()=>K.selG?gLayer('up'):K.sel&&layerMove(K.sel,'up');$('selDown').onclick=()=>K.selG?gLayer('down'):K.sel&&layerMove(K.sel,'down');
// is the picked part mostly hidden behind parts in front of it?
function hiddenBehind(k){const box=x=>{const o=K.st[x],r=kitItem(KS[x],0,null);if(!r)return null;const im=r.it.f.img,w=im.width*o.s/2,h=im.height*o.s/2;return[o.x-w,o.y-h,o.x+w,o.y+h]};
  const me=box(k);if(!me)return null;const L=worn(),i=L.findIndex(x=>x.k===k);let cov=0,who=null;const A=(me[2]-me[0])*(me[3]-me[1]);
  for(const x of L.slice(i+1)){const b=box(x.k);if(!b)continue;const ow=Math.max(0,Math.min(me[2],b[2])-Math.max(me[0],b[0])),oh=Math.max(0,Math.min(me[3],b[3])-Math.max(me[1],b[1]));if(ow*oh/A>cov){cov=ow*oh/A;who=x}}
  return cov>.45?who:null}
$('selClear').onclick=async()=>{const o=K.st[K.sel];if(!o||o.act<0)return;pushHist();const f=o.items[o.act].f,im=f.img;
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);let id;try{id=g.getImageData(0,0,c.width,c.height)}catch(e){toast('Cannot change this picture');return}
  const d=id.data;for(let i=0;i<d.length;i+=4)if(Math.min(d[i],d[i+1],d[i+2])>232)d[i+3]=0;g.putImageData(id,0,0);const nf={...f,id:++K.uid,url:c.toDataURL()};nf.img=await loadImg(nf.url);(K.fmap||(K.fmap={}))[nf.id]=nf;KSLOTS.forEach(x=>K.st[x.k].items.forEach(it=>{if(it.f===f)it.f=nf}));K.files=K.files.map(x=>x===f?nf:x);renderTree();toast('🫧 White is see-through now')};
$('pivBtn').onclick=()=>{K.pivots=!K.pivots;syncUI()};
$('arrBtn').onclick=()=>{pushHist();KSLOTS.forEach(s=>{const o=K.st[s.k];o.manual=false;o.rot=0;o.zo=0});K.jman=false;kitChanged();toast('🪄 Arranged!')};
$('kitDoneBtn').onclick=()=>{if(!KSLOTS.some(x=>K.st[x.k].act>=0)){toast('Drag some parts onto the body first 🙂');return}K.sel=null;goStep(3);toast('🦴 Skeleton made from your parts: drag any dot to fix it')};
$('hands').onclick=e=>{const b=e.target.closest('[data-h]');if(b)setHands(b.dataset.h)};
$('sayBtn').onclick=()=>{const txt=$('sayTxt').value.trim()||'Hello friends! Welcome to my show.';
  K.say={seq:textVis(txt),t0:performance.now()/1000,rate:13};
  try{if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.rate=.95;speechSynthesis.speak(u)}}catch(e){}};
/* ---------- AI sorting: Claude looks at each picture and files it ---------- */
let SAMPLE;
// AI that looks at pictures, always free: inside the Claude page it uses the viewer's own Claude; on the website it uses Chrome's built-in AI (Gemini Nano, runs on the computer itself)
const NANO_IO={expectedInputs:[{type:'text',languages:['en']},{type:'image'}],expectedOutputs:[{type:'text',languages:['en']}]};
const CHROME_AI={perImage:true,sess:null,
  async ready(){try{if(!('LanguageModel' in self))return'unavailable';return await LanguageModel.availability(NANO_IO)}catch(e){return'unavailable'}},
  async session(){if(this.sess)return this.sess;this.sess=await LanguageModel.create({...NANO_IO,monitor(m){m.addEventListener('downloadprogress',e=>toast(`🤖 Getting Chrome's built-in AI ready (first time only)… ${Math.round(e.loaded*100)}%`))}});return this.sess},
  async ask(prompt,img,schema){const base=await this.session(),s=await base.clone();try{const r=await s.prompt([{role:'user',content:[{type:'text',value:prompt},{type:'image',value:img}]}],schema?{responseConstraint:schema}:{});return JSON.parse(r)}finally{s.destroy&&s.destroy()}}};
const toImgAI=f=>{const im=f.img,T=256,c=document.createElement('canvas');c.width=c.height=T;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,T,T);const s=Math.min((T-24)/im.width,(T-24)/im.height,4);g.drawImage(im,(T-im.width*s)/2,(T-im.height*s)/2,im.width*s,im.height*s);return c};
const ONE_PROMPT=`This picture is ONE separate piece of a cut-out 2D cartoon puppet. Which piece is it?
head = head base (may have hair, ears, face); hair = hair only; nose; eye = one eye (may be closed); brow = one eyebrow; mouth; glasses (also hats); torso = body/shirt/hoodie without arms; upper_arm = upper sleeve; lower_arm = forearm or sleeve with a cuff; hand; upper_leg = thigh; lower_leg = shin with a cuff or ankle; shoe; other = pupil, tiny bit or unclear.
variant only for eye (open|happy|blink|angry|wide|sad), mouth (smile|sad|worried|wow|ah|oh|ee|oo|mbp|fv|lth|shock), hand (relaxed|wave|thumbs|peace|point|fist), lower_arm (straight|bent); otherwise "none".
side = which side of the picture the piece sits on when the character faces us (left|right), or "none" if you can't tell or it is not a left/right piece.`;
const ONE_SCHEMA={type:'object',properties:{part:{type:'string',enum:['head','hair','nose','eye','brow','mouth','glasses','torso','upper_arm','lower_arm','hand','upper_leg','lower_leg','shoe','other']},variant:{type:'string'},side:{type:'string',enum:['left','right','none']}},required:['part','variant','side']};
async function getSample(){if(SAMPLE!==undefined)return SAMPLE;try{SAMPLE=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){SAMPLE=null}if(!SAMPLE&&await CHROME_AI.ready()!=='unavailable')SAMPLE=CHROME_AI;return SAMPLE}
async function sheetFor(files){
  const T=220,cols=5,rows=Math.ceil(files.length/cols),c=document.createElement('canvas');c.width=cols*T;c.height=rows*T;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  files.forEach((f,i)=>{const x=(i%cols)*T,y=Math.floor(i/cols)*T,im=f.img,s=Math.min((T-44)/im.width,(T-56)/im.height,3),w=im.width*s,h=im.height*s;
    g.fillStyle='#E9E6DF';g.fillRect(x+4,y+4,T-8,T-8);g.drawImage(im,x+(T-w)/2,y+30+(T-34-h)/2,w,h);
    g.fillStyle='#D81B60';g.fillRect(x+4,y+4,40,26);g.fillStyle='#fff';g.font='bold 19px sans-serif';g.fillText(String(i+1),x+10,y+24)});
  return new Promise(r=>c.toBlob(r,'image/png'));
}
const AIPROMPT=n=>`You are sorting the separate pieces of a cut-out 2D cartoon puppet so they can be rigged.
The image is a sheet of ${n} numbered tiles; the number is in the pink box at each tile's top-left corner. Each tile shows ONE piece.
For every tile, say which piece it is:
- part: one of head (the head base, with or without a face; may include hair and ears), hair (only if hair is a separate piece), nose, eye (one eye, may include eyelid, brow or a bag), brow (an eyebrow on its own), mouth, glasses (also hats and other head accessories), torso (body, shirt, hoodie, jacket), upper_arm, lower_arm (forearm or sleeve with a cuff, straight or bent), hand, upper_leg (thigh, hip end at the top), lower_leg (shin, usually with a trouser cuff or ankle at the bottom), shoe, other (pupils on their own, tiny fragments, or anything unclear).
- variant, only for these parts (else null): eye: open|happy|blink|angry|wide|sad (happy = closed upward curve, blink = closed or squinting); brow: normal|up|down; mouth: smile|sad|worried|wow|ah|oh|ee|oo|mbp|fv|lth|shock (ah = wide open, oh = round open, ee = wide with teeth, oo = small round, mbp = lips pressed closed, fv = top teeth on lip, lth = tongue showing, shock = very wide scream, wow = small open o); hand: relaxed|wave|thumbs|peace|point|fist; lower_arm: straight|bent.
- side, only for eye, brow, upper_arm, lower_arm, hand, upper_leg, lower_leg, shoe: "left" or "right" meaning the side of the picture (the viewer's left or right) the piece would sit on when the character faces us, or null if you cannot tell. Hints: a single eye or brow often carries a tiny bit of nose or face on the side nearest the face centre, so an eye with that bit on its right is the left eye; a shoe's toe usually points away from the body's centre.
Answer with JSON only, no other text: {"items":[{"n":1,"part":"eye","variant":"open","side":"left"}]} with one entry for every tile from 1 to ${n}.`;
const PART2={head:'head',face:'head',hair:'hair',nose:'nose',eye:'eye',brow:'brow',eyebrow:'brow',mouth:'mouth',glasses:'glasses',hat:'glasses',torso:'torso',body:'torso',upper_arm:'uarm',lower_arm:'larm',forearm:'larm',hand:'hand',upper_leg:'uleg',lower_leg:'lleg',shoe:'shoe',foot:'shoe'};
const SIDED=['eye','brow','uarm','larm','hand','uleg','lleg','shoe'],MIRROR=['hand','larm','shoe'];
const validVar=(k,v)=>{const s=KS[k].set;return s&&v&&VAR[s][v]?v:null};
function applyAI(res){
  let n=0;const groups={};
  for(const r of res){const base=PART2[r.part];if(!base)continue;
    if(!SIDED.includes(base)){assignTo(r.f,base,validVar(base,r.variant));n++;continue}
    const key=base+'|'+(r.variant||'');(groups[key]=groups[key]||[]).push(r)}
  for(const [key,g] of Object.entries(groups)){const base=key.split('|')[0],used={L:0,R:0};
    g.forEach(r=>{r.sd=r.side==='left'?'L':r.side==='right'?'R':null;if(r.sd)used[r.sd]++});
    g.forEach(r=>{if(!r.sd){r.sd=used.L<=used.R?'L':'R';used[r.sd]++}});
    g.forEach(r=>{assignTo(r.f,base+r.sd,validVar(base+r.sd,r.variant));n++});
    if(MIRROR.includes(base)&&(!used.L||!used.R)){const miss=used.L?'R':'L',empty=!K.st[base+miss].items.length;g.forEach(r=>assignTo(r.f,base+miss,validVar(base+miss,r.variant),empty))}}
  KSLOTS.forEach(s=>{const o=K.st[s.k];if(!o.items.length)return;
    if(s.set){const i=o.items.findIndex(it=>it.name===VDEF[s.set]);if(i>0)o.items.unshift(o.items.splice(i,1)[0])}
    if(s.set==='hands'){const b=o.items[0].f.img,bm=Math.max(b.width,b.height);o.items.forEach(it=>it.k=bm/Math.max(it.f.img.width,it.f.img.height))}});
  return n;
}
async function aiSort(files){
  if(!files.length)return;
  const sample=await getSample();
  if(!sample){toast('🤖 AI sorting needs Chrome on a computer with built-in AI. On this device, drag the pictures into folders, or name them like hand_left.png');return}
  try{const lim=await sample.limits();if(lim&&!lim.images){toast('🤖 AI picture sorting is not available right now');return}}catch(e){}
  K.aiBusy=true;renderTree();const res=[];
  try{
    for(let b=0;b<files.length;b+=20){const batch=files.slice(b,b+20);
      K.aiMsg=`🤖 Looking at pictures ${b+1}–${b+batch.length} of ${files.length}…`;renderTree();toast(K.aiMsg);
      if(sample.perImage){for(let i=0;i<batch.length;i++){const f=batch[i];K.aiMsg=`🤖 Looking at picture ${b+i+1} of ${files.length}…`;renderTree();if(i%5===0)toast(K.aiMsg);
        try{const r=await sample.ask(ONE_PROMPT,toImgAI(f),ONE_SCHEMA);res.push({f,part:String(r.part||'').toLowerCase(),variant:r.variant&&r.variant!=='none'?String(r.variant).toLowerCase():null,side:r.side&&r.side!=='none'?r.side:null})}catch(e){if(i===0&&b===0)throw e}}continue}
      const out=await sample.json(AIPROMPT(batch.length),{images:[await sheetFor(batch)],modelTier:'default'});
      const arr=out&&Array.isArray(out.items)?out.items:Array.isArray(out)?out:[];
      arr.forEach(r=>{const f=batch[(r.n|0)-1];if(f)res.push({f,part:String(r.part||'').toLowerCase().replace(/[\s-]+/g,'_'),variant:r.variant?String(r.variant).toLowerCase():null,side:r.side?String(r.side).toLowerCase():null})})}
  }catch(e){K.aiBusy=false;renderTree();toast(e&&e.code==='rate_limited'?'🤖 Busy right now: try “Sort with AI” again in a minute':e&&e.name==='NotAllowedError'?'🤖 Chrome did not let the built-in AI start: tap “Sort with AI” again':e&&e.name==='NotSupportedError'?'🤖 Chrome\'s built-in AI cannot look at pictures on this computer: drag them in by hand':e&&e.code==='not_granted'?'🤖 AI sorting was not allowed: drag the pictures in by hand':'🤖 AI sorting stopped: drag the rest in by hand');if(!res.length)return}
  pushHist();const n=applyAI(res);K.aiBusy=false;K.aiMsg='';autoArrange();renderTree();updateSel();
  const left=K.files.filter(inTray).length;toast(`🤖 AI put ${n} pictures in folders${left?` · ${left} extras left in New files`:''}!`);
}

/* ================= v4: real moves, joints, skeleton, faces, parts generator ================= */
let DLNS;async function getDL(){if(DLNS!==undefined)return DLNS;try{DLNS=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){DLNS=null}return DLNS}
async function saveFile(name,data){const dl=await getDL();if(!dl){try{const b=data instanceof Blob?data:new Blob([data]),u=URL.createObjectURL(b),A=document.createElement('a');A.href=u;A.download=name;document.body.appendChild(A);A.click();A.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('💾 Saved '+name);return true}catch(e){toast('Could not save the file here');return false}}
  try{await dl.save({filename:name,data});toast('💾 Saved '+name);return true}catch(e){toast(e&&e.code==='declined'?'Not saved':e&&e.code==='rate_limited'?'Please wait a moment and try again':'Could not save the file here');return false}}

/* ---- motion capture (BVH) ---- */
const MB=['spine','head','uarmL','larmL','uarmR','larmR','ulegL','llegL','ulegR','llegR'];
function parseBVH(txt){
  const tok=txt.replace(/\r/g,'').split(/\s+/).filter(Boolean);let p=0;const joints=[],st=[];
  while(p<tok.length){const t=tok[p++];
    if(t==='ROOT'||t==='JOINT'){const j={name:tok[p++],parent:st[st.length-1]||null,off:[0,0,0],ch:[]};joints.push(j);st.push(j)}
    else if(t==='End'){p++;const j={name:'_end',parent:st[st.length-1],off:[0,0,0],ch:[],end:true};joints.push(j);st.push(j)}
    else if(t==='OFFSET'){st[st.length-1].off=[+tok[p],+tok[p+1],+tok[p+2]];p+=3}
    else if(t==='CHANNELS'){const n=+tok[p++];st[st.length-1].ch=tok.slice(p,p+n);p+=n}
    else if(t==='}')st.pop();else if(t==='MOTION')break}
  while(p<tok.length&&tok[p]!=='Frames:')p++;const nf=+tok[p+1];p+=2;while(p<tok.length&&tok[p]!=='Time:')p++;const ft=+tok[p+1];p+=2;
  const nc=joints.reduce((a,j)=>a+j.ch.length,0),frames=[];for(let f=0;f<nf&&p+nc<=tok.length;f++){frames.push(tok.slice(p,p+nc).map(Number));p+=nc}
  if(!joints.length||!frames.length)throw new Error('Not a BVH motion file');
  return{joints,frames,ft:ft||1/30};
}
function bvhWorld(b,fr){
  const rot=(ax,d)=>{const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return ax==='X'?[1,0,0,0,c,-s,0,s,c]:ax==='Y'?[c,0,s,0,1,0,-s,0,c]:[c,-s,0,s,c,0,0,0,1]};
  const mul=(a,b)=>{const o=new Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)o[r*3+c]=a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c];return o};
  const mv=(a,v)=>[a[0]*v[0]+a[1]*v[1]+a[2]*v[2],a[3]*v[0]+a[4]*v[1]+a[5]*v[2],a[6]*v[0]+a[7]*v[1]+a[8]*v[2]];
  let k=0;const W=new Map();
  for(const j of b.joints){const t=j.off.slice();let R=[1,0,0,0,1,0,0,0,1];
    for(const c of j.ch){const v=fr[k++],ax=c[0].toUpperCase();if(/position/i.test(c))t['XYZ'.indexOf(ax)]+=v;else R=mul(R,rot(ax,v))}
    const P=j.parent&&W.get(j.parent);
    if(P){const d=mv(P.R,t);W.set(j,{p:[P.p[0]+d[0],P.p[1]+d[1],P.p[2]+d[2]],R:mul(P.R,R)})}else W.set(j,{p:t,R})}
  return W;
}
const BVHMAP={hip:['hips','hip','pelvis','root'],neck:['neck','neck1','lowerneck'],head:['head'],
  shoulderL:['rightarm','rightupperarm','rshldr','r_upperarm','rightshoulder'],elbowL:['rightforearm','rightelbow','rforearm','rightlowerarm'],handL:['righthand','rightwrist','rhand'],
  shoulderR:['leftarm','leftupperarm','lshldr','l_upperarm','leftshoulder'],elbowR:['leftforearm','leftelbow','lforearm','leftlowerarm'],handR:['lefthand','leftwrist','lhand'],
  hipL:['rightupleg','righthip','rthigh','rightupperleg'],kneeL:['rightleg','rightknee','rshin','rightlowerleg'],footL:['rightfoot','rightankle','rfoot'],
  hipR:['leftupleg','lefthip','lthigh','leftupperleg'],kneeR:['leftleg','leftknee','lshin','leftlowerleg'],footR:['leftfoot','leftankle','lfoot']};
function bvhToMotion(txt,name,fps=15,maxSec=12){
  const b=parseBVH(txt),by=n=>b.joints.find(j=>j.name.toLowerCase()===n);
  const J={};for(const [k,al] of Object.entries(BVHMAP)){for(const a of al){const j=by(a);if(j){J[k]=j;break}}}
  if(!J.hip)J.hip=b.joints[0];
  const miss=['neck','head','shoulderL','elbowL','handL','shoulderR','elbowR','handR','hipL','kneeL','footL','hipR','kneeR','footR'].filter(k=>!J[k]);
  if(miss.length)throw new Error('Missing joints: '+miss.join(', '));
  const W0=bvhWorld(b,b.frames[0]),P0=k=>W0.get(J[k]).p,sub=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2]],dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2];
  const hv=sub(P0('head'),P0('hip')),ax=[0,1,2].sort((i,j)=>Math.abs(hv[j])-Math.abs(hv[i]))[0],up=[0,0,0];up[ax]=Math.sign(hv[ax])||1;
  let ac=sub(P0('shoulderR'),P0('shoulderL'));const a2=sub(P0('hipR'),P0('hipL'));ac=[ac[0]+a2[0],ac[1]+a2[1],ac[2]+a2[2]];
  const u=dot(ac,up);ac=[ac[0]-u*up[0],ac[1]-u*up[1],ac[2]-u*up[2]];const n=Math.hypot(...ac)||1;ac=ac.map(v=>v/n);
  const to2=p=>[dot(p,ac),-dot(p,up)];
  const legLen=Math.hypot(...sub(P0('hipL'),P0('kneeL')))+Math.hypot(...sub(P0('kneeL'),P0('footL')))||1;
  const step=Math.max(1,Math.round(1/(b.ft*fps))),realFps=1/(b.ft*step),last=Math.min(b.frames.length,Math.round(maxSec/b.ft));
  const PAIRS={spine:['hip','neck'],head:['neck','head'],uarmL:['shoulderL','elbowL'],larmL:['elbowL','handL'],uarmR:['shoulderR','elbowR'],larmR:['elbowR','handR'],ulegL:['hipL','kneeL'],llegL:['kneeL','footL'],ulegR:['hipR','kneeR'],llegR:['kneeR','footR']};
  let h0=null;const out=[];
  for(let f=0;f<last;f+=step){const W=bvhWorld(b,b.frames[f]),q={};for(const k in J)q[k]=to2(W.get(J[k]).p);if(!h0)h0=q.hip;
    const row=MB.map(bn=>{const [a,c]=PAIRS[bn];return+Math.atan2(q[c][1]-q[a][1],q[c][0]-q[a][0]).toFixed(3)});
    row.push(+((q.hip[0]-h0[0])/legLen).toFixed(3),+((q.hip[1]-h0[1])/legLen).toFixed(3));out.push(row)}
  return{name,fps:+realFps.toFixed(3),frames:out};
}
let MOTIONS=[];
fetch('motions.json').then(r=>r.ok?r.json():[]).then(m=>{MOTIONS=Array.isArray(m)?m:[];renderMoc()}).catch(()=>renderMoc());
function renderMoc(){$('mocap').innerHTML=MOTIONS.length?MOTIONS.map((m,i)=>`<button class="btn" data-m="${i}"><span class="e">${esc(m.e||'🎞️')}</span>${esc(m.name)}</button>`).join(''):'<span class="empty">Loading real moves…</span>'}
function mocPose(m,tt){
  const n=m.frames.length,x=Math.max(0,tt*m.fps),i=Math.floor(x)%n,u=n>1&&i<n-1?x-Math.floor(x):0,a=m.frames[i],b=m.frames[Math.min(n-1,i+1)];
  const P=newPose(),R=S.rig,wOf=k=>(BONES[k].pi>=0?wOf(BONES[k].pi):P.rot)+R.bones[k].lr+P.off[k];
  MB.forEach((bn,j)=>{const k=BI[bn],ang=a[j]+normA(b[j]-a[j])*u,pw=BONES[k].pi>=0?wOf(BONES[k].pi):P.rot;P.off[k]=normA(ang-pw-R.bones[k].lr)});
  const leg=R.bones[BI.ulegL].len+R.bones[BI.llegL].len;
  P.rx=Math.max(-LW/2+80,Math.min(LW/2-80,(a[10]+(b[10]-a[10])*u)*leg));P.ry=Math.max(-300,Math.min(150,(a[11]+(b[11]-a[11])*u)*leg));
  return P;
}
$('mocap').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=MOTIONS[+b.dataset.m];if(!m)return;
  if(S.play==='mocap'&&S.moc===m){stopPlay();return}S.play='mocap';S.moc=m;S.preset=null;S.t0=performance.now()/1000;syncUI()};
$('bvhBtn').onclick=()=>$('bvhFile').click();
$('bvhFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const m=bvhToMotion(await f.text(),f.name.replace(/\.bvh$/i,'').slice(0,24),15,12);m.e='🎞️';MOTIONS.push(m);renderMoc();toast(`🎞️ Added “${m.name}”: ${m.frames.length} poses`)}
  catch(er){toast('🙈 '+(er&&er.message?er.message:'Could not read that motion file'))}};

/* ---- joints: limits, angle readout, steady elbows ---- */
const LIM={spine:.9,head:1.05,larmL:2.7,larmR:2.7,llegL:2.5,llegR:2.5,ulegL:2.2,ulegR:2.2};
const JLABEL={neck:'Body',head:'Head',elbowL:'Shoulder',elbowR:'Shoulder',handL:'Elbow',handR:'Elbow',kneeL:'Hip',kneeR:'Hip',footL:'Knee',footR:'Knee'};
function clampOff(P){for(const [n,l] of Object.entries(LIM)){const i=BI[n];P.off[i]=Math.max(-l,Math.min(l,normA(P.off[i])))}}
function angleReadout(j){const f=fk(S.pose),bi=JB[j];if(bi==null)return null;const up=BONES[bi].pi;
  let deg;if(['handL','handR','footL','footR'].includes(j)){deg=Math.round(Math.abs(normA(f.wa[bi]-f.wa[up]))*180/PI);return{p:f.jp[BONES[bi].a],txt:`${JLABEL[j]} bend ${deg}°`}}
  deg=Math.round(normA(f.wa[bi]-S.rig.bones[bi].wr)*180/PI);return{p:f.jp[BONES[bi].a],txt:`${JLABEL[j]||'Turn'} ${deg>0?'+':''}${deg}°`}}
function drawReadout(){const r=S.readout;if(!r)return;ctx.font='800 18px "Baloo 2",sans-serif';const w=ctx.measureText(r.txt).width+20,x=Math.min(LW-w-6,Math.max(6,r.p[0]+24)),y=Math.max(6,r.p[1]-46);
  ctx.fillStyle='#2B2340';ctx.beginPath();ctx.roundRect(x,y,w,30,15);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(r.txt,x+10,y+21)}

/* ---- kit skeleton step ---- */
// the drawn shape's long axis (ignores empty margins and diagonal drawings)
function axisOf(im){if(im._ax)return im._ax;const sc=Math.min(1,120/Math.max(im.width,im.height)),w=Math.max(2,Math.round(im.width*sc)),h=Math.max(2,Math.round(im.height*sc));
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);let d;try{d=g.getImageData(0,0,w,h).data}catch(e){return im._ax={a:[0,-.5],b:[0,.5],c:[0,0]}}
  let n=0,sx=0,sy=0;const P=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){P.push(x,y);n++;sx+=x;sy+=y}
  if(n<8)return im._ax={a:[0,-.5],b:[0,.5],c:[0,0]};const mx=sx/n,my=sy/n;let xx=0,yy=0,xy=0;for(let i=0;i<P.length;i+=2){const X=P[i]-mx,Y=P[i+1]-my;xx+=X*X;yy+=Y*Y;xy+=X*Y}
  const th=.5*Math.atan2(2*xy,xx-yy);let ux=Math.cos(th),uy=Math.sin(th);if(uy<0||Math.abs(uy)<1e-6&&ux<0){ux=-ux;uy=-uy}
  const pr=[];for(let i=0;i<P.length;i+=2)pr.push((P[i]-mx)*ux+(P[i+1]-my)*uy);pr.sort((a,b)=>a-b);const lo=pr[Math.floor(pr.length*.015)],hi=pr[Math.floor(pr.length*.985)];
  const N=(x,y)=>[(x+.5)/w-.5,(y+.5)/h-.5];return im._ax={a:N(mx+ux*lo,my+uy*lo),b:N(mx+ux*hi,my+uy*hi),c:N(mx,my)}}
function slotEnds(k){const o=K.st[k];if(!o||o.act<0)return null;const r=kitItem(KS[k],0,null);if(!r)return null;const A=axisOf(r.it.f.img);
  const at=u=>slotPt(k,A.a[0]+(A.b[0]-A.a[0])*u,A.a[1]+(A.b[1]-A.a[1])*u);const top=at(0),bot=at(1);
  return{top,bot,at:u=>at(u).slice(0,2),c:slotPt(k,A.c[0],A.c[1]).slice(0,2)}}
function fitSkeleton(){
  if(!K.joints)autoArrange();const J=K.joints,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  for(const sd of ['L','R']){const ua=slotEnds('uarm'+sd),la=slotEnds('larm'+sd),ul=slotEnds('uleg'+sd),ll=slotEnds('lleg'+sd);
    if(ua)J['shoulder'+sd]=ua.at(.07);
    if(ua&&la){J['elbow'+sd]=mid(ua.at(.95),la.at(.05));J['hand'+sd]=la.at(.95)}else if(ua){J['elbow'+sd]=ua.at(.5);J['hand'+sd]=ua.at(.95)}else if(la)J['hand'+sd]=la.at(.95);
    if(ul)J['hip'+sd]=ul.at(.06);
    if(ul&&ll){J['knee'+sd]=mid(ul.at(.95),ll.at(.05));J['foot'+sd]=ll.at(.95)}else if(ul){J['knee'+sd]=ul.at(.5);J['foot'+sd]=ul.at(.95)}else if(ll)J['foot'+sd]=ll.at(.95)}
  const to=slotEnds('torso'),hd=slotEnds('head');
  if(to)J.neck=to.at(.04);else if(hd)J.neck=hd.at(.97);
  if(slotEnds('ulegL')&&slotEnds('ulegR'))J.hip=[(J.hipL[0]+J.hipR[0])/2,Math.min(J.hipL[1],J.hipR[1])-6];else if(to)J.hip=to.at(.9);
  if(hd)J.head=hd.c;
  K.jman=true;S.joints=J;
}
const BONENAME={spine:'Body',head:'Head',uarmL:'Left upper arm',larmL:'Left lower arm',uarmR:'Right upper arm',larmR:'Right lower arm',pelvL:'Hips',ulegL:'Left upper leg',llegL:'Left lower leg',ulegR:'Right upper leg',llegR:'Right lower leg'};
function renderRig(){const k=K.sel,s=k&&KS[k],sel=$('rigBone');$('rigName').textContent=s?`${s.f} › ${s.n}`:'Tap a part on the stage';sel.disabled=!s;
  sel.innerHTML=Object.entries(BONENAME).map(([b,n])=>`<option value="${b}"${s&&(K.st[k].bone||s.bone)===b?' selected':''}>${n}</option>`).join('')}
$('rigBone').onchange=e=>{const k=K.sel;if(!k)return;K.st[k].bone=e.target.value===KS[k].bone?null:e.target.value;toast('🔗 '+KS[k].n+' now moves with '+BONENAME[e.target.value])};
$('backBuildBtn').onclick=()=>goStep(2);
$('fitBtn').onclick=()=>{pushHist();fitSkeleton();K.jedit=false;K.partsDirty=false;S.testing=false;syncUI();toast('🦴 Skeleton made from your parts! Drag any dot to fix it')};
$('testBtn').onclick=()=>{S.testing=!S.testing;if(S.testing){buildKitRig();S.t0=performance.now()/1000}syncUI()};
$('skelDoneBtn').onclick=()=>{S.testing=false;goStep(4);if(S.step===4){if(!S.keys.length)addFrame();toast('🎬 Rigged! Frame 1 is ready: drag a dot to animate')}};

/* ---- face pickers (kit) ---- */
function renderPickers(){
  const row=(id,keys,label)=>{const names=[],urls={};keys.forEach(k=>K.st[k].items.forEach(it=>{if(!names.includes(it.name)){names.push(it.name);urls[it.name]=it.f.url}}));
    const cur=K.st[keys[0]].act>=0?K.st[keys[0]].items[K.st[keys[0]].act].name:null;
    $(id).innerHTML=names.length?names.map(n=>`<button class="pk${n===cur?' on':''}" data-pk="${id}" data-n="${esc(n)}"><img alt="" src="${urls[n]}"><span>${esc(n)}</span></button>`).join('')+(label?`<button class="pk${K.st[keys[0]].act<0?' on':''}" data-pk="${id}" data-n="__hide"><b>🙈</b><span>hide</span></button>`:''):'<span class="empty">No pictures in this folder yet</span>'};
  row('pkEyes',['eyeL','eyeR']);row('pkBrows',['browL','browR'],1);row('pkMouth',['mouth']);row('pkHandL',['handL']);row('pkHandR',['handR']);
}
const PKSLOTS={pkEyes:['eyeL','eyeR'],pkBrows:['browL','browR'],pkMouth:['mouth'],pkHandL:['handL'],pkHandR:['handR']};
$('kitPlay').addEventListener('click',e=>{const b=e.target.closest('.pk');if(!b)return;const n=b.dataset.n;
  for(const k of PKSLOTS[b.dataset.pk]){const o=K.st[k];if(n==='__hide'){o.act=-1;continue}const i=findVar(o,[n]);if(i>=0)o.act=i}
  if(S.play)stopPlay();onEdit(true);renderPickers();renderTree()});
$('blinkChk').onchange=e=>S.blink=e.target.checked;
$('yawSl').oninput=e=>setYaw(+e.target.value);
$('turnSl').oninput=e=>setTurn(+e.target.value);
$('ptSl').oninput=e=>setPT($('ptSel').value,+e.target.value);$('ptSel').onchange=()=>syncPT();$('ptZero').onclick=()=>setPT($('ptSel').value,0);
$('st3d').onclick=()=>{pushHist();K.flat=false;syncPT();toast('🧊 3D: your pictures turn as soft 3D shapes')};
$('stFlat').onclick=()=>{pushHist();K.flat=true;syncPT();toast('📄 Flat: stays a flat drawing (turnaround pictures or a card flip)')};
document.querySelectorAll('[data-trn]').forEach(b=>b.onclick=()=>setTurn(+b.dataset.trn));
document.querySelectorAll('[data-trnb]').forEach(b=>b.onclick=()=>setTurn(Math.round((S.pose.turn||0)*180/PI)+(+b.dataset.trnb)));
document.querySelectorAll('[data-yaw]').forEach(b=>b.onclick=()=>setYaw(+b.dataset.yaw));
document.querySelectorAll('[data-yawb]').forEach(b=>b.onclick=()=>setYaw(Math.round((S.pose.yaw||0)*180/PI)+(+b.dataset.yawb)));

/* ---- vector mouths: used when a lip-sync picture is missing, and by the parts generator ---- */
function drawMouthShape(g,v,W,ink,lip){
  const H=W*.5;g.save();g.lineJoin=g.lineCap='round';g.lineWidth=Math.max(2,W*.045);g.strokeStyle=ink;
  const dark='#5A1020',tongue='#E46A7B';
  const open=(rx,ry,teeth,tg)=>{g.fillStyle=dark;g.beginPath();g.ellipse(0,0,rx,ry,0,0,2*PI);g.fill();
    if(teeth){g.save();g.clip();g.fillStyle='#fff';g.fillRect(-rx,-ry,rx*2,ry*.55);g.restore()}
    if(tg){g.save();g.beginPath();g.ellipse(0,0,rx,ry,0,0,2*PI);g.clip();g.fillStyle=tongue;g.beginPath();g.ellipse(0,ry*.75,rx*.7,ry*.55,0,0,2*PI);g.fill();g.restore()}
    g.beginPath();g.ellipse(0,0,rx,ry,0,0,2*PI);g.stroke()};
  if(v==='ah')open(W*.32,H*.55,1,1);
  else if(v==='oh')open(W*.2,H*.5,0,1);
  else if(v==='wow')open(W*.13,H*.3,0,0);
  else if(v==='oo'){open(W*.12,H*.22,0,0);g.strokeStyle=lip;g.lineWidth=W*.06;g.beginPath();g.ellipse(0,0,W*.15,H*.27,0,0,2*PI);g.stroke()}
  else if(v==='ee')open(W*.4,H*.22,1,0);
  else if(v==='shock'){open(W*.36,H*.75,1,1)}
  else if(v==='lth'){open(W*.28,H*.38,1,0);g.fillStyle=tongue;g.beginPath();g.ellipse(0,-H*.05,W*.14,H*.16,0,0,2*PI);g.fill()}
  else if(v==='fv'){g.fillStyle=dark;g.beginPath();g.ellipse(0,0,W*.3,H*.2,0,0,2*PI);g.fill();g.fillStyle='#fff';g.fillRect(-W*.22,-H*.2,W*.44,H*.22);g.strokeStyle=lip;g.lineWidth=W*.07;g.beginPath();g.moveTo(-W*.3,H*.12);g.quadraticCurveTo(0,H*.26,W*.3,H*.12);g.stroke();g.strokeStyle=ink;g.lineWidth=Math.max(2,W*.045);g.beginPath();g.ellipse(0,0,W*.3,H*.2,0,0,2*PI);g.stroke()}
  else if(v==='mbp'){g.strokeStyle=lip;g.lineWidth=W*.09;g.beginPath();g.moveTo(-W*.3,0);g.quadraticCurveTo(0,H*.08,W*.3,0);g.stroke();g.strokeStyle=ink;g.lineWidth=Math.max(2,W*.04);g.beginPath();g.moveTo(-W*.32,0);g.quadraticCurveTo(0,H*.06,W*.32,0);g.stroke()}
  else if(v==='sad'){g.beginPath();g.moveTo(-W*.3,H*.2);g.quadraticCurveTo(0,-H*.35,W*.3,H*.2);g.stroke()}
  else if(v==='worried'){g.beginPath();g.moveTo(-W*.3,0);for(let i=1;i<=6;i++)g.lineTo(-W*.3+i*W*.1,(i%2?-1:1)*H*.1);g.stroke()}
  else{g.fillStyle=dark;g.beginPath();g.moveTo(-W*.32,-H*.08);g.quadraticCurveTo(0,H*.75,W*.32,-H*.08);g.closePath();g.fill();g.stroke()}
  g.restore();
}

/* ---- parts generator: one drawing -> a full parts kit (zip) ---- */
const GEN_MOUTHS=['ah','oh','ee','oo','mbp','fv','lth','sad','wow','shock'];
async function canvasBlob(c){return new Promise(r=>c.toBlob(r,'image/png'))}
function genKitPieces(){
  if(!S.part)autoCut();buildLayers();
  const {w,h,part,srcData:d}=S,N=w*h,L=S.layers,J=S.joints,out=[],toImg=([x,y])=>[x-S.ox,y-S.oy];
  const skinRGB=(()=>{let R=0,G=0,B=0,n=0;for(let i=0;i<N;i++)if(part[i]===PK.head&&lum(d,i*4)>110){R+=d[i*4];G+=d[i*4+1];B+=d[i*4+2];n++}return n?[R/n|0,G/n|0,B/n|0]:[245,205,180]})();
  const skin=`rgb(${skinRGB})`,lipC=`rgb(${skinRGB.map(v=>v*.72|0)})`,ink='#2B2340';
  const piece=(pid,cap)=>{const lay=L[pid];if(!lay)return null;const src=lay.c.getContext('2d').getImageData(0,0,w,h),a=src.data;
    if(cap){const [cx,cy]=toImg(J[cap.j]),r=cap.r;for(let y=Math.max(0,cy-r|0);y<=Math.min(h-1,cy+r);y++)for(let x=Math.max(0,cx-r|0);x<=Math.min(w-1,cx+r);x++){
      const i=y*w+x;if((x-cx)**2+(y-cy)**2>r*r||a[i*4+3]>0||part[i]!==cap.from)continue;for(let c=0;c<4;c++)a[i*4+c]=d[i*4+c]}}
    let x0=w,y0=h,x1=-1,y1=-1;for(let i=0;i<N;i++)if(a[i*4+3]>8){const x=i%w,y=i/w|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0)return null;const cw=x1-x0+1,ch=y1-y0+1,c=document.createElement('canvas');c.width=cw;c.height=ch;
    const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d').putImageData(src,0,0);c.getContext('2d').drawImage(tmp,x0,y0,cw,ch,0,0,cw,ch);
    return{c,x:S.ox+x0+cw/2,y:S.oy+y0+ch/2,area:cw*ch}};
  const thick=pid=>{let n=0;for(let i=0;i<N;i++)if(part[i]===pid)n++;const b=BONES[BI[PARTS[pid].bone]];return n/Math.max(10,dist(J[b.a],J[b.b]))};
  const add=(file,slot,variant,pc)=>{if(pc)out.push({file,slot,variant,c:pc.c,x:pc.x,y:pc.y})};
  add('Body/body.png','torso',null,piece(PK.body));
  add('Head/head.png','head',null,piece(PK.head));
  if(L[PK.hair])add('Head/hair.png','hair',null,piece(PK.hair));
  for(const [sd,word] of [['L','left'],['R','right']]){
    const capR=(pid)=>Math.max(6,Math.min(40,thick(pid)*.55));
    add(`Arm_${word}/arm_upper_${word}.png`,'uarm'+sd,null,piece(PK['uarm'+sd],{j:'shoulder'+sd,from:PK.body,r:capR(PK['uarm'+sd])}));
    add(`Arm_${word}/arm_lower_${word}.png`,'larm'+sd,'straight',piece(PK['larm'+sd],{j:'elbow'+sd,from:PK['uarm'+sd],r:capR(PK['larm'+sd])}));
    add(`Leg_${word}/leg_upper_${word}.png`,'uleg'+sd,null,piece(PK['uleg'+sd],{j:'hip'+sd,from:PK.body,r:capR(PK['uleg'+sd])}));
    add(`Leg_${word}/leg_lower_${word}.png`,'lleg'+sd,null,piece(PK['lleg'+sd],{j:'knee'+sd,from:PK['uleg'+sd],r:capR(PK['lleg'+sd])}))}
  // face: real eyes and mouth if found, else drawn ones placed on the face
  const hd=out.find(o=>o.slot==='head'),hw=hd?hd.c.width:120,face=J.head;
  const eyeBlobs=(L[PK.eyes]&&L[PK.eyes].blobs||[]).slice().sort((a,b)=>a.cx-b.cx);
  const eyes=[];
  if(eyeBlobs.length>=2)[eyeBlobs[0],eyeBlobs[eyeBlobs.length-1]].forEach(b=>{const x=Math.max(0,b.x0-2),y=Math.max(0,b.y0-2),cw=Math.min(w,b.x1+3)-x,ch=Math.min(h,b.y1+3)-y,c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(L[PK.eyes].c,x,y,cw,ch,0,0,cw,ch);eyes.push({c,x:S.ox+x+cw/2,y:S.oy+y+ch/2})});
  else{const ew=hw*.18;[-1,1].forEach(sg=>{const c=document.createElement('canvas');c.width=c.height=Math.round(ew);const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle=ink;g.lineWidth=ew*.08;g.beginPath();g.arc(ew/2,ew/2,ew*.44,0,2*PI);g.fill();g.stroke();g.fillStyle=ink;g.beginPath();g.arc(ew/2,ew*.55,ew*.22,0,2*PI);g.fill();eyes.push({c,x:face[0]+sg*hw*.17,y:face[1]-hw*.05})})}
  const eyeVar=(e,v,flipSide)=>{const W=e.c.width,H=e.c.height,pad=v==='wide'?Math.round(Math.max(W,H)*.12):0,c=document.createElement('canvas');c.width=W+pad*2;c.height=H+pad*2;const g=c.getContext('2d');g.translate(pad,pad);g.lineCap='round';g.lineWidth=Math.max(2,W*.07);g.strokeStyle=ink;
    const cover=()=>{g.fillStyle=skin;g.beginPath();g.ellipse(W/2,H/2,W/2+1,H/2+1,0,0,2*PI);g.fill()};
    if(v==='wide'){g.translate(W/2,H/2);g.scale(1.18,1.18);g.drawImage(e.c,-W/2,-H/2)}
    else if(v==='blink'){cover();g.beginPath();g.moveTo(W*.1,H*.5);g.quadraticCurveTo(W/2,H*.72,W*.9,H*.5);g.stroke()}
    else if(v==='happy'){cover();g.beginPath();g.moveTo(W*.12,H*.62);g.quadraticCurveTo(W/2,H*.18,W*.88,H*.62);g.stroke()}
    else{g.drawImage(e.c,0,0);g.fillStyle=skin;g.beginPath();const inner=flipSide?0:W;
      if(v==='angry'){g.moveTo(inner,-1);g.lineTo(W-inner,-1);g.lineTo(inner,H*.5);g.closePath()}else{g.moveTo(W-inner,-1);g.lineTo(inner,-1);g.lineTo(W-inner,H*.5);g.closePath()}g.fill();
      g.beginPath();if(v==='angry'){g.moveTo(W-inner,H*.05);g.lineTo(inner,H*.5)}else{g.moveTo(inner,H*.05);g.lineTo(W-inner,H*.5)}g.stroke()}
    return c};
  eyes.forEach((e,i)=>{const sd=i===0?'L':'R',word=i===0?'left':'right';out.push({file:`Head/eye_${word}_open.png`,slot:'eye'+sd,variant:'open',c:e.c,x:e.x,y:e.y});
    for(const v of ['blink','happy','angry','sad','wide'])out.push({file:`Head/eye_${word}_${v}.png`,slot:'eye'+sd,variant:v,c:eyeVar(e,v,sd==='R'),x:e.x,y:e.y})});
  const mb=L[PK.mouth]&&L[PK.mouth].blobs&&L[PK.mouth].blobs[0];let mW,mx,my;
  if(mb){const x=Math.max(0,mb.x0-2),y=Math.max(0,mb.y0-2),cw=Math.min(w,mb.x1+3)-x,ch=Math.min(h,mb.y1+3)-y,c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(L[PK.mouth].c,x,y,cw,ch,0,0,cw,ch);
    mW=Math.max(cw,hw*.22);mx=S.ox+x+cw/2;my=S.oy+y+ch/2;out.push({file:'Head/mouth_smile.png',slot:'mouth',variant:'smile',c,x:mx,y:my})}
  else{mW=hw*.3;mx=face[0];my=face[1]+hw*.22}
  for(const v of (mb?[]:['smile']).concat(GEN_MOUTHS)){const c=document.createElement('canvas');c.width=Math.round(mW*1.05);c.height=Math.round(mW*.85);const g=c.getContext('2d');g.translate(c.width/2,c.height/2);drawMouthShape(g,v,mW,ink,lipC);out.push({file:`Head/mouth_${v}.png`,slot:'mouth',variant:v,c,x:mx,y:my})}
  return{pieces:out,joints:JSON.parse(JSON.stringify(J))};
}
const README=`WiggleBuddy parts kit
=====================
Each picture is one piece of the puppet. Folders and names tell WiggleBuddy where a piece goes,
so you can swap any file for your own drawing with the same name and size.

Folders: Head/  Body/  Arm_left/  Arm_right/  Leg_left/  Leg_right/  (left = the viewer's left)
Names:   head, hair, nose, glasses, body,
         arm_upper_left, arm_lower_left, hand_left, leg_upper_left, leg_lower_left, shoe_left (and _right)
Swaps:   add a word for the version:
         eye_left_open / blink / happy / angry / sad / wide
         brow_left_normal / up / down
         mouth_smile / sad / worried / wow / ah / oh / ee / oo / mbp / fv / lth / shock
         hand_left_relaxed / wave / thumbs / peace / point / fist
parts.json keeps where every piece sits and where the joints are, so a re-upload looks exactly the same.
Delete parts.json if you change sizes a lot: WiggleBuddy will arrange the pieces again by itself.`;
async function buildKitZip(){
  const {pieces,joints}=genKitPieces();await loadJSZip();const z=new JSZip();
  const man={app:'WiggleBuddy',version:1,joints,parts:[]};
  for(const p of pieces){z.file(p.file,await canvasBlob(p.c));man.parts.push({file:p.file,slot:p.slot,variant:p.variant,x:+p.x.toFixed(1),y:+p.y.toFixed(1),s:1})}
  z.file('parts.json',JSON.stringify(man,null,1));z.file('README.txt',README);
  return{blob:await z.generateAsync({type:'blob'}),count:pieces.length};
}
$('zipKitBtn').onclick=async()=>{try{toast('📦 Making your parts kit…');const {blob,count}=await buildKitZip();await saveFile('wigglebuddy-parts-kit.zip',blob);$('zipKitBtn').dataset.n=count}catch(e){toast('🙈 Could not make the zip: '+(e&&e.message||'error'))}};
$('useKitBtn').onclick=async()=>{const {pieces,joints}=genKitPieces();startKit();
  const arr=await Promise.all(pieces.map(async p=>({name:p.file,blob:await canvasBlob(p.c),map:[[p.slot,p.variant]],place:p})));
  K.wear=true;await addFiles(arr,null,true);K.wear=false;placeFromManifest(arr.map(a=>({slot:a.place.slot,x:a.place.x,y:a.place.y,s:1})),joints);toast(`🧩 ${pieces.length} parts ready, with blink eyes and talking mouths`)};
function placeFromManifest(parts,joints){
  const seen={};for(const p of parts){const o=K.st[p.slot];if(!o||seen[p.slot])continue;seen[p.slot]=1;o.x=+p.x;o.y=+p.y;o.s=o.s0=+p.s||1;o.rot=0;o.manual=true}
  if(joints&&joints.hip){K.joints=joints;K.jman=true;S.joints=joints}
  KSLOTS.forEach(s=>{const o=K.st[s.k];if(!o.items.length)return;if(s.set){const i=o.items.findIndex(it=>it.name===VDEF[s.set]);if(i>0)o.items.unshift(o.items.splice(i,1)[0])}o.act=0});
  autoArrange();renderTree();updateSel();
}

function loadMux(){return window.Mp4Muxer?Promise.resolve():new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='lib/mp4-muxer.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
// frame-by-frame MP4: every frame is drawn exactly, so the movie never stutters even on a slow computer
async function makeMP4(){const W=cv.width,H=cv.height,FPS=30;if(!window.VideoEncoder||!window.VideoFrame)return false;
  let cfg=null;for(const codec of ['avc1.640028','avc1.4d0028','avc1.42003e']){const c={codec,width:W,height:H,bitrate:W*H>2e6?10e6:8e6,framerate:FPS,avc:{format:'avc'}};try{const sp=await VideoEncoder.isConfigSupported(c);if(sp&&sp.supported){cfg=c;break}}catch(e){}}
  if(!cfg)return false;try{await loadMux()}catch(e){return false}
  const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:FPS},fastStart:'in-memory'});
  let err=null;const enc=new VideoEncoder({output:(ch,meta)=>muxer.addVideoChunk(ch,meta),error:e=>err=e});enc.configure(cfg);
  const NK=chN(),total=Math.max(1,(NK-1)/S.fps+1/S.fps),N=Math.max(2,Math.round(total*FPS)),wasStep=S.step;stopPlay();S.movieRec=true;
  const bar=$('hint'),old=bar.textContent;let lastT=0;
  try{for(let i=0;i<N;i++){if(err)throw err;const sec=Math.min(i/FPS,total-1e-3),now=sec*1000+200000;S.frozen=true;S.play='frames';S.t0=now/1000-sec;draw(now);
      const vf=new VideoFrame(cv,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(vf,{keyFrame:i%(FPS*2)===0});vf.close();
      if(enc.encodeQueueSize>8)await new Promise(r=>setTimeout(r,8));
      if(performance.now()-lastT>250){lastT=performance.now();bar.textContent=`🎬 Making your movie… ${Math.round(i/N*100)}%`;await new Promise(r=>setTimeout(r,0))}}
    await enc.flush();muxer.finalize();enc.close()}
  finally{S.frozen=false;S.movieRec=false;S.play=null;bar.textContent=old;syncUI()}
  await saveFile('my-wiggle-movie.mp4',new Uint8Array(muxer.target.buffer));return true}
async function makeMovie(){
  if(chN()<2){toast('Make at least 2 frames first 🎞️');return}
  if(S.movieBusy)return;S.movieBusy=true;toast('🎬 Making your movie frame by frame…');
  try{if(await makeMP4())return}catch(e){console.warn('mp4',e);toast('MP4 did not work here, recording instead…')}finally{S.movieBusy=false}
  if(!cv.captureStream||!window.MediaRecorder){toast('This browser cannot record video');return}
  const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m));
  const stream=cv.captureStream(30),rec=new MediaRecorder(stream,mime?{mimeType:mime}:{}),chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const loop=chN()/S.fps,dur=loop*Math.max(1,Math.ceil(3/loop));
  S.movieRec=true;S.play='frames';S.t0=performance.now()/1000;S.keyIdx=-1;syncUI();rec.start();toast(`🎬 Recording ${dur.toFixed(1)} s…`);
  await new Promise(r=>setTimeout(r,dur*1000+120));await new Promise(r=>{rec.onstop=r;rec.stop()});S.movieRec=false;stopPlay();
  await saveFile('my-wiggle-movie.webm',new Blob(chunks,{type:'video/webm'}));
}
/* ================= scene builder: actions that write frames for you ================= */
const dnA=a=>Math.atan2(Math.cos(a),Math.sin(a)),upA=t=>Math.atan2(-Math.cos(t),Math.sin(t));
const ss1=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},seg=(u,a,b)=>ss1((u-a)/(b-a));
const mixS=(A,B,t)=>{const o={};for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k]??B[k],b=B[k]??A[k];o[k]=typeof a==='number'?a+(b-a)*t:(t<.5?a:b)}return o};
const STAND={spine:0,head:0,uarmL:-.12,larmL:-.06,uarmR:.12,larmR:.06,ulegL:-.05,llegL:-.03,ulegR:.05,llegR:.03,footL:0,footR:0,prof:0};
const PSTAND={spine:.03,head:0,uarmL:-.06,larmL:.12,uarmR:.06,larmR:.22,ulegL:-.08,llegL:-.1,ulegR:.1,llegR:.05,footL:0,footR:0,prof:1};
const SCARE={spine:-.2,head:-.1,uarmL:-2.0,larmL:2.5,uarmR:2.0,larmR:-2.5,ulegL:-.18,llegL:-.12,ulegR:.12,llegR:.05,footL:0,footR:0,prof:0};
const SIT={spine:.06,head:.22,uarmL:-.45,larmL:-1.15,uarmR:.45,larmR:1.15,ulegL:-1.6,llegL:.08,ulegR:1.6,llegR:-.08,footL:0,footR:0,prof:0};
const GUARD={spine:-.06,head:.05,uarmL:.35,larmL:2.7,uarmR:.6,larmR:2.9,ulegL:-.35,llegL:-.3,ulegR:.3,llegR:.1,footL:0,footR:0,prof:1};
const F={normal:{eyes:['open'],brows:['normal'],mouth:['smile'],hands:['relaxed']},happy:{eyes:['happy','open'],brows:['up','normal'],mouth:['smile'],hands:['relaxed']},
  look:{eyes:['open'],brows:['normal'],mouth:['mbp','smile'],hands:['relaxed']},blink:{eyes:['blink'],brows:['normal'],mouth:['mbp','smile']},
  scared:{eyes:['wide','open'],brows:['up','normal'],mouth:['shock','ah','wow'],hands:['relaxed']},fear:{eyes:['sad','open'],brows:['up','normal'],mouth:['worried','sad'],hands:['relaxed']},
  run:{eyes:['open'],brows:['up','normal'],mouth:['ah','shock'],hands:['fist','relaxed']},fight:{eyes:['angry','open'],brows:['HIDE'],mouth:['mbp','worried'],hands:['fist']},
  kiai:{eyes:['angry','open'],brows:['HIDE'],mouth:['ah','shock'],hands:['fist']},jump:{eyes:['happy','open'],brows:['up'],mouth:['wow','oh','smile'],hands:['relaxed']}};
const legLen=()=>S.rig.bones[BI.ulegL].len+S.rig.bones[BI.llegL].len;
function specPose(sp,rx,flip){
  const P=newPose(),R=S.rig;P.flip=flip;P.prof=sp.prof?1:0;
  const wOf=k=>(BONES[k].pi>=0?wOf(BONES[k].pi):P.rot)+R.bones[k].lr+P.off[k];
  const set=(bn,ang)=>{const k=BI[bn],pw=BONES[k].pi>=0?wOf(BONES[k].pi):P.rot;P.off[k]=normA(ang-pw-R.bones[k].lr)};
  set('spine',upA(sp.spine||0));set('head',upA((sp.spine||0)+(sp.head||0)));
  for(const b of ['uarmL','larmL','uarmR','larmR','ulegL','llegL','ulegR','llegR'])if(sp[b]!=null)set(b,dnA(sp[b]));
  P.rx=rx;const f=fk(P),ground=Math.max(S.joints.footL[1],S.joints.footR[1]);
  P.ry=ground-Math.max(f.jp.footL[1],f.jp.footR[1])-(sp.lift||0);
  P.ank=['L','R'].map(sd=>{const k=BI['lleg'+sd];return normA((sp['foot'+sd]||0)-(f.wa[k]-R.bones[k].wr))});
  return P;
}
function swFor(face){const sw=Object.fromEntries(KSLOTS.map(x=>[x.k,K.st[x.k].act]));if(!face)return sw;
  const pick=(keys,names)=>{for(const k of keys){const o=K.st[k];if(!o.items.length)continue;if(names[0]==='HIDE'){sw[k]=-1;continue}const i=findVar(o,names);if(i>=0)sw[k]=i}};
  if(face.eyes)pick(['eyeL','eyeR'],face.eyes);if(face.brows)pick(['browL','browR'],face.brows);if(face.mouth)pick(['mouth'],face.mouth);if(face.hands)pick(['handL','handR'],face.hands);return sw}
// one walking or running leg: w = phase; forward = toward the way the character faces
function legCycle(w,A,flex0,flexA,toe,push){const s=Math.sin(w),c=Math.cos(w),th=A*s,fl=flex0+flexA*Math.max(0,c)**2;
  const foot=c<0?(s>0?-toe*s:push*(-s)):push-(push+toe)*((s+1)/2);return[th,th-fl,foot]}
function gait(u,steps,o){const w=Math.PI*steps*u,sp={spine:o.lean,head:-.04,prof:1};
  [['L',w],['R',w+Math.PI]].forEach(([sd,ph])=>{const [th,sh,ft]=legCycle(ph,o.A,o.f0,o.fA,o.toe,o.push);sp['uleg'+sd]=th;sp['lleg'+sd]=sh;sp['foot'+sd]=ft;
    const arm=-o.arm*Math.sin(ph);sp['uarm'+sd]=arm;sp['larm'+sd]=arm+o.elbow});
  sp.lift=o.lift?o.lift*(1-Math.abs(Math.sin(w))):0;return sp}
const ACTIONS={
  stand:{e:'🧍',n:'Stand',dur:()=>1.2,fn:(u)=>({sp:mixS(STAND,{spine:.015*Math.sin(u*2*PI)},1),face:F.normal})},
  wave:{e:'👋',n:'Wave',dur:()=>2.8,fn:(u)=>{const r=seg(u,0,.18)*(1-seg(u,.84,1));return{sp:mixS(STAND,{uarmR:2.45,larmR:2.95+.42*Math.sin(u*2*PI*4),head:.08,spine:-.03},r),face:u<.1||u>.94?F.normal:F.happy}}},
  look:{e:'😉',n:'Blink & look',dur:()=>2.4,fn:(u)=>{const h=.15*seg(u,.08,.28)-.3*seg(u,.42,.62)+.15*seg(u,.78,.95);const bl=(u>.16&&u<.22)||(u>.55&&u<.61);return{sp:mixS(STAND,{head:h},1),face:bl?F.blink:F.look}}},
  scared:{e:'😱',n:'Get scared',dur:()=>2.8,fn:(u,st)=>{const lk=seg(u,0,.16),k=seg(u,.3,.38),tr=u>.38?1:0,LOOK=mixS(STAND,{head:.2,spine:.05},lk);
    let sp=mixS(LOOK,SCARE,k);const fe=1-seg(u,.86,1);if(tr)sp=mixS(sp,{spine:sp.spine+.03*fe*Math.sin(u*95),uarmL:sp.uarmL+.06*fe*Math.sin(u*80),uarmR:sp.uarmR-.06*fe*Math.sin(u*80)},1);
    sp.lift=26*Math.sin(PI*seg(u,.3,.42));return{sp,rx:st.rx-34*k+(tr?3*fe*Math.sin(u*120):0),face:u<.3?F.look:F.scared}}},
  sit:{e:'🪑',n:'Sit down scared',dur:()=>2.4,fn:(u)=>{const k=seg(u,0,.6);let sp=mixS(SCARE,SIT,k);if(u>.6){const fe=seg(u,.6,.7)*(1-seg(u,.86,1));sp=mixS(sp,{spine:sp.spine+.025*fe*Math.sin(u*90),head:sp.head+.04*fe*Math.sin(u*60)},1)}return{sp,face:F.fear}}},
  getup:{e:'🆙',n:'Get up',dur:()=>1.8,fn:(u)=>{const k=seg(u,.08,.85);const sp=mixS(SIT,STAND,k);sp.spine+=.3*Math.sin(PI*k);return{sp,face:u<.5?F.fear:F.look}}},
  walk:{e:'🚶',n:'Walk',dur:(st,o)=>o.steps*.55,fn:(u,st,o)=>{const dir=st.flip<0?-1:1,stepLen=2*legLen()*Math.sin(.36)*.95;
    let sp=gait(u,o.steps,{A:.36,f0:.12,fA:.85,toe:.3,push:.55,arm:.42,elbow:.35,lean:.07});sp=mixS(mixS(STAND,sp,seg(u,0,.06)),PSTAND,seg(u,.94,1));
    return{sp,rx:st.rx+dir*o.steps*stepLen*u,face:F.normal}}},
  turn:{e:'↩️',n:'Turn around',dur:()=>.6,fn:(u,st)=>({sp:PSTAND,flip:st.flip*(1-2*ss1(u)),face:F.look})},
  run:{e:'🏃',n:'Run to start',dur:(st,o)=>Math.max(2,Math.round(Math.abs(o.target-st.rx)/(2*legLen()*Math.sin(.7)*.9)))*.3,fn:(u,st,o)=>{
    const dx=o.target-st.rx,steps=Math.max(2,Math.round(Math.abs(dx)/(2*legLen()*Math.sin(.7)*.9)));
    let sp=gait(u,steps,{A:.7,f0:.3,fA:1.45,toe:.45,push:.9,arm:.9,elbow:1.6,lean:.28,lift:16});sp=mixS(mixS(PSTAND,sp,seg(u,0,.08)),PSTAND,seg(u,.92,1));
    return{sp,rx:st.rx+dx*u,face:F.run}}},
  jump:{e:'🤸',n:'Jump',dur:()=>1.4,fn:(u)=>{const CR={spine:.28,head:-.1,uarmL:-.7,larmL:-.4,uarmR:-.6,larmR:-.3,ulegL:.95,llegL:-.55,ulegR:1.05,llegR:-.45,prof:1};
    const AIR={spine:-.05,head:.06,uarmL:2.6,larmL:2.9,uarmR:2.5,larmR:2.8,ulegL:.9,llegL:-.95,ulegR:1.25,llegR:-.6,prof:1};
    const c=seg(u,0,.2)*(1-seg(u,.24,.3))+seg(u,.72,.79)*(1-seg(u,.88,1)),h=u>.28&&u<.78?Math.sin(PI*(u-.28)/.5):0;
    let sp=mixS(PSTAND,CR,c);sp=mixS(sp,AIR,Math.min(1,h*1.6));sp.lift=150*h;return{sp,face:h>0?F.jump:F.look}}},
  kick:{e:'🥋',n:'Kickbox',dur:()=>3.6,fn:(u,st)=>{const dir=st.flip<0?-1:1;let sp=mixS(PSTAND,GUARD,seg(u,0,.12));
    const ch1=seg(u,.16,.25)*(1-seg(u,.42,.52)),ex1=seg(u,.25,.31)*(1-seg(u,.36,.44));
    sp=mixS(sp,{ulegL:1.4,llegL:-.75,spine:-.15},ch1);sp=mixS(sp,{ulegL:1.6,llegL:1.62,spine:-.44,head:-.1,footL:-.25},ex1);
    const ch2=seg(u,.56,.65)*(1-seg(u,.84,.94)),ex2=seg(u,.65,.71)*(1-seg(u,.77,.85));
    sp=mixS(sp,{ulegR:1.6,llegR:-.65,spine:-.2},ch2);sp=mixS(sp,{ulegR:2.0,llegR:2.06,spine:-.56,head:-.16,footR:-.3},ex2);
    return{sp,rx:st.rx+dir*18*(ex1+ex2*.5),face:ex1>.4||ex2>.4?F.kiai:F.fight}}}
};
function blendIn(prev,out,m){if(m<1)return;const a=out[0].pose,dOff=a.off.map((v,i)=>normA(prev.off[i]-v)),dx=(prev.rx||0)-(a.rx||0),dy=(prev.ry||0)-(a.ry||0),dr=normA((prev.rot||0)-(a.rot||0)),pa=prev.ank||[0,0],aa=a.ank||[0,0],dk=[0,1,2,3].map(j=>(pa[j]||0)-(aa[j]||0)),dyw=(prev.yaw||0)-(a.yaw||0);
  const sameSide=(prev.flip??1)*(a.flip??1)>0&&(prev.prof||0)===(a.prof||0);
  for(let j=0;j<Math.min(m+1,out.length);j++){const t=j/(m+1),w=1-t*t*(3-2*t),p=out[j].pose;
    if(sameSide)p.off=p.off.map((v,i)=>v+dOff[i]*w);p.rx=(p.rx||0)+dx*w;p.ry=(p.ry||0)+dy*w;p.rot=(p.rot||0)+dr*w;p.ank=[0,1,2,3].map(j=>((p.ank||[])[j]||0)+dk[j]*w);p.yaw=(p.yaw||0)+dyw*w}}
function lastState(){const fr=S.keys[S.keys.length-1],p=fr?fr.pose:S.pose;return{rx:p.rx||0,flip:p.flip??1}}
function runAction(name){
  if(S.mode!=='kit'||!S.rig||!S.rig.kit){toast('Scene builder works with a parts-kit character');return}
  const A=ACTIONS[name],o={steps:Math.max(1,Math.min(12,+$('walkSteps').value||5)),target:S.keys.length?S.keys[0].pose.rx:S.startRx};
  if(!S.keys.length){S.startRx=+$('startSpot').value*LW;o.target=S.startRx}
  const st=S.keys.length?lastState():{rx:S.startRx,flip:1};
  if(name==='run'&&Math.abs(o.target-st.rx)<20){toast('Already at the start point 🙂');return}
  if(S.fps<24){S.fps=24;$('fps').value=24;$('fpsVal').textContent='24 fps'}S.smooth=true;
  const d=A.dur(st,o),n=Math.max(2,Math.round(d*S.fps)),out=[];
  for(let i=0;i<n;i++){const r=A.fn(i/n,st,o);out.push({pose:specPose(r.sp,r.rx??st.rx,r.flip??st.flip),sw:swFor(r.face),face:'none',chatter:false,img:'',vis:null})}
  if(S.keys.length&&out.length>2)blendIn(S.keys[S.keys.length-1].pose,out,Math.min(Math.round(out.length/3),Math.round(.28*S.fps)));
  stopPlay();const at=S.keys.length;S.keys.push(...out);for(let i=0;i<out.length;i++)S.thumbQ.push(at+i);(S.actLog=S.actLog||[]).push({n:out.length,name});
  S.fi=S.keys.length-1;selectFrame(S.fi);renderScenes();toast(`${A.e} ${A.n}: ${out.length} frames added`);
}
function renderScenes(){const L=S.actLog||[];$('sceneList').innerHTML=L.length?L.map((a,i)=>`<span class="scn">${i+1}. ${ACTIONS[a.name].e} ${ACTIONS[a.name].n}</span>`).join(''):'<span class="empty">Tap actions in order to build your scene.</span>'}
$('actions').innerHTML=Object.entries(ACTIONS).map(([k,a])=>`<button class="btn" data-act="${k}"><span class="e">${a.e}</span>${a.n}</button>`).join('');
$('actions').onclick=e=>{const b=e.target.closest('[data-act]');if(b)runAction(b.dataset.act)};
$('undoActBtn').onclick=()=>{const L=S.actLog||[];if(!L.length){toast('Nothing to undo');return}const a=L.pop();S.keys.splice(S.keys.length-a.n,a.n);S.fi=S.keys.length-1;if(S.fi>=0)selectFrame(S.fi);else{S.pose=newPose();renderKeys()}renderScenes();toast('↩️ Removed: '+ACTIONS[a.name].n)};
// clean stray specks from uploaded pictures
function cleanSpecks(img){try{const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);const id=g.getImageData(0,0,w,h),d=id.data,N=w*h,lab=new Int32Array(N).fill(-1),sz=[],st=new Int32Array(N);
  for(let i=0;i<N;i++){if(d[i*4+3]<30||lab[i]>=0)continue;let sp=0,n=0;const L=sz.length;st[sp++]=i;lab[i]=L;while(sp){const k=st[--sp],x=k%w;n++;for(const j of [x>0?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(j>=0&&j<N&&lab[j]<0&&d[j*4+3]>=30){lab[j]=L;st[sp++]=j}}sz.push(n)}
  if(sz.length<2)return null;const big=Math.max(...sz);let rm=0;for(let i=0;i<N;i++)if(lab[i]>=0&&sz[lab[i]]<big*.06){d[i*4+3]=0;rm++}
  if(!rm)return null;g.putImageData(id,0,0);return c.toDataURL()}catch(e){return null}}
// render any moment of the timeline, for a frame-exact movie
function frameAt(sec){S.frozen=true;const now=sec*1000+200000;S.play='frames';S.t0=now/1000-sec;draw(now);return cv.toDataURL('image/jpeg',.92)}

function applyDims(f){FMT=f;LW=f.w;LH=f.h;const sc=Math.max(LW/1000,LH/700);BGX={s:sc,ox:(LW-1000*sc)/2,oy:LH-700*sc};GROUND=Math.round(BGX.oy+656*sc);CHARH=f.charH*LH;
  cv.width=LW*dpr;cv.height=LH*dpr;cv.style.aspectRatio=LW+'/'+LH;$('main').classList.toggle('port',f.key==='port');for(const k in BGS)delete BGS[k];
  document.querySelectorAll('.fbtn').forEach(b=>b.classList.toggle('on',b.dataset.fmt===f.key))}
function setFormat(key){const f=FMTS[key];if(!f||f===FMT)return;stopPlay();
  const o={LW,GROUND,CHARH};applyDims(f);const k=CHARH/o.CHARH,ox=o.LW/2,nx=LW/2,map=p=>[nx+(p[0]-ox)*k,GROUND+(p[1]-o.GROUND)*k];
  if(S.mode==='kit'){if(K.joints)for(const j in K.joints)K.joints[j]=map(K.joints[j]);
    for(const x of KSLOTS){const q=K.st[x.k];if(q.manual){[q.x,q.y]=map([q.x,q.y]);q.s*=k;q.s0*=k}}
    S.joints=K.joints;autoArrange();for(const fr of S.keys){fr.pose.rx*=k;fr.pose.ry*=k}S.pose.rx*=k;S.pose.ry*=k;if(S.startRx)S.startRx*=k;
    if(S.step>=4)buildKitRig()}
  else if(S.src){const dx=nx-ox,dy=GROUND-o.GROUND;S.ox+=dx;S.oy+=dy;if(S.joints)for(const j in S.joints)S.joints[j]=[S.joints[j][0]+dx,S.joints[j][1]+dy];S.jver++;if(S.step>=3)S.part=null;
    if(S.step===3){autoCut();buildOverlay()}if(S.step>=4)buildRig()}
  S.thumbQ=S.keys.map((_,i)=>i);S.cam=0;syncUI();if(S.step===4)renderKeys();
  toast(`${f.key==='port'?'📱':'🖥️'} ${f.n}: saves at ${f.out}${f.follow?' · the camera follows your character':''}`)}
document.querySelectorAll('.fbtn').forEach(b=>b.onclick=()=>setFormat(b.dataset.fmt));
function startKit(){S.mode='kit';kitReset();K.snap=true;S.src=null;S.pose=newPose();S.keys=[];S.face='none';S.chatter=false;autoArrange();goStep(2)}
const DEMO=[['head_face_hand_01.png',[['head']]],['head_face_hand_02.png',[['glasses']]],['body_part_01.png',[['torso']]],
 ['body_part_02.png',[['uarmL']]],['body_part_03.png',[['uarmR']]],['body_part_05.png',[['larmL','straight'],['larmR','straight',1]]],['body_part_04.png',[['larmL','bent'],['larmR','bent',1]]],
 ['body_part_06.png',[['handL','relaxed'],['handR','relaxed',1]]],['head_face_hand_29.png',[['handL','thumbs'],['handR','thumbs']]],['head_face_hand_30.png',[['handL','peace'],['handR','peace']]],['head_face_hand_31.png',[['handL','point'],['handR','point']]],['head_face_hand_32.png',[['handL','fist'],['handR','fist']]],
 ['body_part_08.png',[['ulegL']]],['body_part_09.png',[['ulegR']]],['body_part_07.png',[['llegL']]],['body_part_10.png',[['llegR']]],['body_part_12.png',[['shoeL']]],['body_part_11.png',[['shoeR']]],
 ['head_face_hand_11.png',[['eyeL','open']]],['head_face_hand_13.png',[['eyeR','open']]],['head_face_hand_15.png',[['eyeL','happy']]],['head_face_hand_16.png',[['eyeR','happy']]],
 ['head_face_hand_17.png',[['eyeL','blink']]],['head_face_hand_18.png',[['eyeR','blink']]],['head_face_hand_09.png',[['eyeL','angry']]],['head_face_hand_10.png',[['eyeR','angry']]],
 ['head_face_hand_03.png',[['browL','normal']]],['head_face_hand_04.png',[['browR','normal']]],['head_face_hand_05.png',[['browL','up']]],['head_face_hand_06.png',[['browR','up']]],['head_face_hand_07.png',[['browL','down']]],['head_face_hand_08.png',[['browR','down']]],
 ['head_face_hand_24.png',[['mouth','smile']]],['head_face_hand_27.png',[['mouth','sad']]],['head_face_hand_28.png',[['mouth','worried']]],['head_face_hand_25.png',[['mouth','wow']]],['head_face_hand_26.png',[['mouth','shock']]],
 ['mouth_ah.png',[['mouth','ah']]],['mouth_oh.png',[['mouth','oh']]],['mouth_ee.png',[['mouth','ee']]],['mouth_oo.png',[['mouth','oo']]],['mouth_mbp.png',[['mouth','mbp']]],['mouth_fv.png',[['mouth','fv']]],['mouth_lth.png',[['mouth','lth']]],
 ['head_face_hand_12.png',[]],['head_face_hand_14.png',[]],['head_face_hand_19.png',[]],['head_face_hand_20.png',[]],['head_face_hand_21.png',[]],['head_face_hand_22.png',[]],['head_face_hand_23.png',[]]];
async function loadDemoKit(){startKit();K.wear=false;toast('Loading the demo kit…');await addFiles(DEMO.map(([n,m])=>({name:n,url:'kit/'+n,map:m})));
  const o=K.st.mouth;o.s=o.s0;try{K.tv={};for(const v of ['q','side','qb','back']){const r=await fetch('kit/tv_'+v+'.png');if(!r.ok)continue;const f=await tvAddBlob(await r.blob(),'demo '+v+' view');K.tv[v]={id:f.id,flip:false}}renderTV();K.hv={};renderHV()}catch(e){}
  toast('🧑‍💻 50 pictures in the library: drag parts onto the body, or tap ✨ Build for me')}
$('kitBtn').onclick=()=>{startKit();toast('👈 Add your part pictures in the folders')};
$('demoKitBtn').onclick=()=>loadDemoKit();
$('aiDemoBtn').onclick=async()=>{startKit();const fresh=await addFiles(DEMO.map(([n])=>({name:n,url:'kit/'+n})),null,true);toast('🤖 50 numbered pictures loaded, sorting…');await aiSort(fresh)};


/* ---------- sample buddy (original doodle) ---------- */
function sampleBuddy(){
  const c=document.createElement('canvas');c.width=420;c.height=540;const g=c.getContext('2d'),ink='#2B2340';
  g.lineJoin='round';g.lineCap='round';
  const limb=(x1,y1,x2,y2,col,w)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=ink;g.lineWidth=w+10;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  const blob=(f)=>{f();g.fill();g.strokeStyle=ink;g.lineWidth=6;g.stroke()};
  limb(182,340,165,470,'#4C6EF5',38);limb(238,340,255,470,'#4C6EF5',38);
  g.fillStyle='#FF6B4A';blob(()=>{g.beginPath();g.ellipse(150,492,40,22,0,0,2*PI)});blob(()=>{g.beginPath();g.ellipse(270,492,40,22,0,0,2*PI)});
  limb(165,235,78,335,'#FFC9A8',28);limb(255,235,342,335,'#FFC9A8',28);
  g.fillStyle='#FFC9A8';blob(()=>{g.beginPath();g.arc(72,344,21,0,2*PI)});blob(()=>{g.beginPath();g.arc(348,344,21,0,2*PI)});
  g.fillStyle='#52C77A';blob(()=>{g.beginPath();g.roundRect(140,200,140,165,46)});
  g.fillStyle='#FFC93C';g.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?11:26;g.lineTo(210+Math.cos(a)*r,280+Math.sin(a)*r)}g.closePath();g.fill();g.lineWidth=4;g.stroke();
  g.fillStyle='#9B5DE5';[[155,78,30],[210,52,36],[265,78,30]].forEach(([x,y,r])=>blob(()=>{g.beginPath();g.arc(x,y,r,0,2*PI)}));
  g.fillStyle='#FFD9BF';blob(()=>{g.beginPath();g.arc(210,128,82,0,2*PI)});
  g.fillStyle=ink;g.beginPath();g.arc(180,122,9,0,2*PI);g.arc(240,122,9,0,2*PI);g.fill();
  g.lineWidth=6;g.beginPath();g.arc(210,142,26,.15*PI,.85*PI);g.stroke();
  g.fillStyle='rgba(255,105,140,.35)';g.beginPath();g.arc(160,150,12,0,2*PI);g.arc(260,150,12,0,2*PI);g.fill();
  return c;
}

applyDims(FMT);goStep(1);
requestAnimationFrame(render);
window.WB={dbg:{grpOf:k=>grpOf(k),handleAt:m=>handleAt(m),gHandleAt:m=>gHandleAt(m),slotHit:m=>slotHit(m)},setFormat,get LW(){return LW},S,K,fk,wear,zoneAt,runAction,frameAt,unfreeze:()=>{S.frozen=false;stopPlay()},get MOTIONS(){return MOTIONS},buildKitZip,ingest,goStep,headCut:()=>headCut(),aiJoints,aiSkeleton,finishCut:d=>finishCut(d),loadQD:()=>loadQD(),cutOpen:f=>cutOpen(f),cutUndo:()=>cutUndo(),cutRedo:()=>cutRedo(),PK,useImage:im=>useImage(im)};

/* ---- 360° turn: the whole body turns around its middle, the head turns like a ball ---- */
const TDEPTH={nose:1.25,mouth:1.08,eyeL:1.07,eyeR:1.07,browL:1.08,browR:1.08,glasses:1.12,hair:1.0,head:1};
const LIMBB={uarmL:1,larmL:1,uarmR:1,larmR:1,ulegL:1,llegL:1,ulegR:1,llegR:1};
function opaqueBox(im){if(im._ob)return im._ob;const sc=Math.min(1,160/Math.max(im.width,im.height)),w=Math.max(2,Math.round(im.width*sc)),h=Math.max(2,Math.round(im.height*sc));
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);let d;try{d=g.getImageData(0,0,w,h).data}catch(e){return im._ob=[0,im.width,0,im.height,'#2B2340']}
  let x0=w,x1=0,y0=h,y1=0,cr=0,cg=0,cb=0,cn=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]>60){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    if(y<h*.3&&d[i]+d[i+1]+d[i+2]<300){cr+=d[i];cg+=d[i+1];cb+=d[i+2];cn++}}}
  const col=cn>20?`rgb(${cr/cn|0},${cg/cn|0},${cb/cn|0})`:'#2B2340';return im._ob=[x0/sc,(x1+1)/sc,y0/sc,(y1+1)/sc,col]}
function hairColor(){const hr=K.st.hair;if(hr&&hr.act>=0){const im=hr.items[hr.act].f.img;return opaqueBox(im)[4]}const h=kitItem(KS.head,0,null);return h?opaqueBox(h.it.f.img)[4]:'#2B2340'}
function turnSetup(M,TA,yaw){const ca=Math.cos(TA),sa=Math.sin(TA),cx=M[BI.spine][4],h=TA+yaw,ch=Math.cos(h);
  const hm=M[BI.head],hc=K.st.head,hdx=hc.x-hm[2],hdy=hc.y-hm[3],hPx=hm[4]+hdx*Math.cos(hm[6])-hdy*Math.sin(hm[6]);
  const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  return{TA,ca,sa,cx,h,front:sm((ch+.28)/.3),back:sm((.35-ch)/.2),hShift:(hPx-cx)*ca-(hPx-cx),wB:(ca<-1e-9?-1:1)*(.62+.38*Math.abs(ca))}}
function partPx(o,s,M){const m=M[BI[o.bone||s.bone]],dx=o.x-m[2],dy=o.y-m[3];return m[4]+dx*Math.cos(m[6])-dy*Math.sin(m[6])}
function turnOrder(TU,prof){const base=kitOrder(prof),rest=K.st.torso.act>=0?K.st.torso.x:(K.joints?K.joints.hip[0]:0);
  const key=s=>{let z=kz(s,prof);const b=K.st[s.k].bone||s.bone;if(LIMBB[b]){const side=Math.sign(K.st[s.k].x-rest)||0,near=-side*TU.sa;z+=near>.35?6+near:near<-.35?-6+near:0}return z};
  return base.slice().sort((a,b)=>key(a)-key(b))}
function turnPart(TU,s,o,M){const b=o.bone||s.bone;
  if(b==='head'){const isHead=s.k==='head',isHair=s.k==='hair'||s.from==='hair';if(isHead||isHair){if(TU.front<=.01&&TU.back<=.01)return null}else{if(TU.front<=.01)return null;if(TU.front<1)ctx.globalAlpha*=TU.front}
    ctx.translate(TU.hShift,0);return{head:true,isHead,isHair}}
  const Px=partPx(o,s,M),w=TU.wB,tx=TU.cx+(Px-TU.cx)*TU.ca-w*Px;ctx.translate(tx,0);ctx.scale(w,1);return{head:false}}
// head parts: a true ball turn (no stretching); the far side slips behind; past the side the back of the head shows
function headDraw(img,o,kk,TU,k,TW){const hc=K.st.head,hr=kitItem(KS.head,0,null);if(!hr){ctx.drawImage(img,-img.width/2,-img.height/2);return}
  const him=hr.it.f.img,ob=opaqueBox(him),hq=hc.s*(hr.it.k||1)*(hc.flip?-1:1),hcx=hc.x+((ob[0]+ob[1])/2-him.width/2)*hq,R0=Math.abs((ob[1]-ob[0])/2*hq)*.94;
  const W=img.width,Hh=img.height,fs=o.flip?-1:1,cr=Math.cos(o.rot-hc.rot),sc=o.s*kk*fs*(Math.abs(cr)>.3?cr:1),h=TU.h;
  if(TU.back>.01&&(TW.isHead||TW.isHair)){const ga=ctx.globalAlpha;ctx.globalAlpha=ga*TU.back;
    const sq=.82+.18*Math.abs(Math.cos(h));ctx.save();ctx.scale(sq,1);
    if(TW.isHead){if(!img._backC||img._backCol!==hairColor()){const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=hairColor();g.fillRect(0,0,W,Hh);
      g.globalCompositeOperation='source-atop';const gr=g.createLinearGradient(0,0,0,Hh);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=gr;g.fillRect(0,0,W,Hh);img._backC=c;img._backCol=hairColor()}
      ctx.drawImage(img._backC,-W/2,-Hh/2)}else{ctx.scale(-1,1);ctx.drawImage(img,-W/2,-Hh/2)}
    ctx.restore();ctx.globalAlpha=ga;if(TU.front<=.01)return;ctx.globalAlpha=ga*TU.front}else if(TW.isHead||TW.isHair){if(TU.front<=.01)return;ctx.globalAlpha*=TU.front}
  const R=R0*(TDEPTH[k]||(KS[k]&&KS[k].from&&TDEPTH[KS[k].from])||1.06),H2=PI/2;
  const map=x=>{const d=x-hcx,ad=Math.abs(d),sg=Math.sign(d)||1;const th=ad>=R?sg*H2:Math.asin(d/R),ph=th+h;if(Math.abs(ph)>H2)return null;return hcx+R*Math.sin(ph)+(ad>R?(d-sg*R)*Math.cos(ph):0)};
  const N=Math.max(12,Math.min(80,Math.round(W/4))),sw=W/N;
  for(let i=0;i<N;i++){const l0=-W/2+i*sw,l1=l0+sw,x0=o.x+l0*sc,x1=o.x+l1*sc,m0=map(x0),m1=map(x1);if(m0==null||m1==null)continue;
    const a=l0+(m0-x0)/sc,b=l1+(m1-x1)/sc,w=b-a;if(w<=.05)continue;ctx.drawImage(img,i*sw,0,sw,Hh,a,-Hh/2,w+.7,Hh)}}
function setYaw(deg,live){S.pose.yaw=Math.max(-180,Math.min(180,deg))*PI/180;if(S.play)stopPlay();onEdit(true);syncYaw()}
function setTurn(deg){deg=((deg+180)%360+360)%360-180;S.pose.turn=deg*PI/180;if(S.play)stopPlay();onEdit(true);syncYaw()}
function syncPT(){const k=$('ptSel')&&$('ptSel').value;if(!k)return;const d=Math.round(((S.pose.pt||{})[k]||0)*180/PI),el=$('ptSl');if(el&&document.activeElement!==el)el.value=d;$('ptVal').textContent=d+'°';
  $('st3d').classList.toggle('on',!K.flat);$('stFlat').classList.toggle('on',!!K.flat);['ptSl','ptSel','ptZero','yawSl'].forEach(id=>$(id).disabled=!!K.flat)}
function setPT(k,deg){S.pose.pt={...(S.pose.pt||{})};S.pose.pt[k]=Math.max(-30,Math.min(30,deg))*PI/180;if(S.play)stopPlay();onEdit(true);syncPT()}
function syncYaw(){try{syncPT()}catch(e){}const ts=$('turnSl'),tv=$('turnVal'),td=Math.round((S.pose.turn||0)*180/PI);if(ts&&document.activeElement!==ts)ts.value=td;if(tv)tv.textContent=td+'°';const el=$('yawSl');if(el&&document.activeElement!==el)el.value=Math.round((S.pose.yaw||0)*180/PI);const v=$('yawVal');if(v)v.textContent=Math.round((S.pose.yaw||0)*180/PI)+'°'}

/* ================= Version 2: turnaround pictures (front · ¾ · side · ¾ back · back) =================
   Like pro 2D tools (Cartoon Animator 360 head, Live2D angle keys): real drawings for each view, swapped by angle
   with a quick squash so the turn reads as a cartoon turn. Without them the turn is limited to what looks right. */
const TVK=['q','side','qb','back'],TVN={q:'¾',side:'Side',qb:'¾ back',back:'Back'},TVA={front:0,q:45,side:90,qb:135,back:180};
function tvFile(v){const t=(K.tv||{})[v];return t&&K.fmap&&K.fmap[t.id]?K.fmap[t.id]:null}
function tvHas(){return TVK.some(v=>tvFile(v))}
function renderTV(){const row=$('tvRow');if(!row)return;
  row.innerHTML=TVK.map(v=>{const f=tvFile(v),t=(K.tv||{})[v];return`<div class="tv${f?' has':''}" data-tv="${v}" title="${f?'Tap to change':'Tap to add the '+TVN[v]+' view'}">${f?`<img alt="" src="${f.url}" style="${t.flip?'transform:scaleX(-1)':''}"><button class="fl" data-tvfl="${v}" title="Face the other way">↔</button><button class="rm" data-tvrm="${v}" title="Remove">✕</button>`:'<span style="display:block;height:58px;line-height:58px;font-size:22px">➕</span>'}<em>${TVN[v]}</em></div>`}).join('');
  const n=TVK.filter(v=>tvFile(v)).length;$('tvState').textContent=n?`${n}/4 views · 3D up to 25°, then these views to 360°`:'optional · body holds at 25° without them'}
let tvPick=null;
$('tvRow').addEventListener('click',e=>{const fl=e.target.closest('[data-tvfl]');if(fl){pushHist();const t=K.tv[fl.dataset.tvfl];t.flip=!t.flip;renderTV();return}
  const rm=e.target.closest('[data-tvrm]');if(rm){pushHist();delete K.tv[rm.dataset.tvrm];renderTV();return}
  const b=e.target.closest('[data-tv]');if(b){tvPick=b.dataset.tv;$('tvOne').click()}});
async function tvAddBlob(blob,name){const url=URL.createObjectURL(blob),img=await loadImg(url);const f={id:++K.uid,name,url,img,tv:true,blob};K.files.push(f);(K.fmap||(K.fmap={}))[f.id]=f;return f}
$('tvOne').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl||!tvPick)return;pushHist();const c=await cutWhite(await loadImg(URL.createObjectURL(fl)));
  const f=await tvAddBlob(c.blob,fl.name);(K.tv||(K.tv={}))[tvPick]={id:f.id,flip:false};renderTV();toast(`🔄 ${TVN[tvPick]} view added`);autoSave(true)};
$('tvSheetBtn').onclick=()=>$('tvSheet').click();
$('tvSheet').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;toast('📄 Splitting the sheet…');
  try{const im=await loadImg(URL.createObjectURL(fl)),parts=await splitSheet(im);if(parts.length<2){toast('Could not find separate views: try a sheet with white space between them');return}
    pushHist();K.tv=K.tv||{};const order=parts.length>=5?['front','q','side','qb','back']:parts.length===4?['front','q','side','back']:parts.length===3?['front','side','back']:['front','side'];
    let n=0;for(let i=0;i<parts.length&&i<order.length;i++){if(order[i]==='front')continue;const f=await tvAddBlob(parts[i].blob,`${fl.name} ${order[i]}`);K.tv[order[i]]={id:f.id,flip:false};n++}
    renderTV();autoSave(true);toast(`📄 Found ${parts.length} views: ${n} added. Use ↔ on any view that faces the wrong way`)}catch(err){toast('Could not read that picture')}};
const TV_PROMPT=`Character turnaround model sheet of the exact same character as my picture (same face, hair, clothes, colours, outlines and art style). Show the character FIVE times in one row, left to right, evenly spaced with white space between them, all the same size and height, feet on the same line, standing straight with arms relaxed at the sides, full body: 1) front view, 2) three-quarter view turned to the right, 3) side profile facing right, 4) three-quarter back view, 5) back view. Plain pure white background, no shadows, no text, no labels, no floor.`;
$('tvPromptBtn').onclick=async()=>{try{await navigator.clipboard.writeText(TV_PROMPT);toast('📋 Prompt copied: paste it into an AI image tool with your character picture, then 📄 Split a sheet')}catch(e){prompt('Copy this prompt:',TV_PROMPT)}};
// make near-white background see-through (flood from the edges, so white inside the character stays)
async function cutWhite(im,box){const sx=box?box[0]:0,sy=box?box[1]:0,w=box?box[2]-box[0]:im.naturalWidth||im.width,h=box?box[3]-box[1]:im.naturalHeight||im.height;
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,sx,sy,w,h,0,0,w,h);const id=g.getImageData(0,0,w,h),d=id.data;
  const bg=i=>d[i+3]<20||(d[i]>232&&d[i+1]>232&&d[i+2]>232),seen=new Uint8Array(w*h),st=[];
  for(let x=0;x<w;x++){st.push(x,(h-1)*w+x)}for(let y=0;y<h;y++){st.push(y*w,y*w+w-1)}
  while(st.length){const p=st.pop();if(seen[p])continue;seen[p]=1;if(!bg(p*4))continue;d[p*4+3]=0;const x=p%w,y=p/w|0;if(x>0)st.push(p-1);if(x<w-1)st.push(p+1);if(y>0)st.push(p-w);if(y<h-1)st.push(p+w)}
  let x0=w,x1=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  // closed-in white gaps in the lower half (between legs/arms) are background too; eyes and teeth (upper half) stay
  if(x1>0){const midY=y0+(y1-y0)*.45,minA=(x1-x0)*(y1-y0)*.002;for(let p0=0;p0<w*h;p0++){if(seen[p0]||!bg(p0*4)||d[p0*4+3]===0)continue;const q=[p0],comp=[];let sy=0;seen[p0]=1;
      while(q.length){const p=q.pop();comp.push(p);sy+=p/w|0;const x=p%w,y=p/w|0;for(const n of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(n>=0&&!seen[n]&&bg(n*4)&&d[n*4+3]>0){seen[n]=1;q.push(n)}}
      if(comp.length>minA&&sy/comp.length>midY)for(const p of comp)d[p*4+3]=0}}
  g.putImageData(id,0,0);if(x1<0)x1=w-1,x0=0,y0=0,y1=h-1;const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);
  return{blob:await new Promise(r=>o.toBlob(r,'image/png')),w:o.width,h:o.height}}
async function splitSheet(im){const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,W,H).data;
  const col=new Float32Array(W);for(let x=0;x<W;x++){let n=0;for(let y=0;y<H;y+=2){const i=(y*W+x)*4;if(d[i+3]>20&&!(d[i]>232&&d[i+1]>232&&d[i+2]>232))n++}col[x]=n}
  const segs=[];let a=-1;for(let x=0;x<=W;x++){const on=x<W&&col[x]>1;if(on&&a<0)a=x;if(!on&&a>=0){segs.push([a,x]);a=-1}}
  // merge tiny gaps (inside one figure), drop specks
  const m=[];for(const sg of segs){const L=m[m.length-1];if(L&&sg[0]-L[1]<W*.012)L[1]=sg[1];else m.push(sg.slice())}
  const big=m.filter(sg=>sg[1]-sg[0]>W*.03);const out=[];for(const [x0,x1] of big){const r=await cutWhite(im,[Math.max(0,x0-4),0,Math.min(W,x1+4),H]);out.push(r)}return out}
// which view to show for a body turn angle (degrees): nearest view that exists
function tvChoose(deg){const a=Math.abs(((deg+180)%360+360)%360-180);let best='front',bd=a;for(const v of TVK){if(!tvFile(v))continue;const dd=Math.abs(a-TVA[v]);if(dd<bd){bd=dd;best=v}}
  // sides need art: if the nearest existing view is far away, stay on the closest real one
  return{v:best,dir:(((deg+180)%360+360)%360-180)<0?-1:1,a}}
// squash at each view change, the classic 2D turn
function tvSquash(a){const bounds=[];const have=['front',...TVK.filter(v=>tvFile(v))].map(v=>TVA[v]).sort((x,y)=>x-y);for(let i=0;i<have.length-1;i++)bounds.push((have[i]+have[i+1])/2);
  let s=1;for(const b of bounds){const d=Math.abs(a-b);if(d<12)s=Math.min(s,.86+.14*(d/12))}return s}
function charBox(){const keys=KSLOTS.map(x=>x.k).filter(k=>K.st[k].act>=0);let b=null;for(const k of keys){const x=partBox(k);if(!x)continue;b=b?[Math.min(b[0],x[0]),Math.min(b[1],x[1]),Math.max(b[2],x[2]),Math.max(b[3],x[3])]:x}return b}
function drawKitTurn(P,M,t){const td=(P.turn||0)*180/PI,a=((td+180)%360+360)%360-180,yd=(P.yaw||0)*180/PI,pt=P.pt||{},anyPT=!K.flat&&PTK.some(k=>Math.abs(pt[k]||0)>.005);
  if(P.prof){drawKit(M,t);return}
  // 🧊 real 3D models (from TRELLIS etc.): one model of the user's own character turns; nothing swaps
  const bm=!K.flat&&K.m3&&K.m3.body&&K.fmap[K.m3.body.id]?M3.models.get(K.m3.body.id):null,hm=!K.flat&&K.m3&&K.m3.head&&K.fmap[K.m3.head.id]?M3.models.get(K.m3.head.id):null;
  if(bm&&bm.ready&&Math.abs(a)>=.5){const bp=bodyPlace(M);if(bp&&drawModel(bm,bp.x,bp.y,bp.h,a*PI/180,0,{front:(K.m3.body.front||0)*PI/2,flip:K.m3.body.flip}))return}
  if(hm&&hm.ready){const ba=Math.max(-TURN3D,Math.min(TURN3D,a));S.dp={...P,yaw:0};
    if(Math.abs(ba)<.5&&!anyPT){S.dp={...P,turn:0,yaw:0};drawKitNoHead(M,t,0)}else draw3D(P,M,t,ba*PI/180,0,0);S.dp=P;
    const hp=headPlace(M);if(hp){const sc=K.m3.head.size||1;drawModel(hm,hp.x,hp.y,hp.h*sc,(a+yd)*PI/180,hp.ang,{front:(K.m3.head.front||0)*PI/2,flip:K.m3.head.flip})}return}
  // body: whole-body pictures past 25° (if any); otherwise the body holds at 25° (3D) / front (flat)
  if(Math.abs(a)>TURN3D&&tvHas()){const c=tvChoose(td),sq=tvSquash(c.a);if(c.v!=='front'&&drawTVSprite(M,c.v,c.dir,sq))return}
  const bodyA=K.flat?0:Math.max(-TURN3D,Math.min(TURN3D,a)),headTot=a+yd,dir=headTot<0?-1:1;
  const bl=hvHas()?hvBlend(headTot):[['front',1]],front=(bl.find(x=>x[0]==='front')||[0,0])[1];
  const twD=Math.max(-30,Math.min(30,(pt.body||0)*180/PI)),head3d=K.flat?0:Math.max(-TURN3D,Math.min(TURN3D,bodyA+twD+yd))-bodyA-twD;
  if(K.flat||(Math.abs(bodyA)<.5&&Math.abs(head3d)<.5&&!anyPT)){
    if(front<1){S.dp={...P,turn:0,yaw:0};drawKitNoHead(M,t,front);S.dp=P}else{S.dp={...P,turn:0,yaw:0};drawKit(M,t);S.dp=P}}
  else if(!draw3D(P,M,t,bodyA*PI/180,head3d*PI/180,front)){S.dp={...P,turn:0,yaw:0};drawKit(M,t);S.dp=P}
  for(const [v,w] of bl)if(v!=='front')drawHeadView(M,v,w,dir,bodyA*PI/180)}
// 2D drawing with the head parts faded (for crossfading into head drawings)
function drawKitNoHead(M,t,al){const ga=ctx.globalAlpha;S.headAl=al;drawKit(M,t);S.headAl=null;ctx.globalAlpha=ga}
function drawTVSprite(M,v,dir,sq){const f=tvFile(v);if(!f)return false;const t=K.tv[v],im=f.img,cb=charBox();if(!cb)return false;
  const ob=opaqueBox(im),H=cb[3]-cb[1],sc=H/(ob[3]-ob[2]),m=M[BI.spine],dy=m[5]-m[3],hipRestX=m[2],cx=m[4],footY=cb[3]+dy;
  ctx.save();ctx.translate(cx,footY);ctx.scale(sc*sq*(t.flip?-1:1)*dir,sc);ctx.drawImage(im,-(ob[0]+ob[1])/2,-ob[3]);ctx.restore();return true}

/* ================= Version 3: real 3D turning, built in (free, open idea: "inflation", like Google's open-source Monster Mash) =================
   Every flat picture is inflated into a soft 3D shape (head = dome, arms/legs = tubes, nose = bump), the picture is wrapped on it,
   and the character is drawn with WebGL. Turning then shows the near side, hides the far side behind, and never stretches the face. */
const G3={gl:null,cv:null,prog:null,meshes:new WeakMap(),tex:new WeakMap(),ok:null};
const INF={head:.85,hair:.35,torso:.62,uarm:.8,larm:.8,hand:.45,uleg:.75,lleg:.75,shoe:.6,eye:.08,brow:.05,mouth:.06,nose:.5,glasses:.03};
const infK=k=>{const b=k.replace(/[LR]$/,'').replace(/^x\d+_\w+$/,'');return INF[b]??INF[(KS[k]&&KS[k].from||'').replace(/[LR]$/,'')]??.3};
function g3init(){if(G3.ok!==null)return G3.ok;try{const c=document.createElement('canvas');const gl=c.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)return G3.ok=false;
  const vs=`attribute vec3 p;attribute vec2 uv;attribute vec2 uvb;attribute vec2 gr;uniform mat3 A,Bp,Lm;uniform vec2 bJ,bD;uniform float bZ,bA,bOn,bSide;uniform mat2 Ai;varying float jf;uniform float zs,zb,hx,hz,hc,hsn,tx,tc,tsn,up,bx,bc,bs,W,H,ang,amt,cf,hpv;varying vec2 v;varying vec2 vb;varying float bk;varying float sh;varying float fz;varying float st;
    void main(){vec3 q;if(bOn>0.5){vec2 rr=(Lm*vec3(p.xy,1.0)).xy,d=rr-bJ;float a=bA*smoothstep(-bZ,bZ,dot(d,bD)),ca=cos(a),sa=sin(a);q=Bp*vec3(bJ+vec2(d.x*ca-d.y*sa,d.x*sa+d.y*ca),1.0);jf=smoothstep(0.12,0.6,dot(d,bD)*bSide/bZ);}else{q=A*vec3(p.xy,1.0);jf=0.0;}float x=q.x,y=q.y,z=zb+p.z*zs;
      float dx=x-hx,dz=z-hz;x=hx+dx*hc+dz*hsn;z=hz-dx*hsn+dz*hc;
      if(up>0.5){float ex=x-tx;x=tx+ex*tc+z*tsn;z=-ex*tsn+z*tc;}
      float dx2=x-bx;float x2=bx+dx2*bc+z*bs;float z2=-dx2*bs+z*bc;
      gl_Position=vec4(x2/W*2.0-1.0,1.0-y/H*2.0,clamp(-z2/6000.0,-1.0,1.0),1.0);v=uv;vb=uvb;bk=p.z<-0.0001?1.0:0.0;sh=0.80+0.2*abs(p.z);
      vec2 g=Ai*gr*zs;float sg=p.z<-0.0001?-1.0:1.0;vec3 n=normalize(vec3(-g.x*sg,-g.y*sg,sg));float nz2=-n.x*sin(ang)+n.z*cos(ang);
      fz=cf>0.5?1.0:mix(abs(n.z),nz2*sg,amt)*sg;st=cf>0.5?0.0:(1.0-smoothstep(0.3+0.2*hpv,0.7+0.2*hpv,abs(n.z)))*amt;}`;
  const fs=`precision mediump float;uniform sampler2D t;uniform float al,nb,hp;uniform vec3 bc3,skin;varying vec2 v;varying vec2 vb;varying float bk;varying float sh;varying float fz;varying float st;varying float jf;
    void main(){vec4 c=texture2D(t,v);if(jf>0.001){float lu=dot(c.rgb/max(c.a,0.001),vec3(0.3,0.59,0.11));c*=1.0-jf*(1.0-smoothstep(0.16,0.34,lu));}if(c.a<0.1||(bk>0.5&&nb>0.5))discard;vec4 e=texture2D(t,vb);vec3 side=(e.a>0.3?mix(e.rgb/max(e.a,0.001),bc3,0.4):bc3);vec3 col;
      if(bk>0.5)col=side*sh;else col=c.rgb/max(c.a,0.001);
      vec3 wall=e.a>0.3?e.rgb/max(e.a,0.001):side;if(hp>0.5){vec3 oc=c.rgb/max(c.a,0.001);float dark=1.0-step(0.32,max(oc.r,max(oc.g,oc.b)));float upper=1.0-smoothstep(0.34,0.44,v.y);wall=mix(skin,bc3,dark*upper);if(bk>0.5)col=skin*sh;}float s=smoothstep(0.08,0.42,st);col=mix(col,wall*(1.0-0.14*st),s);
      float ink=st*(1.0-smoothstep(0.06,0.16,abs(fz)));col=mix(col,vec3(0.13,0.11,0.17),ink);float a2=max(smoothstep(0.22,0.62,c.a),smoothstep(0.5,0.8,s))*al;if(s>0.5)col=mix(col,wall*(1.0-0.14*st),smoothstep(0.5,0.8,s));gl_FragColor=vec4(col,a2);}`;
  const sh=(ty,src)=>{const o=gl.createShader(ty);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');
  G3.gl=gl;G3.cv=c;G3.prog=pr;G3.loc={};for(const n of ['A','Bp','Lm','bJ','bD','bZ','bA','bOn','bSide','zs','zb','hx','hz','hc','hsn','tx','tc','tsn','up','bx','bc','bs','W','H','t','al','bc3','nb','Ai','ang','amt','cf','hp','skin','hpv'])G3.loc[n]=gl.getUniformLocation(pr,n);G3.loc.p=gl.getAttribLocation(pr,'p');G3.loc.uv=gl.getAttribLocation(pr,'uv');G3.loc.uvb=gl.getAttribLocation(pr,'uvb');G3.loc.gr=gl.getAttribLocation(pr,'gr');
  return G3.ok=true}catch(e){console.warn('3D off',e);return G3.ok=false}}
// inflate a picture: distance from the outline -> round height (dome profile)
function inflate(img){let m=G3.meshes.get(img);if(m)return m;const W0=img.naturalWidth||img.width,H0=img.naturalHeight||img.height,N=Math.max(32,Math.min(128,Math.round(Math.max(W0,H0)/4)));
  const gw=Math.max(2,Math.round(N*W0/Math.max(W0,H0))),gh=Math.max(2,Math.round(N*H0/Math.max(W0,H0)));
  const c=document.createElement('canvas');c.width=gw;c.height=gh;const g=c.getContext('2d');g.drawImage(img,0,0,gw,gh);let d;try{d=g.getImageData(0,0,gw,gh).data}catch(e){d=new Uint8ClampedArray(gw*gh*4).fill(255)}
  const inside=new Uint8Array(gw*gh);for(let i=0;i<gw*gh;i++)inside[i]=d[i*4+3]>40?1:0;
  // distance to outside (two-pass chamfer)
  const INFd=1e9,D=new Float32Array(gw*gh);for(let i=0;i<gw*gh;i++)D[i]=inside[i]?INFd:0;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;if(!D[i])continue;let v=D[i];if(x===0||y===0||x===gw-1||y===gh-1)v=Math.min(v,1);
    if(x>0)v=Math.min(v,D[i-1]+1);if(y>0)v=Math.min(v,D[i-gw]+1);if(x>0&&y>0)v=Math.min(v,D[i-gw-1]+1.414);if(x<gw-1&&y>0)v=Math.min(v,D[i-gw+1]+1.414);D[i]=v}
  for(let y=gh-1;y>=0;y--)for(let x=gw-1;x>=0;x--){const i=y*gw+x;if(!D[i])continue;let v=D[i];
    if(x<gw-1)v=Math.min(v,D[i+1]+1);if(y<gh-1)v=Math.min(v,D[i+gw]+1);if(x<gw-1&&y<gh-1)v=Math.min(v,D[i+gw+1]+1.414);if(x>0&&y<gh-1)v=Math.min(v,D[i+gw-1]+1.414);D[i]=v}
  let dm=1;for(let i=0;i<gw*gh;i++)if(D[i]>dm)dm=D[i];
  // vertices on cell corners; height from the 4 cells around (smooth), dome profile sqrt(1-(1-t)^2)
  const VW=gw+1,VH=gh+1,NV=VW*VH,P=new Float32Array(NV*2*3),UV=new Float32Array(NV*2*2),Hh=new Float32Array(NV),sx=W0/gw,sy=H0/gh;
  for(let y=0;y<VH;y++)for(let x=0;x<VW;x++){let s=0,n=0,edge=false;for(const [cx,cy] of [[x-1,y-1],[x,y-1],[x-1,y],[x,y]]){if(cx>=0&&cy>=0&&cx<gw&&cy<gh){s+=D[cy*gw+cx];n++;if(!inside[cy*gw+cx])edge=true}else edge=true}
    const t=edge?0:Math.min(1,(n?s/n:0)/dm),h=Math.sqrt(Math.max(0,1-(1-t)*(1-t))),k=y*VW+x;Hh[k]=h;for(const [o,sg] of [[0,1],[NV,-1]]){const q=k+o;P[q*3]=x*sx-W0/2;P[q*3+1]=y*sy-H0/2;P[q*3+2]=h*sg;UV[q*2]=x/gw;UV[q*2+1]=y/gh}}
  const idx=[];for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){if(!inside[y*gw+x]){let near=false;for(let yy=-1;yy<=1&&!near;yy++)for(let xx=-1;xx<=1;xx++){const X=x+xx,Y=y+yy;if(X>=0&&Y>=0&&X<gw&&Y<gh&&inside[Y*gw+X]){near=true;break}}if(!near)continue}
    const a=y*VW+x,b=a+1,c2=a+VW,e=c2+1;idx.push(a,c2,b,b,c2,e,a+NV,b+NV,c2+NV,b+NV,e+NV,c2+NV)}
    const UVB=new Float32Array(NV*2*2);{let mx=0,my=0,mn=0;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(inside[y*gw+x]){mx+=x+.5;my+=y+.5;mn++}mx=mn?mx/mn:gw/2;my=mn?my/mn:gh/2;
    const ins=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y);return X>=0&&Y>=0&&X<gw&&Y<gh&&inside[Y*gw+X]},inset=Math.max(2,dm*.38);
    for(let y=0;y<VH;y++)for(let x=0;x<VW;x++){const k=y*VW+x;let dx=x-mx,dy=y-my;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;let px=x,py=y;
      if(ins(px,py)||ins(px-1,py-1)){let st=0;while(st++<400&&(ins(px,py)||ins(px-.5,py-.5))){px+=dx*.5;py+=dy*.5}}
      let sx2=px-dx*inset,sy2=py-dy*inset;let guard=0;while(guard++<60&&!ins(sx2,sy2)&&Math.hypot(sx2-mx,sy2-my)>.5){sx2-=dx*.5;sy2-=dy*.5}
      UVB[k*2]=UVB[(k+NV)*2]=Math.max(0,Math.min(1,sx2/gw));UVB[k*2+1]=UVB[(k+NV)*2+1]=Math.max(0,Math.min(1,sy2/gh))}}
  const GR=new Float32Array(NV*2*2);for(let y=0;y<VH;y++)for(let x=0;x<VW;x++){const k=y*VW+x,hA=(X,Y)=>Hh[Math.max(0,Math.min(VH-1,Y))*VW+Math.max(0,Math.min(VW-1,X))];
    const gx=(hA(x+1,y)-hA(x-1,y))/(2*sx),gy=(hA(x,y+1)-hA(x,y-1))/(2*sy);GR[k*2]=GR[(k+NV)*2]=gx;GR[k*2+1]=GR[(k+NV)*2+1]=gy}
  m={P,UV,UVB,GR,I:new Uint32Array(idx),n:idx.length,gw,gh,VW,NV,Hh,W0,H0,rad:Math.min(W0,H0)/2};
  const gl=G3.gl;if(gl){m.bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bp);gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);m.bu=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bu);gl.bufferData(gl.ARRAY_BUFFER,UV,gl.STATIC_DRAW);m.bb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bb);gl.bufferData(gl.ARRAY_BUFFER,UVB,gl.STATIC_DRAW);m.bg=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bg);gl.bufferData(gl.ARRAY_BUFFER,GR,gl.STATIC_DRAW);
    m.bi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.bi);gl.getExtension('OES_element_index_uint');gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW)}
  G3.meshes.set(img,m);return m}
// head parts hug the head: each vertex sits on the head's surface (front) or behind it (back shell)
function conformMesh(s,o,r,img,hc,hr,headMesh){const key=[o.x,o.y,o.rot,o.s,o.flip,o.flipV,r.it.k||1,hc.x,hc.y,hc.rot,hc.s,hc.flip,hr.it.k||1,hr.it.f.id].join(',');
  const cache=G3.conf||(G3.conf=new Map()),ck=s.k+'|'+(r.it.f.id);let e=cache.get(ck);if(e&&e.key===key&&e.img===img)return e.m;
  const base=inflate(img),gl=G3.gl,P=new Float32Array(base.P),NV=base.NV,fs=o.flip?-1:1,fv=o.flipV?-1:1,q=o.s*(r.it.k||1),c=Math.cos(o.rot),sn=Math.sin(o.rot);
  const hq=hc.s*(hr.it.k||1),hfs=hc.flip?-1:1,hfv=hc.flipV?-1:1,hcos=Math.cos(-hc.rot),hsin=Math.sin(-hc.rot),HR=headMesh.rad*INF.head*hq,kb=s.k.replace(/[LR]$/,''),own=base.rad*infK(s.k)*q;
  for(let k=0;k<NV;k++){const lx=P[k*3]*fs*q,ly=P[k*3+1]*fv*q,wx=o.x+lx*c-ly*sn,wy=o.y+lx*sn+ly*c,dx=wx-hc.x,dy=wy-hc.y,hx=(dx*hcos-dy*hsin)/(hq*hfs),hy=(dx*hsin+dy*hcos)/(hq*hfv);
    const surf=heightAt(headMesh,hx,hy)*HR,hf=base.Hh[k];let zf=surf+(kb==='nose'?own*hf:own*hf*.5)+(kb==='glasses'?3:kb==='hair'?2:1.2);
    if(kb==='hair'&&surf<=0)zf=own*hf;P[k*3+2]=zf/q;P[(k+NV)*3+2]=(hf<=0?zf:-Math.max(surf,own*hf)*.9)/q}
  const m=Object.assign({},base);m.bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bp);gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);
  if(e&&e.m.bp)gl.deleteBuffer(e.m.bp);cache.set(ck,{key,img,m});return m}
// the hidden side of a part: its main colour, a little darker (like the unseen side of a 3D model)
function sideColor(img,k){if(img._sc)return img._sc;const c=document.createElement('canvas'),w=32,h=Math.max(2,Math.round(32*img.height/img.width));c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0,w,h);
  let d;try{d=g.getImageData(0,0,w,h).data}catch(e){return img._sc=[.3,.3,.3]}const bins=new Map();
  let op=0,dk=0;for(let i=0;i<w*h;i++){if(d[i*4+3]<128)continue;op++;if(d[i*4]+d[i*4+1]+d[i*4+2]<120)dk++}const skipDark=dk<op*.6;
  for(let i=0;i<w*h;i++){if(d[i*4+3]<128)continue;const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];if(skipDark&&r+gg+b<120)continue;const key=(r>>5)+','+(gg>>5)+','+(b>>5);const e=bins.get(key)||[0,0,0,0];e[0]+=r;e[1]+=gg;e[2]+=b;e[3]++;bins.set(key,e)}
  let best=null;for(const e of bins.values())if(!best||e[3]>best[3])best=e;const f=.82;return img._sc=best?[best[0]/best[3]/255*f,best[1]/best[3]/255*f,best[2]/best[3]/255*f]:[.25,.25,.25]}
// the face's own skin colour (most common skin-like colour in the head picture)
function skinColor(img){if(img._skin)return img._skin;const c=document.createElement('canvas'),w=48,h=Math.max(2,Math.round(48*img.height/img.width));c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0,w,h);
  let d;try{d=g.getImageData(0,0,w,h).data}catch(e){return img._skin=[.86,.65,.5]}const bins=new Map();
  for(let i=0;i<w*h;i++){if(d[i*4+3]<160)continue;const r=d[i*4],gg=d[i*4+1],b=d[i*4+2];if(!(r>110&&r>gg+12&&gg>b&&r-b>30))continue;const k=(r>>4)+','+(gg>>4)+','+(b>>4),e=bins.get(k)||[0,0,0,0];e[0]+=r;e[1]+=gg;e[2]+=b;e[3]++;bins.set(k,e)}
  let best=null;for(const e of bins.values())if(!best||e[3]>best[3])best=e;return img._skin=best?[best[0]/best[3]/255,best[1]/best[3]/255,best[2]/best[3]/255]:[.86,.65,.5]}
function inflateHead(img){G3.hm=G3.hm||new WeakMap();let m=G3.hm.get(img);if(m)return m;const b=inflate(img);m=Object.assign({},b);
  const W0=b.W0,H0=b.H0,c=document.createElement('canvas'),gw=b.gw,gh=b.gh;c.width=gw;c.height=gh;const g=c.getContext('2d');g.drawImage(img,0,0,gw,gh);let d;try{d=g.getImageData(0,0,gw,gh).data}catch(e){G3.hm.set(img,b);return b}
  // face oval from skin-coloured pixels (fallback: the picture's shape)
  let n=0,sx=0,sy=0,sxx=0,syy=0,on=0,ox0=gw,ox1=0,oy0=gh,oy1=0;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=(y*gw+x)*4;if(d[i+3]<60)continue;on++;ox0=Math.min(ox0,x);ox1=Math.max(ox1,x);oy0=Math.min(oy0,y);oy1=Math.max(oy1,y);
    const R=d[i],G=d[i+1],B=d[i+2];if(R>100&&R>G+10&&G>B&&R-B>25){n++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y}}
  let cx,cy,a,bb;if(n>on*.12){cx=sx/n;cy=sy/n;a=2.05*Math.sqrt(Math.max(1,sxx/n-cx*cx));bb=2.05*Math.sqrt(Math.max(1,syy/n-cy*cy))}else{cx=(ox0+ox1)/2;cy=oy0+(oy1-oy0)*.56;a=(ox1-ox0)*.42;bb=(oy1-oy0)*.42}
  a=Math.max(a,(ox1-ox0)*.3);bb=Math.max(bb,a*.9);const VW=gw+1,NV=b.NV,P=new Float32Array(b.P),Hh=new Float32Array(b.Hh.length);
  for(let y=0;y<=gh;y++)for(let x=0;x<=gw;x++){const k=y*VW+x;if(b.Hh[k]<=0){Hh[k]=0;continue}const r2=((x-cx)/a)**2+((y-cy)/bb)**2;
    let h=r2<1?Math.sqrt(1-r2):Math.max(0,.3*(1-(Math.sqrt(r2)-1)/.5));h=Math.max(h,Math.min(b.Hh[k],.25));Hh[k]=h;P[k*3+2]=h;P[(k+NV)*3+2]=-h}
  const GR=new Float32Array(b.GR.length),sxp=W0/gw,syp=H0/gh,hA=(X,Y)=>Hh[Math.max(0,Math.min(gh,Y))*VW+Math.max(0,Math.min(gw,X))];
  for(let y=0;y<=gh;y++)for(let x=0;x<=gw;x++){const k=y*VW+x,gx=(hA(x+1,y)-hA(x-1,y))/(2*sxp),gy=(hA(x,y+1)-hA(x,y-1))/(2*syp);GR[k*2]=GR[(k+NV)*2]=gx;GR[k*2+1]=GR[(k+NV)*2+1]=gy}
  m.Hh=Hh;m.P=P;m.GR=GR;m.rad=a*sxp/INF.head*.95;const gl=G3.gl;if(gl){m.bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bp);gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);m.bg=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.bg);gl.bufferData(gl.ARRAY_BUFFER,GR,gl.STATIC_DRAW)}
  G3.hm.set(img,m);return m}
function heightAt(m,u,v){// u,v image px from centre -> 0..1 height
  const gx=Math.round((u+m.W0/2)/m.W0*m.gw),gy=Math.round((v+m.H0/2)/m.H0*m.gh);if(gx<0||gy<0||gx>m.gw||gy>m.gh)return 0;return m.Hh[gy*m.VW+gx]}
function g3tex(img){let t=G3.tex.get(img);if(t)return t;const gl=G3.gl;t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);G3.tex.set(img,t);return t}

// smooth elbows and knees: near the joint, the picture bends gradually from the upper bone's angle to the lower bone's
const BEND={uarmL:['uarmL','larmL'],larmL:['uarmL','larmL'],uarmR:['uarmR','larmR'],larmR:['uarmR','larmR'],ulegL:['ulegL','llegL'],llegL:['ulegL','llegL'],ulegR:['ulegR','llegR'],llegR:['ulegR','llegR']};
function bendSet(gl,L,s,o,r,b,C,M){const j=BEND[b];if(!j||K.noBend||L.bOn==null){if(L.bOn!=null)gl.uniform1f(L.bOn,0);return}const mp=M[BI[j[0]]],mc=M[BI[j[1]]];
  const lp=Math.hypot(mc[2]-mp[2],mc[3]-mp[3])||1,lc=(()=>{const B=BONES[BI[j[1]]],A_=K.joints[B.a],B_=K.joints[B.b];return A_&&B_?Math.hypot(B_[0]-A_[0],B_[1]-A_[1]):lp})();
  let Bp=new DOMMatrix([C.a,C.b,C.c,C.d,C.e,C.f]);Bp=Bp.translate(mp[4],mp[5]).rotate(mp[6]*180/PI).translate(-mp[2],-mp[3]);
  let Lm=new DOMMatrix().translate(o.x,o.y).rotate(o.rot*180/PI).scale(o.s*(o.flip?-1:1),o.s*(r.sy||1)*(o.flipV?-1:1));const kk=r.it.k||1;if(kk!==1)Lm=Lm.scale(kk,kk);
  const dA=Math.atan2(Math.sin(mc[6]-mp[6]),Math.cos(mc[6]-mp[6]));
  gl.uniformMatrix3fv(L.Bp,false,new Float32Array([Bp.a,Bp.b,0,Bp.c,Bp.d,0,Bp.e,Bp.f,1]));gl.uniformMatrix3fv(L.Lm,false,new Float32Array([Lm.a,Lm.b,0,Lm.c,Lm.d,0,Lm.e,Lm.f,1]));
  gl.uniform2f(L.bJ,mc[2],mc[3]);gl.uniform2f(L.bD,(mc[2]-mp[2])/lp,(mc[3]-mp[3])/lp);gl.uniform1f(L.bZ,.28*Math.min(lp,lc));gl.uniform1f(L.bA,dA);gl.uniform1f(L.bSide,b===j[0]?1:-1);gl.uniform1f(L.bOn,1)}
// draw the whole puppet in 3D: P pose, M bone matrices; turn/yaw in radians
function draw3D(P,M,t,turn,yaw,headAl=1){if(!g3init())return false;const gl=G3.gl,cv3=G3.cv,L=G3.loc;
  if(cv3.width!==cv.width||cv3.height!==cv.height){cv3.width=cv.width;cv3.height=cv.height}
  gl.viewport(0,0,cv3.width,cv3.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  gl.disable(gl.BLEND);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.useProgram(G3.prog);gl.uniform1f(L.W,cv3.width);gl.uniform1f(L.H,cv3.height);gl.uniform1f(L.al,1);
  const C=ctx.getTransform(),cs=Math.sqrt(Math.abs(C.a*C.d-C.b*C.c)),fr=FR(),swap=fr?fr.sw:null;
  // pivots: body axis through the hip; head axis through the head centre
  const mh=M[BI.spine],hipD=C.transformPoint(new DOMPoint(mh[4],mh[5]));gl.uniform1f(L.bx,hipD.x);gl.uniform1f(L.bc,Math.cos(turn));gl.uniform1f(L.bs,Math.sin(turn));
  const hc=K.st.head,hm=M[BI.head],hr=hc.act>=0?kitItem(KS.head,t,swap):null;let headM=null,headInv=null,hcD={x:0},hzD=0;
  const partMat=(s,o,r)=>{let D=new DOMMatrix([C.a,C.b,C.c,C.d,C.e,C.f]);const m=M[BI[o.bone||s.bone]];D=D.translate(m[4],m[5]).rotate(m[6]*180/PI).translate(-m[2],-m[3]);
    const dp=S.dp;if(dp&&(s.k==='shoeL'||s.k==='shoeR')){const sd=s.k.slice(-1),fj=K.joints['foot'+sd],a=(dp.ank||[0,0])[sd==='L'?0:1];if(fj&&a)D=D.translate(fj[0],fj[1]).rotate(a*180/PI).translate(-fj[0],-fj[1])}
    D=D.translate(o.x,o.y).rotate(o.rot*180/PI).scale(o.s*(o.flip?-1:1),o.s*(r.sy||1)*(o.flipV?-1:1));const kk=r.it.k||1;if(kk!==1)D=D.scale(kk,kk);return D};
  if(hr){headM=partMat(KS.head,hc,hr);hcD=headM.transformPoint(new DOMPoint(0,0));headInv=headM.inverse();const hmsh=inflate(hr.it.f.img);hzD=0}
  // groups that can turn on their own (3D part turns) + the upper-body twist
  const PT0=(P&&P.pt)||{},PT={};for(const k in PT0)PT[k]=Math.max(-PI/6,Math.min(PI/6,PT0[k]||0));const _u=0,grpOfB=b=>b==='head'?'head':/^(uarmL|larmL)$/.test(b)?'armL':/^(uarmR|larmR)$/.test(b)?'armR':/^(ulegL|llegL|pelvL)$/.test(b)?'legL':/^(ulegR|llegR|pelvR)$/.test(b)?'legR':'body';
  const gAng={head:yaw,armL:PT.armL||0,armR:PT.armR||0,legL:PT.legL||0,legR:PT.legR||0,body:0},piv={},cnt={};
  for(const s of KSLOTS){const o=K.st[s.k];if(o.act<0)continue;const r=kitItem(s,t,swap);if(!r)continue;const g=grpOfB(o.bone||s.bone),c=partMat(s,o,r).transformPoint(new DOMPoint(0,0));piv[g]=(piv[g]||0)+c.x;cnt[g]=(cnt[g]||0)+1}
  for(const g in piv)piv[g]/=cnt[g];if(hr)piv.head=hcD.x;
  const tw=PT.body||0;gl.uniform1f(L.tx,piv.body??hipD.x);gl.uniform1f(L.tc,Math.cos(tw));gl.uniform1f(L.tsn,Math.sin(tw));gl.uniform1f(L.hz,0);
  const headMesh=hr?inflateHead(hr.it.f.img):null,headZ=headMesh&&headM?Math.sqrt(Math.abs(headM.a*headM.d-headM.b*headM.c))*headMesh.rad*INF.head:0;
  const torsoW=K.st.torso.act>=0?(()=>{const r=kitItem(KS.torso,t,swap);return r?r.it.f.img.width*K.st.torso.s:100})():100;
  for(const s of kitOrder(false)){const r=kitItem(s,t,swap);if(!r||r.vec&&false)continue;const o=K.st[s.k],img=r.it.f.img,b=o.bone||s.bone,isH=b==='head';
    const D=partMat(s,o,r),sc=Math.sqrt(Math.abs(D.a*D.d-D.b*D.c)),base=s.k.replace(/[LR]$/,''),conf=isH&&s.k!=='head'&&headMesh&&hr;
    const mesh=conf?conformMesh(s,o,r,img,hc,hr,headMesh):s.k==='head'?inflateHead(img):inflate(img);let zb=0,thick=conf?sc:mesh.rad*infK(s.k)*sc;
    if(conf){/* z already in the mesh */}
    else if(/^(uarm|larm|hand)$/.test(base))zb=-thick*.55;
    else if(/^(uleg|lleg)$/.test(base))zb=-thick*.4;
    else if(base==='shoe')zb=-thick*.2;
    else if(s.f==='Extra')zb=isH?headZ*.6:4*cs;
    zb+=kz(s,false)*.02*cs;
    gl.uniformMatrix3fv(L.A,false,new Float32Array([D.a,D.b,0,D.c,D.d,0,D.e,D.f,1]));bendSet(gl,L,s,o,r,b,C,M);gl.uniform1f(L.zs,thick);gl.uniform1f(L.zb,zb);{const g=grpOfB(b),ag=gAng[g]||0;gl.uniform1f(L.hx,piv[g]??hipD.x);gl.uniform1f(L.hc,Math.cos(ag));gl.uniform1f(L.hsn,Math.sin(ag));gl.uniform1f(L.up,g==='head'||g==='body'||g==='armL'||g==='armR'?1:0)}
    gl.uniform1f(L.nb,1);gl.uniform1f(L.al,isH?headAl:1);if(isH&&headAl<=.01)continue;
    const sc3=(s.k==='head'||base==='hair')?(()=>{const c=hairColor().match(/\d+/g);return c?c.map(x=>x/255*.9):[.15,.15,.15]})():sideColor(img,s.k);gl.uniform3f(L.bc3,sc3[0],sc3[1],sc3[2]);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,g3tex(img));gl.uniform1i(L.t,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.bp);gl.enableVertexAttribArray(L.p);gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.bu);gl.enableVertexAttribArray(L.uv);gl.vertexAttribPointer(L.uv,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.bb);gl.enableVertexAttribArray(L.uvb);gl.vertexAttribPointer(L.uvb,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.bg);gl.enableVertexAttribArray(L.gr);gl.vertexAttribPointer(L.gr,2,gl.FLOAT,false,0,0);
    {const det=D.a*D.d-D.b*D.c||1;gl.uniformMatrix2fv(L.Ai,false,new Float32Array([D.d/det,-D.c/det,-D.b/det,D.a/det]));
     const g=grpOfB(b),tot=(gAng[g]||0)+((g==='head'||g==='body'||g==='armL'||g==='armR')?tw:0)+turn;gl.uniform1f(L.ang,tot);gl.uniform1f(L.amt,Math.min(1,Math.abs(tot)/.2));gl.uniform1f(L.hp,s.k==='head'?1:0);gl.uniform1f(L.hpv,s.k==='head'?1:0);if(s.k==='head'){const sc=skinColor(img);gl.uniform3f(L.skin,sc[0],sc[1],sc[2])}gl.uniform1f(L.cf,conf?1:0)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.bi);gl.drawElements(gl.TRIANGLES,mesh.n,gl.UNSIGNED_INT,0)}
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cv3,0,0);ctx.restore();return true}

/* ================= Version 6: head view pictures (¾ · side · ¾ back · back) =================
   Small turns (up to 25°) use the clean 3D; past that the head crossfades into real drawings of that angle,
   like Cartoon Animator's 360 heads / Live2D angle keys. The body keeps animating underneath. */
const HVK=['q','side','qb','back'],HVA={front:0,q:45,side:90,qb:135,back:180},TURN3D=25;
function hvFile(v){const t=(K.hv||{})[v];return t&&K.fmap&&K.fmap[t.id]?K.fmap[t.id]:null}
function hvHas(){return HVK.some(v=>hvFile(v))}
function renderHV(){const row=$('hvRow');if(!row)return;
  row.innerHTML=HVK.map(v=>{const f=hvFile(v),t=(K.hv||{})[v];return`<div class="tv${f?' has':''}" data-hv="${v}" title="${f?'Tap to change':'Tap to add the '+TVN[v]+' head'}">${f?`<img alt="" src="${f.url}" style="${t.flip?'transform:scaleX(-1)':''}"><button class="fl" data-hvfl="${v}" title="Face the other way">↔</button><button class="rm" data-hvrm="${v}" title="Remove">✕</button>`:'<span style="display:block;height:58px;line-height:58px;font-size:22px">➕</span>'}<em>${TVN[v]}</em></div>`}).join('');
  const n=HVK.filter(v=>hvFile(v)).length;$('hvState').textContent=n?`${n}/4 · head turns past 25° with these`:'add these and the head can turn all the way round'}
let hvPick=null;
$('hvRow').addEventListener('click',e=>{const fl=e.target.closest('[data-hvfl]');if(fl){pushHist();const t=K.hv[fl.dataset.hvfl];t.flip=!t.flip;renderHV();return}
  const rm=e.target.closest('[data-hvrm]');if(rm){pushHist();delete K.hv[rm.dataset.hvrm];renderHV();return}
  const b=e.target.closest('[data-hv]');if(b){hvPick=b.dataset.hv;$('hvOne').click()}});
$('hvOne').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl||!hvPick)return;pushHist();const c=await cutWhite(await loadImg(URL.createObjectURL(fl)));
  const f=await tvAddBlob(c.blob,fl.name);(K.hv||(K.hv={}))[hvPick]={id:f.id,flip:false};renderHV();toast(`👀 ${TVN[hvPick]} head added`);autoSave(true)};
$('hvSheetBtn').onclick=()=>$('hvSheet').click();
$('hvSheet').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;toast('📄 Splitting the head sheet…');
  try{const im=await loadImg(URL.createObjectURL(fl)),parts=await splitSheet(im);if(parts.length<2){toast('Could not find separate heads: leave white space between them');return}
    pushHist();K.hv=K.hv||{};const order=parts.length>=5?['front','q','side','qb','back']:parts.length===4?['front','q','side','back']:parts.length===3?['front','side','back']:['front','side'];let n=0;
    for(let i=0;i<parts.length&&i<order.length;i++){if(order[i]==='front')continue;const f=await tvAddBlob(parts[i].blob,`${fl.name} head ${order[i]}`);K.hv[order[i]]={id:f.id,flip:false};n++}
    renderHV();autoSave(true);toast(`📄 ${n} head views added. Use ↔ on any that faces the wrong way`)}catch(err){toast('Could not read that picture')}};
const HV_PROMPT=`Head turnaround sheet of the exact same character as my picture: ONLY THE HEAD (with hair, ears and any glasses or hat), same face, hair, colours, outlines and art style. Show the head FIVE times in one row, left to right, evenly spaced with white space between, all the same size and height, chin on the same line: 1) front, 2) three-quarter view turned to the right, 3) side profile facing right, 4) three-quarter back view, 5) back of the head. Plain pure white background, no neck, no body, no shadows, no text.`;
$('hvPromptBtn').onclick=async()=>{try{await navigator.clipboard.writeText(HV_PROMPT);toast('📋 Head prompt copied: paste it into an AI image tool with your character picture, then 📄 Split')}catch(e){prompt('Copy this prompt:',HV_PROMPT)}};
// which head drawings to blend for a head angle (degrees, -180..180)
function hvBlend(deg){const a=Math.abs(deg),have=[['front',0],...HVK.filter(v=>hvFile(v)).map(v=>[v,HVA[v]])].sort((x,y)=>x[1]-y[1]);
  let lo=have[0],hi=have[have.length-1];for(let i=0;i<have.length-1;i++)if(a>=have[i][1]&&a<=have[i+1][1]){lo=have[i];hi=have[i+1];break}
  if(a>=hi[1])return[[hi[0],1]];
  // hold each drawing near its own angle and swap in a short window (6°) in the middle; front→¾ swaps just past the 3D limit
  const mid=lo[0]==='front'?TURN3D+3:(lo[1]+hi[1])/2;let w=Math.max(0,Math.min(1,(a-(mid-3))/6));w=w*w*(3-2*w);
  // the one going away stays solid until half-way, the new one comes in solid from half-way: no see-through ghost
  const sm=(e0,e1,x)=>{x=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return x*x*(3-2*x)};
  return[[lo[0],1-sm(.5,1,w)],[hi[0],sm(0,.5,w)]].filter(x=>x[1]>.002)}
// draw a head drawing where the head is: same chin point, same head height, tilted with the head bone
function drawHeadView(M,v,alpha,dir,bodyTurn){const f=hvFile(v);if(!f||alpha<=.002)return;const t=K.hv[v],hc=K.st.head,hr=kitItem(KS.head,0,null);if(!hr)return;
  const him=hr.it.f.img,ob=opaqueBox(him),hq=hc.s*(hr.it.k||1),cxL=((ob[0]+ob[1])/2-him.width/2)*hq,bottomL=(ob[3]-him.height/2)*hq,Hh=(ob[3]-ob[2])*hq;
  const m=M[BI.head],ang=m[6]+hc.rot,ca=Math.cos(ang),sa=Math.sin(ang),rx=hc.x-m[2],ry=hc.y-m[3];let px=m[4]+rx*Math.cos(m[6])-ry*Math.sin(m[6]),py=m[5]+rx*Math.sin(m[6])+ry*Math.cos(m[6]);
  const hip=M[BI.spine][4];if(bodyTurn)px=hip+(px-hip)*Math.cos(bodyTurn);
  const im=f.img,vb=opaqueBox(im),sc=Hh/(vb[3]-vb[2]);
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(px,py);ctx.rotate(ang);ctx.translate(cxL,bottomL);ctx.scale(sc*dir*(t.flip?-1:1),sc);ctx.drawImage(im,-(vb[0]+vb[1])/2,-vb[3]);ctx.restore()}




/* ================= V7: 💡 lights & shadows and 🎥 camera, per scene ================= */
const LIGHTS={
  none:{e:'⬜',n:'Normal',sh:0,len:.5,dir:-.5,br:0,warm:0,rim:0},
  day:{e:'☀️',n:'Sunny day',sh:.45,len:.45,dir:-.6,br:.05,warm:.1,rim:0,key:'#fff3d6',keyA:.2},
  sunset:{e:'🌅',n:'Sunset',blend:'color',sh:.55,len:1,dir:.85,br:-.05,warm:.55,rim:1,rimC:'#ffc27a',tint:'#ff8a3d',tintA:.6,key:'#ffb36b',keyA:.32,vig:.25},
  night:{e:'🌙',n:'Night',sh:.3,len:.35,dir:-.3,br:-.1,warm:-.4,rim:1,rimC:'#b7c9ff',tint:'#2a3a8a',tintA:.55,key:'#a9bdff',keyA:.15,vig:.5},
  lamp:{e:'💡',n:'Room lamp',blend:'color',sh:.5,len:.6,dir:.5,br:0,warm:.45,rim:0,tint:'#ffad55',tintA:.45,key:'#ffd59a',keyA:.28,vig:.35},
  spot:{e:'🔦',n:'Spotlight',sh:.6,len:.25,dir:0,br:.1,warm:0,rim:1,rimC:'#ffffff',tint:'#30304a',tintA:.3,spot:true,key:'#ffffff',keyA:.15},
  storm:{e:'⛈️',n:'Storm',sh:.2,len:.3,dir:-.2,br:-.1,warm:-.3,rim:0,tint:'#4a5a78',tintA:.45,flash:true,vig:.35},
  fire:{e:'🔥',n:'Campfire',blend:'color',sh:.5,len:.55,dir:.6,br:-.3,warm:.65,rim:1,rimC:'#ffb05a',tint:'#ff7a2a',tintA:.6,flicker:true,key:'#ffa14a',keyA:.35,vig:.45}};
const SHOTS={wide:['🏞️','Wide',1],med:['🧍','Medium',1.6],close:['🙂','Close-up',2.5],xclose:['👀','Very close',3.6]};
const CMOVES={none:['⏸️','Still'],in:['🔍','Zoom in'],out:['🔭','Zoom out'],panL:['⬅️','Pan left'],panR:['➡️','Pan right'],shake:['📳','Shake']};
const FX={layers:[],sil:null,mask:null,rim:null};
function fxOn(){return!!(CH&&(S.mode==='kit'||S.mode==='draw')&&S.rig&&(S.step>=5||S.play==='frames'||S.movieRec))}
function camOn(){return fxOn()&&S.step!==8}
function lightOf(b){const L=(b&&b.light)||{p:'none'},P=LIGHTS[L.p]||LIGHTS.none,o={...P,p:L.p||'none'};for(const k of ['dir','sh','len','br','warm','rim'])if(L[k]!=null)o[k]=L[k];return o}
function mixW(hex,a){const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,m=v=>Math.round(255+(v-255)*a);return`rgb(${m(r)},${m(g)},${m(b)})`}
function fxCan(k){const c=FX[k]||(FX[k]=document.createElement('canvas'));if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}return c}
function fxLayer(i){let c=FX.layers[i];if(!c)c=FX.layers[i]=document.createElement('canvas');if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}return c}
function sceneU(){const g=CH.gt||0,b=bgAt(Math.floor(g)),nx=S.bgs.find(x=>x.at>b.at),end=nx?nx.at:Math.max(CH.N||1,b.at+1);return Math.max(0,Math.min(1,(g-b.at)/Math.max(1,end-b.at)))}
function stormFlash(t){const f=((t*.23)%1+1)%1;return f<.02||(f>.035&&f<.05)}
// the pose a character shows right now (shared by drawing and the camera)
function chPoseNow(c,t){if(c===chA())return{P:currentPose(t),fr:null};let P,fr=null;if(S.play==='frames'&&S.keys.length)P=currentPose(t);else if(S.keys.length){fr=S.keys[Math.min(Math.max(CH.fiA,0),S.keys.length-1)];P=fr.pose}else P=S.pose||newPose();return{P,fr}}
function camNote(c,P){try{const f=fk(P),p=c.place||{x:0,s:1},X=x=>LW/2+p.x+(x-LW/2)*p.s,Y=y=>GROUND+(y-GROUND)*p.s,hd=f.jp.head||f.jp.neck||[f.jp.hip[0],f.jp.hip[1]-CHARH*.5];
  c.camI={x:X(f.jp.hip[0]),head:Y(hd[1]-(f.jp.hip[1]-hd[1])*.25),hip:Y(f.jp.hip[1]),g:Y(S.groundY||GROUND),s:p.s}}catch(e){}}
function camInfoAll(t){for(const c of CH.list){if(c===chA()){if(S.rig)camNote(c,currentPose(t))}else withChar(c,()=>{if(S.rig&&S.rig.kit){const {P}=chPoseNow(c,t);camNote(c,P)}})}}
function camApply(t){if(!camOn())return;const b=bgAt(CH.gi||0),shk=vfxShake(),cm=b.cam||{shot:'wide',on:-1,move:'none',tilt:0};if(!shk&&(cm.shot==='wide'||!cm.shot)&&(!cm.move||cm.move==='none')&&!cm.tilt)return;
  camInfoAll(t);const sel=cm.on>=0&&CH.list[cm.on]?[CH.list[cm.on]]:CH.list.filter(c=>c.camI);let z=(SHOTS[cm.shot]||SHOTS.wide)[2],fx=LW/2,fy=LH/2;
  if(sel.length&&cm.shot&&cm.shot!=='wide'){const I=sel.map(c=>c.camI).filter(Boolean);if(I.length){const ax=I.reduce((a,i)=>a+i.x,0)/I.length,hd=Math.min(...I.map(i=>i.head)),hp=I.reduce((a,i)=>a+i.hip,0)/I.length,gd=Math.max(...I.map(i=>i.g));
      fx=ax;fy=cm.shot==='med'?(hd+gd)/2-(gd-hd)*.08:cm.shot==='close'?hd+(hp-hd)*.32:hd+(hp-hd)*.16;if(I.length>1&&cm.shot!=='med'){const span=Math.max(...I.map(i=>i.x))-Math.min(...I.map(i=>i.x));z=Math.min(z,Math.max(1,LW*.8/(span+LW*.2)))}}}
  const u=sceneU(),e=u*u*(3-2*u),mv=cm.move||'none';if(mv==='in')z*=1+.45*e;if(mv==='out')z*=1.45-.45*e;
  if(mv==='panL'||mv==='panR'){z=Math.max(z,1.3);fx+=(mv==='panL'?1:-1)*(.5-e)*LW*.36/z}
  if(mv==='shake'){z*=1.04;fx+=Math.sin(t*37)*5+Math.sin(t*23)*3;fy+=Math.cos(t*31)*4}
  if(shk){z*=1+.05*Math.min(2,shk);fx+=(Math.sin(t*41)*7+Math.sin(t*27)*4)*shk;fy+=(Math.cos(t*35)*6+Math.sin(t*19)*3)*shk}
  const rad=(cm.tilt||0)*PI/180;z*=1+Math.abs(Math.sin(rad))*.9;
  const hw=LW/2/z,hh=LH/2/z,x0=Math.min(0,BGX.ox),x1=Math.max(LW,BGX.ox+1000*BGX.s);fx=Math.max(x0+hw,Math.min(x1-hw,fx));fy=Math.max(hh,Math.min(LH-hh,fy));
  ctx.translate(LW/2,LH/2);ctx.rotate(rad);ctx.scale(z,z);ctx.translate(-fx,-fy)}
// one frame with lights: background tint, every character on its own layer, cast shadows, then lighting on each character
function drawCast(t){const sc=bgAt(CH.gi||0),lt=lightOf(sc),a=chA(),T=ctx.getTransform(),ord=CH.list.map((c,i)=>i).sort((i,j)=>(CH.list[i].z||0)-(CH.list[j].z||0)||i-j);let lastF=null;
  let br=lt.br||0,keyA=lt.keyA||0;if(lt.flicker){const k=.82+.18*Math.sin(t*11)+.1*Math.sin(t*27);keyA*=k;br+=.06*Math.sin(t*17)}const flash=lt.flash&&stormFlash(t);
  // background
  ctx.save();ctx.setTransform(1,0,0,1,0,0);if(lt.tint){const soft=!!lt.blend;ctx.globalCompositeOperation=soft?lt.blend:'multiply';ctx.fillStyle=soft?hexA(lt.tint,lt.tintA):mixW(lt.tint,lt.tintA*1.3);ctx.fillRect(0,0,cv.width,cv.height);if(soft){ctx.globalCompositeOperation='multiply';ctx.fillStyle=mixW(lt.tint,lt.tintA*.35);ctx.fillRect(0,0,cv.width,cv.height)}}
  ctx.globalCompositeOperation='source-over';if(br>0){ctx.globalAlpha=br*.3;ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height)}else if(br<0){ctx.globalAlpha=-br*.4;ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height)}
  if(lt.warm){ctx.globalAlpha=Math.abs(lt.warm)*.12;ctx.fillStyle=lt.warm>0?'#ff9d4d':'#4d8dff';ctx.fillRect(0,0,cv.width,cv.height)}ctx.restore();
  // characters on layers
  const rs=[];ord.forEach((i,n)=>{const c=CH.list[i],L=fxLayer(n),g=L.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,L.width,L.height);g.setTransform(T);const keep=ctx;ctx=g;CH.noEll=true;
    try{if(c===a){if(S.rig){ctx.save();chPlace(c);const P=currentPose(t);lastF=drawScene(P,null,t);camNote(c,P);ctx.restore()}}else chDrawOne(c,t)}finally{ctx=keep;CH.noEll=false}if(c.camI)rs.push([c,L])});
  const ds=Math.hypot(T.a,T.b);vfxWarp(rs,T);vfxDraw('back',T,t);
  // shadows on the ground
  for(const [c,L] of rs){const I=c.camI,gp=T.transformPoint(new DOMPoint(I.x,I.g)),gy=gp.y;
    if(lt.sh>.01){const S_=fxCan('sil'),g=S_.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,S_.width,S_.height);g.drawImage(L,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#14102a';g.fillRect(0,0,S_.width,S_.height);g.globalCompositeOperation='source-over';
      const len=lt.len??.5,sk=-(lt.dir||0)*(.35+1.5*len)+(Math.abs(lt.dir||0)<.05?.25:0),fl=.1+.22*len;ctx.save();ctx.setTransform(1,0,-sk,fl,sk*gy,(1-fl)*gy);ctx.globalAlpha=Math.min(.85,lt.sh*.75);ctx.filter=`blur(${Math.round((2+5*len)*ds)}px)`;ctx.drawImage(S_,0,0);ctx.restore()}
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=`rgba(20,16,42,${.12+.1*(lt.sh||0)})`;ctx.beginPath();ctx.ellipse(gp.x,gy+4*ds,95*ds*I.s,10*ds*I.s,0,0,2*PI);ctx.fill();ctx.restore()}
  // light each character, then put it on stage
  for(const [c,L] of rs){const g=L.getContext('2d'),I=c.camI;g.setTransform(1,0,0,1,0,0);
    if(lt.p!=='none'||br||lt.warm){const M=fxCan('mask'),mg=M.getContext('2d');mg.setTransform(1,0,0,1,0,0);mg.globalCompositeOperation='copy';mg.drawImage(L,0,0);mg.globalCompositeOperation='source-over';
      if(lt.tint){const soft=!!lt.blend;g.globalCompositeOperation=soft?lt.blend:'multiply';g.fillStyle=soft?hexA(lt.tint,lt.tintA*.45):mixW(lt.tint,lt.tintA);g.fillRect(0,0,L.width,L.height);g.globalCompositeOperation='destination-in';g.drawImage(M,0,0)}
      g.globalCompositeOperation='source-atop';const cp=T.transformPoint(new DOMPoint(I.x,(I.head+I.g)/2)),w=Math.max(20,(I.g-I.head)*ds*.45),d=lt.dir||0;
      if(keyA||lt.sh){const gr=g.createLinearGradient(cp.x+d*w,0,cp.x-d*w,0);gr.addColorStop(0,lt.key?hexA(lt.key,keyA):'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,`rgba(15,10,40,${(.1+.25*(lt.sh||0))*(Math.abs(d)>.05?1:.4)})`);g.fillStyle=gr;g.fillRect(0,0,L.width,L.height)}
      if(br>0){g.globalAlpha=br*.28;g.fillStyle='#fff';g.fillRect(0,0,L.width,L.height)}else if(br<0){g.globalAlpha=-br*.35;g.fillStyle='#000';g.fillRect(0,0,L.width,L.height)}
      if(lt.warm){g.globalAlpha=Math.abs(lt.warm)*.13;g.fillStyle=lt.warm>0?'#ff9d4d':'#4d8dff';g.fillRect(0,0,L.width,L.height)}g.globalAlpha=1;
      if(lt.rim){const R=fxCan('rim'),rg=R.getContext('2d'),off=-(Math.abs(d)>.05?Math.sign(d):1)*Math.max(2,3.5*ds);rg.setTransform(1,0,0,1,0,0);rg.globalCompositeOperation='copy';rg.drawImage(M,0,0);rg.globalCompositeOperation='source-in';rg.fillStyle=lt.rimC||'#fff';rg.fillRect(0,0,R.width,R.height);
        rg.globalCompositeOperation='destination-out';rg.drawImage(M,off,0);rg.globalCompositeOperation='source-over';g.globalAlpha=.85*lt.rim;g.drawImage(R,0,0);g.globalAlpha=1}
      if(flash){g.globalAlpha=.45;g.fillStyle='#fff';g.fillRect(0,0,L.width,L.height);g.globalAlpha=1}
      g.globalCompositeOperation='source-over'}
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(L,0,0);ctx.restore()}
  {const keep=ctx.getTransform();ctx.setTransform(T);drawStageProps(true,t);ctx.setTransform(keep)}
  vfxDraw('front',T,t);
  // whole picture: spotlight, vignette, lightning
  ctx.save();ctx.setTransform(1,0,0,1,0,0);const W=cv.width,H=cv.height;
  if(lt.spot&&rs.length){const tg=(sc.cam&&sc.cam.on>=0&&CH.list[sc.cam.on]&&CH.list[sc.cam.on].camI)?[CH.list[sc.cam.on]]:rs.map(r=>r[0]),D=fxCan('rim'),dg=D.getContext('2d');dg.setTransform(1,0,0,1,0,0);dg.globalCompositeOperation='copy';dg.fillStyle='rgba(8,6,20,.74)';dg.fillRect(0,0,W,H);dg.globalCompositeOperation='destination-out';
    for(const c of tg){const I=c.camI,p=T.transformPoint(new DOMPoint(I.x,(I.head+I.g)/2)),r=(I.g-I.head)*ds*.62,gr=dg.createRadialGradient(p.x,p.y,r*.5,p.x,p.y,r*1.25);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');dg.fillStyle=gr;dg.fillRect(0,0,W,H)}
    dg.globalCompositeOperation='source-over';ctx.drawImage(D,0,0)}
  if(lt.vig){const gr=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.hypot(W,H)*.55);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,`rgba(10,6,25,${lt.vig})`);ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)}
  if(flash){ctx.globalAlpha=.35;ctx.fillStyle='#e8f0ff';ctx.fillRect(0,0,W,H)}ctx.restore();vfxDraw('top',T,t);
  return lastF}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${Math.max(0,Math.min(1,a))})`}
// ---- panels
function fxScenesHTML(){const cs=curScene();return S.bgs.map((b,i)=>`<div class="bgchip${b===cs?' on':''}" data-si="${i}"><span style="width:12px;height:12px;border-radius:50%;background:${SCOL[i%SCOL.length]}"></span>Scene ${i+1} · frame ${b.at+1} ${esc((LIGHTS[(b.light||{}).p||'none']||LIGHTS.none).e)} ${esc((SHOTS[(b.cam||{}).shot||'wide']||SHOTS.wide)[0])}</div>`).join('')}
function renderFX(){if(S.step<5)return;const cs=curScene(),lt=lightOf(cs),cm=cs.cam||{shot:'wide',on:-1,move:'none',tilt:0};
  $('fxScenes').innerHTML=fxScenesHTML();$('cmScenes').innerHTML=fxScenesHTML();
  $('ltPresets').innerHTML=Object.entries(LIGHTS).map(([k,v])=>`<button class="btn${lt.p===k?' on':''}" data-lp="${k}"><span class="e">${v.e}</span>${esc(v.n)}</button>`).join('');
  $('ltDir').value=Math.round((lt.dir||0)*100);$('ltSh').value=Math.round((lt.sh||0)*100);$('ltLen').value=Math.round((lt.len??.5)*100);$('ltBr').value=Math.round((lt.br||0)*100);$('ltWarm').value=Math.round((lt.warm||0)*100);$('ltRim').checked=!!lt.rim;
  $('cmShots').innerHTML=Object.entries(SHOTS).map(([k,v])=>`<button class="btn${(cm.shot||'wide')===k?' on':''}" data-cs="${k}"><span class="e">${v[0]}</span>${v[1]}</button>`).join('');
  $('cmOn').innerHTML=`<button class="btn${!(cm.on>=0)?' on':''}" data-co="-1"><span class="e">👥</span>Everyone</button>`+CH.list.map((c,i)=>`<button class="btn${cm.on===i?' on':''}" data-co="${i}"><span class="e">${esc(c.emo)}</span>${esc(c.name)}</button>`).join('');
  $('cmMoves').innerHTML=Object.entries(CMOVES).map(([k,v])=>`<button class="btn${(cm.move||'none')===k?' on':''}" data-cm="${k}"><span class="e">${v[0]}</span>${v[1]}</button>`).join('');
  $('cmTilt').value=cm.tilt||0;const pl=S.play==='frames'?'<span class="e">⏹️</span>Stop':'<span class="e">▶️</span>Play';$('fxPlay5').innerHTML=pl;$('fxPlay6').innerHTML=pl}
const ltSet=(k,v)=>{const b=curScene();b.light={...(b.light||{p:'none'}),[k]:v};renderFX()};
const cmSet=(k,v)=>{const b=curScene();b.cam={shot:'wide',on:-1,move:'none',tilt:0,...(b.cam||{}),[k]:v};renderFX()};
['fxScenes','cmScenes'].forEach(id=>$(id).onclick=e=>{const c=e.target.closest('[data-si]');if(!c)return;stopPlay();const b=S.bgs[+c.dataset.si];if(S.keys.length)selectFrame(Math.min(b.at,S.keys.length-1));renderFX()});
$('ltPresets').onclick=e=>{const b=e.target.closest('[data-lp]');if(!b)return;curScene().light={p:b.dataset.lp};renderFX()};
$('ltDir').oninput=e=>ltSet('dir',+e.target.value/100);$('ltSh').oninput=e=>ltSet('sh',+e.target.value/100);$('ltLen').oninput=e=>ltSet('len',+e.target.value/100);
$('ltBr').oninput=e=>ltSet('br',+e.target.value/100);$('ltWarm').oninput=e=>ltSet('warm',+e.target.value/100);$('ltRim').onchange=e=>ltSet('rim',e.target.checked?1:0);
$('fxCopy5').onclick=()=>{const L=curScene().light;S.bgs.forEach(b=>b.light=L?{...L}:undefined);renderFX();toast('📋 Every scene now has this light')};
$('cmShots').onclick=e=>{const b=e.target.closest('[data-cs]');if(b)cmSet('shot',b.dataset.cs)};$('cmOn').onclick=e=>{const b=e.target.closest('[data-co]');if(b)cmSet('on',+b.dataset.co)};
$('cmMoves').onclick=e=>{const b=e.target.closest('[data-cm]');if(b)cmSet('move',b.dataset.cm)};$('cmTilt').oninput=e=>cmSet('tilt',+e.target.value);
['fxPlay5','fxPlay6'].forEach(id=>$(id).onclick=()=>{$('playBtn').click();renderFX()});['fxMovie5','fxMovie6'].forEach(id=>$(id).onclick=()=>$('movieBtn').click());


/* ================= V8: ✨ VFX — body warps (lattice ideas from Loomstage), magic, weather & fire, action =================
   Every effect is worked out from the time alone (no stored particles), so any frame, the scrubber and the movie all match. */
const VFXG=['Body warps','Magic','Weather & fire','Action'];
const VFXDEF={
  squash:{g:0,e:'🏀',n:'Squash & stretch',warp:1},bulge:{g:0,e:'🎈',n:'Bulge',warp:1},melt:{g:0,e:'🫠',n:'Melt',warp:1},wave:{g:0,e:'🌊',n:'Wave',warp:1},
  twist:{g:0,e:'🌀',n:'Twist',warp:1},emotion:{g:0,e:'😤',n:'Big feeling',warp:1},jelly:{g:0,e:'🍮',n:'Jelly wobble',warp:1},
  sparkles:{g:1,e:'✨',n:'Sparkles',col:1,life:1},aura:{g:1,e:'🔆',n:'Magic aura',col:1,back:1,life:.5},hearts:{g:1,e:'💖',n:'Hearts',life:2},confetti:{g:1,e:'🎉',n:'Confetti',life:3},
  smoke:{g:1,e:'☁️',n:'Smoke puff',life:1.6},dust:{g:1,e:'🥾',n:'Dust',life:.9},
  rain:{g:2,e:'🌧️',n:'Rain',scene:1,life:.8},snow:{g:2,e:'❄️',n:'Snow',scene:1,life:6},leaves:{g:2,e:'🍂',n:'Falling leaves',scene:1,life:5},fog:{g:2,e:'🌫️',n:'Fog',scene:1,life:.5},
  fire:{g:2,e:'🔥',n:'Fire',col:1,life:.8},embers:{g:2,e:'✴️',n:'Embers',col:1,life:2.5},
  impact:{g:3,e:'💥',n:'Impact',col:1,life:.6},explosion:{g:3,e:'🧨',n:'Explosion',life:1.8},speed:{g:3,e:'💨',n:'Speed lines',life:.3},shock:{g:3,e:'❗',n:'Surprise lines',life:.3},
  flash:{g:3,e:'⚡',n:'Screen flash',scene:1,life:.1},shake:{g:3,e:'📳',n:'Camera shake',scene:1,life:.1}};
const VXCOL=['#ffd84a','#ff6fb5','#5ec8ff','#7dff8a','#b58cff','#ff7a2a'];
const VX={sel:null,uid:1};
const hsh=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const ease=x=>x*x*(3-2*x);
function vfxTau(e){return((CH.gt||0)-e.at)/S.fps}
function vfxLen(e){return e.len/S.fps}
function vfxOnNow(){const g=CH.gt||0;return(S.vfx||[]).filter(e=>{const d=VFXDEF[e.type];return d&&g>=e.at&&(g-e.at)/S.fps<e.len/S.fps+(d.life||0)})}
function vfxEnv(e){const t=vfxTau(e),L=vfxLen(e),f=Math.min(.3,L*.25);return t<0||t>L?0:Math.min(1,t/f,(L-t)/f)}
function vfxTargets(e){if(e.on>=0&&CH.list[e.on])return CH.list[e.on].camI?[CH.list[e.on]]:[];return CH.list.filter(c=>c.camI)}
// lattice warps: displacement of a point (nx,ny in 0..1 of the character box), in box units; feet stay planted
function warpAt(type,nx,ny,tau,u,a){const w=Math.sin(tau*2*PI*1.1);switch(type){
  case'squash':return[(nx-.5)*.85*a*w,(1-ny)*a*w];
  case'bulge':{const cx=nx-.5,cy=ny-.42,d=Math.hypot(cx,cy)+.25,m=a*(.55+.45*Math.sin(tau*2*PI*.9));return[cx/d*m,cy/d*m*(1-ny*.8)]}
  case'melt':{const m=a*1.6*ease(Math.min(1,u*1.2));return[(nx-.5)*ny*1.3*m,(1-ny)*m*.9]}
  case'wave':return[Math.sin(ny*PI*2+tau*2*PI*1.3)*a*.6*(1-ny*.85),Math.cos(nx*PI*2+tau*2*PI*1.3)*a*.15*(1-ny)];
  case'twist':return[(1-ny)*a*.9*Math.sin(tau*2*PI*.8),(nx-.5)*a*.2*Math.sin(tau*2*PI*.8)];
  case'emotion':{const h=Math.pow(Math.max(0,1-ny*1.6),1.2);return[(nx-.5)*h*a*1.1*(.6+.4*Math.sin(tau*2*PI*2.2)),-h*a*.5*(.5+.5*Math.sin(tau*2*PI*2.2))]}
  case'jelly':{const k=a*1.4*Math.exp(-2.6*tau)*Math.sin(tau*2*PI*2.6);return[(nx-.5)*.85*k,(1-ny)*k]}}
  return[0,0]}
// draw one triangle of a canvas, mapped from triangle s to triangle d
function triDraw(g,img,s,d){const[x0,y0]=s[0],[x1,y1]=s[1],[x2,y2]=s[2],[u0,v0]=d[0],[u1,v1]=d[1],[u2,v2]=d[2],den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(den)<1e-6)return;
  const a=((u1-u0)*(y2-y0)-(u2-u0)*(y1-y0))/den,b=((v1-v0)*(y2-y0)-(v2-v0)*(y1-y0))/den,c=((u2-u0)*(x1-x0)-(u1-u0)*(x2-x0))/den,dd=((v2-v0)*(x1-x0)-(v1-v0)*(x2-x0))/den,e=u0-a*x0-c*y0,f=v0-b*x0-dd*y0;
  const cx=(u0+u1+u2)/3,cy=(v0+v1+v2)/3,gr=p=>{const dx=p[0]-cx,dy=p[1]-cy,l=Math.hypot(dx,dy)||1;return[p[0]+dx/l*.7,p[1]+dy/l*.7]};
  const p0=gr(d[0]),p1=gr(d[1]),p2=gr(d[2]);g.save();g.beginPath();g.moveTo(p0[0],p0[1]);g.lineTo(p1[0],p1[1]);g.lineTo(p2[0],p2[1]);g.closePath();g.clip();g.transform(a,b,c,dd,e,f);
  const sx=Math.max(0,Math.floor(Math.min(x0,x1,x2))-2),sy=Math.max(0,Math.floor(Math.min(y0,y1,y2))-2),sw=Math.min(img.width-sx,Math.ceil(Math.max(x0,x1,x2))+2-sx),sh=Math.min(img.height-sy,Math.ceil(Math.max(y0,y1,y2))+2-sy);
  if(sw>0&&sh>0)g.drawImage(img,sx,sy,sw,sh,sx,sy,sw,sh);g.restore()}
function vfxWarp(rs,T){const on=vfxOnNow().filter(e=>VFXDEF[e.type].warp);if(!on.length)return;
  for(const [c,L] of rs){const mine=on.filter(e=>e.on<0||CH.list[e.on]===c);if(!mine.length)continue;const I=c.camI,top=T.transformPoint(new DOMPoint(I.x,I.head)),bot=T.transformPoint(new DOMPoint(I.x,I.g));
    const H=(bot.y-top.y)*1.12,W=H*.95,X0=top.x-W/2,Y0=bot.y-H,N=10,src=fxCan('warp'),sg=src.getContext('2d');sg.setTransform(1,0,0,1,0,0);sg.globalCompositeOperation='copy';sg.drawImage(L,0,0);sg.globalCompositeOperation='source-over';
    const disp=(nx,ny)=>{let dx=0,dy=0;for(const e of mine){const env=vfxEnv(e),a=.22*(e.amt||1)*env;if(!a)continue;const[x,y]=warpAt(e.type,nx,ny,vfxTau(e),Math.min(1,vfxTau(e)/vfxLen(e)),a);dx+=x;dy+=y}return[X0+(nx+dx)*W,Y0+(ny+dy)*H]};
    const g=L.getContext('2d');g.setTransform(1,0,0,1,0,0);g.save();g.globalCompositeOperation='destination-out';g.fillRect(X0,Y0,W,H+2);g.restore();
    const P=[];for(let j=0;j<=N;j++){P.push([]);for(let i=0;i<=N;i++)P[j].push(disp(i/N,j/N))}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const s00=[X0+W*i/N,Y0+H*j/N],s10=[X0+W*(i+1)/N,Y0+H*j/N],s01=[X0+W*i/N,Y0+H*(j+1)/N],s11=[X0+W*(i+1)/N,Y0+H*(j+1)/N];
      triDraw(g,src,[s00,s10,s11],[P[j][i],P[j][i+1],P[j+1][i+1]]);triDraw(g,src,[s00,s11,s01],[P[j][i],P[j+1][i+1],P[j+1][i]])}}}
// stateless emitter: calls fn(index, age, age/life) for every particle alive at time tau
function emit(tau,len,rate,life,fn,burst){const n1=Math.floor(Math.min(tau,len)*rate),n0=Math.max(0,Math.floor((tau-life)*rate));for(let i=n0;i<=n1;i++){const t0=burst?0:i/rate,age=tau-t0;if(age<0||age>life)continue;fn(i,age,age/life)}}
function star(g,x,y,r){g.beginPath();for(let k=0;k<8;k++){const a=k*PI/4,rr=k%2?r*.28:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fill()}
function heart(g,x,y,r){g.beginPath();g.moveTo(x,y+r*.9);g.bezierCurveTo(x-r*1.6,y-r*.1,x-r*.7,y-r*1.3,x,y-r*.45);g.bezierCurveTo(x+r*.7,y-r*1.3,x+r*1.6,y-r*.1,x,y+r*.9);g.fill()}
function vfxDraw(layer,T,t){const on=vfxOnNow();if(!on.length)return;ctx.save();ctx.setTransform(T);const g=ctx,vw=LW/Math.max(.2,Math.hypot(T.a,T.b)/dpr);
  const box=(()=>{const inv=T.inverse(),a=inv.transformPoint(new DOMPoint(0,0)),b=inv.transformPoint(new DOMPoint(cv.width,cv.height));return{x0:Math.min(a.x,b.x),y0:Math.min(a.y,b.y),x1:Math.max(a.x,b.x),y1:Math.max(a.y,b.y)}})(),BW=box.x1-box.x0,BH=box.y1-box.y0;
  for(const e of on){const d=VFXDEF[e.type];if(d.warp)continue;const back=!!d.back;if(layer==='back'!==back||layer==='top'!==(e.type==='flash'))continue;
    const pre=d.scene||e.type==='embers'?(d.life||0):0,tauP=vfxTau(e)+pre,LP=vfxLen(e)+pre,tau=vfxTau(e),L=vfxLen(e),A=e.amt||1,col=e.c||VXCOL[0],env=vfxEnv(e),sd=(e.id||1)*7.31;
    const anchors=d.scene?[null]:vfxTargets(e).map(c=>c.camI);if(!anchors.length&&!d.scene)anchors.push({x:LW/2,head:LH*.25,hip:LH*.55,g:GROUND,s:1});
    anchors.forEach((I,ai)=>{const s=I?I.s:1,hg=I?(I.g-I.head):LH*.6,k=sd+ai*31;g.save();
      switch(e.type){
      case'sparkles':g.globalCompositeOperation='lighter';g.shadowColor=col;g.shadowBlur=8;emit(tau+.5,L+.5,40*A,1,(i,age,lf)=>{const x=I.x+(hsh(i,k)-.5)*hg*.85,y=I.head+hsh(i,k+1)*hg*.95-age*25*s,r=(9+14*hsh(i,k+2))*s*Math.sin(PI*lf)*A**.3;g.globalAlpha=.9;g.fillStyle=hsh(i,k+3)<.35?'#fff':col;star(g,x,y,r)});break;
      case'aura':{g.globalCompositeOperation='lighter';const cx=I.x,cy=(I.head+I.g)/2,p=.85+.15*Math.sin(tau*6),gr=g.createRadialGradient(cx,cy,hg*.15,cx,cy,hg*.62*p);gr.addColorStop(0,hexA(col,.0));gr.addColorStop(.6,hexA(col,.28*env));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.beginPath();g.ellipse(cx,cy,hg*.45*p,hg*.62*p,0,0,2*PI);g.fill();
        emit(tau,L,14*A,1.6,(i,age,lf)=>{g.globalAlpha=Math.sin(PI*lf)*.8;g.fillStyle=col;g.beginPath();g.arc(cx+(hsh(i,k)-.5)*hg*.7,I.g-age*hg*.5,(2+3*hsh(i,k+1))*s,0,2*PI);g.fill()});break}
      case'hearts':emit(tau+.6,L+.6,5*A,2,(i,age,lf)=>{g.globalAlpha=Math.min(1,(1-lf)*2);g.fillStyle=hsh(i,k)<.5?'#ff4d8d':'#ff8fb8';heart(g,I.x+(hsh(i,k+1)-.5)*hg*.4+Math.sin(age*3+i)*12*s,I.head-age*hg*.35,(9+8*hsh(i,k+2))*s*Math.min(1,age*4))});break;
      case'confetti':{const sx=I?I.x:box.x0+BW/2,sy=I?I.head-hg*.3:box.y0-10,spread=I?hg*.9:BW;emit(tau,L,tau<.5?140*A:18*A,3,(i,age,lf)=>{const x=sx+(hsh(i,k)-.5)*spread+Math.sin(age*4+i)*14,y=sy+(I?-160*(1-Math.min(1,age))*hsh(i,k+4):0)+60*age*age+40*age;
          g.globalAlpha=Math.min(1,(1-lf)*3);g.fillStyle=VXCOL[i%VXCOL.length];g.save();g.translate(x,y);g.rotate(age*6*(hsh(i,k+2)-.5)*2);g.scale(1,Math.cos(age*8+i));g.fillRect(-4*s,-2.5*s,8*s,5*s);g.restore()});break}
      case'smoke':emit(tau,L,12*A,1.6,(i,age,lf)=>{const r=(14+60*lf)*s*(.7+.6*hsh(i,k));g.globalAlpha=.45*(1-lf);g.fillStyle=hsh(i,k+1)<.5?'#c9c4cf':'#a8a3b0';g.beginPath();g.arc(I.x+(hsh(i,k+2)-.5)*hg*.4+(hsh(i,k+3)-.5)*60*age,I.g-hg*.08-age*45*s,r,0,2*PI);g.fill()});break;
      case'dust':emit(tau,Math.min(L,.3),70*A,.9,(i,age,lf)=>{const dir=hsh(i,k)<.5?-1:1,v=(80+140*hsh(i,k+1))*s,x=I.x+dir*(v*age-40*age*age),r=(10+26*lf)*s;g.globalAlpha=.6*(1-lf);g.fillStyle='#c8a77a';g.beginPath();g.arc(x,I.g-r*.4-age*10,r,0,2*PI);g.fill()});break;
      case'rain':g.strokeStyle='rgba(95,125,190,.6)';g.lineWidth=2.2;g.lineCap='round';g.globalAlpha=env;emit(tauP,LP,300*A,.8,(i,age)=>{const x=box.x0+hsh(i,k)*(BW+200)-100+age*120,y=box.y0+age*(BH+80)*1.25;g.beginPath();g.moveTo(x,y);g.lineTo(x-7,y-26);g.stroke()});break;
      case'snow':g.fillStyle='#fff';g.shadowColor='rgba(40,50,110,.45)';g.shadowBlur=3;emit(tauP,LP,60*A,6,(i,age,lf)=>{const x=box.x0+hsh(i,k)*BW+Math.sin(age*1.4+i)*22,y=box.y0-10+age*BH/5.2;g.globalAlpha=.9*Math.min(1,(1-lf)*4)*env;g.beginPath();g.arc(x,y,2.5+4*hsh(i,k+1),0,2*PI);g.fill()});break;
      case'leaves':emit(tauP,LP,9*A,5,(i,age,lf)=>{const x=box.x0+hsh(i,k)*BW+Math.sin(age*1.7+i)*40,y=box.y0-20+age*BH/4.3;g.globalAlpha=Math.min(1,(1-lf)*4)*env;g.fillStyle=['#e0822f','#c8471d','#e8b33a','#a8541c'][i%4];g.save();g.translate(x,y);g.rotate(age*2.2+i);g.scale(1,Math.cos(age*3+i)*.8+.2);g.beginPath();g.ellipse(0,0,9,4.5,0,0,2*PI);g.fill();g.restore()});break;
      case'fog':for(let i=0;i<9;i++){const x=box.x0+((hsh(i,k)*BW+tau*(18+12*hsh(i,k+1))*(i%2?1:-1))%(BW+400)+BW+400)%(BW+400)-200,y=box.y0+BH*(.55+.4*hsh(i,k+2)),r=BW*(.18+.12*hsh(i,k+3)),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(235,238,245,${.32*env*A})`);gr.addColorStop(1,'rgba(235,238,245,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}break;
      case'fire':{const x0=I?I.x:box.x0+BW/2,y0=I?I.g:box.y1-20,w=I?hg*.35:120;g.globalCompositeOperation='lighter';const gl=g.createRadialGradient(x0,y0-w*.4,0,x0,y0-w*.4,w*1.4);gl.addColorStop(0,hexA(e.c&&e.c!==VXCOL[0]?col:'#ff8a2a',.35*env));gl.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=gl;g.fillRect(x0-w*1.5,y0-w*2,w*3,w*2.2);
        emit(tau,L,90*A,.8,(i,age,lf)=>{const x=x0+(hsh(i,k)-.5)*w*(1-lf*.7)+Math.sin(age*14+i)*4,y=y0-age*w*2.2,r=w*.28*(1-lf)*(.6+.6*hsh(i,k+1));const c=e.c&&e.c!==VXCOL[0]?col:lf<.25?'#fff3b0':lf<.55?'#ffae33':'#ff4a1c';g.globalAlpha=.55*(1-lf*.6);g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(.5,r),0,2*PI);g.fill()});break}
      case'embers':{const x0=I?I.x:box.x0+BW/2,y0=I?I.g:box.y1;g.globalCompositeOperation='lighter';emit(tauP,LP,24*A,2.5,(i,age,lf)=>{g.globalAlpha=(1-lf)*.9;g.fillStyle=e.c||'#ffb347';g.beginPath();g.arc(x0+(hsh(i,k)-.5)*(I?hg*.6:BW*.8)+Math.sin(age*3+i)*18,y0-age*(70+60*hsh(i,k+1)),1.5+2*hsh(i,k+2),0,2*PI);g.fill()});break}
      case'impact':{if(tau>.6)break;const p=tau/.6,cx=I.x,cy=I.hip-hg*.15,R=hg*.55*ease(p)*A;g.globalAlpha=1-p;g.strokeStyle=col==='#ffd84a'?'#fff':col;g.lineWidth=6*s*(1-p)+1;g.beginPath();g.arc(cx,cy,R,0,2*PI);g.stroke();g.fillStyle='#fff8d0';
        for(let j=0;j<12;j++){const a=j/12*2*PI+hsh(j,k)*.3,r0=R*.6,r1=R*(1.1+.5*hsh(j,k+1));g.beginPath();g.moveTo(cx+Math.cos(a-.06)*r0,cy+Math.sin(a-.06)*r0);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.lineTo(cx+Math.cos(a+.06)*r0,cy+Math.sin(a+.06)*r0);g.fill()}break}
      case'explosion':{const cx=I.x,cy=I.hip-hg*.1;if(tau<.35){const p=tau/.35;g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(cx,cy,0,cx,cy,hg*.9*ease(p)*A+1);gr.addColorStop(0,`rgba(255,250,220,${1-p})`);gr.addColorStop(.4,`rgba(255,180,60,${.9*(1-p)})`);gr.addColorStop(1,'rgba(255,80,20,0)');g.fillStyle=gr;g.fillRect(cx-hg*2,cy-hg*2,hg*4,hg*4);g.globalCompositeOperation='source-over'}
        emit(tau,.12,500,1.8,(i,age,lf)=>{const a=hsh(i,k)*2*PI,v=(150+300*hsh(i,k+1))*s*A,x=cx+Math.cos(a)*v*age*(1-lf*.5),y=cy+Math.sin(a)*v*age*(1-lf*.5)+90*age*age,r=(6+26*lf)*s*(.5+hsh(i,k+2));g.globalAlpha=(1-lf)*.75;g.fillStyle=lf<.25?'#ffd36b':lf<.5?'#ff7a2a':'#6e6676';g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()},true);break}
      case'speed':{g.globalAlpha=.55*env;g.strokeStyle='#2b2340';if(I&&e.on>=0){const cx=I.x,cy=(I.head+I.hip)/2,R0=hg*.55;for(let j=0;j<40;j++){const a=j/40*2*PI+hsh(j,Math.floor(tau*12))*.15,r1=R0+hsh(j,k)*hg*.3;g.lineWidth=1+3*hsh(j,k+1);g.beginPath();g.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.lineTo(cx+Math.cos(a)*BW,cy+Math.sin(a)*BW);g.stroke()}}
        else for(let j=0;j<26;j++){const y=box.y0+hsh(j,k)*BH,x=box.x0+((hsh(j,k+1)*BW-tau*BW*2.2)%BW+BW)%BW;g.lineWidth=1+3*hsh(j,k+2);g.beginPath();g.moveTo(x,y);g.lineTo(x+BW*(.15+.2*hsh(j,k+3)),y);g.stroke()}break}
      case'shock':{const cx=I.x,cy=I.head,p=Math.min(1,tau/.2);g.strokeStyle='#2b2340';g.lineCap='round';g.lineWidth=4*s;g.globalAlpha=env;for(let j=0;j<5;j++){const a=-PI/2+(j-2)*.42,r0=hg*.2*(1+.12*Math.sin(tau*18+j)),r1=r0+hg*.12*p;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.stroke()}break}
      case'flash':{const p=Math.min(1,tau/Math.max(.15,Math.min(.5,L)));g.setTransform(1,0,0,1,0,0);g.globalAlpha=.85*(1-p)*(1-p)*A;g.fillStyle=e.c||'#ffffff';g.fillRect(0,0,cv.width,cv.height);break}}
      g.restore()})}
  ctx.restore()}
function vfxShake(){let k=0;for(const e of vfxOnNow())if(e.type==='shake'||e.type==='explosion'&&vfxTau(e)<.6)k+=(e.amt||1)*(e.type==='shake'?vfxEnv(e):1-vfxTau(e)/.6);return k}
// ---- the VFX panel
function vxFrame(){return Math.max(0,S.fi)}
function vxSel(){return(S.vfx||[]).find(e=>e.id===VX.sel)}
function vxAdd(type){const d=VFXDEF[type];if(!S.keys.length){toast('Make some frames first in 4 · Animate');return}const on=d.scene?-1:+(VX.on??CH.cur);
  const e={id:Date.now()%1e9+(VX.uid++),type,at:vxFrame(),len:Math.max(2,Math.round(S.fps*(d.warp?2:type==='flash'?.5:type==='impact'?.8:2.5))),on,amt:1,c:d.col?VXCOL[type==='fire'||type==='embers'?5:0]:null};
  (S.vfx=S.vfx||[]).push(e);VX.sel=e.id;renderVFX();renderKeys();autoSave(true);toast(`${d.e} ${d.n} added at frame ${e.at+1}`)}
function renderVFX(){if(S.step!==7)return;const N=Math.max(1,chN()),fi=vxFrame(),sel=vxSel();
  $('vxOn').innerHTML=`<button class="btn${VX.on===-1?' on':''}" data-o="-1"><span class="e">🌍</span>Everyone / scene</button>`+CH.list.map((c,i)=>`<button class="btn${(VX.on??CH.cur)===i?' on':''}" data-o="${i}"><span class="e">${esc(c.emo)}</span>${esc(c.name)}</button>`).join('');
  for(let gI=0;gI<4;gI++)$('vxG'+gI).innerHTML=Object.entries(VFXDEF).filter(([k,d])=>d.g===gI).map(([k,d])=>`<button class="btn" data-vx="${k}"><span class="e">${d.e}</span>${esc(d.n)}</button>`).join('');
  $('vxFrame').max=Math.max(0,S.keys.length-1);$('vxFrame').value=fi;$('vxFrameN').textContent=`Frame ${fi+1} of ${S.keys.length}`;
  const lanes=[];(S.vfx||[]).forEach(e=>{let l=0;while(lanes[l]&&lanes[l].some(o=>!(e.at>=o.at+o.len||o.at>=e.at+e.len)))l++;(lanes[l]=lanes[l]||[]).push(e);e._lane=l});
  $('vxTL').style.height=Math.max(28,(lanes.length||1)*22+8)+'px';
  $('vxTL').innerHTML=(S.vfx||[]).map(e=>{const d=VFXDEF[e.type];return`<div class="vxbar${e.id===VX.sel?' on':''}" data-id="${e.id}" style="left:${e.at/N*100}%;width:${Math.max(1.5,e.len/N*100)}%;top:${4+e._lane*22}px;background:${SCOL[d.g%SCOL.length]}">${d.e} ${esc(d.n)}</div>`}).join('')+`<div class="vxhead" style="left:${(fi+.5)/N*100}%"></div>`;
  const here=(S.vfx||[]).filter(e=>fi>=e.at&&fi<e.at+e.len);
  $('vxList').innerHTML=here.length?here.map(e=>{const d=VFXDEF[e.type],who=d.scene?'scene':e.on>=0&&CH.list[e.on]?CH.list[e.on].emo:'👥';return`<div class="bgchip${e.id===VX.sel?' on':''}" data-id="${e.id}">${d.e} ${esc(d.n)} · ${esc(who)} · frames ${e.at+1}–${e.at+e.len}<button class="x" data-del="${e.id}" aria-label="Remove effect">✕</button></div>`}).join(''):'<span class="tiny">No effect on this frame yet. Tap one above.</span>';
  $('vxEdit').classList.toggle('hidden',!sel);if(sel){const d=VFXDEF[sel.type];$('vxEditT').textContent=`${d.e} ${d.n}`;$('vxAmt').value=Math.round((sel.amt||1)*100);$('vxLen').value=sel.len;$('vxLen').max=Math.max(sel.len,N*2,S.fps*12);$('vxLenN').textContent=(sel.len/S.fps).toFixed(1)+' s';
    $('vxEOn').classList.toggle('hidden',!!d.scene);$('vxEOn').innerHTML='<span class="tiny" style="align-self:center">On:</span>'+`<button class="mini wide${sel.on<0?' on':''}" data-o="-1">👥 Everyone</button>`+CH.list.map((c,i)=>`<button class="mini wide${sel.on===i?' on':''}" data-o="${i}">${esc(c.emo)} ${esc(c.name)}</button>`).join('');$('vxCols').classList.toggle('hidden',!d.col);$('vxCols').innerHTML=VXCOL.map(c=>`<button class="sw${sel.c===c?' on':''}" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}
  const pl=S.play==='frames'?'<span class="e">⏹️</span>Stop':'<span class="e">▶️</span>Play';$('fxPlay7').innerHTML=pl}
$('vxOn').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;VX.on=+b.dataset.o;renderVFX()};
$('vxEOn').onclick=e=>{const b=e.target.closest('[data-o]'),s=vxSel();if(!b||!s)return;s.on=+b.dataset.o;renderVFX();renderKeys();autoSave(true)};
['vxG0','vxG1','vxG2','vxG3'].forEach(id=>$(id).onclick=e=>{const b=e.target.closest('[data-vx]');if(b)vxAdd(b.dataset.vx)});
$('vxFrame').oninput=e=>{stopPlay();selectFrame(+e.target.value);renderVFX()};
$('vxPrev').onclick=()=>{stopPlay();if(S.fi>0)selectFrame(S.fi-1);renderVFX()};$('vxNext').onclick=()=>{stopPlay();if(S.fi<S.keys.length-1)selectFrame(S.fi+1);renderVFX()};
$('vxTL').onclick=e=>{const b=e.target.closest('[data-id]');if(b){VX.sel=+b.dataset.id;const s=vxSel();if(s&&S.keys.length)selectFrame(Math.min(s.at,S.keys.length-1));renderVFX();return}
  const r=$('vxTL').getBoundingClientRect(),N=Math.max(1,chN()),i=Math.max(0,Math.min(S.keys.length-1,Math.floor((e.clientX-r.left)/r.width*N)));stopPlay();selectFrame(i);renderVFX()};
$('vxList').onclick=e=>{const x=e.target.closest('[data-del]');if(x){S.vfx=S.vfx.filter(v=>v.id!==+x.dataset.del);if(VX.sel===+x.dataset.del)VX.sel=null;renderVFX();renderKeys();autoSave(true);return}const c=e.target.closest('[data-id]');if(c){VX.sel=+c.dataset.id;renderVFX()}};
$('vxAmt').oninput=e=>{const s=vxSel();if(s){s.amt=+e.target.value/100}};
$('vxLen').oninput=e=>{const s=vxSel();if(s){s.len=Math.max(1,+e.target.value);$('vxLenN').textContent=(s.len/S.fps).toFixed(1)+' s';renderVFX();renderKeys()}};
$('vxCols').onclick=e=>{const b=e.target.closest('[data-c]');const s=vxSel();if(b&&s){s.c=b.dataset.c;renderVFX()}};
$('vxAmt').onchange=$('vxLen').onchange=()=>autoSave(true);
$('fxPlay7').onclick=()=>{$('playBtn').click();renderVFX()};$('fxMovie7').onclick=()=>$('movieBtn').click();


/* ================= V8: 🎒 props — held/worn (rigged puppet layers) and on the stage, with their own motion ================= */
const PCATS=[['🧸','Toys',['⚽','🏀','🎈','🪁','🧸','🎁','🎀','🪀','🎲','🛹']],['🪄','Tools & magic',['🗡️','🪄','🔨','🔦','🔑','🛡️','🏹','🧹','☂️','🔭']],['🍦','Food',['☕','🍦','🍎','🍌','🍕','🍩','🎂','🥤','🍪','🥕']],
  ['🎸','Music & things',['🎸','🎤','🥁','🎺','📱','💻','📷','🎧','📚','✏️']],['👑','To wear',['🧢','👑','🎩','👓','🕶️','🎒','👜','🧣','⛑️','🎓']],['🌳','Nature',['🌳','🌲','🌴','🌸','🌻','🪨','🍄','🌵','⛄','🔥']],['🏠','Home & town',['🪑','🛋️','🚪','🛏️','🪴','🏠','⛺','🚗','🚲','🚀']]];
const PWHERE={handR:['✋','Right hand','handR','larmR','handR',.2],handL:['🤚','Left hand','handL','larmL','handL',.2],head:['🙂','Head','glasses','head','head',.22],body:['👕','Body','torso','spine',null,.3],footR:['🦶','Right foot','shoeR','llegR','footR',.16],stage:['🏞️','On the stage',null,null,null,0]};
const PMOT={none:['⏸️','Still'],sway:['🌿','Sway'],swing:['🔔','Swing'],bounce:['⚽','Bounce'],spin:['🌀','Spin'],float:['🎈','Float'],wobble:['🍮','Wobble'],roll:['🛞','Roll'],drive:['🚗','Drive'],fall:['🍎','Fall'],fly:['🪃','Fly']};
var PF={},PFN={base:800000000,n:0};const PR={sel:null,where:'handR',cat:0};
const charH=()=>{const j=K.joints||{},h=j.head,f=j.footL||j.footR;return h&&f?Math.max(60,f[1]-h[1]):CHARH};
async function emojiFile(em){const c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d');g.font='250px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(em,160,170);
  const d=g.getImageData(0,0,320,320).data;let x0=320,y0=320,x1=-1,y1=-1;for(let y=0;y<320;y++)for(let x=0;x<320;x++)if(d[(y*320+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)throw new Error('This device cannot draw that emoji');
  const o=document.createElement('canvas');o.width=x1-x0+5;o.height=y1-y0+5;o.getContext('2d').drawImage(c,-x0+2,-y0+2);const blob=await new Promise(r=>o.toBlob(r,'image/png')),url=URL.createObjectURL(blob);return{blob,url,img:await loadImg(url)}}
function propMot(m,tau,amt,spd){const T=tau*(spd||1),a=amt||1;switch(m){case'sway':return{r:Math.sin(T*2*PI*.6)*.14*a,piv:'base'};case'swing':return{r:Math.sin(T*2*PI*.8)*.45*a,piv:'grip'};case'bounce':{const b=Math.abs(Math.sin(T*PI*1.6));return{dy:-b*.35*a,sq:b<.15?1-.25*(1-b/.15)*a:1}};
  case'spin':return{r:T*2*PI*.7*a,piv:'mid'};case'float':return{dy:Math.sin(T*2*PI*.4)*.12*a,r:Math.sin(T*2*PI*.3)*.06};case'wobble':return{sx:1+Math.sin(T*2*PI*2.2)*.1*a,sy:1-Math.sin(T*2*PI*2.2)*.1*a};
  case'roll':return{dx:T*1.6*a,r:T*1.6*a*2,piv:'mid'};case'drive':return{dx:T*1.8*a,dy:-Math.abs(Math.sin(T*PI*6))*.02,r:Math.sin(T*PI*6)*.015};case'fall':{const t=T,h=Math.max(0,1-t*t*1.8),bo=t>.75?Math.abs(Math.sin((t-.75)*PI*2.4))*.25*Math.exp(-(t-.75)*3):0;return{dy:-(h*4+bo)*a}};
  case'fly':{const p=Math.min(1,T/1.2);return{dx:p*3*a,dy:-Math.sin(p*PI)*1.6*a,r:p*PI*2*a,piv:'mid'}}}return{}}
// held props: their own motion around the grip, only while drawing
function propDyn(){const tau=(CH&&CH.gt||Math.max(0,S.fi))/S.fps,ch=charH(),done=[];
  for(const s of KSLOTS){if(!s.prop||!s.prop.mot||s.prop.mot==='none')continue;const o=K.st[s.k];if(!o)continue;const m=propMot(s.prop.mot,tau,s.prop.amt,s.prop.spd);done.push([o,o.x,o.y,o.rot,o.s]);
    const r=m.r||0,gx=m.piv==='mid'?o.x:(o.gx??o.x),gy=m.piv==='mid'?o.y:(o.gy??o.y),dx=o.x-gx,dy=o.y-gy,c=Math.cos(r),sn=Math.sin(r);o.x=gx+dx*c-dy*sn+(m.dx||0)*ch*.15;o.y=gy+dx*sn+dy*c+(m.dy||0)*ch*.15;o.rot+=r;if(m.sx)o.s*=m.sx}return done}
function propUndo(d){for(const [o,x,y,r,s] of d){o.x=x;o.y=y;o.rot=r;o.s=s}}
async function propAdd(src){const w=PWHERE[PR.where];if(!S.rig&&w[2]){toast('Build and rig the character first (steps 2–4)');return}
  let f;try{f=src.file||await emojiFile(src.em)}catch(e){toast('⚠️ '+e.message);return}const name=(src.em||'🖼️')+' '+(src.name||'Prop');
  if(S.mode==='draw'&&PR.where!=='stage'){const J=S.joints;if(!J||!S.rig){toast('Cut and animate your buddy first (steps 2–4)');return}
    const id=PFN.base+(++PFN.n);PF[id]={id,name,url:f.url,img:f.img,blob:f.blob,isProp:true};const hd=dist(J.neck,J.head),bh=Math.max(J.footL[1],J.footR[1])-J.head[1]+hd;
    const at=PR.where==='head'?[J.head[0],J.head[1]-hd*.95]:PR.where==='body'?[(J.neck[0]+J.hip[0])/2,(J.neck[1]+J.hip[1])/2]:J[w[4]];
    const p={id:Date.now()%1e9+(++PFN.n),fid:id,x:at[0],y:at[1],h:bh*w[5]*1.15,rot:0,flip:false,front:true,mot:'none',amt:1,spd:1,from:null,to:null,bone:w[3],where:PR.where};
    (S.props=S.props||[]).push(p);PR.sel={kind:'stage',id:p.id};renderProps();autoSave(true);toast(`${name} is in the ${w[1].toLowerCase()}: it moves with your buddy`);return}
  if(PR.where==='stage'){const id=PFN.base+(++PFN.n),pf={id,name,url:f.url,img:f.img,blob:f.blob,isProp:true};PF[id]=pf;const h=LH*.22*(src.em&&/🌳|🌲|🌴|🏠|⛺|🚗|🚀|🛋️|🛏️|🚪/.test(src.em)?2:1);
    const p={id:Date.now()%1e9+(++PFN.n),fid:id,x:LW*(.25+.5*Math.random()),y:GROUND+6,h,rot:0,flip:false,front:false,mot:'none',amt:1,spd:1,from:null,to:null};(S.props=S.props||[]).push(p);PR.sel={kind:'stage',id:p.id};
    renderProps();autoSave(true);toast(`${name} is on the stage: drag it where you want`);return}
  const fo={id:++K.uid,name,url:f.url,img:f.img,blob:f.blob,prop:true};K.files.push(fo);(K.fmap||(K.fmap={}))[fo.id]=fo;
  const srcK=w[2],sd=KS[srcK],so=K.st[srcK],J=K.joints||{},jp=w[4]&&J[w[4]]?J[w[4]]:w[0]==='👕'&&J.neck&&J.hip?[(J.neck[0]+J.hip[0])/2,(J.neck[1]+J.hip[1])/2]:[so?so.x:LW/2,so?so.y:LH/2];
  const ch=charH(),target=ch*w[5],s=target/Math.max(f.img.height,f.img.width*.8);pushHist();K.xn=(K.xn||0)+1;const k='p'+K.xn+'_'+Date.now().toString(36).slice(-3);
  const def={f:'Extra',k,n:name,bone:w[3],z:PR.where==='head'?26:PR.where==='body'?10.5:(sd?sd.z:20)+.05,from:srcK,prop:{mot:'none',amt:1,spd:1,where:PR.where}};KSLOTS.push(def);KS[k]=def;
  let y=jp[1];if(PR.where==='head'){const ho=K.st.head,hi=ho&&ho.act>=0&&ho.items[ho.act]?ho.items[ho.act].f.img:null;const top=hi?ho.y-hi.height*ho.s*(ho.items[ho.act].k||1)/2:jp[1]-ch*.12;y=top+target*.12;jp[0]=ho?ho.x:jp[0]}K.st[k]={items:[{f:fo,name,k:1}],act:0,last:0,x:jp[0],y,s,s0:s,rot:0,flip:false,flipV:false,manual:true,zo:0,bone:null,gx:jp[0],gy:jp[1]};
  PR.sel={kind:'held',k};kitChanged();renderProps();autoSave(true);toast(`${name} is in the ${w[1].toLowerCase()} (a new puppet layer: it moves with the rig)`)}
// small turn handles on hands and feet while posing
function endHandlesOn(){return S.mode==='draw'&&S.step===4&&S.dots&&!S.play&&!S.movieRec&&!S.renderFr&&!S.snapClean&&S.rig&&!S.rig.kit}
function drawEndHandles(){if(!endHandlesOn())return;for(const pc of S.rig.pieces){if(pc.end==null||!pc.A)continue;const p=affPt(pc.A,pc.tip),q=affPt(pc.A,pc.piv);
  ctx.save();ctx.strokeStyle='rgba(43,35,64,.5)';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=PARTS[pc.p].col;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p[0],p[1],8,0,2*PI);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font='900 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('↻',p[0],p[1]+.5);ctx.restore()}}
let eDrag=null;
cv.addEventListener('pointerdown',e=>{if(!endHandlesOn())return;let m=toL(e);if((S.pose.flip??1)<0){const hx=fk(S.pose).jp.hip[0];m=[hx-(m[0]-hx),m[1]]}
  for(const pc of S.rig.pieces){if(pc.end==null||!pc.A)continue;const p=affPt(pc.A,pc.tip);if(Math.hypot(m[0]-p[0],m[1]-p[1])<16/(V.z||1)){const q=affPt(pc.A,pc.piv);S.pose.ank=[0,1,2,3].map(j=>(S.pose.ank||[])[j]||0);
    eDrag={pc,q,a0:S.pose.ank[pc.end],g0:Math.atan2(m[1]-q[1],m[0]-q[0])};if(S.play)stopPlay();cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation();e.preventDefault();return}}},{capture:true});
cv.addEventListener('pointermove',e=>{if(!eDrag)return;let m=toL(e);if((S.pose.flip??1)<0){const hx=fk(S.pose).jp.hip[0];m=[hx-(m[0]-hx),m[1]]}const g=Math.atan2(m[1]-eDrag.q[1],m[0]-eDrag.q[0]);
  S.pose.ank[eDrag.pc.end]=Math.max(-1.7,Math.min(1.7,eDrag.a0+normA(g-eDrag.g0)));e.stopImmediatePropagation()},{capture:true});
addEventListener('pointerup',()=>{if(eDrag){eDrag=null;onEdit(true)}},{capture:true});
// props held by a picture puppet: they ride on a bone (hand, head, body, foot)
function drawBoneProps(M){const P=S.props;if(!P||!P.length)return;const g=Math.max(0,CH&&CH.gi||S.fi);
  for(const p of P){if(!p.bone)continue;if(p.from!=null&&g<p.from||p.to!=null&&g>p.to)continue;const f=PF[p.fid],m=M[BI[p.bone]];if(!f||!f.img||!m)continue;const im=f.img,h=p.h,w=h*im.width/im.height;
    ctx.save();ctx.transform(m[0],m[1],-m[1],m[0],m[4]-(m[0]*m[2]-m[1]*m[3]),m[5]-(m[1]*m[2]+m[0]*m[3]));ctx.translate(p.x,p.y);ctx.rotate((p.rot||0)*PI/180);ctx.scale(p.flip?-1:1,1);
    ctx.drawImage(im,-w/2,p.where==='head'?-h*.75:-h/2,w,h);
    if(PR.sel&&PR.sel.kind==='stage'&&PR.sel.id===p.id&&S.step===8&&!S.play&&!S.movieRec){ctx.strokeStyle='#9B5DE5';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(-w/2-4,(p.where==='head'?-h*.75:-h/2)-4,w+8,h+8)}ctx.restore()}}
function drawStageProps(front,t){const P=S.props||[];if(!P.length||S.step<4)return;const g=Math.max(0,CH&&CH.gi||S.fi);
  for(const p of P){if(p.bone)continue;if(!!p.front!==front)continue;if(p.from!=null&&g<p.from||p.to!=null&&g>p.to)continue;const f=PF[p.fid];if(!f||!f.img)continue;const im=f.img,h=p.h,w=h*im.width/im.height,tau=Math.max(0,((CH&&CH.gt||S.fi)-(p.from||0))/S.fps),m=propMot(p.mot,tau,p.amt,p.spd);
    let x=p.x+(m.dx||0)*h,y=p.y+(m.dy||0)*h;if(p.mot==='roll'||p.mot==='drive'){const span=LW+w*2;x=((x-(-w))%span+span)%span-w}
    ctx.save();ctx.fillStyle='rgba(20,16,42,.18)';ctx.beginPath();ctx.ellipse(x,p.y,w*.42,Math.max(4,h*.05),0,0,2*PI);ctx.fill();
    const piv=m.piv==='mid'?[x,y-h/2]:[x,y];ctx.translate(piv[0],piv[1]);ctx.rotate((p.rot||0)*PI/180+(m.r||0));ctx.scale((p.flip?-1:1)*(m.sx||1)*(m.sq?2-m.sq:1),(m.sy||1)*(m.sq||1));
    ctx.drawImage(im,-w/2,m.piv==='mid'?-h/2:-h,w,h);if(PR.sel&&PR.sel.kind==='stage'&&PR.sel.id===p.id&&S.step===8&&!S.play&&!S.movieRec){ctx.strokeStyle='#9B5DE5';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.strokeRect(-w/2-4,(m.piv==='mid'?-h/2:-h)-4,w+8,h+8)}ctx.restore()}}
// panel
function propsList(){const held=KSLOTS.filter(s=>s.prop).map(s=>({kind:'held',k:s.k,n:s.n,who:PWHERE[s.prop.where]?PWHERE[s.prop.where][0]:'🤲'})),st=(S.props||[]).map(p=>({kind:'stage',id:p.id,n:(PF[p.fid]||{}).name||'Prop',who:'🏞️'}));return held.concat(st)}
function propSel(){const s=PR.sel;if(!s)return null;if(s.kind==='held'){const d=KS[s.k];return d&&d.prop?{kind:'held',d,o:K.st[s.k]}:null}const p=(S.props||[]).find(x=>x.id===s.id);return p?{kind:'stage',p}:null}
function renderProps(){if(S.step!==8)return;$('pWho').textContent='· for '+chA().emo+' '+chA().name;$('pFrame').max=Math.max(0,S.keys.length-1);$('pFrame').value=Math.max(0,S.fi);$('pFrameN').textContent=`Frame ${Math.max(0,S.fi)+1} of ${S.keys.length}`;$('pWhere').innerHTML=Object.entries(PWHERE).map(([k,v])=>`<button class="btn${PR.where===k?' on':''}" data-w="${k}"><span class="e">${v[0]}</span>${v[1]}</button>`).join('');
  $('pCats').innerHTML=PCATS.map((c,i)=>`<button class="mini wide${PR.cat===i?' on':''}" data-c="${i}">${c[0]} ${c[1]}</button>`).join('');
  $('pGrid').innerHTML=PCATS[PR.cat][2].map(e=>`<button class="pemo" data-e="${e}" title="Add ${e}">${e}</button>`).join('');
  const L=propsList(),sel=propSel();$('pList').innerHTML=L.length?L.map(x=>`<div class="bgchip${PR.sel&&(x.kind==='held'?PR.sel.k===x.k:PR.sel.id===x.id)?' on':''}" data-kind="${x.kind}" data-id="${x.kind==='held'?x.k:x.id}">${esc(x.who)} ${esc(x.n)}</div>`).join(''):'<span class="tiny">No props yet. Pick where it goes, then tap a prop.</span>';
  $('pEdit').classList.toggle('hidden',!sel);if(!sel)return;const held=sel.kind==='held';$('pEditT').textContent=held?`${sel.d.n} · ${PWHERE[sel.d.prop.where][1]} (puppet layer)`:`${(PF[sel.p.fid]||{}).name||'Prop'} · on the stage`;
  const pr=held?sel.d.prop:sel.p,o=held?sel.o:null,ch=charH();$('pSize').value=Math.round((held?o.s/o.s0:sel.p.h/(LH*.22))*100);$('pRot').value=Math.round(held?o.rot*180/PI:sel.p.rot||0);
  $('pX').min=held?-50:0;$('pX').max=held?50:100;$('pY').min=held?-50:40;$('pY').max=held?50:100;$('pX').value=held?Math.round((o.x-o.gx)/ch*100):Math.round(sel.p.x/LW*100);$('pY').value=held?Math.round((o.y-o.gy)/ch*100):Math.round(sel.p.y/LH*100);
  $('pLay').innerHTML=held?[['top','⬆️ On top of all'],['front','🔼 In front of '+(PWHERE[sel.d.prop.where][1].toLowerCase())],['back','🔽 Behind it']].map(([k,l])=>`<button class="mini wide${(sel.d.prop.lay||'front')===k?' on':''}" data-l="${k}">${l}</button>`).join(''):[['back','🔽 Behind the characters'],['front','🔼 In front of them']].map(([k,l])=>`<button class="mini wide${(sel.p.front?'front':'back')===k?' on':''}" data-l="${k}">${l}</button>`).join('');
  $('pMot').innerHTML=Object.entries(PMOT).filter(([k])=>held?!/^(roll|drive|fall|fly)$/.test(k):true).map(([k,v])=>`<button class="mini wide${(pr.mot||'none')===k?' on':''}" data-m="${k}">${v[0]} ${v[1]}</button>`).join('');$('pSpd').value=Math.round((pr.spd||1)*100);$('pAmt').value=Math.round((pr.amt||1)*100);
  $('pHeldRow').classList.toggle('hidden',!held);$('pStageRow').classList.toggle('hidden',held);if(!held)$('pWhen').textContent=`Shows ${sel.p.from!=null?'from frame '+(sel.p.from+1):'from the start'} ${sel.p.to!=null?'to frame '+(sel.p.to+1):'to the end'}`}
function propEdit(fn){const s=propSel();if(!s)return;fn(s);renderProps();autoSave(true)}
$('pWhere').onclick=e=>{const b=e.target.closest('[data-w]');if(b){PR.where=b.dataset.w;renderProps()}};
$('pCats').onclick=e=>{const b=e.target.closest('[data-c]');if(b){PR.cat=+b.dataset.c;renderProps()}};
$('pGrid').onclick=e=>{const b=e.target.closest('[data-e]');if(b)propAdd({em:b.dataset.e,name:''})};
$('pUpBtn').onclick=()=>$('pFile').click();
$('pFile').onchange=async e=>{const fl=[...e.target.files].filter(f=>f.type.startsWith('image/'));e.target.value='';for(const file of fl){const url=URL.createObjectURL(file);let img;try{img=await loadImg(url)}catch(x){continue}await propAdd({file:{url,img,blob:file},name:file.name.replace(/\.[^.]+$/,'')})}};
$('pList').onclick=e=>{const c=e.target.closest('[data-kind]');if(!c)return;PR.sel=c.dataset.kind==='held'?{kind:'held',k:c.dataset.id}:{kind:'stage',id:+c.dataset.id};renderProps()};
$('pSize').oninput=e=>propEdit(s=>{const v=+e.target.value/100;if(s.kind==='held')s.o.s=s.o.s0*v;else s.p.h=LH*.22*v});
$('pRot').oninput=e=>propEdit(s=>{const v=+e.target.value;if(s.kind==='held')s.o.rot=v*PI/180;else s.p.rot=v});
$('pX').oninput=e=>propEdit(s=>{const v=+e.target.value/100;if(s.kind==='held')s.o.x=s.o.gx+v*charH();else s.p.x=v*LW});
$('pY').oninput=e=>propEdit(s=>{const v=+e.target.value/100;if(s.kind==='held')s.o.y=s.o.gy+v*charH();else s.p.y=v*LH});
$('pLay').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;propEdit(s=>{const l=b.dataset.l;if(s.kind==='stage'){s.p.front=l==='front';return}const sd=KS[s.d.from];s.d.prop.lay=l;s.d.z=l==='top'?40:l==='front'?(s.d.prop.where==='head'?26:s.d.prop.where==='body'?10.5:(sd?sd.z:20)+.05):(s.d.prop.where==='body'?2.5:(sd?sd.z:20)-.6)})};
$('pMot').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;propEdit(s=>{(s.kind==='held'?s.d.prop:s.p).mot=b.dataset.m})};
$('pSpd').oninput=e=>propEdit(s=>{(s.kind==='held'?s.d.prop:s.p).spd=+e.target.value/100});$('pAmt').oninput=e=>propEdit(s=>{(s.kind==='held'?s.d.prop:s.p).amt=+e.target.value/100});
$('pFlip').onclick=()=>propEdit(s=>{if(s.kind==='held')s.o.flip=!s.o.flip;else s.p.flip=!s.p.flip});
$('pCut').onclick=()=>{const s=propSel();if(!s)return;cutOpen(s.kind==='held'?s.o.items[0].f:PF[s.p.fid])};
$('pHide').onclick=()=>propEdit(s=>{if(s.kind!=='held')return;for(let i=Math.max(0,S.fi);i<S.keys.length;i++){const fr=S.keys[i];fr.sw=fr.sw||snapSw();fr.sw[s.d.k]=-1}s.o.act=-1;toast('🙈 Hidden from frame '+(Math.max(0,S.fi)+1)+' on')});
$('pShow').onclick=()=>propEdit(s=>{if(s.kind!=='held')return;for(let i=Math.max(0,S.fi);i<S.keys.length;i++){const fr=S.keys[i];fr.sw=fr.sw||snapSw();fr.sw[s.d.k]=0}s.o.act=0;toast('👀 Shown from frame '+(Math.max(0,S.fi)+1)+' on')});
$('pFrom').onclick=()=>propEdit(s=>{if(s.kind==='stage'){s.p.from=Math.max(0,S.fi);if(s.p.to!=null&&s.p.to<s.p.from)s.p.to=null}});$('pTo').onclick=()=>propEdit(s=>{if(s.kind==='stage'){s.p.to=Math.max(0,S.fi);if(s.p.from!=null&&s.p.from>s.p.to)s.p.from=null}});
$('pAll').onclick=()=>propEdit(s=>{if(s.kind==='stage'){s.p.from=null;s.p.to=null}});
$('pDel').onclick=()=>{const s=propSel();if(!s)return;if(s.kind==='held'){pushHist();removeExtra(s.d.k);kitChanged()}else S.props=S.props.filter(p=>p!==s.p);PR.sel=null;renderProps();autoSave(true);toast('🗑️ Prop removed')};
$('pFrame').oninput=e=>{stopPlay();selectFrame(+e.target.value);$('pFrameN').textContent=`Frame ${S.fi+1} of ${S.keys.length}`};
$('fxPlay8').onclick=()=>{$('playBtn').click()};
// drag stage props on the stage in step 8
let pDrag=null;cv.addEventListener('pointerdown',e=>{if(S.step!==8||S.play)return;const [mx,my]=toL(e);const P=(S.props||[]).slice().reverse();
  for(const p of P){const f=PF[p.fid];if(!f||!f.img)continue;const w=p.h*f.img.width/f.img.height;if(mx>p.x-w/2&&mx<p.x+w/2&&my>p.y-p.h&&my<p.y){pDrag={p,dx:mx-p.x,dy:my-p.y};PR.sel={kind:'stage',id:p.id};renderProps();cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation();e.preventDefault();return}}e.stopImmediatePropagation()},{capture:true});
cv.addEventListener('pointermove',e=>{if(!pDrag)return;const [mx,my]=toL(e);pDrag.p.x=mx-pDrag.dx;pDrag.p.y=my-pDrag.dy;e.stopImmediatePropagation()},{capture:true});
cv.addEventListener('pointerup',e=>{if(pDrag){pDrag=null;renderProps();autoSave(true);e.stopImmediatePropagation()}},{capture:true});

/* ================= ✂️ cut out backgrounds: U²-Netp (Apache-2.0) in the browser + colour cut + brushes ================= */
const CUT={f:null,W:0,H:0,rgb:null,a0:null,a:null,hist:[],tool:'wand',busy:false,sess:null};
const cv2=$('cutCv'),cx2=cv2.getContext('2d',{willReadFrequently:true});
const CUTHELP='🤖 AI cut finds the character for you. 🪄 Tap a colour removes that colour where you tap. 🧽 Erase and 🖌️ Bring back fix the edges.';
async function u2sess(){if(CUT.sess)return CUT.sess;if(!window.ort){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='lib/ort/ort.wasm.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
  ort.env.wasm.wasmPaths=new URL('lib/ort/',location.href).href;ort.env.wasm.numThreads=1;
  const u=new Uint8Array(await (await fetch('lib/u2netp.wasm')).arrayBuffer());let o=9;const leb=()=>{let r=0,sh=0,b;do{b=u[o++];r+=(b&127)*2**sh;sh+=7}while(b&128);return r};const size=leb(),st=o,nl=leb();o+=nl;
  return CUT.sess=await ort.InferenceSession.create(u.subarray(o,st+size),{executionProviders:['wasm']})}
// AI mask (0..1 per pixel, full size)
// better cut-out: ISNet trained on cartoon characters (skytnt/anime-seg, Apache-2.0), 8-bit copy in lib/
const SEG={sess:null,bad:false};
async function segSess(){if(SEG.sess)return SEG.sess;await u2sess();const b=await (await fetch('lib/animeseg_int8.onnx')).arrayBuffer();
  ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;return SEG.sess=await ort.InferenceSession.create(new Uint8Array(b),{executionProviders:['wasm']})}
async function segMask(src,W,H){const s=await segSess(),Z=1024,sc=Z/Math.max(W,H),nw=Math.round(W*sc),nh=Math.round(H*sc),ox=(Z-nw)>>1,oy=(Z-nh)>>1;
  const c=document.createElement('canvas');c.width=c.height=Z;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.drawImage(src,ox,oy,nw,nh);
  const d=g.getImageData(0,0,Z,Z).data,N=Z*Z,x=new Float32Array(3*N);for(let i=0;i<N;i++)for(let k=0;k<3;k++)x[k*N+i]=d[i*4+k]/255;
  const o=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,Z,Z])}),m=o[s.outputNames[0]].data;
  const mc=document.createElement('canvas');mc.width=nw;mc.height=nh;const mg=mc.getContext('2d'),md=mg.createImageData(nw,nh);
  for(let y=0;y<nh;y++)for(let xx=0;xx<nw;xx++){const v=Math.max(0,Math.min(255,Math.round(m[(y+oy)*Z+xx+ox]*255))),k=(y*nw+xx)*4;md.data[k]=md.data[k+1]=md.data[k+2]=v;md.data[k+3]=255}mg.putImageData(md,0,0);
  const big=document.createElement('canvas');big.width=W;big.height=H;const bg=big.getContext('2d',{willReadFrequently:true});bg.imageSmoothingQuality='high';bg.drawImage(mc,0,0,W,H);const bd=bg.getImageData(0,0,W,H).data,A=new Float32Array(W*H);for(let i=0;i<W*H;i++)A[i]=bd[i*4]/255;return A}
async function u2mask(src,W,H){if(!SEG.bad){try{return await segMask(src,W,H)}catch(e){console.warn('seg',e);SEG.bad=true}}return u2maskSmall(src,W,H)}
async function u2maskSmall(src,W,H){const s=await u2sess(),c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,320,320);g.drawImage(src,0,0,320,320);
  const d=g.getImageData(0,0,320,320).data;let mx=1e-6;for(let i=0;i<d.length;i+=4)mx=Math.max(mx,d[i],d[i+1],d[i+2]);mx/=255;
  const M=[.485,.456,.406],SD=[.229,.224,.225],x=new Float32Array(3*102400);for(let i=0;i<102400;i++)for(let k=0;k<3;k++)x[k*102400+i]=(d[i*4+k]/255/mx-M[k])/SD[k];
  const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,320,320])}),m=out[s.outputNames[0]].data;let lo=1e9,hi=-1e9;for(const v of m){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const mc=document.createElement('canvas');mc.width=mc.height=320;const mg=mc.getContext('2d'),md=mg.createImageData(320,320);for(let i=0;i<102400;i++){const v=Math.round((m[i]-lo)/(hi-lo||1)*255);md.data[i*4]=md.data[i*4+1]=md.data[i*4+2]=v;md.data[i*4+3]=255}mg.putImageData(md,0,0);
  const big=document.createElement('canvas');big.width=W;big.height=H;const bg=big.getContext('2d',{willReadFrequently:true});bg.imageSmoothingQuality='high';bg.drawImage(mc,0,0,W,H);const bd=bg.getImageData(0,0,W,H).data,A=new Float32Array(W*H);for(let i=0;i<W*H;i++)A[i]=bd[i*4]/255;return A}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function cutImgData(f){const im=f.img,k=Math.min(1,2048/Math.max(im.width,im.height)),W=Math.max(1,Math.round(im.width*k)),H=Math.max(1,Math.round(im.height*k)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);return{c,W,H,d:g.getImageData(0,0,W,H)}}
function hasBgCorners(f){try{const {d,W,H}=cutImgData(f),a=d.data,at=(x,y)=>a[(y*W+x)*4+3];return[at(0,0),at(W-1,0),at(0,H-1),at(W-1,H-1)].filter(v=>v>200).length>=3}catch(e){return false}}
function cutDraw(){const W=CUT.W,H=CUT.H,id=cx2.createImageData(W,H),o=id.data,r=CUT.rgb;for(let i=0;i<W*H;i++){o[i*4]=r[i*4];o[i*4+1]=r[i*4+1];o[i*4+2]=r[i*4+2];o[i*4+3]=CUT.a[i]}cx2.putImageData(id,0,0)}
function cutFit(){const box=Math.min(innerWidth-80,780),mh=innerHeight*.52,k=Math.min(box/CUT.W,mh/CUT.H,1.5);cv2.style.width=Math.round(CUT.W*k)+'px';cv2.style.height=Math.round(CUT.H*k)+'px'}
function cutTool(t){CUT.tool=t;[['cutWand','wand'],['cutErase','erase'],['cutKeep','keep']].forEach(([id,k])=>$(id).classList.toggle('on',k===t))}
function cutOpen(f){if(!f||!f.img){toast('That picture is not ready yet');return}const {W,H,d}=cutImgData(f);CUT.f=f;CUT.W=W;CUT.H=H;CUT.rgb=d.data;CUT.a0=new Uint8ClampedArray(W*H);for(let i=0;i<W*H;i++)CUT.a0[i]=d.data[i*4+3];
  CUT.a=CUT.a0.slice();CUT.hist=[];cv2.width=W;cv2.height=H;cutFit();cutDraw();cutTool('wand');$('cutModal').classList.remove('hidden');$('cutMsg').textContent=CUTHELP}
function cutPush(){CUT.hist.push(CUT.a.slice());if(CUT.hist.length>20)CUT.hist.shift()}
async function cutAIrun(){if(CUT.busy)return;CUT.busy=true;$('cutMsg').textContent='🤖 Finding the character… (the first time takes a few seconds)';
  try{const c=document.createElement('canvas');c.width=CUT.W;c.height=CUT.H;const g=c.getContext('2d'),id=g.createImageData(CUT.W,CUT.H);id.data.set(CUT.rgb);for(let i=0;i<CUT.W*CUT.H;i++)id.data[i*4+3]=CUT.a0[i];g.putImageData(id,0,0);
    const A=await u2mask(c,CUT.W,CUT.H);cutPush();for(let i=0;i<A.length;i++)CUT.a[i]=Math.round(CUT.a0[i]*sstep(.3,.7,A[i]));cutDraw();$('cutMsg').textContent='✨ Done! Fix any edges with 🧽 Erase or 🖌️ Bring back, then tap ✅ Done'}
  catch(e){console.warn('cut',e);$('cutMsg').textContent='⚠️ AI cut did not work here. Use 🪄 Tap a colour instead'}CUT.busy=false}
function cutWandAt(x,y){const W=CUT.W,H=CUT.H,r=CUT.rgb,i0=(y*W+x)*4,R=r[i0],G=r[i0+1],B=r[i0+2],tol=+$('cutTol').value*1.5,seen=new Uint8Array(W*H),st=[y*W+x];cutPush();
  while(st.length){const p=st.pop();if(seen[p])continue;seen[p]=1;const q=p*4;if(Math.abs(r[q]-R)+Math.abs(r[q+1]-G)+Math.abs(r[q+2]-B)>tol)continue;CUT.a[p]=0;const px=p%W,py=p/W|0;if(px>0)st.push(p-1);if(px<W-1)st.push(p+1);if(py>0)st.push(p-W);if(py<H-1)st.push(p+W)}cutDraw()}
function cutBrush(x,y){const rr=+$('cutSize').value*Math.max(CUT.W,CUT.H)/700,W=CUT.W,H=CUT.H,keep=CUT.tool==='keep';
  for(let yy=Math.max(0,Math.floor(y-rr));yy<=Math.min(H-1,Math.ceil(y+rr));yy++)for(let xx=Math.max(0,Math.floor(x-rr));xx<=Math.min(W-1,Math.ceil(x+rr));xx++){const d=Math.hypot(xx-x,yy-y);if(d>rr)continue;const p=yy*W+xx,soft=sstep(rr,rr*.7,d);CUT.a[p]=keep?Math.max(CUT.a[p],Math.round(CUT.a0[p]*soft)):Math.min(CUT.a[p],Math.round(CUT.a[p]*(1-soft)))}}
let cutDrag=null;
function cutXY(e){const r=cv2.getBoundingClientRect();return[Math.max(0,Math.min(CUT.W-1,Math.round((e.clientX-r.left)/r.width*CUT.W))),Math.max(0,Math.min(CUT.H-1,Math.round((e.clientY-r.top)/r.height*CUT.H)))]}
cv2.addEventListener('pointerdown',e=>{if(CUT.busy)return;const [x,y]=cutXY(e);if(CUT.tool==='wand'){cutWandAt(x,y);return}cutPush();cutDrag=[x,y];cv2.setPointerCapture(e.pointerId);cutBrush(x,y);cutDraw()});
cv2.addEventListener('pointermove',e=>{if(!cutDrag)return;const [x,y]=cutXY(e),[px,py]=cutDrag,n=Math.max(1,Math.ceil(Math.hypot(x-px,y-py)/4));for(let i=1;i<=n;i++)cutBrush(px+(x-px)*i/n,py+(y-py)*i/n);cutDrag=[x,y];cutDraw()});
cv2.addEventListener('pointerup',()=>{cutDrag=null});cv2.addEventListener('pointercancel',()=>{cutDrag=null});
$('cutAI').onclick=cutAIrun;$('cutWand').onclick=()=>cutTool('wand');$('cutErase').onclick=()=>cutTool('erase');$('cutKeep').onclick=()=>cutTool('keep');
$('cutUndo').onclick=()=>{if(CUT.hist.length){CUT.a=CUT.hist.pop();cutDraw()}};$('cutReset').onclick=()=>{cutPush();CUT.a=CUT.a0.slice();cutDraw()};
$('cutCancel').onclick=()=>$('cutModal').classList.add('hidden');
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('cutModal').classList.contains('hidden'))$('cutModal').classList.add('hidden')});
// the cut picture replaces the old one in the same file, so every slot that uses it updates
async function cutApply(f,W,H,rgb,a){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),id=g.createImageData(W,H);id.data.set(rgb);for(let i=0;i<W*H;i++)id.data[i*4+3]=a[i];g.putImageData(id,0,0);
  const blob=await new Promise(r=>c.toBlob(r,'image/png')),url=URL.createObjectURL(blob),img=await loadImg(url),k=f.img.width/W;
  if(Math.abs(k-1)>.01){for(const s of KSLOTS){const o=K.st[s.k];if(o.items.some(it=>it.f===f)){o.s*=k;if(o.s0)o.s0*=k}}}
  f.orig=f.orig||{url:f.url,img:f.img,blob:f.blob};f.blob=blob;f.url=url;f.img=img;delete f.sk}
$('cutDone').onclick=async()=>{const f=CUT.f;if(!f)return;await cutApply(f,CUT.W,CUT.H,CUT.rgb,CUT.a);$('cutModal').classList.add('hidden');renderTree();updateSel();autoSave(true);toast('✂️ Background removed')};
async function cutAll(){const list=K.files.filter(inTray).filter(hasBgCorners);if(!list.length){toast('✨ None of the new pictures has a background to remove');return}
  K.aiBusy=true;let n=0;try{for(const f of list){K.aiMsg=`✂️ Cutting out ${++n} of ${list.length}…`;renderTree();await new Promise(r=>setTimeout(r,30));
      const {c,W,H,d}=cutImgData(f),a0=new Uint8ClampedArray(W*H);for(let i=0;i<W*H;i++)a0[i]=d.data[i*4+3];const A=await u2mask(c,W,H),a=new Uint8ClampedArray(W*H);for(let i=0;i<W*H;i++)a[i]=Math.round(a0[i]*sstep(.3,.7,A[i]));await cutApply(f,W,H,d.data,a)}
    toast(`✂️ Removed the background from ${list.length} picture${list.length>1?'s':''}. Tap one, then ✂️ to fix edges`)}
  catch(e){console.warn('cutall',e);toast('⚠️ AI cut did not work here. Open a picture with ✂️ and use 🪄 Tap a colour')}
  finally{K.aiBusy=false;K.aiMsg='';renderTree();autoSave(true)}}


/* ================= V8: ✏️ draw pad — pencil, marker, brush, eraser, fill, move/size; 🤖 "what did I draw?" (Quick, Draw! model, in the browser) ================= */
const DRW={gv:0,W:1024,H:1024,tool:'pencil',col:'#2b2340',size:8,hist:[],redo:[],strokes:[],cur:null,busy:false,sess:null,labels:null,guess:[],tf:{x:0,y:0,s:1,r:0},base:null,gallery:[]};
const dpCv=$('dpCv'),dpX=dpCv.getContext('2d',{willReadFrequently:true}),dpTmp=document.createElement('canvas');dpTmp.width=DRW.W;dpTmp.height=DRW.H;const dpT=dpTmp.getContext('2d');
const DCOL=['#2b2340','#ffffff','#e63946','#ff8c42','#ffd84a','#7bd389','#2a9d8f','#3a86ff','#9b5de5','#f15bb5','#8d5524','#c68642','#f1c27d','#7f7f7f'];
const DGEMO={umbrella:'☂️',apple:'🍎',banana:'🍌',car:'🚗',tree:'🌳','palm tree':'🌴',house:'🏠',sun:'☀️',cat:'🐱',dog:'🐶',fish:'🐟',flower:'🌸',star:'⭐',cloud:'☁️',moon:'🌙','soccer ball':'⚽',basketball:'🏀',bicycle:'🚲',airplane:'✈️',bird:'🐦',book:'📕',
  'birthday cake':'🎂',cake:'🍰',candle:'🕯️',chair:'🪑',clock:'🕐','alarm clock':'⏰',crown:'👑','coffee cup':'☕',cup:'🥤','ice cream':'🍦',key:'🔑',guitar:'🎸',hat:'🎩','baseball bat':'🏏',sword:'🗡️',axe:'🪓',hammer:'🔨',scissors:'✂️',pencil:'✏️',
  'cell phone':'📱',laptop:'💻',camera:'📷',headphones:'🎧',microphone:'🎤',drums:'🥁',trumpet:'🎺',violin:'🎻',piano:'🎹',backpack:'🎒',purse:'👛',eyeglasses:'👓',sunglasses:'🕶️',shoe:'👟',sock:'🧦','t-shirt':'👕',pants:'👖',
  rainbow:'🌈',snowman:'⛄',fire:'🔥',lightning:'⚡',mountain:'⛰️',cactus:'🌵',mushroom:'🍄',leaf:'🍃',pizza:'🍕',donut:'🍩',cookie:'🍪',carrot:'🥕',grapes:'🍇',strawberry:'🍓',pear:'🍐',pineapple:'🍍',watermelon:'🍉',lollipop:'🍭',
  bus:'🚌',train:'🚆',truck:'🚚','police car':'🚓',ambulance:'🚑','fire truck':'🚒',sailboat:'⛵',rocket:'🚀',helicopter:'🚁',bridge:'🌉',tent:'⛺',castle:'🏰',lighthouse:'🗼',door:'🚪',bed:'🛏️',couch:'🛋️',lantern:'🏮',
  'teddy-bear':'🧸',bear:'🐻',lion:'🦁',tiger:'🐯',monkey:'🐵',pig:'🐷',cow:'🐮',horse:'🐴',rabbit:'🐰',mouse:'🐭',frog:'🐸',snake:'🐍',turtle:'🐢',duck:'🦆',owl:'🦉',butterfly:'🦋',bee:'🐝',spider:'🕷️',octopus:'🐙',crab:'🦀',
  whale:'🐳',dolphin:'🐬',shark:'🦈',elephant:'🐘',giraffe:'🦒',zebra:'🦓',penguin:'🐧',dragon:'🐉',bread:'🍞','hot dog':'🌭',hamburger:'🍔',sandwich:'🥪',diamond:'💎',envelope:'✉️','light bulb':'💡',flashlight:'🔦',anvil:'⚒️',
  bandage:'🩹',syringe:'💉','hot air balloon':'🎈',parachute:'🪂',broom:'🧹',paintbrush:'🖌️',calculator:'🧮',television:'📺',telephone:'☎️',map:'🗺️',compass:'🧭','the eiffel tower':'🗼',skull:'💀',face:'🙂','smiley face':'😊',angel:'👼',
  eye:'👁️',ear:'👂',nose:'👃',mouth:'👄',hand:'✋',foot:'🦶',tooth:'🦷',snowflake:'❄️',tornado:'🌪️',hurricane:'🌀',ocean:'🌊',beach:'🏖️',bush:'🌿',flamingo:'🦩',parrot:'🦜',swan:'🦢',squirrel:'🐿️',hedgehog:'🦔',kangaroo:'🦘',
  camel:'🐫',crocodile:'🐊',mermaid:'🧜','flip flops':'🩴',bowtie:'🎀',necklace:'📿',ring:'💍',helmet:'⛑️',crayon:'🖍️',toothbrush:'🪥',lipstick:'💄',basket:'🧺',bucket:'🪣','paint can':'🥫',shovel:'🪏',saw:'🪚',screwdriver:'🪛'};
function dpFit(){const box=Math.min(innerWidth-40,innerHeight*.62,760);dpCv.style.width=dpCv.style.height=Math.round(box)+'px'}
function dpSnap(){const c=document.createElement('canvas');c.width=DRW.W;c.height=DRW.H;c.getContext('2d').drawImage(dpCv,0,0);return{c,strokes:DRW.strokes.slice()}}
function dpPush(){DRW.hist.push(dpSnap());if(DRW.hist.length>25)DRW.hist.shift();DRW.redo=[]}
function dpRestore(s){dpX.save();dpX.setTransform(1,0,0,1,0,0);dpX.globalCompositeOperation='copy';dpX.drawImage(s.c,0,0);dpX.restore();DRW.strokes=s.strokes.slice()}
function dpTool(t){DRW.tool=t;document.querySelectorAll('#dpTools [data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('dpMove').classList.toggle('hidden',t!=='move');if(t==='move'){DRW.base=dpSnap();DRW.tf={x:0,y:0,s:1,r:0};$('dpScale').value=100;$('dpRotate').value=0}else DRW.base=null}
function dpOpen(){dpUseUI();$('drawPad').classList.remove('hidden');dpFit();dpCols();dpTool(DRW.tool==='move'?'pencil':DRW.tool);dpGuessUI();loadQD().catch(()=>{})}
function dpCols(){$('dpCols').innerHTML=DCOL.map(c=>`<button class="sw${DRW.col===c?' on':''}" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')+`<label class="sw" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative" title="Any colour"><input type="color" id="dpAny" style="opacity:0;width:100%;height:100%;position:absolute;inset:0"></label>`;
  const a=$('dpAny');if(a)a.oninput=e=>{DRW.col=e.target.value;dpCols()}}
function dpXY(e){const r=dpCv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*DRW.W,(e.clientY-r.top)/r.height*DRW.H]}
function dpStyle(g){const t=DRW.tool,sz=+DRW.size;g.lineCap='round';g.lineJoin='round';g.strokeStyle=g.fillStyle=DRW.col;g.lineWidth=t==='pencil'?Math.max(2,sz*.5):t==='marker'?sz*2.6:t==='brush'?sz*1.6:sz*3}
function dpLine(g,a,b){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
function dpComposite(){if(!DRW.cur)return;const s=DRW.cur;if(s.t==='marker'||s.t==='brush'){dpRestore({c:s.under,strokes:DRW.strokes});dpX.save();dpX.globalAlpha=s.t==='marker'?.55:.85;if(s.t==='brush')dpX.filter='blur(1.2px)';dpX.drawImage(dpTmp,0,0);dpX.restore()}}
function dpFill(x,y){const W=DRW.W,H=DRW.H,id=dpX.getImageData(0,0,W,H),d=id.data,i0=(Math.floor(y)*W+Math.floor(x))*4,R=d[i0],G=d[i0+1],B=d[i0+2],A=d[i0+3],n=parseInt(DRW.col.slice(1),16),cr=n>>16,cg=n>>8&255,cb=n&255;
  if(Math.abs(R-cr)+Math.abs(G-cg)+Math.abs(B-cb)<8&&A>250)return;const seen=new Uint8Array(W*H),st=[Math.floor(y)*W+Math.floor(x)],close=q=>Math.abs(d[q]-R)+Math.abs(d[q+1]-G)+Math.abs(d[q+2]-B)+Math.abs(d[q+3]-A)<90;
  while(st.length){const p=st.pop();if(seen[p])continue;seen[p]=1;const q=p*4;if(!close(q))continue;d[q]=cr;d[q+1]=cg;d[q+2]=cb;d[q+3]=255;const px=p%W,py=p/W|0;if(px>0)st.push(p-1);if(px<W-1)st.push(p+1);if(py>0)st.push(p-W);if(py<H-1)st.push(p+W)}
  // grow one pixel into the line so no white rim is left
  dpX.putImageData(id,0,0)}
function dpApplyTf(){if(!DRW.base)return;const T=DRW.tf;dpX.save();dpX.setTransform(1,0,0,1,0,0);dpX.clearRect(0,0,DRW.W,DRW.H);dpX.translate(DRW.W/2+T.x,DRW.H/2+T.y);dpX.rotate(T.r*PI/180);dpX.scale(T.s,T.s);dpX.drawImage(DRW.base.c,-DRW.W/2,-DRW.H/2);dpX.restore();
  const c=Math.cos(T.r*PI/180),sn=Math.sin(T.r*PI/180);DRW.strokes=DRW.base.strokes.map(s=>({...s,pts:s.pts.map(([x,y])=>{const dx=(x-DRW.W/2)*T.s,dy=(y-DRW.H/2)*T.s;return[DRW.W/2+T.x+dx*c-dy*sn,DRW.H/2+T.y+dx*sn+dy*c]})}))}
let dpDown=null;
dpCv.addEventListener('pointerdown',e=>{const p=dpXY(e);dpCv.setPointerCapture(e.pointerId);const t=DRW.tool;
  if(t==='move'){dpDown={p,x:DRW.tf.x,y:DRW.tf.y};return}
  dpPush();if(t==='fill'){dpFill(p[0],p[1]);dpGuessSoon();return}
  if(t==='eraser'){dpX.save();dpX.globalCompositeOperation='destination-out';dpStyle(dpX);dpLine(dpX,p,p);dpX.restore();DRW.cur={t,pts:[p]};return}
  DRW.cur={t,pts:[p],col:DRW.col,size:DRW.size};if(t==='marker'||t==='brush'){DRW.cur.under=dpSnap().c;dpT.clearRect(0,0,DRW.W,DRW.H);dpStyle(dpT);dpT.globalAlpha=1;dpLine(dpT,p,p);dpComposite()}else{dpStyle(dpX);dpLine(dpX,p,p)}});
dpCv.addEventListener('pointermove',e=>{const p=dpXY(e);if(dpDown&&DRW.tool==='move'){DRW.tf.x=dpDown.x+p[0]-dpDown.p[0];DRW.tf.y=dpDown.y+p[1]-dpDown.p[1];dpApplyTf();return}const s=DRW.cur;if(!s)return;const q=s.pts[s.pts.length-1];s.pts.push(p);
  if(s.t==='eraser'){dpX.save();dpX.globalCompositeOperation='destination-out';dpStyle(dpX);dpLine(dpX,q,p);dpX.restore();return}
  if(s.t==='marker'||s.t==='brush'){dpLine(dpT,q,p);dpComposite()}else dpLine(dpX,q,p)});
const dpEnd=()=>{if(dpDown){dpDown=null;return}const s=DRW.cur;if(!s)return;DRW.cur=null;if(s.t!=='eraser'){delete s.under;DRW.strokes.push(s)}else{/* erased lines no longer count for the guess */const r=+DRW.size*1.5;DRW.strokes=DRW.strokes.map(k=>({...k,pts:k.pts.filter(([x,y])=>!s.pts.some(([ex,ey])=>Math.hypot(x-ex,y-ey)<r))})).filter(k=>k.pts.length)}dpGuessSoon()};
dpCv.addEventListener('pointerup',dpEnd);dpCv.addEventListener('pointercancel',dpEnd);
$('dpTools').onclick=e=>{const b=e.target.closest('[data-t]');if(b)dpTool(b.dataset.t)};
$('dpCols').onclick=e=>{const b=e.target.closest('[data-c]');if(b){DRW.col=b.dataset.c;dpCols();if(DRW.tool==='eraser'||DRW.tool==='move')dpTool('pencil')}};
$('dpSize').oninput=e=>DRW.size=+e.target.value;
$('dpUndo').onclick=()=>{if(!DRW.hist.length)return;DRW.redo.push(dpSnap());dpRestore(DRW.hist.pop());dpGuessSoon()};
$('dpRedo').onclick=()=>{if(!DRW.redo.length)return;DRW.hist.push(dpSnap());dpRestore(DRW.redo.pop());dpGuessSoon()};
$('dpClear').onclick=()=>{dpPush();dpX.clearRect(0,0,DRW.W,DRW.H);DRW.strokes=[];DRW.guess=[];dpGuessUI()};
$('dpScale').oninput=e=>{DRW.tf.s=+e.target.value/100;dpApplyTf()};$('dpRotate').oninput=e=>{DRW.tf.r=+e.target.value;dpApplyTf()};
$('dpMoveDone').onclick=()=>{dpPush();DRW.hist[DRW.hist.length-1]=DRW.base;dpTool('pencil')};
$('dpClose').onclick=()=>$('drawPad').classList.add('hidden');
$('drawPill').onclick=dpOpen;
// ---- 🤖 what did I draw?
async function loadQD(){if(DRW.sess)return DRW.sess;await u2sess().catch(()=>{});if(!window.ort){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='lib/ort/ort.wasm.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
  ort.env.wasm.wasmPaths=new URL('lib/ort/',location.href).href;ort.env.wasm.numThreads=1;const u=new Uint8Array(await (await fetch('lib/quickdraw.wasm')).arrayBuffer());let o=9;const leb=()=>{let r=0,sh=0,b;do{b=u[o++];r+=(b&127)*2**sh;sh+=7}while(b&128);return r};const size=leb(),st=o,nl=leb();o+=nl;
  DRW.labels=await (await fetch('lib/quickdraw_labels.json')).json();return DRW.sess=await ort.InferenceSession.create(u.subarray(o,st+size),{executionProviders:['wasm']})}
let dpGT=null;function dpGuessSoon(){clearTimeout(dpGT);dpGT=setTimeout(dpGuess,350)}
async function dpGuess(){const S_=DRW.strokes.filter(s=>s.pts.length);if(!S_.length){DRW.guess=[];dpGuessUI();return}let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of S_)for(const[x,y]of s.pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  // the small guesser is unsure of line thickness and margins, so it looks at the drawing 6 ways and averages
  const R=112,cx=(x0+x1)/2,cy=(y0+y1)/2,ver=++DRW.gv;
  try{const s=await loadQD(),acc=new Float64Array(DRW.labels.length);const V=[[1.5,1.05],[1.5,1.2],[2.2,1.05],[2.2,1.2],[3,1.05],[3,1.2]];
    for(const [lw,mg] of V){const side=Math.max(x1-x0,y1-y0,20)*mg,c=document.createElement('canvas');c.width=c.height=R;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,R,R);g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';g.lineWidth=R*lw/28;
      for(const st of S_){g.beginPath();st.pts.forEach(([x,y],i)=>{const X=(x-cx)/side*R+R/2,Y=(y-cy)/side*R+R/2;i?g.lineTo(X,Y):g.moveTo(X,Y)});if(st.pts.length===1){const[x,y]=st.pts[0];g.lineTo((x-cx)/side*R+R/2+.1,(y-cy)/side*R+R/2)}g.stroke()}
      const c2=document.createElement('canvas');c2.width=c2.height=28;const g2=c2.getContext('2d',{willReadFrequently:true});g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,28,28);const d=g2.getImageData(0,0,28,28).data,X=new Float32Array(784);for(let i=0;i<784;i++)X[i]=d[i*4]/255;
      const out=await s.run({pixel_values:new ort.Tensor('float32',X,[1,1,28,28])}),L=out.logits.data,mx=Math.max(...L);let sum=0;const ex=Array.from(L,v=>{const e=Math.exp(v-mx);sum+=e;return e});ex.forEach((e,i)=>acc[i]+=e/sum/V.length)}
    if(ver!==DRW.gv)return;DRW.guess=Array.from(acc,(p,i)=>[i,p]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([i,p])=>({n:DRW.labels[i],p}))}catch(e){console.warn('qd',e);DRW.guess=[{n:'(the guesser could not start here)',p:0}]}dpGuessUI();dpAskAI(ver)}
// when the website AI is switched on, it looks at the coloured drawing too and usually knows better
async function dpAskAI(ver){if(DRW.aiOff||window.claude)return;clearTimeout(DRW.aiT);DRW.aiT=setTimeout(async()=>{if(ver!==DRW.gv)return;
  try{if(await CHROME_AI.ready()!=='available'){DRW.aiOff=true;return}const c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,384,384);g.drawImage(dpCv,0,0,384,384);
    const r=await CHROME_AI.ask('This is a child\'s drawing. What object is it? Give up to 3 short everyday English nouns, best first.',c,{type:'object',properties:{guesses:{type:'array',items:{type:'string'},maxItems:3}},required:['guesses']});
    if(ver!==DRW.gv||!r||!Array.isArray(r.guesses))return;const old=DRW.guess.slice();DRW.guess=r.guesses.slice(0,3).map((n,i)=>({n:String(n).toLowerCase(),p:.9-i*.2,ai:1}));
    for(const q of old)if(DRW.guess.length<4&&!DRW.guess.some(x=>x.n===q.n))DRW.guess.push(q);dpGuessUI()}catch(e){DRW.aiOff=true}},1200)}
function dpGuessUI(){const G=DRW.guess||[];$('dpGuess').innerHTML=G.length?'<div class="tiny">🤖 Looks like… tap one to make it neat ✨</div><div class="row">'+G.map((g,i)=>`<button class="mini wide${i?'':' on'}" data-g="${esc(g.n)}">${DGEMO[g.n]||'🏷️'} ${esc(g.n)} ${g.p?Math.round(g.p*100)+'%':''}</button>`).join('')+'</div>':'<span class="tiny">🤖 Start drawing: I will guess what it is.</span>'}
$('dpGuess').onclick=async e=>{const b=e.target.closest('[data-g]');if(!b)return;const n=b.dataset.g,em=DGEMO[n];DRW.name=n;
  if(!em){toast(`🏷️ Named it “${n}”`);return}try{const f=await emojiFile(em);dpPush();dpX.save();dpX.setTransform(1,0,0,1,0,0);dpX.clearRect(0,0,DRW.W,DRW.H);const k=Math.min(DRW.W*.8/f.img.width,DRW.H*.8/f.img.height);dpX.drawImage(f.img,(DRW.W-f.img.width*k)/2,(DRW.H-f.img.height*k)/2,f.img.width*k,f.img.height*k);dpX.restore();DRW.strokes=[];toast(`✨ Your ${n} is made neat! (↩️ Undo brings your drawing back)`)}catch(x){toast('⚠️ '+x.message)}};
// ---- use the drawing
async function dpExport(){const d=dpX.getImageData(0,0,DRW.W,DRW.H).data;let x0=DRW.W,y0=DRW.H,x1=-1,y1=-1;for(let y=0;y<DRW.H;y++)for(let x=0;x<DRW.W;x++)if(d[(y*DRW.W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}if(x1<0)return null;
  const o=document.createElement('canvas');o.width=x1-x0+9;o.height=y1-y0+9;o.getContext('2d').drawImage(dpCv,-x0+4,-y0+4);const blob=await new Promise(r=>o.toBlob(r,'image/png')),url=URL.createObjectURL(blob);return{blob,url,img:await loadImg(url),name:(DRW.guess[0]&&DRW.name)||DRW.name||'my drawing'}}
function dpUseUI(){const kit=S.mode==='kit';$('dpSlot').innerHTML='<option value="">🧩 Put it in a puppet slot…</option>'+(kit?KSLOTS:KSLOTS.slice(0,KBASE)).map(s=>`<option value="${s.k}">${esc(s.f)} › ${esc(s.n)}</option>`).join('')}
$('dpUse').onclick=async e=>{const b=e.target.closest('[data-u]');if(!b)return;const f=await dpExport();if(!f){toast('Draw something first ✏️');return}const u=b.dataset.u;
  if(u==='bg'){const id=BG.base+(++BG.n);BGF[id]={id,name:f.name,url:f.url,img:f.img,blob:f.blob,isBg:true};curScene().bg='u'+id;bgThumbs();renderBgScenes();autoSave(true);toast('🖼️ Your drawing is the background of this scene');}
  else if(u==='tray'){if(S.mode!=='kit')startKit();const fo={id:++K.uid,name:f.name+'.png',url:f.url,img:f.img,blob:f.blob};K.files.push(fo);(K.fmap||(K.fmap={}))[fo.id]=fo;renderTree();autoSave(true);toast('🗂️ Added to the Puppet folders (New files): tap it, then a slot')}
  else{if(!S.rig||S.mode!=='kit'){toast('To hold or place a prop, build and rig a character first');return}PR.where=u;await propAdd({file:f,name:f.name,em:'✏️'});if(S.step!==8)toast('🎒 Added as a prop (see 8 · Props)')}
  DRW.gallery.unshift(f.url)};
$('dpSlot').onchange=async e=>{const k=e.target.value;e.target.value='';if(!k)return;const f=await dpExport();if(!f){toast('Draw something first ✏️');return}if(S.mode!=='kit')startKit();
  const fo={id:++K.uid,name:f.name+'.png',url:f.url,img:f.img,blob:f.blob};K.files.push(fo);(K.fmap||(K.fmap={}))[fo.id]=fo;pushHist();const o=K.st[k];o.items.push({f:fo,name:fo.name,k:1});o.act=o.items.length-1;o.last=o.act;
  if(!o.manual){}kitChanged();autoSave(true);toast(`🧩 Your drawing is now the ${KS[k].n.toLowerCase()}. Close the pad to see it`)};
addEventListener('resize',()=>{if(!$('drawPad').classList.contains('hidden'))dpFit()});


/* ===== V8 studio layout wiring ===== */
function pillHTML(t){const m=String(t).match(/^(\d+)\s*·\s*(.+?)\s+(\S+)$/u);return m?`<span class="ri">${m[3]}</span><span>${m[2]}</span><span class="rn">${m[1]}</span>`:`<span class="ri">${t.split(' ')[0]}</span><span>${t.split(' ').slice(1).join(' ')}</span>`}
(function studio(){
  document.body.classList.add('studio');const rail=$('rail'),nav=document.querySelector('header nav.steps');
  nav.querySelectorAll('.pill').forEach(p=>p.innerHTML=pillHTML(p.textContent.trim()));rail.appendChild(nav);
  rail.insertAdjacentHTML('beforeend','<hr><button class="rbtn" id="railLib" title="Show or hide the puppet folders"><span class="ri">🗂️</span><span>Folders</span></button>');
  $('railLib').onclick=()=>{const show=$('main').classList.contains('nolib');setLib(show);if(show&&document.body.classList.contains('mob'))document.body.classList.remove('sideOpen');syncRail()};
  // timeline dock: the movie controls and the frames
  const card=$('frames').closest('.card'),dock=$('dock');dock.appendChild(card);
  const bar=document.createElement('div');bar.className='dockbar';const first=card.querySelector('.row');bar.appendChild(first);
  bar.appendChild(card.querySelector('.fctl'));bar.insertAdjacentHTML('beforeend','<span class="finfo" id="finfo">Frame –</span>');bar.appendChild(card.querySelector('.speed'));bar.appendChild($('movieBtn'));
  bar.insertAdjacentHTML('beforeend','<div class="dsize" role="group" aria-label="Timeline size"><button data-z="56" title="Small frames">S</button><button data-z="84" title="Medium frames">M</button><button data-z="124" title="Big frames">L</button></div>');
  card.insertBefore(bar,$('frames'));
  const setZ=z=>{document.body.style.setProperty('--fw',z+'px');bar.querySelectorAll('[data-z]').forEach(b=>b.classList.toggle('on',+b.dataset.z===z));try{localStorage.setItem('wb_fw',z)}catch(e){}};
  bar.querySelector('.dsize').onclick=e=>{const b=e.target.closest('[data-z]');if(b&&b.dataset.z){setZ(+b.dataset.z);renderKeys()}};
  let z=84;try{z=+localStorage.getItem('wb_fw')||(innerWidth<600?56:innerWidth<1100&&innerHeight>innerWidth?110:84)}catch(e){}setZ(z);
  // keep the stage and panels sized around the dock and header
  const hdr=document.querySelector('header'),ro=new ResizeObserver(()=>{document.body.style.setProperty('--dockH',(document.body.classList.contains('hasdock')?dock.offsetHeight:0)+'px');document.body.style.setProperty('--hdrH',hdr.offsetHeight+'px')});ro.observe(dock);ro.observe(hdr);
})();
function syncRail(){const r=$('railLib');if(r){const kit=$('main').classList.contains('kit');r.classList.toggle('hidden',!kit);r.classList.toggle('on',kit&&!$('main').classList.contains('nolib'))}}
function finfoUpd(){const e=$('finfo');if(!e)return;const N=Math.max(chN(),S.keys.length),f=Math.max(0,S.fi);e.textContent=S.keys.length?`Frame ${f+1} / ${N} · ${(f/S.fps).toFixed(1)} s`:'No frames yet'}


/* ===== V8 big-stage mode wiring ===== */
(function bigStage(){
  const B=document.body,ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}};
  const side=$('side'),tree=$('tree'),rail=$('rail');
  side.insertAdjacentHTML('afterbegin','<div class="pbar"><button id="sidePinB" title="Keep the options open beside the stage">📌 Pin</button><button id="sideX" title="Hide the options">✕ Hide</button></div>');
  tree.querySelector('h2').insertAdjacentHTML('afterend','<div class="pbar"><button id="treePinB" title="Keep the folders open beside the stage">📌 Pin</button></div>');
  rail.insertAdjacentHTML('afterbegin','<button class="rbtn" id="railMiniB" title="Make the section buttons smaller"><span class="ri">◀</span><span>Smaller</span></button>');
  const fit=()=>{const m=innerWidth<=900||(innerWidth<=1100&&innerHeight>innerWidth);B.classList.add('float');B.classList.toggle('mob',m);document.body.style.setProperty('--hdrH',document.querySelector('header').offsetHeight+'px')};fit();addEventListener('resize',fit);
  const pin=(k,on)=>{B.classList.toggle(k,on);ls('wb_'+k,on?1:0);$(k+'B').classList.toggle('on',on);$(k+'B').textContent=on?'📌 Pinned':'📌 Pin'};
  pin('sidePin',ls('wb_sidePin')==='1');pin('treePin',ls('wb_treePin')==='1');
  const mini=on=>{B.classList.toggle('railMini',on);ls('wb_railMini',on?1:0);$('railMiniB').innerHTML=on?'<span class="ri">▶</span>':'<span class="ri">◀</span><span>Smaller</span>'};mini(ls('wb_railMini')==='1');
  $('railMiniB').onclick=()=>mini(!B.classList.contains('railMini'));
  $('sidePinB').onclick=()=>pin('sidePin',!B.classList.contains('sidePin'));
  $('treePinB').onclick=()=>pin('treePin',!B.classList.contains('treePin'));
  window.sideShow=on=>{B.classList.toggle('sideOpen',on);if(on&&B.classList.contains('mob')&&$('main').classList.contains('kit')&&!$('main').classList.contains('nolib')){setLib(false);syncRail()}};
  $('sideX').onclick=()=>sideShow(false);$('sideTab').onclick=()=>sideShow(true);
  rail.addEventListener('click',e=>{if(e.target.closest('.pill[data-step]'))setTimeout(()=>{sideShow(true);side.scrollTop=0},0)});
  // working on the stage hides the floating panels; picking a part brings the options back
  let downSel=null;
  cv.addEventListener('pointerdown',()=>{downSel=S.mode==='kit'?K.sel:null;if(!B.classList.contains('float'))return;if(!B.classList.contains('sidePin'))sideShow(false);if(!B.classList.contains('treePin')&&$('main').classList.contains('kit')&&!$('main').classList.contains('nolib')&&S.step>=2)setLib(false),syncRail()});
  addEventListener('pointerup',e=>{if(e.target!==cv||!B.classList.contains('float'))return;if(S.mode==='kit'&&(S.step===2||S.step===3)&&K.sel)sideShow(true)});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&B.classList.contains('sideOpen'))sideShow(false)});
  // timeline can fold down to just its buttons
  const bar=$('dock').querySelector('.dsize');bar.insertAdjacentHTML('beforeend','<button id="dockFold" title="Fold the timeline">▾</button>');
  const fold=on=>{$('dock').classList.toggle('mini',on);$('dockFold').textContent=on?'▴':'▾';ls('wb_dockMini',on?1:0)};fold(ls('wb_dockMini')==='1');
  $('dockFold').onclick=e=>{e.stopPropagation();fold(!$('dock').classList.contains('mini'))};
  // building steps (1–3): both panels stay open beside the stage; from Animate on they float and tuck away
  window.stepDock=n=>{const build=n<=3&&!B.classList.contains('mob');
    B.classList.toggle('sidePin',build||ls('wb_sidePin')==='1');B.classList.toggle('treePin',build||ls('wb_treePin')==='1');
    $('sidePinB').style.display=$('treePinB').style.display=build?'none':'';if(build)sideShow(true)};
  stepDock(S.step||1);addEventListener('resize',()=>stepDock(S.step||1));
  sideShow(true);
})();

/* ================= V7: several characters on one stage, scenes with their own backgrounds =================
   Each character keeps its own kit (K, KSLOTS, KS) and its own frames/pose (fields in CHF). The one being edited
   lives in the usual globals; the others are swapped in just to draw them. */
const CHE=['🧒','👧','🧔','🐶','🐱','🤖','👵','🦸'],CHMAX=4;
const CHF=['pose','keys','fi','face','chatter','joints','rig','hair','keyIdx','thumbQ','thumbFor','sideR','sideL','groundY','src','mode'];
const KBASE_SLOTS=KSLOTS.slice(0,KBASE).map(x=>({...x}));
var CH={list:[],cur:0,seq:1,other:false,N:0,gi:0,fiA:-1,thumbDirty:false};
function chNew(name,emo){return{name,emo,K:null,KSLOTS:null,KS:null,s:{},place:{x:0,s:1,auto:true},z:0,step:2}}
CH.list.push(Object.assign(chNew('Buddy 1',CHE[0]),{K,KSLOTS,KS}));
function chA(){return CH.list[CH.cur]}
function chSave(c){c.K=K;c.KSLOTS=KSLOTS;c.KS=KS;for(const f of CHF)c.s[f]=S[f];c.step=S.step}
function chLoad(c){K=c.K;KSLOTS=c.KSLOTS;KS=c.KS;for(const f of CHF)S[f]=c.s[f]}
function withChar(c,fn){const a=chA();if(c===a)return fn();const st=S.step;chSave(a);chLoad(c);CH.other=true;try{return fn()}finally{CH.other=false;for(const f of CHF)c.s[f]=S[f];chLoad(a);S.step=st}}
function chFresh(c,uidBase){c.K={files:[],st:{},joints:null,pick:null,sel:null,pivots:false,target:null,say:null,uid:uidBase,open:{},jman:false};
  c.KSLOTS=KBASE_SLOTS.map(x=>({...x}));c.KS={};c.KSLOTS.forEach(x=>c.KS[x.k]=x);
  c.s={pose:newPose(),keys:[],fi:-1,face:'none',chatter:false,joints:null,rig:null,hair:{a:0,v:0,ph:null},keyIdx:0,thumbQ:[],thumbFor:null,sideR:'R',sideL:'L',groundY:null,src:null,mode:'kit'}}
function FM(id){return BGF[id]||PF[id]||K.fmap&&K.fmap[id]||(CH.list.find(c=>c.K&&c.K.fmap&&c.K.fmap[id])||{K:{fmap:{}}}).K.fmap[id]||K.files.find(f=>f.id===id)}
function chN(){return Math.max(0,...CH.list.map(c=>(c===chA()?S.keys:c.s.keys||[]).length))}
function chTick(t){CH.N=chN();CH.fiA=S.fi;CH.gt=S.play==='frames'&&CH.N?(Math.max(0,(t-S.t0)*S.fps))%CH.N:Math.max(0,S.fi);CH.gi=S.play==='frames'&&CH.N?Math.floor(Math.max(0,(t-S.t0)*S.fps))%CH.N:Math.max(0,S.fi)}
function chPlace(c){const p=c.place||{x:0,s:1};ctx.translate(LW/2+p.x,GROUND);ctx.scale(p.s,p.s);ctx.translate(-LW/2,-GROUND)}
// draw the other characters that stand behind (side<0) or in front of (side>0) the one being edited
function chDrawOthers(t,side){if(CH.list.length<2||S.mode!=='kit')return;const a=chA(),za=a.z||0,ia=CH.cur;
  const ord=CH.list.map((c,i)=>i).filter(i=>i!==ia).sort((i,j)=>(CH.list[i].z||0)-(CH.list[j].z||0)||i-j);
  for(const i of ord){const c=CH.list[i],behind=(c.z||0)<za||((c.z||0)===za&&i<ia);if(behind!==(side<0))continue;chDrawOne(c,t)}}
function chDrawOne(c,t){withChar(c,()=>{if(!S.rig&&K.joints&&(K.st.torso.items.length||K.st.head.items.length)){try{buildKitRig()}catch(e){return}}if(!S.rig||!S.rig.kit)return;
  let P,fr=null;if(S.play==='frames'&&S.keys.length)P=currentPose(t);else if(S.keys.length){fr=S.keys[Math.min(Math.max(CH.fiA,0),S.keys.length-1)];P=fr.pose}else P=S.pose||newPose();
  ctx.save();chPlace(c);const f=fk(P);camNote(c,P);if(!CH.noEll){ctx.fillStyle='rgba(43,35,64,.15)';ctx.beginPath();ctx.ellipse(f.jp.hip[0],(S.groundY||GROUND)+6,260*.33,12,0,0,2*PI);ctx.fill()}
  try{drawScene(P,fr,t)}finally{ctx.restore()}})}
// thumbnails for the other rows, one per frame drawn
function chThumbOther(t){const c=CH.list.find(c=>c!==chA()&&c.s.thumbQ&&c.s.thumbQ.length&&c.s.rig);if(!c)return false;
  withChar(c,()=>{const i=S.thumbQ.shift(),fr=S.keys[i];if(fr){ctx.setTransform(dpr,0,0,dpr,-S.cam*dpr,0);drawBG(i);drawScene(fr.pose,fr,t);fr.img=thumb();CH.thumbDirty=true}});return true}
function chSpread(){const n=CH.list.length,sc=n<=1?1:n===2?.85:n===3?.72:.62,gap=LW*.66/n;
  CH.list.forEach((c,i)=>{if(c.place.auto===false)return;c.place.s=sc;c.place.x=n<=1?0:Math.round((i-(n-1)/2)*gap)})}
function renderChars(){const bar=$('charBar'),show=S.mode==='kit'&&S.step>=2;bar.classList.toggle('hidden',!show);
  bar.innerHTML=CH.list.map((c,i)=>`<button class="ctab${i===CH.cur?' on':''}" data-c="${i}" title="Work on ${esc(c.name)}"><span class="ce">${esc(c.emo)}</span>${esc(c.name)}${CH.list.length>1?`<span class="cx${CH.delI===i&&Date.now()-chDelArm<3000?' arm':''}" data-delc="${i}" role="button" title="Remove ${esc(c.name)}" aria-label="Remove ${esc(c.name)}">${CH.delI===i&&Date.now()-chDelArm<3000?'Remove?':'✕'}</span>`:''}</button>`).join('')+(CH.list.length<CHMAX?'<button class="ctab add" data-add="1" title="Add another character (up to 4)">➕</button>':'');
  const c=chA();$('chEmoNow').textContent=c.emo;if(document.activeElement!==$('chName'))$('chName').value=c.name;
  $('chEmos').innerHTML=CHE.map(e=>`<button class="mini${e===c.emo?' on':''}" data-e="${e}" style="font-size:20px">${e}</button>`).join('');
  $('chX').max=Math.round(LW/2);$('chX').min=-Math.round(LW/2);$('chX').value=Math.round(c.place.x);$('chS').value=Math.round(c.place.s*100);
  $('chDel').disabled=CH.list.length<2;$('chAdd2').disabled=CH.list.length>=CHMAX;$('chCard').querySelectorAll('.speed,#chFront,#chBack').forEach(e=>e.classList.toggle('hidden',CH.list.length<2))}
function chUI(){try{renderTree();updateSel();renderAnat();if(S.step===3)renderRig();renderTV();renderHV();renderM3()}catch(e){}syncHist();renderChars();renderKeys();syncUI()}
function chSwitch(i,frame){if(i===CH.cur||!CH.list[i])return;stopPlay();const fiNow=frame!=null?frame:S.fi;chSave(chA());CH.cur=i;const c=chA();chLoad(c);
  goStep(Math.max(2,Math.min(8,c.step||2)));if(S.step>=4&&S.keys.length)selectFrame(Math.min(Math.max(fiNow,0),S.keys.length-1));chUI();toast(`${c.emo} Now working on ${c.name}`)}
function chAdd(){if(CH.list.length>=CHMAX){toast('Up to 4 characters in one scene');return}if(S.mode!=='kit'){toast('Build your first character from parts first');return}stopPlay();
  chSave(chA());const c=chNew('Buddy '+(CH.list.length+1),CHE.find(e=>!CH.list.some(x=>x.emo===e))||'🙂');chFresh(c,(CH.seq++)*1000000);
  const z=Math.max(...CH.list.map(x=>x.z||0));c.z=z+1;CH.list.push(c);CH.cur=CH.list.length-1;chLoad(c);chSpread();startKit();chUI();
  toast(`${c.emo} ${c.name} added! Put this character's pictures in the 🗂️ Puppet folders`)}
let chDelArm=0;function chDel(i){if(i==null)i=CH.cur;if(CH.list.length<2||!CH.list[i])return;
  if(CH.delI!==i||Date.now()-chDelArm>3000){CH.delI=i;chDelArm=Date.now();renderChars();toast('Tap ✕ again to remove '+CH.list[i].name);setTimeout(renderChars,3100);return}
  stopPlay();CH.delI=null;chSave(chA());const gone=CH.list[i],keep=chA();CH.list.splice(i,1);S.vfx=(S.vfx||[]).filter(e=>e.on!==i).map(e=>e.on>i?{...e,on:e.on-1}:e);CH.cur=Math.max(0,CH.list.indexOf(keep));if(gone===keep)CH.cur=Math.min(i,CH.list.length-1);
  chLoad(chA());goStep(Math.max(2,Math.min(4,chA().step||2)));chSpread();chUI();autoSave(true);toast(`🗑️ ${gone.name} removed`)}
$('charBar').onclick=e=>{const d=e.target.closest('[data-delc]');if(d){e.stopPropagation();chDel(+d.dataset.delc);return}const b=e.target.closest('.ctab');if(!b)return;if(b.dataset.add)chAdd();else chSwitch(+b.dataset.c)};
$('chAdd2').onclick=chAdd;$('chDel').onclick=()=>chDel(CH.cur);
$('chName').oninput=e=>{chA().name=e.target.value.trim()||'Buddy';renderChars();renderKeys()};
$('chEmos').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;chA().emo=b.dataset.e;renderChars();renderKeys()};
$('chX').oninput=e=>{const p=chA().place;p.x=+e.target.value;p.auto=false};
$('chS').oninput=e=>{const p=chA().place;p.s=+e.target.value/100;p.auto=false};
$('chFront').onclick=()=>{chA().z=Math.max(...CH.list.map(c=>c.z||0))+1;toast('⬆️ In front')};
$('chBack').onclick=()=>{chA().z=Math.min(...CH.list.map(c=>c.z||0))-1;toast('⬇️ Behind')};
// timeline rows: a scenes row, then one row of frames per character; columns line up in time
const SCOL=['#9B5DE5','#00BBF9','#F15BB5','#00C49A','#FF8C42','#5B7CFA'];
function renderRows(el){const N=Math.max(1,chN());
  const scn=S.bgs.map((b,k)=>({...b,k})),cells=[];for(let g=0;g<N;g++){let k=0;scn.forEach(b=>{if(b.at<=g)k=b.k});const start=scn.some(b=>b.at===g);cells.push(`<div class="scell${start?'':' cont'}" data-g="${g}" style="background:${SCOL[k%SCOL.length]}">${start?'🖼️ Scene '+(k+1):''}</div>`)}
  const fi=Math.max(0,S.fi),rul=[];for(let g=0;g<N;g++){const sec=g%S.fps===0;rul.push(`<div class="scell rul${sec?' sec':''}${g===fi?' cur':''}" data-g="${g}">${sec?(g/S.fps)+'s':g%5===4?g+1:''}</div>`)}
  let h=`<div class="trow scn"><span class="tlab" title="Time">⏱️</span>${rul.join('')}</div><div class="trow scn"><span class="tlab" title="Scenes">🎬</span>${cells.join('')}</div>`;
  if(S.vfx&&S.vfx.length){const vc=[];for(let g=0;g<N;g++){const es=S.vfx.filter(e=>g>=e.at&&g<e.at+e.len),st=es.find(e=>e.at===g);vc.push(`<div class="scell${st?'':' cont'}" data-g="${g}" style="background:${es.length?'#F15BB5':'transparent'}">${st?VFXDEF[st.type].e+' '+esc(VFXDEF[st.type].n):''}</div>`)}h+=`<div class="trow scn"><span class="tlab" title="Effects">✨</span>${vc.join('')}</div>`}
  CH.list.forEach((c,ci)=>{const ks=ci===CH.cur?S.keys:c.s.keys||[],on=ci===CH.cur;
    h+=`<div class="trow${on?' on':''}"><button class="tlab" data-c="${ci}" title="${esc(c.name)}">${esc(c.emo)}</button>${ks.length?ks.map((k,i)=>`<div class="frame${on&&i===S.fi?' cur':''}" data-c="${ci}" data-i="${i}">${k.img?`<img alt="" src="${k.img}">`:''}<span class="n">${i+1}</span></div>`).join(''):`<span class="empty">${esc(c.name)}: no frames yet</span>`}</div>`});
  el.innerHTML=h;const cur=el.querySelector('.trow.on .frame.cur');if(cur)el.scrollLeft=cur.offsetLeft-el.clientWidth/2+40}
// ---- scenes: from a frame on, a background (built-in place or an uploaded picture)
var BGF={},BG={base:900000000,n:0};
function bgAt(g){let e=S.bgs[0];for(const b of S.bgs)if(b.at<=g)e=b;return e}
function curScene(){return bgAt(Math.max(0,S.fi))}
function drawBG(g){const e=bgAt(g!=null?g:(CH.gi||0))||{bg:S.bg},k=String(e.bg||'park');
  if(k.startsWith('c:')){ctx.fillStyle=k.slice(2);ctx.fillRect(BGX.ox,Math.min(0,BGX.oy),1000*BGX.s,Math.max(LH,700*BGX.s)+10);return}
  if(k[0]==='u'){const f=BGF[+k.slice(1)];if(f&&f.img){const im=f.img,X=BGX.ox,W=1000*BGX.s,Y=0,H=LH,iw=im.width,ih=im.height;
      const cover=()=>{const sc=Math.max(W/iw,H/ih);ctx.drawImage(im,X+(W-iw*sc)/2,Y+(H-ih*sc)/2,iw*sc,ih*sc)};
      if(e.fit==='fit'){ctx.save();ctx.filter='blur(22px) brightness(.85)';cover();ctx.restore();const sc=Math.min(W/iw,H/ih);ctx.drawImage(im,X+(W-iw*sc)/2,Y+(H-ih*sc)/2,iw*sc,ih*sc)}else cover();return}}
  ctx.drawImage(bgImg(k[0]==='u'?'park':k),BGX.ox,BGX.oy,1000*BGX.s,700*BGX.s)}
function bgThumbs(){S.thumbQ=S.keys.map((_,i)=>i);CH.list.forEach(c=>{if(c!==chA()&&c.s.keys)c.s.thumbQ=c.s.keys.map((_,i)=>i)})}
function renderBgScenes(){const cs=curScene(),name=b=>{const k=String(b.bg);if(k.startsWith('c:'))return`<span style="display:inline-block;width:40px;height:24px;border-radius:5px;border:2px solid var(--ink);background:${esc(k.slice(2))}"></span>`;if(k[0]==='u'){const f=BGF[+k.slice(1)];return f?`<img alt="" src="${f.url}">`:'🖼️'}const pl=PLACES.find(p=>p[0]===k);return pl?esc(pl[1])+' '+esc(pl[2]):esc(k)};
  $('bgScenes').innerHTML=S.bgs.map((b,i)=>`<div class="bgchip${b===cs?' on':''}" data-i="${i}" title="Go to frame ${b.at+1}"><span style="width:12px;height:12px;border-radius:50%;background:${SCOL[i%SCOL.length]}"></span>Scene ${i+1} · frame ${b.at+1} ${name(b)}${i?`<button class="x" data-x="${i}" aria-label="Remove scene ${i+1}">✕</button>`:''}</div>`).join('');
  $('bgUps').innerHTML=Object.values(BGF).map(f=>`<span class="bgup"><img class="bgthumb${cs.bg==='u'+f.id?' on':''}" data-u="${f.id}" alt="${esc(f.name)}" title="Use ${esc(f.name)} for this scene" src="${f.url}"><button class="x" data-delu="${f.id}" title="Delete this background picture" aria-label="Delete background picture">✕</button></span>`).join('');
  $('bgFitBtn').innerHTML=`<span class="e">↔️</span>${cs.fit==='fit'?'Fit (whole picture)':'Fill (no gaps)'}`;$('bgFitBtn').disabled=String(cs.bg)[0]!=='u'}
$('bgScenes').onclick=e=>{const x=e.target.closest('[data-x]');if(x){S.bgs.splice(+x.dataset.x,1);bgThumbs();renderBgScenes();renderKeys();return}const c=e.target.closest('.bgchip');if(!c)return;const b=S.bgs[+c.dataset.i];if(S.keys.length)selectFrame(Math.min(b.at,S.keys.length-1));renderBgScenes()};
$('bgUps').onclick=e=>{const d=e.target.closest('[data-delu]');if(d){const id=+d.dataset.delu,key='u'+id;delete BGF[id];S.bgs.forEach(b=>{if(b.bg===key)b.bg='plain'});S.bg=S.bgs[0].bg;bgThumbs();renderBgScenes();syncUI();autoSave(true);toast('🗑️ Background picture deleted');return}const u=e.target.closest('[data-u]');if(!u)return;curScene().bg='u'+u.dataset.u;S.bg=S.bgs[0].bg;bgThumbs();renderBgScenes();syncUI()};
$('bgAddBtn').onclick=()=>{const at=Math.max(0,S.fi);if(S.bgs.some(b=>b.at===at)){toast('A scene already starts at frame '+(at+1)+'. Pick another frame first');return}const now=curScene();S.bgs.push({at,bg:now.bg,fit:now.fit||'fill'});S.bgs.sort((a,b)=>a.at-b.at);renderBgScenes();renderKeys();toast(`➕ Scene ${S.bgs.findIndex(b=>b.at===at)+1} starts at frame ${at+1}: now pick its background`)};
$('bgColor').oninput=e=>{curScene().bg='c:'+e.target.value;S.bg=S.bgs[0].bg;renderBgScenes();syncUI()};$('bgColor').onchange=()=>{bgThumbs();autoSave(true)};
$('bgFitBtn').onclick=()=>{const c=curScene();c.fit=c.fit==='fit'?'fill':'fit';bgThumbs();renderBgScenes()};
$('bgUpBtn').onclick=()=>$('bgFile').click();
$('bgFile').onchange=async e=>{const fl=[...e.target.files].filter(f=>f.type.startsWith('image/'));e.target.value='';let last=null;
  for(const file of fl){const url=URL.createObjectURL(file);let img;try{img=await loadImg(url)}catch(x){continue}const id=BG.base+(++BG.n);BGF[id]={id,name:file.name,url,img,blob:file,isBg:true};last=id}
  if(last==null){toast('That is not a picture 🙈');return}curScene().bg='u'+last;bgThumbs();renderBgScenes();syncUI();autoSave(true);toast('🖼️ Background added to scene '+(S.bgs.indexOf(curScene())+1))};
// open a saved project with several characters
function chLoadAll(p,fm){const me=chA();me.place={x:0,s:1,auto:true};me.z=0;CH.seq=1;
  if(!p.chars||!p.chars.length)return;const ci=Math.min(p.cur||0,p.chars.length-1),A=p.chars[ci];Object.assign(me,{name:A.name||'Buddy 1',emo:A.emo||CHE[0],place:A.place||me.place,z:A.z||0,step:A.step||2});
  if(p.chars.length<2)return;chSave(me);const L=[];
  p.chars.forEach((d,i)=>{if(i===ci){L.push(me);return}const c=chNew(d.name||'Buddy',d.emo||CHE[i]);c.place=d.place||{x:0,s:1,auto:true};c.z=d.z||0;c.step=Math.min(4,Math.max(2,d.step||2));chFresh(c,d.uid||0);
    chLoad(c);kitReset();K.snap=true;K.fmap=fm;K.uid=d.uid||0;try{restoreK(d.kit)}catch(e){console.warn('char',e)}S.keys=(d.keys||[]).map(k=>({...k,img:''}));S.fi=S.keys.length?0:-1;S.thumbQ=S.keys.map((_,i)=>i);if(d.pose)S.pose=clonePose(d.pose);
    for(const f of CHF)c.s[f]=S[f];chLoad(me);L.push(c)});
  CH.list=L;CH.cur=ci;CH.seq=1+Math.max(0,...p.chars.map(d=>Math.floor((d.uid||0)/1e6)))}
/* ================= 3D model (.glb) from a free open-source generator (Microsoft TRELLIS, MIT; StdGEN for anime) =================
   One real model of the user's own character: it turns all the way round with no picture swapping. */
const M3={prog:null,ol:null,models:new Map()};
const TRELLIS_URL='https://huggingface.co/spaces/trellis-community/TRELLIS';
function m3prog(){if(M3.prog)return true;if(!g3init())return false;const gl=G3.gl;
  const vs=`attribute vec3 p;attribute vec3 n;attribute vec2 uv;attribute vec4 col;uniform mat4 R;uniform vec2 sc;uniform vec2 of;uniform float W,H,ol;varying vec2 v;varying float li;varying vec4 vc;
    void main(){vec3 q=p+n*ol;vec4 w=R*vec4(q,1.0);vec3 nw=normalize((R*vec4(n,0.0)).xyz);float x=of.x+w.x*sc.x,y=of.y-w.y*sc.y;
      gl_Position=vec4(x/W*2.0-1.0,1.0-y/H*2.0,clamp(-w.z*0.5,-1.0,1.0)*0.999,1.0);v=uv;vc=col;li=0.78+0.22*max(0.0,dot(nw,normalize(vec3(-0.35,0.45,0.82))));}`;
  const fs=`precision mediump float;uniform sampler2D t;uniform vec4 base;uniform float ink,hasT,al,hasC;varying vec2 v;varying float li;varying vec4 vc;
    void main(){if(ink>0.5){gl_FragColor=vec4(0.13,0.11,0.17,1.0)*al;return;}vec4 c=hasT>0.5?texture2D(t,v)*base:base;if(hasC>0.5){vec4 tc=hasT>0.5?texture2D(t,v):vec4(0.0);c=vec4(mix(vc.rgb,tc.rgb,vc.a*tc.a),1.0);}float q=li>0.93?1.0:li>0.84?0.93:0.85;gl_FragColor=vec4(c.rgb*q,1.0)*al;}`;
  const sh=(ty,src)=>{const o=gl.createShader(ty);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);M3.prog=pr;M3.L={};
  for(const k of ['R','sc','of','W','H','ol','t','base','ink','hasT','al','hasC'])M3.L[k]=gl.getUniformLocation(pr,k);for(const k of ['p','n','uv','col'])M3.L[k]=gl.getAttribLocation(pr,k);return true}
// read a .glb: meshes, node transforms, base colour textures
async function parseGLB(buf){const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('not a .glb');let off=12,json=null,bin=null;
  while(off<buf.byteLength){const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true);if(type===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,off+8,len)));else if(type===0x004E4942)bin=buf.slice(off+8,off+8+len);off+=8+len}
  const G=json,CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=i=>{const a=G.accessors[i],bv=G.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],stride=bv.byteStride||0,bo=(bv.byteOffset||0)+(a.byteOffset||0),out=new Float32Array(a.count*n);
    const el=T.BYTES_PER_ELEMENT;if(!stride||stride===n*el){const src=new T(bin,bo,a.count*n);for(let k=0;k<src.length;k++)out[k]=src[k]}else{for(let c=0;c<a.count;c++){const src=new T(bin,bo+c*stride,n);for(let k=0;k<n;k++)out[c*n+k]=src[k]}}
    if(a.normalized&&T!==Float32Array){const mx=T===Uint8Array?255:T===Uint16Array?65535:T===Int8Array?127:32767;for(let k=0;k<out.length;k++)out[k]/=mx}return out};
  const idxAcc=i=>{const a=G.accessors[i],bv=G.bufferViews[a.bufferView],T=CT[a.componentType],src=new T(bin,(bv.byteOffset||0)+(a.byteOffset||0),a.count);return Uint32Array.from(src)};
  const imgs={};const texImg=async ti=>{if(ti==null)return null;const tx=G.textures[ti],si=tx.source;if(imgs[si])return imgs[si];const im=G.images[si];if(im.bufferView==null)return null;
    const bv=G.bufferViews[im.bufferView],blob=new Blob([new Uint8Array(bin,bv.byteOffset||0,bv.byteLength)],{type:im.mimeType||'image/png'});return imgs[si]=await loadImg(URL.createObjectURL(blob))};
  const mul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
  const trs=nd=>{if(nd.matrix)return nd.matrix.slice();const t=nd.translation||[0,0,0],q=nd.rotation||[0,0,0,1],s=nd.scale||[1,1,1],[x,y,z,w]=q;
    return[(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,t[0],t[1],t[2],1]};
  const prims=[];const visit=async(ni,P)=>{const nd=G.nodes[ni],Mx=mul(P,trs(nd));if(nd.mesh!=null){for(const pr of G.meshes[nd.mesh].primitives){if(pr.mode!=null&&pr.mode!==4)continue;
        const pos=acc(pr.attributes.POSITION),nv=pos.length/3,nor=pr.attributes.NORMAL!=null?acc(pr.attributes.NORMAL):null,uv=pr.attributes.TEXCOORD_0!=null?acc(pr.attributes.TEXCOORD_0):new Float32Array(nv*2),col=pr.attributes.COLOR_0!=null?acc(pr.attributes.COLOR_0):null;
        const P2=new Float32Array(nv*3);for(let k=0;k<nv;k++){const x=pos[k*3],y=pos[k*3+1],z=pos[k*3+2];P2[k*3]=Mx[0]*x+Mx[4]*y+Mx[8]*z+Mx[12];P2[k*3+1]=Mx[1]*x+Mx[5]*y+Mx[9]*z+Mx[13];P2[k*3+2]=Mx[2]*x+Mx[6]*y+Mx[10]*z+Mx[14]}
        const I=pr.indices!=null?idxAcc(pr.indices):Uint32Array.from({length:nv},(_,k)=>k);const mat=pr.material!=null?G.materials[pr.material]:{},pbr=mat.pbrMetallicRoughness||{};
        prims.push({P:P2,N:nor,UV:uv,I,col,mix:mat.name==='wb-mix'&&col&&col.length===nv*4,base:pbr.baseColorFactor||[1,1,1,1],img:await texImg(pbr.baseColorTexture?pbr.baseColorTexture.index:null)})}}
      for(const c of nd.children||[])await visit(c,Mx)};
  const I4=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],sc=G.scenes?G.scenes[G.scene||0]:{nodes:G.nodes.map((_,i)=>i)};for(const ni of sc.nodes)await visit(ni,I4);
  // normals (smooth) where missing; centre + size
  let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const q of prims)for(let k=0;k<q.P.length;k+=3)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],q.P[k+a]);mx[a]=Math.max(mx[a],q.P[k+a])}
  for(const q of prims){if(q.N&&q.N.length===q.P.length)continue;const N=new Float32Array(q.P.length);for(let t=0;t<q.I.length;t+=3){const a=q.I[t]*3,b=q.I[t+1]*3,c=q.I[t+2]*3,ux=q.P[b]-q.P[a],uy=q.P[b+1]-q.P[a+1],uz=q.P[b+2]-q.P[a+2],vx=q.P[c]-q.P[a],vy=q.P[c+1]-q.P[a+1],vz=q.P[c+2]-q.P[a+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of [a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz}}for(let k=0;k<N.length;k+=3){const l=Math.hypot(N[k],N[k+1],N[k+2])||1;N[k]/=l;N[k+1]/=l;N[k+2]/=l}q.N=N}
  return{prims,mn,mx,c:[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2],h:mx[1]-mn[1]||1}}
async function getModel(f){let m=M3.models.get(f.id);if(m)return m.ready?m:null;m={ready:false};M3.models.set(f.id,m);
  try{const buf=await (await fileBlob(f)).arrayBuffer(),g=await parseGLB(buf);Object.assign(m,g);m.ready=true;m.f=f}catch(e){console.warn('glb',e);m.err=String(e);toast('Could not read that 3D model: '+(e.message||e))}return m.ready?m:null}
function m3upload(m){const gl=G3.gl;if(m.up)return;for(const q of m.prims){q.bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.bp);gl.bufferData(gl.ARRAY_BUFFER,q.P,gl.STATIC_DRAW);q.bn=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.bn);gl.bufferData(gl.ARRAY_BUFFER,q.N,gl.STATIC_DRAW);
    q.bu=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.bu);gl.bufferData(gl.ARRAY_BUFFER,q.UV,gl.STATIC_DRAW);if(q.mix){q.bc=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.bc);gl.bufferData(gl.ARRAY_BUFFER,q.col,gl.STATIC_DRAW)}q.bi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.bi);gl.getExtension('OES_element_index_uint');gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q.I,gl.STATIC_DRAW);
    if(q.img){q.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,q.img);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}}m.up=true}
// draw a model: centre (device px), height (device px), turn around its up axis, tilt in the picture plane
function drawModel(m,cx,cy,hPx,yaw,tilt,opt={}){if(!m||!m3prog())return false;const gl=G3.gl,cv3=G3.cv,L=M3.L;m3upload(m);
  if(cv3.width!==cv.width||cv3.height!==cv.height){cv3.width=cv.width;cv3.height=cv.height}gl.viewport(0,0,cv3.width,cv3.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(M3.prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  const k=2/m.h,a=yaw+(opt.front||0),ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt),c=m.c;
  // model units -> centred, unit-ish; rotate around Y (turn) then around Z (tilt); flip if asked
  const fx=opt.flip?-1:1,Ry=[ca*fx,0,-sa*fx,0, 0,1,0,0, sa,0,ca,0, 0,0,0,1],Rz=[ct,st,0,0,-st,ct,0,0,0,0,1,0,0,0,0,1];
  const mul=(a,b)=>{const o=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let q=0;q<4;q++)o[j*4+i]+=a[q*4+i]*b[j*4+q];return o};
  const T=[k,0,0,0,0,k,0,0,0,0,k,0,-c[0]*k,-c[1]*k,-c[2]*k,1],R=mul(Rz,mul(Ry,T));
  gl.uniformMatrix4fv(L.R,false,new Float32Array(R));gl.uniform2f(L.sc,hPx/2,hPx/2);gl.uniform2f(L.of,cx,cy);gl.uniform1f(L.W,cv3.width);gl.uniform1f(L.H,cv3.height);gl.uniform1f(L.al,1);
  for(const pass of [1,0]){gl.enable(gl.CULL_FACE);gl.cullFace(pass?gl.FRONT:gl.BACK);gl.frontFace(fx<0?gl.CW:gl.CCW);gl.uniform1f(L.ink,pass);gl.uniform1f(L.ol,pass?(opt.outline??.012)*m.h:0);
    for(const q of m.prims){if(!pass&&opt.noCull)gl.disable(gl.CULL_FACE);gl.uniform4f(L.base,q.base[0],q.base[1],q.base[2],1);gl.uniform1f(L.hasT,q.tex?1:0);if(q.tex){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,q.tex);gl.uniform1i(L.t,0)}
      gl.bindBuffer(gl.ARRAY_BUFFER,q.bp);gl.enableVertexAttribArray(L.p);gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,q.bn);gl.enableVertexAttribArray(L.n);gl.vertexAttribPointer(L.n,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,q.bu);gl.enableVertexAttribArray(L.uv);gl.vertexAttribPointer(L.uv,2,gl.FLOAT,false,0,0);gl.uniform1f(L.hasC,q.bc?1:0);if(L.col>=0){if(q.bc){gl.bindBuffer(gl.ARRAY_BUFFER,q.bc);gl.enableVertexAttribArray(L.col);gl.vertexAttribPointer(L.col,4,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(L.col);gl.vertexAttrib4f(L.col,1,1,1,0)}}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.bi);gl.drawElements(gl.TRIANGLES,q.I.length,gl.UNSIGNED_INT,0)}}
  gl.disable(gl.CULL_FACE);for(const a2 of [L.p,L.n,L.uv,L.col])if(a2>=0)gl.disableVertexAttribArray(a2);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);if(opt.alpha!=null)ctx.globalAlpha=opt.alpha;ctx.drawImage(cv3,0,0);ctx.restore();return true}
// the head model sits where the 2D head is: same centre, same height, tilted with the head bone
function headPlace(M){const hc=K.st.head,hr=kitItem(KS.head,0,null);if(!hr)return null;const him=hr.it.f.img,ob=opaqueBox(him),hq=hc.s*(hr.it.k||1);
  const lx=((ob[0]+ob[1])/2-him.width/2)*hq,ly=((ob[2]+ob[3])/2-him.height/2)*hq,m=M[BI.head],ang=m[6]+hc.rot,rx=hc.x-m[2],ry=hc.y-m[3],c6=Math.cos(m[6]),s6=Math.sin(m[6]);
  let px=m[4]+rx*c6-ry*s6+lx*Math.cos(ang)-ly*Math.sin(ang),py=m[5]+rx*s6+ry*c6+lx*Math.sin(ang)+ly*Math.cos(ang);const C=ctx.getTransform(),d=C.transformPoint(new DOMPoint(px,py)),k=Math.hypot(C.a,C.b);
  return{x:d.x,y:d.y,h:(ob[3]-ob[2])*hq*k,ang}}
function bodyPlace(M){const cb=charBox();if(!cb)return null;const m=M[BI.spine],dy=m[5]-m[3],C=ctx.getTransform(),k=Math.hypot(C.a,C.b),d=C.transformPoint(new DOMPoint(m[4],(cb[1]+cb[3])/2+dy));return{x:d.x,y:d.y,h:(cb[3]-cb[1])*k}}

// ---- 3D model box
let m3Pick=null;
$('m3Trellis').onclick=()=>{try{window.open(TRELLIS_URL,'_blank','noopener')}catch(e){}toast('🌐 In TRELLIS: upload your picture → Generate → Extract GLB → Download. Then tap 🙂 Head .glb or 🧍 Body .glb here')};
$('m3HeadBtn').onclick=()=>{m3Pick='head';$('m3File').click()};$('m3BodyBtn').onclick=()=>{m3Pick='body';$('m3File').click()};
$('m3File').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl||!m3Pick)return;toast('🧊 Reading the 3D model…');
  const f={id:++K.uid,name:fl.name,url:URL.createObjectURL(fl),blob:fl,glb:true,tv:true};K.files.push(f);(K.fmap||(K.fmap={}))[f.id]=f;const m=await getModel(f);if(!m){K.files=K.files.filter(x=>x!==f);return}
  pushHist();(K.m3||(K.m3={}))[m3Pick]={id:f.id,front:0,flip:false,size:1};renderM3();autoSave(true);toast(m3Pick==='head'?'🙂 3D head loaded: use 👀 Head turn to turn it. Tap ↻ if it faces the wrong way':'🧍 3D body loaded: use 🔄 Body turn. Tap ↻ if it faces the wrong way')};
function renderM3(){const box=$('m3Tools');if(!box)return;const parts=[];for(const k of ['head','body']){const t=(K.m3||{})[k];if(!t||!K.fmap[t.id])continue;const nm=k==='head'?'🙂 Head':'🧍 Body';
    parts.push(`<span class="m3chip"><b>${nm}</b><button class="rb" data-m3rot="${k}" title="Turn the model 90° so it faces front">↻</button><button class="rb" data-m3flip="${k}" title="Mirror">↔</button>${k==='head'?`<button class="rb" data-m3sz="${k}" data-d="-0.05" title="Smaller">−</button><button class="rb" data-m3sz="${k}" data-d="0.05" title="Bigger">+</button>`:''}<button class="rb" data-m3rm="${k}" title="Remove">✕</button></span>`);
    if(!M3.models.get(t.id))getModel(K.fmap[t.id]).then(()=>syncUI())}
  box.innerHTML=parts.join('');$('m3State').textContent=parts.length?'· in use (🧊 3D mode)':'· optional'}
$('m3Tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!K.m3)return;pushHist();
  if(b.dataset.m3rot){const t=K.m3[b.dataset.m3rot];t.front=((t.front||0)+1)%4}else if(b.dataset.m3flip){const t=K.m3[b.dataset.m3flip];t.flip=!t.flip}
  else if(b.dataset.m3sz){const t=K.m3[b.dataset.m3sz];t.size=Math.max(.5,Math.min(2,(t.size||1)+(+b.dataset.d)))}else if(b.dataset.m3rm){delete K.m3[b.dataset.m3rm]}renderM3()});

/* ---- ✨ make the 3D head right here, inside the browser: TripoSR (Stability AI + Tripo AI, MIT) in a worker, no server, no limits ---- */
function m3say(t){const e=$('m3Prog');e.style.display=t?'block':'none';e.textContent=t||''}
// only the head parts, on a see-through background
function headCut(){const keys=KSLOTS.filter(x=>(K.st[x.k].bone||x.bone)==='head'&&K.st[x.k].act>=0).map(x=>x.k);if(!keys.length)return null;const b=groupBox(keys);if(!b)return null;
  const pad=(b[2]-b[0])*.06,x0=Math.max(0,b[0]-pad),y0=Math.max(0,b[1]-pad),x1=Math.min(LW,b[2]+pad),y1=Math.min(LH,b[3]+pad),hid=[];
  KSLOTS.forEach(x=>{const st=K.st[x.k];if(!keys.includes(x.k)&&st.act>=0){hid.push([st,st.act]);st.act=-1}});
  S.snapClean=true;S.dp=null;let c;try{draw(performance.now());const sc=Math.min(2,640/((x1-x0)*dpr));c=document.createElement('canvas');c.width=Math.round((x1-x0)*dpr*sc);c.height=Math.round((y1-y0)*dpr*sc);
    c.getContext('2d').drawImage(cv,x0*dpr,y0*dpr,(x1-x0)*dpr,(y1-y0)*dpr,0,0,c.width,c.height)}finally{S.snapClean=false;hid.forEach(([st,a])=>st.act=a);draw(performance.now())}
  // clear the stage background: flood from the edges over the background colour
  const g=c.getContext('2d'),W=c.width,H=c.height,id=g.getImageData(0,0,W,H),d=id.data,bg=[d[0],d[1],d[2]],near=i=>Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2])<40,seen=new Uint8Array(W*H),st=[];
  for(let x=0;x<W;x++)st.push(x,(H-1)*W+x);for(let y=0;y<H;y++)st.push(y*W,y*W+W-1);
  while(st.length){const p=st.pop();if(seen[p])continue;seen[p]=1;if(d[p*4+3]>10&&!near(p*4))continue;d[p*4+3]=0;const x=p%W,y=p/W|0;if(x>0)st.push(p-1);if(x<W-1)st.push(p+1);if(y>0)st.push(p-W);if(y<H-1)st.push(p+W)}
  g.putImageData(id,0,0);let ax0=W,ay0=H,ax1=0,ay1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>20){ax0=Math.min(ax0,x);ax1=Math.max(ax1,x);ay0=Math.min(ay0,y);ay1=Math.max(ay1,y)}
  if(ax1<=ax0)return null;const o=document.createElement('canvas');o.width=ax1-ax0+1;o.height=ay1-ay0+1;o.getContext('2d').drawImage(c,-ax0,-ay0);return o}
// TripoSR input: subject on mid grey, filling 85% of a 512 square
function tsrInput(cut){const s=Math.round(Math.max(cut.width,cut.height)/.85),c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),k=512/s;g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,512,512);
  g.drawImage(cut,(512-cut.width*k)/2,(512-cut.height*k)/2,cut.width*k,cut.height*k);const d=g.getImageData(0,0,512,512).data,f=new Float32Array(3*512*512);for(let i=0;i<512*512;i++)for(let q=0;q<3;q++)f[q*262144+i]=d[i*4+q]/255;return f}
// finish the mesh: rounder head, smooth normals, your own picture painted on the front, saved as a .glb
async function tsrGLB(pos,idx,col,cut){const n=pos.length/3;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],pos[i*3+a]);mx[a]=Math.max(mx[a],pos[i*3+a])}
  const wd=mx[0]-mn[0],dp=mx[2]-mn[2],k=Math.max(1,Math.min(2,.9*wd/(dp||1)));for(let i=0;i<n;i++)pos[i*3+2]=mx[2]+(pos[i*3+2]-mx[2])*k;
  const N=new Float32Array(n*3),nrm=()=>{N.fill(0);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of [a,b,c]){N[i]+=nx;N[i+1]+=ny;N[i+2]+=nz}}for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}};nrm();
  let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=pos[i*3];cy+=pos[i*3+1];cz+=pos[i*3+2]}cx/=n;cy/=n;cz/=n;let out=0;for(let i=0;i<n;i++)out+=N[i*3]*(pos[i*3]-cx)+N[i*3+1]*(pos[i*3+1]-cy)+N[i*3+2]*(pos[i*3+2]-cz);
  if(out<0){for(let t=0;t<idx.length;t+=3){const q=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=q}nrm()}
  // front-facing part of the head = where your picture goes
  let fx0=1e9,fx1=-1e9,fy0=1e9,fy1=-1e9;for(let i=0;i<n;i++)if(N[i*3+2]>.2){fx0=Math.min(fx0,pos[i*3]);fx1=Math.max(fx1,pos[i*3]);fy0=Math.min(fy0,pos[i*3+1]);fy1=Math.max(fy1,pos[i*3+1])}
  const UV=new Float32Array(n*2),C=new Float32Array(n*4),sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  for(let i=0;i<n;i++){UV[i*2]=(pos[i*3]-fx0)/(fx1-fx0);UV[i*2+1]=(fy1-pos[i*3+1])/(fy1-fy0);C[i*4]=col[i*3];C[i*4+1]=col[i*3+1];C[i*4+2]=col[i*3+2];C[i*4+3]=sm(.15,.55,N[i*3+2])}
  const png=new Uint8Array(await (await new Promise(r=>cut.toBlob(r,'image/png'))).arrayBuffer());
  // glTF binary
  const chunks=[],views=[],pad4=x=>(x+3)&~3;let off=0;const add=(arr,target)=>{const u=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);views.push({buffer:0,byteOffset:off,byteLength:u.length,...(target?{target}:{})});chunks.push([off,u]);off=pad4(off+u.length);return views.length-1};
  const vP=add(pos,34962),vN=add(N,34962),vU=add(UV,34962),vC=add(C,34962),vI=add(idx,34963),vImg=add(png);
  const pm=[0,1,2].map(a=>{let lo=1e9;for(let i=0;i<n;i++)lo=Math.min(lo,pos[i*3+a]);return lo}),px=[0,1,2].map(a=>{let hi=-1e9;for(let i=0;i<n;i++)hi=Math.max(hi,pos[i*3+a]);return hi});
  const J={asset:{version:'2.0',generator:'Wiggle Buddy + TripoSR (MIT)'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:'head'}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2,COLOR_0:3},indices:4,material:0}]}],materials:[{name:'wb-mix',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1}}],
    textures:[{source:0,sampler:0}],samplers:[{magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071}],images:[{bufferView:vImg,mimeType:'image/png'}],buffers:[{byteLength:off}],bufferViews:views,
    accessors:[{bufferView:vP,componentType:5126,count:n,type:'VEC3',min:pm,max:px},{bufferView:vN,componentType:5126,count:n,type:'VEC3'},{bufferView:vU,componentType:5126,count:n,type:'VEC2'},{bufferView:vC,componentType:5126,count:n,type:'VEC4'},{bufferView:vI,componentType:5125,count:idx.length,type:'SCALAR'}]};
  const bin=new Uint8Array(off);for(const [o,u] of chunks)bin.set(u,o);let js=new TextEncoder().encode(JSON.stringify(J));const jl=pad4(js.length),jb=new Uint8Array(jl).fill(32);jb.set(js);
  const tot=12+8+jl+8+off,out2=new ArrayBuffer(tot),dv=new DataView(out2);dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,tot,true);dv.setUint32(12,jl,true);dv.setUint32(16,0x4E4F534A,true);new Uint8Array(out2,20,jl).set(jb);
  dv.setUint32(20+jl,off,true);dv.setUint32(24+jl,0x004E4942,true);new Uint8Array(out2,28+jl,off).set(bin);return new Blob([out2],{type:'model/gltf-binary'})}
const TSRW={w:null,busy:false};
function tsrRun(img){return new Promise((res,rej)=>{if(!TSRW.w)TSRW.w=new Worker('lib/tsr-worker.js');const w=TSRW.w,t0=Date.now();let last=null;const tk=setInterval(()=>{if(last&&last.stage==='think')m3say(`🤔 Looking at your face… ${(Date.now()-t0)/1000|0}s`)},1000);const done=()=>clearInterval(tk);
  w.onmessage=e=>{const m=e.data;if(m.type==='progress'){last=m;const s=(Date.now()-t0)/1000|0;
      m3say(m.stage==='download'?`📥 Getting the 3D brain (first time only)… ${Math.round(m.p*100)}%`:m.stage==='load'?'🧠 Waking up the 3D brain…':m.stage==='think'?`🤔 Looking at your face… ${s}s`:m.stage==='shape'?`🧊 Building the 3D shape… ${Math.round(m.p*100)}%`:'🎨 Painting it…')}
    else if(m.type==='done'){done();res(m)}else{done();rej(new Error(m.message))}};w.onerror=e=>{done();rej(new Error(e.message||'worker failed'))};w.postMessage({img},[img.buffer])})}
$('m3Make').onclick=async()=>{if(TSRW.busy)return;if(S.mode!=='kit'||!K.st.head||K.st.head.act<0){toast('Build your character first (with a head), then ✨');return}
  TSRW.busy=true;$('m3Make').disabled=true;
  try{m3say('📸 Taking a picture of the head…');const cut=headCut();if(!cut)throw new Error('no head picture');
    const r=await tsrRun(tsrInput(cut));m3say('🎨 Painting your face on it…');
    const blob=await tsrGLB(r.pos,r.idx,r.col,cut);
    const f={id:++K.uid,name:'my-3d-head.glb',url:URL.createObjectURL(blob),blob,glb:true,tv:true};K.files.push(f);(K.fmap||(K.fmap={}))[f.id]=f;const m=await getModel(f);if(!m)throw new Error('could not read the model');
    pushHist();(K.m3||(K.m3={})).head={id:f.id,front:0,flip:false,size:1};renderM3();autoSave(true);m3say('');toast('🎉 Your 3D head is ready! Move 👀 Head turn to spin it')}
  catch(e){console.warn('tsr',e);const msg=String(e&&e.message||e);m3say(/memory|allocation|Aborted/i.test(msg)?'⚠️ Not enough memory on this device. Try on a computer, or close other tabs.':'⚠️ Could not make the 3D head: '+msg.slice(0,140))}
  finally{TSRW.busy=false;$('m3Make').disabled=false}};

/* ---- extra layers: duplicates, and more than one picture from the same folder ---- */
function addExtra(item,src){const so=K.st[src],sd=KS[src];K.xn=(K.xn||0)+1;const k='x'+K.xn+'_'+Date.now().toString(36).slice(-3);
  const def={f:'Extra',k,n:`${sd.f==='Extra'?sd.n.replace(/ copy.*$/,''):sd.n} copy`,bone:so.bone||sd.bone,z:sd.z+.05,from:sd.from||src};KSLOTS.push(def);KS[k]=def;
  const im=item.f.img,useSrc=so.act>=0&&so.items[so.act]===item;
  K.st[k]={items:[{f:item.f,name:item.name,k:item.k||1}],act:0,last:0,x:so.x+(useSrc?26:40),y:so.y+(useSrc?26:0),s:so.s||1,s0:so.s0||so.s||1,rot:so.rot||0,flip:!!so.flip,flipV:!!so.flipV,manual:true,zo:(so.zo||0)+.01,bone:null};
  if(!so.items.length||so.act<0&&!useSrc){const z=(K.zones||{})[src];if(z){K.st[k].x=z.x;K.st[k].y=z.y}}
  return k}
function removeExtra(k){const i=KSLOTS.findIndex(x=>x.k===k);if(i>=KBASE)KSLOTS.splice(i,1);delete KS[k];delete K.st[k];(K.groups||[]).forEach(g=>g.m=g.m.filter(x=>x!==k));K.groups=(K.groups||[]).filter(g=>g.face||g.m.length>1);if(K.sel===k)K.sel=null}
function duplicateSel(){const keys=K.msel&&K.msel.length?K.msel:selKeys();if(!keys.length){toast('Tap a part or a group first, then ⧉ Duplicate');return}
  pushHist();const made=keys.map(k=>{const o=K.st[k];return addExtra(o.items[o.act],k)});
  if(made.length>1){K.groups=K.groups||[];const id='g'+Date.now();K.groups.push({id,m:made});K.selG=id;K.sel=made[0]}else{K.selG=null;K.sel=made[0]}
  K.msel=[];K.multi=false;kitChanged();syncUI();toast(made.length>1?`⧉ Copied the group (${made.length} parts): drag the copy where you want`:'⧉ Copied: drag the copy where you want')}
$('dupBtn').onclick=()=>duplicateSel();

/* ---- stage zoom & pan ---- */
function clampV(){const w=LW/V.z,h=LH/V.z,mx=LW*.25,my=LH*.25;
  V.x=w>=LW?Math.max(-(w-LW)/2-mx,Math.min(-(w-LW)/2+mx,V.x)):Math.max(-mx,Math.min(LW-w+mx,V.x));
  V.y=h>=LH?Math.max(-(h-LH)/2-my,Math.min(-(h-LH)/2+my,V.y)):Math.max(-my,Math.min(LH-h+my,V.y))}
function zoomAt(sx,sy,nz){nz=Math.max(.5,Math.min(5,nz));const wx=sx/V.z+V.x,wy=sy/V.z+V.y;V.z=nz;V.x=wx-sx/nz;V.y=wy-sy/nz;if(Math.abs(nz-1)<.02){V.z=1;V.x=0;V.y=0}clampV();zUI()}
function zoomCenter(f){let cx=LW/2,cy=LH/2;if(S.mode==='kit'&&K.sel&&K.st[K.sel]&&K.st[K.sel].act>=0&&S.step<4){const o=K.st[K.sel];cx=(o.x-V.x)*V.z;cy=(o.y-V.y)*V.z}zoomAt(cx,cy,V.z*f)}
function zUI(){$('zPct').textContent=Math.round(V.z*100)+'%';$('zPan').classList.toggle('on',V.pan);cv.classList.toggle('panning',V.pan)}
$('zIn').onclick=()=>zoomCenter(1.25);$('zOut').onclick=()=>zoomCenter(1/1.25);
$('zPct').onclick=()=>{V.z=1;V.x=0;V.y=0;zUI()};
$('zPan').onclick=()=>{V.pan=!V.pan;zUI();if(V.pan)toast('✋ Drag the stage to move the view. Tap ✋ again to edit')};
const scrPt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*LW/r.width,(e.clientY-r.top)*LH/r.height]};
cv.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey||e.altKey))return;e.preventDefault();const [sx,sy]=scrPt(e);zoomAt(sx,sy,V.z*Math.exp(-e.deltaY*.0025))},{passive:false});
const PT=new Map();let pinch=null,panD=null;
cv.addEventListener('pointerdown',e=>{PT.set(e.pointerId,scrPt(e));
  if(PT.size===2){const [a,b]=[...PT.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:V.z,c:[(a[0]+b[0])/2,(a[1]+b[1])/2],vx:V.x,vy:V.y};drag=null;panD=null;e.stopImmediatePropagation();return}
  if(V.pan||e.button===1||e.button===0&&spaceDown){const p=scrPt(e);panD={p,vx:V.x,vy:V.y};cv.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation()}},{capture:true});
cv.addEventListener('pointermove',e=>{if(PT.has(e.pointerId))PT.set(e.pointerId,scrPt(e));
  if(pinch&&PT.size>=2){const [a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const nz=Math.max(.5,Math.min(5,pinch.z*d/Math.max(10,pinch.d)));const wx=pinch.c[0]/pinch.z+pinch.vx,wy=pinch.c[1]/pinch.z+pinch.vy;V.z=nz;V.x=wx-c[0]/nz;V.y=wy-c[1]/nz;clampV();zUI();e.stopImmediatePropagation();return}
  if(panD){const p=scrPt(e);V.x=panD.vx-(p[0]-panD.p[0])/V.z;V.y=panD.vy-(p[1]-panD.p[1])/V.z;clampV();e.stopImmediatePropagation()}},{capture:true});
const ptUp=e=>{PT.delete(e.pointerId);if(PT.size<2)pinch=null;if(panD){panD=null;e.stopImmediatePropagation()}};
cv.addEventListener('pointerup',ptUp,{capture:true});cv.addEventListener('pointercancel',ptUp,{capture:true});
let spaceDown=false;
document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.code==='Space'&&!spaceDown&&S.step>=2){spaceDown=true;cv.classList.add('panning');e.preventDefault()}
  else if(!e.ctrlKey&&!e.metaKey&&(e.key==='+'||e.key==='=')){zoomCenter(1.25)}else if(!e.ctrlKey&&!e.metaKey&&(e.key==='-'||e.key==='_')){zoomCenter(1/1.25)}else if(!e.ctrlKey&&!e.metaKey&&e.key==='0'){V.z=1;V.x=0;V.y=0;zUI()}});
document.addEventListener('keyup',e=>{if(e.code==='Space'){spaceDown=false;cv.classList.toggle('panning',V.pan)}});
/* ---- tidy screen: tips, library ---- */
function setTips(on){document.body.classList.toggle('notips',!on);$('tipsBtn').classList.toggle('on',on);try{localStorage.setItem('wb_tips',on?'1':'0')}catch(e){}}
$('tipsBtn').onclick=()=>setTips(document.body.classList.contains('notips'));
{let t=null;try{t=localStorage.getItem('wb_tips')}catch(e){}setTips(t==='1')}
function setLib(show){$('main').classList.toggle('nolib',!show);$('libShow').classList.toggle('hidden',show||!$('main').classList.contains('kit'))}
$('libHide').onclick=()=>setLib(false);$('libShow').onclick=()=>setLib(true);
new MutationObserver(()=>$('libShow').classList.toggle('hidden',!($('main').classList.contains('kit')&&$('main').classList.contains('nolib')))).observe($('main'),{attributes:true,attributeFilter:['class']});

/* ---- skeleton helpers: tap each joint, or let Claude place them ---- */
const TAPORD=['head','neck','hip','shoulderL','elbowL','handL','shoulderR','elbowR','handR','hipL','kneeL','footL','hipR','kneeR','footR'];
const TAPW={head:'the middle of the HEAD',neck:'the NECK, where the head meets the body',hip:'the middle of the HIPS (the belt)',shoulder:'the SHOULDER',elbow:'the ELBOW',hand:'the WRIST',hip2:'the top of the LEG (hip)',knee:'the KNEE',foot:'the ANKLE'};
const TAPP={head:['head'],neck:['head','torso'],hip:['torso'],shoulder:['uarm','torso'],elbow:['uarm','larm'],hand:['larm','hand'],hip2:['uleg'],knee:['uleg','lleg'],foot:['lleg','shoe']};
const jBase=j=>j==='hipL'||j==='hipR'?'hip2':j.replace(/[LR]$/,'');
function sideOf(sd){const a=slotEnds('uarmL')||slotEnds('ulegL'),b=slotEnds('uarmR')||slotEnds('ulegR');const lLeft=a&&b?a.c[0]<=b.c[0]:true;return(sd==='L')===lLeft?'⬅️ on the left of the screen':'➡️ on the right of the screen'}
function tapHint(){const j=TAPORD[K.tap.i];if(!j)return'✅ All joints placed!';const sd=/[LR]$/.test(j)&&j!=='head'?j.slice(-1):null;return`👆 ${K.tap.i+1}/15 · Tap ${TAPW[jBase(j)]}${sd?' '+sideOf(sd).split(' ')[0]:''}`}
function syncTap(){const on=!!K.tap;$('tapBox').classList.toggle('hidden',!on);$('tapSkelBtn').classList.toggle('on',on);if(!on){syncUI();return}const j=TAPORD[K.tap.i];
  const sd=j&&/[LR]$/.test(j)?j.slice(-1):null;$('tapTxt').textContent=j?`Joint ${K.tap.i+1} of 15: tap ${TAPW[jBase(j)]}${sd?' '+sideOf(sd):''}. The glowing parts show where.`:'All done!';$('tapBack').disabled=K.tap.i===0;syncUI()}
function tapStart(){if(!K.joints)fitSkeleton();pushHist();S.testing=false;K.tap={i:0};K.jman=true;K.jedit=true;syncTap();toast('👆 Tap each joint in order. Skip any that already look right')}
function tapNext(){K.tap.i++;if(K.tap.i>=TAPORD.length){K.tap=null;syncTap();syncUI();toast('🦴 Skeleton done! Try 🤸 Test bend');return}syncTap()}
function tapPlace(m){const j=TAPORD[K.tap.i];if(!j)return;K.joints[j]=[m[0],m[1]];S.joints=K.joints;K.partsDirty=false;tapNext()}
function drawTap(t){const j=TAPORD[K.tap.i];if(!j)return;const sd=j.slice(-1),keys=TAPP[jBase(j)].map(b=>KS[b]?b:b+sd).filter(k=>K.st[k]&&K.st[k].act>=0);
  const pulse=.5+.5*Math.sin(t*6);for(const k of keys){const b=partBox(k);if(!b)continue;ctx.fillStyle=`rgba(255,210,63,${.18+.12*pulse})`;ctx.strokeStyle='#FFB300';ctx.lineWidth=3;ctx.setLineDash([8,6]);ctx.beginPath();ctx.roundRect(b[0]-4,b[1]-4,b[2]-b[0]+8,b[3]-b[1]+8,10);ctx.fill();ctx.stroke();ctx.setLineDash([])}
  const p=K.joints[j];if(p){ctx.strokeStyle='#FF2E63';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p[0],p[1],22+8*pulse,0,2*PI);ctx.stroke()}}
{const d0=draw;draw=function(now){d0(now);if(K.tap&&S.mode==='kit'&&S.step===3&&!S.snapClean)drawTap(now/1000)}}
$('tapSkelBtn').onclick=()=>{if(K.tap){K.tap=null;syncTap();return}tapStart()};
$('tapSkip').onclick=()=>tapNext();
$('tapBack').onclick=()=>{if(K.tap&&K.tap.i>0){K.tap.i--;syncTap()}};
$('tapStop').onclick=()=>{K.tap=null;syncTap();toast('🦴 Drag any dot to fine-tune')};
const AISKEL_PROMPT=`This is a cartoon character made of cut-out parts, standing and facing the viewer. Find the centre of each joint, as pixel positions (x,y from the top-left of this image, in this image's own pixels). "left"/"right" mean the LEFT and RIGHT side of the IMAGE, not the character's own left/right.
Points: head (centre of the head), neck (where head meets body), hip (centre of the pelvis/belt), shoulderLeft, elbowLeft, wristLeft, shoulderRight, elbowRight, wristRight, hipLeft (top of the left leg), kneeLeft, ankleLeft, hipRight, kneeRight, ankleRight.
Put elbows and knees where the limb bends, wrists where the hand meets the arm, ankles where the shoe meets the leg. Reply with JSON only: {"p":{"head":[x,y],"neck":[x,y],...}}`;
// render the puppet twice (white, then black backdrop): pixels that stay the same are the puppet
function snapPuppet(x0,y0,x1,y1){const bgs=S.bgs.map(q=>q.bg),dots=S.dots,sel=K.sel,ms=K.msel,out=[];
  try{K.sel=null;K.msel=[];for(const col of ['#ffffff','#000000']){S.bgs.forEach(q=>q.bg='c:'+col);for(const k in BGS)delete BGS[k];S.snapClean=true;S.dots=false;draw(performance.now());
    const c=document.createElement('canvas');c.width=Math.round(x1-x0);c.height=Math.round(y1-y0);c.getContext('2d').drawImage(cv,x0*dpr,y0*dpr,(x1-x0)*dpr,(y1-y0)*dpr,0,0,c.width,c.height);out.push(c)}}
  finally{S.bgs.forEach((q,i)=>q.bg=bgs[i]);for(const k in BGS)delete BGS[k];S.snapClean=false;S.dots=dots;K.sel=sel;K.msel=ms}
  const [A,B]=out,w=A.width,h=A.height,da=A.getContext('2d').getImageData(0,0,w,h).data,db=B.getContext('2d').getImageData(0,0,w,h).data,al=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){const k=i*4,diff=Math.abs(da[k]-db[k])+Math.abs(da[k+1]-db[k+1])+Math.abs(da[k+2]-db[k+2]);al[i]=diff<60?255:0}
  return{c:A,w,h,al}}
async function aiSkeleton(){
  const keys=KSLOTS.map(x=>x.k).filter(k=>K.st[k].act>=0);const b=groupBox(keys);if(!b){toast('Add some parts first');return}
  if(K.tap){K.tap=null;syncTap()}S.aiSkel=true;syncUI();toast('🤖 Finding the joints…');
  const x0=Math.max(0,b[0]-30),y0=Math.max(0,b[1]-30),x1=Math.min(LW,b[2]+30),y1=Math.min(LH,b[3]+30);
  try{const sn=snapPuppet(x0,y0,x1,y1),P=await poseRun(sn.c,sn.w,sn.h,sn.al);if(!P)throw new Error('none');
    const avg=P.reduce((a,p)=>a+p[2],0)/17;if(avg<.25)throw new Error('weak');
    const old={};for(const k in K.joints)old[k]=[K.joints[k][0]-x0,K.joints[k][1]-y0];
    const ox=S.ox,oy=S.oy;S.ox=0;S.oy=0;let r;try{r=poseToJoints(P,sn.w,sn.h,sn.al,old)}finally{S.ox=ox;S.oy=oy}
    const a=slotEnds('uarmL')||slotEnds('ulegL'),bb=slotEnds('uarmR')||slotEnds('ulegR'),lLeft=a&&bb?a.c[0]<=bb.c[0]:true;
    pushHist();for(const [j,v] of Object.entries(r.J)){const nm=lLeft?j:j.replace(/L$/,'#').replace(/R$/,'L').replace(/#$/,'R');K.joints[nm]=[v[0]+x0,v[1]+y0]}
    K.jman=true;K.jedit=true;K.partsDirty=false;S.joints=K.joints;toast(r.weak?'🤖 Most joints placed. Drag any dot that is off.':'🤖 Joints placed! Drag any dot that is off, or tap 👆 to redo one by one')}
  catch(e){console.warn(e);toast('🤖 Could not find the joints: try 👆 Tap joints myself')}
  S.aiSkel=false;syncUI()}
$('aiSkelBtn').onclick=()=>aiSkeleton();

/* ================= projects: auto-save (browser storage, or the page's cloud storage) + project file ================= */
const PDB={db:null};
function pdb(){if(PDB.db)return Promise.resolve(PDB.db);return new Promise((res,rej)=>{try{const q=indexedDB.open('wigglebuddy',1);q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('meta');d.createObjectStore('blobs')};q.onsuccess=()=>{PDB.db=q.result;res(PDB.db)};q.onerror=()=>rej(q.error)}catch(e){rej(e)}})}
function ptx(store,mode,fn){return pdb().then(d=>new Promise((res,rej)=>{const t=d.transaction(store,mode),os=t.objectStore(store);let out;const r=fn(os);if(r)r.onsuccess=()=>out=r.result;t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}))}
const pGet=(st,k)=>ptx(st,'readonly',os=>os.get(k)),pPut=(st,k,v)=>ptx(st,'readwrite',os=>os.put(v,k)),pKeys=st=>ptx(st,'readonly',os=>os.getAllKeys());
const skOf=f=>f.sk||(f.sk=Date.now().toString(36)+Math.random().toString(36).slice(2,9));
function projIds(){const ids=new Set(K.files.map(f=>f.id));KSLOTS.forEach(s=>K.st[s.k].items.forEach(it=>ids.add(it.f.id)));return[...ids]}
function projState(){const a=chA();chSave(a);
  const one=c=>withChar(c,()=>({name:c.name,emo:c.emo,place:c.place,z:c.z||0,step:c===a?S.step:c.step,uid:K.uid,kit:snapK(),ids:projIds(),keys:S.keys.map(({img,...r})=>r),pose:S.pose}));
  const chars=CH.list.map(one),A=chars[CH.cur],bgIds=S.bgs.map(b=>String(b.bg)).filter(k=>k[0]==='u'&&BGF[+k.slice(1)]).map(k=>+k.slice(1));
  const pfIds=(S.props||[]).map(p=>p.fid).filter(id=>PF[id]),ids=[...new Set([...chars.flatMap(c=>c.ids),...bgIds,...pfIds])].filter(id=>FM(id));
  return{v:3,app:'wigglebuddy',fmt:FMT.key,step:S.step,uid:K.uid,kit:A.kit,files:ids.map(id=>{const f=FM(id);return{id,name:f.name,sk:skOf(f),tv:f.tv?1:0,glb:f.glb?1:0,bg:f.isBg?1:0,pf:f.isProp?1:0}}),keys:A.keys,pose:S.pose,fps:S.fps,smooth:!!S.smooth,bg:S.bgs[0].bg,bgs:S.bgs,vfx:S.vfx||[],props:S.props||[],cur:CH.cur,chars:chars.map(({ids,...r})=>r)}}
const fileBlob=f=>f.blob?Promise.resolve(f.blob):fetch(f.url).then(r=>r.blob()).then(b=>(f.blob=b));
const PS={last:'',busy:false,have:new Set(),restoring:false,be:null,map:{},lastT:0};
function setStat(t,ok){const e=$('saveStat');if(e){e.textContent=t;e.classList.toggle('ok',!!ok)}}
const okStat=()=>setStat('✅ Saved '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),true);
async function backend(){if(PS.be)return PS.be;
  try{await pPut('meta','_probe',1);await pGet('meta','_probe');PS.be='idb';try{(await pKeys('blobs')).forEach(k=>PS.have.add(k))}catch(e){}return PS.be}catch(e){}
  try{const use=window.claude&&window.claude.use;if(use){const [db,as,us]=await Promise.all([use('db'),use('assets'),use('user')]);const uid=us&&await us.id();
    if(db&&uid){PS.as=as||null;PS.coll=db.collection('data/users/'+uid);PS.ref=PS.coll.doc('project');PS.be='cloud';return PS.be}}}catch(e){}
  return PS.be='none'}
async function upBlob(f){if(f.glb)return{id:'gl:'+await dbGlb(f)};let b=await fileBlob(f);
  if(!/^image\/(png|jpeg|gif|webp)$/.test(b.type)){const im=f.img,c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;c.getContext('2d').drawImage(im,0,0);b=await new Promise(r=>c.toBlob(r,'image/png'))}
  if(b.size>19e6){const im=f.img,k=Math.sqrt(15e6/b.size),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);b=await new Promise(r=>c.toBlob(r,'image/png'))}
  if(PS.as&&!PS.noAssets){let tries=0;for(;;){try{return await PS.as.upload(b,{type:b.type})}catch(e){const c=e&&e.code;if((c==='store_unavailable'||c==='rate_limited')&&tries++<2){await new Promise(r=>setTimeout(r,c==='rate_limited'?4000:1500));continue}
    console.warn('asset upload failed, keeping the picture in the database instead',e);PS.assetErr=c||'error';if(c!=='too_large'&&c!=='rate_limited')PS.noAssets=true;break}}}
  return{id:'db:'+await dbPic(f,b)}}
const blobURL=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)});
async function dbGlb(f){const b=await fileBlob(f),u=await blobURL(b),CH=200000,n=Math.ceil(u.length/CH),sk=skOf(f);for(let i=0;i<n;i++)await PS.coll.doc('glb_'+sk+'_'+i).set({t:u.slice(i*CH,(i+1)*CH)});await PS.coll.doc('glb_'+sk).set({n});return sk}
async function dbPic(f,b){let u=await blobURL(b);const im=f.img;
  for(let i=0;u.length>235000&&i<8;i++){const k=i<2?1:Math.pow(.8,i-1),c=document.createElement('canvas');c.width=Math.max(8,Math.round(im.width*k));c.height=Math.max(8,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);u=c.toDataURL('image/webp',i?.85:.95)}
  const sk=skOf(f);await PS.coll.doc('pic_'+sk).set({u});return sk}
async function cloudPut(st){const map=PS.map,keep=new Set();
  for(const x of st.files){keep.add(x.sk);if(map[x.sk])continue;const up=await upBlob(FM(x.id));map[x.sk]=up.id}
  const js=JSON.stringify(st),CH=200000,n=Math.ceil(js.length/CH),doc={v:3,map,saved:Date.now()};
  if(n<=1)doc.proj=js;else{for(let i=0;i<n;i++)await PS.coll.doc('projc_'+i).set({t:js.slice(i*CH,(i+1)*CH)});doc.chunks=n}
  await PS.ref.set(doc);
  for(const sk of Object.keys(map))if(!keep.has(sk)){const id=map[sk];delete map[sk];if(String(id).startsWith('db:'))PS.coll.doc('pic_'+id.slice(3)).delete().catch(()=>{});else if(PS.as)PS.as.delete(id).catch(()=>{})}}
async function cloudBlob(id){if(!id)return null;if(String(id).startsWith('gl:')){const sk=id.slice(3),h=await PS.coll.doc('glb_'+sk).get();if(!h.exists)return null;let u='';for(let i=0;i<h.data().n;i++){const c=await PS.coll.doc('glb_'+sk+'_'+i).get();u+=c.exists?c.data().t:''}return(await fetch(u)).blob()}if(String(id).startsWith('db:')){const sn=await PS.coll.doc('pic_'+id.slice(3)).get();if(!sn.exists)return null;return(await fetch(sn.data().u)).blob()}
  const r=await fetch('/_blob/'+id);return r.ok?r.blob():null}
async function idbPut(st){for(const x of st.files){if(PS.have.has(x.sk))continue;await pPut('blobs',x.sk,await fileBlob(FM(x.id)));PS.have.add(x.sk)}
  await pPut('meta','project',st);const keep=new Set(st.files.map(f=>f.sk)),gone=[...PS.have].filter(k=>!keep.has(k));
  if(gone.length){await ptx('blobs','readwrite',os=>{gone.forEach(k=>os.delete(k))});gone.forEach(k=>PS.have.delete(k))}}
async function autoSave(force){
  if(PS.busy||PS.restoring||S.mode!=='kit'||S.step<2||S.play&&!force)return;
  const be=await backend();if(be==='none')return;
  let st;try{st=projState()}catch(e){return}const sig=JSON.stringify(st);if(sig===PS.last&&!force)return;
  if(be==='cloud'&&!force&&Date.now()-PS.lastT<3000){setStat('✏️ Changes… saving soon');return}
  PS.busy=true;try{be==='cloud'?await cloudPut(st):await idbPut(st);PS.last=sig;PS.lastT=Date.now();okStat()}
  catch(e){const c=e&&e.code||'';console.warn('autosave',e);PS.lastT=Date.now()+20000;
    setStat(c==='quota_exceeded'||c==='quota_or_state'?'⚠️ Storage full: use 💾 Save':c==='upstream_auth'?'⚠️ Sign-in expired: reload the page':'⚠️ Not saved'+(c?' ('+c+')':'')+': trying again');$('saveStat').title=(e&&e.message)||String(e)}PS.busy=false}
setInterval(autoSave,2000);
addEventListener('beforeunload',e=>{if(S.mode!=='kit'||S.step<2)return;let sig='';try{sig=JSON.stringify(projState())}catch(x){}if(PS.busy||sig!==PS.last){autoSave(true);e.preventDefault();e.returnValue=''}});
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')autoSave(true)});
async function loadProject(p,getBlob){
  if(!p||p.app!=='wigglebuddy'||!p.kit)throw new Error('not a project');
  PS.restoring=true;try{
    stopPlay();{const me=chA();CH.list=[me];CH.cur=0}S.mode='kit';kitReset();K.snap=true;S.src=null;S.pose=newPose();S.keys=[];S.face='none';S.chatter=false;
    if(p.fmt&&FMTS[p.fmt]&&FMT.key!==p.fmt)setFormat(p.fmt);
    const fm=K.fmap={};for(const x of p.files){const b=await getBlob(x);if(!b)continue;const url=URL.createObjectURL(b);if(x.glb){fm[x.id]={id:x.id,name:x.name,url,blob:b,sk:x.sk,tv:true,glb:true};continue}let img;try{img=await loadImg(url)}catch(e){continue}fm[x.id]={id:x.id,name:x.name,url,img,blob:b,sk:x.sk,tv:!!x.tv};if(x.bg){fm[x.id].isBg=true;BGF[x.id]=fm[x.id];BG.n=Math.max(BG.n,x.id-BG.base)}if(x.pf){fm[x.id].isProp=true;PF[x.id]=fm[x.id];PFN.n=Math.max(PFN.n,x.id-PFN.base)}}
    K.uid=Math.max(p.uid||0,...Object.keys(fm).map(Number),0);restoreK(p.kit);
    S.keys=(p.keys||[]).map(k=>({...k,img:''}));S.fi=S.keys.length?0:-1;S.thumbQ=S.keys.map((_,i)=>i);
    if(p.pose)S.pose=clonePose(p.pose);if(p.fps){S.fps=p.fps;$('fps').value=p.fps;$('fpsVal').textContent=p.fps+' fps'}S.smooth=!!p.smooth;if(p.bg)S.bg=p.bg;S.bgs=p.bgs&&p.bgs.length?p.bgs.map(b=>({...b})):[{at:0,bg:S.bg,fit:'fill'}];S.vfx=(p.vfx||[]).map(e=>({...e}));S.props=(p.props||[]).map(e=>({...e}));chLoadAll(p,fm);
    K.hist=[];K.redo=[];goStep(Math.min(4,Math.max(2,p.step||2)));if(S.step===4&&S.keys.length)selectFrame(0);syncHist();renderChars();renderBgScenes();
  }finally{PS.restoring=false}PS.last=JSON.stringify(projState())}
async function restoreSaved(){const be=await backend();
  if(be==='none'){setStat('⚠️ Auto-save is off here: use 💾 Save');return}
  try{let p,get;
    if(be==='idb'){p=await pGet('meta','project');get=x=>pGet('blobs',x.sk||x.id)}
    else{const sn=await PS.ref.get();if(!sn.exists){setStat('☁️ Saves as you work');return}const d=sn.data();PS.map={...(d.map||{})};PS.projAsset=d.projAsset||null;
      if(d.proj)p=JSON.parse(d.proj);else if(d.chunks){let js='';for(let i=0;i<d.chunks;i++){const c=await PS.coll.doc('projc_'+i).get();js+=c.exists?c.data().t:''}p=JSON.parse(js)}else if(d.projAsset)p=await (await fetch('/_blob/'+d.projAsset)).json();
      get=x=>cloudBlob(PS.map[x.sk])}
    if(!p||!p.files||!p.files.length){setStat('☁️ Saves as you work');return}
    if(S.mode==='kit'&&S.step>=2)return; // already working on something new
    setStat('⏳ Opening your project…');await loadProject(p,get);okStat();toast('👋 Welcome back! Your buddy and all your pictures are here')}
  catch(e){setStat('☁️ Saves as you work')}}
async function wipeSaved(){const be=await backend();
  if(be==='idb'){await ptx('meta','readwrite',os=>os.clear());await ptx('blobs','readwrite',os=>os.clear());PS.have.clear()}
  else if(be==='cloud'){for(const id of Object.values(PS.map)){if(String(id).startsWith('db:'))await PS.coll.doc('pic_'+id.slice(3)).delete().catch(()=>{});else if(PS.as)await PS.as.delete(id).catch(()=>{})}PS.map={};await PS.ref.delete()}}
$('projSave').onclick=async()=>{if(S.mode!=='kit'||S.step<2){toast('Build a buddy from parts first, then 💾 Save');return}
  try{toast('📦 Packing your project…');await loadJSZip();const z=new JSZip(),st=projState();z.file('project.json',JSON.stringify(st));
    for(const x of st.files)z.file('pictures/'+x.id+'.png',await fileBlob(FM(x.id)));
    const data=await z.generateAsync({type:'uint8array'});const d=new Date(),nm=`my-buddy-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.wiggle`;await saveFile(nm,data)}
  catch(e){toast('Could not pack the project here')}};
$('projOpen').onclick=()=>$('projFile').click();
$('projFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{toast('📂 Opening '+f.name+'…');await loadJSZip();const z=await JSZip.loadAsync(f),pj=z.file('project.json');if(!pj){toast('That file is not a Wiggle Buddy project. Use 🗜️ Zip in the library for picture zips');return}
    const p=JSON.parse(await pj.async('string'));await loadProject(p,async x=>{const en=z.file('pictures/'+x.id+'.png');return en?new Blob([await en.async('uint8array')],{type:'image/png'}):null});
    await autoSave(true);toast('📂 Project opened!')}
  catch(err){toast('Could not open that project file')}};
let newArm=0;$('projNew').onclick=async()=>{const b=$('projNew');if(Date.now()-newArm>3000){newArm=Date.now();b.classList.add('warn');b.textContent='Tap again to clear';setTimeout(()=>{b.classList.remove('warn');b.textContent='🆕 New'},3000);return}
  setStat('🧹 Clearing…');try{await wipeSaved()}catch(e){}PS.last='';location.reload()};
restoreSaved();
WB.proj={projState,fileBlob,get K(){return K}};WB.CH=CH;WB.DRW=DRW;WB.dpGuess=()=>dpGuess();WB.propAdd=x=>propAdd(x);WB.PR=PR;WB.vxAdd=t=>vxAdd(t);WB.cutOpen=f=>cutOpen(f);WB.cutAll=()=>cutAll();WB.CUT=CUT;WB.selectFrame=i=>selectFrame(i);WB.chAdd=chAdd;WB.chSwitch=chSwitch;WB.loadDemoKit=()=>loadDemoKit();WB.V=V;WB.cp=t=>currentPose(t);WB.lerpPose=lerpPose;WB.curvePose=curvePose;

}
