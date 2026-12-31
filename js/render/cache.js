// 首张画布属于宿主。不要把屏幕本身改成纹理尺寸，也不要反复申请失败的画布。
module.exports=function createCache(){
  let primary=null, offscreen=true, extra=true;
  const seen=new WeakSet();
  function surface(w,h){
    function attempt(allocate){
      try {
        const canvas=allocate();
        if (!canvas || canvas===primary || seen.has(canvas)) return null;
        seen.add(canvas);
        canvas.width=w;
        canvas.height=h;
        const ctx=canvas.getContext("2d");
        return ctx ? canvas : null;
      } catch (e) {
        console.warn("画布缓存降级",e.message);
        return null;
      }
    }
    if (offscreen) {
      const layer=typeof tt.createOffscreenCanvas==="function" &&
        attempt(()=>tt.createOffscreenCanvas({type:"2d",width:w,height:h}));
      if(layer)return layer;
      offscreen=false;
    }
    if(extra) {
      const layer=typeof tt.createCanvas==="function" && attempt(()=>tt.createCanvas());
      if(layer)return layer;
      extra=false;
    }
    return null;
  }
  function init(screen){primary=screen}
  return {init,surface};
};
