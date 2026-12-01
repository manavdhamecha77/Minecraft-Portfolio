const Appearance = (() => {
  function element(className) {
    const node = document.createElement('div');
    node.className = className;
    return node;
  }
  function item(name) {
    const img = new Image();
    img.src = 'assets/ui/items/' + (name === 'compass' ? 'compass_16' : name) + '.png';
    img.className = 'item-icon';
    img.alt = '';
    return img;
  }
  // Unfold the six skin faces with the vanilla box UV layout.
  function cuboid(w,h,d,u,v,scale) {
    const part = element('skin-part');
    const faces = [
      [w,h,u+d,v+d,'',d/2], [w,h,u+2*d+w,v+d,'rotateY(180deg)',d/2],
      [d,h,u,v+d,'rotateY(-90deg)',w/2], [d,h,u+d+w,v+d,'rotateY(90deg)',w/2],
      [w,d,u+d,v,'rotateX(90deg)',h/2],[w,d,u+d+w,v,'rotateX(-90deg)',h/2]
    ];
    for (const [fw,fh,x,y,rotation,depth] of faces) {
      const face=element('skin-face');
      Object.assign(face.style,{width:fw*scale+'px',height:fh*scale+'px',
        backgroundImage:'url(assets/skins/steve.png)',backgroundSize:64*scale+'px '+64*scale+'px',
        backgroundPosition:-x*scale+'px '+(-y*scale)+'px',
        transform:'translate(-50%, -50%) '+rotation+' translateZ('+depth*scale+'px)'});
      part.append(face);
    }
    return part;
  }
  let handNode,rig,heldBook;
  function hand(held) {
    if(!handNode){
      handNode=element('viewmodel');handNode.id='view-hand';rig=element('hand-rig');
      const scale=Math.min(15,Math.max(7,innerHeight/52));
      rig.append(cuboid(4,12,4,40,16,scale));
      heldBook=item('written_book');
      Object.assign(heldBook.style,{position:'absolute',width:scale*9+'px',height:scale*9+'px',
        transform:'translate(-60%,-130%) rotateY(25deg) rotateZ(4deg) translateZ('+scale*2+'px)',filter:'drop-shadow(2px 2px #482018)'});
      rig.append(heldBook);handNode.append(rig);document.querySelector("#player-view").append(handNode);
    }
    if(heldBook.hidden===held)rig.animate([{translate:'0 30px'},{translate:'0 0'}],{duration:210});
    heldBook.hidden=!held;
    return handNode;
  }
  function preview(){
    const node=element('player-preview'),model=element('skin-model');
    const scale=Math.max(1.5,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gui'))||2)*1.75;
    let head;
    for(const [w,h,d,u,v,x,y] of [[8,8,8,0,0,0,-12],[8,12,4,16,16,0,-2],[4,12,4,40,16,-6,-2],[4,12,4,32,48,6,-2],[4,12,4,0,16,-2,10],[4,12,4,16,48,2,10]]){
      const part=cuboid(w,h,d,u,v,scale);part.style.left=x*scale+'px';part.style.top=y*scale+'px';model.append(part);if(!head)head=part;
    }
    model.style.transform='rotateX(-6deg) rotateY(-17deg)';node.append(model);
    const follow=e=>{const rect=node.getBoundingClientRect(),x=Math.max(-1,Math.min(1,(e.clientX-rect.left-rect.width/2)/200)),y=Math.max(-1,Math.min(1,(e.clientY-rect.top-rect.height/2)/150));head.style.transform='rotateY('+32*x+'deg) rotateX('+(-16*y)+'deg)';model.style.transform='rotateX(-6deg) rotateY('+x*12+'deg)'};
    document.addEventListener('pointermove',follow);
    const observer=new MutationObserver(()=>{if(!node.isConnected){document.removeEventListener('pointermove',follow);observer.disconnect()}});
    observer.observe(document.body,{subtree:true,childList:true});
    return node;
  }
  function swing(){rig?.animate([{rotate:'0deg'},{rotate:'-19deg',translate:'-30px -25px'},{rotate:'0deg'}],{duration:230})}
  function walk(value){rig?.classList.toggle('walking',value)}
  return {item,hand,swing,walk,preview};
})();
