/* 贴纸工坊：18 枚纸墨贴纸（预览用，不参与产品） */
(function(){
  var svg=function(art){
    return '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+art+'</svg>';
  };
  var ch=function(c){
    return '<text x="24" y="32" text-anchor="middle" font-size="27" font-family="Noto Serif SC,Georgia,serif" fill="rgba(58,52,42,.88)" stroke="none">'+c+'</text>'+
           '<path d="M16 39h16" stroke-width=".8" opacity=".7"/>';
  };

  var groups=[
    {
      id:'shiling',name:'时令',kind:'limited',batch:'冬至',date:'12.13–12.21',end:'12.21',
      items:[
        {id:'dumpling',name:'饺子',serial:'07/30',state:'available',art:
          '<path d="M7 29c0-9.5 7.5-17 17-17s17 7.5 17 17c0 2.4-2 4-5 4H12c-3 0-5-1.6-5-4z"/>'+
          '<path d="M12 18c1.2 3.4 3.6 6 6.8 7M19 14c.4 4.4 1.6 7.8 3.6 10M27 13c-.8 4.2-.6 7.8.8 10.6M34 15c-1.8 3.4-2.8 6.6-2.4 9.6"/>'},
        {id:'tangyuan',name:'汤圆',serial:'11/30',state:'owned',art:
          '<path d="M7 24h34c0 8.5-7 15-17 15S7 32.5 7 24z" fill="rgba(58,52,42,.03)"/>'+
          '<path d="M7 24c0-2 7.5-4 17-4s17 2 17 4"/>'+
          '<circle cx="16" cy="18" r="3.2"/><circle cx="24" cy="16" r="3.2"/><circle cx="32" cy="18" r="3.2"/>'},
        {id:'plum',name:'梅枝',serial:'03/30',state:'pasted',art:
          '<path d="M7 39c8-3 14-8 18-16 2-4 4-9 6-13"/>'+
          '<path d="M18 30c-3-1-5-3-6-6M25 21c3 0 6-1 8-3"/>'+
          '<g><circle cx="13" cy="16" r="2"/><circle cx="17" cy="13" r="2"/><circle cx="21" cy="16" r="2"/><circle cx="19" cy="20" r="2"/><circle cx="15" cy="20" r="2"/><circle cx="17" cy="17" r=".7"/></g>'+
          '<g><circle cx="32" cy="9" r="1.7"/><circle cx="35.5" cy="7" r="1.7"/><circle cx="38" cy="10" r="1.7"/><circle cx="36" cy="13" r="1.7"/><circle cx="33" cy="12" r="1.7"/><circle cx="35" cy="10" r=".6"/></g>'+
          '<g><circle cx="36" cy="25" r="1.5"/><circle cx="39" cy="24" r="1.5"/><circle cx="39.5" cy="27" r="1.5"/><circle cx="37" cy="28.5" r="1.5"/><circle cx="35" cy="27" r="1.5"/></g>'},
        {id:'snow',name:'雪',serial:'18/30',state:'available',art:
          '<path d="M24 5v38M7.5 14.5l33 19M40.5 14.5l-33 19"/>'+
          '<path d="M24 11l-4-4M24 11l4-4M24 37l-4 4M24 37l4 4M11 19l-5 .5M13 22l-4 3M37 19l5 .5M35 22l4 3M11 29l-5-.5M13 26l-4-3M37 29l5-.5M35 26l4-3"/>'},
        {id:'window',name:'窗花',serial:'02/30',state:'pasted',art:
          '<path d="M24 5 43 24 24 43 5 24Z"/>'+
          '<path d="M24 11v26M11 24h26M15 15l18 18M33 15 15 33"/><circle cx="24" cy="24" r="4"/>'},
        {id:'lantern',name:'灯',serial:'24/30',state:'available',art:
          '<path d="M17 11h14l3.5 7-3.5 15H17l-3.5-15z" fill="rgba(58,52,42,.04)"/>'+
          '<path d="M15 11h18M24 5v6M24 33v3M19 18h10M17.5 24h13M19 30h10M22 36h4"/>'}
      ]
    },
    {
      id:'qiwu',name:'器物',kind:'everyday',count:'已贴 12 次',
      items:[
        {id:'teapot',name:'茶壶',art:
          '<path d="M11 23c0-4.6 5.8-7 13-7s13 2.4 13 7v7c0 4.6-5.8 7-13 7s-13-2.4-13-7z" fill="rgba(58,52,42,.03)"/>'+
          '<path d="M18 17c0-2.2 2.7-3.4 6-3.4s6 1.2 6 3.4M24 13.6V10M21.4 10h5.2"/>'+
          '<path d="M37 22.6c5.4-.4 7.4 1.6 7.4 4.4M11 24.4c-4.6 0-6.6 2.4-6.6 5.2 0 2.6 1.8 4.4 4.4 4.6"/>'},
        {id:'book',name:'书',art:
          '<path d="M24 14c-5-3-10-3-16-2v24c6-1 11-1 16 2 5-3 10-3 16-2V12c-6-1-11-1-16 2z" fill="rgba(58,52,42,.02)"/>'+
          '<path d="M24 14v24M12 18c3 0 6 .2 8 1M12 23c3 0 6 .2 8 1M12 28c3 0 6 .2 8 1M28 19c2-.8 5-1 8-1M28 24c2-.8 5-1 8-1M28 29c2-.8 5-1 8-1"/>'},
        {id:'pen',name:'钢笔',art:
          '<path d="M21 5.5h6v21l-3 15-3-15z" fill="rgba(58,52,42,.03)"/>'+
          '<path d="M21 12.4h6M24 26.5v9.5"/><circle cx="24" cy="30" r="1.1"/>'},
        {id:'lamp',name:'台灯',art:
          '<path d="M11 22h26l-4-11H15z" fill="rgba(58,52,42,.03)"/>'+
          '<path d="M24 22v15M15 40h18M18 22l-2 3M30 22l2 3"/>'},
        {id:'key',name:'钥匙',art:
          '<circle cx="14" cy="15" r="6"/><path d="M18.5 19.5 38 39M28 29l-4 4M33 34l-4 4"/>'},
        {id:'bowl',name:'碗',art:
          '<path d="M6 22h36c0 10-8 17-18 17S6 32 6 22z" fill="rgba(58,52,42,.03)"/>'+
          '<path d="M5 22h38M19 13c-2-3 2-4 0-7M27 13c-2-3 2-4 0-7"/>'}
      ]
    },
    {
      id:'ziju',name:'字句',kind:'everyday',count:'已贴 3 次',
      items:[
        {id:'zao',name:'早',art:ch('早')},
        {id:'man',name:'慢',art:ch('慢')},
        {id:'zai',name:'在',art:ch('在')},
        {id:'hao',name:'好',art:ch('好')},
        {id:'deng',name:'等',art:ch('等')},
        {id:'nuan',name:'暖',art:ch('暖')}
      ]
    }
  ];

  function renderChip(item,g,big){
    var st=item.state||'available';
    var limited=g.kind==='limited';
    var ft='';
    if(st==='pasted') ft='已贴';
    else if(st==='owned') ft='已得';
    else if(st==='closed') ft='未开';
    else if(limited) ft=item.serial||'';
    return '<div class="stk-chip '+g.kind+' '+st+(big?' big':'')+'" data-id="'+item.id+'" data-g="'+g.id+'">'+
      '<div class="stk-art">'+svg(item.art)+'</div>'+
      '<div class="stk-nm">'+item.name+'</div>'+
      '<div class="stk-ft">'+ft+'</div>'+
    '</div>';
  }

  window.STICKERS={groups:groups,renderChip:renderChip,svg:svg};
})();
