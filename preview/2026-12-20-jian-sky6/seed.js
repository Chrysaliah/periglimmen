/* 演示本的样例数据：只在首次打开（或跨天）时灌一次。
   所有键都显式带 demo. 前缀；正式记录一个都不碰。
   数据跟着打开的当天走：笺 92 天、脉 92 天、刻约每周 3-4 条、贝每天 1-3 笔、习惯常驻+临时。
   由 tools/build-demo.py 复制到 preview/demo/demo-seed.js。 */
(function(){
  'use strict';

  var P='demo.';
  var META=P+'meta.v1';
  var DAYS=92;                 /* 含今天，往前共 92 天 */

  function pad(n){ return (n<10?'0':'')+n; }
  function ds(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function md(d){ return pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function hm(m){
    m=Math.max(0,Math.min(1439,Math.round(m)));
    return pad(Math.floor(m/60))+':'+pad(m%60);
  }
  function rnd(seed){
    var x=Math.sin(seed*12.9898+seed*0.7317)*43758.5453;
    return x-Math.floor(x);
  }
  function pick(a,seed){ return a[Math.floor(rnd(seed)*a.length)%a.length]; }
  function has(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }

  var TODAY=new Date();
  TODAY.setHours(0,0,0,0);
  var END=ds(TODAY);

  /* 同一天再次打开不重灌；跨天则整套换新，保证“今天”永远有内容 */
  try{
    var raw=localStorage.getItem(META);
    if(raw){
      var m=JSON.parse(raw);
      if(m && m.v===1 && m.end===END) return;
    }
  }catch(e){}

  /* 先清掉旧的 demo. 键（只清 demo.，不碰真实记录） */
  try{
    var del=[];
    for(var i=0;i<localStorage.length;i++){
      var k=localStorage.key(i);
      if(k && k.indexOf(P)===0) del.push(k);
    }
    for(var j=0;j<del.length;j++) localStorage.removeItem(del[j]);
  }catch(e){}

  function dayAt(off){
    var d=new Date(TODAY);
    d.setDate(d.getDate()-off);
    return d;
  }

  /* ---------- 笺：92 天，每天 1-3 段 ---------- */
  var DIARY=[
    ["把夏天的衣服收进箱子，翻出那件灰毛衣。袖口有点起球，穿着还是舒服。","楼下桂花开了，风一过整条路都是甜的。"],
    ["早上醒得早，天还没亮透。煮了粥，坐在窗边听楼下的扫地声。"],
    ["方案改到第三版，忽然觉得第一版才是对的。绕了一圈，也不算白走。"],
    ["下班绕远路去买了栗子。纸袋烫手，走到家门口已经吃掉一半。"],
    ["开会时被打断三次，回来把要说的话写在纸上，下次慢一点。"],
    ["雨下了一整天。没带伞，借了同事的，伞柄上有一圈旧胶布。"],
    ["妈妈打电话来问国庆回不回去。我说再看，她停了一下，说好。"],
    ["把桌面清空，只留一杯水和一支笔。心里也跟着空出来一块。"],
    ["同事离职，大家一起吃了饭。散场时有人说以后常联系，都知道大概率不会。"],
    ["赶完最后一版，关电脑的时候天已经黑透。楼下便利店的灯很亮。"],
    ["收拾行李，还是带了两本书。明知道看不完。"],
    ["在火车上，窗外的田一块一块往后退。旁边的小孩一直问到了没有。","到站时下雨，空气里有潮湿的木头味。"],
    ["在老街上走了很久，买了一只很土的杯子。店主说他自己做的。"],
    ["山里的雾散得慢，等到十点才看见对面的山脊。值得。"],
    ["吃了很多，走了很多路。晚上倒在床上，脚有点胀。"],
    ["返程。车站人很多，泡面的味道混在一起。忽然想快点回到自己的桌子前。"],
    ["在家睡了一整天，醒来天已经暗了。有点浪费，但身体说需要。"],
    ["把照片导出来，删掉一半。留下的都是没摆好的那几张。"],
    ["节后第一天，办公室像被抽空。大家说话都轻。"],
    ["开始记每天花多少钱。第一笔是早上的豆浆，三块。"],
    ["新项目启动，事情多得像一地的线头。先挑最粗的那根。"],
    ["晚上去跑了二十分钟，膝盖有点疼。慢慢来吧。"],
    ["朋友来家里吃饭，做了三个菜，咸了一个。他说正好下饭。"],
    ["把阳台的花浇了一遍，发现有一盆已经枯了。之前没注意。"],
    ["降温了，找出厚被子。晒过之后有太阳的味道。"],
    ["写了一整天，删掉的字比留下的多。但留下的是对的。"],
    ["在地铁上看见一个人抱着很大一束花，站得很小心。"],
    ["喉咙开始疼，喝了很热的水。可能是昨天穿少了。"],
    ["感冒，请假在家。窗帘没拉开，睡睡醒醒，做了很多零碎的梦。"],
    ["好了一点，煮了面。第一次觉得清汤面也这么好吃。"],
    ["把拖了很久的报销单填了。十分钟的事，拖了三个星期。"],
    ["收到一封很长的邮件，读完不知道该怎么回。先放着。"],
    ["傍晚出去走了走，天边是很淡的粉色。很多人停下来拍照。"],
    ["和很久没联系的同学聊了几句。他说他也这样，我就放心了一点。"],
    ["加班到九点，回家路上买了烤红薯。手暖了，心也暖了一点。"],
    ["把书架重新排了一遍，按颜色。看起来舒服，找起来麻烦。"],
    ["什么都没做的一天。看了两部旧电影，哭了其中一部。"],
    ["接到一个临时需求，心里有点烦。深呼吸，先问清楚再动手。"],
    ["事情做完得比想象中快。原来最耗人的是开始之前的那段。"],
    ["早上去菜市场，买了新鲜的青菜和豆腐。老板多送了两根葱。"],
    ["把冬天的鞋拿出来擦了一遍。有一双鞋底磨得很薄了，还舍不得扔。"],
    ["月底，把这一个月的账看了一遍。花得比想的多，但没有乱花。"],
    ["十一月的第一天，给自己换了床单。晚上睡得很好。"],
    ["开会时提了一个想法，没人接。过了一会儿，另一个人说了几乎一样的话。"],
    ["有点低落，说不上为什么。早点睡吧。"],
    ["早上出门看见银杏黄了一半。去年好像没注意到。"],
    ["把手头的事列了个清单，划掉一项就少一点重量。"],
    ["晚饭后和爸爸视频，他给我看院子里新种的菜。镜头一直晃。"],
    ["立冬。包了饺子，馅有点淡，蘸醋刚好。"],
    ["一个人去看展，走到最后脚酸。喜欢一幅很小的画，站了很久。"],
    ["又降温。把围巾找出来，口袋里还有去年的一张电影票。"],
    ["工作推进得慢，但总算在动。晚上奖励自己一杯热可可。"],
    ["没有买东西。把购物车清空，忽然觉得轻松。"],
    ["同事说我最近话少了。我说可能天冷了。其实只是累。"],
    ["把房间彻底打扫了一遍，扔了两袋东西。留白的地方让人安心。"],
    ["下雨，没出门。煮了一锅汤，喝了两碗。"],
    ["读完一本书，最后几页舍不得翻。合上之后坐了一会儿。"],
    ["去修了自行车，师傅说还能骑两年。链条上油之后声音好听多了。"],
    ["今天效率很高，把拖了很久的事一次做完。晚上心情很好。"],
    ["降温到零下，窗户上有一层雾。用手指画了一小道，又擦掉了。"],
    ["和邻居在电梯里聊了几句，她说楼下的猫又生了。"],
    ["有点想家，但没有打电话。怕一开口就听出来。"],
    ["加班。回家时路边摊已经收了，只剩一盏灯。"],
    ["小雪。没有雪，只有很冷的风。买了热豆浆捂手。"],
    ["把今年拍的照片挑了几张打印出来，贴在墙上。"],
    ["心情一般，做事也一般。允许自己一般。"],
    ["朋友失恋，陪他坐到很晚。没说什么大道理，只是听着。"],
    ["早上起晚了，没吃早饭。中午吃得很认真。"],
    ["收到一笔稿费，不多。给自己买了一支一直想买的笔。"],
    ["把窗台擦干净，摆了一小盆绿植。房间一下子有了生气。"],
    ["看了一下午的资料，脑子发胀。出去走了一圈，回来继续。"],
    ["十一月的最后一天。把没做完的事留给下个月，不责怪自己。"],
    ["十二月。日历翻到最后一页，心里有点紧。"],
    ["把年度总结的提纲写了。写的时候发现今年也做了不少事。"],
    ["感冒又来了，这次很轻。喝了姜茶，早早睡。"],
    ["下班路上看见有人在路边卖烤梨，买了一个。很甜。"],
    ["提案过了。没有想象中兴奋，只是松了一口气。"],
    ["周末补觉，醒来阳光正好。把被子抱出去晒。"],
    ["大雪。风很大，走路要侧着身。回到家觉得屋子真好。"],
    ["开始整理今年的账。看到一些冲动的支出，笑了一下。"],
    ["和妈妈视频，她说给我寄了腊肠。我说不用，她说已经寄了。"],
    ["今天什么都没写。脑子像一块用旧的海绵。"],
    ["同事请喝奶茶，我点了最热的。冬天喝冰的已经不行了。"],
    ["把项目的收尾清单列出来，一项一项划。快结束了。"],
    ["去看了场电影，散场时外面在下小雨。没有急着走。"],
    ["收拾抽屉，翻出以前的笔记本。字比现在用力。"],
    ["给自己放了个假，什么正事也没做。晚上有点心虚，又觉得值得。"],
    ["收到妈妈寄的腊肠，切了一小段蒸饭。是家里的味道。"],
    ["把明年的计划写了两页，又划掉一半。先做好眼前的事。"],
    ["和朋友吃饭，聊到很晚。回家路上风很冷，但心里是热的。"],
    ["把房间的灯换成暖色的。晚上坐着，觉得整间屋子软下来。"],
    ["今天。把这一阵子的记录翻了一遍。很多当时觉得过不去的事，现在都过去了。","晚上煮了面，加了一个蛋。窗外很安静。"]
  ];

  function timeFor(t,idx,seed){
    var base;
    if(/早上|晨|醒得早|天还没亮/.test(t)) base=7*60+5;
    else if(/中午|午饭|午睡/.test(t)) base=12*60+20;
    else if(/下午|傍晚|下班|回家|路上|散场/.test(t)) base=18*60+10;
    else base=21*60+20;
    base+=Math.floor(rnd(seed)*35);
    if(idx>0) base+=idx*95;
    return base;
  }

  var notes=[], nid=0;
  for(var di=0; di<DIARY.length; di++){
    var off=DIARY.length-1-di;
    var d=dayAt(off);
    var arr=DIARY[di];
    var rows=[];
    for(var ai=0; ai<arr.length; ai++){
      rows.push({m:timeFor(arr[ai],ai,di*13+ai*7+3),v:arr[ai]});
    }
    rows.sort(function(a,b){ return a.m-b.m; });
    for(var ri=0; ri<rows.length; ri++){
      var r=rows[ri];
      notes.push({
        id:'n'+(nid++),
        t:pad(d.getMonth()+1)+'.'+pad(d.getDate())+' '+hm(r.m),
        v:r.v
      });
    }
  }

  try{
    localStorage.setItem(P+'yejian_v3',JSON.stringify({v:3,p:'line',n:notes,s:[]}));
    localStorage.setItem(P+'yejian_paper_v1','line');
  }catch(e){}

  /* ---------- 脉：92 天，每天 2-4 件 ---------- */
  var PAL=['#C9D6BF','#D8C3AC','#B9C4CE','#E3CD9E','#CBBBD0','#D9B6A8','#B6CBC6','#D6D2BC'];
  var MORN=[
    ['晨读',430,500],['慢跑',390,435],['煮粥',420,465],['晒太阳',480,510],
    ['读几页书',440,505],['写晨间日记',405,435],['去楼下买早饭',455,485]
  ];
  var WORK=[
    ['写方案',570,690],['改稿',600,705],['开会',570,645],['做原型',555,690],
    ['整理资料',585,660],['回邮件',570,630],['对需求',600,675]
  ];
  var NOON=[['午饭',720,765],['午睡',780,825],['下楼走一圈',720,750]];
  var AFT=[
    ['写代码',870,1020],['去图书馆',840,960],['买菜',960,1020],['洗衣服',900,960],
    ['见朋友',900,1020],['去医院',870,930],['跑一趟银行',870,930],['做家务',900,990]
  ];
  var EVE=[
    ['散步',1140,1200],['做饭',1080,1140],['看书',1260,1320],['给家里打电话',1200,1245],
    ['收拾屋子',1140,1200],['写点东西',1290,1350],['听会儿歌',1230,1260]
  ];

  function makeBlocks(d,i){
    var out=[], seed=i*23+7, wd=d.getDay();
    function add(pool,salt){
      var p=pick(pool,seed+salt*11);
      for(var q=0;q<out.length;q++) if(out[q].n===p[0]) return;
      out.push({
        s:p[1], e:p[2], n:p[0],
        c:PAL[(i*3+out.length)%PAL.length],
        done:rnd(seed+salt*17+5)>0.18
      });
    }
    if(wd>=1&&wd<=5){
      if(rnd(seed+1)>0.25) add(MORN,1);
      add(WORK,2);
      if(rnd(seed+3)>0.55) add(NOON,3);
      if(rnd(seed+4)>0.18) add(AFT,4);
      if(rnd(seed+5)>0.35) add(EVE,5);
    }else{
      if(rnd(seed+1)>0.35) add(MORN,1);
      if(rnd(seed+3)>0.55) add(NOON,3);
      if(rnd(seed+4)>0.15) add(AFT,4);
      if(rnd(seed+5)>0.15) add(EVE,5);
    }
    if(out.length<2){ add(WORK,8); add(EVE,9); }
    if(out.length>4){
      out.sort(function(a,b){ return a.s-b.s; });
      out=out.slice(out.length-4);
    }
    out.sort(function(a,b){ return a.s-b.s; });
    return out;
  }

  var mai={};
  for(var mi=0; mi<DAYS; mi++){
    var mday=dayAt(mi);
    var bl=makeBlocks(mday,mi);
    if(bl.length) mai[md(mday)]=bl;
  }
  try{ localStorage.setItem(P+'yexiday_v1',JSON.stringify(mai)); }catch(e){}

  /* ---------- 刻：每周 3-4 条，40-60 分钟 ---------- */
  var KE_NOTES=[
    '读《山茶文具店》','把导出流程走了一遍','改首页的文案','整理这个月的照片',
    '写周报','临摹一张字帖','看完一部纪录片','把方案最后一节写完',
    '给下个月列计划','读论文','做拉伸','练吉他','背单词','整理书架',
    '写一封信','校对稿子','把旧笔记归档','听一张完整的专辑','画一张小稿'
  ];
  var ke=[];
  for(var ki=0; ki<DAYS; ki++){
    var kd=dayAt(ki), kw=kd.getDay();
    var due=(ki===0)||kw===1||kw===3||kw===5||(kw===0&&ki%2===0);
    if(!due) continue;
    if(ki!==0 && rnd(ki*19+5)<=0.12) continue;
    var mins=40+Math.floor(rnd(ki*31+9)*21);
    var start=19*60+30+Math.floor(rnd(ki*41+3)*60);
    if(start+mins>23*60+30) start=23*60+30-mins;
    ke.push({
      id:'k'+ki, d:ds(kd), s:start, e:start+mins, m:mins,
      note:pick(KE_NOTES,ki*7+2)
    });
  }
  try{ localStorage.setItem(P+'yexike_v1',JSON.stringify({r:ke})); }catch(e){}

  /* ---------- 贝：每天 1-3 笔，分类 + 备注 ---------- */
  var BFAST=[
    ['楼下豆浆和茶叶蛋',7],['面包店的可颂',12],['地铁口的煎饼',9],
    ['便利店饭团',8.5],['小笼包和一袋豆浆',13]
  ];
  var LUNCH=[
    ['公司楼下的面',24],['盖浇饭',22],['轻食沙拉',32],['和同事吃小馆子',48],
    ['食堂两荤一素',18],['牛肉粉',26]
  ];
  var TRANSIT=[['地铁二号线',4],['公交',2],['打车回家',26],['共享单车',1.5]];
  var GROCERY=[
    ['番茄、鸡蛋和青菜',36.8],['牛奶和面包',42.5],['水果',28],['排骨和萝卜',55],
    ['豆腐、香菇和葱',19.6],['速冻饺子',31.9]
  ];
  var DAILY=[
    ['洗衣液',29.9],['纸巾',18.5],['牙膏',15.8],['灯泡',12],['垃圾袋',9.9],
    ['洗发水',39]
  ];
  var STUDY=[['一本旧书',35],['笔记本',22],['打印资料',8],['一支笔',16]];

  var bei=[], bid=0;
  function money(d,time,w,a,g){
    bei.push({id:'b'+(bid++),d:ds(d),t:time,w:w,a:+a.toFixed(2),g:g});
  }
  for(var bi=0; bi<DAYS; bi++){
    var bd=dayAt(bi), list=[];
    function addB(pool,time,g,salt){
      var p=pick(pool,bi*13+salt*7+1);
      list.push({t:time,w:p[0],a:+p[1].toFixed(2),g:g});
    }
    if(rnd(bi*11+2)>0.28) addB(BFAST,'07:'+pad(20+Math.floor(rnd(bi*7+5)*35)),'吃饭',1);
    else addB(TRANSIT,'08:'+pad(5+Math.floor(rnd(bi*9+2)*40)),'出行',2);
    if(rnd(bi*17+3)>0.30) addB(LUNCH,'12:'+pad(10+Math.floor(rnd(bi*5+9)*40)),'吃饭',3);
    if(rnd(bi*19+5)>0.42){
      if(rnd(bi*23+7)>0.5) addB(GROCERY,'18:'+pad(20+Math.floor(rnd(bi*3+11)*35)),'买菜',4);
      else addB(DAILY,'19:'+pad(5+Math.floor(rnd(bi*29+4)*45)),'日用',5);
    }
    if(rnd(bi*31+8)>0.86) addB(STUDY,'15:'+pad(10+Math.floor(rnd(bi*37+6)*40)),'学习',6);

    /* 月初的固定几笔 */
    if(bd.getDate()===1) list.push({t:'09:10',w:'房租',a:2800,g:'其他'});
    if(bd.getDate()===5) list.push({t:'10:20',w:'水电燃气',a:126.4,g:'日用'});
    if(bd.getDate()===8) list.push({t:'11:00',w:'手机话费',a:59,g:'话费'});
    if(bd.getDate()===10) list.push({t:'09:30',w:'这个月工资',a:-12500,g:'工资'});
    if(bi===37) list.push({t:'15:20',w:'一笔稿费',a:-800,g:'稿费'});
    if(bi===63) list.push({t:'20:10',w:'朋友还的钱',a:-300,g:'还款'});

    list.sort(function(a,b){ return a.t<b.t?1:(a.t>b.t?-1:0); });
    if(list.length>3){
      /* 固定项优先，日常项留最早的一笔 */
      var keep=list.filter(function(x){ return x.a>=1000||x.a<=-300; });
      for(var li=0;li<list.length&&keep.length<3;li++){
        if(keep.indexOf(list[li])<0) keep.push(list[li]);
      }
      list=keep;
    }
    if(!list.length) list.push({t:'12:30',w:'午饭',a:22,g:'吃饭'});
    list.forEach(function(x){ money(bd,x.t,x.w,x.a,x.g); });
  }
  try{
    localStorage.setItem(P+'yexibei_v1',JSON.stringify({i:bei}));
    localStorage.setItem(P+'yexibei_budget','6000');
  }catch(e){}

  /* ---------- 习惯：常驻 6 条 + 临时几条 ---------- */
  var HABITS=[
    {id:'zao',n:'早起'},{id:'du',n:'读二十页'},{id:'xing',n:'走六千步'},
    {id:'shui',n:'把水喝够'},{id:'shen',n:'睡前拉伸'},{id:'ji',n:'记一笔账'}
  ];
  var EXTRA=[
    ['买菜','菜'],['洗床单','洗'],['寄快递','寄'],['理发','发'],
    ['给妈打电话','电'],['交物业费','物'],['修台灯','修']
  ];
  var hd={v:1,days:{}};
  for(var hi=0; hi<DAYS; hi++){
    var hday=dayAt(hi), a=[], x=[];
    for(var fi=0; fi<HABITS.length; fi++){
      if(rnd(hi*11+fi*3+2)>0.24) a.push(HABITS[fi].id);
    }
    if(hi%5===0){
      var ex=EXTRA[(hi/5)%EXTRA.length];
      x.push({id:'x'+hi,t:ex[0],k:ex[1],d:rnd(hi*7+1)>0.25?1:0});
    }
    hd.days[ds(hday)]={a:a,x:x};
  }
  try{
    localStorage.setItem(P+'yexi.habit.list.proto.v1',JSON.stringify({v:1,h:HABITS}));
    localStorage.setItem(P+'yexi.habit.proto.v1',JSON.stringify(hd));
  }catch(e){}

  /* ---------- 标记：把今天记下来 ---------- */
  try{
    localStorage.setItem(META,JSON.stringify({
      v:1,end:END,days:DAYS,seededAt:new Date().toISOString()
    }));
  }catch(e){}
})();
