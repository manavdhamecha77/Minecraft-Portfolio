// Each origin names the centre of a building and the Y coordinate of its floor surface.
const CONFIG = {
  seed: 84731, deathY: -24, spawn: [0.5, 2.01, 12.5],
  terrain: { radiusX: 18.2, radiusZ: 17.6, depth: 13 },
  origins: {
    pavilion: [0, 2, 12], cottage: [-8, 3, -7], sanctuary: [2, 3, -11],
    workshop: [10, 2, -3], garden: [-10, 2, 4], post: [9, 2, 9], oak: [0, 2, 0]
  }
};
const blocks = new Map(), heights = new Map(), stations = [], signs = [], effects = [];
const key = (x,y,z) => [x,y,z].join(',');
const elevation = (x,z) => heights.get(Math.floor(x)+','+Math.floor(z)) ?? -100;
let layoutSeed = CONFIG.seed;
function random() {
  layoutSeed = (Math.imul(layoutSeed,1664525)+1013904223)>>>0;
  return layoutSeed/4294967296;
}
const cardinal = {north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};
const opposite = {north:'south',south:'north',east:'west',west:'east'};
const defaults = {
  grass_block:{snowy:false}, lantern:{hanging:false}, barrel:{facing:'up',open:false},
  furnace:{facing:'south',lit:true},blast_furnace:{facing:'south',lit:true},
  amethyst_cluster:{facing:'up'}, spruce_fence_gate:{facing:'south',in_wall:false,open:true},
  stone_button:{facing:'east',face:'floor',powered:false},iron_chain:{axis:'y'},
  chest:{facing:'south',type:'single'},stone_brick_slab:{type:'bottom'},spruce_slab:{type:'bottom'}
};
function place(x,y,z,id,state={}) {
  if (id === 'air') { blocks.delete(key(x,y,z)); return; }
  let base=defaults[id] || {};
  if(id.endsWith('_log')) base={axis:'y'};
  if(id.endsWith('_stairs')) base={facing:'south',half:'bottom',shape:'straight'};
  const properties=Object.fromEntries(Object.entries({...base,...state}).map(([k,v])=>[k,String(v)]));
  blocks.set(key(x,y,z),{id,state:properties});
}
function makeTerrain() {
  const {radiusX,radiusZ,depth}=CONFIG.terrain;
  for(let x=-Math.ceil(radiusX)-2;x<=radiusX+2;x++) for(let z=-Math.ceil(radiusZ)-2;z<=radiusZ+2;z++){
    const angle=Math.atan2(z,x),rim=1+.045*Math.sin(angle*3+.3)+.045*Math.cos(angle*7)+.034*Math.sin(angle*11-.7);
    const radius=Math.hypot(x/radiusX,z/radiusZ)/rim;
    if(radius>1)continue;
    const slope=1.65-z*.063+Math.sin(x*.36+z*.11)*.55+Math.cos(z*.37-x*.09)*.39;
    const h=Math.max(1,Math.min(4,Math.round(slope)));
    heights.set(x+','+z,h);
    const low=h-Math.round(2+depth*Math.pow(1-radius*radius,.74)+Math.sin(x*.63+z*.31)*.9+random());
    for(let y=low;y<h;y++) {
      const rockBand=Math.sin(x*.5+y*.7+z*.43);
      const rock=rockBand>.88?'andesite':y>h-6&&rockBand<-.94?'mossy_cobblestone':'stone';
      place(x,y,z,y===h-1?'grass_block':y>=h-3?'dirt':rock);
    }
  }
}
function level(x,z,top,surface) {
  const h=elevation(x,z);
  if(h===-100)throw Error('Foundation over void at '+x+','+z);
  for(let y=h;y<top;y++)place(x,y,z,'cobblestone');
  for(let y=top;y<h;y++)place(x,y,z,'air');
  place(x,top-1,z,surface);
  heights.set(x+','+z,top);
}
function structure(origin) {
  const [ox,oy,oz]=origin;
  const set=(x,y,z,id,state)=>place(ox+x,oy+y,oz+z,id,state);
  function line(x,y,z,dx,dy,dz,n,id,state){
    for(let i=0;i<n;i++)set(x+i*dx,y+i*dy,z+i*dz,id,state);
  }
  function floor(x0,z0,x1,z1,material) {
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)
      level(ox+x,oz+z,oy,typeof material==='function'?material(x,z):material);
  }
  function point(x,y,z,name,label,index,group){
    stations.push({x:ox+x+.5,y:oy+y,z:oz+z+.5,name,label,index,group});
  }
  function sign(x,y,z,text,facing='south',hanging=false){
    set(x,y,z,hanging?'spruce_hanging_sign':'spruce_sign',{rotation:{south:0,west:4,north:8,east:12}[facing],attached:false});
    signs.push({x:ox+x+.5,y:oy+y+(hanging?.3125:.8333),z:oz+z+.5,text,facing,
      mount:hanging?'hanging':'standing',surfaceOffset:hanging?.067:.047,
      width:hanging?.875:1,textHeight:hanging?.20:.22});
  }
  function lantern(x,y,z,hanging=false){set(x,y,z,'lantern',{hanging})}
  function beam(x,y,z,n,axis='y'){line(x,y,z,+(axis==='x'),+(axis==='y'),+(axis==='z'),n,'stripped_spruce_log',{axis})}
  function roof(halfWidth,z0,z1,eave) {
    for(let x=-halfWidth;x<=halfWidth;x++) {
      const rise=halfWidth-Math.abs(x),facing=x<0?'east':'west';
      line(x,eave+rise,z0,0,0,1,z1-z0+1,x===0?'spruce_slab':'spruce_stairs',x===0?{type:'bottom'}:{facing});
      if(x&&rise)for(const z of [z0,z1])set(x,eave+rise-1,z,'spruce_stairs',{half:'top',facing:opposite[facing]});
    }
  }
  return {set,line,floor,point,sign,lantern,beam,roof};
}
const masonry=()=>{const r=random();return r<.17?'mossy_stone_bricks':r<.27?'cracked_stone_bricks':'stone_bricks'};
function pavilion(origin){
  const {set,floor,point,sign,lantern,beam,roof}=structure(origin);
  floor(-2,-2,2,2,masonry);
  for(const x of [-2,2])for(const z of [-2,2])beam(x,0,z,4);
  for(const z of [-2,2])beam(-2,3,z,5,'x');
  for(const x of [-2,2])beam(x,3,-2,5,'z');
  roof(3,-3,3,4);
  for(const x of [-2,2])lantern(x,2,0,true);
  sign(0,2,2,'Manav Dhamecha','south',true);
  set(-1,0,-1,'bell',{facing:'south',attachment:'floor'});
  set(2,0,0,'spruce_slab',{type:'top'});set(2,1,0,'potted_poppy');
  set(2,0,-3,'oak_leaves');set(-2,0,-3,'oak_leaves');
  for(const x of [-1,0,1])set(x,-1,-3,'stone_brick_stairs',{facing:'south'});
}
function cottage(origin){
  const {set,line,floor,point,sign,lantern,beam,roof}=structure(origin);
  floor(-3,-4,3,4,(x,z)=>Math.abs(x)===3||Math.abs(z)===4?masonry():'oak_planks');
  for(let x=-3;x<=3;x++)for(let z=-4;z<=4;z++){
    if(Math.abs(x)!==3&&Math.abs(z)!==4)continue;
    for(let y=0;y<4;y++)set(x,y,z,y===0?'cobblestone':y===3?'stripped_spruce_log':'oak_planks',y===3?{axis:Math.abs(z)===4?'x':'z'}:{});
  }
  for(const x of [-3,3])for(const z of [-4,0,4])beam(x,0,z,4);
  for(const x of [-2,2]){
    set(x,1,4,'glass_pane');set(x,2,4,'glass_pane');
    set(x,0,5,'spruce_trapdoor',{facing:'north',half:'top',open:false});set(x,1,5,'potted_poppy');
  }
  for(const side of [-3,3])for(const z of [-2,2]){
    set(side,1,z,'glass_pane');set(side,2,z,'glass_pane');
    set(side+Math.sign(side),1,z-1,'spruce_trapdoor',{facing:side<0?'east':'west',half:'bottom',open:true});
  }
  for(const [y,half] of [[0,'lower'],[1,'upper']])set(0,y,4,'spruce_door',{facing:'south',open:true,hinge:'left',half});
  set(0,2,4,'oak_planks');
  for(const z of [-4,4])for(let x=-2;x<=2;x++)for(let y=4;y<7-Math.abs(x);y++)set(x,y,z,x===0?'stripped_spruce_log':'oak_planks');
  roof(4,-5,5,3);
  for(const x of [-1,1]){line(x,0,6,0,1,0,3,'spruce_fence');set(x,3,6,'spruce_slab')}
  line(-1,3,5,1,0,0,3,'spruce_slab');set(0,3,6,'spruce_slab');
  lantern(1,2,5,true);sign(-2,0,6,'Oak Cottage');
  set(0,-1,5,'stone_brick_stairs',{facing:'north'});
  for(let y=0;y<9;y++)set(-2,y,-3,y===8?'stone_brick_slab':y%4===1?'stone_bricks':'cobblestone');
  effects.push({x:origin[0]-1.5,y:origin[1]+8.65,z:origin[2]-2.5,type:'smoke'});
  line(-1,0,-3,1,0,0,3,'bookshelf');set(0,1,-3,'bookshelf');
  set(2,0,0,'red_bed',{part:'head',facing:'north'});set(2,0,1,'red_bed',{part:'foot',facing:'north'});
  set(-2,0,-1,'spruce_stairs',{facing:'west',half:'top'});set(-2,0,0,'spruce_slab',{type:'top'});
  set(-2,1,0,'potted_fern');set(-1,0,-1,'spruce_stairs',{facing:'east'});
  set(1,0,-2,'lectern',{facing:'south'});point(1,0,-2,'About me','Biography book');
  set(0,4,0,'iron_chain');lantern(0,3,0,true);
}
function sanctuary(origin) {
  const {set,line,floor,point,sign,lantern}=structure(origin);
  floor(-3,-3,3,3,masonry);
  line(-2,0,-2,1,0,0,5,'bookshelf');
  for(const x of [-2,2]){line(x,0,-1,0,0,1,3,'bookshelf');set(x,1,-2,'bookshelf');lantern(x,2,-2)}
  set(0,0,0,'enchanting_table');point(0,0,0,'Skills','Enchantment table');
  effects.push({x:origin[0]+.5,y:origin[1]+1.2,z:origin[2]+.5,type:'enchant'});
  const groups=['Web & interfaces','Data & AI','Tools & systems'];
  for(const [i,[x,z]] of [[-2,1],[0,-2],[2,1]].entries())point(x,0,z,'Skills',groups[i],i,groups[i]);
  for(const x of [-3,3]){set(x,0,2,'amethyst_cluster');set(x,0,-2,'oak_leaves')}
  sign(2,0,3,'Arcane Library');
}
function workshop(origin) {
  const {set,line,floor,point,sign,lantern,beam,roof}=structure(origin);
  floor(-4,-3,4,3,(x,z)=>Math.abs(x)===4||Math.abs(z)===3?masonry():random()<.18?'andesite':'cobblestone');
  for(const x of [-4,4])for(const z of [-3,3])beam(x,0,z,4);
  for(const z of [-3,3])beam(-4,3,z,9,'x');
  for(const x of [-4,4])beam(x,3,-3,7,'z');
  roof(5,-4,4,4);
  line(-3,0,-3,1,0,0,7,'stone_bricks');line(-3,1,-3,1,0,0,7,'spruce_planks');
  set(-3,0,-2,'barrel');set(-2,0,-2,'crafting_table');set(-1,0,-2,'furnace');
  set(0,0,-2,'blast_furnace');set(1,0,-2,'lava_cauldron');set(2,0,-2,'cobblestone');
  for(let y=1;y<10;y++)set(2,y,-2,y===9?'stone_brick_slab':y%3===0?'stone_bricks':'cobblestone');
  effects.push({x:origin[0]+2.5,y:origin[1]+9.6,z:origin[2]-1.5,type:'smoke'});
  set(-3,0,0,'anvil',{facing:'east'});set(3,0,-2,'barrel');set(3,1,-2,'lantern');
  for(const x of [-3,3])lantern(x,2,3,true);
  sign(0,2,3,'The Smithy','south',true);
  for(const x of [-3,-2,-1,0,3])point(x,0,-2,'Projects','Projects');
  const projectsData=projects;
  const frameItems=['redstone','ender_pearl','comparator','clock','emerald','leather','bread'];
  for(let i=0;i<projectsData.length;i++){
    const x=i-3;
    set(x,0,1,'spruce_planks');
    set(x,1,1,'spruce_sign',{rotation:0});
    signs.push({x:origin[0]+x+.5,y:origin[1]+1.8333,z:origin[2]+1.5,text:projectsData[i][0],facing:'south',mount:'standing',surfaceOffset:.047,width:1,textHeight:.22});
    set(x,0,0,'display_'+frameItems[i],{map:false});
    point(x,1,1,'Projects',projectsData[i][0],i,'Projects');
    point(x,0,0,'Projects',projectsData[i][0],i,'Projects');
  }
}
function journeyGarden(origin){
  const {set,point,sign,lantern}=structure(origin);
  const milestones=[['Class X',2,'Education'],['Class XII',1,'Education'],['SVNIT',0,'Education'],['Fastrac',0,'Experience']];
  for(let i=0;i<4;i++){
    const x=i%2?2:-2,z=4-i*3;
    level(origin[0]+x,origin[2]+z,origin[1],'mossy_stone_bricks');
    set(x,0,z,'stone_bricks');sign(x,1,z,milestones[i][0],x<0?'east':'west');
    point(x,1,z,'Experience & education',milestones[i][0],milestones[i][1],milestones[i][2]);
    set(x,0,z+1,i%2?'poppy':'cornflower');
  }
  set(-2,0,1,'cobblestone_wall');set(-2,1,1,'spruce_fence');lantern(-2,2,1);
  set(3,0,3,'spruce_stairs',{facing:'east'});set(3,0,4,'spruce_stairs',{facing:'east'});
}
function postalStation(origin){
  const {set,line,floor,point,sign,lantern,beam}=structure(origin);
  floor(-2,-2,2,2,'spruce_planks');
  for(const x of [-2,2])for(const z of [-2,2])beam(x,0,z,4);
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)set(x,4,z,x%2===0?'red_wool':'white_wool');
  for(let x=-2;x<=2;x++){set(x,3,3,x%2===0?'red_wool':'white_wool');set(x,3,-3,x%2===0?'red_wool':'white_wool')}
  line(-1,0,1,1,0,0,3,'spruce_slab',{type:'top'});set(1,1,1,'chest');
  set(-1,0,-1,'barrel');set(-1,1,-1,'barrel');set(1,0,-1,'barrel');
  for(const [x,y] of [[-1,0],[-1,1],[1,0]])point(x,y,-1,'Contact','Island Post');
  sign(0,2,3,'Island Post','south',true);lantern(-1,3,1,true);
  set(-1,1,1,'potted_fern');point(1,1,1,'Contact','GitHub mailbox');
}
function landmarkOak(origin) {
  const {set,line}=structure(origin);
  line(0,0,0,0,1,0,5,'oak_log',{axis:'y'});
  for(const [x,z,axis] of [[-1,0,'x'],[1,0,'x'],[0,-1,'z']])set(x,0,z,'oak_log',{axis});
  line(1,3,0,1,0,0,2,'oak_log',{axis:'x'});set(2,4,0,'oak_log');
  line(-2,4,0,1,0,0,2,'oak_log',{axis:'x'});set(-2,5,0,'oak_log');
  line(0,5,-2,0,0,1,3,'oak_log',{axis:'z'});set(0,6,-2,'oak_log');
  line(0,4,1,0,0,1,2,'oak_log',{axis:'z'});set(0,5,2,'oak_log');
  for(const [cx,cy,cz,rx,ry,rz] of [[2,5,0,2.7,1.9,2.2],[-2,6,0,2.6,1.8,2],[0,7,-1,2.8,1.8,2.6],[0,6,2,2,1.7,2.4]]){
    for(let x=-5;x<=5;x++)for(let y=3;y<=9;y++)for(let z=-5;z<=5;z++){
      const d=((x-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2;
      if(d<1+random()*.26&&!blocks.has(key(origin[0]+x,origin[1]+y,origin[2]+z)))set(x,y,z,'oak_leaves');
    }
  }
  line(-1,0,2,1,0,0,3,'spruce_stairs',{facing:'north'});set(1,0,-1,'dandelion');set(-1,0,-1,'oxeye_daisy');
}
