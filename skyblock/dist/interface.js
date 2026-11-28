const screenRoot=document.querySelector('#screen');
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
  document.body.classList.toggle('playing',next==='PLAYING');
  screenRoot.hidden=next==='PLAYING';dragSlot=null;
  if(typeof keys!=='undefined')keys.clear();
  if(next!=='PLAYING'&&document.pointerLockElement)document.exitPointerLock();
}
function panel(title,cls='menu'){
  const box=node('section','',cls);screenRoot.append(box);
  if(title)box.append(node('h2',title));return box;
}
function requestLock(){if(matchMedia('(pointer:fine)').matches)document.querySelector('#world').requestPointerLock?.()?.catch?.(()=>{});}
function resume(){change('PLAYING');requestLock();refreshHud()}
function showTitle(){
  active=false;change('TITLE');const box=panel('');
  box.append(node('h1','MANAV DHAMECHA','brand'),node('div','Portfolio Edition','subtitle'),node('div',['Hello, World!','Built block by block!','Adventure awaits!','Explore my world!'][Math.floor(Math.random()*4)],'splash'));
  button(box,'Enter World',()=>{inventory.fill(null);inventory[0]='written_book';selected=0;reset();active=true;resume()});
  button(box,'View Portfolio',()=>library(showTitle));button(box,'Options...',()=>options(showTitle));
  button(box,'Credits',()=>book('Credits',[['Portfolio Edition','World and portfolio by Manav Dhamecha.','Default template texture pack by truyty. Minecraft assets belong to their respective owners.']],showTitle));
  screenRoot.append(node('small','Portfolio Edition 1.0','version'),node('small','Unofficial project · Unaffiliated with Mojang or Microsoft','attribution'));
}
function paused(){
  change('PAUSED',resume);const box=panel('Game Menu');
  button(box,'Back to Game',resume);button(box,'View Portfolio',()=>library(paused));button(box,'Options...',()=>options(paused));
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
  container('Portfolio',[['book','About me',()=>section('About me',()=>library(back))],['enchanted_book','Skills',()=>section('Skills',()=>library(back))],['iron_pickaxe','Projects',()=>section('Projects',()=>library(back))],['paper','Experience & education',()=>section('Experience & education',()=>library(back))],['compass','Contact',()=>section('Contact',()=>library(back))]],back);
}
function section(name,back,index,group){
  if(name==='Contact')return container('Contact',[['compass','GitHub · manavdhamecha77',()=>window.open('https://github.com/manavdhamecha77','_blank','noopener,noreferrer')]],back);
  if(name==='About me')return book(name,[['Manav Dhamecha','Artificial Intelligence student at SVNIT Surat.','My work spans web development, smart energy systems and Indic language research.'],...achievements],back);
  if(name==='Experience & education'){
    const educationPages=education.slice().reverse(),intern=['Fastrac','Software Engineer Intern · Remote / India','May – July 2025',...experienceBullets];
    return book(name,[...educationPages,intern],back,group==='Experience'?3:Number.isInteger(index)?2-index:0);
  }
  if(name==='Skills'){
    change('SKILLS',back);const box=panel('Enchanting · Skills','panel'),detail=node('p'),grid=node('div','','slots');box.append(Appearance.item('enchanted_book'),grid,detail);
    const groups=[skills.slice(0,20),skills.slice(20,26),skills.slice(26)];
    const draw=i=>{grid.replaceChildren();detail.textContent='';for(const skill of groups[i])iconSlot(grid,['redstone','book','iron_pickaxe'][i],skill,()=>detail.textContent=skill+' · '+['Web & interfaces','Data & AI','Tools & systems'][i])};
    ['Web & interfaces','Data & AI','Tools & systems'].forEach((l,i)=>button(box,l,()=>draw(i)));draw(index??0);button(box,'Done',back);return;
  }
  const chest=()=>section('Projects',back);
  function project(i){const [title,desc,tech,repo,live]=projects[i];book(title,[[title,desc],['Technology stack',tech],['Project links',['Repository',repo],...(live?[['Live demonstration',live]]:[])]],chest)}
  if(Number.isInteger(index))return project(index);
  container('Projects',[...projects.map(([title,desc],i)=>[['redstone','paper','compass','book','emerald','diamond','iron_pickaxe'][i],title+' — '+desc,()=>project(i)]),['enchanted_book','Certificates',()=>book('Certificates',certificates.map(([t,p,url])=>[t,p+' · 2025',['View credential',url]]),chest)]],back);
}
function refreshHud(){
  const bar=document.querySelector('#hotbar');bar.replaceChildren();for(let i=0;i<9;i++){const b=iconSlot(bar,inventory[i],inventory[i]?'Island Guide':'Slot '+(i+1),()=>select(i));b.classList.toggle('selected',i===selected)}
  Appearance.hand(!!inventory[selected]);
}
let nameTimer;
function select(i){selected=(i+9)%9;refreshHud();const n=document.querySelector('#item-name');n.textContent=inventory[selected]?'Island Guide':'';clearTimeout(nameTimer);nameTimer=setTimeout(()=>n.textContent='',1200)}
function bag(){
  change('INVENTORY',resume);const box=panel('Inventory','panel inventory');
  const armor=node('div','','armor');for(let i=0;i<4;i++)iconSlot(armor,null,'Armor',()=>{}).disabled=true;
  const top=node('div','','equipment');top.append(armor,Appearance.preview());iconSlot(top,null,'Offhand',()=>{}).disabled=true;box.append(top);
  let from=null;
  const moveItem=i=>{if(from===null)return;if(from!==i)[inventory[from],inventory[i]]=[inventory[i],inventory[from]];from=null;bag();refreshHud()};
  for(const indices of [Array.from({length:27},(_,i)=>i+9),Array.from({length:9},(_,i)=>i)]){
    const grid=node('div','','slots');box.append(grid);
    for(const i of indices){const b=iconSlot(grid,inventory[i],inventory[i]?'Island Guide':'Empty slot',()=>{if(from!==null)moveItem(i);else if(inventory[i]){from=i;b.classList.add('selected')}});b.draggable=!!inventory[i];b.ondragstart=e=>{from=i;e.dataTransfer.setData('text/plain',String(i))};b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();moveItem(i)}}
  }button(box,'Done',resume);
}
function worldUse(){
  if(mode!=='PLAYING'||falling)return;Appearance.swing();const t=targetBlock();
  if(t&&useTarget(t))return;
  if(t?.station&&t.station.name!=='Spawn')return section(t.station.name,resume,t.station.index,t.station.group);
  if(t&&['chest','barrel'].includes(t.id))return container(t.id==='chest'?'Chest':'Barrel',[],resume);
  if(inventory[selected])book('Island Guide',pagesGuide,resume);
}
document.addEventListener('keydown',e=>{
  if(e.repeat&&['Escape','KeyE'].includes(e.code))return;
  if(e.code==='Escape'){e.preventDefault();if(mode==='PLAYING')paused();else backAction?.();return}
  if(e.code==='KeyE'&&mode==='INVENTORY'){e.preventDefault();resume();return}
  if(mode!=='PLAYING')return;e.preventDefault();
  if(e.code==='KeyE')bag();else if(/^Digit[1-9]$/.test(e.code))select(Number(e.key)-1);else keys.add(e.code);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(mode==='PLAYING')paused()});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='PLAYING')paused()});
const surface=document.querySelector('#world');
surface.oncontextmenu=e=>{if(mode==='PLAYING')e.preventDefault()};
surface.onmousedown=e=>{if(mode!=='PLAYING')return;if(e.button===2)worldUse();if(e.button===0){Appearance.swing();requestLock()}};
surface.onwheel=e=>{if(mode==='PLAYING'){e.preventDefault();select(selected+Math.sign(e.deltaY))}};
function mouseLook(dx,dy){if(mode!=='PLAYING'||falling)return;yaw+=dx*.0025*settings.sensitivity;pitch=Math.max(-1.53,Math.min(1.53,pitch-dy*.0025*settings.sensitivity*(settings.invert?-1:1)))}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===surface)mouseLook(e.movementX,e.movementY)});
surface.onpointermove=e=>{if(e.buttons&&!document.pointerLockElement)mouseLook(e.movementX,e.movementY)};
document.querySelector('#use').onclick=worldUse;document.querySelector('#bag').onclick=bag;document.querySelector('#pause').onclick=paused;
for(const b of document.querySelectorAll('[data-k]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)};b.onlostpointercapture=()=>keys.delete(b.dataset.k)}
function progress(percent){screenRoot.replaceChildren();const box=panel('','loading');box.id='loading';box.append(node('p',percent+'%'));const grid=node('canvas');grid.width=grid.height=32;const ctx=grid.getContext('2d');for(let i=0;i<1024;i++){const x=i%32,y=i>>5,d=Math.max(Math.abs(x-15.5),Math.abs(y-15.5))/16,edge=Math.sqrt(percent/100);ctx.fillStyle=d<edge-.1?'white':d<edge?'#65d970':d<edge+.08?'#bc793d':'#525252';ctx.fillRect(x,y,1,1)}box.append(grid)}
progress(0);
