const Tour=(()=>{
  const storageKey='island-tour';
  const events=new EventTarget();
  const welcome={
    title:'Welcome, Adventurer!',
    text:'Welcome to my world! This little island holds my story, projects, skills, and achievements. Would you like me to show you around?'
  };
  const steps=[
    {title:'Find Your Feet', goal:'movement',
      text:'Use WASD to walk. Click the world to capture the mouse, then move it to look around. Try walking and looking.',
      touch:'Use the D-pad to walk and drag the world to look around. Try doing both.'},
    {title:'The Island Guide', goal:'guide', item:'written_book',
      text:'Select the written book in your hotbar, then right-click open air to read it. Close the book to continue.',
      touch:'Tap the written book in your hotbar, then aim at open air and tap Interact. Close the book to continue.'},
    {title:'The Cottage', goal:'about',
      text:'Find the lectern inside the cottage. Open its book to read my story, then turn the page to see my achievements.'},
    {title:'The Enchanting Sanctuary', goal:'skills',
      text:'Follow the island paths to the enchanting table. Interact with the table to discover the skills I use to build things.'},
    {title:'The Blacksmith Workshop', goal:'projects',
      text:'Look for the project barrels along the front of the workshop. Interact with one to open the Projects book.'},
    {title:'Experience & Achievements', goal:'experience',
      text:'Visit the Experience lectern in Journey Garden. The other lectern covers my education, and the cottage book holds my achievements.'},
    {title:'The Postal Station', goal:'contact',
      text:'Find the red-and-white postal stall. Interact with an icon to connect by email, GitHub, or LinkedIn.'},
    {title:'The Island Is Yours',
      text:'Thanks for visiting, Adventurer! Keep exploring the island at your own pace. You can restart the tour from the pause menu.'}
  ];
  const overlay=document.createElement('div');
  overlay.className='tour-overlay';
  overlay.hidden=true;
  document.querySelector('#player-view').append(overlay);
  const marker=document.createElement('span');
  marker.className='tour-marker';
  marker.hidden=true;
  marker.setAttribute('aria-hidden','true');
  const hint=document.createElement('p');
  hint.className='interaction-hint';
  hint.hidden=true;
  const dock=document.createElement('div');
  dock.className='tour-dock';
  dock.append(hint);
  overlay.append(marker,dock);

  function createDialogue(){
    const panel=document.createElement('section');
    panel.className='tour-dialogue';
    panel.hidden=true;
    panel.setAttribute('aria-label','Island tour');
    const header=document.createElement('header');
    const title=document.createElement('h2');
    const direction=document.createElement('span');
    direction.className='tour-direction';
    direction.hidden=true;
    const count=document.createElement('small');
    const text=document.createElement('p');
    const keyboard=document.createElement('small');
    keyboard.className='tour-keyboard';
    keyboard.textContent='Tab for dialogue controls';
    keyboard.hidden=true;
    document.addEventListener('pointerlockchange',()=>{
      keyboard.hidden=!document.pointerLockElement;
    });
    const announcement=document.createElement('span');
    announcement.className='tour-announcement';
    announcement.setAttribute('aria-live','polite');
    text.setAttribute('aria-hidden','true');
    const controls=document.createElement('div');
    controls.className='tour-controls';
    header.append(title,direction,count);
    panel.append(header,text,announcement,controls,keyboard);
    dock.append(panel);
    let timer,message='';
    function complete(){
      clearInterval(timer);
      text.textContent=message;
    }
    panel.addEventListener('click',event=>{
      if(!event.target.closest('button'))complete();
    });
    function write(page){
      title.textContent=page.title;
      message=page.text;
      announcement.textContent=page.title+'. '+message;
      complete();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      let length=1;
      text.textContent=message.slice(0,length);
      timer=setInterval(()=>{
        length+=2;
        text.textContent=message.slice(0,length);
        if(length>=message.length)complete();
      },18);
    }
    function show(page,progress,actions){
      count.textContent=progress;
      controls.replaceChildren();
      for(const [label,action,disabled] of actions){
        const control=document.createElement('button');
        control.type='button';
        control.textContent=label;
        control.disabled=!!disabled;
        control.addEventListener('click',action);
        controls.append(control);
      }
      write(page);
    }
    return {panel,direction,show,complete,write};
  }

  const dialogue=createDialogue();
  let current=null, playing=false, touch=false, prompted=false, distance=0, rotation=0;
  let hotbarTarget, directionText, highlightedTarget;

  function clearGuidance(){
    marker.hidden=true;
    dialogue.direction.hidden=true;
    highlightedTarget=null;
    hotbarTarget?.classList.remove('tour-item');
    hotbarTarget=null;
  }

  function setStep(index){
    current=index;
    distance=rotation=0;
    if(index===steps.length-1)remember('complete');
    clearGuidance();
    render();
  }

  function remember(result){
    prompted=true;
    try{localStorage.setItem(storageKey,result)}catch{}
  }
  function endTour(){
    remember(current===steps.length-1?'complete':'dismissed');
    setStep(null);
  }

  function withGameFocus(action){
    return ()=>{
      action();
      requestLock();
    };
  }
  function pageForStep(step){
    return {...step,text:touch&&step.touch?step.touch:step.text};
  }

  function render(){
    overlay.hidden=!playing;
    dialogue.panel.hidden=!playing||current===null;
    if(dialogue.panel.hidden){
      dialogue.complete();
      return;
    }
    if(current===-1){
      dialogue.show(welcome,'',[
        ['Start Tour',withGameFocus(()=>setStep(0))],
        ['Explore Freely',withGameFocus(endTour)]
      ]);
      return;
    }
    const step=steps[current];
    const last=current===steps.length-1;
    const advance=()=>last?endTour():setStep(current+1);
    dialogue.show(pageForStep(step),`Step ${current+1} of ${steps.length}`,[
      ['Back',withGameFocus(()=>setStep(current-1)),current===0],
      [last?'Finish':'Next',withGameFocus(advance)],
      ...(!last?[['Skip Step',withGameFocus(advance)]]:[]),
      ['Skip Tour',withGameFocus(endTour)]
    ]);
  }

  function checkMovement(){
    if(distance>=.55&&rotation>=.12)setStep(current+1);
  }
  function on(type,handler){events.addEventListener(type,event=>handler(event.detail))}
  on('spawn',()=>{
    if(prompted)return;
    prompted=true;
    try{if(localStorage.getItem(storageKey))return}catch{}
    setStep(-1);
  });
  on('mode',mode=>{
    const next=mode==='PLAYING';
    if(next===playing)return;
    playing=next;
    if(!playing){clearGuidance();hint.hidden=true}
    render();
  });
  on('device',value=>{
    if(touch===value)return;
    touch=value;
    if(playing&&steps[current]?.touch)dialogue.write(pageForStep(steps[current]));
  });
  on('restart',()=>{prompted=true;setStep(0)});
  on('move',amount=>{if(current===0){distance+=amount;checkMovement()}});
  on('look',amount=>{if(current===0){rotation+=amount;checkMovement()}});
  on('interaction',kind=>{
    if(current!==null&&current>=0&&steps[current].goal===kind)setStep(current+1);
  });

  function updateHint(interaction){
    let text='';
    if(interaction){
      const action=touch?'Tap Interact':'Right-click';
      text=`${interaction.label} — ${action} to ${interaction.verb}.`;
    }
    hint.hidden=!text;
    if(hint.textContent!==text)hint.textContent=text;
  }

  function updateMarker(target,matrix,eye,visible){
    const x=target.x-eye[0], y=target.y-eye[1], z=target.z-eye[2];
    const clipX=matrix[0]*target.x+matrix[4]*target.y+matrix[8]*target.z+matrix[12];
    const clipY=matrix[1]*target.x+matrix[5]*target.y+matrix[9]*target.z+matrix[13];
    const depth=matrix[3]*target.x+matrix[7]*target.y+matrix[11]*target.z+matrix[15];
    const inView=depth>.1&&Math.abs(clipX/depth)<.92&&Math.abs(clipY/depth)<.9;
    const showMarker=inView&&visible(x,y,z,target);
    marker.hidden=!showMarker;
    if(showMarker){
      marker.style.left=(50+50*clipX/depth)+'%';
      marker.style.top=(50-50*clipY/depth)+'%';
    }
    dialogue.direction.hidden=showMarker;
    if(!showMarker){
      const text=depth<0&&Math.abs(clipX)<.3?'Turn around':
        inView?'↑ Ahead':Math.abs(clipX)>Math.abs(clipY)||depth<0?
          (clipX<0?'← Left':'→ Right'):(clipY<0?'↓ Below':'↑ Ahead');
      if(directionText!==text){
        directionText=text;
        dialogue.direction.textContent=text;
      }
    }
  }

  return {
    emit(type,detail){events.dispatchEvent(new CustomEvent(type,{detail}))},
    hasDialogue:()=>!dialogue.panel.hidden,
    ownsControl:element=>dialogue.panel.contains(element),
    focusControl(){dialogue.complete();dialogue.panel.querySelector('button:enabled')?.focus()},
    trackingMovement:()=>playing&&current===0,
    frame(interaction,matrix,eye,visible){
      if(!playing)return;
      updateHint(interaction);
      const step=steps[current];
      if(step?.item){
        const item=document.querySelector('#hotbar').children[inventory.indexOf(step.item)];
        if(item!==hotbarTarget){
          hotbarTarget?.classList.remove('tour-item');
          item?.classList.add('tour-item');
          hotbarTarget=item;
        }
      }else if(step?.goal&&step.goal!=='movement'){
        highlightedTarget??=findTourTarget(step.goal);
        if(highlightedTarget)updateMarker(highlightedTarget,matrix,eye,visible);
      }
    }
  };
})();
