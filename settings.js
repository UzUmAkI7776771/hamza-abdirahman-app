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
function normUrl(u){
  u=String(u||"").trim();
  if(!u)throw new Error("Paste a link first.");
  if(/^http:\/\//i.test(u))throw new Error("Use https:// (http links are blocked for security).");
  if(!/^https:\/\//i.test(u))throw new Error("The link must start with https://");
  var m=u.match(/^https:\/\/github\.com\/([^\/]+)\/([^\/]+)\/(?:blob|raw)\/(.+)$/i);
  if(m)return"https://raw.githubusercontent.com/"+m[1]+"/"+m[2]+"/"+m[3].replace(/[?#].*$/,"");
  if(/^https:\/\/github\.com\//i.test(u)){
    if(/^https:\/\/github\.com\/[^\/]+\/[^\/]+?(\.git)?\/?$/i.test(u))throw new Error("That's a GitHub project page, not a JSON file. Open the .json file on GitHub, tap Raw, and paste that link.");
    throw new Error("That's a GitHub web page. Open the .json file, tap Raw, and paste that link.");
  }
  try{new URL(u)}catch(e){throw new Error("That isn't a valid link.")}
  return u;
}
function fetchJson(u){
  return fetch(u,{cache:"no-store"}).then(function(r){
    if(!r.ok)throw new Error("HTTP "+r.status+(r.statusText?" "+r.statusText:"")+(r.status===404?" (file not found, check the link)":""));
    return r.text();
  },function(){
    throw new Error("Network or CORS error: the server can't be reached, or it doesn't allow web apps to read this file. Files on GitHub Pages and raw.githubusercontent.com work.");
  }).then(function(tx){
    if(tx.length>3e6)throw new Error("File is too large (over 3 MB).");
    if(/^\s*</.test(tx))throw new Error("This link returned a web page (HTML), not JSON. On GitHub use the Raw link.");
    try{return JSON.parse(tx)}catch(e){throw new Error("Invalid JSON: "+e.message)}
  });
}
function newer(a,b){
  var x=String(a).split("."),y=String(b).split(".");
  for(var i=0;i<3;i++){var p=+x[i]||0,q=+y[i]||0;if(p!==q)return p>q}
  return false;
}
function slug(s){return String(s).toLowerCase().replace(/[^\w.-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)}
function parseHA(j,base){
  var list=Array.isArray(j)?j:j.extensions,name=Array.isArray(j)?"Repository":(j.name||"Repository"),desc=Array.isArray(j)?"":(j.description||"");
  var ext=[],skip=[];
  list.slice(0,300).forEach(function(x,i){
    var label="Entry "+(i+1)+(x&&x.name?" ("+x.name+")":""),why="";
    if(!x||typeof x!=="object"){skip.push(label+": not an object");return}
    var id=String(x.id||slug(x.name||"")),url="";
    if(x.url)try{url=new URL(String(x.url),base).href}catch(e){}
    if(!/^[\w.-]{1,60}$/.test(id))why="missing or invalid id";
    else if(!x.name)why="missing name";
    else if(!x.url)why="missing url";
    else if(!/^https:\/\//.test(url))why="url must be https";
    if(why){skip.push(label+": "+why);return}
    ext.push({id:id,name:String(x.name).slice(0,60),version:String(x.version||"0.0.0").slice(0,20),description:String(x.description||"").slice(0,200),author:String(x.author||"").slice(0,60),url:url});
  });
  return{name:String(name).slice(0,60),description:String(desc).slice(0,200),extensions:ext,skipped:skip,items:[]};
}
var FORMATS=[
 {id:"ha",label:"H&A extension repository",ok:1,detect:function(j){return Array.isArray(j)||(j&&Array.isArray(j.extensions))},parse:parseHA},
 {id:"cloudstream",label:"CloudStream repository",ok:0,
  why:"CloudStream extensions are compiled Android plugins (.cs3). They only run inside the CloudStream app, not in a web app.",
  detect:function(j){return j&&!Array.isArray(j)&&(j.pluginLists||j.manifestVersion)},
  parse:function(j){return{name:j.name||"CloudStream repository",description:j.description||"",extensions:[],skipped:[],items:(Array.isArray(j.pluginLists)?j.pluginLists:[]).slice(0,5).map(function(u){return"Plugin list: "+u})}}},
 {id:"nuvio",label:"Nuvio provider repository",ok:0,
  why:"Nuvio providers are JavaScript scrapers that need Nuvio's own runtime and mostly pull from third-party sites. This app only runs data-only lists of authorized sources.",
  detect:function(j){return j&&!Array.isArray(j)&&Array.isArray(j.scrapers)},
  parse:function(j){return{name:j.name||"Nuvio repository",description:j.description||"",extensions:[],skipped:[],items:j.scrapers.slice(0,5).map(function(s){return(s&&s.name||"Provider")+" v"+(s&&s.version||"?")})}}}
];
function inspectRepo(j,base){
  if(!j||typeof j!=="object")throw new Error("The file isn't a JSON object or list.");
  var f=FORMATS.filter(function(x){return x.detect(j)})[0];
  if(!f)throw new Error("Unknown repository format. Found: "+(Object.keys(j).slice(0,8).join(", ")||"nothing")+". Supported: H&A (a list named \"extensions\"). Recognized but unsupported: CloudStream, Nuvio.");
  var d=f.parse(j,base);
  d.url=base;d.format=f.id;d.label=f.label;d.supported=!!f.ok;d.why=f.why||"";
  return d;
}
var VID=/^https:\/\/\S+\.(mp4|m4v|webm|m3u8)(\?\S*)?$/i,SUBR=/^https:\/\/\S+\.(vtt|srt)(\?\S*)?$/i;
function cleanSubs(a){
  var o=[];
  (Array.isArray(a)?a:[]).slice(0,20).forEach(function(t){
    var u=String(t&&t.link||"");
    if(SUBR.test(u))o.push({name:String(t.name||u.split("?")[0].split("/").pop()).slice(0,40),u:u});
  });
  return o;
}
function cleanSrc(s){
  var u=String(s&&s.link||"");
  if(!VID.test(u))return null;
  var H=null;
  if(s.headers&&typeof s.headers==="object"){
    var ks=Object.keys(s.headers).slice(0,10);
    for(var i=0;i<ks.length;i++){
      var v=s.headers[ks[i]];
      if(!/^[\w-]{1,40}$/.test(ks[i])||typeof v!=="string"||v.length>300)return null;
    }
    if(ks.length){
      if(!/\.m3u8(\?|$)/i.test(u))return null;
      H={};ks.forEach(function(k){H[k]=s.headers[k]});
    }
  }
  return{name:String(s.name||"").slice(0,40),quality:String(s.quality||"").slice(0,12),u:u,headers:H,subs:cleanSubs(s.subtitles)};
}
function checkExt(j,m){
  if(!j||typeof j!=="object")throw new Error("Extension file isn't a JSON object.");
  if(j.id!==undefined&&String(j.id)!==m.id)throw new Error("Extension id mismatch: the file says \""+j.id+"\" but the repository says \""+m.id+"\".");
  if(!Array.isArray(j.entries))throw new Error("Extension file has no \"entries\" list.");
  var map={},n=0,bad=0;
  j.entries.slice(0,5000).forEach(function(e){
    var id=+(e&&e.anilist);
    if(!id){bad++;return}
    var ss=[];
    (Array.isArray(e.sources)?e.sources:[]).forEach(function(s){
      var p=parseSrc(String(s&&s.link||""));
      if(!p){bad++;return}
      var subs=(p.subs||[]).slice();
      if(p.type==="stream")subs=subs.concat(cleanSubs(s.subtitles));
      ss.push({type:p.type,ref:p.ref,name:String(s.name||srcLabel(p)).slice(0,50),subs:subs});
    });
    if(Array.isArray(e.episodes)){
      var eps=[];
      e.episodes.slice(0,500).forEach(function(ep,k){
        var srcs=(Array.isArray(ep&&ep.sources)?ep.sources:[]).slice(0,10).map(cleanSrc);
        bad+=srcs.filter(function(x){return!x}).length;
        srcs=srcs.filter(Boolean);
        if(!srcs.length){bad++;return}
        eps.push({n:+ep.number||k+1,t:String(ep.title||"").slice(0,60),srcs:srcs});
      });
      if(eps.length)ss.push({type:"eps",ref:eps,name:String(e.serverName||"Episodes").slice(0,50),subs:[]});
    }
    if(ss.length){map[id]=ss;n++}else bad++;
  });
  if(!n)throw new Error("No usable sources ("+bad+" entries or links rejected). Links must be YouTube, Internet Archive, or https .mp4/.m3u8 files, and each entry needs a numeric \"anilist\" id.");
  return{map:map,count:n,rejected:bad};
}
function installExt(m,repo){
  return fetchJson(m.url).then(function(j){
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
    fetchJson(r.url).then(function(j){RC[r.url]={st:"ok",d:inspectRepo(j,r.url)}}).catch(function(e){RC[r.url]={st:"err",e:e.message||"error"}}).then(function(){if(--n===0)done()});
  });
}
function availableUpdate(x){
  var f=null;
  Object.keys(RC).forEach(function(u){
    var c=RC[u];
    if(c.st==="ok"&&c.d.supported)c.d.extensions.forEach(function(m){if(m.id===x.id&&newer(m.version,x.version)&&(!f||newer(m.version,f.version)))f=m});
  });
  return f;
}
function tExt(b){
  var iv="",pv=null,perr="",open={};
  function draw(){
    b.innerHTML="";
    b.appendChild(el("h3",0,"Repositories"));
    var rs=repos();
    if(!rs.length)b.appendChild(el("div","note","No repositories yet. Add the https link to an extension repository (a JSON file)."));
    rs.forEach(function(r){
      var c=RC[r.url],st=!c||c.st==="load"?"Loading...":c.st==="ok"?(c.d.supported?c.d.extensions.length+" extensions":"Unsupported: "+c.d.label):"Couldn't load: "+c.e;
      var bt=el("div","srow"),dt=el("button","mini",open[r.url]?"Hide":"Details"),rm=el("button","mini","Remove");
      dt.onclick=function(){open[r.url]=!open[r.url];draw()};
      rm.onclick=function(){jset("ha-repos",repos().filter(function(x){return x.url!==r.url}));delete RC[r.url];draw()};
      bt.appendChild(dt);bt.appendChild(rm);
      var rw=row(r.name||r.url,st,bt);rw.appendChild(el("small","u",r.url));
      if(open[r.url]&&c&&c.st==="ok"){
        if(c.d.description)rw.appendChild(el("small","u",c.d.description));
        rw.appendChild(el("small","u",c.d.extensions.length+" extensions"+(c.d.skipped.length?", "+c.d.skipped.length+" skipped":"")));
        c.d.skipped.slice(0,5).forEach(function(t){rw.appendChild(el("small","u",t))});
      }
      b.appendChild(rw);
    });
    var inp=el("input","in");inp.type="url";inp.value=iv;inp.placeholder="https://example.com/repository.json";
    inp.oninput=function(){iv=inp.value};
    var chk=el("button","btn","Check repository");
    chk.onclick=function(){
      var u;
      try{u=normUrl(inp.value)}catch(e){pv=null;perr=e.message;draw();return}
      if(repos().some(function(x){return x.url===u})){pv=null;perr="That repository is already added.";draw();return}
      chk.textContent="Checking...";
      fetchJson(u).then(function(j){pv=inspectRepo(j,u);perr=""}).catch(function(e){pv=null;perr=e.message||"error"}).then(draw);
    };
    b.appendChild(inp);b.appendChild(chk);
    if(pv){
      var g=el("div","grp");
      g.appendChild(el("h4",0,pv.name));
      if(pv.description)g.appendChild(el("div","meta",pv.description));
      g.appendChild(el("div","meta",pv.url));
      g.appendChild(el("div","meta","Format: "+pv.label+(pv.supported?"":" (not supported)")));
      if(!pv.supported)g.appendChild(el("div","meta",pv.why));
      else g.appendChild(el("div","meta",pv.extensions.length+" extensions"+(pv.skipped.length?", "+pv.skipped.length+" entries skipped":"")));
      pv.items.forEach(function(t){g.appendChild(el("div","meta","\u2022 "+t))});
      pv.extensions.slice(0,8).forEach(function(m){g.appendChild(el("div","meta","\u2022 "+m.name+" v"+m.version))});
      pv.skipped.slice(0,5).forEach(function(t){g.appendChild(el("div","meta","\u26A0 "+t))});
      var ad=el("button","btn","Add this repository"),cn=el("button","btn ghost",pv.supported?"Cancel":"Close");
      ad.onclick=function(){
        var r=repos();r.push({url:pv.url,name:pv.name});jset("ha-repos",r);
        RC[pv.url]={st:"ok",d:pv};iv="";pv=null;draw();
      };
      cn.onclick=function(){pv=null;draw()};
      if(pv.supported)g.appendChild(ad);
      g.appendChild(cn);b.appendChild(g);
    }
    b.appendChild(el("div","note",perr||"Extensions are data-only lists of video links. No code runs. Only add repositories that offer content you're authorized to stream."));

    b.appendChild(el("h3",0,"Installed"));
    var ex=exts(),ks=Object.keys(ex);
    if(!ks.length)b.appendChild(el("div","note","No extensions installed."));
    ks.forEach(function(k){
      var x=ex[k],up=availableUpdate(x),g2=el("div","grp");
      g2.appendChild(el("h4",0,x.name));
      g2.appendChild(el("div","meta","v"+x.version+(x.author?" by "+x.author:"")+" \u00b7 "+x.count+" titles"));
      if(x.description)g2.appendChild(el("div","meta",x.description));
      g2.appendChild(el("div","meta","Status: "+(x.on?"Enabled":"Disabled")+(up?" \u00b7 Update available (v"+up.version+")":" \u00b7 Up to date")));
      var bt=el("div","srow"),tg=el("button","mini",x.on?"Disable":"Enable");
      tg.onclick=function(){var e2=exts();e2[k].on=e2[k].on?0:1;jset("ha-ext",e2);draw()};
      bt.appendChild(tg);
      if(up){
        var ub=el("button","mini","Update");
        ub.onclick=function(){ub.textContent="Updating...";installExt(up,x.repo).then(draw).catch(function(e){ub.textContent="Failed: "+(e.message||"error")})};
        bt.appendChild(ub);
      }
      var un=el("button","mini","Uninstall");un.onclick=function(){uninstallExt(k);draw()};bt.appendChild(un);
      g2.appendChild(bt);b.appendChild(g2);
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
      if(!c.d.supported)return;
      c.d.extensions.forEach(function(m){
        any=true;
        var g3=el("div","grp"),inst=exts()[m.id];
        g3.appendChild(el("h4",0,m.name));
        g3.appendChild(el("div","meta","v"+m.version+(m.author?" by "+m.author:"")+" \u00b7 "+(c.d.name||"")));
        if(m.description)g3.appendChild(el("div","meta",m.description));
        var ib=el("button","btn ghost",inst?(newer(m.version,inst.version)?"Update to v"+m.version:"Installed"):"Install");
        if(!inst||newer(m.version,inst.version)){
          ib.onclick=function(){
            ib.textContent="Installing...";
            installExt(m,r.url).then(draw).catch(function(e){ib.textContent="Failed: "+(e.message||"error")});
          };
        }
        g3.appendChild(ib);b.appendChild(g3);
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
    b.appendChild(row("Default video player","External players open direct streams through Android. YouTube sources open in the YouTube app",sel([["app","In-app"],["vlc","VLC"],["mx","MX Player"],["any","Other player"]],P.player,S("player"))));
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
