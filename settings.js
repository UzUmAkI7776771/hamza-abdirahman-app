function row(label,desc,ctl){
  var r=el("div","rw"),t=el("div");
  t.appendChild(el("b",0,label));if(desc)t.appendChild(el("small",0,desc));
  r.appendChild(t);if(ctl)r.appendChild(ctl);
  return r;
}
function sw(on,cb){
  var b=el("button","sw"+(on?" on":""));
  b.setAttribute("role","switch");
  b.onclick=function(){on=!on;b.className="sw"+(on?" on":"");cb(on)};
  return b;
}
function sel(opts,cur,cb){
  var s=el("select","sl");
  opts.forEach(function(o){var x=el("option",0,o[1]);x.value=String(o[0]);if(String(o[0])===String(cur))x.selected=true;s.appendChild(x)});
  s.onchange=function(){cb(s.value)};
  return s;
}
function pSettings(v,tab){
  tab=tab||"servers";
  v.appendChild(backBtn());
  v.appendChild(el("h1","pt","Playback & Streaming"));
  var bar=el("div","chips");
  [["servers","Servers"],["ext","Extensions"],["prefs","Preferences"]].forEach(function(t){
    var b=el("button","chip"+(t[0]===tab?" on":""),t[1]);
    b.onclick=function(){location.hash="#s/"+t[0]};bar.appendChild(b);
  });
  v.appendChild(bar);
  var body=el("div","sec");v.appendChild(body);
  if(tab==="ext")tExt(body);else if(tab==="prefs")tPrefs(body);else tServers(body);
}

/* ---------- Servers ---------- */
function tServers(b){
  var DS={yt:"Official YouTube channels and playlists",archive:"Public-domain and Creative Commons video",stream:"Direct https video links (.mp4 / .m3u8)"};
  function draw(){
    b.innerHTML="";
    b.appendChild(el("h3",0,"Server types"));
    var off=provOff();
    Object.keys(PROV).forEach(function(k){
      b.appendChild(row(PROV[k],DS[k],sw(!off[k],function(on){setProv(k,on);draw()})));
    });
    b.appendChild(el("h3",0,"My servers"));
    var ids=Object.keys(mapAll());
    if(!ids.length)b.appendChild(el("div","note","No servers yet. Add one below, or open an anime and tap Add a video source."));
    ids.forEach(function(id){
      var e=getEntry(id),g=el("div","grp");
      g.appendChild(el("h4",0,e.a.t));g.appendChild(srvList(id,draw));b.appendChild(g);
    });
    b.appendChild(el("h3",0,"Add a server"));
    addUI(b,draw);
  }
  draw();
}
function addUI(b,draw){
  var box=el("div"),q=el("input","in"),out=el("div"),tm=null;
  q.type="search";q.placeholder="Search an anime to add a server to";
  box.appendChild(q);box.appendChild(out);b.appendChild(box);
  q.oninput=function(){
    clearTimeout(tm);
    var t=q.value.trim();
    if(!t){out.innerHTML="";return}
    tm=setTimeout(function(){
      out.innerHTML="";out.appendChild(el("div","note","Searching..."));
      list({s:t,p:1,n:6,o:["SEARCH_MATCH"]}).then(function(d){
        out.innerHTML="";
        d.Page.media.map(norm).forEach(function(a){
          var r=el("button","btn ghost",a.t);
          r.onclick=function(){
            box.innerHTML="";box.appendChild(el("h4",0,a.t));
            var f=el("div");box.appendChild(f);srcForm(a,f,draw);
          };
          out.appendChild(r);
        });
        if(!d.Page.media.length)out.appendChild(el("div","note","No anime found."));
      }).catch(function(){out.innerHTML="";out.appendChild(el("div","note","Search failed. Try again."))});
    },400);
  };
}

/* ---------- Extensions (data-only, no code is executed) ---------- */
var RC={};
function repos(){return jget("ha-repos",[])}
function fj(u){
  return fetch(u,{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()});
}
function okUrl(u){return /^https:\/\/\S+$/.test(String(u||""))}
function newer(a,b){
  var x=String(a).split("."),y=String(b).split(".");
  for(var i=0;i<3;i++){var p=+x[i]||0,q=+y[i]||0;if(p!==q)return p>q}
  return false;
}
function checkRepo(j){
  if(!j||!Array.isArray(j.extensions))throw new Error("Not a valid repository (no extensions list)");
  return{name:String(j.name||"Repository").slice(0,60),extensions:j.extensions.filter(function(x){
    return x&&/^[\w.-]{1,60}$/.test(String(x.id))&&x.name&&x.version&&okUrl(x.url);
  }).slice(0,200).map(function(x){
    return{id:String(x.id),name:String(x.name).slice(0,60),version:String(x.version).slice(0,20),description:String(x.description||"").slice(0,200),author:String(x.author||"").slice(0,60),url:String(x.url)};
  })};
}
function checkExt(j,m){
  if(!j||String(j.id)!==m.id||!Array.isArray(j.entries))throw new Error("Invalid extension file");
  var map={},n=0;
  j.entries.slice(0,5000).forEach(function(e){
    var id=+e.anilist;
    if(!id||!Array.isArray(e.sources))return;
    var ss=e.sources.map(function(s){
      var p=parseSrc(String(s&&s.link||""));
      return p?{type:p.type,ref:p.ref,name:String(s.name||srcLabel(p)).slice(0,50)}:null;
    }).filter(Boolean);
    if(ss.length){map[id]=ss;n++}
  });
  if(!n)throw new Error("Extension has no valid sources");
  return{map:map,count:n};
}
function installExt(m,repo){
  return fj(m.url).then(function(j){
    var r=checkExt(j,m),ex=exts(),old=ex[m.id];
    ex[m.id]={id:m.id,name:m.name,version:m.version,description:m.description,author:m.author,repo:repo,on:old?old.on:1,map:r.map,count:r.count,ts:Date.now()};
    jset("ha-ext",ex);
    var rm=jget("ha-rm",{});
    Object.keys(rm).forEach(function(k){if(k.split("|")[1]===m.id)delete rm[k]});
    jset("ha-rm",rm);
  });
}
function uninstallExt(id){
  var ex=exts();delete ex[id];jset("ha-ext",ex);
  var m=mapAll();
  Object.keys(m).forEach(function(k){
    var e=getEntry(k);
    e.servers=e.servers.filter(function(s){return s.ext!==id});
    putEntry(k,e);
  });
}
function loadRepos(done){
  var rs=repos(),n=rs.length;
  if(!n){done();return}
  rs.forEach(function(r){
    RC[r.url]={st:"load"};
    fj(r.url).then(function(j){RC[r.url]={st:"ok",d:checkRepo(j)}}).catch(function(e){RC[r.url]={st:"err",e:e.message||"error"}}).then(function(){if(--n===0)done()});
  });
}
function availableUpdate(x){
  var f=null;
  Object.keys(RC).forEach(function(u){
    var c=RC[u];
    if(c.st==="ok")c.d.extensions.forEach(function(m){if(m.id===x.id&&newer(m.version,x.version)&&(!f||newer(m.version,f.version)))f=m});
  });
  return f;
}
function tExt(b){
  var alive=true;
  function draw(){
    b.innerHTML="";
    b.appendChild(el("h3",0,"Repositories"));
    var rs=repos();
    if(!rs.length)b.appendChild(el("div","note","No repositories yet. Add the https link to an extension repository (a JSON file)."));
    rs.forEach(function(r){
      var c=RC[r.url],st=!c||c.st==="load"?"Loading...":c.st==="ok"?c.d.extensions.length+" extensions":"Couldn't load ("+c.e+")";
      var rm=el("button","mini","Remove");
      rm.onclick=function(){jset("ha-repos",repos().filter(function(x){return x.url!==r.url}));delete RC[r.url];draw()};
      var rw=row(r.name||r.url,st,rm);rw.appendChild(el("small","u",r.url));b.appendChild(rw);
    });
    var inp=el("input","in");inp.type="url";inp.placeholder="https://example.com/repository.json";
    var msg=el("div","note","Extensions are data-only lists of video links. No code runs. Only add repositories that offer content you're authorized to stream.");
    var add=el("button","btn","Add repository");
    add.onclick=function(){
      var u=inp.value.trim();
      if(!okUrl(u)){msg.textContent="Use a full https:// link.";return}
      if(repos().some(function(x){return x.url===u})){msg.textContent="That repository is already added.";return}
      msg.textContent="Checking repository...";
      fj(u).then(function(j){
        var d=checkRepo(j),r=repos();r.push({url:u,name:d.name});jset("ha-repos",r);
        RC[u]={st:"ok",d:d};draw();
      }).catch(function(e){msg.textContent="Couldn't add it: "+(e.message||"error")+". The file must be public JSON on an https site that allows access."});
    };
    b.appendChild(inp);b.appendChild(add);b.appendChild(msg);

    b.appendChild(el("h3",0,"Installed"));
    var ex=exts(),ks=Object.keys(ex);
    if(!ks.length)b.appendChild(el("div","note","No extensions installed."));
    ks.forEach(function(k){
      var x=ex[k],up=availableUpdate(x),g=el("div","grp");
      g.appendChild(el("h4",0,x.name));
      g.appendChild(el("div","meta","v"+x.version+(x.author?" by "+x.author:"")+" \u00b7 "+x.count+" titles"));
      if(x.description)g.appendChild(el("div","meta",x.description));
      g.appendChild(el("div","meta","Status: "+(x.on?"Enabled":"Disabled")+(up?" \u00b7 Update available (v"+up.version+")":" \u00b7 Up to date")));
      var bt=el("div","srow");
      var tg=el("button","mini",x.on?"Disable":"Enable");
      tg.onclick=function(){var e2=exts();e2[k].on=e2[k].on?0:1;jset("ha-ext",e2);draw()};
      bt.appendChild(tg);
      if(up){
        var ub=el("button","mini","Update");
        ub.onclick=function(){ub.textContent="Updating...";installExt(up,x.repo).then(draw).catch(function(e){ub.textContent="Failed: "+(e.message||"error")})};
        bt.appendChild(ub);
      }
      var un=el("button","mini","Uninstall");un.onclick=function(){uninstallExt(k);draw()};bt.appendChild(un);
      g.appendChild(bt);b.appendChild(g);
    });

    b.appendChild(el("h3",0,"Available"));
    var any=false;
    rs.forEach(function(r){
      var c=RC[r.url];
      if(!c||c.st==="load"){b.appendChild(el("div","note","Loading "+(r.name||r.url)+"..."));return}
      if(c.st==="err"){
        var rt=el("button","btn ghost","Retry "+(r.name||"repository"));
        rt.onclick=function(){loadRepos(draw);draw()};b.appendChild(rt);return;
      }
      c.d.extensions.forEach(function(m){
        any=true;
        var g=el("div","grp"),inst=exts()[m.id];
        g.appendChild(el("h4",0,m.name));
        g.appendChild(el("div","meta","v"+m.version+(m.author?" by "+m.author:"")+" \u00b7 "+(c.d.name||"")));
        if(m.description)g.appendChild(el("div","meta",m.description));
        var ib=el("button","btn ghost",inst?(newer(m.version,inst.version)?"Update to v"+m.version:"Installed"):"Install");
        if(!inst||newer(m.version,inst.version)){
          ib.onclick=function(){
            ib.textContent="Installing...";
            installExt(m,r.url).then(draw).catch(function(e){ib.textContent="Failed: "+(e.message||"error")});
          };
        }
        g.appendChild(ib);b.appendChild(g);
      });
    });
    if(rs.length&&!any)b.appendChild(el("div","note","No extensions available in your repositories."));
  }
  draw();
  loadRepos(function(){if(b.parentNode)draw()});
}

/* ---------- Preferences ---------- */
function tPrefs(b){
  function draw(){
    var P=prefs();b.innerHTML="";
    var note=el("div","note","Saved automatically on this phone.");b.appendChild(note);
    function ok(){note.textContent="Saved"}
    function S(k,conv){return function(val){setPref(k,conv?conv(val):val);ok()}}
    b.appendChild(el("h3",0,"Playback"));
    b.appendChild(row("Default video player","In-app player, or open sources in YouTube / your browser",sel([["app","In-app"],["external","External"]],P.player,S("player"))));
    b.appendChild(row("Preferred quality","Applies to HLS streams and YouTube (YouTube may override it)",sel([["auto","Auto"],["1080","1080p"],["720","720p"],["480","480p"],["360","360p"]],P.quality,S("quality"))));
    b.appendChild(row("Auto-play next episode","Start the next episode when one ends",sw(!!P.autonext,S("autonext",function(x){return x?1:0}))));
    b.appendChild(row("Resume where I left off","Reopen episodes at your last position",sw(!!P.resume,S("resume",function(x){return x?1:0}))));
    b.appendChild(el("h3",0,"Audio & speed"));
    b.appendChild(row("Playback speed","",sel([[0.5,"0.5x"],[0.75,"0.75x"],[1,"1x"],[1.25,"1.25x"],[1.5,"1.5x"],[2,"2x"]],P.speed,S("speed",parseFloat))));
    b.appendChild(row("Start muted","",sw(!!P.muted,S("muted",function(x){return x?1:0}))));
    b.appendChild(el("h3",0,"Subtitles"));
    b.appendChild(row("Show subtitles","When the source provides them",sw(!!P.subs,S("subs",function(x){return x?1:0}))));
    b.appendChild(row("Subtitle language","",sel([["en","English"],["ar","Arabic"],["es","Spanish"],["fr","French"],["de","German"],["id","Indonesian"],["pt","Portuguese"],["ru","Russian"],["tr","Turkish"],["ja","Japanese"]],P.sublang,S("sublang"))));
    b.appendChild(row("Subtitle size","In-app player",sel([["s","Small"],["m","Medium"],["l","Large"]],P.subsize,S("subsize"))));
    var rs=el("button","btn ghost","Reset to defaults"),sure=false;
    rs.onclick=function(){
      if(!sure){sure=true;rs.textContent="Tap again to confirm";return}
      jset("ha-pref",{});draw();
    };
    b.appendChild(rs);
  }
  draw();
}
