// 黄昏操场。光照从左上落下，所有坐标均为 1080 × 1920 设计坐标。
module.exports=function createTheme(){
  const colors={
    paper:"#e9d9bd",stone:"#d9c39f",track:"#c4684c",clay:"#ad563e",
    grass:"#7fa06b",turf:"#6d8d5b",chalk:"#f3ead6",board:"#254438",deep:"#1c352c",
    navy:"#2d4d7c",shirt:"#f0e9d8",brick:"#a45036",uniform:"#3c3b38",
    bell:"#f0be55",alarm:"#c84632",ink:"#2c2a26",shadow:"rgba(60,42,28,.22)",
    wood:"#ad6b42",oak:"#79472f",tan:"#d59c62",sun:"#ffe2a0",tile:"#8a5341",
    pine:"#345c45",leaf:"#537647",lime:"#b2b95d",glass:"#467178",sky:"#a9c7b8",
    slate:"#485456",steel:"#9aa89e",skin:"#fac78c",hair:"#372d2a",shine:"#735043",
    blue:"#487eac",ice:"#9cd4d6",red:"#842e22",milk:"#fff4d6",faint:"rgba(255,239,191,.3)",
    shade:"rgba(55,33,28,.52)",lines:"rgba(62,102,126,.30)",light:"rgba(255,205,109,.16)",
    dust:"rgba(255,246,197,.78)",pencil:"#685539",mint:"#8fc69a",rose:"#df8769"
  };
  const widths={fine:1.5,medium:2.5,heavy:4};
  const font='"KaiTi","STKaiti","Kaiti SC","FangSong","Microsoft YaHei",sans-serif';
  function poly(c,color,...points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function line(c,color,w,...points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineWidth=w;c.strokeStyle=color;c.stroke();
  }
  function oval(c,x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry);c.beginPath();c.arc(0,0,1,0,Math.PI*2);
    c.fillStyle=color;c.fill();c.restore();
  }
  function shadow(c,x,y,rx,ry){oval(c,x+rx*.27,y+ry*.52,rx,ry,colors.shadow)}
  function chalk(c,x,y,w,h){
    c.save();
    c.fillStyle=colors.chalk;
    for(let i=0;i<4;i++){
      c.globalAlpha=i===0?.73:.22;
      c.fillRect(x+i*2,y+i*h*.24,w-i*4,i===0?h:h*.4);
    }
    c.restore();
  }
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  return {colors,widths,font,poly,line,oval,shadow,chalk,random};
};
