module.exports = function createCanvas(C,theme) {
  const T=theme.colors;
  const {enemyLife,ink,paper,blue,gold}=C.visual.v17Scene?
    {enemyLife:T.alarm,ink:T.ink,paper:T.chalk,blue:T.navy,gold:T.bell}:
    {enemyLife:"#ff3c48",ink:"#162943",paper:"#fff9e6",blue:"#397cf2",gold:"#ffd047"};
  function paint(c,color,line) {
    c.fillStyle=color;
    c.fill();
    if (line) { c.lineWidth=line; c.strokeStyle=ink; c.stroke(); }
  }
  function box(c,x,y,w,h,color,r=0,line=0) {
    if (!r) {
      c.fillStyle=color;
      c.fillRect(x,y,w,h);
      return;
    }
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);
    c.arcTo(x,y,x+w,y,r);
    c.closePath();
    paint(c,color,line);
  }
  function dot(c,x,y,r,color,line=0) {
    c.beginPath();
    c.arc(x,y,r,0,Math.PI*2);
    paint(c,color,line);
  }
  function label(c,t,x,y,size,color=ink,width=1020) {
    c.font="bold "+size+"px "+(C.visual.v17Hud?theme.font:"sans-serif");
    c.textAlign="center";
    c.textBaseline="middle";
    c.fillStyle=color;
    c.fillText(String(t),x,y,width);
  }
  // 仅映射显示位置，出兵和射程仍使用原始对战坐标。
  function fieldY(y) {
    return 274+(y-C.towerY[1])*1202/(C.towerY[0]-C.towerY[1]);
  }
  function facet(c,color,points) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath();
    paint(c,color);
  }

  return {theme,enemyLife,ink,paper,blue,gold,paint,box,dot,label,fieldY,facet};
};
