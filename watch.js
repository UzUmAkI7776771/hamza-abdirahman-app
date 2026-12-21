var WT=null;
function jget(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

var PD={player:"app",quality:"auto",autonext:1,subs:0,sublang:"en",subsize:"m",speed:1,muted:0,resume:1};
function prefs(){var p=jget("ha-pref",{}),o={},k;for(k in PD)o[k]=(k in p)?p[k]:PD[k];if(o.player==='external')o.player='any';return o}
function setPref(k,v){var p=jget("ha-pref",{});p[k]=v;jset("ha-pref",p)}

var PROV={yt:"YouTube",archive:"Internet Archive",stream:"Direct streams"};
function provOf(s){return s.type==="ytlist"||s.type==="ytvideo"?"yt":s.type==="eps"?"stream":s.type}
function provOff(){return jget("ha-provoff",{})}
function setProv(k,on){var o=provOff();if(on)delete o[k];else o[k]=1;jset("ha-provoff",o)}
function exts(){return jget("ha-ext",{})}
function mapAll(){return jget("ha-map",{})}
function srcLabel(s){return s.type==="ytlist"?"YouTube playlist":s.type==="ytvideo"?"YouTube video":s.type==="archive"?"Internet Archive":s.type==="eps"?"Episode sources":"Direct stream"}
function getEntry(id){
  var e=mapAll()[id];if(!e)return null;
  if(!e.servers){e.servers=e.type?[{id:"m0",type:e.type,ref:e.ref,name:srcLabel(e),on:1,ext:""}]:[];delete e.type;delete e.ref}
  return e;
}
function putEntry(id,e){var m=mapAll();if(e.servers.length)m[id]=e;else delete m[id];jset("ha-map",m)}
function activeSrv(e){
  var off=provOff(),ex=exts();
  return e.servers.filter(function(s){return s.on&&!off[provOf(s)]&&(!s.ext||(ex[s.ext]&&ex[s.ext].on))});
}
function getMap(id){var e=getEntry(id);return e&&activeSrv(e).length?e:null}
function skey(aid,s){return aid+"|"+(s.ext||"")+"|"+JSON.stringify(s.ref)}
function addSrv(a,s){
  var e=getEntry(a.id)||{a:a,servers:[]};e.a=a;s.ext=s.ext||"";
  if(s.ext&&jget("ha-rm",{})[skey(a.id,s)])return false;
  var same=s.ext?e.servers.filter(function(x){return x.ext===s.ext&&x.name===(s.name||srcLabel(s))})[0]:null;
  if(same){same.type=s.type;same.ref=s.ref;same.subs=s.subs||[];putEntry(a.id,e);return false}
  var dup=e.servers.filter(function(x){return x.type===s.type&&JSON.stringify(x.ref)===JSON.stringify(s.ref)})[0];
  if(dup){if(s.subs&&s.subs.length){dup.subs=s.subs;putEntry(a.id,e)}return false}
  e.servers.push({id:uid(),type:s.type,ref:s.ref,name:s.name||srcLabel(s),on:1,ext:s.ext,subs:s.subs||[]});
  putEntry(a.id,e);return true;
}
function delSrv(aid,sid){
  var e=getEntry(aid);if(!e)return;
  e.servers=e.servers.filter(function(s){
    if(s.id===sid&&s.ext){var rm=jget("ha-rm",{});rm[skey(aid,s)]=1;jset("ha-rm",rm)}
    return s.id!==sid;
  });
  putEntry(aid,e);
}
function togSrv(aid,sid){var e=getEntry(aid);e.servers.forEach(function(s){if(s.id===sid)s.on=s.on?0:1});putEntry(aid,e)}
function moveSrv(aid,sid,d){
  var e=getEntry(aid),i=-1,j;
  e.servers.forEach(function(s,k){if(s.id===sid)i=k});
  j=i+d;if(i<0||j<0||j>=e.servers.length)return;
  var t=e.servers[i];e.servers[i]=e.servers[j];e.servers[j]=t;putEntry(aid,e);
}
function syncExt(a){
  var ex=exts();
  Object.keys(ex).forEach(function(k){
    var x=ex[k];if(!x.on)return;
    (x.map[a.id]||[]).forEach(function(s){addSrv(a,{type:s.type,ref:s.ref,subs:s.subs,name:x.name+": "+s.name,ext:k})});
  });
}
function watchIds(){
  var s={},ex=exts(),m=mapAll();
  Object.keys(ex).forEach(function(k){if(ex[k].on)Object.keys(ex[k].map).forEach(function(i){s[i]=1})});
  Object.keys(m).forEach(function(i){var e=getEntry(i);if(e&&activeSrv(e).length)s[i]=1});
  return Object.keys(s).map(Number);
}
function getPos(id){return jget("ha-pos",{})[id]||null}
function setPos(id,ep,t){
  var p=jget("ha-pos",{}),o=p[id]||{};
  o.eps=o.eps||{};o.ep=ep;o.t=Math.floor(t||0);
  if(!(o.done&&o.done[ep]))o.eps[ep]=o.t;
  p[id]=o;jset("ha-pos",p);
}
function donePos(id,ep){
  var p=jget("ha-pos",{}),o=p[id]||{ep:ep,t:0};
  o.done=o.done||{};o.done[ep]=1;if(o.eps)delete o.eps[ep];
  p[id]=o;jset("ha-pos",p);
}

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
  var vr=/^https:\/\/\S+\.(mp4|m4v|webm|m3u8)(\?\S*)?$/i,sr=/^https:\/\/\S+\.(vtt|srt)(\?\S*)?$/i;
  var vs=ls.filter(function(l){return vr.test(l)}),ss=ls.filter(function(l){return sr.test(l)});
  if(vs.length&&vs.length+ss.length===ls.length)return{type:"stream",ref:vs,subs:ss.map(function(u){return{name:u.split("?")[0].split("/").pop(),u:u}})};
  return null;
}
function extUrl(s){
  return s.type==="ytlist"?"https://www.youtube.com/playlist?list="+s.ref:s.type==="ytvideo"?"https://www.youtube.com/watch?v="+s.ref:s.type==="archive"?"https://archive.org/details/"+s.ref:s.type==="eps"?s.ref[0].srcs[0].u:s.ref[0];
}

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
function srcForm(a,host,done){
  host.innerHTML="";
  var t=el("textarea","in");t.rows=3;
  t.placeholder="Paste a YouTube playlist or video link, an Internet Archive link, or direct video links (https, one per line). Add .vtt or .srt links for subtitles.";
  host.appendChild(t);
  var msg=el("div","note","Only add video you have the right to stream.");host.appendChild(msg);
  var sv=el("button","btn","Save server");
  sv.onclick=function(){
    var s=parseSrc(t.value);
    if(!s){msg.textContent="Link not recognised. Use YouTube, Internet Archive, or https .mp4 / .m3u8 links.";return}
    if(!addSrv(a,s)){msg.textContent="That server is already added.";return}
    done();
  };
  host.appendChild(sv);
  var out=el("div"),ar=el("button","btn ghost","Search Internet Archive");
  ar.onclick=function(){arcSearch(a,out,function(s){addSrv(a,s);done()})};
  host.appendChild(ar);host.appendChild(out);
  var cn=el("button","btn ghost","Cancel");cn.onclick=done;host.appendChild(cn);
}
function srvList(aid,done){
  var w=el("div","srv"),e=getEntry(aid);
  if(!e)return w;
  var off=provOff(),ex=exts();
  e.servers.forEach(function(s){
    var r=el("div","srow"),dis=off[provOf(s)]||(s.ext&&!(ex[s.ext]&&ex[s.ext].on));
    var t=el("div","st");
    t.appendChild(el("b",0,s.name));
    t.appendChild(el("small",0,srcLabel(s)+(dis?" \u00b7 unavailable":"")+(s.on?"":" \u00b7 off")));
    r.appendChild(t);
    [["\u25B2",function(){moveSrv(aid,s.id,-1)}],["\u25BC",function(){moveSrv(aid,s.id,1)}],[s.on?"On":"Off",function(){togSrv(aid,s.id)}],["\u2715",function(){delSrv(aid,s.id)}]].forEach(function(x){
      var b=el("button","mini",x[0]);b.onclick=function(){x[1]();done()};r.appendChild(b);
    });
    w.appendChild(r);
  });
  return w;
}
function srcBox(a){
  var w=el("div","prog");
  function draw(){
    w.innerHTML="";
    var e=getEntry(a.id);
    if(e&&activeSrv(e).length){var pl=el("a","btn","\u25B6 Play");pl.href="#w/"+a.id;w.appendChild(pl)}
    if(e&&e.servers.length){w.appendChild(el("div","sub","Servers"));w.appendChild(srvList(a.id,draw))}
    var ad=el("button","btn ghost","Add a video source");
    ad.onclick=function(){srcForm(a,w,draw)};w.appendChild(ad);
  }
  draw();
  return w;
}

var LANG={en:["en","eng","english"],ar:["ar","ara","arabic"],es:["es","spa","spanish"],fr:["fr","fre","fra","french"],de:["de","ger","deu","german"],id:["id","ind","indonesian"],pt:["pt","por","portuguese"],ru:["ru","rus","russian"],tr:["tr","tur","turkish"],ja:["ja","jpn","japanese"]};
function langMatch(name,l){return new RegExp("(^|[^a-z])("+(LANG[l]||[l]).join("|")+")([^a-z]|$)","i").test(name)}
var YQ={"1080":"hd1080","720":"hd720","480":"large","360":"medium"};

function ytReady(cb){
  if(window.YT&&YT.Player){cb();return}
  var q=window._ytq=window._ytq||[];q.push(cb);
  if(!window._ytl){
    window._ytl=1;
    window.onYouTubeIframeAPIReady=function(){(window._ytq||[]).forEach(function(f){f()});window._ytq=[]};
    var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";document.head.appendChild(s);
  }
}
function yt(s,a,host,pos,fail){
  var P=prefs(),d=el("div","ytw"),h=el("div");
  d.appendChild(h);host.appendChild(d);
  var lbl=function(){};
  ytReady(function(){
    var pl=null;
    function save(){
      try{var i=s.type==="ytlist"?pl.getPlaylistIndex()+1:1;setPos(a.id,i,pl.getCurrentTime());saveProg(a,i)}catch(x){}
    }
    var cfg={width:"100%",height:"100%",playerVars:{playsinline:1,rel:0,cc_load_policy:P.subs?1:0,cc_lang_pref:P.sublang,hl:P.sublang},events:{
      onReady:function(e){
        var t=e.target;
        try{
          if(P.muted)t.mute();
          if(P.speed!==1)t.setPlaybackRate(P.speed);
          if(YQ[P.quality])t.setPlaybackQuality(YQ[P.quality]);
          if(pos.t||pos.ep>1){
            if(s.type==="ytlist")t.cuePlaylist({listType:"playlist",list:s.ref,index:Math.max(0,pos.ep-1),startSeconds:pos.t||0});
            else t.seekTo(pos.t||0,true);
          }
        }catch(x){}
      },
      onStateChange:function(e){
        lbl();
        if(e.data===1){clearInterval(WT);WT=setInterval(save,5000);if(YQ[P.quality])try{pl.setPlaybackQuality(YQ[P.quality])}catch(x){}}
        else if(e.data===2||e.data===0){save()}
        if(e.data===0&&!P.autonext&&s.type==="ytlist")setTimeout(function(){try{pl.pauseVideo()}catch(x){}},50);
      },
      onError:function(){fail("YouTube can't play this in the app (the owner may have blocked embedding).")}
    }};
    if(s.type==="ytlist"){cfg.playerVars.listType="playlist";cfg.playerVars.list=s.ref}else{cfg.videoId=s.ref}
    pl=new YT.Player(h,cfg);
    if(s.type==="ytlist"){
      var nv=el("div","pr"),pb=el("button","pb","\u2039"),nb=el("button","pb","\u203A"),lb=el("span",0,"Playlist");
      nv.appendChild(pb);nv.appendChild(lb);nv.appendChild(nb);host.appendChild(nv);
      pb.onclick=function(){try{pl.previousVideo()}catch(x){}};
      nb.onclick=function(){try{pl.nextVideo()}catch(x){}};
      lbl=function(){try{lb.textContent="Video "+(pl.getPlaylistIndex()+1)+" of "+pl.getPlaylist().length}catch(x){}};
    }
  });
}
function loadHls(cb){
  if(window.Hls){cb();return}
  var s=document.createElement("script");
  s.src="https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.8/hls.min.js";
  s.onload=cb;s.onerror=function(){cb(1)};document.head.appendChild(s);
}
function hlsApply(h,P){
  var Lv=h.levels||[];
  if(P.quality!=="auto"&&Lv.length){
    var cap=+P.quality,bi=-1,bh=0,lo=0;
    Lv.forEach(function(l,i){if(l.height<=cap&&l.height>=bh){bh=l.height;bi=i}if(l.height<Lv[lo].height)lo=i});
    h.currentLevel=bi>=0?bi:lo;
  }
  var T=h.subtitleTracks||[];
  if(P.subs&&T.length){
    var k=-1;
    T.forEach(function(t,i){if(k<0&&langMatch((t.lang||"")+" "+(t.name||""),P.sublang))k=i});
    h.subtitleTrack=k>=0?k:0;h.subtitleDisplay=true;
  }else{h.subtitleTrack=-1}
}
function subCands(ep,subs){
  if(!subs||!subs.length)return[];
  var c=subs.filter(function(s){return ep.b&&s.name.indexOf(ep.b)===0});
  return c.length?c:subs;
}
function useSub(vd,s,lang,onerr){
  if(vd._tk&&vd._tk.parentNode)vd._tk.parentNode.removeChild(vd._tk);
  vd._tk=null;
  if(!s)return;
  fetch(s.u).then(function(r){return r.text()}).then(function(tx){
    if(!/^\s*WEBVTT/.test(tx))tx="WEBVTT\n\n"+tx.replace(/\r/g,"").replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g,"$1.$2");
    var tk=document.createElement("track");
    tk.kind="subtitles";tk.label="Subtitles";tk.srclang=lang||"en";
    tk.src=URL.createObjectURL(new Blob([tx],{type:"text/vtt"}));tk.default=true;
    vd.appendChild(tk);vd._tk=tk;
    if(tk.track)tk.track.mode="showing";
  }).catch(function(){if(onerr)onerr()});
}
function addSubs(vd,ep,subs,on,onerr){
  var P=prefs(),c=subCands(ep,subs);
  useSub(vd,null);
  if(!on||!c.length)return null;
  var m=c.filter(function(s){return langMatch(s.name,P.sublang)}),s=m[0]||c[0];
  useSub(vd,s,P.sublang,onerr);
  return s;
}
var XP={vlc:{n:"VLC",pkg:"org.videolan.vlc"},mx:{n:"MX Player",pkg:"com.mxtech.videoplayer.ad"},any:{n:"Other player",pkg:""}};
function intentUrl(u,title,pkg){
  var m=String(u).match(/^https:\/\/([^\/?#]+)([^#]*)/);
  if(!m)return u;
  var fb=pkg?"market://details?id="+pkg:u;
  return"intent://"+m[1]+(m[2]||"/")+"#Intent;scheme=https;action=android.intent.action.VIEW;type=video/*;"+(pkg?"package="+pkg+";":"")+"S.title="+encodeURIComponent(title||"")+";S.browser_fallback_url="+encodeURIComponent(fb)+";end";
}
function openExt(k,u,title){
  if(/android/i.test(navigator.userAgent))location.href=intentUrl(u,title,XP[k].pkg);
  else window.open(u,"_blank","noopener");
}
function pickAlt(alts){
  var q=prefs().quality;
  if(q==="auto"||alts.length<2)return 0;
  var cap=+q,bi=-1,bh=0,lo=0;
  alts.forEach(function(x,k){
    var h=parseInt(x.quality,10)||0,lh=parseInt(alts[lo].quality,10)||1e9;
    if(h&&h<=cap&&h>=bh){bh=h;bi=k}
    if(h&&h<lh)lo=k;
  });
  return bi>=0?bi:lo;
}
function vid(a,host,eps,pos,fail,subs){
  host.innerHTML="";
  subs=subs||[];
  var P=prefs(),cur=Math.min(Math.max((pos.ep||1)-1,0),eps.length-1),last=0,hls=null,cands=[],want=!!P.subs,doneMark={},ai=0,altKey=null;
  var vd=el("video","vp c"+P.subsize);vd.controls=true;vd.setAttribute("playsinline","");vd.preload="metadata";
  vd.defaultPlaybackRate=P.speed;vd.playbackRate=P.speed;vd.muted=!!P.muted;
  var tt=el("div","note"),list=el("div","eps"),btns=[];
  var nav=el("div","pr"),pv=el("button","pb","\u2039"),nx=el("button","pb","\u203A");
  nav.appendChild(pv);nav.appendChild(tt);nav.appendChild(nx);
  var sr=el("div","pr"),ssr=el("select","sl");sr.appendChild(el("span",0,"Source"));sr.appendChild(ssr);sr.hidden=true;
  var qr=el("div","pr"),qs=el("select","sl");qr.appendChild(el("span",0,"Quality"));qr.appendChild(qs);qr.hidden=true;
  var sb=el("div","pr"),ss=el("select","sl"),sn=el("div","note");
  sb.appendChild(el("span",0,"Subtitles"));sb.appendChild(ss);sb.hidden=true;
  var xb=el("div","pr");xb.appendChild(el("span",0,"Open in"));
  function curAlt(){return eps[cur].alts?eps[cur].alts[ai]:null}
  function curUrl(){var al=curAlt();return al?al.u:eps[cur].u}
  ["vlc","mx","any"].forEach(function(k){
    var b=el("button","mini"+(P.player===k?" hot":""),XP[k].n);
    b.onclick=function(){
      var al=curAlt();
      if(al&&al.headers){sn.textContent="This source needs request headers. Android player links can't carry them, so use the in-app player.";return}
      sn.textContent="";openExt(k,curUrl(),eps[cur].n+" - "+a.t);
    };
    xb.appendChild(b);
  });
  host.appendChild(vd);host.appendChild(nav);host.appendChild(sr);host.appendChild(qr);host.appendChild(sb);host.appendChild(xb);host.appendChild(sn);host.appendChild(list);
  function doneOf(i){return((jget("ha-pos",{})[a.id]||{}).done||{})[i+1]}
  function startAt(i){
    var o=jget("ha-pos",{})[a.id]||{};
    if(o.done&&o.done[i+1])return 0;
    return(o.eps&&o.eps[i+1])||(o.ep===i+1?o.t:0)||0;
  }
  function marks(){btns.forEach(function(b,k){b.className="epb"+(k===cur?" on":"");b.textContent=(doneOf(k)?"\u2713 ":"")+eps[k].n+(eps[k].t?" \u00b7 "+eps[k].t:"")})}
  function save(){if(vd.currentTime>0){setPos(a.id,cur+1,vd.currentTime);saveProg(a,cur+1)}}
  function chooseAlt(al){
    if(altKey){var k=-1;al.forEach(function(x,j){if(x.name===altKey.n&&x.quality===altKey.q)k=j});if(k>=0)return k}
    return pickAlt(al);
  }
  function srcUI(){
    var al=eps[cur].alts||[];
    ssr.innerHTML="";
    al.forEach(function(x,k){var op=el("option",0,(x.name||"Source "+(k+1))+(x.quality?" \u00b7 "+x.quality:""));op.value=String(k);ssr.appendChild(op)});
    sr.hidden=al.length<2;ssr.value=String(ai);
  }
  function qUI(){
    qs.innerHTML="";
    var L=(hls&&hls.levels)||[];
    if(L.length<2){qr.hidden=true;return}
    var o0=el("option",0,"Auto");o0.value="-1";qs.appendChild(o0);
    L.forEach(function(l,k){var op=el("option",0,l.height?l.height+"p":"Level "+(k+1));op.value=String(k);qs.appendChild(op)});
    qs.value=String(hls.currentLevel>=0?hls.currentLevel:-1);qr.hidden=false;
  }
  function subUI(picked){
    ss.innerHTML="";
    var o=[["off","Off"]];
    cands.forEach(function(s,k){o.push(["s"+k,s.label||s.name.replace(/\.[^.]+$/,"")])});
    var T=(hls&&hls.subtitleTracks)||[];
    T.forEach(function(t,k){o.push(["h"+k,t.name||t.lang||("Track "+(k+1))])});
    o.forEach(function(x){var op=el("option",0,x[1]);op.value=x[0];ss.appendChild(op)});
    sb.hidden=o.length<2;
    ss.value=picked||"off";
  }
  ssr.onchange=function(){
    var x=eps[cur].alts[+ssr.value];
    altKey={n:x.name,q:x.quality};
    load(cur,vd.currentTime||0,!vd.paused);
  };
  qs.onchange=function(){if(hls)hls.currentLevel=+qs.value};
  ss.onchange=function(){
    var v=ss.value;sn.textContent="";
    if(hls)hls.subtitleTrack=-1;
    if(v==="off"){want=false;useSub(vd,null);return}
    want=true;
    if(v.charAt(0)==="h"){useSub(vd,null);if(hls){hls.subtitleTrack=+v.slice(1);hls.subtitleDisplay=true}return}
    useSub(vd,cands[+v.slice(1)],P.sublang,function(){sn.textContent="Couldn't load these subtitles (the host may block them)."});
  };
  function load(i,t,go){
    if(vd.currentTime>0)save();
    cur=i;tt.textContent=eps[i].n+" of "+eps.length;sn.textContent="";
    var e=eps[i],al=null;
    if(e.alts){ai=chooseAlt(e.alts);al=e.alts[ai]}
    var u=al?al.u:e.u,H=al&&al.headers?al.headers:null,hasH=!!(H&&Object.keys(H).length);
    var Q={};for(var k in P)Q[k]=P[k];Q.subs=want?1:0;
    if(hls){try{hls.destroy()}catch(x){}hls=null}
    vd.onloadedmetadata=function(){if(t)vd.currentTime=t;vd.playbackRate=P.speed;vd.onloadedmetadata=null};
    if(/\.m3u8/i.test(u)&&(hasH||!vd.canPlayType("application/vnd.apple.mpegurl"))){
      loadHls(function(bad){
        if(bad||!window.Hls||!Hls.isSupported()){fail("This stream type isn't supported on this device.");return}
        hls=hasH?new Hls({xhrSetup:function(x){for(var h in H){try{x.setRequestHeader(h,H[h])}catch(z){}}}}):new Hls();
        hls.on(Hls.Events.MANIFEST_PARSED,function(){hlsApply(hls,Q);qUI();subUI(hls.subtitleTrack>=0?"h"+hls.subtitleTrack:"off")});
        hls.on(Hls.Events.ERROR,function(ev,d){if(d&&d.fatal)fail("This stream couldn't be loaded. The server may be unavailable.")});
        hls.loadSource(u);hls.attachMedia(vd);if(go)vd.play();
      });
    }else{vd.src=u;if(go)vd.play()}
    qr.hidden=true;
    cands=subCands(e,subs);
    var pk=addSubs(vd,e,subs,want,function(){sn.textContent="Couldn't load these subtitles (the host may block them)."});
    subUI(pk?"s"+cands.indexOf(pk):"off");
    srcUI();
    saveProg(a,i+1);setPos(a.id,i+1,t||0);marks();
  }
  eps.forEach(function(e,i){
    var b=el("button","epb",e.n);b.onclick=function(){load(i,startAt(i),true)};
    btns.push(b);list.appendChild(b);
  });
  pv.onclick=function(){if(cur>0)load(cur-1,startAt(cur-1),true)};
  nx.onclick=function(){if(cur<eps.length-1)load(cur+1,startAt(cur+1),true)};
  vd.ontimeupdate=function(){
    var n=Date.now();
    if(n-last>5000){last=n;save()}
    if(vd.duration>0&&vd.currentTime/vd.duration>.92&&!doneMark[cur]){doneMark[cur]=1;donePos(a.id,cur+1);marks()}
  };
  vd.onpause=save;
  window._wsave=save;
  vd.onended=function(){
    doneMark[cur]=1;donePos(a.id,cur+1);marks();
    if(prefs().autonext&&cur<eps.length-1)load(cur+1,0,true);
  };
  vd.onerror=function(){fail("This video couldn't be loaded. The server may be unavailable.")};
  load(cur,startAt(cur),false);
}
function pWatch(v,id){
  var e=getEntry(id),act=e?activeSrv(e):[];
  if(!act.length){location.hash="#a/"+id;return}
  var a=e.a,sel=jget("ha-sel",{})[id],ix=0,first=true,forced=false;
  act.forEach(function(s,i){if(s.id===sel)ix=i});
  v.appendChild(backBtn());v.appendChild(el("h1","pt",a.t));
  var bar=el("div","chips"),host=el("div","pl");
  v.appendChild(bar);v.appendChild(host);
  var pos0=prefs().resume?(getPos(id)||{ep:1,t:0}):{ep:1,t:0};
  function fail(msg){
    if(WT){clearInterval(WT);WT=null}
    host.innerHTML="";host.appendChild(el("div","note",msg));
    if(act.length>1){var nb=el("button","btn","Try next server");nb.onclick=function(){start((ix+1)%act.length,true)};host.appendChild(nb)}
    var ex=el("a","btn ghost","Open source outside the app");ex.href=extUrl(act[ix]);ex.target="_blank";ex.rel="noopener";host.appendChild(ex);
  }
  function start(i,inapp){
    if(inapp)forced=true;
    ix=i;var s=act[i],sl=jget("ha-sel",{});sl[id]=s.id;jset("ha-sel",sl);
    if(WT){clearInterval(WT);WT=null}
    host.innerHTML="";
    Array.prototype.forEach.call(bar.children,function(b,k){b.className="chip"+(k===i?" on":"")});
    var pos=first?pos0:(getPos(id)||pos0);first=false;
    if(prefs().player!=="app"&&!forced&&(s.type==="ytlist"||s.type==="ytvideo")){
      host.appendChild(el("div","note","YouTube sources open in the YouTube app or your browser."));
      var o=el("a","btn","Open "+srcLabel(s));o.href=extUrl(s);o.target="_blank";o.rel="noopener";
      o.onclick=function(){saveProg(a,pos.ep||1)};host.appendChild(o);
      var ia=el("button","btn ghost","Play in app instead");ia.onclick=function(){start(i,true)};host.appendChild(ia);
      return;
    }
    if(s.type==="ytlist"||s.type==="ytvideo"){yt(s,a,host,pos,fail);return}
    if(s.type==="eps"){
      var sf=[],eps2=s.ref.map(function(ep){
        var b="e"+ep.n+"_",seen={};
        ep.srcs.forEach(function(x){(x.subs||[]).forEach(function(t){if(!seen[t.u]){seen[t.u]=1;sf.push({name:b+t.name,label:t.name,u:t.u})}})});
        return{n:"Episode "+ep.n,t:ep.t||"",b:b,alts:ep.srcs,u:ep.srcs[0].u};
      });
      vid(a,host,eps2,pos,fail,sf);return;
    }
    if(s.type==="stream"){vid(a,host,s.ref.map(function(u,k){return{n:"Episode "+(k+1),u:u,b:u.split("?")[0].split("/").pop().replace(/\.[^.]+$/,"")}}),pos,fail,s.subs||[]);return}
    host.appendChild(el("div","note","Loading episodes..."));
    fetch("https://archive.org/metadata/"+encodeURIComponent(s.ref)).then(function(r){return r.json()}).then(function(j){
      var all=j.files||[];
      var fs=all.filter(function(f){return /\.(mp4|m4v|webm|ogv)$/i.test(f.name)&&!/thumb/i.test(f.name)});
      var mp=fs.filter(function(f){return /\.(mp4|m4v)$/i.test(f.name)});
      if(mp.length)fs=mp;
      fs.sort(function(x,y){return x.name.localeCompare(y.name,undefined,{numeric:true})});
      var base="https://archive.org/download/"+encodeURIComponent(s.ref)+"/";
      function url(n){return base+n.split("/").map(encodeURIComponent).join("/")}
      var eps=fs.map(function(f,k){var b=f.name.replace(/\.[^.]+$/,"");return{n:"Episode "+(k+1),t:b.split("/").pop().replace(/[_.]+/g," ").slice(0,40),u:url(f.name),b:b}});
      var subs=all.filter(function(f){return /\.(vtt|srt)$/i.test(f.name)}).map(function(f){return{name:f.name,u:url(f.name)}});
      if(!eps.length){fail("No playable video files found in this item.");return}
      vid(a,host,eps,pos,fail,subs);
    }).catch(function(){fail("Can't load this server. Check your internet or try another server.")});
  }
  act.forEach(function(s,i){
    var b=el("button","chip",s.name);b.onclick=function(){start(i)};bar.appendChild(b);
  });
  start(ix,false);
}

if(document.addEventListener)document.addEventListener("visibilitychange",function(){if(document.hidden&&window._wsave)window._wsave()});
