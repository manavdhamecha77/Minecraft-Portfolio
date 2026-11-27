// All coordinates use blocks. The overview and first-person camera share a single mesh.
const canvas=document.querySelector('#world'), gl=canvas.getContext('webgl',{alpha:true,antialias:true});
const CONFIG={deathY:-23,spawn:[0.5,2,11.5]},blocks=new Map(),heights=new Map(),details=[],stations=[];
const key=(x,y,z)=>x+','+y+','+z,put=(x,y,z,t)=>blocks.set(key(x,y,z),t);
let seed=84731;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const elevation=(x,z)=>heights.get(Math.floor(x)+','+Math.floor(z))??-100;
for(let x=-16;x<=16;x++)for(let z=-16;z<=16;z++){
 const angle=Math.atan2(z,x),r=Math.hypot(x,z)/(15+.9*Math.sin(5*angle)+1.2*Math.cos(3*angle));
 if(r>1)continue;
 const h=z<-3&&x<1?1:0,bottom=-Math.floor(2+9*(1-r*r)+random()*2);
 heights.set(x+','+z,h+1);
 for(let y=bottom;y<=h;y++)put(x,y,z,y===h?'grass':y>h-3?'dirt':random()<.09?'ore':'stone');
}
const box=(x,y,z,w,h,d,t)=>details.push([x,y,z,w,h,d,t]);
function path(ax,az,bx,bz){for(let s=0;s<=48;s++){let x=Math.round(ax+(bx-ax)*s/48),z=Math.round(az+(bz-az)*s/48);for(let i=0;i<2;i++){let y=elevation(x+i,z);if(y>-90)put(x+i,y-1,z,random()<.23?'cobble':'path')}}}
for(const [x,z] of [[-6,-4],[6,-5],[8,5],[-8,6],[0,11]])path(0,1,x,z);
function solid(x,y,z,w,h,d,t){for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let k=0;k<d;k++)put(x+i,y+j,z+k,t)}
// Gabled cabin, inset windows, open doorway and a stone chimney.
for(let x=-9;x<=-3;x++)for(let z=-10;z<=-5;z++)for(let y=2;y<6;y++){
 if(x!==-9&&x!==-3&&z!==-10&&z!==-5)continue;
 if(z===-5&&x===-6&&y<5)continue;
 let corner=(x===-9||x===-3)&&(z===-5||z===-10);
 put(x,y,z,corner?'log':y===4&&(x===-8||x===-4||z===-8)?'glass':'plank');
}
for(let x=-10;x<=-2;x++){let rise=4-Math.abs(x+6);solid(x,6+rise,-11,1,1,8,'roof');if(rise)solid(x,6,-10,1,rise,6,'plank')}
solid(-8,6,-9,1,5,1,'cobble');
function tree(x,z,h){let y=elevation(x,z);solid(x,y,z,1,h,1,'log');for(let j=0;j<4;j++){let r=j<2?2:1;for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++)if((Math.abs(i)+Math.abs(k)<2*r||random()>.55)&&(i||k||j>1))put(x+i,y+h-2+j,z+k,'leaf')}}
for(const p of [[-12,0,5],[-1,-12,6],[10,-7,5],[12,1,4],[-9,8,4]])tree(...p);
function fence(x,z,dx,dz,n){for(let i=0;i<n;i++){let a=x+dx*i,b=z+dz*i,y=elevation(a,b);box(a+.4,y,b+.4,.22,1.45,.22,'log');if(i<n-1)for(let v of [.46,1])box(a+.43,y+v,b+.43,dx+.16,.15,dz+.16,'plank')}}
fence(3,11,1,0,6);fence(-13,1,0,1,5);
for(let x=3;x<8;x++)solid(x,1,-8,1,2,1,'books');
solid(3,1,-7,1,2,2,'books');box(5,1,-5,1,.85,1,'magic');box(5.1,1.85,-4.9,.8,.13,.6,'paper');
for(let i=0;i<3;i++){let x=6+i*2;box(x,1,3,1.4,.5,1.4,'cobble');box(x+.22,1.5,3.22,.96,1,.96,['magic','books','ore'][i])}
function sign(x,z){let y=elevation(x,z);box(x+.46,y,z+.45,.12,1.45,.12,'log');box(x-.18,y+1,z+.4,1.45,.7,.15,'plank');for(let i=0;i<2;i++)box(x+.05,y+1.2+i*.2,z+.56,.92,.06,.02,'roof')}
for(let p of [[-1,10],[-7,5],[-9,4],[-10,3]])sign(...p);
box(-3,1,8,1.35,1,1,'chest');box(-2.45,1.45,9,.22,.35,.08,'paper');
for(let i=0;i<320;i++){let x=Math.floor(random()*31)-15,z=Math.floor(random()*31)-15,y=elevation(x,z);if(blocks.get(key(x,y-1,z))!=='grass'||blocks.has(key(x,y,z))||x>=-10&&x<=-2&&z<-4)continue;
 let f=random()<.33;box(x+.45,y,z+.45,.11,.46,.1,'stems');box(x+.28,y+.1,z+.45,.22,.13,.11,'leaf');if(f)box(x+.29,y+.38,z+.32,.36,.2,.32,random()<.5?'poppy':'daisy')}
for(let [x,z] of [[1,9],[-4,-3],[6,1],[-5,5]]){let y=elevation(x,z);box(x+.4,y,z+.4,.17,.9,.17,'log');box(x+.37,y+.9,z+.37,.23,.27,.23,'flame')}
stations.push([0,10,'Spawn'],[-6,-5,'About me'],[5,-5,'Skills'],[8,3,'Projects'],[-8,5,'Experience & education'],[-3,8,'Contact']);
const palette={grass:[105,159,64],turf:[119,87,58],dirt:[127,91,61],stone:[139,140,136],ore:[92,94,91],cobble:[144,145,134],path:[179,150,94],log:[108,82,48],plank:[185,146,88],roof:[104,73,45],leaf:[72,127,45],glass:[137,202,217],books:[160,113,65],magic:[68,39,80],paper:[240,218,155],stems:[96,147,54],poppy:[231,65,47],daisy:[248,231,133],flame:[255,199,56],chest:[180,123,49],cloud:[255,255,255]};
const types=Object.keys(palette),atlas=new Uint8Array(512*16*4);
types.forEach((type,n)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 let c=palette[type],v=(random()-.5)*.24;
 if(type==='turf'&&y>12-Math.floor(random()*3))c=palette.grass;
 if(['plank','roof','chest'].includes(type)&&(y%4===0||(x+8*Math.floor(y/4))%16===0))v-=.22;
 if(type==='log')v+=.14*Math.sin(x*2);
 if(type==='books'&&y%8>1)c=[[115,52,44],[57,96,89],[145,139,67],[66,59,85]][(Math.floor(x/2)+Math.floor(y/8))%4];
 if(type==='leaf')v+=(random()>.75?-.25:0);
 if(type==='cloud')v=0;
 let o=4*(512*y+n*16+x);for(let k=0;k<3;k++)atlas[o+k]=Math.min(255,c[k]*(1+v));atlas[o+3]=255;
}});
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 pos;attribute vec2 uv;attribute float shade;uniform vec3 eye,R,U,F;uniform vec4 lens;uniform vec2 shift;uniform float drift;varying vec2 tex;varying float light,dist;void main(){vec3 p=pos-eye+vec3(drift,0.,0.);float z=dot(p,F);float w=mix(1.,z,lens.z);gl_Position=vec4(dot(p,R)*lens.x+shift.x*w,dot(p,U)*lens.y+shift.y*w,mix(z/180.-.5,z*1.001-.12,lens.z),w);tex=uv;light=shade;dist=z;}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D tiles;varying vec2 tex;varying float light,dist;void main(){vec3 c=texture2D(tiles,tex).rgb*light;gl_FragColor=vec4(mix(c,vec3(.73,.85,.96),smoothstep(60.,180.,dist)*.75),1.);}`));gl.linkProgram(program);gl.useProgram(program);
let verts=[];const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],corners=[[1,5,7,3],[4,0,2,6],[2,3,7,6],[4,5,1,0],[5,4,6,7],[0,1,3,2]];
function emit(x,y,z,w,h,d,t,cull){directions.forEach(([dx,dy,dz],f)=>{if(cull&&blocks.has(key(x+dx,y+dy,z+dz)))return;let tile=types.indexOf(t==='grass'&&dy!==1?(dy===0?'turf':'dirt'):t);
 for(let i of [0,1,2,0,2,3]){let c=corners[f][i];verts.push(x+(c&1)*w,y+((c>>1)&1)*h,z+((c>>2)&1)*d,(tile*16+.1+(i===1||i===2?15.8:0))/512,(.1+(i>=2?15.8:0))/16,[.86,.73,1.04,.59,.94,.79][f])}})}
for(let [k,t] of blocks)emit(...k.split(',').map(Number),1,1,1,t,true);
for(let b of details)emit(...b,false);
const land=verts.length/6;
for(let i=0;i<70;i++){let x=random()*220-110,z=random()*220-110;if(Math.hypot(x,z)<38)continue;emit(x,14+random()*8,z,6+random()*14,1+random(),3+random()*5,'cloud',false)}
const count=verts.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);verts=null;
for(let [n,s,o] of [['pos',3,0],['uv',2,12],['shade',1,20]]){let a=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,s,gl.FLOAT,false,24,o)}
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,16,0,gl.RGBA,gl.UNSIGNED_BYTE,atlas);for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);
gl.enable(gl.DEPTH_TEST);const uniforms=Object.fromEntries(['eye','R','U','F','lens','shift','drift'].map(n=>[n,gl.getUniformLocation(program,n)]));
const keys=new Set(),dialog=document.querySelector('dialog'),hint=document.querySelector('#hint');let active=false,falling=false,p,yaw,pitch,vy,ground,near,last=0;
function reset(){p=CONFIG.spawn.slice();yaw=0;pitch=-.09;vy=0;ground=false;keys.clear();near=null;hint.textContent=''}
reset();
function overview(){active=false;keys.clear();document.body.classList.remove('playing');if(document.pointerLockElement)document.exitPointerLock()}
function lock(){if(matchMedia('(pointer:fine)').matches)canvas.requestPointerLock?.()?.catch?.(()=>{})}
enter.onclick=()=>{reset();active=true;document.body.classList.add('playing');guide.classList.remove('open');lock()};
help.onclick=()=>guide.classList.toggle('open');
function interact(){if(!active||!near||dialog.open)return;keys.clear();renderStation(near[2]);dialog.showModal();if(document.pointerLockElement)document.exitPointerLock()}
document.querySelector('#close').onclick=()=>dialog.close();dialog.onclose=()=>{if(active)lock()};use.onclick=interact;
onkeydown=e=>{if(e.code==='Escape'&&!dialog.open){overview();return}if(active&&!dialog.open){e.preventDefault();keys.add(e.code);if(e.code==='KeyE')interact()}};
onkeyup=e=>keys.delete(e.code);onblur=()=>keys.clear();canvas.onclick=()=>{if(active&&!dialog.open)lock()};
function look(dx,dy){yaw+=dx*.0025;pitch=Math.max(-1.5,Math.min(1.5,pitch-dy*.0025))}
onmousemove=e=>{if(active&&document.pointerLockElement===canvas&&!falling)look(e.movementX,e.movementY)};
canvas.onpointermove=e=>{if(active&&e.buttons&&document.pointerLockElement!==canvas)look(e.movementX,e.movementY)};
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)};b.onlostpointercapture=()=>keys.delete(b.dataset.k)});
function collide(x,y,z){for(let a=Math.floor(x-.24);a<=Math.floor(x+.24);a++)for(let b=Math.floor(z-.24);b<=Math.floor(z+.24);b++)for(let j=Math.floor(y+.001);j<=Math.floor(y+1.72);j++)if(blocks.has(key(a,j,b)))return true;return false}
function move(dt){if(falling||dialog.open)return;const sneaking=keys.has('ShiftLeft')||keys.has('ShiftRight'),speed=sneaking?1.5:keys.has('ControlLeft')||keys.has('ControlRight')?6.1:4.3;
 let x=+keys.has('KeyD')-keys.has('KeyA'),z=+keys.has('KeyW')-keys.has('KeyS'),step=dt*speed/Math.max(1,Math.hypot(x,z));
 for(let [axis,d] of [[0,(x*Math.cos(yaw)+z*Math.sin(yaw))*step],[2,(x*Math.sin(yaw)-z*Math.cos(yaw))*step]]){let q=p.slice();q[axis]+=d;if(!collide(...q)&&(!ground||!sneaking||collide(q[0],q[1]-.08,q[2])))p=q}
 if(ground&&keys.has('Space'))vy=8.2;vy-=23*dt;let y=p[1]+vy*dt;if(collide(p[0],y,p[2])){ground=vy<0;if(ground)p[1]=Math.floor(p[1]+.001);vy=0}else{p[1]=y;ground=false}
 near=stations.find(s=>Math.hypot(p[0]-s[0],p[2]-s[1])<3.5&&Math.abs(p[1]-elevation(s[0],s[1]))<3);hint.textContent=near?'E · '+near[2]:'';
 if(p[1]<CONFIG.deathY){falling=true;death.classList.add('active');setTimeout(()=>{reset();falling=false;death.classList.remove('active')},850)}}
function frame(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(active){move(dt/2);move(dt/2)}let ratio=Math.min(devicePixelRatio,1.75),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 let narrow=innerWidth<700,angle=active?yaw:-.62,tilt=active?pitch:-.48,c=Math.cos(angle),s=Math.sin(angle),v=Math.cos(tilt),t=Math.sin(tilt),F=[s*v,t,-c*v],scale=narrow?1.84*w/h/35:Math.min(2/36,1.2*w/h/36);
 gl.uniform3fv(uniforms.R,[c,0,s]);gl.uniform3fv(uniforms.U,[-s*t,v,c*t]);gl.uniform3fv(uniforms.F,F);gl.uniform3fv(uniforms.eye,active?[p[0],p[1]+(keys.has('ShiftLeft')?1.36:1.62),p[2]]:F.map(a=>-a*55));gl.uniform4f(uniforms.lens,(active?1.38:scale)*h/w,active?1.38:scale,active?1:0,0);gl.uniform2f(uniforms.shift,active?0:narrow?0:.34,active?0:narrow?-.32:-.045);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.drift,0);gl.drawArrays(gl.TRIANGLES,0,land);gl.uniform1f(uniforms.drift,Math.sin(now/150000)*16);gl.drawArrays(gl.TRIANGLES,land,count-land);requestAnimationFrame(frame)}
requestAnimationFrame(frame);

