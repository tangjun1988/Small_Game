const surface=document.getElementById("preview");
const tt={
  createCanvas:()=>surface,
  getSystemInfoSync:()=>({windowWidth:innerWidth,windowHeight:innerHeight,pixelRatio:devicePixelRatio}),
  createOffscreenCanvas:()=>document.createElement("canvas"),
  onTouchStart:fn=>surface.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    surface.setPointerCapture(e.pointerId);
    fn({touches:[e]});
  },
  onTouchMove:fn=>surface.onpointermove=e=>{if(e.isPrimary && e.buttons) fn({touches:[e]})},
  onTouchEnd:fn=>surface.onpointerup=e=>{if(e.isPrimary) fn({changedTouches:[e]})},
  onTouchCancel:fn=>{
    surface.onpointercancel=fn;
    surface.onlostpointercapture=fn;
    addEventListener("blur",fn);
  },
  onKeyDown:fn=>addEventListener("keydown",e=>{if(!e.repeat) fn(e)}),
  exitMiniProgram:()=>globalThis.close(),
  onHide:fn=>document.addEventListener("visibilitychange",()=>{if(document.hidden) fn()}),
  onShow:fn=>document.addEventListener("visibilitychange",()=>{if(!document.hidden) fn()})
};
surface.style.width=innerWidth+"px";
surface.style.height=innerHeight+"px";
