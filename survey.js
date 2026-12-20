function attachSurvey(){
const el=id=>document.getElementById(id),view=el('survey'),canvas=el('sheet'),c=canvas.getContext('2d'),range=el('split'),focus=el('focusRegion')
let x=417,z=172,k=1,model=1,drag=null,loaded=false,mode=0,status='',touch=new Map()
const tiles=document.createElement('canvas');tiles.width=2048;tiles.height=2560
const layers=[new Image,new Image,tiles]
function loadImagery(){
 let next=0,errors=0
 async function worker(){while(next<80){
 let i=next++,x=i%8,y=Math.floor(i/8),im=new Image()
 im.src='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/'+(104378+y)+'/'+(210418+x)
 try{await im.decode();tiles.getContext('2d').drawImage(im,x*256,y*256);if(i%4===0)paint()}catch{errors++}
 }}
 Promise.all(Array.from({length:6},worker)).then(()=>{if(errors)status='部分卫星图未加载，显示模型';paint()})
}
const zones=[[417,174,451,552],[471,303,201,163],[587,280,94,179],[444,182,213,155],[325,329,129,154],[421,20,423,211],[400,115,100,75],[472,413,165,91]]
function paint(){
 if(view.hidden)return
 let w=canvas.width,h=canvas.height,s=w*Number(range.value)/100
 c.fillStyle='#0b1417';c.fillRect(0,0,w,h)
 function layer(img,l,r){
 if(img!==tiles&&(!img.naturalWidth||!img.complete))return
 c.save();c.beginPath();c.rect(l,0,r-l,h);c.clip()
 c.imageSmoothingEnabled=k<4
 c.drawImage(img,Math.round(w/2+(128-x)*k),Math.round(h/2+(-128-z)*k),Math.round(512*k),Math.round(640*k));c.restore()}
 layer(layers[model],0,w);layer(layers[2],0,s)
 c.fillStyle='#f8f4dc';c.fillRect(s-1,0,2,h)
 let d=devicePixelRatio||1
 c.save();c.translate(w/2,h/2);c.scale(d,d)
 c.strokeStyle='black';c.lineWidth=4;c.beginPath();c.moveTo(-9,0);c.lineTo(9,0);c.moveTo(0,-9);c.lineTo(0,9);c.stroke();c.strokeStyle='white';c.lineWidth=1.5;c.stroke();c.restore()
 c.save();c.scale(d,d);c.fillStyle='#0c171ac9';c.fillRect(12,13,221,31);c.fillStyle='white';c.font='13px Arial';c.fillText(status||'北 ↑   '+Math.round(k/4*100)+'%　约 '+(1.97/k).toFixed(2)+' 米 / 屏幕像素',22,33);c.restore()
}
function size(){canvas.width=Math.round(canvas.clientWidth*devicePixelRatio);canvas.height=Math.round(canvas.clientHeight*devicePixelRatio);paint()}
function locate(){let [u,v,a,b]=zones[focus.selectedIndex];x=u;z=v;k=.965*Math.min(canvas.width/a,canvas.height/b);status='';paint()}
function open(){
 window.campus?.pause();view.hidden=false
 if(!loaded){loaded=true;loadImagery();layers.slice(0,2).forEach((im,i)=>{im.onload=paint;im.onerror=()=>{status='对照素材未载入';paint()};im.src=surveyImages[i]})}
 size();locate()
}
function close(){view.hidden=true;window.campus.resume();el('compareBtn').blur()}
el('compareBtn').onclick=open;el('leave').onclick=close;focus.onchange=locate;range.oninput=paint
el('old').onclick=()=>switchLayer(0);el('recent').onclick=()=>switchLayer(1)
function switchLayer(n){model=n;el('old').classList.toggle('active',!n);el('recent').classList.toggle('active',!!n);paint()}
function zoom(q,dx=0,dy=0){let old=k;k=Math.min(30,Math.max(.4,k*q));x+=dx*(1/old-1/k);z+=dy*(1/old-1/k);bound()}
function bound(){x=Math.min(640,Math.max(128,x));z=Math.max(-128,Math.min(512,z));status='';paint()}
el('pixel').onclick=()=>zoom(4/k);el('plus').onclick=()=>zoom(1.5);el('minus').onclick=()=>zoom(1/1.5)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.0014*e.deltaY),e.offsetX*devicePixelRatio-canvas.width/2,e.offsetY*devicePixelRatio-canvas.height/2)}
const distance=()=>{let [a,b]=touch.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e);drag=e}
canvas.onpointermove=e=>{
 if(!touch.has(e.pointerId))return
 if(touch.size===2){let d=distance();touch.set(e.pointerId,e);if(d>0)zoom(distance()/d);drag=null;return}
 touch.set(e.pointerId,e)
 if(drag){x-=(e.x-drag.x)*devicePixelRatio/k;z-=(e.y-drag.y)*devicePixelRatio/k;bound()}
 drag=e}
canvas.onlostpointercapture=e=>{touch.delete(e.pointerId);drag=null}
el('land').onclick=()=>{if(window.campus.land(x,z))close();else{status='请把十字移到校内空地或道路';paint()}}
addEventListener('resize',()=>{if(!view.hidden)size()})
addEventListener('keydown',e=>{
 if(e.code==='KeyV'||!view.hidden&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(view.hidden)open();else close()}}
 else if(!view.hidden)e.stopImmediatePropagation()
},true)
if(location.hash==='#map')open()
}
