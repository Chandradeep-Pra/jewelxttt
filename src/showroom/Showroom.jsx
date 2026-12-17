import {useEffect,useRef,useState} from 'react';
import {ArrowRight, ArrowsOutCardinal, CornersIn, CornersOut, Crosshair, FlowerLotus, MouseSimple} from '@phosphor-icons/react';
import './showroom.css';

function Joystick({viewer}){
  function steer(e){
    const el=e.currentTarget;
    if(!el.hasPointerCapture(e.pointerId))return;
    const rect=el.getBoundingClientRect();
    const dx=e.clientX-rect.left-rect.width/2;
    const dy=e.clientY-rect.top-rect.height/2;
    const scale=Math.max(24,Math.hypot(dx,dy));
    const x=dx/scale,y=dy/scale;
    el.firstElementChild.style.transform=`translate(${x*22}px,${y*22}px)`;
    viewer.current?.move(x,y);
  }
  return <div className="showroom-stick" aria-hidden="true"
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);steer(e);}}
    onPointerMove={steer}
    onLostPointerCapture={e=>{
      e.currentTarget.firstElementChild.style.transform='';
      viewer.current?.move(0,0);
    }}>
    <span><ArrowsOutCardinal/></span>
  </div>;
}

export function Showroom({onEnter,active}){
  const canvas=useRef(null);
  const viewer=useRef(null);
  const entrance=useRef(null);
  const [state,setState]=useState('loading');
  const [full,setFull]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    function fallback(){
      if(cancelled)return;
      viewer.current?.dispose();
      viewer.current=null;
      setState('static');
    }
    Promise.all([import('./visit'),document.fonts.load('600 100px "Cormorant Garamond"'),document.fonts.load('500 50px "DM Sans"')])
      .then(([{visit}])=>{
        if(cancelled)return;
        const lotus=entrance.current.querySelector('svg path').getAttribute('d');
        viewer.current=visit(canvas.current,lotus,fallback);
        setState('ready');
      }).catch(fallback);
    const change=()=>setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange',change);
    return ()=>{
      cancelled=true;
      document.removeEventListener('fullscreenchange',change);
      viewer.current?.dispose();
      viewer.current=null;
    };
  },[]);
  useEffect(()=>{
    if(active)entrance.current.focus({preventScroll:true});
  },[active]);

  const toggleScreen=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await entrance.current.requestFullscreen();
    }catch{ /* The browser can deny fullscreen in an embedded preview. */ }
  };
  const live=state==='ready';
  return <main ref={entrance} tabIndex={-1} className="showroom" aria-label="Rajwada Jewellers showroom"
    aria-hidden={!active || undefined} inert={!active}>
    <span hidden><FlowerLotus weight="light"/></span>
    <canvas className={live?'is-ready':''} ref={canvas} aria-hidden="true"/>
    <div className="showroom-controls">
      {live && <>
        <div className="showroom-help">
          <span><MouseSimple weight="light"/>Drag to look around</span>
          <span>{['W','A','S','D'].map(key=><kbd key={key}>{key}</kbd>)} Walk</span>
        </div>
        <Joystick viewer={viewer}/>
        <span className="showroom-key-hint">Use W, A, S and D to walk and arrow keys to look around.</span>
      </>}
      <button type="button" className="showroom-enter" onClick={onEnter}>Explore collections <ArrowRight weight="light"/></button>
      {live && <div className="showroom-tools">
        <button type="button" aria-label="Reset view" title="Reset view" onClick={()=>viewer.current?.reset()}><Crosshair weight="light"/></button>
        {document.fullscreenEnabled && <button type="button" title={full?'Exit fullscreen':'Fullscreen'} aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={toggleScreen}>
          {full?<CornersIn weight="light"/>:<CornersOut weight="light"/>}
        </button>}
      </div>}
    </div>
  </main>;
}
