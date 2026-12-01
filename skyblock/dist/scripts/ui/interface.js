const screenRoot=document.querySelector('#screen');
const playerView=document.querySelector('#player-view');
const coarsePointer=matchMedia('(pointer:coarse)');
let touchGameplay=coarsePointer.matches;
function showsPlayerView(){return mode==='PLAYING'}
let mode='LOADING',selected=0,returnFromOptions,backAction,dragSlot=null;
const inventory=Array(36).fill(null);
const settings={fov:70,sensitivity:1,volume:70,distance:160,scale:2,bob:true,graphics:true,invert:false};
try{Object.assign(settings,JSON.parse(localStorage.getItem('island-options')||'{}'))}catch{}
function node(tag,text='',cls=''){
  const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;
}
function button(parent,label,fn){const b=node('button',label);b.onclick=fn;parent.append(b);return b}
function change(next,back){
  mode=next;backAction=back;screenRoot.replaceChildren();
  document.body.dataset.mode=next;
  playerView.hidden=!showsPlayerView();
  document.body.classList.toggle('playing',showsPlayerView());
  screenRoot.hidden=next==='PLAYING';dragSlot=null;
  if(typeof keys!=='undefined')keys.clear();
  clearTouchInput();
  if(next!=='PLAYING'&&document.pointerLockElement)document.exitPointerLock();
}
function panel(title,cls='menu'){
  const box=node('section','',cls);screenRoot.append(box);
  if(title)box.append(node('h2',title));return box;
}
function requestLock(){if(!touchGameplay&&matchMedia('(pointer:fine)').matches)document.querySelector('#world').requestPointerLock?.()?.catch?.(()=>{});}
function resume(){change('PLAYING');requestLock();refreshHud()}
function enterWorld(){
  change('LOADING');
  progress(0);
  const duration=5000;
  const started=performance.now();
  let shown=0;

  function update(now){
    if(mode!=='LOADING')return;
    const percent=Math.min(100,Math.floor((now-started)*100/duration));
    if(percent!==shown){
      shown=percent;
      progress(percent);
    }
    if(percent<100){
      requestAnimationFrame(update);
      return;
    }
    requestAnimationFrame(()=>{
      if(mode!=='LOADING')return;
      inventory.fill(null);
      inventory[0]='written_book';
      inventory[1]='map';
      selected=0;
      reset();
      active=true;
      change('PLAYING');
      refreshHud();
    });
  }

  requestAnimationFrame(update);
}

function showTitle(){
  active=false;change('TITLE');
  const layout=panel('','title-layout');
  const heading=node('header','','title-heading');
  const box=node('div','','menu');
  const splashLane=node('div','','title-splash-lane');
  splashLane.append(node('div',['Hello, World!','Built block by block!','Adventure awaits!','Explore my world!'][Math.floor(Math.random()*4)],'splash'));
  heading.append(splashLane);
  button(box,'Enter World',enterWorld);
  button(box,'View Portfolio',()=>library(showTitle));
  button(box,'Credits',()=>book('Credits',[['Credits','World and portfolio by Manav Dhamecha.','Default template texture pack by truyty. Minecraft assets belong to their respective owners.']],showTitle));
  const footer=node('footer','','title-footer');
  footer.append(node('small','Unofficial project · Unaffiliated with Mojang or Microsoft','attribution'));
  layout.append(heading,box,footer);
}
function showDeathMenu(){
  change('DEAD');
  const box=panel('You fell into the void!');
  button(box,'Respawn',()=>{reset();resume()}).focus();
  button(box,'Return to Title',()=>{restoreDoors();showTitle()});
}
function paused(){
  change('PAUSED',resume);const box=panel('Game Menu');
  button(box,'Back to Game',resume);button(box,'View Portfolio',()=>library(paused)); //button(box,'Options...',()=>options(paused));
  button(box,'Reset Spawn',()=>{reset();resume()});button(box,'Save and Quit to Title',()=>{if(typeof restoreDoors==='function')restoreDoors();showTitle()});
}
function options(back){
  change('OPTIONS',back);const box=panel('Options');
  const save=()=>{try{localStorage.setItem('island-options',JSON.stringify(settings))}catch{}document.documentElement.style.setProperty('--gui-scale',settings.scale)};
  for(const [k,label,min,max,step] of [['fov','Field of view',45,110,1],['sensitivity','Sensitivity',.2,3,.1],['volume','Master volume',0,100,1],['distance','Render distance',32,220,8],['scale','GUI scale',1,3,1]]){
    const l=node('label'),caption=node('span'),input=node('input');input.type='range';Object.assign(input,{min,max,step,value:settings[k]});
    function update(){caption.textContent=label+' · '+settings[k]}update();
    input.oninput=()=>{settings[k]=Number(input.value);update();save()};l.append(caption,input);box.append(l);
  }
  for(const [k,label] of [['bob','View bobbing'],['graphics','Fancy graphics'],['invert','Invert mouse']]){
    const b=button(box,'',()=>{settings[k]=!settings[k];b.textContent=label+' · '+(settings[k]?'ON':'OFF');save()});b.textContent=label+' · '+(settings[k]?'ON':'OFF');
  }button(box,'Done',back);
}
const pagesGuide=[
 ['Welcome','Welcome to my world!','This floating island is my interactive portfolio. Explore its buildings and discover more about me, my work, and my journey.'],
 ['Controls','WASD — Move\nMouse — Look around\nSpace — Jump\nShift — Sneak\nCtrl — Sprint\nRight-click — Interact\nE — Inventory\nEsc — Game Menu\n1–9 / Scroll — Hotbar'],
 ['Island Locations','Cottage — About Me\nEnchanting Area — Skills\nBlacksmith — Projects\nJourney Garden — Experience & Education\nPostal Station — Contact'],
 ['World Rules','You are visiting an Adventure Mode world.','Blocks cannot be broken or placed.','If you fall into the void, you will automatically return to spawn.','Enjoy exploring!']
];
function book(title,pages,back,index=0){
  change('BOOK',back);
  index=Math.max(0,Math.min(index,pages.length-1));
  const layout=node('section','','book-layout'),paper=node('div','','book-page');
  const content=node('div','','book-content'),page=pages[index]||[title];
  content.append(node('h2',page[0]||title));
  for(const line of page.slice(1)){
    if(Array.isArray(line)){const a=node('a',line[0]);a.href=line[1];a.target='_blank';a.rel='noopener noreferrer';content.append(a)}
    else content.append(node('p',line));
  }
  paper.append(content,node('small','Page '+(index+1)+' of '+pages.length,'book-page-number'));
  if(index){const prev=button(paper,'',()=>book(title,pages,back,index-1));prev.className='book-arrow book-previous';prev.setAttribute('aria-label','Previous page')}
  if(index+1<pages.length){const next=button(paper,'',()=>book(title,pages,back,index+1));next.className='book-arrow book-next';next.setAttribute('aria-label','Next page')}
  layout.append(paper);
  const done=node('div','','book-controls');button(done,'Done',back).className='book-done';layout.append(done);
  screenRoot.append(layout);
}
function iconSlot(parent,item,label,fn){
  const b=button(parent,'',fn);b.className='slot';b.title=label;b.setAttribute('aria-label',label);if(item)b.append(Appearance.item(item));return b;
}
function container(title,entries,back){
  change('CONTAINER',back);const box=panel(title,'panel'),grid=node('div','','slots');box.append(grid);
  for(const [item,label,fn] of entries)iconSlot(grid,item,label,fn);
  while(grid.children.length%9)iconSlot(grid,null,'Empty slot',()=>{}).disabled=true;
  button(box,'Done',back);
}
function library(back){
  change('PORTFOLIO',back);
  const menu=panel('View Portfolio','menu portfolio-menu');
  const returnToLibrary=()=>library(back);
  const pagesBySection={
    'About Me':[['Manav Dhamecha','Artificial Intelligence student at SVNIT Surat.','My work spans web development, smart energy systems and Indic language research.']],
    'Skills':skillGroups.map(group=>[group.name,group.names.join(', ')]),
    'Projects':projects.map(([title,description,tech,repo,live])=>
      [title,description,tech,['GitHub repository',repo],...(live?[['Live demo',live]]:[])]),
    'Experience & Education':[
      ['Fastrac','Software Engineer Intern, May to July 2025',...experienceBullets],
      ...education.slice().reverse()
    ],
    'Achievements':achievements,
    'Contact':contacts.map(({name,url})=>[name,[url.replace(/^mailto:/,''),url]])
  };
  for(const [label,pages] of Object.entries(pagesBySection))
    button(menu,label,()=>book(label,pages,returnToLibrary));
  button(menu,back===showTitle?'Back to Title':'Back to Game Menu',back);
}
function openContactLink(contact){
  if(contact.id==='email')window.location.href=contact.url;
  else window.open(contact.url,'_blank','noopener,noreferrer');
}
function section(name,back,index,group){
  if(name==='Contact'){
    change('CONTAINER',back);
    const box=panel('Contact','panel');
    for(const contact of contacts)button(box,contact.name,()=>openContactLink(contact));
    button(box,'Done',back);
    return;
  }
  if(name==='About me')return book(name,[['Manav Dhamecha','Artificial Intelligence student at SVNIT Surat.','My work spans web development, smart energy systems and Indic language research.'],...achievements],back);
  if(name==='Experience & education'){
    const educationPages=education.slice().reverse(),intern=['Fastrac','Software Engineer Intern · Remote / India','May – July 2025',...experienceBullets];
    if(group==='Experience')return book(group,[intern],back);
    if(group==='Education')return book(group,educationPages,back);
    return book(name,[...educationPages,intern],back);
  }
  if(name==='Skills'){
    change('SKILLS',back);
    const box=panel('Skills','skills-modal');
    box.setAttribute('role','dialog');
    box.setAttribute('aria-modal','true');
    box.setAttribute('aria-label','Skills');
    for(const category of skillGroups){
      const group=node('section','','skill-group');
      const tiles=node('div','','skill-tiles');
      for(const skill of category.names)tiles.append(node('div',skill,'skill-tile'));
      group.append(node('h3',category.name),tiles);
      box.append(group);
    }
    button(box,'Done',back).focus();
    return;
  }
  if(name==='Projects'){
    const current=Number.isInteger(index)&&projects[index]?index:0;
    const [title,description,tech,repo,live]=projects[current];
    change('PROJECTS',back);
    const box=panel(title,'skills-modal projects-modal');
    box.setAttribute('role','dialog');
    box.setAttribute('aria-modal','true');
    box.setAttribute('aria-label',title);
    box.append(node('p',description),node('h3','Technologies'),node('p',tech));
    const links=node('div','','project-links');
    for(const [label,url] of [['GitHub repository',repo],['Live demo',live]]){
      if(!url)continue;
      const link=node('a',label);
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      links.append(link);
    }
    box.append(links);
    const nav=node('nav','','project-nav');
    nav.setAttribute('aria-label','Project navigation');
    const previous=button(nav,'',()=>section('Projects',back,current-1));
    previous.className='project-previous';
    previous.setAttribute('aria-label','Previous project');
    previous.disabled=current===0;
    nav.append(node('span',(current+1)+' / '+projects.length));
    const next=button(nav,'',()=>section('Projects',back,current+1));
    next.className='project-next';
    next.setAttribute('aria-label','Next project');
    next.disabled=current===projects.length-1;
    box.append(nav);
    button(box,'Done',back).focus();
  }
}
function itemLabel(item){return item==='map'?'Island Map':'Island Guide'}

function showIslandMap(){
  change('MAP',resume);
  const box=panel('Island Map','panel island-map');
  const map=node('div','','island-map-art');
  const land=node('canvas');
  land.width=land.height=40;
  land.setAttribute('aria-label','Map of the island, north at the top');
  const ctx=land.getContext('2d');
  for(let z=-20;z<20;z++)for(let x=-20;x<20;x++){
    const y=elevation(x,z);
    const tile=blocks.get(key(x,y-1,z));
    if(!tile)continue;
    const colors={grass_block:'#78974f',coarse_dirt:'#a78359',gravel:'#a39b88',
      cobblestone:'#797871',stone_bricks:'#95938a',spruce_planks:'#91683e',oak_planks:'#b38a5a'};
    ctx.fillStyle=colors[tile.id]||'#96927c';
    ctx.fillRect(x+20,z+20,1,1);
  }
  map.append(land);
  function marker(label,x,z,className){
    const dot=node('span',label,className);
    dot.style.left=((x+20)*2.5)+'%';
    dot.style.top=((z+20)*2.5)+'%';
    map.append(dot);
  }
  const legend=node('ol');
  for(const [i,region] of islandRegions.entries()){
    const [x,,z]=CONFIG.origins[region.origin];
    marker(String(i+1),x+.5,z+.5,'map-marker');
    legend.append(node('li',region.name));
  }
  marker('',Math.max(-19,Math.min(19,px)),Math.max(-19,Math.min(19,pz)),'map-marker map-player');
  box.append(map,node('p','Red marker: your location'),legend);
  button(box,'Done',resume).focus();
}

function refreshHud(){
  const bar=document.querySelector('#hotbar');bar.replaceChildren();for(let i=0;i<9;i++){const b=iconSlot(bar,inventory[i],inventory[i]?itemLabel(inventory[i]):'Slot '+(i+1),()=>select(i));b.classList.toggle('selected',i===selected)}
  Appearance.hand(!!inventory[selected]);
}
let nameTimer;
function select(i){selected=(i+9)%9;refreshHud();const n=document.querySelector('#item-name');n.textContent=inventory[selected]?itemLabel(inventory[selected]):'';clearTimeout(nameTimer);nameTimer=setTimeout(()=>n.textContent='',1200)}
function bag(){
  change('INVENTORY',resume);
  const box=panel('','inventory');
  box.setAttribute('role','dialog');
  box.setAttribute('aria-modal','true');
  box.setAttribute('aria-label','Inventory');
  box.tabIndex=-1;
  box.append(Appearance.preview(),node('span','Crafting','inventory-crafting'));

  function placeSlot(x,y,item,label,action){
    const slot=iconSlot(box,item,label,action);
    slot.style.left=x+'px';
    slot.style.top=y+'px';
    return slot;
  }
  const armor=['helmet','chestplate','leggings','boots'];
  for(const [index,name] of armor.entries()){
    const slot=placeSlot(8,8+index*18,null,name,()=>{});
    slot.disabled=true;
    slot.dataset.equipment=name;
  }
  const offhand=placeSlot(77,62,null,'Offhand',()=>{});
  offhand.disabled=true;
  offhand.dataset.equipment='shield';
  for(let i=0;i<4;i++){
    placeSlot(98+i%2*18,18+Math.floor(i/2)*18,null,'Crafting input '+(i+1),()=>{}).disabled=true;
  }
  placeSlot(154,28,null,'Crafting output',()=>{}).disabled=true;

  let from=null;
  const moveItem=i=>{if(from===null)return;if(from!==i)[inventory[from],inventory[i]]=[inventory[i],inventory[from]];from=null;bag();refreshHud()};
  for(let index=0;index<36;index++){
    const i=(index+9)%36;
    const x=8+index%9*18,y=index<27?84+Math.floor(index/9)*18:142;
    const slot=placeSlot(x,y,inventory[i],inventory[i]?itemLabel(inventory[i]):'Empty slot',()=>{
      if(from!==null)moveItem(i);
      else if(inventory[i]){from=i;slot.classList.add('selected')}
    });
    slot.draggable=!!inventory[i];
    slot.ondragstart=e=>{from=i;e.dataTransfer.setData('text/plain',String(i))};
    slot.ondragover=e=>e.preventDefault();
    slot.ondrop=e=>{e.preventDefault();moveItem(i)};
  }
  const close=button(box,'×',resume);
  close.className='inventory-close';
  close.setAttribute('aria-label','Close inventory');
  box.focus();
}
const workstationTitles={
  crafting_table:'Crafting Table',
  furnace:'Furnace',
  blast_furnace:'Blast Furnace'
};

function openWorkstation(id){
  const title=workstationTitles[id];
  if(!title)return false;
  change('WORKSTATION',resume);
  const box=panel(title,'panel workstation');
  box.setAttribute('role','dialog');
  box.setAttribute('aria-modal','true');
  box.setAttribute('aria-label',title);
  const row=node('div','','workstation-row');
  const inputs=node('div','',id==='crafting_table'?'craft-grid':'furnace-inputs');
  const isCrafting=id==='crafting_table';
  const count=isCrafting?9:2;
  for(let i=0;i<count;i++){
    const label=isCrafting?'Crafting input '+(i+1):i===0?'Ingredient':'Fuel';
    iconSlot(inputs,null,label,()=>{}).disabled=true;
  }
  const arrow=node('span','','workstation-arrow');
  arrow.setAttribute('aria-hidden','true');
  row.append(inputs,arrow);
  iconSlot(row,null,'Output',()=>{}).disabled=true;
  box.append(row,node('h3','Inventory'));
  const slots=node('div','','slots');
  for(const item of [...inventory.slice(9),...inventory.slice(0,9)])
    iconSlot(slots,item,item?itemLabel(item):'Empty slot',()=>{}).disabled=true;
  box.append(slots);
  button(box,'Done',resume).focus();
  return true;
}

function worldUse(event){
  if(mode!=='PLAYING'||falling)return;Appearance.swing();const t=targetBlock(event);
  if(t&&useTarget(t))return;
  if(t?.station&&t.station.name!=='Spawn')return section(t.station.name,resume,t.station.index,t.station.group);
  if(t&&['chest','barrel'].includes(t.id))return container(t.id==='chest'?'Chest':'Barrel',[],resume);
  if(inventory[selected]==='map')return showIslandMap();
  if(inventory[selected])book('Island Guide',pagesGuide,resume);
}
document.addEventListener('keydown',e=>{
  if((mode==='BOOK'||mode==='PROJECTS')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();
    const prefix=mode==='BOOK'?'.book-':'.project-';
    const arrow=prefix+(e.key==='ArrowLeft'?'previous':'next');
    screenRoot.querySelector(arrow)?.click();
    return;
  }
  if(e.repeat&&['Escape','KeyE'].includes(e.code))return;
  if(e.code==='Escape'){e.preventDefault();if(mode==='PLAYING')paused();else backAction?.();return}
  if(e.code==='KeyE'&&mode==='INVENTORY'){e.preventDefault();resume();return}
  if(mode!=='PLAYING')return;e.preventDefault();
  if(e.code==='KeyE')bag();else if(/^Digit[1-9]$/.test(e.code))select(Number(e.key)-1);else keys.add(e.code);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{clearTouchInput();keys.clear();if(mode==='PLAYING')paused()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='PLAYING'&&!touchGameplay)paused()});
const surface=document.querySelector('#world');
const minecraftApp=document.querySelector('#minecraft-app');
function suppressGameContextMenu(event){
  event.preventDefault();
}
function mountContextMenuHandler(){
  minecraftApp.addEventListener('contextmenu',suppressGameContextMenu,{capture:true});
}
function unmountContextMenuHandler(){
  minecraftApp.removeEventListener('contextmenu',suppressGameContextMenu,{capture:true});
}
mountContextMenuHandler();
window.addEventListener('pagehide',unmountContextMenuHandler);
window.addEventListener('pageshow',mountContextMenuHandler);
surface.onmousedown=e=>{
  if(mode!=='PLAYING'||falling)return;
  if(e.button===0||e.button===2)e.preventDefault();
  if(e.button===2){
    worldUse(e);
  }
  if(e.button===0){
    Appearance.swing();
    const target=targetBlock(e);
    // The table is a read-only portfolio display, so a regular click opens it too.
    if(target&&(target.id==='enchanting_table'||target.id==='lectern'||target.id==='spruce_door'||target.id.startsWith('contact_')||workstationTitles[target.id])&&useTarget(target))return;
    requestLock();
  }
};
surface.onwheel=e=>{if(mode==='PLAYING'){e.preventDefault();select(selected+Math.sign(e.deltaY))}};
function mouseLook(dx,dy){if(mode!=='PLAYING'||falling)return;yaw+=dx*.0025*settings.sensitivity;pitch=Math.max(-1.53,Math.min(1.53,pitch-dy*.0025*settings.sensitivity*(settings.invert?-1:1)))}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===surface)mouseLook(e.movementX,e.movementY)});
const touchControls=document.querySelector('#touch');
const touchKeys=new Map();
let lookTouch=null;

function setTouchGameplay(enabled){
  touchGameplay=enabled;
  document.body.classList.toggle('touch-gameplay',enabled);
}
setTouchGameplay(touchGameplay);
coarsePointer.addEventListener('change',event=>{
  clearTouchInput();
  setTouchGameplay(event.matches);
});
minecraftApp.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch')setTouchGameplay(true);
  if(event.pointerType==='mouse'&&event.target===surface&&!coarsePointer.matches){
    clearTouchInput();
    setTouchGameplay(false);
  }
},{capture:true});

function inputHeld(code){
  return keys.has(code)||Array.from(touchKeys.values()).some(button=>button.dataset.touchKey===code);
}
function releaseTouchKey(pointerId){
  const button=touchKeys.get(pointerId);
  if(!button)return;
  touchKeys.delete(pointerId);
  if(!Array.from(touchKeys.values()).includes(button))button.classList.remove('held');
  if(button.hasPointerCapture(pointerId))button.releasePointerCapture(pointerId);
}
function releaseLook(pointerId){
  if(lookTouch?.id!==pointerId)return;
  lookTouch=null;
  if(surface.hasPointerCapture(pointerId))surface.releasePointerCapture(pointerId);
}
function clearTouchInput(){
  for(const pointerId of touchKeys.keys())releaseTouchKey(pointerId);
  if(lookTouch)releaseLook(lookTouch.id);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTouchInput();
});
window.addEventListener('pagehide',clearTouchInput);

surface.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='touch'||mode!=='PLAYING')return;
  event.preventDefault();
  if(lookTouch)return;
  surface.setPointerCapture(event.pointerId);
  lookTouch={id:event.pointerId,x:event.clientX,y:event.clientY};
});
surface.addEventListener('pointermove',event=>{
  if(event.pointerType!=='touch'){
    if((event.buttons&1)&&!document.pointerLockElement)mouseLook(event.movementX,event.movementY);
    return;
  }
  if(lookTouch?.id!==event.pointerId)return;
  mouseLook(event.clientX-lookTouch.x,event.clientY-lookTouch.y);
  lookTouch.x=event.clientX;
  lookTouch.y=event.clientY;
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  surface.addEventListener(type,event=>releaseLook(event.pointerId));
  touchControls.addEventListener(type,event=>releaseTouchKey(event.pointerId));
}
for(const button of touchControls.querySelectorAll('[data-touch-key]')){
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0||mode!=='PLAYING')return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchKeys.set(event.pointerId,button);
    button.classList.add('held');
  });
}
for(const [selector,action] of [
  ['.touch-use',()=>worldUse()],
  ['.touch-inventory',bag],
  ['.touch-menu',paused]
]){
  const button=touchControls.querySelector(selector);
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.pointerType!=='touch'||mode!=='PLAYING')return;
    event.preventDefault();
    action();
  });
  button.addEventListener('click',event=>{
    if(event.pointerType!=='touch'&&mode==='PLAYING')action();
  });
}
function progress(percent){screenRoot.replaceChildren();const box=panel('','loading');box.id='loading';box.append(node('p','Creating world'),node('p',percent+'%'));const grid=node('canvas');grid.width=grid.height=32;const ctx=grid.getContext('2d');for(let i=0;i<1024;i++){const x=i%32,y=i>>5,d=Math.max(Math.abs(x-15.5),Math.abs(y-15.5))/16,edge=Math.sqrt(percent/100);ctx.fillStyle=d<edge-.1?'white':d<edge?'#65d970':d<edge+.08?'#bc793d':'#525252';ctx.fillRect(x,y,1,1)}box.append(grid);const bar=node('progress','','loading-track');bar.max=100;bar.value=percent;bar.setAttribute('aria-label','World creation progress');box.append(bar)}
change('LOADING');
progress(0);
