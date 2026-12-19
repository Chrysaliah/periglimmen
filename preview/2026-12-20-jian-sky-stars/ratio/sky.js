/* 笺：上面一片天，下面一张纸
   天光按小时连续变；星按这一天的月亮位置落，同一天落在一小片，换一天挪一段。
   星是天空的一部分：只有「同类轻闪」会亮，其余时候没有光晕、没有呼吸。 */
(function(){
'use strict';

var P=new URLSearchParams(location.search);
var STILL=P.get('still')==='1';
var DEMO=P.get('demo')==='1';
var START=parseFloat(P.get('h')||'22.66');
if(!isFinite(START)) START=22.66;

var W=390,H=(window.SKY_H||300),SW=390,SH=844;
var DPR=Math.max(1,Math.min(3,window.devicePixelRatio||2));

/* ---------- 真实亮星：赤经（时）、赤纬（度）、星等 ---------- */
var CAT=[
 [6.7525,-16.716,-1.46],[6.3992,-52.696,-0.74],[14.2610,19.182,-0.05],
 [18.6156,38.784,0.03],[5.2782,45.998,0.08],[5.2423,-8.202,0.13],
 [7.6550,5.225,0.34],[5.9195,7.407,0.50],[1.6286,-57.237,0.46],
 [14.0637,-60.373,0.61],[19.8464,8.868,0.77],[4.5987,16.509,0.85],
 [16.4901,-26.432,1.09],[13.4199,-11.161,0.97],[7.7553,28.026,1.14],
 [22.9608,-29.622,1.16],[20.6905,45.280,1.25],[12.7953,-59.689,1.25],
 [10.1395,11.967,1.35],[6.9770,-28.972,1.50],[7.5767,31.888,1.58],
 [17.5601,-37.104,1.62],[5.4189,6.350,1.64],[5.4382,28.608,1.65],
 [5.6036,-1.202,1.69],[22.1372,-46.961,1.74],[5.6793,-1.943,1.77],
 [12.9004,55.960,1.77],[11.0621,61.751,1.79],[3.4054,49.861,1.79],
 [7.1399,-26.393,1.83],[17.6221,-42.998,1.84],[18.4029,-34.385,1.85],
 [8.3752,-59.510,1.86],[13.7923,49.313,1.86],[5.9921,44.947,1.90],
 [6.6285,16.399,1.93],[20.4275,-56.735,1.94],[6.3783,-17.956,1.98],
 [9.4596,-8.659,1.98],[2.1195,23.462,2.00],[0.7264,-17.987,2.02],
 [18.9211,-26.297,2.05],[14.1114,-36.370,2.06],[0.1398,29.090,2.06],
 [1.1622,35.621,2.06],[5.7959,-9.670,2.07],[17.5822,12.560,2.08],
 [3.1361,40.956,2.12],[11.8177,14.572,2.13],[2.0650,42.330,2.10],
 [5.5334,-0.299,2.23],[13.3987,54.925,2.23],[20.3705,40.257,2.23],
 [0.6751,56.537,2.24],[0.1529,59.150,2.28],[11.0307,56.383,2.37],
 [14.7498,27.074,2.37],[21.7364,9.875,2.39],[23.0629,28.083,2.42],
 [17.1729,-15.725,2.43],[11.8972,53.695,2.44],[21.3096,62.586,2.45],
 [23.0794,15.205,2.49],[3.0385,4.090,2.54],[16.2390,-3.694,2.56],
 [15.7378,6.426,2.63],[1.9107,20.808,2.64],[1.4303,60.235,2.68],
 [19.7709,10.613,2.72],[14.8479,-16.042,2.75],[17.7243,4.567,2.77],
 [16.5037,31.603,2.78],[4.1979,-6.838,2.79],[12.2525,-58.749,2.79],
 [5.1308,-5.086,2.79],[16.6881,31.603,2.81],[0.2205,15.184,2.83],
 [13.0363,-6.0,2.90],[4.9193,-8.820,3.00],[5.7959,-9.670,3.02],
 [2.3224,-2.978,3.04],[17.2441,14.390,3.48],[12.5194,-57.113,1.63],
 [14.6600,-60.834,0.01],[6.7525,-16.716,-1.44]
];

/* 天底的一层暗星：把天撑起来，不抢写下的星 */
var DUST=(function(){
  var s=20261220,out=[];
  function rnd(){s=(s*1664525+1013904223)>>>0;return s/4294967296;}
  for(var i=0;i<300;i++){
    var a=.07+rnd()*.15;
    if(i%37===0)a+=.10;
    out.push({x:rnd()*W,y:rnd()*H,r:.34+rnd()*.42,a:a});
  }
  return out;
})();

/* ---------- 月亮：决定这一天的星区 ---------- */
function jd(dt){
  var y=dt.getUTCFullYear(),m=dt.getUTCMonth()+1,d=dt.getUTCDate()+
        (dt.getUTCHours()+dt.getUTCMinutes()/60)/24;
  if(m<=2){y-=1;m+=12;}
  var A=Math.floor(y/100),B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5;
}
function moonRaDec(dt){
  var T=(jd(dt)-2451545)/36525,d2r=Math.PI/180;
  var Lp=(218.3164477+481267.88123421*T)%360;
  var D=(297.8501921+445267.1114034*T)%360;
  var M=(357.5291092+35999.0502909*T)%360;
  var Mp=(134.9633964+477198.8675055*T)%360;
  var F=(93.2720950+483202.0175233*T)%360;
  var lon=Lp+6.289*Math.sin(Mp*d2r)+1.274*Math.sin((2*D-Mp)*d2r)+
          0.658*Math.sin(2*D*d2r)+0.214*Math.sin(2*Mp*d2r)-
          0.186*Math.sin(M*d2r)-0.114*Math.sin(2*F*d2r);
  var lat=5.128*Math.sin(F*d2r)+0.281*Math.sin((Mp+F)*d2r)+
          0.278*Math.sin((Mp-F)*d2r)+0.173*Math.sin((2*D-F)*d2r);
  var eps=(23.439291-0.0130042*T)*d2r;
  var l=lon*d2r,b=lat*d2r;
  var ra=Math.atan2(Math.sin(l)*Math.cos(eps)-Math.tan(b)*Math.sin(eps),Math.cos(l));
  var dec=Math.asin(Math.sin(b)*Math.cos(eps)+Math.cos(b)*Math.sin(eps)*Math.sin(l));
  return {ra:(ra/d2r/15+24)%24,dec:dec/d2r};
}

/* 天窗：整条赤道带（24h），以 8h 为左端。所有日期都在里面，星不会丢 */
var RA0=8.0;
function dayPoint(y,m,d){
  var md=moonRaDec(new Date(Date.UTC(y,m-1,d,13,0,0)));
  return {x:((md.ra-RA0+24)%24)/24*W,y:(60-md.dec)/120*H,ra:md.ra,dec:md.dec};
}

/* ---------- 纸上的三段 ---------- */
var PAGE=[
 {tm:'07:40',tag:'',text:'醒得早，窗上有一层薄薄的雾。烧水的时候，听见楼下有人在扫地，一下，一下。',mood:'平静',type:'text'},
 {tm:'12:05',tag:'照片',text:'中午煮了面，坐在窗边吃。太阳照到桌角，筷子影子挪了一小截。',mood:'高兴',type:'photo'},
 {tm:'18:20',tag:'',text:'风起来了。阳台的衬衫一直晃，像有人在门外轻轻敲。',mood:'想念',type:'text'}
];
var TODAY={y:2026,m:12,d:20};

/* ---------- 星：一天一簇 ---------- */
var MOODS=['平静','高兴','低落','想念'];
var TYPES=['text','sticker','photo'];
var days=[];   // {key, n, stars:[{dx,dy,type,mood,tm,tag}]}
var stars=[];  // 展开的星 {x,y,r,a,type,mood,day,fall}
var rafPending=false, lastDraw=0, blink=null;

function typeStars(type){
  if(type==='photo') return [[-1.5,.85],[1.5,.85],[0,-1.35]];
  if(type==='sticker') return [[-1.35,-.35],[1.35,.35]];
  return [[0,0]];
}
function hash3(a,b,c){
  var s=(a*372+b*31+c*7)%233280;
  s=(s*9301+49297)%233280;
  return s/233280;
}
function addDay(y,m,d,list,fade){
  var p=dayPoint(y,m,d);
  /* 一天一小片：中心略有偏移，星区不会排成一条机械的线 */
  p.x+=(hash3(y,m,d)-.5)*8;
  p.y+=(hash3(m,d,y)-.5)*6;
  var n=list.length,cap=(n<=4?1:Math.max(.60,Math.pow(4/n,.42)))*(fade==null?1:fade);
  var key=y+'-'+m+'-'+d;
  var day={key:key,n:n,cap:cap,x:p.x,y:p.y,list:list};
  days.push(day);
  list.forEach(function(e,i){
    var ang=i*2.399963+(m*3+d)*.72;
    var rad=i===0?0:Math.min(3.8,.92*Math.sqrt(i));
    var cx=p.x+Math.cos(ang)*rad,cy=p.y+Math.sin(ang)*rad*.85;
    typeStars(e.type).forEach(function(o,k){
      var st={
        x:cx+o[0],y:cy+o[1],
        r:e.type==='text'?.88:.74,
        a:cap*(i===0?1:.94),
        mood:e.mood,type:e.type,day:day,fall:null
      };
      day.stars=day.stars||[]; day.stars.push(st);
      stars.push(st);
    });
  });
  return day;
}

/* 这个月以前的星：远一点、淡一点，但不删 */
function seed(){
  days=[]; stars=[];
  /* 往前三个月：越旧越淡一点，但不删 */
  for(var i=0;i<89;i++){
    var dt=new Date(Date.UTC(2026,8,22+i));
    var y=dt.getUTCFullYear(),m=dt.getUTCMonth()+1,d=dt.getUTCDate();
    var age=89-i;
    var fade=age>60?.60:age>30?.70:age>14?.82:.92;
    var n=1+(((d*5)+m)%3),list=[];
    for(var j=0;j<n;j++){
      list.push({mood:MOODS[(d*2+j)%4],type:TYPES[(d+j)%3],tm:'',tag:''});
    }
    addDay(y,m,d,list,fade);
  }
  var today=addDay(TODAY.y,TODAY.m,TODAY.d,PAGE.map(function(e){
    return {mood:e.mood,type:e.type,tm:e.tm,tag:e.tag};
  }),1);
  return today;
}
var todayDay=seed();

/* ---------- 天光 ---------- */
var SKY=[
 [0,   [10,13,21],[16,18,24],[29,28,29]],
 [4.6, [12,16,24],[20,22,28],[33,32,33]],
 [5.6, [36,48,64],[70,76,82],[118,110,102]],
 [6.6, [100,124,146],[166,166,158],[210,194,176]],
 [8.2, [150,174,192],[196,208,210],[221,221,213]],
 [12,  [166,188,204],[204,212,212],[227,225,215]],
 [16,  [168,186,198],[206,208,200],[229,219,203]],
 [17.3,[150,144,142],[204,178,152],[227,191,151]],
 [18.1,[98,86,98],[158,124,112],[207,161,119]],
 [19,  [54,48,58],[104,82,74],[155,115,85]],
 [20.2,[26,27,34],[46,42,44],[71,59,51]],
 [21.5,[15,18,26],[25,26,32],[44,40,40]],
 [23.5,[11,14,21],[17,19,25],[32,30,31]],
 [24,  [10,13,21],[16,18,24],[29,28,29]]
];
function mix(a,b,k){return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];}
function smooth(k){return k*k*(3-2*k);}
function skyAt(h){
  var i=0; while(i<SKY.length-2&&h>SKY[i+1][0]) i++;
  var A=SKY[i],B=SKY[i+1];
  var k=smooth(Math.max(0,Math.min(1,(h-A[0])/Math.max(.001,B[0]-A[0]))));
  return {top:mix(A[1],B[1],k),mid:mix(A[2],B[2],k),bot:mix(A[3],B[3],k)};
}
/* 星在白天不藏，只是很淡：正午约六个点，入夜才满 */
function starVis(h){
  if(h<4.6) return 1;
  if(h<6.4) return 1-.94*smooth((h-4.6)/1.8);
  if(h<16.6) return .06;
  if(h<18.4) return .06+.22*smooth((h-16.6)/1.8);
  if(h<19.6) return .28+.72*smooth((h-18.4)/1.2);
  return 1;
}

/* ---------- 画 ---------- */
var cvs=document.getElementById('sky'),ctx=cvs.getContext('2d');
cvs.width=W*DPR;cvs.height=H*DPR;
ctx.setTransform(DPR,0,0,DPR,0,0);

var time=START, playing=false;

function draw(now){
  var pal=skyAt(time),vis=starVis(time);
  var night=Math.max(0,Math.min(1,(vis-.06)/.22));
  var sc=mix([57,63,74],[247,241,224],smooth(night));

  var g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,rgb(pal.top));
  g.addColorStop(.62,rgb(pal.mid));
  g.addColorStop(1,rgb(pal.bot));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

  /* 暗星 */
  for(var d0=0;d0<DUST.length;d0++){
    var du=DUST[d0];
    drawAt(du.x,du.y,du.r,du.a*vis*.9,sc);
  }

  /* 背景的星：位置是真的，光很轻 */
  for(var i=0;i<CAT.length;i++){
    var s=CAT[i],mag=s[2];
    if(mag>3.1) continue;
    var x=((s[0]-RA0+24)%24)/24*W,y=(60-s[1])/120*H;
    if(y<-2||y>H+2) continue;
    var r=mag<1?1.05:mag<2?.84:.66;
    var a=(mag<1?.82:mag<2?.66:.46)*vis*.72;
    drawAt(x,y,r,a,sc);
    if(x<3) drawAt(x+W,y,r,a,sc);
    if(x>W-3) drawAt(x-W,y,r,a,sc);
  }

  /* 写下的星 */
  for(var j=0;j<stars.length;j++){
    var st=stars[j];
    var a2=st.a*vis;
    var r2=st.r;
    if(blink&&st.mood===blink.mood){
      var u=(now-blink.start)/blink.dur;
      if(u>=0&&u<=1){
        var p=Math.max(0,Math.sin(u*Math.PI*4));
        if(p>0){a2=Math.min(1,a2*(1+.55*p));r2=st.r*(1+.22*p);}
      }
    }
    var yy=st.y;
    if(st.fall){
      var f=(now-st.fall.t)/st.fall.dur;
      if(f<0)continue;
      if(f<1){ yy=st.y-16*(1-f*f*(3-2*f)); a2*=Math.min(1,f*1.7); }
      else st.fall=null;
    }
    drawAt(st.x,yy,r2,Math.min(1,a2),sc);
    if(st.x<3) drawAt(st.x+W,yy,r2,Math.min(1,a2),sc);
    if(st.x>W-3) drawAt(st.x-W,yy,r2,Math.min(1,a2),sc);
  }
  lastDraw=now;
}
function drawAt(x,y,r,a,c){
  if(a<=.003)return;
  ctx.beginPath();
  ctx.arc(x,y,Math.max(.45,r),0,6.2832);
  ctx.fillStyle='rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a.toFixed(3)+')';
  ctx.fill();
}
function rgb(c){return 'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')';}

function need(){
  if(rafPending)return;
  rafPending=true;
  requestAnimationFrame(function(t){
    rafPending=false;
    draw(t);
    if(blink&&t-blink.start>blink.dur) blink=null;
    if(blink||playing||falling) need();
  });
}
var falling=false,lastMood='平静';

/* ---------- 纸上的心情行 ---------- */
var moodEls=[].slice.call(document.querySelectorAll('.moods b'));
moodEls.forEach(function(b){
  b.addEventListener('click',function(){
    moodEls.forEach(function(x){x.classList.toggle('on',x===b);});
    if(!DEMO)return;
    blink={mood:b.getAttribute('data-m'),start:performance.now(),dur:1250};
    need();
  });
});

/* ---------- 演示 ---------- */
function setTime(h,instant){
  time=Math.max(0,Math.min(24,h));
  var c=document.getElementById('clock');
  if(c)c.textContent=hhmm(time);
  var qs=[].slice.call(document.querySelectorAll('.qs b'));
  qs.forEach(function(b){
    var th=parseFloat(b.getAttribute('data-h'));
    b.classList.toggle('on',!instant&&Math.abs(th-time)<.06);
  });
  draw(performance.now());
}
function hhmm(h){
  var hh=Math.floor(h)%24,mm=Math.round((h%1)*60);
  if(mm===60){hh=(hh+1)%24;mm=0;}
  return (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;
}
function animateTime(to,ms){
  var from=time,t0=performance.now();
  playing=true;
  (function step(t){
    var k=Math.min(1,(t-t0)/ms);
    time=from+(to-from)*smooth(k);
    var c=document.getElementById('clock');
    if(c)c.textContent=hhmm(time);
    var sl0=document.getElementById('time');
    if(sl0)sl0.value=String(time);
    draw(t);
    if(k<1)requestAnimationFrame(step);
    else{playing=false;setTime(to,false);}
  })(t0);
}
function addStar(){
  var idx=todayDay.list.length;
  var e={mood:MOODS[idx%4],type:TYPES[idx%3],tm:'',tag:''};
  var n=idx+1,cap=n<=4?1:Math.max(.60,Math.pow(4/n,.42));
  var ang=idx*2.399963+(TODAY.m*3+TODAY.d)*.72;
  var rad=idx===0?0:Math.min(3.8,.92*Math.sqrt(idx));
  var cx=todayDay.x+Math.cos(ang)*rad,cy=todayDay.y+Math.sin(ang)*rad*.85;
  var born=performance.now();
  typeStars(e.type).forEach(function(o){
    var st={x:cx+o[0],y:cy+o[1],r:e.type==='text'?.88:.74,a:cap,
            mood:e.mood,type:e.type,day:todayDay,
            fall:{t:born,dur:620}};
    todayDay.stars.push(st);stars.push(st);
  });
  todayDay.list.push(e);todayDay.n++;
  todayDay.cap=cap;lastMood=e.mood;
  falling=true;setTimeout(function(){falling=false;},700);
  var note=document.getElementById('note');
  if(note)note.textContent='刚落下：'+(e.type==='photo'?'一张照片':e.type==='sticker'?'一张贴纸':'一段字');
  need();
}

if(DEMO){
  document.body.classList.add('demo');
  var sl=document.getElementById('time');
  if(sl){
    sl.value=String(START);
    sl.addEventListener('input',function(){ setTime(parseFloat(sl.value),true); });
    sl.addEventListener('change',function(){ setTime(parseFloat(sl.value),false); });
  }
  [].slice.call(document.querySelectorAll('.qs b')).forEach(function(b){
    b.addEventListener('click',function(){ animateTime(parseFloat(b.getAttribute('data-h')),900); });
  });
  var add=document.getElementById('add'),play=document.getElementById('play');
  if(add)add.addEventListener('click',function(){ addStar(); });
  if(play)play.addEventListener('click',function(){
    if(playing)return;
    setTime(9.33,true);
    setTimeout(function(){animateTime(18.1,1700);},650);
    setTimeout(function(){addStar();},2550);
    setTimeout(function(){animateTime(22.66,1200);},3150);
    setTimeout(function(){blink={mood:lastMood,start:performance.now(),dur:1250};need();},4550);
  });
  setTime(START,false);
  need();

  /* 窄屏时把整块等比缩小，390 的排版不变 */
  function fit(){
    var wrap=document.querySelector('.wrap'),stage=document.querySelector('.stage'),
        sc=stage.querySelector('.screen');
    var vw=window.innerWidth,vh=window.innerHeight;
    var s=vw>700?1:Math.min((vw-16)/390,(vh-250)/844);
    s=Math.max(.56,Math.min(1,s));
    sc.style.transform='scale('+s+')';
    stage.style.height=(844*s)+'px';
    if(wrap)wrap.style.paddingTop=(s<1?12:22)+'px';
  }
  fit();window.addEventListener('resize',fit);
}else{
  document.body.classList.add('still');
  setTime(START,true);
  if(document.fonts&&document.fonts.ready){
    document.fonts.ready.then(function(){setTime(START,true);});
  }
  setTimeout(function(){setTime(START,true);},300);
}
})();
