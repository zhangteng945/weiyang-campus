const photos={}
async function startCampus(){
let readyCount=0;await Promise.all(Object.entries(sourcePhotos).map(async([k,v])=>{let im=new Image;im.src=v;await im.decode();photos[k]=im;document.getElementById('loading').textContent='正在载入未央校区　'+(++readyCount)+' / '+Object.keys(sourcePhotos).length}))
const T=THREE,scene=new T.Scene,cam=new T.PerspectiveCamera(54,1,.06,1150),renderer=new T.WebGLRenderer({canvas:world,antialias:true}),pi=Math.PI,sin=Math.sin,cos=Math.cos
let seed=1958,R=()=> (seed=seed*16807%2147483647)/2147483647
const hemi=new T.HemisphereLight(0xfffaff,0xd2cfba,1.8),sun=new T.DirectionalLight(0xffefd8,2)
scene.add(hemi,sun);sun.position.set(-.6,1,.45)
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function tex(c){let t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function crop(id,x,y,w,h,size=512){
 const c=canvas(size,size);c.drawImage(photos[id],id===30?x:0,id===30?y:0,w,h,0,0,size,size)
 const t=tex(c);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;return t
}
function surface(k){let t=new T.Texture(photos[k]);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t}
const clouds=surface('sky'),brickTex=surface('wall'),grassTex=surface('path'),paveTex=surface('stone'),roadTex=surface('road'),slabTex=surface('stairs')
const phase={value:0},clock={value:0},plantGeo=new T.PlaneGeometry()
function plantMaterial(n){const kind=n%4;
 const c=canvas(768,768)
 let r=()=>{n=(n*16807)%2147483647;return n/2147483647}
 // Fractal branching with colour variation from the canopy in the stadium photograph.
 let p=canvas(1080,708);p.drawImage(photos[30],0,0);let data=p.getImageData(190,493,360,54).data
 function branch(x,y,l,a,d){
 let dx=x-384+Math.sin(a)*l*[1,.75,1.22,1.04][kind],tx=384+dx/Math.pow(1+(dx/335)**6,1/6),ty=Math.max(57,y-Math.cos(a)*l*[.95,1.03,.81,.91][kind]+(kind===2&&d<2?13:0))
 c.strokeStyle=d>3?'#433b2d':'#47442d';c.lineWidth=Math.max(1,d*d*.29)
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+tx)/2+(r()-.5)*l*.21,(y+ty)/2,tx,ty);c.stroke()
 if(d>0){
 for(let j=-1;j<=1;j++)branch(tx,ty,l*(.61+r()*.21),a*.78+j*(.42+r()*.56)+(r()-.5)*.53,d-1)
 }else{
 let f=.59+r()*.73+(.45-ty/720)*.79
 for(let j=0;j<24;j++){
 let t=r()*Math.PI*2,rad=(28+kind*3)*Math.sqrt(r()),i=Math.floor(r()*data.length/4)*4
 let lum=Math.min(150,Math.max(24,(data[i+1]*.88+8)*f))
 c.fillStyle='rgb('+lum*(kind===2?.92:.81)+','+lum+','+lum*.48+')'
 c.beginPath();c.ellipse(tx+rad*sin(t),ty+rad*cos(t)*.76,2+r()*4,1+r()*2,t,0,2*pi);c.fill()
 }}}
 for(let i=-2;i<=2;i++)branch(384,680,130+r()*34,i*(.40+r()*.23),5)
 const m=new T.MeshLambertMaterial({map:tex(c),side:T.DoubleSide,alphaTest:.36,color:0xeef4dc})
 m.map.anisotropy=2
 return m
}
const leaves=[405,187,936,9182,483,9207].map(plantMaterial)
function canopy(x,z,k){
 let H=k*(3.28+R()*1.02),a=R()*pi,mat=leaves[Math.floor(R()*leaves.length)]
 put(tube,x,H*.166,z,k*.059,H*.332,k*.059,'#5a5045')
 put(tube,x,.29,z,k*.066,.58,k*.066,'#d7d4c9')
 for(let j=0;j<3;j++)put(plantGeo,x,H*.6,z,H*(.89+.41*R()),H*(.94+.06*sin(a*7+j)),1,mat,a+j*pi/3)
}
const toneLayer=new T.Texture(photos.terrain);toneLayer.colorSpace=T.SRGBColorSpace;toneLayer.needsUpdate=true
const wet={value:0};function environment(material,floor=false){
 material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{roadTex:{value:roadTex},slabTex:{value:slabTex},zone:{value:toneLayer},dusk:phase,masonry:{value:brickTex},turf:{value:grassTex},paving:{value:paveTex}})
 shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 spot=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 spot=instanceMatrix*spot;
 #endif
 worldP=(modelMatrix*spot).xyz;`)
 shader.fragmentShader='uniform sampler2D roadTex,slabTex,zone;uniform float dusk;uniform sampler2D masonry,turf,paving; varying vec3 worldP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 coord=worldP.xz;
 `+(floor?`
 vec3 col=diffuseColor.rgb;
 float field=smoothstep(.012,.055,col.g-max(col.r,col.b));
 float stone=smoothstep(.20,.55,col.r)*(1.-field);
 vec3 gr=texture2D(turf,coord/2.95).rgb;
 gr=mix(gr,texture2D(turf,mat2(.8,.6,-.6,.8)*coord/4.13).rgb,.34);
 vec3 tile=texture2D(paving,coord/vec2(3.65,3.65)).rgb;
 vec3 tar=texture2D(roadTex,coord/3.2).rgb;
 float street=(1.-field)*(1.-smoothstep(.18,.42,col.r))*(1.-smoothstep(.02,.064,abs(col.r-col.b)));
 col=mix(col,col*clamp(.4+1.75*tile,.34,1.3)*vec3(.91,.98,1.09),stone);
 col=mix(col,col*clamp(.24+tar*2.78,.21,1.26),street);
 vec3 cover=texture2D(zone,vec2((coord.x-128.)/512.,1.-(coord.y+128.)/640.)).rgb;
 float shade=clamp(col.g/.41,.42,1.12);
 float impact=smoothstep(2.,65.,distance(cameraPosition,worldP));
 vec3 ground=mix(col*vec3(.75,.78,.68),cover*shade,.33+.59*impact);
 diffuseColor.rgb=mix(col,ground*mix(.21+gr.g*4.15,1.,impact),field);
 diffuseColor.rgb*=mix(1.,.86,stone*impact);`:`
 vec3 N=abs(normalize(cross(dFdx(worldP),dFdy(worldP))));
vec2 uv=N.y>.7?worldP.xz*.35:vec2((worldP.x+worldP.z)*.56,worldP.y*.56);
 float v=texture2D(masonry,uv).g;
 float slab=texture2D(slabTex,uv).g;
 float brick=step(.16,diffuseColor.r-diffuseColor.g)*step(.14,diffuseColor.r);
 diffuseColor.rgb*=mix(clamp(.54+slab*3.9,.5,1.28),clamp(.48+v*4.1,.52,1.45),brick);

if(N.y<.5&&worldP.z>260.&&worldP.z<321.&&abs(worldP.x-469.)<30.){
 vec2 edge=abs(fract(vec2((worldP.x+worldP.z)*.92,worldP.y*1.93))-.5);
 float line=smoothstep(.48,.5,max(edge.x,edge.y))*(1.-smoothstep(6.,27.,distance(cameraPosition,worldP)));
 diffuseColor.rgb*=1.-line*.25;
}
 diffuseColor.rgb*=mix(.67,1.,smoothstep(0.,.65,worldP.y));`))
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 q=worldP.xz;
 float sideDist=abs(q.x-469.);
 float lamplight=0.;
 if(q.y>314.5 && q.y<426.5){
 vec2 delta=vec2(sideDist-18.,mod(q.y-314.5,7.)-3.5);
 lamplight=exp(-dot(delta,delta)*.13);
 }
 if(q.x>275. && q.x<614.){
 vec2 delta=vec2(mod(q.x-274.,12.)-6.,q.y-371.);
 lamplight+=exp(-dot(delta,delta)*.09);
 }
 if(q.y>315.&&q.y<355.)lamplight+=.38*exp(-pow(abs(q.y-334.)*.051,2.)-pow(sideDist*.081,2.));
 float steps=exp(-pow(abs(q.y-317.)*.13,2.))*exp(-sideDist*.073);
 float interior=step(298.4,q.y)*step(q.y,312.5)*step(sideDist,8.7)*step(3.2,worldP.y)*step(worldP.y,5.99);
 outgoingLight+=diffuseColor.rgb*vec3(1.,.67,.32)*(min(1.,dusk*.55)*(.65*lamplight*exp(-max(0.,worldP.y)*.42)+steps*.27)+interior*(.23+.18*dusk));
 #include <opaque_fragment>`)}
  if(floor){
 const compile=material.onBeforeCompile
 material.onBeforeCompile=(shader,r)=>{
 compile(shader,r)
 Object.assign(shader.uniforms,{wet,mirrorTex:{value:mirrorTarget.texture}})
 shader.vertexShader='varying vec4 clipGround;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nclipGround=gl_Position;')
 shader.fragmentShader='varying vec4 clipGround; uniform float wet; uniform sampler2D mirrorTex;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 if(wet>.5&&field<.7){
 vec2 st=clipGround.xy/clipGround.w*.5+.5;st.y=1.-st.y;
 vec3 bump=texture2D(roadTex,q*.51).rgb;
 float rough=smoothstep(.06,.29,texture2D(roadTex,q*.084).g);
 st.y+=(bump.r-bump.g*.62-.07)*.145;
 st.x+=(bump.b-.2)*.022;
 vec3 reflected=texture2D(mirrorTex,st).rgb*.5+texture2D(mirrorTex,st+vec2(0.,.009)).rgb*.25+texture2D(mirrorTex,st-vec2(0.,.009)).rgb*.25;
 float f=1.-abs(normalize(cameraPosition-worldP).y);
 outgoingLight=outgoingLight*.66+reflected*(.065+.45*pow(f,3.))*(.29+.71*rough);
 }
 #include <opaque_fragment>`)
 }}

 material.customProgramCacheKey=()=>floor?'groundPhoto':'brickPhoto'
}

let g=canvas(4096,5120);g.scale(8,8);g.translate(-160,128)
function rect(x,z,w,d,c){g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)}
rect(416,192,512,640,'#89ad61')
for(let i=0;i<130000;i++)rect(160+R()*512,-128+R()*640,R()*2,R(),R()<.5?'#ffffee12':'#0029000c')
function line(p,w,c){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
let roads=[[196,-78,196,179,197,329,197,414,240,420,463,457,660,492],[666,40,656,490],[203,179,342,135,640,32],[269,320,276,317,311,262,317,259,379,258,531,206,550,189,550,72],[269,318,269,390,272,400,280,405,382,425,460,430,610,430,616,425,616,189,650,189],[269,376,615,376],[372,258,372,376],[556,190,556,377],[470,374,470,465],[198,320,269,320],[337,373,337,416],[204,248,272,248],[270,318,268,258,255,241],[343,148,349,159,390,159,396,151,410,149,418,136,462,136],[550,190,620,190],[397,155,397,248],[272,320,371,320],[374,374,372,421],[518,114,546,114],[209,251,209,318],[556,85,611,85]]
g.lineJoin='round';for(let p of roads){line(p,10,'#dbcdb5');line(p,6,'#717876');g.setLineDash([3,3]);line(p,.18,'#fff8cb');g.setLineDash([])}
// North district, local coordinates follow the image with north at negative Z.
const streets=[[208,49,261,36,321,19,384,2],[202,106,257,91,319,75,386,56],[242,-30,256,1,266,36,272,67,284,123,289,152],[288,-40,297,-10,307,25,323,68,331,108,342,135],[363,-125,374,-49,385,-4,402,55,411,76,422,107],[437,-46,453,0,470,25,490,83],[480,-81,489,-50,501,-7,516,11],[532,-84,556,-6,554,16,556,53],[600,-95,608,-75,612,-34,615,-13],[207,20,303,-6,374,-22],[379,-64,599,-124],[407,94,550,46,615,25],[397,48,447,35,498,19,542,6,608,-12],[428,-39,487,-54,551,-71,605,-86],[410,-49,432,-50,448,4,464,53,475,86],[542,7,542,54],[578,-5,588,41],[201,76,269,60,319,47,394,28],[218,-13,306,-32,361,-47]]
for(let [i,p] of streets.entries()){line(p,i===4?9:5,'#e0d3bb');line(p,i===4?5:2.7,'#97988c')}
line([164,191,213,178,342,135,675,20],21,'#c7bba3')
line([164,191,213,178,342,135,675,20],16,'#596166')
for(let a of [-5,-2.5,2.5,5]){g.setLineDash([2.1,2]);line([213,178+a,342,135+a,675,20+a],.13,'#eee9d9')}
g.setLineDash([]);line([213,178,342,135,675,20],.48,'#efc364')
for(let x of [339,345,440,554])for(let i=-7;i<=7;i++)line([x+i*.32-1.5,135-(x-342)*.345+i+.52,x+i*.32+1.5,135-(x-342)*.345+i-.52],.52,'#eee7cf')
for(let z of [223,248,279,307,334,361])line([556,z,615,z],2.5,'#e3d9c3')
for(let p of [[267,290,288,290,309,291,329,290,367,290],[269,345,372,345],[276,372,330,372],[283,375,283,403],[311,260,311,237,306,197,298,170],[306,197,331,192,346,193],[315,258,329,244,346,239],[373,286,395,283,412,283],[467,260,466,239,472,225],[480,255,494,239,517,224],[445,269,429,258,404,257],[440,298,428,317,437,329,454,344],[489,334,506,324,515,303,509,280],[438,290,416,282,405,268],[376,382,445,382],[423,411,423,427],[528,339,556,337],[456,126,464,127,465,218],[337,415,370,409],[470,435,476,445,476,469],[470,435,463,445,463,469]])line(p,2.3,'#d9d4be')
let lake=new Path2D('M384.5 326.5 Q392 325 396 318 Q400 307 403 304 Q407 305 412 311 Q415 315 416 321 Q417 332 427 332.3 Q437 334 439.7 341.5 C440 351 445 354 451 355.4 Q455 356.6 461 353.8 L480 354.4 Q491 357.5 501 350 C508 346 502 337 514 332.6 C528 329 532 323 525.6 311 C519 300 519 286 517.6 274 Q514.3 251 520.7 240 L525.3 240 Q525 251 527 256 Q524 268 532 266 L529.7 277 Q529 291 534.4 289 Q531 299 539 306 Q545 311 540 318 Q541 330 536 333 Q532 339 532 350 L532 365.8 L390.4 366 Q384.4 366 384.5 360 Z')
g.strokeStyle='#dfd6ad';g.lineWidth=4;g.stroke(lake);g.fillStyle='#49a69d';g.fill(lake)
g.beginPath();g.ellipse(469,287,29.6,29.6,0,0,pi*2);g.strokeStyle='#d0c8b6';g.lineWidth=4;g.stroke()
for(let p of [[453,342,438,330,419,324,413,291,422,264,460,240,507,231,514,256,514,300,521,318,512,326,499,337,486,347],[480,257,497,265,501,280,496,303,484,318],[409,277,423,287,439,288]])line(p,1.25,'#dfd5bd')
line([499,279.3,554,279.3],5.6,"#d5d0c2")
rect(471.5,331.5,33,44,'#dfdad0')
for(let i=-2;i<=2;i++)line([471.5+i*8,310,471.5+i*8,353],.46,'#92999a')
for(let z=313;z<354;z+=8)line([455,z,488,z],.46,'#92999a')
const batches=new Map, cube=new T.BoxGeometry,ball=new T.DodecahedronGeometry(1),tube=new T.CylinderGeometry(1,1,1,16),dummy=new T.Object3D,solid=[],lamps=new T.MeshBasicMaterial(),glass=new T.MeshStandardMaterial({color:0x305364,roughness:.26})
let frame=null
const bushMesh=new T.SphereGeometry(1,26,16)
let bv=bushMesh.attributes.position
for(let j=0;j<bv.count;j++){let r=.9+R()*.18;bv.setXYZ(j,bv.getX(j)*r,bv.getY(j)*r,bv.getZ(j)*r)}
bushMesh.computeVertexNormals()
const hedge=new T.MeshLambertMaterial({map:crop(30,98,497,190,51),color:0xbdcc9d})
hedge.map.repeat.set(3,2)

function put(geo,x,y,z,w,h,d,c,a=0){
if(geo===ball&&c!==lamps){geo=bushMesh;c=hedge}
let m=typeof c==='object'?c:null,k=geo.uuid+(m?.uuid||'')
if(!batches.has(k))batches.set(k,{geo,m:m||new T.MeshLambertMaterial(),items:[]})
dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix();if(frame)dummy.matrix.premultiply(frame)
batches.get(k).items.push([dummy.matrix.clone(),new T.Color(m?'white':c)])}
function box(...args){put(cube,...args)}
function sign(s,x,y,z,w,h,bg='#713e32'){
let c=canvas(1024,160);c.fillStyle=bg;c.fillRect(0,0,1024,160);c.fillStyle='#fff2bf';c.font='bold 117px KaiTi,serif';c.textAlign='center';c.fillText(s,512,120,970)
let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex(c)}));o.position.set(x,y,z);if(frame)o.applyMatrix4(frame);scene.add(o)}
function shadow(x,z,w,d){rect(x+w*.14,z-d*.17,w*1.1,d*1.1,'#22382149')}
// Repeating bays use separately drawn masonry, glass and night illumination.
const panels=new Map,pane=new T.PlaneGeometry()
function facade(type,n,bays){
const key=[type,n,bays].join('/')
if(panels.has(key))return panels.get(key)
let nx=Math.min(8,bays),ny=Math.min(6,n),c=canvas(nx*128,ny*112),e=canvas(nx*128,ny*112)
let seed1=51+type,rand=()=>((seed1=seed1*16807%2147483647)/2147483647)
function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
e.fillStyle='#000';e.fillRect(0,0,nx*128,ny*112)
for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){
c.save();c.translate(128*a,112*b)
let color=['#ccab8a','#b65a42','#b48468','#ddd6c7','#905242'][type]
fill(0,0,128,112,color)
for(let j=0;j<28;j++)for(let i=-1;i<11;i++)fill(i*12+j%2*6,j*4,11.5,3.6,rand()<.5?'#3a0a0012':'#fff2d619')
if(type===1){fill(15,0,98,112,'#dab798');for(let i=0;i<5;i++)fill(15,i*23,98,1,'#80514259')}
let x=[18,23,20,15,12][type],y=13,w=128-2*x,h=type===3?84:70
fill(x-5,y-3,w+10,h+8,'#eedfc5');fill(x-3,y-2,w+6,h+4,'#604c42')
let grad=c.createLinearGradient(0,14,0,87)
grad.addColorStop(0,['#617883','#859ba1','#465965','#60757b'][Math.floor(rand()*4)]);grad.addColorStop(1,'#20313b')
fill(x,y,w,h,grad);fill(x,y,w,8,'#0004')
if(rand()<.68){let width=rand()*w*.56;fill(x,y,width,h,'#e8dcc686');for(let t=1;t<width;t+=4)fill(x+t,y,1.5,h,'#31293133')}
let warm=rand()<.53
for(let j=0;j<3;j++){
let u=x+j*w/3
fill(u,y,2,h,'#e5e0d4');fill(u+2,y,1,h,'#142128')
if(warm){e.fillStyle=rand()<.8?'#ffd298':'#ffffed';e.fillRect(a*128+u+3,b*112+y+2,w/3-4,15);e.fillRect(a*128+u+3,b*112+y+20,w/3-4,h-22)}
}
fill(x,y+17,w,2.3,'#f3e6d7');fill(x-5,y+h+4,w+10,3,'#fbebd6');fill(x-4,y+h+7,w+10,5,'#2e151442')
fill(0,0,128,4,'#54302140');fill(0,109,128,3,'#fff5dc8c')
c.globalAlpha=.44;c.globalCompositeOperation='multiply'
c.drawImage(photos.wall,0,0,768,768,0,0,128,112)
c.globalCompositeOperation='source-over'
if(type===1){
 c.globalAlpha=.32;c.drawImage(photos[8],0,0,19,24,13,0,102,109)
}else if(type===2){
 c.globalAlpha=.31;c.drawImage(photos[9],80*(a%4),0,79,211,16,3,96,105)
}
c.restore()}
let map=tex(c),glow=tex(e)
for(let m of [map,glow]){m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(bays/nx,n/ny)}
let mat=new T.MeshLambertMaterial({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:0})
mat.onBeforeCompile=shader=>{
 shader.uniforms.clouds={value:clouds};shader.uniforms.phase=phase
 shader.fragmentShader='uniform sampler2D clouds;uniform float phase;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 vv=normalize(vViewPosition);
 vec3 refdir=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
 vec2 st=vec2(atan(refdir.x,-refdir.z)/6.2831853+.246,.5+max(.02,refdir.y)*.36);
 vec3 sheen=texture2D(clouds,st).rgb;
 float skyPart=smoothstep(-.2,.12,refdir.y);
 float shine=(.025+.18*pow(1.-abs(dot(normal,vv)),2.))*(1.-smoothstep(.085,.22,diffuseColor.r));
 outgoingLight+=sheen*shine*skyPart*(1.-phase*.47);
 #include <opaque_fragment>`)}
panels.set(key,mat);return mat}
const residences=[]
function architecture(x,z,w,d,n,name,brick){
if(frame&&w>7&&d>3)residences.push([frame.elements[12],frame.elements[14],w,d,n*1.9,Math.atan2(frame.elements[8],frame.elements[0])])
const H=1.9*n,front=z+d/2,school=!frame&&(z>185&&x<390||x>=565&&x<615&&z>=195&&z<370),tower=name==='逸夫楼',museum=name==='中国轻工业博物馆'
const type=tower?3:museum?4:school?1:frame?2:0,wall=school?'#b65940':tower?'#e2d9cb':museum?'#8a4131':brick
box(x,H/2,z,w,H,d,wall)
for(let side of [-1,1]){
put(pane,x,H/2,z+side*(d/2+.021),w,H,1,facade(type,n,Math.max(1,Math.round(w/2.45))),side===1?0:pi)
put(pane,x+side*(w/2+.021),H/2,z,d,H,1,facade(type,n,Math.round(d/2.45)),side*pi/2)
}
box(x,H+.04,z,w+.28,.19,d+.3,'#e5d5c1');box(x,H+.19,z,w-.46,.12,d-.46,frame?'#a4a295':school?'#a19888':'#98968b')
for(let side of [-1,1]){
box(x,H+.29,z+side*d/2,w+.1,.42,.18,wall)
box(x+side*w/2,H+.29,z,.18,.42,d,wall)
box(x,H+.54,z+side*d/2,w+.31,.1,.32,'#f1e1c6')
}
box(x,H+.56,z,Math.min(3.6,w*.55),.71,d*.42,'#bfa48c')
box(x,H+.96,z,Math.min(3.6,w*.55)+.2,.09,d*.42+.28,'#d1cebf')
if(w>9&&n>1){
 let count=Math.max(1,Math.round(w/9))
 for(let j=0;j<count;j++){
 let u=x+w*((j+.5)/count-.5),v=z-d*.29
 box(u,H+.48,v,2.9,.44,1.55,'#b1aea5')
 for(let k of [-.87,0,.87]){
 put(tube,u+k,H+.72,v,.351,.075,.351,'#555d5e')
 put(tube,u+k,H+.76,v,.11,.02,.11,'#a5a193')}
 box(u,H+.32,z+d*.27,Math.min(7,w*.5),.11,.38,'#bcb6a9')
 }}
if(w<8)return
if(school){
let count=Math.round(w/2.45)
for(let j=0;j<=count;j++)box(x-w/2+j*w/count,H/2,z,.27,H,d+.45,wall)
for(let i=0;i<n;i++)box(x,i*1.9+.1,z,w+.12,.16,d+.27,'#b65941')
for(let side of [-1,1]){
let u=x+side*(w/2-1.7)
box(u,H+.1,front+1,3.85,.63,2.5,wall)
for(let a of [-1.7,1.7])box(u+a,H/2,front+2,.4,H,.48,wall)
for(let j=1;j<n;j++){
let h=j*1.9
box(u,h,front+1,3.26,.16,2,'#dec4a4')
for(let k=0;k<3;k++)box(u,h+.23+k*.19,front+1.96,3.2,.044,.052,'#666461')
for(let k=-1.4;k<=1.4;k+=.45)box(u+k,h+.32,front+1.96,.04,.64,.042,'#696963')
}}
box(x,H-.28,z,w,.68,d+.46,wall)
for(let i=-count+1;i<count;i++)box(x+i*w/(2*count),H-.35,front+.25,.25,.6,.04,'#5b392e')
}
if(tower){
for(let side of [-1,1])box(x+side*(w/2-.94),H*.5,z,1.95,H+1,d+.42,'#904633')
box(x,H/2,front+.4,6,H,.89,glass)
for(let j=-3;j<=3;j++)box(x+j,H/2,front+.89,.09,H,.1,'#ddd5bd')
for(let j=1;j<=n;j++)box(x,j*1.9,front+.89,6,.13,.15,'#ddd5bd')
}
for(let a of [-2.28,2.28])box(x+a,1.4,front+.72,.54,2.8,1.6,wall)
box(x,1,front+.45,4.1,2,.17,glass)
for(let j=-2;j<2;j++){
 box(x+j+.5,1.52,front+.58,1,.045,.08,'#999687')
 box(x+j+.5,.21,front+.58,.97,.35,.045,'#6c6e6d')
}
box(x,2.01,front+1.65,3.7,.035,.15,lamps)
for(let i=-2;i<=2;i++){box(x+i,.99,front+.57,.07,1.98,.1,'#eee6d9');if(i<2)box(x+i+.82,.88,front+.67,.035,.46,.05,'#e3bf83')}
box(x,2.07,front+1.2,5.6,.2,2.65,'#ebd6b7')
box(x,2.18,front+1.2,5.7,.08,2.69,'#796e5e')
for(let i=0;i<3;i++)box(x,.13-i*.045,front+.82+i*.4,4.7,.26-i*.09,.4,'#c9bfb3')
if(name)sign(name,x,2.68,front+1.62,5.1,.85,museum?'#724231':'#67342a')
}
function block(x,z,w,d,n,name,brick='#b57a59'){
let H=n*1.9;solid.push(frame?[frame.elements[12],frame.elements[14],w,d,Math.atan2(frame.elements[8],frame.elements[0])]:[x,z,w,d,0]);shadow(x,z,w,d);rect(x,z,w,d,'#c4b69a')
architecture(x,z,w,d,n,name,brick)}
const roofPatches=[
 [[14,16,164,31],[14,32,132,61]],
 [[37,116,170,153]],
 [[39,221,166,265],[24,250,39,265]],
 [[36,347,165,357],[38,357,148,370],[53,371,140,390]],
 [[39,462,155,482],[36,483,165,506]],
 [[13,562,134,589],[13,590,153,606]]
]
const labRows=[[589.2,209.8,41.8,12.1],[589.1,234.1,42,11.2],[588,262.1,44.8,14.1],[588.8,292.8,42.3,13.6],[589.3,321.8,41.2,12.5],[588.8,346.5,41.8,12.1]]
for(const [i,[x,z,w,d]] of labRows.entries()){
 block(x,z,w,d,6,'实验楼 '+String.fromCharCode(65+i))
 for(let [l,t,r,b] of roofPatches[i]){
 let nx=Math.max(1,Math.round((r-l)/6)),nz=Math.max(1,Math.round((b-t)/11))
 let dx=(r-l)/4/nx,dz=(b-t)/4/nz
 for(let a=0;a<nz;a++)for(let j=0;j<nx;j++)box(565+l/4+dx*(j+.5),12.82,200+t/4+dz*(a+.5),dx-.052,.14,dz-.145,j%3?'#495967':'#556979')
 }
 if(i===1||i===4)for(let j=0;j<5;j++)box(i===1?572.7:571,9.94,(i===1?239.7:329.7)+j*1.77,3.15,.16,1.68,'#525f69')
}
for(let [x,z,w,d] of [[571.2,222,6.1,12.9],[572,248.4,4.6,14.8],[571.1,277.6,6,16.9],[572.2,307.5,4.5,16],[572.3,334.4,5.2,12.4],[603.6,248.6,13,14],[604,307.4,12,14.8]])block(x,z,w,d,4)
for(let [x,z,w,d,n,t] of [[348.6,274.6,63,10.6,5,'教学一号楼'],[330.1,301.9,61.2,12.2,5,'教学二号楼'],[326.6,332.4,76.8,10.8,6,'教学三号楼'],[300.8,357.3,41.3,11.4,5,'教学四号楼'],[300.2,383.8,40.2,12.2,5,'教学五号楼'],[396.6,400.4,41.9,20.2,6],[435.3,396.2,20.8,12,12,'逸夫楼'],[504.7,396.8,26.4,12.8,5,'行政楼'],[578.5,404.8,43,9,5],[541.5,346.1,12.8,13.9,3,'中国轻工业博物馆'],[541,358.8,15.8,10.3,3],[234.6,304,42.3,11.1,5],[236,357.4,27,6,6],[600,151.7,35,23,4]])block(x,z,w,d,n,t)
function local(x,z,a,draw){
frame=new T.Matrix4().makeRotationY(a).setPosition(x,0,z)
g.save();g.translate(x,z);g.rotate(-a);draw();g.restore();frame=null
}
const tire=new T.CylinderGeometry(1,1,1,12).rotateZ(pi/2),shell=new T.SphereGeometry(1,9,6),fork=new T.CylinderGeometry(.8,1,1,7).rotateX(-.29)
function wing(x,z,w,d,n,a=.264,label='',style=0){
local(x,z,a,()=>{
rect(0,0,w+4,d+6,'#cdc4aa')
block(0,0,w,d,n,label,['#b99a7a','#9e6048','#bc8f71','#c39e7d'][style])
let H=n*1.9
for(let u=-w*.37;u<w*.4;u+=w*.24){
box(u,H+.71,-1,3.5,.76,2.6,'#c8bca9')
box(u,H+1.13,-1,3.9,.18,2.9,'#e2ddca')
}
if(style===1||style===2){
for(let i=-w/2+2;i<w/2-1;i+=3.7){
if(Math.abs(i)<3)continue
box(i,H/2,d/2+.24,.29,H,.8,'#f7ebd6')
for(let j=1;j<n;j++){
box(i+1,j*1.9+.05,d/2+.38,1.95,.13,.93,'#fff1d9')
box(i+1,j*1.9+.36,d/2+.8,1.96,.51,.07,'#83999e')
box(i-.72,j*1.9+.59,d/2+.35,.48,.36,.34,'#eee4cf')
}}
for(let i=-w*.42;i<=w*.42;i+=.84)if(Math.abs(i)>4){
let c=['#f0b134','#327889','#345046','#a7b2b5'][Math.floor(R()*4)]

let base=d/2+2.08+.21*sin(i*41+x),dark='#25282c'
for(let v of [-.36,.36]){
 put(tire,i,.134,base+v,.085,.134,.134,dark)
 put(tire,i,.134,base+v,.096,.076,.076,'#95948d')
}
box(i,.164,base,.221,.055,.64,dark)
put(shell,i,.28,base-.257,.164,.138,.262,c)
put(shell,i,.398,base-.238,.158,.064,.245,dark)
put(fork,i,.348,base+.294,.038,.461,.038,'#8a8b89')
put(shell,i,.323,base+.301,.127,.148,.078,c)
box(i,.565,base+.23,.396,.038,.046,dark)
put(shell,i,.546,base+.267,.098,.071,.067,c)
put(shell,i,.544,base+.304,.074,.047,.039,'#e8e7dd')
if(sin(i*21)>.11){box(i,.462,base+.382,.275,.129,.176,'#474947');box(i,.53,base+.382,.241,.018,.146,'#1e2425')}

}}
if(style===3)for(let i=-w/2+2;i<w/2;i+=4){box(i,1.9,d/2+.71,3.88,.27,1.72,i%3>1?'#984137':'#245954');box(i,.92,d/2+.31,3.48,1.74,.15,glass)}
})}
// Individual roof centroids, west to east
for(let [x,z,w] of [[231,7,44],[230.3,34.6,42],[229.6,65,41],[230.2,93.6,41],[230,117,36],[278.7,-4.3,41],[279.4,26.6,29],[283.1,51.4,44],[305.1,74,21],[327,68.6,13],[316.4,-13.5,28],[317.7,12.4,42],[324.3,37.4,31],[361.7,3.1,42],[367.1,28.7,44],[373,54,12]])wing(x,z,w,8.6,6,.246,'',2)
for(let [x,z,w] of [[239,-19,51],[285,-33,37],[287,126,35],[352,99,36],[390,86,18]])wing(x,z,w,11,15,.28,'',2)
for(let [x,z,w,d,a] of [[425.2,11.7,43,9.4,.27],[431.2,31.9,42,9,.263],[458.9,49.1,41.2,9.3,.335],[465,68.9,42,9.6,.335],[474.7,-16.3,42,9.8,.271],[479.8,6.3,31.8,8.7,.265],[514.7,30.1,41.5,9.35,.338],[516,51.1,41.7,9.45,.34],[504,-72.4,47.8,10,.27],[522.4,-53.2,39,10,.27],[526.4,-29.3,40.5,10,.283],[531,-9.2,31,8.6,.287],[559.4,-87.3,47,10,.28],[583,-48.3,31.8,9.6,.273],[583.8,-27.2,32,9.4,.28],[633,-70,33,10,.28],[633,-47,33,10,.28]])wing(x,z,w,d,6,a,'',1)
wing(538.3,34.9,9.2,22,5,.34,'',1)
for(let [x,z,w,d,n,t] of [[418,-14.3,36,23,3,'学生餐厅'],[470.1,-35.1,34,14.6,3,'生活服务中心'],[444.4,-64,45,19,3,'沁园'],[607,4,55,24,4,'学生餐厅'],[428,74.6,13.7,28.5,2,'校园超市'],[405,-46.4,30,29,3,''],[402,-76,35,10,4,'']])wing(x,z,w,d,n,.278,t,3)
local(564,20,.31,()=>{
rect(0,0,30,48,'#ddceb5')
for(let i=-14;i<=14;i+=4)line([i,-23,i,23],.22,'#a99b89')
for(let j=-22;j<=22;j+=4)line([-15,j,15,j],.22,'#a99b89')
for(let i of [-12,12])for(let z=-18;z<=18;z+=6){
box(i,.32,z,1.6,.64,3,'#b4a18d');put(ball,i,.85,z,.93,.65,1.63,'#55803c')
box(i*.8,.41,z,.66,.18,2.7,'#844e2b');box(i*.8,.22,z,.4,.44,1.85,'#454844')
}})
for(let [x,z,w,a] of [[230,213,48,.97],[258,182,37,.36],[303,161.4,52,.327],[364.6,139.1,48,.338],[442.8,111.4,62,.334]])wing(x,z,w,11.2,6,a,'',3)
for(let [x,z,w,d,n] of [[238,274.8,35,10.5,5],[245,262,17,7.4,4],[213.7,289.7,8.3,40.5,4],[260,282,8,41,4],[333,287.6,6.3,16.6,5],[371.3,294,4.9,28.7,5],[325.5,348.5,7.8,21.3,5],[358,352.4,4.2,28.4,5],[338.7,361.1,34.3,9.5,4],[224.3,372.5,7,23,5],[214.8,368.4,8,51,5],[259,365,9.4,51,5],[238,395,52,6.4,5],[236.1,336.8,42.4,10.1,5],[240,382.7,24,6.7,5],[240,408.2,36,9.5,4],[534.6,233.1,14.3,12.5,3],[539.8,249.4,16,18.8,3],[548.4,216,10,12.4,3],[596,82.6,41,8,4],[590.2,102.5,7.6,31,4],[632,109,6,43,4],[608,117.5,30,4,3],[611,445,36,20,5],[543.3,442.3,76.7,18,5],[229,137.4,41,10.5,4]])block(x,z,w,d,n)
function bridgeHeight(t){return Math.min(3.55,Math.max(0,(21-Math.abs(t))*.37))}
local(399,115,.32,()=>{
rect(0,0,4.3,42,'#d4e2e6')
for(let i=-42;i<=42;i++){
let t=i/2,y=bridgeHeight(t)
box(0,y-.15,t,4.4,.3,.52,'#c5cdd0')
for(let a of [-2.1,2.1]){
box(a,y+.65,t,.1,.1,.57,'#f3fbff');box(a,y+.31,t,.08,.65,.08,'#8a989e')
box(a,y-.12,t,.22,.6,.55,'#edf2ef')
if(i%12===0){put(tube,a,y+.97,t,.055,1.94,.055,'#445462');put(ball,a,y+1.96,t,.16,.16,.16,lamps)}
}}
for(let t of [-10,10])for(let a of [-1.55,1.55])put(tube,a,1.56,t,.27,3.12,.27,'#a9b0ac')
})
for(let x=220;x<630;x+=9)local(x,135-(x-342)*.344,.33,()=>{
for(let a of [-8,8]){put(tube,0,2.2,a,.07,4.4,.07,'#4f5654');box(0,4.4,a*.91,.22,.15,1.6,lamps)}
if(R()<.58){let z=(R()<.5?-1:1)*(1.3+2.5*Math.floor(R()*3));box(0,.42,z,2.45,.58,1.07,['#eef0ec','#315268','#7c2c22','#acb2ad'][Math.floor(R()*4)]);box(0,.82,z,1.37,.39,1,'#3b4d58');for(let a of [-.8,.8])box(a,.24,z,.45,.45,1.13,'#252729')}
})
for(let i=0;i<100;i++){let x=110+R()*660,z=i<50?-223+R()*30:530+R()*100;let H=18+R()*32;box(x,H/2,z,14,H,12,'#c9baa7');for(let y=2;y<H;y+=1.8)box(x,y,z,14.1,.87,12.1,'#657987');for(let k=-6;k<=6;k+=3)box(x+k,H/2,z,.78,H,12.4,'#d9d1bf')}
// Elevated railway at the northern edge
local(398,-126,.26,()=>{
for(let z of [-4.4,4.4]){
box(0,5.8,z,540,1.35,7.8,'#919795')
for(let x=-265;x<270;x+=14)box(x,2.7,z,1.8,5.4,4.5,'#a3aaa6')
for(let a of [-3.8,3.8])box(0,6.75,z+a,540,.85,.24,'#d1d2cc')
for(let a of [-2.5,-1.6,1.6,2.5])box(0,6.54,z+a,540,.18,.12,'#444444')
}})
for(let [x,z,w,d] of [[523,401.6,10,24],[547.8,400,7,21.7],[556.5,393,12,13],[576,388,7.8,23.7],[607,388.7,7,26.4],[591.6,383.5,23.7,10],[537,390.6,22,8.6],[534.6,409.2,16,8],[623,250,7,56],[647,251,6,47],[634,226,15,5],[634,275,15,5],[630,342,20,28],[633,404,28,24]])block(x,z,w,d,5)
// Surveyed sports courts in image coordinates
function track(x,z,w,d,main){
 g.save();g.translate(x,z)
 for(let j=-1;j<=8;j++){let dw=j<0?(main?-3.2:-.7):j*.62
 g.beginPath();g.roundRect(-w/2+dw,-d/2+dw,w-2*dw,d-2*dw,w/2-dw)
 g.fillStyle=j<0?'#80aaa9':j===8?(main?'#5a8848':'#a39871'):main?'#be715b':'#a85538'
 g.fill();g.strokeStyle='#f8eace';g.lineWidth=.082;g.stroke()}
 let fw=main?35.7:33,fd=main?54.9:53.4
 for(let j=0;j<12;j++)rect(0,fd*((j+.5)/12-.5),fw,fd/12,main?(j%2?'#437441':'#477d45'):(j%2?'#999769':'#a09c73'))
 g.strokeStyle='white';g.lineWidth=.136;g.strokeRect(-fw/2,-fd/2,fw,fd);line([-fw/2,0,fw/2,0],.14,'white')
 for(let a of [-1,1]){let v=a*fd/2;g.strokeRect(-10,v,20,-8.3*a);g.strokeRect(-4.6,v,9.2,-2.8*a)
 for(let s of [-1,1])box(x+s*1.82,.63,z+v,.08,1.26,.08,'white')
 box(x,1.25,z+v,3.7,.08,.08,'white')}
 g.beginPath();g.arc(0,0,4.6,0,2*pi);g.stroke();g.restore()
}
track(503.8,158.4,51.8,90.6,true);track(374,206.1,48.6,87.2,false)
for(let x of [473,535])for(let z of [128,186]){
 put(tube,x,6,z,.16,12,.16,'#757d80');box(x,12,z,3.25,1.5,.4,'#444d53')
 for(let i=-2;i<=2;i++)for(let a of [-.32,.32])box(x+i*.62,12+a,z+.26,.49,.45,.1,lamps)}
for(let j=0;j<10;j++)for(let a of [-1,1])box(503.9+a*(29.6+j*.63),.27*j,158.7,.65,.51,49,j%3?'#d4cfae':'#eeece1')
box(467,5.8,156.6,9,.34,20.1,'#647884')
for(let v of [148,154,160,166])box(464,3,v,.26,6,.26,'#555963')
for(let x of [601.8,619.2]){rect(x,102,16,24,'#488548');g.strokeRect(x-7,91,14,22);line([x-7,102,x+7,102],.12,'white')}
rect(430,192.5,60,57,'#526675')
for(let j=0;j<4;j++)for(let i=0;i<(j<2?6:4);i++){
 let x=j<2?405.9+9.24*i:431.3+8.69*i,z=[171.9,187.1,204.4,217.3][j],h=j<2?6.72:5.95
 rect(x,z,8.74,h*2+.75,'#465d7a');g.strokeStyle='#eae3cf';g.lineWidth=.095;g.strokeRect(x-3.62,z-h,7.24,2*h);line([x-3.62,z,x+3.62,z],.088,'white')
 g.beginPath();g.arc(x,z,.94,0,pi*2);g.stroke()
 for(let a of [-1,1]){rect(x,z+(h-1.3)*a,2.48,2.6,'#ba735c');g.strokeRect(x-1.24,z+h*a,2.48,-2.6*a)
 box(x,1,z+(h+.38)*a,.12,2,.12,'#285051');box(x,1.88,z+h*a,1,.64,.1,'white');box(x,1.68,z+(h-.24)*a,.32,.08,.37,'#bd4727')}}
for(let [x0,z0,n,m] of [[424.4,152,5,1],[404.9,204.7,3,2]])for(let j=0;j<m;j++)for(let i=0;i<n;i++){
 let x=x0+i*7.72,z=z0+j*15.45
 rect(x,z,7.68,15.42,'#47714c');rect(x,z,5.7,11.9,'#426384')
 g.strokeStyle='#eee7c9';g.strokeRect(x-2.85,z-5.95,5.7,11.9);g.strokeRect(x-2.28,z-3.2,4.56,6.4);box(x,.29,z,6,.58,.035,'#bcc4c4')}
for(let j=0;j<3;j++)for(let i=0;i<12-j*3;i++){
 let x=402.8+i*4.35,z=227.8+j*5;rect(x,z,4,4.65,'#64864f');box(x,.38,z,1.43,.08,.78,'#336277');box(x,.18,z,.4,.38,.4,'#444d58')}
for(let j=0;j<46;j++)box(564,2.8,106+j*1.55,4.6,.22,1.5,'#ecedda')
for(let j=0;j<12;j++)box(564,1.37,106+j*6.2,.24,2.75,.24,'#606456')
// Western service yard and north edge of teaching district
rect(260,224,33,32,'#92998a')
for(let [x,z,w,d] of [[244,234,10,10],[255,230,8,14],[266,217,11,14],[252,219,4,9],[263,207,9,4]]){
 rect(x,z,w+.6,d+.6,'#88857a')
 box(x,.42,z,w,.84,d,'#a3a399');box(x,.88,z,w-.6,.1,d-.6,'#495d56')
 box(x,.99,z,.21,.12,d,'#adaeac');box(x,.97,z,w,.14,.15,'#adaeac')}
put(tube,266,.45,233,6.2,.9,6.2,'#8c8e84')
put(tube,266,.93,233,5.7,.1,5.7,'#35483c')
box(266,1.07,233,.32,.2,11.7,'#c1c5bd',.33)
wing(268,195,21,9,2,0,'',0)
for(let x of [299,317,330])line([x,186,x,244],1.6,'#cebb99')
for(let z of [212,245])line([288,z,336,z],1.6,'#c8b69e')
for(let p of [[211,152,264,139],[214,145,243,138],[377,-57,432,-75],[488,77,541,60],[576,42,617,29],[631,75,631,192],[568,195,615,195],[279,409,413,429],[491,456,600,456]])line(p,3.2,'#ada99f')
for(let x of [455,488])line([x,378,x,427],3.7,'#cfcaaf')
for(let a=0;a<22;a++)line([500+a*4,454,500+a*4,459],.14,'#f4ecd9')
const stone='#e4cfb2',white='#fff3dc'
function ring(r,y,h,w,mat,start=0,len=2*pi){
let sh=new T.Shape;sh.absarc(0,0,r,start,start+len);sh.absarc(0,0,r-w,start+len,start,true)
let o=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:80}),typeof mat==='object'?mat:new T.MeshLambertMaterial({color:mat}))
o.castShadow=true;o.receiveShadow=true;o.rotation.x=-pi/2;o.position.set(469,y,287);scene.add(o)}
ring(27,0,3,16,stone);ring(24.12,3,3.05,13.12,glass,-.878,pi*2-1.386)
for(let side of [-1,1]){
 box(469+side*8.78,4.64,307,.34,2.75,10.4,stone)
 box(469+side*12.52,4.6,307.24,7.65,2.91,.29,glass)
}
ring(24.12,6.05,9.95,13.12,glass)
const reflection=canvas(768,512)
let skyColor=reflection.createLinearGradient(0,0,0,512)
skyColor.addColorStop(0,'#49748a');skyColor.addColorStop(.6,'#91adb6');skyColor.addColorStop(1,'#28444b')
reflection.fillStyle=skyColor;reflection.fillRect(0,0,768,512)
for(let i=0;i<56;i++){let x=i*14,h=54+42*sin(i*.6)+24*cos(i*2.4);reflection.fillStyle='#28434a78';reflection.fillRect(x,512-h,15,h)}
for(let i=0;i<13;i++){reflection.fillStyle=i%3?'#0e2e3b16':'#d0dfe914';reflection.fillRect(i*59,0,59,512)}
reflection.globalAlpha=.72;reflection.drawImage(photos[30],65,70,865,271,0,0,768,368)
reflection.drawImage(photos[30],65,470,865,138,0,368,768,144)
reflection.globalAlpha=.48;reflection.fillStyle='#132c3c';reflection.fillRect(0,0,768,512)
let curtain=new T.MeshLambertMaterial({map:tex(reflection)}),wallWindow=new T.Mesh(new T.PlaneGeometry(17.49,8.32),curtain)
wallWindow.position.set(469,11.9,312.045);scene.add(wallWindow)
g.beginPath();g.arc(465,280,27,0,7);g.fillStyle='#20352a69';g.fill()
for(let j=0;j<=5;j++){let r=25.9-j*.04
ring(r,3+j*2.6,.45,r-15,white,-1.13,5.4)
ring(12,3+j*2.6,.55,1,white)
for(let i=0;i<90;i++){let a=i*pi/45
if(j<5&&i>6&&i<84){
 box(469+sin(a)*(r-.84),4.55+j*2.6,287+cos(a)*(r-.84),.22,2.55,1.7,stone,a)
 let b=a+pi/90
 for(let q of [.8,1.21])box(469+sin(b)*24.46,3+j*2.6+q,287+cos(b)*24.46,1.67,.046,.084,'#b0aaa0',b)
 for(let q of [-.018,.018])box(469+sin(b+q)*24.21,4.55+j*2.6,287+cos(b+q)*24.21,.048,2.32,.07,'#888881',b)
}
if(j===5)box(469+sin(a)*11,9,287+cos(a)*11,.28,14,.5,stone,a)
if(j===5&&i%3===0)box(469+sin(a)*19,16.65,287+cos(a)*19,.42,.52,15,white,a)
}}
ring(26.1,16,.48,15.1,'#67787e')
for(let i=0;i<60;i++){
let a=i*pi/30
if(i<4||i>56)continue
for(let j=0;j<3;j++){
let r=16+j*3.53
box(469+sin(a)*r,16.56,287+cos(a)*r,r*.099,.13,3.42,j===2?'#596873':'#394b58',a)
}
}
for(let j=0;j<5;j++){
let y=3+j*2.6,r=25.9-j*.04
ring(r-.07,y+.44,.11,.2,'#938572',-1.13,5.4)
ring(r-.05,y+.54,.055,.1,'#bcb09e',-1.13,5.4)
ring(r-.19,y+.56,.075,.14,'#817565',-1.13,5.4)
ring(r-.19,y+1,.055,.12,'#aca698',-1.13,5.4)
ring(24.19,y+1.97,.075,.15,'#c4c7bf',-1.13,5.4)
for(let i=7;i<83;i++){
let a=(i+.5)*pi/45
box(469+sin(a)*24.17,y+1.38,287+cos(a)*24.17,.062,2.31,.12,'#acaea2',a)
box(469+sin(a)*(r-.2),y+.74,287+cos(a)*(r-.2),.047,.53,.07,'#8c8278',a)
}}
for(let i=7;i<84;i++){
let a=i*pi/45
box(469+sin(a)*27,1.48,287+cos(a)*27,1.04,1.58,.16,glass,a)
box(469+sin(a)*27.1,1.54,287+cos(a)*27.1,.058,1.55,.09,stone,a)
box(469+sin(a)*27.14,.62,287+cos(a)*27.14,1.35,.13,.27,white,a)
}
ring(27.25,2.67,.17,.58,white)
ring(27.1,0,.36,.28,'#9e8c79')
for(let a of [-9.42,-4.82,4.82,9.42]){
for(let j=0;j<24;j++){
let y=3.1-j*.134,z=314+j*.41
box(469+a,y+.62,z,.07,.086,.48,'#cbc6b5')
if(j%3===0)box(469+a,y+.32,z,.073,.69,.075,'#999b96')
}}
for(let a of [-11.7,11.7])for(let j=0;j<5;j++){
let z=315.2+j*1.98,y=2.75-j*.56
box(469+a,y/2,z,3.42,y,2,stone)
box(469+a,y+.1,z,3.55,.22,2.08,white)
for(let k=-1;k<=1;k++)put(ball,469+a+k,y+.53,z,.8,.62,.86,'#578146')
}
;ring(26.1,16.45,.42,.65,white);ring(14,16.45,.45,2,white);ring(23,16.45,.4,.48,white)
for(let s of [-1,1])box(469+s*10.8,9.5,310,1.3,13,3,stone)
box(469,3,312,23,.4,6,white)
for(let a of [-1,1]){
 for(let j=0;j<4;j++){
 let x=469+a*(2.57+1.62*j)
 box(x,4.5,312.2,1.54,.047,.065,'#d3c6a9')
 box(x,3.52,312.2,1.55,.08,.065,'#a19782')
 box(x+a*.34,4.22,312.27,.044,.6,.07,'#ccc1b4')
 }}
box(469,3.23,313.33,3.61,.036,1.6,'#743c36');box(469,6.1,312,18,.32,5,'#889da0');sign('陕 西 科 技 大 学 图 书 馆',469,7.5,312.2,16,1.8,'#203846')
for(let j=-6;j<=6;j++){
 box(469+j*1.36,11.85,312.148,.034,8.12,.025,'#303e46')



box(469+j*1.36,11.6,312.11,.09,8.5,.16,'#859391')}
for(let y=8.8;y<16;y+=1.25)box(469,y,312.11,17,.065,.1,'#9ca296')
for(let j of [-8,-4,4,8])put(tube,469+j,4.6,314,.16,3,.16,white)
for(let j=0;j<24;j++)box(469,1.55-j*.067,314+j*.41,19,3.1-j*.134,.5,stone)
// Walkable entrance gallery. Dimensions and furniture placement are approximate.
const ceilingLight=new T.MeshBasicMaterial({color:0xfff6de}),wood='#916442'
function wallArt(k,u,v,w,h,x,y,z,width,height,angle=0){
 const c=canvas(768,512);c.drawImage(photos[k],0,0,w,h,0,0,768,512)
 const m=new T.MeshBasicMaterial({map:tex(c),color:0xece8df})
 put(pane,x,y,z,width,height,1,m,angle);return m
}
const entryGlass=new T.MeshPhysicalMaterial({color:'#5a848c',roughness:.22,transparent:true,opacity:.45,depthWrite:false})
const foyerTile=canvas(512,512)
foyerTile.drawImage(photos[27],0,0,62,38,0,0,512,512)
foyerTile.fillStyle='#eee9dfbf';foyerTile.fillRect(0,0,512,512)
foyerTile.strokeStyle='#5a514d96';foyerTile.lineWidth=5;foyerTile.strokeRect(0,0,512,512)
const tileMap=tex(foyerTile);tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(20,16)
let floorMat=new T.MeshStandardMaterial({map:tileMap,roughness:.27})
floorMat.onBeforeCompile=program=>{
program.uniforms.dusk=phase
program.fragmentShader='uniform float dusk;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 p=(vMapUv/vec2(20.,16.)-.5)*vec2(17.9,13.8);
 vec2 pc=vec2(abs(p.x)-2.8,mod(p.y+2.,4.)-2.);
 vec2 pt=vec2(max(0.,abs(abs(p.x)-5.55)-.93),mod(p.y+2.,4.)-2.);
 float occlusion=1.-.63*exp(-dot(pc,pc)*3.)-.39*exp(-dot(pt,pt)*1.9);
 float rim=clamp(min(8.65-abs(p.x),6.9-abs(p.y)),0.,1.);
 outgoingLight=(outgoingLight+diffuseColor.rgb*vec3(.26,.22,.18)*(1.+dusk*.46))*occlusion*mix(.52,1.,rim);
 #include <opaque_fragment>`)}
let deck=new T.Mesh(new T.PlaneGeometry(17.9,13.8),floorMat)
deck.rotation.x=-pi/2;deck.position.set(469,3.225,305.5);deck.receiveShadow=true;scene.add(deck)
box(469,5.97,305.1,18,.18,14.1,'#ded9ca')
box(469,4.5,298.61,18,2.9,.28,'#bbac9a')
box(469,4.45,298.8,5,2.5,.22,wood)
sign('陕西科技大学图书馆',469,4.96,298.95,4,.65,'#6e4833')
box(469,3.57,300,4.5,.71,.9,'#88644d')
box(469,3.96,300,4.63,.09,1.04,'#eee6d5')
for(let a of [-1,1]){
 const side=469+a*8.6
 box(side,4.5,305.24,.16,2.9,13,'#decebc')
 for(let j=0;j<16;j++)box(469+a*8.49,4.5,299.12+j*.82,.055,2.8,.032,'#998572')
 for(let j of [301,305,309]){
 box(469+a*5.55,3.61,j,2.1,.085,1.03,wood)
 for(let t of [-1,1]){
 box(469+a*5.55+t*.93,3.41,j,.056,.44,.86,'#302a29')
 for(let k of [-.57,.57]){
 let x=469+a*5.55+k,z=j+t*.81
 box(x,3.46,z,.46,.09,.46,'#5a5552')
 box(x,3.64,z+t*.2,.46,.43,.055,'#6f6b62')
 for(let b of [-.18,.18])box(x+b,3.35,z,.038,.25,.33,wood)
 }}}
 for(let j of [301.5,305.5,309.5]){
 box(469+a*2.8,4.53,j,.39,2.69,.39,'#c4bdb1')
 box(469+a*2.8,3.32,j,.44,.22,.44,'#5c5752')
 }
 for(let z of [304,308])for(let k of [3.9,7.6]){
 box(469+a*k,5.848,z,.07,.027,3.94,ceilingLight)}
 for(let z of [306.5,310.5]){
 let x=469+a*1.85
 box(x,3.67,z,.26,.91,.44,'#737675')
 box(x,4.18,z,.31,.37,.13,'#222b2d')
 wallArt(39,545,201,135,230,x,4.18,z+.07,.24,.33)
 }
 for(let j=0;j<4;j++)box(469+a*(1.9+j*1.6),4.54,312.18,.068,2.62,.11,'#9c9389')
 box(469+a*5.2,4.53,312.09,6.52,2.59,.08,entryGlass)
 box(469+a*1.88,4.55,312.2,.18,2.72,.27,'#493e37')
 box(469+a*1.79,4.56,312.88,.063,2.63,1.38,entryGlass)
 box(469+a*1.79,4.56,313.54,.062,2.63,.066,'#a8a29b')
 box(469+a*1.72,4.25,313.41,.05,.77,.061,'#dabf8b')
}
for(let i=0;i<9;i++)for(let a of [-1,0,1])put(tube,469+a*5.55,5.856,299.5+i*1.5,.085,.05,.085,ceilingLight)
wallArt(5,0,0,1080,608,464,4.65,298.78,3.52,1.9)
wallArt(4,0,0,1080,594,474,4.65,298.78,3.52,1.9)
for(let a of [-1,1]){
 let map=crop(42,197,216,450,175);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,1)
 let shelf=new T.MeshLambertMaterial({map})
 put(pane,469+a*8.42,4.39,305.3,11,2.16,1,shelf,-a*pi/2)
 for(let k=-5;k<=5;k++)box(469+a*8.33,4.39,305.3+k,.16,2.36,.055,wood)
 for(let k=0;k<6;k++)box(469+a*8.33,3.28+.44*k,305.3,.18,.05,11.1,wood)
}

for(let x of [464.25,478.45]){
line([x,350,x,424],5.3,'#e3d5bb')
for(let j=0;j<=24;j++){
let z=352+j,y=sin(pi*j/24)*1.25
box(x,y-.29,z,5,.65,1.1,white)
for(let a of [-2.4,2.4]){box(x+a,y+.55,z,.16,.12,1.15,white);box(x+a,y+.26,z,.14,.58,.14,white)}
}}
local(557,75.7,pi+.32,()=>{
const rock='#c6ab97',joint='#8c7667'
rect(0,0,48,8,'#d1c6b7')
for(let [u,w,h] of [[-22,1.8,6],[-13,1.2,9],[-9,1.2,9],[10,1.8,6],[12,1.2,7],[21,1.2,7]]){
box(u,h/2,0,w,h,2.5,rock)
for(let y=.75;y<h;y+=.75)box(u,y,0,w+.018,.026,2.54,joint)}
for(let [u,w,y,h] of [[-5.8,34.3,5.8,1.74],[-11,5.2,8.7,.87],[16.5,10.2,6.95,1.06]]){
box(u,y,0,w,h,2.54,rock)
for(let j=0;j<w;j+=1.75)box(u-w/2+j,y,1.28,.024,h,.03,joint)}
for(let x of [-16,16]){box(x,1.15,0,3,2.3,2.35,rock);box(x,1.53,0,3.1,1,2.45,glass);box(x,2.34,0,3.45,.14,2.7,white)}
sign('陕 西 科 技 大 学',.4,5.8,1.33,14,1.59,'#a58c7a')
})
for(let side of [-1,1]){
for(let j=0;j<3;j++){
let x=469+side*(16.5+4.1*j),z=426-j*1.4
local(x,z,side*.1,()=>{
let h=5.7-j*.83
box(0,h/2,0,6.7,h,1.05,'#aa7761')
box(0,h-.1,0,6.86,.25,1.26,stone)
for(let k=0;k<7;k++)box(0,h*k/7,.54,6.7,.029,.03,'#694439')
for(let k=-3;k<=3;k++)box(k,h/2,.55,.025,h,.03,'#80543e')
})}
for(let i=0;i<6;i++){let x=469+side*(4+i*1.23);put(tube,x,.4,428,.15,.8,.15,'#777970');put(tube,x,.67,428,.16,.08,.16,'#ebc66c')}
}

for(let x of [454,484])box(x,3,425,1.6,6,2,stone)
box(469,6,425,48,1,3,stone);box(469,5.1,425,19,2,2,stone);sign('陕西科技大学',469,5.3,426.6,16,2.45)
for(let x of [451,487])block(x,419,6,5,1)

function forecourt(x,z,w,d){
rect(x,z,w,d,'#d7c9b4')
for(let i=-w/2;i<w/2;i+=1.9)line([x+i,z-d/2,x+i,z+d/2],.036,'#b2a693')
for(let i=-d/2;i<d/2;i+=1.9)line([x-w/2,z+i,x+w/2,z+i],.036,'#b2a693')
for(let a of [-1,1]){
let u=x+a*(w/2-1.6)
rect(u,z,2.4,d-.65,'#819255')
for(let k=1;k<d-1;k+=.86)put(ball,u,.34,z-d/2+k,.84,.44,.76,k%2>1?'#68893d':'#769640')
for(let k=2;k<d-1;k+=5){
let v=z-d/2+k
box(u-a*1.38,.26,v,.6,.1,1.62,'#975e33')
box(u-a*1.12,.46,v,.1,.44,1.62,'#ae7240')
for(let b of [-.63,.63])box(u-a*1.38,.13,v+b,.48,.26,.12,'#354045')
}}}
forecourt(349,288.7,24,16.6)
forecourt(435,414,18,19)
for(let [z,d] of [[222.6,11],[248,11.5],[277.4,13.9],[307.5,14],[334.3,10.5],[361.8,13]])forecourt(588,z,23,d)
forecourt(540,368.2,11,7.1)
rect(351,280.5,6,2.8,"#c9bfb3");rect(469,432,49,7,'#cbbdaa')
line([469,426,469,449],6,'#737671')
for(let i=-8;i<=8;i++)line([469+i*.47,432,469+i*.47,434],.26,'#fff7eb')
// Interior courtyard, stands, service yards and pedestrian approaches
rect(469,287,18,16,'#8c8982')
for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
 let x=469+i*2.83,z=287+j*3.7
 box(x,.17,z,2.02,.35,2.09,'#b29d82')
 put(ball,x,.64,z,.89,.67,.9,'#7b8c54')}
for(let i=0;i<12;i++){
 line([462.4+i*1.1,385,462.4+i*1.1,422],.15,'#c3bca7')}
for(let a of [-1,1])for(let j=0;j<8;j++)line([471+a*(9+j*1.24),423,471+a*(9+j*1.24),437],.13,'#e9debf')
for(let p of [[344,235,345,208,343,178,335,171,328,191,332,208,320,226,313,239],[283,388,281,369,281,334],[332,395,330,371,327,366],[382,295,382,369],[560,201,559,359],[620,190,621,355],[555,203,546,200,543,192],[471,212,468,207,469,129]])line(p,1.8,'#c7bda9')
for(let [x,z,w,d] of [[390,32,3,22],[607,80,47,2],[372,165,51,2],[490,366,18,1],[564,134,6,85],[348,170,2,17]])rect(x,z,w,d,'#d2caba')
// Granite monument. The front profile follows the campus photograph, with a separate rear surface.
function motto(){
const pivot=new T.Group();pivot.position.set(551.1,0,354);pivot.rotation.y=pi/2;scene.add(pivot)
const outline=[[0,150],[14,110],[28,96],[49,91],[69,90],[86,78],[106,63],[128,55],[148,49],[160,44],[169,46],[183,65],[202,74],[219,86],[232,103],[245,129],[257,168]]
let map=new T.Texture(photos.flora);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;map.anisotropy=8
let rear=crop('rock',473,282,108,57)
for(let side of [1,-1]){
let geo=new T.PlaneGeometry(1,1,124,65),p=geo.attributes.position,uv=geo.attributes.uv
for(let i=0;i<p.count;i++){
let u=uv.getX(i),v=uv.getY(i),q=u*257,j=outline.findIndex(o=>o[0]>=q),[a,h]=outline[Math.max(0,j-1)],[b,l]=outline[j]
let top=a===b?h:h+(l-h)*(q-a)/(b-a)
let y=174-v*(174-top),edge=Math.pow(Math.max(0,sin(pi*u)*sin(pi*v)),.36)
let relief=.038*sin(q*.087+y*.08)+.032*sin(q*.3-v*12)+.015*sin(q*.81+57*v)+.007*sin(q*1.78-v*202)
p.setXYZ(i,(u-.5)*5.4,(174-y)*.0208+.16+relief*.35,side*edge*(.76+relief)+.09*sin(q*.047))
if(side===1)uv.setXY(i,(q*.953+7)/445*1080/630,1-(y-1)/291*707/480)
}
geo.computeVertexNormals()
let m=new T.Mesh(geo,new T.MeshStandardMaterial({map:side>0?map:rear,roughness:.94,side:T.DoubleSide}))
m.castShadow=m.receiveShadow=true;pivot.add(m)
}
local(551.1,354,pi/2,()=>{
box(0,.095,0,6.1,.19,1.68,'#4d5151');box(0,.19,0,5.85,.12,1.5,'#8e8a83')
box(0,.1,1.2,7.9,.2,1.44,'#727574')
for(let a of [-1,1])for(let j=0;j<5;j++)put(ball,a*(2.75+j*.33),.42,-.46+j*.26,.65,.53+.32*sin(j),.62,'#447a45')
})
solid.push([551.6,354,7.9,2.88,pi/2])
}
motto()
const floret=new T.IcosahedronGeometry(1,1)
const rose=new T.SphereGeometry(1,10,6)
let roseV=rose.attributes.position
for(let r=0;r<roseV.count;r++){
 let y=roseV.getY(r),a=Math.atan2(roseV.getZ(r),roseV.getX(r)),w=.91+.21*sin(a*5+y*3)
 roseV.setXYZ(r,roseV.getX(r)*w,y*.55+.36*Math.abs(sin(a*5))+w*.1,roseV.getZ(r)*w)
}
rose.computeVertexNormals()
const foliage=new T.SphereGeometry(1,6,4)
foliage.rotateZ(.93);foliage.rotateX(.66)
function flowers(x,z,l,dx,dz,n){
 for(let i=0;i<n;i++){
 let a=(R()-.5)*l,b=(R()-.5)*.86,u=x+a*dx-b*dz,v=z+a*dz+b*dx,y=.31+R()*.31+.052*sin(a*6)
 put(tube,u,y*.5,v,.006,y,.006,'#446135')
 for(let k=0;k<6;k++)put(foliage,u+.068*sin(k*2+a),y-.051*k-.043,v+.068*cos(k*2+a),.035,.095,.014,['#496c2a','#2a5120','#3f6d35'][k%3],a+k*2)
 put(rose,u,y,v,.053,.051,.053,['#cf1932','#ee3851','#ac1928','#ed94a8','#ffbc40'][Math.floor(R()*5)],a)
 }}
flowers(552.28,354,7,0,1,535)
for(let s of [-1,1]){
 flowers(469+s*11.8,324.3,3.42,1,0,138)
 for(let j=0;j<5;j++){
 let x=469+s*11.7,z=315.2+j*1.98,y=2.75-j*.56
 for(let k=0;k<105;k++){
 let u=x+(R()-.5)*3.36,v=z+R()*.49+.43
 put(rose,u,y+.57+R()*.19,v,.058,.062,.059,['#a82129','#e03847','#f5948a'][k%3],k)
 }}
}
function board(x,z,label,eng,angle=0){
local(x,z,angle,()=>{
 for(let a of [-1,1])box(a*.68,.78,0,.067,1.56,.07,'#303e42')
 box(0,1.17,0,1.85,.9,.09,'#294342')
 box(0,1.58,0,1.87,.036,.15,'#d0b578')
 sign(label,0,1.31,.055,1.58,.25,'#294342')
 sign(eng,0,1.02,.055,1.57,.14,'#294342')
})}
board(458,348,'图书馆  ↑','LIBRARY')
board(485.8,348,'科大湖  →','SUST LAKE')
board(546,367.7,'中国轻工业博物馆','CHINA LIGHT INDUSTRY MUSEUM')
board(565,366,'实验楼  ↑','LABORATORIES')
board(345,299,'教学一号楼','TEACHING BUILDING  1')
board(407,138,'生活区  ↑','STUDENT RESIDENCES',-.32)
board(441,43,'学生公寓','STUDENT APARTMENTS',.28)

let pixels=g.getImageData(0,0,4096,5120).data
const trunks=new Map()
const treeSuitability=atob(landCover)
function tree(x,z,k){if(Math.hypot(x-552,z-354)<6)return
let score=treeSuitability.charCodeAt(Math.floor((z+128)*.5)*256+Math.floor((x-128)*.5))
if(score<24||score<78&&R()>.27)return

if(x>440&&x<497&&z>321&&z<350&&Math.abs(x-469)<18.5)return
let i=(Math.floor((z+128)*8)*4096+Math.floor((x-160)*8))*4
if(Math.hypot(x-437,z-368)<7||Math.hypot(x-492,z-20)<4||(x>333&&x<368&&z>277&&z<302)||(x>425&&x<449&&z>402&&z<427)||(x>560&&x<610&&z>200&&z<365&&(z-200)%28>11)||(x>529&&x<551&&z>350&&z<370)||(x>344&&x<536&&z>111&&z<245&&(x<396&&z>156||x>=396&&z<226))||pixels[i]<99||pixels[i]>160||pixels[i+1]<148||pixels[i+2]>130||Math.hypot(x-469,z-287)<31)return
g.beginPath();g.ellipse(x+k,z-k,k*1.6,k, -.68,0,7);g.fillStyle='#1e412538';g.fill()
for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 let id=(Math.round(z)+b)*1024+Math.round(x)+a
 if(!trunks.has(id))trunks.set(id,[])
 trunks.get(id).push([x,z,.22+k*.06])}
canopy(x,z,k)}
for(let i=0;i<7700;i++)tree(211+R()*434,105+R()*316,.8+R()*1.6)
for(let j=0;j<3100;j++)tree(211+R()*421,-93+R()*247,.72+R()*1.28)
for(let x=276;x<615;x+=5)for(let z of [369,382])if(Math.abs(x-469)>13)tree(x,z,1.6)
for(let z=318;z<424;z+=7)for(let x of [451,487]){put(tube,x,1.3,z,.06,2.6,.06,'#334442');put(tube,x,.24,z,.114,.48,.114,'#303735');put(tube,x,2.51,z,.156,.11,.156,'#303735');put(ball,x,2.7,z,.198,.198,.198,lamps);put(tube,x,2.878,z,.109,.034,.109,'#303735')}
for(let s of [-1,1])for(let i=0;i<6;i++){
 let x=469+s*15.2,z=326+i*4.9
 if(i%2===0){
 for(let j=-1;j<=1;j++)box(x+j*.14,.26,z,.127,.07,1.93,'#704831')
 for(let j=0;j<3;j++)box(x+s*.24,.36+j*.11,z,.059,.09,1.93,'#6f442e')
 for(let a of [-.74,.74]){box(x,.12,z+a,.41,.25,.065,'#333839');box(x+s*.23,.33,z+a,.07,.61,.067,'#333839')}
 }else{put(tube,x,.36,z,.35,.72,.35,'#878077');put(tube,x,.73,z,.38,.07,.38,'#b4aa94');put(ball,x,1.05,z,.47,.42,.47,'#548249')}
}
for(let x=280;x<610;x+=12){put(tube,x,1.7,371,.07,3.4,.07,'#374944');box(x,3.4,371,.8,.15,.35,lamps)}
g.save();g.clip(lake)
let grad=g.createLinearGradient(0,270,0,366);grad.addColorStop(0,'#367e74');grad.addColorStop(.68,'#40958c');grad.addColorStop(1,'#82bfb6');rect(465,310,185,143,grad)
for(let j=0;j<15000;j++)rect(380+R()*170,242+R()*124,R()*2.2,.13,R()<.6?'#e8fff836':'#0f5f6b40')
g.lineWidth=3;g.strokeStyle='#19494b50';g.stroke(lake);g.restore()
box(525,.08,279.3,18.5,.32,4,white)
for(let a of [-1.9,1.9]){box(525,.87,279.3+a,18.5,.1,.1,white);for(let x=516;x<=534;x++)box(x,.54,279.3+a,.14,.7,.14,white)}
// Parking strips along the south axis
for(let x of [425,445,493,510,380,400])for(let k=0;k<7;k++){
 let z=(x<420?414:407)+k*1.43
 if(x===510&&z<411)continue
 rect(x,z,3.2,1.41,'#969a90');line([x-1.6,z+.7,x+1.6,z+.7],.06,'#ece6d2')
 if(k%3!==0){box(x,.29,z,2.34,.49,1.03,['#d1d3d0','#53606d','#8e9592'][k%3]);box(x,.62,z,1.32,.33,.97,'#3d4b52')}
}
let ground=new T.Mesh(new T.PlaneGeometry(512,640),new T.MeshLambertMaterial({map:tex(g)}));ground.rotation.x=-pi/2;ground.position.set(416,0,192);scene.add(ground);environment(ground.material,true)
box(430,-1,280,1800,1.9,1800,'#87a175')
// Bake static building and tree shadows once for the daytime sun.
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.position.set(708,393,418);sun.target.position.set(416,0,180);scene.add(sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096)
Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,near:125,far:790})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias=-.000026;sun.shadow.normalBias=.024
const shadowCenter=new T.Vector3(9000,9000,9000)
function shadows(){
 let radius=pos.y>70?360:pos.y>10?152:76
 if(Math.hypot(shadowCenter.x-pos.x,shadowCenter.z-pos.z)>radius*.47||radius!==sun.shadow.camera.right||shadowCenter.y!==phase.value){
 shadowCenter.set(pos.x,phase.value,pos.z)
 let x=radius>300?413:pos.x,z=radius>300?182:pos.z
 sun.target.position.set(x,0,z)
 let vec=phase.value===1?[422,136,-170]:[354,327,213]
 sun.position.set(x+vec[0],vec[1],z+vec[2])
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:50,far:1030})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true
 }}
sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;ground.receiveShadow=true
for(let {geo,m,items} of batches.values()){if(geo===cube&&m.isMeshLambertMaterial)environment(m);let mesh=new T.InstancedMesh(geo,m,items.length);mesh.castShadow=geo!==pane;mesh.receiveShadow=true;items.forEach(([a,c],i)=>{mesh.setMatrixAt(i,a);mesh.setColorAt(i,c)});scene.add(mesh)}
// Mirror the scene across the lake. The image is projected in camera space.
const mask=canvas(1024,1024)
mask.fillStyle='black';mask.fillRect(0,0,1024,1024)
mask.scale(1024/168,1024/144);mask.translate(-378,-230);mask.fillStyle='white';mask.fill(lake)
const mirrorTarget=new T.WebGLRenderTarget(640,384),mirrorEye=cam.clone()
const water=new T.Mesh(new T.PlaneGeometry(168,144),new T.ShaderMaterial({
 uniforms:{time:clock,reflectionMap:{value:mirrorTarget.texture},border:{value:tex(mask)},phase},
 vertexShader:`varying vec2 coast; varying vec4 clip;varying vec3 loc;
 void main(){coast=uv;loc=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(loc,1.);gl_Position=clip;}`,
 fragmentShader:`varying vec2 coast;varying vec4 clip;varying vec3 loc;
 uniform float time,phase;uniform vec2 wakes[4];uniform sampler2D reflectionMap,border;
 void main(){
 if(texture2D(border,coast).r<.47)discard;
 vec2 q=clip.xy/clip.w*.5+.5;q.y=1.-q.y;
 vec2 p=loc.xz;float t=time;
 float f=sin(p.x*6.+p.y*27.+sin(11.*p.y-2.*t)+t*2.)+.65*sin(p.x*10.+p.y*41.-t*3.)+.4*sin(p.y*59.+p.x*15.+t);
 float v=abs(normalize(cameraPosition-loc).y);
 q+=vec2(.0017,.006)*f*(1.-v*.55);
 float wake=0.;
 if(p.x>428.&&p.x<447.&&p.y>354.){
 for(int j=0;j<4;j++){
 vec2 v2=p-wakes[j];
 float mag=length(v2);float crest=sin(mag*44.-t*6.)*exp(-mag*1.9);
 q+=v2*crest*.046;wake+=crest;
 }}
 vec3 reflected=texture2D(reflectionMap,clamp(q,.003,.997)).rgb;
 vec3 lakeColor=vec3(.035,.092,.065)*(1.-phase*.40)*(.98+.09*f);
 gl_FragColor=vec4(mix(lakeColor,reflected,.19+.54*pow(1.-v,4.))+wake*.056,1.);
 #include <colorspace_fragment>
 }`}))
water.rotation.x=-pi/2;water.position.set(462,.013,302);scene.add(water)
let lastMirror=0,oldMirror=new T.Vector3(0,0,0),oldDir=new T.Quaternion()
function updateWater(ms){
 clock.value=ms/1000
 if(!wet.value&&pos.distanceTo(water.position)>245||ms-lastMirror<55)return
 if(lastMirror&&ms-lastMirror<166&&mirrorEye.fov===cam.fov&&oldMirror.distanceTo(pos)<.02&&oldDir.angleTo(cam.quaternion)<.002)return
 oldMirror.copy(pos);oldDir.copy(cam.quaternion);lastMirror=ms
 mirrorEye.fov=cam.fov;mirrorEye.position.set(pos.x,-pos.y+.026,pos.z);mirrorEye.rotation.set(-pitch,-yaw,0,'YXZ')
 mirrorEye.projectionMatrix.copy(cam.projectionMatrix);sky.position.copy(mirrorEye.position)
 water.visible=ground.visible=false;renderer.setRenderTarget(mirrorTarget);renderer.render(scene,mirrorEye)
 renderer.setRenderTarget(null);water.visible=ground.visible=true;sky.position.copy(pos)
}

let sky=new T.Mesh(new T.SphereGeometry(850,40,24),new T.ShaderMaterial({side:T.BackSide,uniforms:{photo:{value:clouds},wet,phase,high:{value:new T.Color},low:{value:new T.Color}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform vec3 high,low;uniform sampler2D photo;uniform float phase,wet;void main(){vec3 d=normalize(v);gl_FragColor=vec4(mix(low,high,pow(clamp(d.y*1.7,0.,1.),.58)),1.);
vec2 suv=vec2(atan(d.x,-d.z)/6.2831853+.246,asin(clamp(d.y,-1.,1.))/3.14159265+.50);
vec3 actual=texture2D(photo,suv).rgb;
float elevation=smoothstep(-.065,.11,d.y);
vec3 sunny=actual*vec3(1.05,1.07,1.02);
vec3 amber=mix(actual*vec3(.86,.36,.22),vec3(.15,.12,.24),.31);
vec3 sunDir=normalize(vec3(.91,.14,-.34));
float ray=max(0.,dot(d,sunDir));
amber+=vec3(1.,.34,.08)*(.49*pow(ray,12.)+.77*pow(ray,120.)+4.*pow(ray,8000.));
gl_FragColor.rgb=mix(gl_FragColor.rgb,phase<.5?sunny:phase<1.5?amber:actual*.012,elevation*(phase<.5?.97:.77));
if(wet>.5)gl_FragColor.rgb=mix(low,vec3(.72,.82,.94)*(.23+.26*actual.r)*(phase<.5?1.:phase<1.5?.54:.042),elevation);
#include <colorspace_fragment>
}`}))
scene.add(sky)
function light(i){phase.value=i;lastMirror=0;
let [h,l,c,a,b]=[['#398edf','#cee7ee','#fff2dc',1.31,3.35],['#766daa','#ffc497','#ff9a4c',1.25,3],['#091332','#273759','#8aafff',.32,.36]][i]
sky.material.uniforms.high.value.set(h);sky.material.uniforms.low.value.set(l);scene.fog=new T.FogExp2(l,.00295)
if(wet.value){l=['#adb8bf','#8c8386','#27324a'][i];scene.fog=new T.FogExp2(l,.0095);sky.material.uniforms.low.value.set(l);b*=.18;a*=1.53}
sun.color.set(c);sun.intensity=b;hemi.intensity=a;hemi.color.set(i===2?'#739afc':i===0?'#d0e1ff':'#decaf3')
for(let mat of panels.values())mat.emissiveIntensity=[0,.36,1.08][i];curtain.emissive.set([0x14252c,0x352620,0x61452c][i]);glass.emissive.set(['#071420','#563b26','#ffbb64'][i]);lamps.color.set(i?'#ffe295':'white')
Array.from(times.children).forEach((el,j)=>el.classList.toggle('on',j===i))}
Array.from(times.children).forEach((el,i)=>el.onclick=()=>light(i));light(0)

// Campus foot traffic. Each pedestrian follows a measured path. One instanced body mesh and one shadow batch.
const walkers=[],bodyGeo=new T.SphereGeometry(1,10,8)
const bodies=new T.InstancedMesh(bodyGeo,new T.MeshLambertMaterial(),4800)
bodies.frustumCulled=false;bodies.receiveShadow=true
const shoeShade=canvas(96,96),radial=shoeShade.createRadialGradient(48,48,0,48,48,48)
radial.addColorStop(0,'rgba(29,24,24,.59)');radial.addColorStop(1,'rgba(34,31,25,0)')
shoeShade.fillStyle=radial;shoeShade.fillRect(0,0,96,96)
const contacts=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex(shoeShade),transparent:true,depthWrite:false}),600)
contacts.frustumCulled=false
scene.add(bodies,contacts)
let personSeed=7429
const dice=()=>((personSeed=personSeed*16807%2147483647)/2147483647)
function traffic(path,n,spread){
 let dist=0,legs=path.slice(1).map(([x,z],i)=>{
 let [u,v]=path[i],len=Math.hypot(x-u,z-v);dist+=len
 return {u,v,len,end:dist,angle:Math.atan2(x-u,z-v)}})
 for(let i=0;i<n;i++){
 let wardrobe=[0x404555,0xedeae3,0x58738a,0xd1cbba,0x872833,0x29333b,0xc89771,0x425655,0x212738,0xe7ebee,0x597798,0xedece1,0xc68989]
 walkers.push({legs,dist,speed:.56+dice()*.23,offset:(i+dice()*.8)*dist/n,side:(dice()-.5)*spread,dir:dice()<.55?1:-1,size:.91+dice()*.16,
 coat:wardrobe[Math.floor(dice()*wardrobe.length)],pants:[0x293343,0x353032,0x52677a,0x181f28,0x474346,0x9d9281][Math.floor(dice()*6)],
 bag:dice()>.22?[0x1f2028,0x533e31,0x1d2b36,0xa99978][Math.floor(dice()*4)]:0,hair:dice()>.5?0x241c17:0x171519,long:dice()>.58})
 }}
traffic([[466,325],[462,341],[459,349],[455,349]],4,1.55)
traffic([[477,410],[478.45,376],[478.45,352],[477,337],[474,325]],9,2.35)
traffic([[456,339],[483,339]],4,4.5)
traffic([[457,329],[481,329]],4,3.25)
traffic([[402,370],[458,370],[489,370],[541,370]],15,1.6)
traffic([[406,136],[399,115],[392.4,95]],7,2.1)
traffic([[399,44],[410,46],[442,38]],6,1.6)
traffic([[270,320],[320,320],[379,319]],12,4)
traffic([[342,287],[361,287]],5,2)
traffic([[576,278],[598,278]],5,3)
traffic([[556,196],[556,330],[555,369]],16,3)
traffic([[493,16],[507,10],[542,6],[556,4]],6,1.7)
traffic([[561,0],[565,19],[573,44]],6,2)
traffic([[452,366.5],[482,366.5]],0,1)
traffic([[451,421],[467,420],[486,421]],5,2)
traffic([[469,305],[469,318],[469,330]],3,1.64)
const composed=new T.Matrix4(),poseMatrix=new T.Matrix4(),joint=new T.Object3D,bodyColor=new T.Color,up=new T.Vector3(0,1,0),axis=new T.Vector3()
const jacket=new T.LatheGeometry([[.001,.002],[.093,0],[.098,.021],[.089,.108],[.105,.209],[.098,.229],[.059,.248],[.033,.255],[.001,.255]].map(v=>new T.Vector2(...v)),14)
const shirts=new T.InstancedMesh(jacket,new T.MeshLambertMaterial({side:T.DoubleSide}),200)
shirts.frustumCulled=false;shirts.receiveShadow=true;scene.add(shirts)
let bodyN=0,shadowN=0,shirtN=0
function fillBody(col){
 joint.updateMatrix();bodies.setMatrixAt(bodyN,composed.multiplyMatrices(poseMatrix,joint.matrix))
 bodies.setColorAt(bodyN++,bodyColor.setHex(col))}
function oval(x,y,z,w,h,d,col,rotation=0){
 joint.position.set(x,y,z);joint.rotation.set(rotation,0,0);joint.scale.set(w,h,d);fillBody(col)}
function limb(x,y,z,y1,z1,r,col){
 joint.position.set(x,(y+y1)/2,(z+z1)/2);axis.set(0,y1-y,z1-z)
 joint.scale.set(r,axis.length()*.59,r*.96)
 joint.quaternion.setFromUnitVectors(up,axis.normalize());fillBody(col)}
function shade(x,h,z,w,d,rot){
 joint.position.set(x,h,z);joint.rotation.set(-pi/2,0,rot);joint.scale.set(w,d,1);joint.updateMatrix()
 contacts.setMatrixAt(shadowN++,joint.matrix)}
const relief=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),9000)
relief.frustumCulled=false;relief.castShadow=relief.receiveShadow=true;scene.add(relief)
let lastWallX=-999,lastWallZ=-999
function windowsNear(){
 if(Math.hypot(pos.x-lastWallX,pos.z-lastWallZ)<3)return
 lastWallX=pos.x;lastWallZ=pos.z
 let count=0
 for(let [x,z,w,d,H,angle] of residences){
 
 if(Math.hypot(x-pos.x,z-pos.z)>Math.hypot(w,d)*.5+32)continue
 for(let j=0;j<4;j++){
 let a=angle+j*pi/2,c=cos(a),s=sin(a),len=j%2?d:w,off=(j%2?w:d)*.5
 if((pos.x-x)*s+(pos.z-z)*c<off-1)continue
 let bays=Math.max(1,Math.round(len/2.45)),pitch=len/bays
 for(let k=0;k<bays;k++){
 let t=(k+.5)*pitch-len/2,X=x+c*t+s*off,Z=z-s*t+c*off
 if(Math.hypot(pos.x-X,pos.z-Z)>32)continue
 function detail(u,y,v,W,h,D,color){
 if(count>=9000)return
 dummy.position.set(X+c*u+s*v,y,Z-s*u+c*v);dummy.rotation.set(0,a,0);dummy.scale.set(W,h,D);dummy.updateMatrix()
 relief.setMatrixAt(count,dummy.matrix);relief.setColorAt(count++,new T.Color(color))
 }
 if(k%4===0)detail(-pitch*.48,H*.5,.081,.066,H,.074,0x998c7e)
 for(let y=0;y<H-.2;y+=1.9){
 let m=pitch*.351
 detail(0,y+.449,.089,m*2+.15,.073,.217,0xe0d4c2)
 detail(0,y+1.705,.075,m*2+.12,.075,.145,0xdbc7ac)
 for(let sign of [-1,1]){
 detail(sign*m,y+1.075,.059,.056,1.22,.105,0xeadbc8)
 detail(sign*m/3,y+1.075,.039,.029,1.2,.041,0xccc6bb)}
 detail(0,y+1.375,.043,m*2,.036,.042,0xe3e0d9)
 if(k%2===0&&y>0){
 let U=pitch*.47
 detail(U,y+.6,.157,.462,.345,.255,0xded9cc)
 detail(U-.053,y+.6,.291,.289,.268,.019,0x434b4d)
 for(let l=-2;l<=2;l++)detail(U-.053,y+.6+l*.047,.305,.29,.012,.023,0xbcbdb5)
 detail(U,y+.405,.142,.516,.04,.3,0x74695e)
 }}}
 }}
 relief.count=count;relief.instanceMatrix.needsUpdate=true;if(relief.instanceColor)relief.instanceColor.needsUpdate=true
}

function students(ms){
 bodyN=shadowN=shirtN=0
 for(let w of walkers){
 let travel=ms*.001*w.speed+w.offset,along=(w.dir===1?travel:-travel+100000*w.dist)%w.dist
 let {u,v,len,end,angle}=w.legs.find(l=>l.end>=along)||w.legs[0],d=len-end+along
 let X=u+d*sin(angle)+w.side*cos(angle),Z=v+d*cos(angle)-w.side*sin(angle)
 let range=Math.hypot(X-pos.x,Z-pos.z)
 if(range>82||range<2.5)continue
 let h=floorAt(X,Z);if(h<0)continue
 let gait=travel*8.8,step=sin(gait),rise=.011*Math.abs(step),o=w.dir<0?pi:0
 let scale=w.size
 poseMatrix.makeRotationY(angle+o).scale(axis.set(scale,scale,scale)).setPosition(X,h+.008,Z)
 let skin=0xd6a17c,shirt=w.coat,y=.468+rise
 oval(0,y-.012,.003,.086,.061,.065,w.pants)
 joint.position.set(0,y-.026,.004);joint.scale.set(1.02,1.09,.7);joint.rotation.set(.055,0,0);joint.updateMatrix()
 shirts.setMatrixAt(shirtN,composed.multiplyMatrices(poseMatrix,joint.matrix))
 shirts.setColorAt( shirtN++,bodyColor.setHex(shirt))
 oval(0,y+.207,.016,.116,.04,.058,shirt)
 oval(0,y+.253,.024,.036,.056,.037,skin)
 oval(0,y+.321,.04,.051,.074,.062,skin);oval(0,y+.307,.097,.009,.015,.011,skin);oval(0,y+.285,.094,.017,.003,.004,0x905550)
 oval(0,y+.355,.022,.057,.061,.07,w.hair,-.19)
 oval(0,y+.327,-.007,.061,.063,.037,w.hair)
 if(!w.long&&w.offset%2>1){oval(0,y+.38,.034,.065,.042,.072,w.coat);oval(0,y+.36,.103,.06,.008,.05,w.coat,.09)}if(w.long)oval(0,y+.257,-.037,.055,.096,.039,w.hair,.19)
 if(w.bag){oval(0,y+.123,-.071,.088,.127,.047,w.bag,-.04);oval(0,y+.075,-.105,.075,.058,.024,w.bag)}
 for(let side of [-1,1]){
 let t=step*side,f=Math.max(0,-side*cos(gait))
 let knee=.236+.021*f,foot=.042+.043*f*f,fz=.142*t-.026*f,kz=.076*t+.075*f+.023
 limb(side*.048,y,0,knee,kz,.049,w.pants)
 limb(side*.05,knee,kz,foot,fz,.037,w.pants)
 oval(side*.05,foot-.013,fz+.029,.037,.029,.077,0xe1dfd6,-f*.32)
 let elbow=.537+.015*t*t+rise,ez=-t*.061-.007
 limb(side*.112,y+.213,.018,elbow,ez,.033,shirt)
 limb(side*.126,elbow,ez,elbow-.12,.065-t*.136,.028,shirt)
 oval(side*.126,elbow-.13,.065-t*.136,.021,.035,.023,skin,.2)
 if(w.bag)oval(side*.078,y+.166,.071,.012,.091,.013,w.bag,.03)
 if(range<14){oval(side*.024,y+.324,.096,.006,.003,.003,w.hair);oval(side*.057,y+.318,.023,.008,.017,.012,skin)}
 }
 shade(X,h+.018,Z,.48,.36,0)
 if(phase.value!==2){
 for(let i=1;i<=3;i++)shade(X-.204*i,h+.012,Z-(phase.value?-.073:.121)*i,.6,.235,phase.value?.33:-.54)
 }
 }
 shirts.count=shirtN;shirts.instanceMatrix.needsUpdate=true;if(shirts.instanceColor)shirts.instanceColor.needsUpdate=true
 bodies.count=bodyN;contacts.count=shadowN;bodies.instanceMatrix.needsUpdate=contacts.instanceMatrix.needsUpdate=true
 if(bodies.instanceColor)bodies.instanceColor.needsUpdate=true
}

// Off-axis mirror camera. Its near plane coincides with the south curtain wall.
const reflectedFacade=new T.WebGLRenderTarget(640,320),virtualCam=new T.PerspectiveCamera()
const previousEye=new T.Vector3(0,0,0),glazing=reflectedFacade.texture
glazing.repeat.set(-1,1);glazing.offset.x=1
curtain.map=glazing
curtain.color.setRGB(.21,.29,.36)
let lastFacade=-1000,oldPhase=-1
function reflectFacade(ms){if(!cinematic&&ms-lastFacade<650)return
 const d=pos.z-312.045
 if(d<.2||d>180||Math.abs(pos.x-469)>115||pos.y>95||ms-lastFacade<85)return
 if(previousEye.distanceTo(pos)<.1&&phase.value===oldPhase&&ms-lastFacade<650)return
 if(Math.abs(yaw)<1e4&&sin(yaw)*(469-pos.x)+cos(yaw)*d< -12)return
 oldPhase=phase.value;previousEye.copy(pos);lastFacade=ms
 virtualCam.position.set(pos.x,pos.y,312.045-d);virtualCam.rotation.y=pi
 virtualCam.projectionMatrix.makePerspective(pos.x-477.745,pos.x-460.255,16.06-pos.y,7.74-pos.y,d+.001,d+1100)
 virtualCam.projectionMatrixInverse.copy(virtualCam.projectionMatrix).invert()
 sky.position.copy(virtualCam.position);wallWindow.visible=false
 renderer.setRenderTarget(reflectedFacade);renderer.render(scene,virtualCam);renderer.setRenderTarget(null)
 wallWindow.visible=true;sky.position.copy(pos)
}

// Black swans on the south shore. Water disturbances follow each animal in world space.
const swans=[],wakePoints=Array.from({length:4},()=>new T.Vector2())
const plumage=new T.MeshStandardMaterial({color:0x22212a,roughness:.79}),bill=new T.MeshStandardMaterial({color:0xb73639}),tip=new T.MeshLambertMaterial({color:0xeeeae3}),eyes=new T.MeshBasicMaterial({color:0x130e0a})
for(let k=0;k<4;k++){
 let bird=new T.Group(),neck=new T.Group(),head=new T.Group();scene.add(bird);bird.add(neck);neck.add(head)
 function part(parent,mat,x,y,z,w,h,d,a=0){
 let o=new T.Mesh(bodyGeo,mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.x=a;parent.add(o);return o}
 part(bird,plumage,0,.066,0,.154,.108,.29)
 part(bird,plumage,0,.079,-.205,.113,.065,.154,.28)
 for(let s of [-1,1]){
 part(bird,tip,s*.119,.095,-.062,.013,.039,.14,.15)
 for(let j=0;j<6;j++)part(bird,plumage,s*(.08+.008*j),.153-j*.006,-.019-j*.026,.041,.054,.158-.007*j,.06+j*.089)}
 neck.position.set(0,.111,.173)
 const points=[[0,0,0],[0,.115,-.063],[0,.218,-.079],[0,.32,-.05],[0,.368,.019],[0,.35,.086]].map(a=>new T.Vector3(...a))
 let geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.032,10,false)
 neck.add(new T.Mesh(geo,plumage))
 head.position.copy(points.at(-1))
 part(head,plumage,0,0,0,.046,.049,.061,.35)
 part(head,bill,0,-.039,.066,.022,.017,.058,.62)
 part(head,tip,0,-.069,.108,.016,.01,.015,.55)
 for(let s of [-1,1])part(head,eyes,s*.041,.004,.019,.006,.006,.006)
 bird.scale.setScalar(k===1?.86:1);swans.push({bird,neck,head})
}
function swim(ms){
 let t=ms*.001
 swans.forEach(({bird,neck,head},i)=>{
 let a=t*(.063+i*.003)+i*1.45,rx=2.4+i*.43,rz=1.13+i*.14
 let x=437+rx*sin(a),z=363.2-i*.76+rz*cos(a)
 bird.position.set(x,.012+.006*sin(t*2.1+i),z)
 bird.rotation.y=Math.atan2(rx*cos(a),-rz*sin(a))
 bird.rotation.z=.027*sin(t*1.3+i)
 neck.rotation.x=.12*sin(.74*t+i)+.87*Math.pow(.5+.5*sin(.52*t+i*2),12)
 head.rotation.y=.34*sin(t*.91+i)
 wakePoints[i].set(x,z)
 })
}
water.material.uniforms.wakes={value:wakePoints}

const stops=[['环形图书馆',509,51,399,469,287,464.25,358],['科大湖',430,24,390,435,328,437,368],['南门',469,11,458,469,425,469,442],['教学区',374,37,392,328,318,331,319],['田径场',541,57,237,497,155,505,213],['实验楼群',524,42,360,590,278,585,361],['逸夫楼',419,15,445,437,397,437,423],['轻工博物馆',510,16,386,541,359,541,369],['校园全景',427,305,488,427,175,469,384],['北部生活区',459,112,165,440,5,437,62],['学生公寓',517,43,66,478,-6,490,19],['生活广场',566,29,56,564,7,564,30],['银色天桥',385,18,150,399,115,406,136],['西北住宅区',328,63,142,290,42,322,89],['教学楼外廊',357,5.3,298,350,274,352,295],['图书馆正门',469,7,344,469,298,469,337],['实验楼近景',609,9,282,588,265,585,278],['北大门',555,6,42,557,75.7,548,51],['图书馆门厅',469,4.26,310,469,299,469,310],['校训石',560,4,357,551.1,354,556.1,354.4],['湖畔黑天鹅',449,10,373,437,362,437,366.55]]
let fade,hidden=false
function reveal(){if(hidden)return;document.body.classList.remove('hide');clearTimeout(fade)
fade=setTimeout(()=>{if(!touring&&prefs.hidden&&atlas.hidden&&menu.hidden&&innerWidth>840&&!matchMedia('(pointer:coarse)').matches)document.body.classList.add('hide')},4300)}
addEventListener('pointermove',e=>{if(!drag)reveal()});addEventListener('pointerup',reveal)
addEventListener('keydown',e=>{if(e.code==='KeyH'){clearTimeout(fade);hidden=!document.body.classList.contains('hide');document.body.classList.toggle('hide',hidden);if(!hidden)reveal()}
if(e.code==='KeyM'){hidden=false;reveal();menu.hidden=!menu.hidden}})
let idx=0,walk=true,yaw,pitch,keys={},drag,last=0,pos=cam.position
function go(i){stopTour();idx=(i+stops.length)%stops.length;let [s,x,y,z,u,v,m,n]=stops[idx];if(idx===8&&walk)change(false);if(walk){x=m;z=n;y=.87+Math.max(0,floorAt(x,z))}
pos.set(x,y,z);yaw=Math.atan2(u-x,z-(walk&&idx===0?312:v));pitch=walk?(idx===20?-.143:idx===19?.111:idx===18?-.02:idx===0?.094:idx===1?.025:.135):-Math.atan2(y-4,Math.hypot(x-u,z-v));cam.fov=walk?59:54;cam.updateProjectionMatrix()
tour.textContent=(idx>=9&&idx<=13)?'过桥漫步':'自动漫步';place.textContent=s+'  ⌃';menu.hidden=true
Array.from(menu.children).filter(el=>el.id!=="choice").forEach((e,k)=>e.classList.toggle('on',k===idx))}
stops.forEach(([s],i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>walkChoice?guide(i):go(i);menu.append(b)})
place.onclick=()=>{menu.hidden=!menu.hidden;if(!menu.hidden)menu.scrollTop=0};prev.onclick=()=>go(idx-1);next.onclick=()=>go(idx+1)
function change(w){stopTour();if(w===walk)return;walk=w;mode.children[0].classList.toggle('on',!w);mode.children[1].classList.toggle('on',w);if(w){let h=floorAt(pos.x,pos.z);if(idx===8&&pos.z>469){go(0);return}if(!canLand(pos.x,pos.z)){go(idx===8?0:idx);message('此处没有连通的步道，已返回景点')}else{pos.y=.87+h;pitch=.03}}else{pos.y=35;pitch=-.52}}
mode.children[0].onclick=()=>change(false);mode.children[1].onclick=()=>change(true)
onkeydown=e=>{if(/^(Key[WASDQE]|Arrow.+|Space)$/.test(e.code))stopTour();keys[e.code]=1;if(e.code==='KeyP'){crowd.click()}if(e.code==='Space'){e.preventDefault();if(!e.repeat)change(!walk)}if(+e.key)go(+e.key-1)}
onkeyup=e=>keys[e.code]=0;onblur=()=>keys={}
for(let el of pad.querySelectorAll('button')){el.onpointerdown=e=>{stopTour();el.setPointerCapture(e.pointerId);keys[el.dataset.k]=1};el.onlostpointercapture=()=>keys[el.dataset.k]=0}
world.onpointerdown=e=>{prefs.hidden=true;menu.hidden=true;world.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
world.onlostpointercapture=()=>drag=null
const clamp=T.MathUtils.clamp
world.onpointermove=e=>{if(drag){lookUntil=performance.now()+1900;yaw+=(e.clientX-drag[0])*.004;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-1.56,1.45);drag=[e.clientX,e.clientY]}}
world.onwheel=e=>{cam.fov=clamp(cam.fov+e.deltaY*.035,23,85);cam.updateProjectionMatrix()}
let cinematic=!matchMedia("(pointer:coarse)").matches;document.getElementById("quality").textContent=cinematic?"精细":"流畅";onresize=()=>{renderer.setPixelRatio(Math.min(cinematic?1.5:.8,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize()
let ctx=mini.getContext('2d'),mapLayer=canvas(480,566)
mapLayer.drawImage(g.canvas,192,192,3840,4528,0,0,480,566)
for(let [s,x,z] of [['生活区',468,8],['住宅区',282,56],['龙朔路',370,126],['田径场',505,161],['图书馆',469,288],['教学区',323,308],['实验楼',586,286],['南门',469,424]]){
let c=mapLayer;c.font='bold 23px Microsoft YaHei';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#163434';c.strokeText(s,x-184,z+112);c.fillStyle='white';c.fillText(s,x-184,z+112)}

mini.onclick=e=>{let x=184+480*e.offsetX/mini.clientWidth,z=-104+566*e.offsetY/mini.clientHeight;if(walk)change(false);pos.set(x,65,z+44);yaw=0;pitch=-.96;place.textContent='地图定位  ⌃'}
const spatial=new Map()
for(let shape of solid){
 let [u,v,w,d,a]=shape,r=Math.hypot(w,d)/2+.8
 for(let i=Math.floor((u-r)/10);i<=Math.floor((u+r)/10);i++)for(let j=Math.floor((v-r)/10);j<=Math.floor((v+r)/10);j++){
 let key=i*128+j;if(!spatial.has(key))spatial.set(key,[])
 const west=u===259&&v===365,east=u===534.6&&v===409.2
 spatial.get(key).push([u,v,w/2+(east?.22:.3),d/2+(west?.27:.4),cos(a),sin(a)])}}
function blocked(x,z){
 let items=spatial.get(Math.floor(x/10)*128+Math.floor(z/10))
 if(items)for(let [u,v,w,d,c,s] of items)if(Math.abs((x-u)*c-(z-v)*s)<w&&Math.abs((x-u)*s+(z-v)*c)<d)return true
 return false}
function floorAt(x,z){
const along=(z-115)*cos(.32)+(x-399)*sin(.32),side=(x-399)*cos(.32)-(z-115)*sin(.32)
if(Math.abs(along)<21&&Math.abs(side)<2.15)return bridgeHeight(along)
if(z>314&&z<324&&Math.abs(x-469)>9.3&&Math.abs(x-469)<13.8)return -1
if(Math.hypot(x-266,z-233)<6.2||x>=239&&x<=272&&z>210&&z<240)return -1
if(z>=299&&z<312.42&&Math.abs(x-469)<9){
 let d=Math.abs(x-469)
 if(z>311.78)return d<1.54?3.225:-1
 if(d>8.05||z<299.26||z<300.77&&d<2.6||d>4.25&&d<6.9&&[301,305,309].some(k=>Math.abs(z-k)<1.26)||Math.abs(d-2.8)<.43&&[301.5,305.5,309.5].some(k=>Math.abs(z-k)<.44)||Math.abs(d-1.85)<.34&&[306.5,310.5].some(k=>Math.abs(z-k)<.46))return -1
 return 3.225
}
if(z>=312.42&&z<313.78&&Math.abs(Math.abs(x-469)-1.79)<.22)return -1
if(z>313&&z<324&&Math.abs(x-469)<10)return Math.min(3.2,(324-z)*.318)
if(z>=312.38&&z<=313&&Math.abs(x-469)<9.5)return 3.2
if(z<312.38&&z>310&&Math.abs(x-469)<10)return -1
if(Math.min(Math.abs(x-464.25),Math.abs(x-478.45))<2.4&&z>=352&&z<=376)return 1.25*sin(pi*(z-352)/24)
if(z<312&&z>310&&Math.abs(x-469)<10)return -1
if(x>515.5&&x<534.5&&Math.abs(z-279.3)<1.85)return .24
if((x>=383&&x<545&&z>235&&z<367&&g.isPointInPath(lake,(x-160)*8,(z+128)*8))||blocked(x,z)||Math.hypot(x-469,z-287)<27&&!(z>311&&Math.abs(x-469)<9))return -1
return 0}
let touring=false,progress=0
// Pedestrian graph in local coordinates. Prefer paths and bridge decks.
const stride=480,cells=stride*581,groundCost=new Float32Array(cells),elevation=new Float32Array(cells)
const indexOfCell=(x,z)=>(Math.round(z)+112)*stride+Math.round(x)-180
const pointOf=id=>[id%stride+180,Math.floor(id/stride)-112]
function nearTrunk(x,z){return trunks.get(Math.round(z)*1024+Math.round(x))?.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)}
function obstruction(x,z){
 if(nearTrunk(x,z))return true
 if(z>352&&z<375&&Math.abs(Math.abs(x-471.35)-7.1)>2.19&&Math.abs(x-471.35)<10)return true
 if(z>314&&z<324&&Math.abs(Math.abs(x-469)-4.82)<.21)return true
 if(z>324&&z<353&&Math.abs(Math.abs(x-469)-15.2)<.62)return true
 if(z>321&&z<326&&Math.abs(Math.abs(x-469)-11.7)<2.05)return true
 if(z>220&&z<372&&x>552&&x<553&&z>349&&z<358)return true
 return false
}
function weight(id){
 if(groundCost[id])return groundCost[id]
 const [x,z]=pointOf(id)
 if(x<192||x>636||z< -104||z>461||obstruction(x,z))return groundCost[id]=-1
 let h=elevation[id]=floorAt(x,z)
 if(h<0)return groundCost[id]=-1
 let i=((z+128)*8*4096+(x-160)*8)*4
 let green=pixels[i+1]-pixels[i]>10
 let road=(Math.abs(z-135+(x-342)*.345)<8.4)
 let charge=green?5.8:1
 if(road)charge=11
 if(h>0)charge=1
 if(x>457&&x<485&&z>324&&z<375)charge=1
 return groundCost[id]=charge
}
function safePoint(x,z,h,pad=.145){
 if(h<0||obstruction(x,z))return false
 for(let dx of [-pad,pad])for(let dz of [-pad,pad]){
 let y=floorAt(x+dx,z+dz)
 if(y<0||Math.abs(y-h)>.38||obstruction(x+dx,z+dz))return false
 }
 return true
}
function clearWalk(a,b,limit=Infinity,margin=true){
 let dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)*8),last=floorAt(...a)
 for(let i=1;i<=n;i++){
 let x=a[0]+dx*i/n,z=a[1]+dz*i/n,h=floorAt(x,z)
 if(h<0||Math.abs(h-last)>.38||obstruction(x,z)||(Number.isFinite(limit)&&weight(indexOfCell(x,z))>limit))return false
 if(!safePoint(x,z,h,margin==='exit'?Math.min(.111,.041+.8*Math.hypot(x-a[0],z-a[1])):margin?.145:.111))return false
 last=h}
 return true
}
const edgeState=new Int8Array(cells*8)
function validEdge(id,next,k,x,z,u,v){
 let e=id*8+k
 if(edgeState[e])return edgeState[e]>0
 edgeState[e]=clearWalk([x,z],[u,v])?1:-1
 return edgeState[e]>0}
function canLand(x,z){
 if(x<192||x>636||z< -104||z>461||!safePoint(x,z,floorAt(x,z)))return false
 return !!plan([x,z],[464.25,358])
}
function plan(from,to){
 const origin=indexOfCell(...from),goal=indexOfCell(...to)
 let heap=[],score=new Float32Array(cells).fill(Infinity),parent=new Int32Array(cells).fill(-1),done=new Uint8Array(cells)
 function push(id,value){
 let i=heap.length;while(i>0){let j=(i-1)>>1;if(heap[j][1]<=value)break;heap[i]=heap[j];i=j}heap[i]=[id,value]}
 function pop(){
 let id=heap[0][0],tail=heap.pop(),i=0
 if(heap.length){while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++
 if(heap[j][1]>=tail[1])break;heap[i]=heap[j];i=j}heap[i]=tail}return id}
 for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){
 let id=origin+p*stride+q
 if(weight(id)<0||!clearWalk(from,pointOf(id),Infinity,'exit'))continue
 score[id]=Math.hypot(p,q);push(id,score[id])}
 const dirs=[-1,1,stride,-stride,stride+1,stride-1,-stride+1,-stride-1]
 while(heap.length){
 let id=pop();if(done[id])continue;done[id]=1
 let [x,z]=pointOf(id)
 if(Math.hypot(x-to[0],z-to[1])<1.55&&clearWalk([x,z],to,Infinity,false)){
 let path=[to];for(let u=id;u>=0;u=parent[u])path.push(pointOf(u));path.push(from);path.reverse()
 let simple=[path[0]]
 for(let i=0;i<path.length-1;){
 let t=Math.min(i+14,path.length-1)
 while(t>i+1&&!clearWalk(path[i],path[t],1.7))t--
 simple.push(path[t]);i=t}
 return simple.filter((a,i)=>!i||Math.hypot(a[0]-simple[i-1][0],a[1]-simple[i-1][1])>.001)
 }
 for(let k=0;k<dirs.length;k++){
 let next=id+dirs[k];if(done[next]||weight(next)<0||Math.abs(elevation[id]-elevation[next])>.58)continue
 let alt=score[id]+(k<4?1:1.4142)*groundCost[next]
 if(score[next]<=alt)continue
 let [u,v]=pointOf(next)
 if(k>=4&&(weight(indexOfCell(u,z))<0||weight(indexOfCell(x,v))<0))continue
 if(!validEdge(id,next,k,x,z,u,v))continue
 score[next]=alt;parent[next]=id;push(next,alt+Math.hypot(u-to[0],v-to[1])*1.03)
 }}
 return null
}
const crowd=document.getElementById('crowd')
crowd.onclick=()=>{bodies.visible=shirts.visible=contacts.visible=!bodies.visible;crowd.textContent=bodies.visible?'行人开启':'行人关闭'}
const quality=document.getElementById('quality')
quality.onclick=()=>{cinematic=!cinematic;quality.textContent=cinematic?'精细':'流畅';onresize()}
let walkChoice=false,destination=-1,pathLength=0
const routeNote=document.getElementById('routeNote'),choice=document.getElementById('choice'),router=document.getElementById('router')
function chooseWalk(enable){
 walkChoice=enable;choice.children[0].classList.toggle('on',!enable);choice.children[1].classList.toggle('on',enable)
}
menu.prepend(choice);choice.children[0].onclick=()=>chooseWalk(false);choice.children[1].onclick=()=>chooseWalk(true)
function message(text){
 routeNote.textContent=text;routeNote.hidden=false;clearTimeout(message.handle);message.handle=setTimeout(()=>routeNote.hidden=true,3200)
}
function guide(i){
 if(i!==99&&i!==8&&walk&&Math.hypot(pos.x-stops[i][6],pos.z-stops[i][7])<.1){go(i);return}
 if(i===8){go(i);return}
 if(!walk)change(true)
 stopTour()
 lookUntil=0;let p=i===99?customStop:stops[i],path=plan([pos.x,pos.z],p.slice(-2))
 if(!path){message('这里没有找到可通行路线，请走到附近道路再试。');return}
 if(path.length<2){if(i!==99)go(i);else message('已在此处');return}
 menu.hidden=true;route=path;progress=0;pathLength=0
 for(let j=1;j<path.length;j++)pathLength+=Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1])
 destination=i;touring=true;northTour=false;tour.textContent='停止漫步';place.textContent='前往'+p[0];router.hidden=false
}
function follow(dt){
 progress=Math.min(pathLength,progress+dt*2.2*paceFactor)
 let [x,z]=at(progress),[u,v]=at(Math.min(progress+4,pathLength))
 let target=destination===99?customStop:stops[destination],d=pathLength-progress
 let dir=d<1.7?Math.atan2(target[4]-x,z-target[5]):Math.atan2(u-x,z-v)
 let angle=dir-yaw
 if(!drag&&performance.now()>lookUntil){yaw+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-4*dt))
 pitch=T.MathUtils.damp(pitch,d<3?.085:.015,3,dt)}
 pos.set(x,T.MathUtils.damp(pos.y,.865+floorAt(x,z),23,dt),z)
 router.children[0].textContent=target[0]+'　约 '+Math.ceil(d*1.97)+' 米'
 if(d<.001){let id=destination;stopTour()
 if(id!==99){idx=id;place.textContent=target[0]+'  ⌃';Array.from(menu.children).slice(1).forEach((b,i)=>b.classList.toggle('on',i===idx))}
 message('已到达 · '+target[0])}
}
router.children[1].onclick=()=>stopTour()
ui('hold').onclick=()=>{pausedTrip=!pausedTrip;ui('hold').textContent=pausedTrip?'继续':'暂停';reveal()}

let northTour=false,route=[[469,442],[469,421],[464.25,393],[464.25,376],[464.25,352],[469,336],[469,315],[469,303]]
function stopTour(){pausedTrip=false;ui("hold").textContent="暂停";if(touring){place.textContent='当前位置  ⌃';destination=-1}router.hidden=true;touring=false;tour.textContent=(idx>=9&&idx<=13)?'过桥漫步':'自动漫步'}
function at(d){
for(let i=1;i<route.length;i++){let [x,z]=route[i-1],[u,v]=route[i],len=Math.hypot(x-u,z-v)
if(d<len)return [x+(u-x)*d/len,z+(v-z)*d/len]
d-=len}
return route.at(-1)}
tour.onclick=()=>{
if(touring)return stopTour()
northTour=(idx>=9&&idx<=13)
route=northTour?[[406,136],[399,115],[392.4,95],[405,91],[400,50],[424,44],[442,38]]:[[469,442],[469,421],[464.25,393],[464.25,376],[464.25,352],[469,336],[469,315],[469,303]]
change(true);go(northTour?12:2);progress=0;pathLength=route.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-route[i][0],p[1]-route[i][1]),0)
router.hidden=false;router.children[0].textContent=northTour?'北部生活区':'图书馆门厅';touring=true;tour.textContent='停止漫步';place.textContent=northTour?'天桥 → 生活区':'南门 → 图书馆'}
// Camera-space contact occlusion with edge-aware distance limits and display transform.
const screenTarget=new T.WebGLRenderTarget(8,8,{depthTexture:new T.DepthTexture(8,8,T.UnsignedIntType),type:T.UnsignedByteType})
screenTarget.texture.colorSpace=T.SRGBColorSpace
const post=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
const composite=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{lit:{value:screenTarget.texture},depth:{value:screenTarget.depthTexture},texel:{value:new T.Vector2()},persp:{value:new T.Vector2()},phase},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;
 uniform sampler2D lit,depth;uniform vec2 texel,persp;uniform float phase;
 vec3 eye(vec2 uv){
 float z=.06/(1.00005218-texture2D(depth,uv).r);
 return vec3((2.*uv-1.)*persp,-1.)*z;}
 float obscurance(vec3 p,vec3 n,float radius){
 float angle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.28318;
 vec2 q=vec2(cos(angle),sin(angle));
 float occ=0.;
 for(int j=0;j<16;j++){
 float r=.042+float(j)*.06;
 vec2 tap=v+q*max(vec2(1.8)*texel,vec2(radius*r)/(persp*(-2.*p.z)));
 vec3 d=eye(tap)-p;
 float dd=length(d);
 occ+=max(0.,dot(n,d)/max(dd,.0001)-.071)*(1.-smoothstep(radius*.32,radius*1.75,dd));
 q=mat2(-.7374,.67549,-.67549,-.7374)*q;
 }
 return min(.55,occ*.143);}
 void main(){
 vec3 p=eye(v);vec3 col=texture2D(lit,v).rgb;
 vec3 weights=vec3(.299,.587,.114);
 vec3 n1=texture2D(lit,v+vec2(0.,texel.y)).rgb,s1=texture2D(lit,v-vec2(0.,texel.y)).rgb;
 vec3 e1=texture2D(lit,v+vec2(texel.x,0.)).rgb,w1=texture2D(lit,v-vec2(texel.x,0.)).rgb;
 vec2 grad=vec2(dot(n1-s1,weights),dot(w1-e1,weights));
 float strength=length(grad);
 if(strength>.054){
 vec2 axis=grad/strength*texel*.71;
 vec3 pair=.5*(texture2D(lit,v+axis).rgb+texture2D(lit,v-axis).rgb);
 col=mix(col,pair,.64*smoothstep(.054,.28,strength));
 }
 if(-p.z<128.){
 vec3 a=eye(v+vec2(texel.x,0))-p,b=p-eye(v-vec2(texel.x,0));
 vec3 c=eye(v+vec2(0,texel.y))-p,d=p-eye(v-vec2(0,texel.y));
 vec3 norm=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 col*=1.-obscurance(p,norm,clamp(-p.z*.032,.19,1.55))*(1.-smoothstep(60.,128.,-p.z));
 }
 vec2 q=(v-.5)*1.6;
 col*=1.-.125*dot(q,q);
 float Y=dot(col,vec3(.2126,.7152,.0722));
 col=mix(vec3(Y),col,1.07);
 col=pow(max(col,vec3(0.)),vec3(1.035))*1.07;
 col+=vec3(.003,.005,.008)*(1.-smoothstep(.01,.17,Y));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
post.add(new T.Mesh(new T.PlaneGeometry(2,2),composite))

function finalFrame(){
 if(!cinematic){renderer.render(scene,cam);return}
 let w=world.width,h=world.height
 if(screenTarget.width!==w||screenTarget.height!==h)screenTarget.setSize(w,h)
 composite.uniforms.texel.value.set(1/w,1/h)
 let focal=Math.tan(cam.fov*pi/360);composite.uniforms.persp.value.set(cam.aspect*focal,focal)
 renderer.setRenderTarget(screenTarget);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,flatCam)
}

function walkStep(dx,dz,dt){
 let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075)),h=floorAt(pos.x,pos.z)
 dx/=n;dz/=n
 function attempt(u,v){
 let x=pos.x+u,z=pos.z+v
 if(x<192||x>636||z< -104||z>461)return false
 let next=floorAt(x,z)
 if(Math.abs(next-h)>.38||!safePoint(x,z,next,.041))return false
 pos.x=x;pos.z=z;h=next;return true
 }
 for(let j=0;j<n;j++){
 if(attempt(dx,dz))continue
 if(Math.abs(dx)>Math.abs(dz)){if(!attempt(dx,0))attempt(0,dz)}
 else if(!attempt(0,dz))attempt(dx,0)
 }
 pos.y=T.MathUtils.damp(pos.y,h+.86,22,dt)
}
let surveying=false;function draw(ms){if(surveying||!atlas.hidden||document.hidden){last=ms;requestAnimationFrame(draw);return}
let dt=Math.min(.1,(ms-last)*.001);last=ms
let speed=dt*paceFactor*(walk?1.85:36)*(keys.ShiftLeft?3:1),k=a=>keys['Key'+a]||keys['Arrow'+({W:'Up',A:'Left',S:'Down',D:'Right'})[a]]||0,f=k('W')-k('S'),r=k('D')-k('A')
f+=joystick[1];r+=joystick[0];speed/=Math.max(1,Math.hypot(f,r));let x=clamp(pos.x+speed*(sin(yaw)*f+cos(yaw)*r),180,662),z=clamp(pos.z+speed*(-cos(yaw)*f+sin(yaw)*r),-115,592),h=walk?floorAt(x,z):0
if(walk&&(f||r))walkStep(x-pos.x,z-pos.z,dt)
else if(!walk)pos.set(x,clamp(pos.y+speed*(k('E')-k('Q')),1,320),z)
else if(h>=0&&!touring)pos.y=T.MathUtils.damp(pos.y,h+.86,22,dt)
if(touring&&!pausedTrip&&destination>=0)follow(dt);else if(touring&&!pausedTrip){
progress+=dt*2.7*paceFactor;router.children[0].textContent=(northTour?"北部生活区":"图书馆门厅")+"　约 "+Math.ceil(Math.max(0,pathLength-progress)*1.97)+" 米"
let [a,b]=at(progress),[u,v]=at(progress+10)
pos.set(a,.92+Math.max(0,floorAt(a,b))+.021*sin(progress*4),b)
if(!drag&&ms>lookUntil){let angle=Math.atan2(u-a,b-v)-yaw;yaw+=Math.atan2(sin(angle),cos(angle))*dt*3
pitch+=((northTour?.035:b>325?Math.atan2(6,b-311):.015)-pitch)*dt*3}
if(northTour&&b===38){stopTour();idx=9;place.textContent="北部生活区  ⌃";menu.children[13].classList.remove("on");menu.children[10].classList.add("on")}else if(b===303){stopTour();idx=18;place.textContent='图书馆门厅  ⌃';menu.children[3].classList.remove('on');menu.children[19].classList.add('on')}}
cam.rotation.set(pitch,-yaw,0,'YXZ');sky.position.copy(pos)
atmosphere(ms);windowsNear();shadows();students(ms);swim(ms);updateWater(ms);reflectFacade(ms)
tickUI(ms);finalFrame();requestAnimationFrame(draw)}
function ui(id){return document.getElementById(id)}
const atlas=ui('atlas'),chart=ui('chart'),view2=ui('planView'),pc=view2.getContext('2d'),aerial=new Image()
aerial.src=surveyImages[1]
const icons={atlasBtn:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',snapBtn:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',prefBtn:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'}
for(let id in icons)ui(id).insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[id]+'"/></svg>')
ui('opt').prepend(crowd,quality)
let paceFactor=1,aim=null,trail=null,lookUntil=0,joystick=[0,0],lastPaint=-1,pausedTrip=false
const prefs=ui('prefs')
ui('prefBtn').onclick=()=>{menu.hidden=true;prefs.hidden=!prefs.hidden}
ui('shut').onclick=()=>prefs.hidden=true
ui('pace').oninput=e=>{paceFactor=+e.target.value;ui('rate').textContent=paceFactor.toFixed(1)+'×'}
function drawPlan(c,full){
 let sc=full?2:walk?5:1.4,w=c.canvas.width,h=c.canvas.height
 c.save();c.fillStyle='#172d2c';c.fillRect(0,0,w,h)
 c.translate(w/2,h/2);c.scale(sc,sc);c.translate(full?-384:-pos.x,full?-192:-pos.z)
 if(aerial.naturalWidth)c.drawImage(aerial,-0+128,-128,512,640)
 else c.drawImage(mapLayer.canvas,184,-104)
 c.fillStyle=full?'#06242438':'#102f2c35';c.fillRect(120,-140,570,760)
 let road=full?trail:touring?route:null
 if(road?.length){
 c.lineJoin='round';c.lineCap='round';c.beginPath()
 if(!full){c.moveTo(pos.x,pos.z);let left=progress
 for(let i=1;i<road.length;i++){left-=Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]);if(left<0)c.lineTo(...road[i])}}
 else for(let p of road)c.lineTo(...p)
 c.lineWidth=(full?13:19)/sc;c.strokeStyle='#143e37';c.stroke()
 c.lineWidth=(full?7:11)/sc;c.strokeStyle='#ffdc86';c.stroke()}
 if(full&&aim){c.fillStyle='#ffcc6c';c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.arc(...aim.to,6,0,2*pi);c.fill();c.stroke()}
 c.translate(pos.x,pos.z);c.rotate(yaw);c.scale((full?1.45:2.3)/sc,(full?1.45:2.3)/sc)
 c.fillStyle='#fff9';c.beginPath();c.moveTo(0,0);c.arc(0,0,37,-2.13,-1.01);c.fill()
 c.beginPath();c.moveTo(0,-16);c.lineTo(11,10);c.lineTo(0,6);c.lineTo(-11,10);c.closePath();c.strokeStyle='white';c.lineWidth=4;c.stroke();c.fillStyle='#1382bc';c.fill();c.restore()
 c.fillStyle='white';c.textAlign='center';c.font='bold 36px Arial';c.lineWidth=6;c.strokeStyle='#162e2d';c.strokeText('N',full?52:w/2,50);c.fillText('N',full?52:w/2,50)
}
mini.width=mini.height=460;mini.title='打开校园地图 · G'
function selectPoint(i,to){
 aim={i,to,name:i<0?'地图选点':stops[i][0]}
 const legal=to[0]>=192&&to[0]<=636&&to[1]>=-104&&to[1]<=461&&safePoint(...to,floorAt(...to))
 trail=legal&&walk?plan([pos.x,pos.z],to):null
 const valid=legal&&(trail||canLand(...to))
 const dist=trail?.reduce((d,p,j)=>j?d+Math.hypot(p[0]-trail[j-1][0],p[1]-trail[j-1][1]):0,0)
 ui('trip').textContent=aim.name+' · '+(!valid?'请点选校内道路或空地':!walk?'航拍中，可直接落地':!trail?'暂无可通行路线':dist<.5?'已在此处':'步行约 '+Math.ceil(dist*1.97)+' 米')
 ui('jump').disabled=!valid;ui('startWalk').disabled=!trail||!dist
 for(let b of chart.querySelectorAll('button'))b.classList.toggle('on',Number(b.dataset.id)===i)
 drawPlan(pc,true)
}
for(let [i,x,z,title] of [[13,279,26],[9,418,18],[10,533,-26],[11,554,15],[12,398,100],[4,499,167],[3,302,302],[5,581,257],[0,468,286,'图书馆'],[1,412,329],[7,555,345],[6,426,399],[2,471,435]]){
 let b=document.createElement('button');b.textContent=title||stops[i][0];b.dataset.id=i;b.style.left=(x-128)/5.12+'%';b.style.top=(z+128)/6.4+'%';chart.append(b)
 b.onclick=()=>selectPoint(i,stops[i].slice(-2))
}
function toggleAtlas(){
 atlas.hidden=!atlas.hidden;keys={};joystick=[0,0];prefs.hidden=menu.hidden=true;reveal()
 if(!atlas.hidden){if(destination>=0)selectPoint(destination===99?-1:destination,route.at(-1))
 else{aim=trail=null;ui('trip').textContent='蓝色箭头为当前位置 · 点击地图预览路线';ui('jump').disabled=ui('startWalk').disabled=true;chart.querySelectorAll('button').forEach(b=>b.classList.remove('on'));drawPlan(pc,true)}}
}
aerial.onload=()=>{if(!atlas.hidden)drawPlan(pc,true)}
ui('atlasBtn').onclick=mini.onclick=ui('exitAtlas').onclick=toggleAtlas
atlas.onclick=e=>{if(e.target===atlas)toggleAtlas()}
view2.onclick=e=>selectPoint(-1,[128+512*e.offsetX/view2.clientWidth,-128+640*e.offsetY/view2.clientHeight])
ui('jump').onclick=()=>{toggleAtlas();if(aim.i<0){if(!window.campus.land(...aim.to))message('请选择与主路连通的位置')}else{if(!walk)pos.set(aim.to[0],1,aim.to[1]);change(true);go(aim.i)}}
let customStop
function customWalk(to){
 customStop=['选定位置',0,0,0,to[0]+sin(yaw),to[1]-cos(yaw),...to];guide(99)
}
ui('startWalk').onclick=()=>{toggleAtlas();if(aim.i<0)customWalk(aim.to);else guide(aim.i)}
function walkHere(e){
 if(!walk)return message('请先切换至步行视角')
 cam.rotation.set(pitch,-yaw,0,"YXZ");cam.updateMatrixWorld(true);let ray=new T.Vector3(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(cam).sub(pos).normalize()
 if(ray.y>=-.006)return message('请双击近处的路面')
 for(let t=.2;t<110;t+=.09){
 let x=pos.x+t*ray.x,z=pos.z+t*ray.z,y=pos.y+t*ray.y,h=floorAt(x,z)
 if(h>=0&&y<=h){if(!safePoint(x,z,h)||x<192||x>636||z< -104||z>461)break;customWalk([x,z]);return}
 if(y<-.1)break}
 message('这里无法落脚，请选择附近道路')
}
let lastTouch=null,pinch=null,activeFingers=new Map(),lastTapTime=-1000
world.ondblclick=e=>{if(performance.now()-lastTapTime>400)walkHere(e)}
world.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return
 activeFingers.set(e.pointerId,e)
 if(activeFingers.size===2){let [a,b]=activeFingers.values();pinch=[Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),cam.fov];drag=null;lastTouch=null}
})
world.addEventListener('pointermove',e=>{
 if(!pinch||!activeFingers.has(e.pointerId))return
 activeFingers.set(e.pointerId,e)
 if(activeFingers.size===2){
 let [a,b]=activeFingers.values();cam.fov=clamp(pinch[1]*pinch[0]/Math.max(2,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),23,85);cam.updateProjectionMatrix()}
})
function releaseTouch(e){
 if(!activeFingers.has(e.pointerId))return
 let a=activeFingers.get(e.pointerId);activeFingers.delete(e.pointerId)
 if(!pinch&&e.type==='pointerup'&&Math.hypot(a.clientX-e.clientX,a.clientY-e.clientY)<9){
 if(lastTouch&&e.timeStamp-lastTouch.timeStamp<340&&Math.hypot(e.clientX-lastTouch.clientX,e.clientY-lastTouch.clientY)<24){lastTapTime=performance.now();walkHere(e);lastTouch=null}
 else lastTouch=e
 }
 if(!activeFingers.size)pinch=null
}
world.addEventListener('pointerup',releaseTouch);world.addEventListener('pointercancel',releaseTouch)
const stick=ui('stick')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stopTour();stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(31,Math.hypot(x,y))
 joystick=[x/l,-y/l];stick.firstChild.style.transform='translate('+x/l*31+'px,'+y/l*31+'px)'
}
stick.onlostpointercapture=()=>{joystick=[0,0];stick.firstChild.style.transform='none'}
Array.from(ui('flyPad').children).forEach((b,j)=>{let k=j?'KeyQ':'KeyE';b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[k]=1};b.onlostpointercapture=()=>keys[k]=0})
function captureScene(){
 cam.rotation.set(pitch,-yaw,0,"YXZ");cam.updateMatrixWorld(true);
 finalFrame();world.toBlob(b=>{if(!b)return;let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='未央校园-'+Date.now()+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);message('已生成无界面照片')},'image/jpeg',.97)
}
ui('snapBtn').onclick=captureScene
let bookmark=null
const spotKey='sust-campus-view-v1'
try{bookmark=JSON.parse(localStorage.getItem(spotKey))}catch{}
function prefAction(name,cb){
 let b=document.createElement('button');b.textContent=name;b.onclick=cb;ui('opt').append(b);return b
}
prefAction('记住此处',()=>{
 bookmark=[idx,walk,...pos.toArray(),yaw,pitch,cam.fov,phase.value,wet.value]
 backBtn.disabled=false
 try{localStorage.setItem(spotKey,JSON.stringify(bookmark));message('已保存当前视角')}catch{message('已保存至本次漫游')}
 prefs.hidden=true
})
const backBtn=prefAction('回到收藏',()=>{
 if(!bookmark)return
 let [i,w,x,y,z,a,b,f,l,r]=bookmark
 stopTour();change(w);go(i===8&&w?0:i);pos.set(x,y,z);yaw=a;pitch=b;cam.fov=f;cam.updateProjectionMatrix()
 if(wet.value!==r)rainButton.click();light(l);place.textContent='收藏视角  ⌃';prefs.hidden=true
})
backBtn.disabled=!bookmark
addEventListener('keydown',e=>{
 if(surveying)return
 if(e.code==='KeyV'){prefs.hidden=true;atlas.hidden=true;return}
 if(!atlas.hidden||['KeyG','KeyC','Escape'].includes(e.code)){
 e.stopImmediatePropagation();if(e.repeat)return
 if(e.code==='KeyG'||!atlas.hidden&&e.code==='Escape')toggleAtlas()
 else if(atlas.hidden&&e.code==='KeyC')captureScene()
 else if(e.code==='Escape'){menu.hidden=prefs.hidden=true;stopTour();hidden=false;reveal()}
 }
},true)

function tickUI(ms){
 if(!touring&&walk&&(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||joystick[0]||joystick[1])){
 const near=stops.map(([name,,,,,,x,z],i)=>[Math.hypot(pos.x-x,pos.z-z),i,name]).filter(a=>a[1]!==8).sort((a,b)=>a[0]-b[0])[0]
 place.textContent=(near[0]<24?near[2]:'当前位置')+'  ⌃'
 }
 if(ms-lastPaint<95)return
 lastPaint=ms;drawPlan(ctx,false);ui('flyPad').classList.toggle('active',!walk)
 if(touring)router.style.setProperty('--done',Math.round(progress/pathLength*100)+'%')
}


function option(id,label,action){
 let b=document.createElement('button');b.id=id;b.textContent=label;ui('opt').append(b)
 b.onclick=()=>{let on=b.classList.toggle('on');b.setAttribute('aria-pressed',String(on));action(on)}
 return b
}
const rainButton=option('rainMode','细雨',on=>{wet.value=Number(on);light(phase.value);times.children[0].textContent=on?'阴天':'☀ 晴昼'})
const glow=canvas(128,128),falloff=glow.createRadialGradient(64,64,0,64,64,64)
;['#fffde6ff','#ffdd8a77','#ffba5828','#ff942e0e','#ff962000'].forEach((v,j)=>falloff.addColorStop([0,.12,.29,.55,1][j],v))
glow.fillStyle=falloff;glow.fillRect(0,0,128,128)
const shine=new T.SpriteMaterial({map:tex(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),halos=new T.Group()
for(let z=318;z<424;z+=7)for(let x of [451,487]){
 let b=new T.Sprite(shine);b.position.set(x,2.71,z);b.scale.setScalar(2.32);halos.add(b)
}
scene.add(halos)
const streaks=new Float32Array(1800*6),rainGeo=new T.BufferGeometry()
rainGeo.setAttribute('position',new T.BufferAttribute(streaks,3))
const drizzle=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd7e6ee,transparent:true,opacity:.19,depthWrite:false}))
drizzle.frustumCulled=false;scene.add(drizzle)
function atmosphere(ms){
 let inside=pos.z<312.2&&pos.z>299&&Math.abs(pos.x-469)<9&&pos.y<7
 halos.visible=phase.value!==0;shine.opacity=phase.value===1?.55:.91
 drizzle.visible=!!wet.value&&!inside&&pos.y<12
 if(drizzle.visible){
 let t=ms*.001
 for(let j=0;j<1800;j++){
 let i=j*6,x=pos.x-10+((j*7.3471+t*.58-pos.x%20+40)%20),z=pos.z-10+((j*3.4357+t*.16-pos.z%20+40)%20)
 let y=pos.y+6-((j*5.791+t*(5.3+j%7*.33)+pos.y)%10)
 streaks[i]=x;streaks[i+1]=y;streaks[i+2]=z;streaks[i+3]=x+.013;streaks[i+4]=y-.125;streaks[i+5]=z+.003
 }
 rainGeo.attributes.position.needsUpdate=true
 }
 soundTick(ms,inside)
}
let ac,bus,air,waterNoise,downpour,sample,lastChirp=0,paces=0,earX=0,earZ=0
function wash(hz,type,level){
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain()
 s.buffer=sample;s.loop=true;f.type=type;f.frequency.value=hz;v.gain.value=level;s.connect(f).connect(v).connect(bus);s.start(0,Math.random());return v.gain
}
const audioButton=option('soundMode','环境音',on=>{
 if(!ac){ac=new AudioContext();bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination)
 sample=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);let a=sample.getChannelData(0)
 for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
 air=wash(510,'lowpass',.04);waterNoise=wash(1500,'bandpass',0);downpour=wash(4100,'lowpass',0)}
 if(on)ac.resume()
 bus.gain.setTargetAtTime(on?.44:0,ac.currentTime,.1)
})
function soundTick(ms,inside){
 if(!ac||!audioButton.classList.contains('on'))return
 let t=ac.currentTime,d=Math.hypot(pos.x-462,pos.z-331)
 air.setTargetAtTime((inside?.01:.065)+.014*sin(ms*.0007),t,.4)
 waterNoise.setTargetAtTime(inside?0:Math.max(0,1-d/62)*(.08+.024*cos(ms*.0026)),t,.25)
 downpour.setTargetAtTime(wet.value*(inside?.021:.136),t,.25)
 if(!wet.value&&phase.value!==2&&!inside&&ms>lastChirp){
 lastChirp=ms+4200+Math.random()*6500
 let freq=1810+Math.random()*1000
 for(let k=0;k<3;k++){
 let o=ac.createOscillator(),v=ac.createGain(),at=t+k*.154
 o.frequency.setValueAtTime(freq*.89,at);o.frequency.linearRampToValueAtTime(freq*1.22,at+.055);o.frequency.exponentialRampToValueAtTime(freq*(.94-.04*k),at+.119)
 v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.016,at+.026);v.gain.exponentialRampToValueAtTime(.00001,at+.126)
 o.connect(v).connect(bus);o.start(at);o.stop(at+.14)
 }}
 let diff=Math.hypot(pos.x-earX,pos.z-earZ);earX=pos.x;earZ=pos.z
 if(walk&&diff<1)paces+=diff
 if(paces>.56){paces=0;let src=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();src.buffer=sample;src.connect(f).connect(v).connect(bus)
 f.frequency.value=wet.value?1100:430+Math.random()*240;v.gain.setValueAtTime(.24,t);v.gain.exponentialRampToValueAtTime(.0001,t+.15);src.start(t,Math.random(),.16)}
}
document.addEventListener('visibilitychange',()=>{if(ac&&audioButton.classList.contains('on'))document.hidden?ac.suspend():ac.resume()})

go(0);reveal()
Object.assign(window,{campus:{go,guide,plan,obstruction,change,cam,stops,floorAt,at,light,renderer,scene,solid,g,lake,
pause(){keys={};stopTour();drag=null;menu.hidden=true;surveying=true},
resume(){surveying=false;hidden=false;reveal()},
land(x,z){
 if(!canLand(x,z))return false
 let near=stops.map(([name,a,b,c,u,v,m,n],i)=>({i,d:Math.hypot(x-m,z-n)})).filter(q=>q.i!==8).sort((a,b)=>a.d-b.d)[0]
 if(!walk){pos.set(x,.86+floorAt(x,z),z);change(true)}go(near.i);pos.set(x,floorAt(x,z)+.86,z)
 yaw=Math.atan2(stops[idx][4]-x,z-stops[idx][5]);pitch=.04;place.textContent='实地定位  ⌃';return true
},pose:()=>[...pos.toArray(),yaw,pitch]}})
document.getElementById('loading').remove();attachSurvey()
requestAnimationFrame(draw)



}
startCampus().catch(e=>{document.getElementById("loading").textContent="场景载入失败 "+e.message;console.error(e)})