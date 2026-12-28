// 复访奖励只改变本次游戏的队旗外观，重开对局时保留。
module.exports = function createSidebar() {
  const sidebar={available:false,returned:false,claimed:false,open:false,busy:false,error:false};
  sidebar.check=function() {
    if (typeof tt.checkScene!=="function" || typeof tt.navigateToScene!=="function") return;
    tt.checkScene({
      scene:"sidebar",
      success(res) { sidebar.available=res.isExist===true; },
      fail(err) { console.warn("checkScene",err.errMsg); }
    });
  };
  sidebar.onShow=function(info) {
    sidebar.busy=false;
    sidebar.returned=!!info && info.launch_from==="homepage" && info.location==="sidebar_card";
    if (sidebar.returned && !sidebar.claimed) sidebar.open=true;
  };
  sidebar.activate=function() {
    if (!sidebar.available || sidebar.busy || !sidebar.open) return;
    if (sidebar.returned) {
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
  return sidebar;
};
