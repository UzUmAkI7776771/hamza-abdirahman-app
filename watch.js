var WT=null;
function mapAll(){try{return JSON.parse(localStorage.getItem("ha-map")||"{}")}catch(e){return{}}}
function putMap(m){try{localStorage.setItem("ha-map",JSON.stringify(m))}catch(e){}}
function getMap(id){return mapAll()[id]||null}
function setMap(id,s){var m=mapAll();m[id]=s;putMap(m)}
function delMap(id){var m=mapAll();delete m[id];putMap(m)}
function posAll(){try{return JSON.parse(localStorage.getItem("ha-pos")||"{}")}catch(e){return{}}}
function getPos(id){return posAll()[id]||null}
function setPos(id,ep,t){var p=posAll();p[id]={ep:ep,t:Math.floor(t||0)};try{localStorage.setItem("ha-pos",JSON.stringify(p))}catch(e){}}

function parseSrc(txt){
  txt=(txt||"").trim();
  var m;
  if(/(youtube\.com|youtu\.be)/.test(txt)){
    m=txt.match(/[?&]list=([\w-]+)/);if(m)return{type:"ytlist",ref:m[1]};
    m=txt.match(/(?:youtu\.be\/|[?&]v=|embed\/)([\w-]{11})/);if(m)return{type:"ytvideo",ref:m[1]};
    return null;
  }
  m=txt.match(/archive\.org\/(?:details|download)\/([^\/?#\s]+)/);
  if(m)return{type:"archive",ref:m[1]};
  var ls=txt.split(/\s+/).filter(Boolean);
  if(ls.length&&ls.every(function(l){return /^https:\/\/\S+\.(mp4|m4v|webm|m3u8)(\?\S*)?$/i.test(l)}))return{type:"stream",ref:ls};
  return null;
}
function srcLabel(s){return s.type==="ytlist"?"YouTube playlist":s.type==="ytvideo"?"YouTube video":s.type==="archive"?"Internet Archive":"Stream links"}

function arcSearch(a,out,pick){
  out.innerHTML="";out.appendChild(el("div","note","Searching..."));
  var q=encodeURIComponent("title:("+a.t.replace(/[^\w\s]/g," ")+") AND mediatype:(movies)");
  fetch("https://archive.org/advancedsearch.php?q="+q+"&fl%5B%5D=identifier&fl%5B%5D=title&rows=8&output=json")
  .then(function(r){return r.json()})
  .then(function(j){
    out.innerHTML="";
    var ds=(j.response&&j.response.docs)||[];
    if(!ds.length){out.appendChild(el("div","note","Nothing found on Internet Archive."));return}
    ds.forEach(function(d){
      var b=el("button","btn ghost",String(d.title||d.identifier));
      b.onclick=function(){pick({type:"archive",ref:d.identifier})};
      out.appendChild(b);
    });
  }).catch(function(){out.innerHTML="";out.appendChild(el("div","note","Search failed. Try again."))});
}
function srcBox(a){
  var w=el("div","prog");
  function draw(){
    w.innerHTML="";
    var s=getMap(a.id);
    if(s){
      var pl=el("a","btn","\u25B6 Play in app");pl.href="#w/"+a.id;w.appendChild(pl);
      w.appendChild(el("div","note","Source: "+srcLabel(s)));
      var rm=el("button","btn ghost","Remove source");
      rm.onclick=function(){delMap(a.id);draw()};w.appendChild(rm);
      return;
    }
    var ad=el("button","btn ghost","Add a video source");
    ad.onclick=form;w.appendChild(ad);
  }
  function form(){
    w.innerHTML="";
    var t=el("textarea","in");t.rows=3;
    t.placeholder="Paste a YouTube playlist or video link, an Internet Archive link, or direct video links (https, one per line)";
    w.appendChild(t);
    var msg=el("div","note","Only add video you have the right to stream.");w.appendChild(msg);
    var sv=el("button","btn","Save source");
    sv.onclick=function(){
      var s=parseSrc(t.value);
      if(!s){msg.textContent="Link not recognised. Use YouTube, Internet Archive, or https .mp4 / .m3u8 links.";return}
      s.a=a;setMap(a.id,s);draw();
    };
    w.appendChild(sv);
    var out=el("div"),ar=el("button","btn ghost","Search Internet Archive");
    ar.onclick=function(){arcSearch(a,out,function(s){s.a=a;setMap(a.id,s);draw()})};
    w.appendChild(ar);w.appendChild(out);
    var cn=el("button","btn ghost","Cancel");cn.onclick=draw;w.appendChild(cn);
  }
  draw();
  return w;
}

function ytReady(cb){
  if(window.YT&&YT.Player){cb();return}
  var q=window._ytq=window._ytq||[];q.push(cb);
  if(!window._ytl){
    window._ytl=1;
    window.onYouTubeIframeAPIReady=function(){(window._ytq||[]).forEach(function(f){f()});window._ytq=[]};
    var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";document.head.appendChild(s);
  }
}
function yt(s,a,host,pos){
  var d=el("div","ytw"),h=el("div");
  d.appendChild(h);host.appendChild(d);
  ytReady(function(){
    var pl=null;
    function save(){
      try{var i=s.type==="ytlist"?pl.getPlaylistIndex()+1:1;setPos(a.id,i,pl.getCurrentTime());saveProg(a,i)}catch(x){}
    }
    var cfg={width:"100%",height:"100%",playerVars:{playsinline:1,rel:0},events:{
      onReady:function(e){
        if(pos.t||pos.ep>1){
          if(s.type==="ytlist")e.target.cuePlaylist({listType:"playlist",list:s.ref,index:Math.max(0,pos.ep-1),startSeconds:pos.t||0});
          else e.target.seekTo(pos.t||0,true);
        }
      },
      onStateChange:function(e){
        if(e.data===1){clearInterval(WT);WT=setInterval(save,5000)}
        else if(e.data===2||e.data===0){save()}
      }
    }};
    if(s.type==="ytlist"){cfg.playerVars.listType="playlist";cfg.playerVars.list=s.ref}else{cfg.videoId=s.ref}
    pl=new YT.Player(h,cfg);
  });
}
function loadHls(cb){
  if(window.Hls){cb();return}
  var s=document.createElement("script");
  s.src="https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.8/hls.min.js";
  s.onload=cb;document.head.appendChild(s);
}
function vid(a,host,eps,pos){
  host.innerHTML="";
  var cur=Math.min(Math.max((pos.ep||1)-1,0),eps.length-1),last=0;
  var vd=el("video","vp");vd.controls=true;vd.setAttribute("playsinline","");vd.preload="metadata";
  var tt=el("div","note"),list=el("div","eps"),btns=[];
  var nav=el("div","pr"),pv=el("button","pb","\u2039"),nx=el("button","pb","\u203A");
  nav.appendChild(pv);nav.appendChild(tt);nav.appendChild(nx);
  host.appendChild(vd);host.appendChild(nav);host.appendChild(list);
  function load(i,t,go){
    cur=i;tt.textContent=eps[i].n+" of "+eps.length;
    var u=eps[i].u;
    vd.onloadedmetadata=function(){if(t)vd.currentTime=t;vd.onloadedmetadata=null};
    if(/\.m3u8/i.test(u)&&!vd.canPlayType("application/vnd.apple.mpegurl")){
      loadHls(function(){var h=new Hls();h.loadSource(u);h.attachMedia(vd);if(go)vd.play()});
    }else{vd.src=u;if(go)vd.play()}
    saveProg(a,i+1);setPos(a.id,i+1,t||0);
    btns.forEach(function(b,k){b.className="epb"+(k===i?" on":"")});
  }
  eps.forEach(function(e,i){
    var b=el("button","epb",e.n);b.onclick=function(){load(i,0,true)};
    btns.push(b);list.appendChild(b);
  });
  pv.onclick=function(){if(cur>0)load(cur-1,0,true)};
  nx.onclick=function(){if(cur<eps.length-1)load(cur+1,0,true)};
  vd.ontimeupdate=function(){var n=Date.now();if(n-last>5000){last=n;setPos(a.id,cur+1,vd.currentTime);saveProg(a,cur+1)}};
  vd.onended=function(){if(cur<eps.length-1)load(cur+1,0,true)};
  load(cur,pos.t||0,false);
}
function pWatch(v,id){
  var s=getMap(id);
  if(!s){location.hash="#a/"+id;return}
  var a=s.a;
  v.appendChild(backBtn());
  v.appendChild(el("h1","pt",a.t));
  var host=el("div","pl");v.appendChild(host);
  var pos=getPos(id)||{ep:1,t:0};
  if(s.type==="ytlist"||s.type==="ytvideo"){yt(s,a,host,pos);return}
  if(s.type==="stream"){vid(a,host,s.ref.map(function(u,i){return{n:"Episode "+(i+1),u:u}}),pos);return}
  host.appendChild(el("div","note","Loading episodes..."));
  fetch("https://archive.org/metadata/"+encodeURIComponent(s.ref)).then(function(r){return r.json()}).then(function(j){
    var fs=(j.files||[]).filter(function(f){return /\.(mp4|m4v|webm|ogv)$/i.test(f.name)&&!/thumb/i.test(f.name)});
    var mp=fs.filter(function(f){return /\.(mp4|m4v)$/i.test(f.name)});
    if(mp.length)fs=mp;
    fs.sort(function(x,y){return x.name.localeCompare(y.name,undefined,{numeric:true})});
    var base="https://archive.org/download/"+encodeURIComponent(s.ref)+"/";
    var eps=fs.map(function(f,i){return{n:"Episode "+(i+1),u:base+f.name.split("/").map(encodeURIComponent).join("/")}});
    if(!eps.length){host.innerHTML="";host.appendChild(el("div","note","No playable video files found in this item."));return}
    vid(a,host,eps,pos);
  }).catch(function(){
    host.innerHTML="";host.appendChild(el("div","note","Can't load this source. Check your internet."));
  });
}
