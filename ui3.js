function progBox(a,url){
  var w=el("div","prog");
  function draw(){
    w.innerHTML="";
    var p=getProg(a.id);
    if(!p){
      var s=el("button","btn ghost","Track my episode progress");
      s.onclick=function(){saveProg(a,1,url);draw()};
      w.appendChild(s);return;
    }
    var r=el("div","pr"),mi=el("button","pb","\u2212"),pl=el("button","pb","+");
    var lb=el("span",0,"Episode "+p.ep+(a.e?" of "+a.e:""));
    mi.onclick=function(){if(p.ep>1){saveProg(a,p.ep-1);draw()}};
    pl.onclick=function(){if(!a.e||p.ep<a.e){saveProg(a,p.ep+1);draw()}};
    r.appendChild(mi);r.appendChild(lb);r.appendChild(pl);w.appendChild(r);
    if(p.url){
      var c=el("a","btn","Continue episode "+p.ep);
      c.href=p.url;c.target="_blank";c.rel="noopener";
      c.onclick=function(){saveProg(a,p.ep)};
      w.appendChild(c);
    }
    var rm=el("button","btn ghost","Stop tracking");
    rm.onclick=function(){delProg(a.id);draw()};
    w.appendChild(rm);
  }
  draw();
  return{el:w,draw:draw};
}
function pDet(v,id){
  if(!id){location.hash="#home";return}
  v.appendChild(backBtn());
  var box=el("div");v.appendChild(box);
  box.appendChild(el("div","note","Loading..."));
  gql(QD,{id:id}).then(function(d){
    var m=d.Media,a=norm(m);box.innerHTML="";
    var h=el("div","hero");
    if(a.img){var im=el("img");im.src=a.img;im.alt="";h.appendChild(im)}
    var w=el("div");w.appendChild(el("h1",0,a.t));
    var mt=el("div","meta");
    if(a.sc){mt.appendChild(el("b",0,"\u2605 "+(a.sc/10).toFixed(1)));mt.appendChild(document.createTextNode(" / 10"))}
    var bits=[a.f,a.e?a.e+(a.e===1?" episode":" episodes"):"Episodes unknown",a.st,a.y].filter(Boolean);
    mt.appendChild(el("div",0,bits.join(", ")));
    var sd=m.studios&&m.studios.nodes&&m.studios.nodes[0];
    var ex=[sd?sd.name:"",m.duration?m.duration+" min per episode":""].filter(Boolean);
    if(ex.length)mt.appendChild(el("div",0,ex.join(", ")));
    w.appendChild(mt);h.appendChild(w);box.appendChild(h);
    if(a.g.length){var tg=el("div","tags");a.g.forEach(function(g){tg.appendChild(el("span",0,g))});box.appendChild(tg)}
    box.appendChild(el("p","desc",(m.description||"No description yet.").replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g,"")));
    var links=(m.externalLinks||[]).filter(function(l){return l.type==="STREAMING"&&/^https?:/.test(l.url)});
    if(!links.length)links=[{site:"",url:"https://www.google.com/search?q="+encodeURIComponent(a.t+" anime where to watch")}];
    var pg=progBox(a,links[0].url);
    box.appendChild(pg.el);
    syncExt(a);
    box.appendChild(srcBox(a));
    var acts=el("div","acts");
    links.forEach(function(l){
      var x=el("a","btn",l.site?"Watch on "+l.site:"Find where to watch");
      x.href=l.url;x.target="_blank";x.rel="noopener";
      x.onclick=function(){var p=getProg(a.id);saveProg(a,p?p.ep:1,l.url);pg.draw()};
      acts.appendChild(x);
    });
    var lb=el("button","btn ghost");
    function sl(){lb.textContent=inList(a.id)?"Remove from Library":"Add to Library"}
    sl();lb.onclick=function(){toggle(a);sl()};
    acts.appendChild(lb);box.appendChild(acts);
  }).catch(function(e){
    box.innerHTML="";
    box.appendChild(el("div","note","Can't load this anime ("+((e&&e.message)||"error")+")."));
    var rb=el("button","more","Retry");rb.onclick=route;box.appendChild(rb);
  });
}
var TABS=[
 ["home","Home",'<path d="M12 4.5 21 9l-9 4.5L3 9z"/><path d="M3 13l9 4.5 9-4.5"/>'],
 ["search","Search",'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'],
 ["schedule","Schedule",'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>'],
 ["library","Library",'<path d="M7 3h10a1 1 0 0 1 1 1v17l-6-4-6 4V4a1 1 0 0 1 1-1z"/>'],
 ["random","Random",'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r=".6"/><circle cx="15.5" cy="8.5" r=".6"/><circle cx="12" cy="12" r=".6"/><circle cx="8.5" cy="15.5" r=".6"/><circle cx="15.5" cy="15.5" r=".6"/>'],
 ["profile","Profile",'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>']
];
var PAGES={home:pHome,search:pSearch,schedule:pSched,library:pLib,random:pRand,profile:pProf};
var tab="home",SC={},cur="";
function buildNav(){
  var n=$("nav");
  TABS.forEach(function(t){
    var b=el("button");b.id="n-"+t[0];
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+t[2]+'</svg><span>'+t[1]+'</span>';
    b.onclick=function(){
      if((location.hash||"#home")==="#"+t[0])window.scrollTo({top:0,behavior:"smooth"});
      else location.hash="#"+t[0];
    };
    n.appendChild(b);
  });
}
function setNav(){TABS.forEach(function(t){$("n-"+t[0]).classList.toggle("on",t[0]===tab)})}
function route(){
  if(WT){clearInterval(WT);WT=null}
  var pvd=document.querySelector&&document.querySelector("video");if(pvd)pvd.pause();
  window._wsave=null;
  if(cur)SC[cur]=window.scrollY;
  cur=location.hash||"#home";
  var h=cur.slice(1).split("/"),k=h[0],v=$("app");
  v.innerHTML="";
  if(k==="a"){pDet(v,parseInt(h[1],10)||0)}
  else if(k==="w"){pWatch(v,parseInt(h[1],10)||0)}
  else if(k==="s"){tab="profile";pSettings(v,h[1])}
  else if(k==="l"){tab="home";pList(v,h[1])}
  else if(PAGES[k]){tab=k;PAGES[k](v)}
  else{location.hash="#home";return}
  setNav();
  var y=SC[cur]||0;
  window.scrollTo(0,y);
  if(y)setTimeout(function(){window.scrollTo(0,y)},300);
}
window.addEventListener("hashchange",route);
buildNav();route();
