const screenRoot=document.querySelector('#screen');
const playerView=document.querySelector('#player-view');
const coarsePointer=matchMedia('(pointer:coarse)');
const portraitViewport=matchMedia('(orientation: portrait)');
let touchGameplay=coarsePointer.matches;
let releasingPointer=false;
let portraitBlocked=false;
function showsPlayerView(){return mode==='PLAYING'&&!portraitBlocked}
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
  if(next!=='PLAYING')releasePointer();
  Tour.emit('mode',portraitBlocked?'ROTATE':next);
}
function panel(title,cls='menu'){
  const box=node('section','',cls);screenRoot.append(box);
  if(title)box.append(node('h2',title));return box;
}
function releasePointer(){
  if(!document.pointerLockElement)return;
  releasingPointer=true;
  document.exitPointerLock();
}
function requestLock(){
  if(!touchGameplay&&!document.pointerLockElement&&matchMedia('(pointer:fine)').matches)
    document.querySelector('#world').requestPointerLock?.()?.catch?.(()=>{});
}
function resume(){change('PLAYING');requestLock();refreshHud()}
function enterWorld(){
  if(portraitBlocked)return;
  change('LOADING');
  progress(0);
  const duration=2000;
  const milestones=[
    [0,0],
    [650,14+Math.random()*6],
    [950+Math.random()*150,54+Math.random()*14],
    [1500+Math.random()*200,79+Math.random()*13],
    [duration,100]
  ];
  const started=performance.now();
  let segment=1;

  function update(now){
    if(mode!=='LOADING')return;
    if(portraitBlocked){requestAnimationFrame(update);return}
    const elapsed=Math.max(0,Math.min(now-started,duration));
    while(elapsed>milestones[segment][0])segment++;
    const [fromTime,fromPercent]=milestones[segment-1];
    const [toTime,toPercent]=milestones[segment];
    const fraction=(elapsed-fromTime)/(toTime-fromTime);
    const eased=fraction*fraction*(3-2*fraction);
    progress(fromPercent+(toPercent-fromPercent)*eased);
    if(elapsed<duration){
      requestAnimationFrame(update);
      return;
    }
    requestAnimationFrame(()=>{
      if(mode!=='LOADING')return;
      if(portraitBlocked){requestAnimationFrame(update);return}
      inventory.fill(null);
      inventory[0]='written_book';
      inventory[1]='map';
      selected=0;
      reset();
      active=true;
      change('PLAYING');
      refreshHud();
      Tour.emit('spawn');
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
  button(box,'Restart Tour',()=>{Tour.emit('restart');resume()});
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
 ['Controls',{items:['WASD — Move','Mouse — Look around','Space — Jump','Shift — Sneak','Ctrl — Sprint','Right-click — Interact','E — Inventory','Esc — Game Menu','1–9 / Scroll — Hotbar']}],
 ['Island Locations',{items:['Cottage — About Me','Enchanting Area — Skills','Blacksmith — Projects','Journey Garden — Experience & Education','Postal Station — Contact']}],
 ['World Rules','You are visiting an Adventure Mode world.','Blocks cannot be broken or placed.','If you fall into the void, you will automatically return to spawn.','Enjoy exploring!']
];
function book(title,entries,back,index=0){
  change('BOOK',back);
  const layout=node('section','','book-layout');
  layout.classList.toggle('projects-book',title==='Projects');
  layout.setAttribute('role','dialog');
  layout.setAttribute('aria-modal','true');
  layout.setAttribute('aria-label',title);
  layout.tabIndex=-1;
  const spread=node('div','','book-spread');
  const papers=[0,1].map(()=>{
    const paper=node('div','','book-page');
    const content=node('div','','book-content');
    const number=node('small','','book-page-number');
    paper.append(content,number);
    spread.append(paper);
    return {paper,content,number};
  });
  const probe=node('div','','book-content book-measure');
  probe.setAttribute('aria-hidden','true');
  probe.inert=true;
  papers[0].paper.append(probe);
  const previous=button(papers[0].paper,'',()=>turn(-2));
  previous.className='book-arrow book-previous';
  previous.setAttribute('aria-label','Previous spread');
  const next=button(papers[1].paper,'',()=>turn(2));
  next.className='book-arrow book-next';
  next.setAttribute('aria-label','Next spread');
  const status=node('span','','book-status');
  status.setAttribute('aria-live','polite');
  const done=button(layout,'Done',back);
  done.className='book-done';
  layout.prepend(spread);
  layout.append(status);
  screenRoot.append(layout);

  const units=[];
  const starts=[];
  const pageGroups={
    Projects:{size:1},
    Skills:{size:1},
    Achievements:{size:2},
    Education:{size:2},
    'About Me':{size:2,leadingEntry:1},
    'Experience & Education':{size:2,leadingEntry:1}
  };
  const {size,leadingEntry=0}=pageGroups[title]??{};
  const contentEntries=entries.length?entries:[[title]];
  for(const [position,[heading,...lines]] of contentEntries.entries()){
    starts.push(units.length);
    const pageBreakBefore=Boolean(size)&&position>=leadingEntry&&(position-leadingEntry)%size===0;
    units.push({element:node('h2',heading||title),pageBreakBefore});
    for(const line of lines){
      if(Array.isArray(line)){
        const link=node('a',line[0]);
        link.href=line[1];link.target='_blank';link.rel='noopener noreferrer';
        units.push({element:link});
      }else if(line.items){
        const list=node('ul');
        for(const item of line.items)units.push({element:node('li',item),list});
      }else if(line.heading){
        units.push({element:node('h3',line.heading)});
      }else units.push({element:node('p',line)});
    }
  }
  let pages=[],current=0;
  let anchor={unit:starts[index]??0,offset:0};

  function turn(direction){
    show(current+direction);
    anchor=pages[current];
  }

  function show(page){
    const focusedArrow=[previous,next].includes(document.activeElement)?document.activeElement:null;
    current=Math.max(0,Math.min(page,Math.floor((pages.length-1)/2)*2));
    for(const [side,{content,number}] of papers.entries()){
      const position=current+side;
      const entry=pages[position];
      content.replaceChildren(...(entry?.nodes??[]).map(element=>element.cloneNode(true)));
      number.textContent=String(position+1);
    }
    previous.disabled=current===0;
    next.disabled=current+2>=pages.length;
    if(focusedArrow?.disabled){
      const remainingArrow=focusedArrow===next?previous:next;
      (remainingArrow.disabled?done:remainingArrow).focus();
    }
    status.textContent=`Pages ${current+1}–${current+2} of ${Math.ceil(pages.length/2)*2}`;
  }

  function reflow(){
    if(!layout.isConnected)return;
    pages=paginateBook(units,probe);
    const page=pages.findLastIndex(({unit,offset})=>unit<anchor.unit||unit===anchor.unit&&offset<=anchor.offset);
    show(Math.floor(Math.max(0,page)/2)*2);
  }
  reflow();
  const resize=new ResizeObserver(reflow);
  resize.observe(probe);
  const removal=new MutationObserver(()=>{
    if(!layout.isConnected){resize.disconnect();removal.disconnect()}
  });
  removal.observe(screenRoot,{childList:true});
  document.fonts.ready.then(reflow);
  layout.focus();
}

function paginateBook(units,probe){
  const pages=[];
  let start={unit:0,offset:0}, activeList, listElement;
  const height=probe.clientHeight;
  const fits=()=>probe.scrollHeight<=height;
  const segmenter=new Intl.Segmenter();

  function finish(unit,offset){
    pages.push({...start,nodes:[...probe.children]});
    probe.replaceChildren();
    start={unit,offset};
    activeList=listElement=null;
  }
  function append(unit,text){
    const entry=unit.element.cloneNode(false);
    entry.textContent=text;
    if(unit.list){
      if(activeList!==unit.list){
        activeList=unit.list;
        listElement=probe.appendChild(unit.list.cloneNode(false));
      }
      listElement.append(entry);
    }else{
      activeList=listElement=null;
      probe.append(entry);
    }
    return entry;
  }

  for(const [index,unit] of units.entries()){
    if(unit.pageBreakBefore&&probe.childElementCount)finish(index,0);
    const text=unit.element.textContent;
    let offset=0;
    while(offset<text.length){
      const occupied=probe.childElementCount>0;
      const entry=append(unit,text.slice(offset));
      if(fits())break;

      // Keep headings, links, and list items whole whenever they fit on a fresh page.
      if(occupied){
        entry.remove();
        if(listElement&&!listElement.childElementCount)listElement.remove();
        finish(index,offset);
        continue;
      }

      // A block taller than a page can continue across pages at a word boundary.
      const remaining=text.slice(offset);
      const breaks=Array.from(segmenter.segment(remaining),({index,segment})=>index+segment.length);
      let low=0,high=breaks.length-1;
      while(low<high){
        const middle=Math.ceil((low+high)/2);
        entry.textContent=remaining.slice(0,breaks[middle]);
        if(fits())low=middle;
        else high=middle-1;
      }
      const prefix=remaining.slice(0,breaks[low]);
      const wordEnd=/\s/u.test(remaining.charAt(prefix.length))?-1:prefix.search(/\s+\S*$/u);
      const length=wordEnd>0?wordEnd:prefix.length;
      entry.textContent=remaining.slice(0,length);
      offset+=length;
      while(/\s/u.test(text.charAt(offset)))offset++;
      finish(index,offset);
    }
  }
  if(probe.childElementCount||!pages.length)finish(units.length,0);
  return pages;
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
const bookSections={
  'About Me':[
    ['Manav Dhamecha','Artificial Intelligence student at SVNIT Surat.','My work spans web development, smart energy systems and Indic language research.'],
    ...achievements
  ],
  'Skills':skillGroups.map(({name,names})=>[name,{items:names}]),
  'Projects':projects.map(([title,description,tech,repo,live])=>
    [title,description,{heading:'Technologies'},tech,['GitHub repository',repo],...(live?[['Live demo',live]]:[])]),
  'Experience':[['Fastrac','Software Engineer Intern · Remote / India','May – July 2025',{items:experienceBullets}]],
  'Education':education,
  'Achievements':achievements,
  'Contact':contacts.map(({name,url})=>[name,[url.replace(/^mailto:/,''),url]])
};
bookSections['Experience & Education']=[...bookSections.Experience,...bookSections.Education];

function library(back){
  change('PORTFOLIO',back);
  const menu=panel('View Portfolio','menu portfolio-menu');
  const returnToLibrary=()=>library(back);
  for(const label of ['About Me','Skills','Projects','Experience & Education','Achievements','Contact']){
    button(menu,label,()=>book(label,bookSections[label],returnToLibrary));
  }
  button(menu,back===showTitle?'Back to Title':'Back to Game Menu',back);
}
function openContactLink(contact){
  if(contact.id==='email')window.location.href=contact.url;
  else window.open(contact.url,'_blank','noopener,noreferrer');
}
function section(name,back,index,group){
  if(name==='About me')return book('About Me',bookSections['About Me'],back);
  if(name==='Experience & education'){
    const title=['Experience','Education'].includes(group)?group:'Experience & Education';
    return book(title,bookSections[title],back);
  }
  if(bookSections[name])return book(name,bookSections[name],back,index);
}
function itemLabel(item){return item==='map'?'Island Map':'Island Guide'}

function showIslandMap(){
  change('MAP',resume);
  const box=panel('Island Map','panel island-map');
  const map=node('div','','island-map-art');
  const mapSurface=node('div','','island-map-surface');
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
  mapSurface.append(land);
  map.append(mapSurface);
  function marker(label,x,z,className){
    const dot=node('span',label,className);
    dot.style.left=((x+20)*2.5)+'%';
    dot.style.top=((z+20)*2.5)+'%';
    mapSurface.append(dot);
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
  if(inventory[selected]==='map')return showIslandMap();
  if(inventory[selected]==='written_book'){
    book('Island Guide',pagesGuide,resume);
    Tour.emit('interaction','guide');
  }
}
document.addEventListener('keydown',e=>{
  if(portraitBlocked)return;
  if(mode==='BOOK'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();
    screenRoot.querySelector(e.key==='ArrowLeft'?'.book-previous':'.book-next')?.click();
    return;
  }
  if(e.repeat&&['Escape','KeyE'].includes(e.code))return;
  if(e.code==='Escape'){e.preventDefault();if(mode==='PLAYING')paused();else backAction?.();return}
  if(e.code==='KeyE'&&mode==='INVENTORY'){e.preventDefault();resume();return}
  if(mode==='PLAYING'&&Tour.hasDialogue()){
    if(e.code==='Tab'){
      if(document.pointerLockElement){
        e.preventDefault();
        releasePointer();
        Tour.focusControl();
      }
      return;
    }
    if(Tour.ownsControl(e.target)&&['Space','Enter'].includes(e.code))return;
  }
  if(mode!=='PLAYING')return;e.preventDefault();
  if(e.code==='KeyE')bag();else if(/^Digit[1-9]$/.test(e.code))select(Number(e.key)-1);else keys.add(e.code);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{clearTouchInput();keys.clear();if(showsPlayerView())paused()});
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement)return;
  const intentional=releasingPointer;
  releasingPointer=false;
  if(!intentional&&mode==='PLAYING'&&!touchGameplay)paused();
});
const surface=document.querySelector('#world');
const minecraftApp=document.querySelector('#minecraft-app');
const rotateScreen=document.querySelector('#rotate-screen');
function syncMobileOrientation(){
  const blocked=touchGameplay&&portraitViewport.matches;
  if(blocked===portraitBlocked)return;
  portraitBlocked=blocked;
  rotateScreen.hidden=!blocked;
  minecraftApp.inert=blocked;
  playerView.hidden=!showsPlayerView();
  document.body.classList.toggle('playing',showsPlayerView());
  if(blocked){
    clearTouchInput();
    if(typeof keys!=='undefined')keys.clear();
    releasePointer();
  }
  Tour.emit('mode',blocked?'ROTATE':mode);
}
portraitViewport.addEventListener('change',syncMobileOrientation);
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
function mouseLook(dx,dy,multiplier=1){
  if(mode!=='PLAYING'||falling)return;
  const oldPitch=pitch;
  const sensitivity=.0025*settings.sensitivity*multiplier;
  const rotation=dx*sensitivity;
  yaw+=rotation;
  pitch=Math.max(-1.53,Math.min(1.53,pitch-dy*sensitivity*(settings.invert?-1:1)));
  if(Tour.trackingMovement())Tour.emit('look',Math.hypot(rotation,pitch-oldPitch));
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===surface)mouseLook(e.movementX,e.movementY)});
const touchControls=document.querySelector('#touch');
const touchKeys=new Map();
let lookTouch=null;

function setTouchGameplay(enabled){
  touchGameplay=enabled;
  document.body.classList.toggle('touch-gameplay',enabled);
  Tour.emit('device',enabled);
  syncMobileOrientation();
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
  mouseLook(event.clientX-lookTouch.x,event.clientY-lookTouch.y,1.5);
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
let loadingView;
function progress(percent){
  if(!loadingView?.box.isConnected){
    const box=panel('','loading');
    box.id='loading';
    const label=node('p');
    const grid=node('canvas');
    grid.width=grid.height=32;
    const bar=node('progress','','loading-track');
    bar.max=100;
    bar.setAttribute('aria-label','World creation progress');
    box.append(node('p','Creating world'),label,grid,bar);
    loadingView={box,label,bar,ctx:grid.getContext('2d'),shown:-1};
  }
  loadingView.bar.value=percent;
  const shown=Math.floor(percent);
  if(shown===loadingView.shown)return;
  loadingView.shown=shown;
  loadingView.label.textContent=shown+'%';
  const {ctx}=loadingView;
  const edge=Math.sqrt(shown/100);
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const distance=Math.max(Math.abs(x-15.5),Math.abs(y-15.5))/16;
    ctx.fillStyle=distance<edge-.1?'white':distance<edge?'#65d970':distance<edge+.08?'#bc793d':'#525252';
    ctx.fillRect(x,y,1,1);
  }
}
change('LOADING');
progress(0);
