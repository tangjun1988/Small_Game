module.exports=function createDesk({art,world,C,theme}){
  const {label,box,dot}=art;
  const {colors:T,poly,line,oval,chalk,random}=theme;
  const books=[T.navy,T.pine,T.brick,T.oak];
  const leaves=[T.shirt,T.mint,T.stone,T.paper];
  const R=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
  function board(c,x,y,w,h){
    R(c,x+14,y+18,w,h,T.shade);
    R(c,x,y,w,h,T.oak);
    R(c,x+7,y+6,w-14,h-18,T.tan);
    R(c,x+20,y+18,w-40,h-42,T.deep);
    R(c,x+24,y+23,w-48,h-51,T.board);
    const rng=random(341);
    c.save();
    for(let i=0;i<90;i++){
      const px=x+32+rng()*(w-139), py=y+35+rng()*(h-87);
      c.globalAlpha=rng()*.071;
      line(c,T.chalk,1+rng()*9,px,py,px+36+rng()*67,py-11);
    }
    c.restore();
    R(c,x-9,y+h-21,w+18,15,T.wood);
    R(c,x-9,y+h-21,w+18,5,T.sun);
    R(c,x+w-205,y+h-32,42,11,T.chalk);
    R(c,x+w-146,y+h-46,85,25,T.oak);
    R(c,x+w-146,y+h-46,85,15,T.tan);
    for (const a of [x+11,x+w-10])dot(c,a,y+12,4,T.oak);
  }
  function note(c,x,y,w,h,tint=T.chalk){
    const f=18;
    poly(c,T.shadow,x+8,y+10,x+w+10,y+10,x+w+10,y+h-f+12,x+w-f+10,y+h+14,x+8,y+h+12);
    poly(c,tint,x,y,x+w,y,x+w,y+h-f,x+w-f,y+h,x,y+h);
    poly(c,T.stone,x+w-f,y+h,x+w-f,y+h-f,x+w,y+h-f);
  }
  function tape(c,x,y,w,a){
    c.save();c.translate(x,y);c.rotate(a);
    R(c,-w/2,-13,w,26,T.faint);R(c,-w/2,-12,w,20,T.stone);
    for(let i=0;i<5;i++)R(c,-w/2+7+i*14,-12,2,20,T.faint);
    c.restore();
  }
  function notebook(c,x,y,w,h){
    R(c,x+12,y+20,w,h,T.shade);
    R(c,x-9,y-6,w+18,h+16,T.navy);
    R(c,x,y,w,h,T.chalk);
    for(let j=y+69;j<y+h-20;j+=62)R(c,x,j,w,2,T.lines);
    R(c,x+75,y,3,h,T.rose);
    for(let j=y+33;j<y+h-20;j+=70){
      dot(c,x+24,j,10,T.ink);
      line(c,T.steel,7,x-13,j-12,x+23,j);
    }
    tape(c,x+w-98,y,150,.08);
  }
  function action(c,b,title,pressed,primary,dark){
    const {x,y,w,h}=b;
    const fill=pressed?T.navy:primary?T.bell:dark?T.board:T.shirt;
    R(c,x,y,w,h,T.ink);
    R(c,x+4,y+4,w-8,h-8,primary?T.wood:T.pencil);
    R(c,x+4,y+4,w-8,h-(pressed?11:18),fill);
    R(c,x+5,y+4,w-10,5,T.faint);
    label(c,title,x+w/2,y+h/2-3,h<90?38:primary?54:45,pressed||dark?T.chalk:T.ink,w-25);
  }
  function bell(c,x,y){
    c.save();c.translate(x,y);
    oval(c,3,30,47,10,T.shadow);
    R(c,-43,14,86,14,T.ink);R(c,-38,13,76,9,T.oak);
    dot(c,0,-36,8,T.red);
    c.beginPath();c.arc(0,8,37,Math.PI,Math.PI*2);
    c.fillStyle=T.red;c.fill();
    oval(c,-9,-11,19,10,T.rose);
    line(c,T.milk,4,-24,-12,-13,-20,-5,-21);
    R(c,-44,4,88,8,T.ink);
    for(const side of [-1,1])line(c,T.ink,5,side*44,-21,side*56,-32);
    c.restore();
  }
  function start(c,b,pressed){
    action(c,b,"",pressed,true,false);
    bell(c,b.x+110,b.y+75);
    label(c,"敲铃开战",b.x+b.w/2+43,b.y+70,73,pressed?T.chalk:T.ink);
    poly(c,T.ink,b.x+b.w-105,b.y+49,b.x+b.w-105,b.y+95,b.x+b.w-71,b.y+72);
  }
  function menuBoard(c,menu,pressed){
    c.save();
    // 走廊上的值日黑板：左右固定销、粉笔战术路线、板槽。
    poly(c,T.oak,109,1500,159,1500,108,1790,56,1790);
    poly(c,T.oak,921,1500,971,1500,1024,1790,972,1790);
    board(c,51,346,978,1193);
    const state=world.state;
    // 黑板两角保留值日生留下的粉笔涂鸦。
    for(const x of [152,929]){
      const dir=x<540?1:-1;
      line(c,T.sky,4,x-51,511,x,477,x+51,514);
      line(c,T.sky,4,x-34,502,x-34,566,x+34,566,x+34,502);
      line(c,T.sky,4,x-10,566,x-10,530,x+10,530,x+10,566);
      line(c,T.bell,4,x,477,x,432,x+dir*37,441,x,454);
      dot(c,x+dir*6,543,3,T.sky);
    }
    label(c,"初三 (1) 班     ×     初三 (2) 班",540,432,38,T.bell);
    label(c,"下课决胜局",545,547,126,T.deep);
    label(c,"下课决胜局",540,540,126,T.chalk);
    chalk(c,248,616,583,6);
    line(c,T.bell,4,249,631,619,622,827,624);
    label(c,"你守下方 · "+C.roundDuration+" 秒推塔，超时比塔血",540,681,39,T.chalk);
    label(c,"选 择 对 手",540,764,41,T.paper);
    label(c,"双 方 塔 血",540,1021,41,T.paper);
    for (const y of [764,1021]){
      chalk(c,126,y,262,3);chalk(c,689,y,263,3);
    }
    for(const b of menu){
      if (b.type==="start"){start(c,b,pressed===b);continue}
      const picked=b.id===state.level || b.id===state.limit;
      const {x,y,w,h}=b, mid=x+w/2;
      const fill=pressed===b?T.sun:picked?T.bell:T.shirt;
      if(b.type==="level"){
        R(c,x,y,w,h,T.oak);
        R(c,x+5,y+4,w-10,h-12,fill);
        for(const k of [-1,1]){
          dot(c,mid+65*k,y+18,7,T.oak);
          line(c,T.steel,4,mid+65*k,y-8,mid+65*k,y+17);
        }
        label(c,C.difficulty[b.id].name,mid,y+68,52);
      }else{
        note(c,x,y,w,h,fill);
        line(c,T.lines,3,x+16,y+91,x+w-18,y+91);
        label(c,b.id,mid,y+60,58,T.ink);
        if(picked){
          line(c,T.red,7,x+20,y+55,x+35,y+73,x+61,y+29);
          line(c,T.red,4,x+81,y+91,x+w-81,y+86);
        }
      }
    }
    label(c,"上排拖人到己方半场   /   下排拖技能到操场",540,1256,35,T.chalk);
    c.restore();
  }
  function slot(c,b,i,fill,pressed,waiting){
    const {x,y,w,h}=b;
    const spine=books[i%4];
    if(i<4){
      R(c,x,y,w,h,T.ink);
      R(c,x+4,y+3,w-8,h-8,spine);
      R(c,x+14,y+h-19,w-23,13,T.stone);
      R(c,x+14,y+h-15,w-23,3,T.milk);
      R(c,x+4,y+3,w-8,h-20,waiting?T.steel:pressed?T.bell:leaves[i]);
      R(c,x+4,y+3,26,h-20,spine);
      R(c,x+24,y+3,3,h-20,T.faint);
      R(c,x+w-47,y,24,pressed?46:23,pressed?T.red:spine);
      line(c,T.lines,2,x+44,y+86,x+w-20,y+86);
    }else{
      note(c,x,y,w,h,waiting?T.stone:pressed?T.sun:T.paper);
      R(c,x,y,13,h,fill);
      tape(c,x+w/2,y+3,95,i%2?.045:-.065);
    }
    if(pressed){
      c.strokeStyle=T.bell;c.lineWidth=6;c.strokeRect(x+3,y+3,w-6,h-6);
    }
  }
  function shelf(c){
    R(c,0,1586,1080,334,T.oak);
    for(let i=0;i<4;i++){
      const y=1586+i*87;
      R(c,0,y,1080,81,T.wood);
      R(c,0,y,1080,6,T.tan);
      for(let j=0;j<6;j++)R(c,(j*109+i*23)%770,y+14+j*9,119+j*22,2,T.shadow);
    }
    R(c,0,1726,1080,7,T.ink);
  }
  function cooldown(c,b,ratio){
    const x=b.x+b.w-34,y=b.y+15;
    // 翻折的纸角中，墨迹沿上半部流到底部。
    poly(c,T.paper,x-29,y-15,x+34,y-15,x+34,y+53);
    c.save();c.translate(x+9,y+19);
    line(c,T.ink,3,-14,-17,14,-17,-14,17,14,17,-14,-17);
    const a=12*ratio,bottom=12-a;
    poly(c,T.brick,-a,-a,a,-a,0,0);
    poly(c,T.navy,-bottom,13,bottom,13,0,13-bottom);
    c.restore();
  }
  function clock(c){
    const s=world.state;
    const counting=s.phase==="countdown";
    const j=counting?Math.round(Math.sin(s.timer*18)*2):0;
    R(c,778,30,274,82,T.oak);
    R(c,784,36,262,70,T.board);
    const caption=counting?"下课铃  "+Math.ceil(s.timer):C.difficulty[s.level].name+" · "+Math.max(0,Math.ceil(s.timer))+" 秒";
    label(c,caption,915+j,71+j,counting?45:39,counting?T.bell:T.chalk,245);
  }
  function report(c){
    R(c,0,0,1080,1920,T.shade);
    notebook(c,60,492,960,957);
    label(c,"课 间 战 报",405,614,78,T.board);
    c.save();c.translate(817,616);c.rotate(-.125);
    c.strokeStyle=T.alarm;c.lineWidth=7;c.strokeRect(-157,-62,314,124);
    c.lineWidth=2;c.strokeRect(-146,-51,292,102);
    label(c,world.state.winner,0,0,56,T.alarm,276);
    c.restore();
  }
  return {board,note,notebook,action,menuBoard,slot,shelf,cooldown,clock,report};
};
