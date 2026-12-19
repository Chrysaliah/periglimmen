/* 贴纸第三稿 · INS 风（预览用，不参与产品）
   一枚 = 干净的模切边（圆角 + 一圈白边）+ 扁平插画 */
(function(){
  var CR='#F7EBD8', OA='#E7D3B3', BR='#B4553F', GR='#4E6A55', MB='#93AEB9',
      RO='#D9A79E', BW='#8B6A4F', CH='#4A4038', WH='#FFFDF8', GD='#D9A85C';
  function p(d,at){return '<path d="'+d+'" '+at+'/>';}
  function c(cx,cy,r,at){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" '+at+'/>';}
  function e(cx,cy,rx,ry,at){return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" '+at+'"/>';}
  function rc(x,y,w,h,at){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+at+'/>';}
  function ln(w,col){return 'fill="none" stroke="'+(col||CH)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"';}
  function fl(col){return 'fill="'+col+'"';}
  var S=' stroke="'+CH+'" stroke-width="1.6" stroke-linejoin="round"';

  var groups=[
    {id:'eat',name:'吃的',items:[
      {id:'coffee',name:'咖啡',art:
        e(60,100,30,4,'fill="'+MB+'" opacity=".45"')+
        e(60,96,26,5,fl(MB))+
        p('M32 54h50l-4 25c-1 6-9 9-21 9s-20-3-21-9z',fl(CR)+S)+
        e(57,54,24,4.6,fl(BW))+
        p('M82 58c10 0 11 15 0 16',ln(2.4))+
        p('M48 44c3-4-3-7 0-11M58 42c3-4-3-7 0-11',ln(1.8,'#B9C8CF'))},
      {id:'croissant',name:'可颂',art:
        p('M24 74c0-18 16-31 36-31s36 13 36 31c0 7-7 11-15 9-7-2-14-2-21-2s-14 0-21 2c-8 2-15-2-15-9z',fl(OA)+S)+
        p('M40 46c-2 12 2 22 10 28M80 46c2 12-2 22-10 28',ln(1.6))+
        p('M52 42c-2 14 1 24 8 30M68 42c2 14-1 24-8 30',ln(1.4,'#C9B08A'))+
        p('M32 64c6 4 14 6 28 6s22-2 28-6',ln(1.4,'#C9B08A'))},
      {id:'ramen',name:'拉面',art:
        p('M24 56h72c-2 18-14 30-36 30S26 74 24 56z',fl(BR)+S)+
        e(60,56,36,6,fl(CR)+S)+
        p('M38 53c5-5 9 1 14-3s9 4 13 0 8 3 12 1',ln(3.2,'#F2C97B'))+
        c(46,51,6,fl(WH)+S)+c(46,51,2.8,fl(GD))+
        p('M78 22 94 50M86 20 99 47',ln(2.6,BW))+
        p('M50 30c3-4-3-7 0-11M60 27c3-4-3-7 0-11',ln(1.8,'#B9C8CF'))},
      {id:'strawberry',name:'草莓',art:
        p('M60 100c-16 0-27-13-27-26 0-11 13-18 27-18s27 7 27 18c0 13-11 26-27 26z',fl(BR)+S)+
        p('M60 56c-6-10-16-12-24-10 2 8 10 14 24 14M60 56c6-10 16-12 24-10-2 8-10 14-24 14',fl(GR)+S)+
        p('M60 56V40',ln(2.4,GR))+
        c(52,74,1.8,fl(CR))+c(66,72,1.8,fl(CR))+c(58,84,1.8,fl(CR))+c(70,84,1.8,fl(CR))+c(46,84,1.8,fl(CR))},
      {id:'bento',name:'便当',art:
        rc(18,44,84,56,'fill="'+MB+'" rx="8"'+S.replace('1.6','1.8'))+
        rc(24,50,72,44,fl(WH)+' rx="5"')+
        p('M60 50v44M60 72h36',ln(1.6,'#C9C0B4'))+
        e(42,64,14,9,fl(CR))+
        c(76,60,8,fl(BR))+c(76,60,3,fl('#D9726A'))+
        e(88,82,10,7,fl(GD))+
        rc(30,76,20,12,fl(GR)+' rx="2"')}
    ]},
    {id:'desk',name:'桌上小物',items:[
      {id:'pen',name:'钢笔',art:
        p('M50 20h20v56l-10 22-10-22z',fl(GR)+S)+
        p('M50 44h20',ln(1.6))+rc(50,20,20,8,fl(CH))+
        p('M60 76v16',ln(1.6,'#D9C9A8'))+
        c(60,70,2.4,fl(GD))+
        p('M70 24v22',ln(2.6,CH))},
      {id:'tape',name:'胶带',art:
        p('M72 66 104 82v18l-32-16z',fl('#F1E0C4')+' stroke="'+CH+'" stroke-width="1.6"')+
        p('M78 70 110 86M78 76 110 92',ln(1.2,'#C9B08A'))+
        c(52,62,28,fl(OA)+' stroke="'+CH+'" stroke-width="1.6"')+
        c(52,62,12,fl(WH)+' stroke="'+CH+'" stroke-width="1.6"')+
        p('M28 50c14 6 30 6 44 1M26 62c16 4 34 4 50 0M28 74c14 6 30 6 44 1',ln(1.2,'#C9B08A'))},
      {id:'camera',name:'相机',art:
        rc(18,44,84,48,'fill="'+CH+'" rx="9"')+
        rc(24,38,26,8,fl(CH)+' rx="3"')+
        c(60,68,18,fl(MB)+' stroke="'+CH+'" stroke-width="1.6"')+
        c(60,68,10,fl(CH))+c(60,68,4.5,fl(WH))+
        rc(76,38,16,7,fl(CR)+' rx="2"')+
        c(88,52,3,fl(GD))},
      {id:'lamp',name:'台灯',art:
        p('M26 84h68',ln(3))+
        p('M56 52h8v32h-8z',fl(CH))+
        p('M52 58 34 84h52L68 58z','fill="#F7EBD8" opacity=".9"')+
        p('M42 28h36l14 26H28z',fl(GR)+S)+
        rc(44,26,32,4,fl(CH)+' rx="2")'.replace(')',''))+
        p('M40 40h40',ln(1.6,'#7C9478'))},
      {id:'book',name:'书',art:
        p('M18 84c14-4 28-4 42 2 14-6 28-6 42-2V36c-14-4-28-4-42 2-14-6-28-6-42-2z',fl(BR)+S)+
        p('M20 80c14-4 26-4 40 2 14-6 26-6 40-2V40c-14-4-26-4-40 2-14-6-26-6-40-2z',fl(WH))+
        p('M60 42v40',ln(1.6,'#D9C9A8'))+
        p('M28 50c6-1 12-1 18 1M28 60c6-1 12-1 18 1M74 51c6-2 12-2 18-1M74 61c6-2 12-2 18-1',ln(1.4,'#C9C0B4'))+
        p('M76 40v18l-5-4-5 4V41',fl(GR))}
    ]},
    {id:'window',name:'窗外',items:[
      {id:'plant',name:'窗台植物',art:
        rc(26,96,68,4,fl(OA)+' rx="2"')+
        p('M42 70h36l-6 24H48z',fl(OA)+S)+
        p('M60 70V44M60 56c-8-2-12-8-12-14M60 50c8-4 12-10 12-16',ln(2.4,GR))+
        p('M46 44c-8-3-10-9-9-12 6-1 9 4 9 12z',fl('#6E8A6F')+S)+
        p('M74 38c8-3 10-9 9-12-6-1-9 4-9 12z',fl('#6E8A6F')+S)+
        c(60,34,6,fl(RO)+S)},
      {id:'cat',name:'猫',art:
        p('M40 98c-5-18-3-33 6-41 4-4 8-6 14-6s10 2 14 6c9 8 11 23 6 41z',fl(OA)+S)+
        p('M47 30 49 16l9 8z',fl(OA)+S)+
        p('M73 30 71 16l-9 8z',fl(OA)+S)+
        c(60,38,15,fl(OA)+S)+
        p('M54 40c2 2 4 2 6 0M66 40c-2 2-4 2-6 0',ln(1.8))+
        p('M58 46h4l-2 3z',fl(RO))+
        p('M56 49c-3 2-6 2-8 1M64 49c3 2 6 2 8 1',ln(1.2))+
        p('M44 62c-1 10 1 18 4 24M76 62c1 10-1 18-4 24',ln(1.4,'#C9B08A'))},
      {id:'laundry',name:'晾衣',art:
        p('M12 30q48 12 96 2',ln(1.6))+
        p('M46 44 32 55l7 11 7-4v32h28V62l7 4 7-11-14-11-6 4h-6z',fl(MB)+S)+
        p('M54 44c2 5 10 5 12 0',ln(1.8))+
        p('M46 62h28M46 74h28',ln(1.4,'#B5C9D1'))+
        rc(49,32,5,11,fl(BR))+rc(66,32,5,11,fl(BR))},
      {id:'rain',name:'雨滴',art:
        p('M60 22c14 18 22 29 22 39 0 13-10 21-22 21s-22-8-22-21c0-10 8-21 22-39z',fl(MB)+S)+
        p('M50 60c0 8 4 12 9 14',ln(2,'#C4D6DD'))+
        p('M30 34c5 6 8 10 8 14',ln(1.6,MB))+
        p('M88 44c4 5 6 9 6 12',ln(1.6,MB))},
      {id:'moon',name:'月亮',art:
        p('M66 22c-21 3-36 20-36 40 0 19 14 34 34 36-12-9-19-22-19-36 0-15 8-28 21-40z',fl(CR)+S)+
        p('M84 32l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',fl(GD))+
        c(88,62,2.4,fl(GD))+c(78,78,1.8,fl(GD))}
    ]},
    {id:'road',name:'路上',items:[
      {id:'bike',name:'自行车',art:
        c(32,76,17,ln(3.4))+
        c(88,76,17,ln(3.4))+
        p('M32 76 50 46h20l18 30M50 46h20M70 46l-8 30',ln(3.4,BR))+
        p('M80 38h12M86 38v8',ln(2.8))+
        p('M44 42h14',ln(5,CH))+
        p('M72 44h14l2 9H70z',fl(OA)+S)},
      {id:'ticket',name:'公交票',art:
        rc(16,42,88,42,'fill="'+CR+'" rx="6"'+S.replace('1.6','1.8'))+
        rc(16,42,22,42,fl(BR)+' rx="6"')+
        c(27,63,3.4,fl(WH))+
        p('M46 56h46M46 64h28M46 72h38',ln(2.2,'#C9B08A'))+
        p('M82 48v30',ln(1.2,'#C9B08A'))},
      {id:'sign',name:'路牌',art:
        p('M57 52h6v48h-6z',fl(BW))+
        rc(24,28,72,30,'fill="'+GR+'" rx="6"'+S.replace('1.6','1.8'))+
        p('M38 43h30M74 38l8 5-8 5',ln(2.4,WH))+
        rc(78,30,16,26,fl(MB)+' rx="2"')},
      {id:'leaf',name:'落叶',art:
        p('M60 96c-18-10-28-27-28-43 0-9 7-15 15-15 17 0 28 15 28 35 0 9-6 17-15 23z',fl(OA)+S)+
        p('M60 94c-2-18-6-32-14-44',ln(1.8,BR))+
        p('M56 70c-6-3-10-8-12-14M60 80c-6-2-11-6-14-11M58 60c5-3 8-7 10-12',ln(1.4,BR))},
      {id:'bag',name:'便利店袋子',art:
        p('M36 46h48l-4 48H40z',fl(CR)+S)+
        p('M46 46c0-10 4-14 14-14s14 4 14 14',ln(2.4,BW))+
        p('M40 56h40',ln(1.2,'#D9C9A8'))+
        rc(52,66,20,16,fl(BR)+' rx="2"')+
        p('M56 72h12M56 77h8',ln(1.4,WH))}
    ]}
  ];

  function render(it,g,label){
    var cid='cl-'+g.id+'-'+it.id;
    return '<figure class="stk">'+
      '<svg viewBox="0 0 120 120" class="stk-svg" aria-hidden="true">'+
        '<defs><clipPath id="'+cid+'"><rect x="10" y="10" width="100" height="100" rx="14"/></clipPath></defs>'+
        '<rect x="3" y="3" width="114" height="114" rx="20" fill="'+WH+'"/>'+
        '<g clip-path="url(#'+cid+')">'+
          '<rect x="10" y="10" width="100" height="100" fill="#FBF4E6"/>'+
          '<rect width="120" height="120" fill="url(#grain)" opacity=".5"/>'+
          it.art+
        '</g>'+
        '<rect x="3.4" y="3.4" width="113.2" height="113.2" rx="19" fill="none" stroke="rgba(74,64,56,.10)" stroke-width=".6"/>'+
      '</svg>'+
      (label===false?'':'<figcaption>'+it.name+'</figcaption>')+
    '</figure>';
  }
  window.STICKERS3={groups:groups,render:render};
})();
