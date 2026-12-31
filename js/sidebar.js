module.exports = function createSidebar() {
  const sidebar={available:false,returned:false,claimed:false,open:false,busy:false,error:false};
  const storageKey="goldFlagClaimDay";
  function today() {
    const d=new Date();
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join("-");
  }
  let claimDay="";
  try {
    if (typeof tt.getStorageSync==="function") claimDay=tt.getStorageSync(storageKey);
  } catch (err) {
    console.warn("读取队旗记录失败",err.message);
  }
  function refreshDay() {
    sidebar.claimed=claimDay===today();
  }
  refreshDay();
  sidebar.check=function() {
    if (typeof tt.checkScene!=="function" || typeof tt.navigateToScene!=="function") return;
    tt.checkScene({
      scene:"sidebar",
      success(res) { sidebar.available=res.isExist===true; },
      fail(err) { console.warn("checkScene",err.errMsg); }
    });
  };
  sidebar.onShow=function(info) {
    refreshDay();
    sidebar.busy=false;
    sidebar.returned=!!info && info.launch_from==="homepage" && info.location==="sidebar_card";
    sidebar.open=sidebar.returned && !sidebar.claimed;
  };
  sidebar.activate=function() {
    if (!sidebar.available || sidebar.busy || !sidebar.open) return;
    refreshDay();
    if (sidebar.claimed) {
      sidebar.open=false;
      return;
    }
    if (sidebar.returned) {
      claimDay=today();
      try {
        if (typeof tt.setStorageSync==="function") tt.setStorageSync(storageKey,claimDay);
      } catch(err) {
        console.warn("队旗记录仅本次有效",err.message);
      }
      sidebar.claimed=true;
      sidebar.open=false;
      tt.showToast({title:"金星队旗已装备",icon:"none"});
      return;
    }
    sidebar.open=false;
    sidebar.busy=true;
    sidebar.error=false;
    tt.navigateToScene({
      scene:"sidebar",
      fail(err) {
        sidebar.error=true;
        sidebar.open=true;
        console.warn("navigateToScene",err.errMsg);
      },
      complete() { sidebar.busy=false; }
    });
  };
  // 跨午夜持续前台时也刷新，不必每帧读取本地存储。
  let elapsed=0;
  sidebar.refreshDay=function(dt) {
    elapsed+=dt;
    if (elapsed>=1) {
      elapsed=0;
      refreshDay();
    }
  };
  return sidebar;
};
