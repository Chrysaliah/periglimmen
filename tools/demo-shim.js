/* 演示本的存储隔离层。
   只做一件事：把当前页面的 localStorage 全部改写到 demo. 前缀下。
   正式记录（yejian_v3 / yexiday_v1 / yexike_v1 / yexibei_v1 / 习惯等）不会被读写。
   由 tools/build-demo.py 内联进 index.html / pages/*.html / 笺的 srcdoc。 */
(function(){
  'use strict';
  var P='demo.';
  var real=null;
  try{ real=window.localStorage; }catch(e){}

  /* 真实存储不可用时退回内存，演示照样能点，只是刷新后重置 */
  var mem={};

  function kk(k){
    k=String(k);
    return k.slice(0,P.length)===P?k:P+k;
  }
  function has(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
  function each(fn){
    var seen={}, i, k;
    try{
      if(real){
        for(i=0;i<real.length;i++){
          k=real.key(i);
          if(k && k.indexOf(P)===0){ seen[k]=1; fn(k); }
        }
      }
    }catch(e){}
    for(k in mem){ if(has(mem,k) && !has(seen,k)) fn(k); }
  }

  var S={
    getItem:function(k){
      k=kk(k);
      try{ if(real) return real.getItem(k); }catch(e){}
      return has(mem,k)?mem[k]:null;
    },
    setItem:function(k,v){
      k=kk(k); v=String(v);
      /* 演示本把 92 天的笺放在同一个连续长卷里；正式版的保存只写 tm，
         这里按 id 把原来的 t（月.日 时:分）补回去，改完再打开不会乱序。 */
      if(k===P+'yejian_v3'){
        try{
          var oldRaw=real?real.getItem(k):(has(mem,k)?mem[k]:null);
          if(oldRaw){
            var oldO=JSON.parse(oldRaw), newO=JSON.parse(v);
            if(oldO&&newO&&Array.isArray(oldO.n)&&Array.isArray(newO.n)){
              var tmap={}, i, n, m;
              for(i=0;i<oldO.n.length;i++){
                n=oldO.n[i];
                if(n&&n.id!=null&&typeof n.t==='string') tmap[n.id]=n.t;
              }
              for(i=0;i<newO.n.length;i++){
                m=newO.n[i];
                if(m&&m.id!=null&&!m.t&&tmap[m.id]) m.t=tmap[m.id];
                /* 有 t 就不要 tm：正式版的迁移函数见到 tm 会跳过日期解析 */
                if(m&&m.t) delete m.tm;
              }
              v=JSON.stringify(newO);
            }
          }
        }catch(e){}
      }
      try{ if(real){ real.setItem(k,v); return; } }catch(e){}
      mem[k]=v;
    },
    removeItem:function(k){
      k=kk(k);
      try{ if(real) real.removeItem(k); }catch(e){}
      delete mem[k];
    },
    clear:function(){
      var ds=[];
      each(function(k){ ds.push(k); });
      for(var i=0;i<ds.length;i++){
        try{ if(real) real.removeItem(ds[i]); }catch(e){}
        delete mem[ds[i]];
      }
    },
    key:function(i){
      var a=[];
      each(function(k){ a.push(k); });
      return i>=0&&i<a.length?a[i]:null;
    },
    get length(){
      var n=0;
      each(function(){ n++; });
      return n;
    }
  };

  try{
    Object.defineProperty(window,'localStorage',{configurable:true,get:function(){ return S; }});
  }catch(e){}

  /* 只删 demo. 前缀的键，然后重载；即使隔离层没生效也绝不会动真实记录 */
  window.__demoReset=function(){
    var ds=[];
    try{
      if(real){
        for(var i=0;i<real.length;i++){
          var k=real.key(i);
          if(k && k.indexOf(P)===0) ds.push(k);
        }
      }
    }catch(e){}
    for(var j=0;j<ds.length;j++){
      try{ real.removeItem(ds[j]); }catch(e){}
    }
    try{ location.reload(); }catch(e){}
  };

  window.__demoIsolated=(function(){
    try{ return window.localStorage===S; }catch(e){ return false; }
  })();
})();
