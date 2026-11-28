// Java model coordinates are sixteenths of a block. Face vertices start at the
// upper left as seen from outside, matching the resource pack's UV convention.
const faceCorners = {
  south:[6,7,5,4], north:[3,2,0,1], east:[7,3,1,5],
  west:[2,6,4,0], up:[2,3,7,6], down:[4,5,1,0]
};
const normals={east:[1,0,0],west:[-1,0,0],up:[0,1,0],down:[0,-1,0],south:[0,0,1],north:[0,0,-1]};
const faceNames=Object.keys(normals);
function turn(point,axis,angle,origin=[8,8,8],rescale=false){
  if(!angle)return point;
  const i={x:1,y:2,z:0}[axis],j=(i+1)%3;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=rescale?1/Math.abs(c):1;
  const u=point[i]-origin[i],v=point[j]-origin[j],out=point.slice();
  out[i]=origin[i]+(u*c-v*s)*k;
  out[j]=origin[j]+(u*s+v*c)*k;
  return out;
}
function transform(point,part,rot){
  if(rot)point=turn(point,rot.axis,rot.angle,rot.origin,rot.rescale);
  return turn(turn(point,'x',-part.x),'y',-part.y);
}
function direction(face,part){
  const n=transform(normals[face].map(a=>8+a),part).map(a=>Math.round(a-8));
  return faceNames.find(f=>normals[f].every((v,i)=>v===n[i]));
}
function uvPosition(face,[x,y,z]){
  switch(face){
    case 'north':return [16-x,16-y];case 'south':return [x,16-y];
    case 'east':return [16-z,16-y];case 'west':return [z,16-y];
    case 'up':return [x,z];case 'down':return [x,16-z];
  }
}
const plants=/flower|poppy|daisy|tulip|fern|short_grass|tall_grass|allium|torch|vine|chain|sign|button|fire$|lava|amethyst_cluster|cornflower|dandelion|open_book|item_frame|azure_bluet/;
const occluders=new Set(),collisionBoxes=new Map(),blockMeshes=new Map();
function modelGeometry(id,state,variant){
  const variants=resolveBlockModels(id,state,variant);
  const cacheKey=id+JSON.stringify(state)+variants.map(p=>p.model.elements?.length+':'+p.x+':'+p.y).join('/');
  // Weighted choices can have identical element counts. Keep distinct model references.
  const hit=blockMeshes.get(cacheKey);
  if(hit&&hit.variants.every((p,i)=>p.model===variants[i].model))return hit;
  const faces=[],boxes=[];let full=false;
  for(const part of variants)for(const element of part.model.elements||[]){
    const corners=Array.from({length:8},(_,i)=>transform(element.from.map((n,k)=>i&(1<<k)?element.to[k]:n),part,element.rotation));
    const bounds=[0,1,2].map(k=>corners.map(p=>p[k]/16));
    const lo=bounds.map(a=>Math.min(...a)),hi=bounds.map(a=>Math.max(...a));
    if(!plants.test(id)||id.includes('pot'))boxes.push([...lo,...hi]);
    if(lo.every(n=>Math.abs(n)<.0001)&&hi.every(n=>Math.abs(n-1)<.0001)&&!/(leaves|glass|ice|spawner)/.test(id))full=true;
    for(const [name,f] of Object.entries(element.faces)){
      const oriented=direction(name,part),order=faceCorners[name],vertices=order.map(i=>corners[i].map(n=>n/16));
      const uv= f.uv || [...uvPosition(name,element.from.map((n,k)=>order[0]&(1<<k)?element.to[k]:n)),...uvPosition(name,element.from.map((n,k)=>order[2]&(1<<k)?element.to[k]:n))];
      const uvs=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
      let offset=(f.rotation||0)/90;
      if(part.uvlock){
        const canonical=order.map(i=>transform([0,1,2].map(k=>i&(1<<k)?16:0),part));
        const [u,v]=uvPosition(oriented,canonical[0]).map(Math.round);
        offset+=v===0?(u===0?0:1):(u===0?3:2);
      }
      faces.push({vertices,uv:vertices.map((_,i)=>uvs[(i+offset)%4].map(n=>n/16)),texture:f.texture,
        tint:f.tintindex>=0,oriented,cull:f.cullface&&direction(f.cullface,part),ao:part.model.ambientocclusion!==false,shade:element.shade!==false});
    }
  }
  if(/fence|_wall$/.test(id)&&!id.includes('sign'))for(const b of boxes)b[4]=Math.max(1.5,b[4]);
  const geometry={variants,faces,boxes,full};blockMeshes.set(cacheKey,geometry);return geometry;
}
function collide(x,y,z){
  const left=x-.24,right=x+.24,front=z-.24,back=z+.24;
  for(let i=Math.floor(left);i<=Math.floor(right);i++)for(let k=Math.floor(front);k<=Math.floor(back);k++)
    for(let j=Math.floor(y)-1;j<=Math.floor(y+1.72);j++){
      const shapes=collisionBoxes.get(key(i,j,k));
      if(shapes?.some(b=>right>i+b[0]+.0001&&left<i+b[3]-.0001&&y+1.72>j+b[1]+.0001&&y<j+b[4]-.0001&&back>k+b[2]+.0001&&front<k+b[5]-.0001))return true;
    }
  return false;
}
function compileWorld(layer){
  const cells=[],sky=new Map(),lamps=[],opaque=[],transparent=[],clouds=[],particles=[];
  for(const [coord,{id,state}] of blocks){
    const [x,y,z]=coord.split(',').map(Number),seed=((x*73856093)^(y*19349663)^(z*83492791))>>>0;
    const mesh=modelGeometry(id,state||{},seed);
    cells.push({x,y,z,id,mesh});
    if(mesh.boxes.length)collisionBoxes.set(coord,mesh.boxes);
    if(mesh.full){occluders.add(coord);const col=x+','+z;sky.set(col,Math.max(sky.get(col)??-100,y))}
    if(/lantern|torch|lava|fire$/.test(id))lamps.push([x,y,z]);
  }
  const occupied=(x,y,z)=>occluders.has(key(x,y,z));
  const addQuad=(buffer,points,uv,slot,color,lighting,motion=0)=>{
    for(const i of [0,1,2,0,2,3])buffer.push(...points[i],...uv[i],slot,...color,lighting[i],motion);
  };
  for(const {x,y,z,id,mesh} of cells){
    let glow=0;
    for(const [a,b,c] of lamps)glow=Math.max(glow,1-Math.hypot(x-a,y-b,z-c)/5);
    const covered=sky.get(x+','+z)>y;
    for(const f of mesh.faces){
      const [dx,dy,dz]=normals[f.cull||f.oriented];
      if(f.cull&&(occupied(x+dx,y+dy,z+dz)||id.includes('glass')&&blocks.get(key(x+dx,y+dy,z+dz))?.id===id))continue;
      const n=normals[f.oriented],axes=[0,1,2].filter(i=>!n[i]);
      const base=f.shade?({up:1,down:.52,east:.68,west:.64,north:.8,south:.83})[f.oriented]:.94;
      const emissive=/lava|torch|lantern|fire$/.test(id);
      const light=f.vertices.map(point=>{
        let ao=0;
        if(f.ao){
          const q=[x+n[0],y+n[1],z+n[2]],a=q.slice(),b=q.slice(),c=q.slice();
          for(const [i,side] of [[axes[0],a],[axes[1],b]]){const d=point[i]<.5?-1:1;side[i]+=d;c[i]+=d}
          const l=+occupied(...a),r=+occupied(...b);ao=l&&r?3:l+r+(+occupied(...c));
        }
        return emissive?1:Math.min(1.06,base*(1-.075*ao)*(covered?.80:1)+glow*.16);
      });
      const tint=f.tint?(id.includes('leaves')?PACK.tints?.foliage||[.47,.68,.29]:PACK.tints?.grass||[.56,.73,.36]):[1,1,1];
      addQuad(id.includes('glass')?transparent:opaque,f.vertices.map(v=>[v[0]+x,v[1]+y,v[2]+z]),f.uv,layer(f.texture),tint,light,id==='open_book'?3:0);
    }
  }
  const uv=[[0,0],[1,0],[1,1],[0,1]],white=[1,1,1],bright=[1,1,1,1];
  for(const sign of signs){
    const n=normals[sign.facing||"south"];
    const w=sign.width||.92, h=sign.textHeight||.20;
    const slot=layer("label:"+sign.text);
    const drawTextFace=(normal,back=false)=>{
      const right=[normal[2],0,-normal[0]];
      const offset=sign.surfaceOffset||.047;
      let pts=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[
        sign.x+right[0]*w*a/2+normal[0]*offset,
        sign.y+h*b/2,
        sign.z+right[2]*w*a/2+normal[2]*offset
      ]);
      let tex=uv;
      if(back){pts=[pts[1],pts[0],pts[3],pts[2]];tex=[[1,0],[0,0],[0,1],[1,1]]}
      addQuad(transparent,pts,tex,slot,white,bright);
    };
    drawTextFace(n);
    drawTextFace(n.map(v=>-v),true);
  }
  for(const e of effects){
    const smoke=e.type==='smoke';
    const textureList = smoke ? PACK.particles?.smoke : PACK.particles?.enchant;
    const texture = textureList?.[0];
    if(!texture)continue;
    for(let i=0;i<5;i++){
      const x=e.x+(random()-.5)*(smoke?.35:2),y=e.y+random(),z=e.z+(random()-.5)*(smoke?.35:2),r=smoke?.13:.07;
      const ptex = textureList[Math.floor(random()*textureList.length)];
      addQuad(particles,[[x-r,y+r,z],[x+r,y+r,z],[x+r,y-r,z],[x-r,y-r,z]],uv,layer(ptex),smoke?[.68,.68,.68]:white,bright,smoke?1:2);
    }
  }
  return [opaque,[],transparent,particles];
}
