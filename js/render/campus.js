module.exports=function createCampus({art,theme}) {
  const {box,dot,label,fieldY}=art;
  const {colors:T,poly,line,oval,shadow,chalk,random}=theme;
  const R=(c,x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
  function windowBay(c,x,y,curtain){
    R(c,x+7,y+8,157,110,T.shadow);
    R(c,x,y,157,108,T.oak);
    R(c,x+5,y+5,147,97,T.deep);
    for(let j=0;j<3;j++){
      const a=x+10+47*j;
      R(c,a,y+9,43,87,T.glass);
      R(c,a,y+9,43,22,T.sky);
      poly(c,T.faint,a,y+32,a+41,y+32,a+2,y+74);
      R(c,a,y+66,43,3,T.steel);
      if(curtain && j!==1) poly(c,T.mint,a,y+9,a+43,y+9,a+19,y+63,a+30,y+94,a,y+94);
    }
    R(c,x-6,y+104,170,12,T.paper);
    R(c,x-6,y+116,170,7,T.wood);
  }
  function building(c,home){
    const top=home?1378:0;
    R(c,0,top,1080,366,T.tan);
    R(c,0,top+36,1080,263,T.paper);
    R(c,0,top+30,1080,44,T.shadow);
    for(const x of [24,215,700,892]) windowBay(c,x,top+88,home);
    for(const x of [0,192,370,680,862,1054]){
      R(c,x,top+34,32,273,T.stone);
      R(c,x,top+34,8,273,T.milk);
      R(c,x+27,top+34,14,273,T.shadow);
    }
    for(let i=0;i<4;i++){
      R(c,0,top+289+i*20,1080,20,T.stone);
      R(c,0,top+289+i*20,1080,5,T.chalk);
      R(c,0,top+301+i*20,1080,8,T.shadow);
    }
    R(c,0,top,1080,30,T.oak);
    R(c,0,top+8,1080,10,T.sun);
    for(let x=0;x<1080;x+=48) R(c,x,top,4,26,T.shadow);
  }
  function bleachers(c,mirror){
    c.save();
    if(mirror){c.translate(1080,0);c.scale(-1,1)}
    R(c,0,490,96,765,T.stone);
    for(let i=0;i<8;i++){
      const y=515+i*88;
      R(c,0,y+9,78,62,T.oak);
      R(c,0,y,78,53,T.wood);
      R(c,0,y,78,5,T.tan);
      R(c,0,y+26,78,3,T.oak);
      dot(c,65,y+12,3,T.ink);
      dot(c,65,y+40,3,T.ink);
    }
    for(let i=0;i<8;i++){
      const y=505+104*i;
      line(c,T.shadow,8,78,y,115,y+37);
      line(c,T.deep,8,78,y,91,y-22);
    }
    R(c,86,480,9,740,T.deep);
    R(c,86,480,3,740,T.chalk);
    c.restore();
  }
  function tree(c,x,y,size,rng){
    c.save();c.translate(x,y);c.scale(size,size);
    oval(c,47,56,92,73,T.shadow);
    for(let i=0;i<28;i++){
      const a=i*2.4,r=80*rng(),px=Math.cos(a)*r,py=Math.sin(a)*r;
      const k=21+rng()*23;
      oval(c,px,py,k,k*.83,T.pine);
      oval(c,px-4,py-7,k*.93,k*.78,T.leaf);
      oval(c,px-10,py-13,k*.72,k*.46,i%4?T.grass:T.lime);
    }
    c.restore();
  }
  function books(c,x,y,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=0;i<2;i++){
      R(c,5,8,61,46,T.shadow);
      R(c,0,0,61,46,i?T.board:T.brick);
      R(c,3,37,55,6,T.chalk);
      R(c,5,0,4,36,T.tan);
      R(c,16,7,32,15,T.paper);
      c.translate(6,-9);c.rotate(.24);
    }
    c.restore();
  }
  function field(c){
    const rng=random(1701);
    R(c,0,0,1080,1920,T.stone);
    const mid=fieldY(960);
    for(let y=366;y<1380;y+=57){
      R(c,0,y,1080,2,T.shadow);
      for(let x=-70+(y%2)*79;x<1080;x+=158)R(c,x,y,2,57,T.shadow);
    }
    for(const x of [0,970]){
      R(c,x,420,110,945,T.turf);
      R(c,x,432,106,908,T.grass);
    }
    // 直道两端延伸至门厅前场，边沿可见弯道切线。
    R(c,108,492,864,806,T.clay);
    R(c,115,500,850,786,T.track);
    for(const x of [118,241,541,841])R(c,x,499,37,786,T.light);
    for(const x of [119,240,540,840,957]) {
      chalk(c,x-3,498,6,790);
      for(let y=524;y<1280;y+=83)R(c,x-4,y,9,4,T.track);
    }
    for(const y of [533,1235]){
      chalk(c,114,y,850,5);
      chalk(c,114,y+16,850,3);
    }
    chalk(c,110,mid-5,860,9);
    for(const x of [178,390,690,902]){
      for(let dy=-1;dy<=1;dy+=2) {
        const y=mid+dy*94;
        line(c,T.faint,7,x-29,y-dy*18,x,y+dy*5,x+29,y-dy*18);
      }
    }
    for(let i=0;i<3;i++){
      const x=390+i*300;
      label(c,String(i+1),x,590,58,T.chalk);
      label(c,String(i+1),x,1191,58,T.chalk);
    }
    building(c,false);
    building(c,true);
    bleachers(c,false);bleachers(c,true);
    // 器材区：收纳筐、篮球、散落的绳梯。
    for(const x of [136,833]){
      R(c,x+10,399,100,61,T.shadow);
      R(c,x,390,100,61,T.oak);
      R(c,x+6,395,88,47,T.deep);
      for(let i=0;i<3;i++){
        const dx=x+21+i*29;
        dot(c,dx,410+i%2*7,16,T.track,2);
        line(c,T.ink,2,dx-12,407,dx+12,415);
      }
      R(c,x,428,100,19,T.wood);
    }
    books(c,118,1323,-.18);books(c,880,1315,.2);
    for(const x of [110,932]){
      line(c,T.shadow,8,x,523,x+120,643);
      line(c,T.slate,8,x,515,x,342);
      line(c,T.chalk,3,x-3,515,x-3,342);
      dot(c,x,342,8,T.bell);
      poly(c,x===110?T.brick:T.navy,x,352,x+90,364,x+65,380,x+86,404,x,395);
    }
    // 斜阳穿过走廊和看台；纹理使用固定种子，不消耗对局随机数。
    for(const y of [358,1309])poly(c,T.shadow,0,y,1080,y,1080,y+24,106,y+84);
    for(const y of [511,1151])poly(c,T.light,100,y,421,y,965,y+136,965,y+228);
    for(let i=0;i<11500;i++){
      R(c,rng()*1080,rng()*1920,1+rng()*4,1+rng()*2,i%3?T.shadow:T.faint);
    }
    for(const [x,y,k] of [[12,283,1.38],[1027,308,1.12],[1072,402,.76],[8,1266,1.1],[1080,1346,1.48],[9,1518,1.32],[1057,1546,.9]])tree(c,x,y,k,rng);
    for(let i=0;i<80;i++){
      const x=rng()*1080, y=412+rng()*924;
      if(x>170 && x<910)continue;
      poly(c,i%3?T.bell:T.tan,x,y,x+13,y+5,x+21,y+1,x+12,y+10);
    }
  }
  return {field};
};
