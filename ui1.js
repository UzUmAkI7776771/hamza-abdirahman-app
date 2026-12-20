var HC={},HT={};
var SECS=[
 {k:"watch",t:"Available to Watch",o:["POPULARITY_DESC"],ids:1,big:1},
 {k:"trending",t:"Trending Now",o:["TRENDING_DESC"]},
 {k:"ongoing",t:"Ongoing",o:["POPULARITY_DESC"],st:"RELEASING",big:1,ep:1},
 {k:"poprel",t:"Popular Releases",o:["POPULARITY_DESC"],back:1,past:1},
 {k:"newrel",t:"Recently Released",o:["START_DATE_DESC"],past:1,pop:2000},
 {k:"soon",t:"Coming Soon",o:["POPULARITY_DESC"],st:"NOT_YET_RELEASED",big:1},
 {k:"movies",t:"Top Movies",o:["SCORE_DESC"],fm:"MOVIE",pop:10000,sc:1},
 {k:"done",t:"Recently Finished",o:["END_DATE_DESC"],st:"FINISHED",pop:3000},
 {k:"recent",t:"Recently Updated",o:["UPDATED_AT_DESC"],st:"RELEASING",pop:3000,ep:1},
 {k:"popular",t:"Popular Anime",o:["POPULARITY_DESC"]}
];
function dint(y){var d=new Date();d.setFullYear(d.getFullYear()+y);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
function sargs(s){return{o:s.o,st:s.st,pop:s.pop,fm:s.fm,sd:s.back?dint(-s.back):0,se:s.past?dint(0):0,ids:s.ids?watchIds().slice(0,100):0}}
function backBtn(){
  var b=el("button","back","\u2190 Back");
  b.onclick=function(){if(history.length>1)history.back();else location.hash="#home"};
  return b;
}
function pHome(v){
  var t=el("div","tiles");
  [["Release updates","#schedule"],["Surprise me","#random"]].forEach(function(x){
    var b=el("button","tile",x[0]);b.onclick=function(){location.hash=x[1]};t.appendChild(b);
  });
  v.appendChild(t);
  var cl=contList().filter(function(p){return !(p.a.e&&p.ep>=p.a.e)});
  if(cl.length){
    var cb=el("div"),hh=el("div","sh"),rw=el("div","row");
    hh.appendChild(el("h2",0,"Continue Watching"));cb.appendChild(hh);
    cl.forEach(function(p){rw.appendChild(contCard(p))});
    cb.appendChild(rw);v.appendChild(cb);
  }
  var io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);e.target._go()}});
  },{rootMargin:"500px"}):null;
  SECS.filter(function(s){return !s.ids||watchIds().length}).forEach(function(s){
    var box=el("div");box.style.minHeight="250px";
    box.appendChild(secHead(s));v.appendChild(box);
    box._go=function(){loadSec(s,box)};
    if(io)io.observe(box);else box._go();
  });
}
function contCard(p){
  var a=p.a,w=el("div","cw"),c=card(a,{});
  c.style.width="100%";
  var ph=c.children[0],b=el("div","ep");
  b.appendChild(el("i"));b.appendChild(document.createTextNode("EP "+p.ep));ph.appendChild(b);
  if(a.e){var bar=el("div","pbar"),f=el("span");f.style.width=Math.min(100,Math.round(p.ep/a.e*100))+"%";bar.appendChild(f);ph.appendChild(bar)}
  w.appendChild(c);
  var cb=el("button","cbtn","Continue EP "+p.ep+" \u25B6");
  cb.onclick=function(){if(getMap(a.id)){location.hash="#w/"+a.id;return}saveProg(a,p.ep);if(p.url)window.open(p.url,"_blank","noopener");else location.hash="#a/"+a.id};
  w.appendChild(cb);
  return w;
}
function secHead(s){
  var h=el("div","sh");
  h.appendChild(el("h2",0,s.t));
  var b=el("button",0,"See all \u2197");
  b.onclick=function(){location.hash="#l/"+s.k};
  h.appendChild(b);
  return h;
}
function showSec(s,box,items){
  box.innerHTML="";box.style.minHeight="";box.appendChild(secHead(s));
  var r=el("div","row"+(s.big?" big":""));
  items.forEach(function(a){r.appendChild(card(a,{ep:s.ep,sc:s.sc,sub:1}))});
  box.appendChild(r);
}
function loadSec(s,box){
  var ck=s.k+(s.ids?":"+watchIds().join(","):"");
  if(HC[ck]&&Date.now()-HT[ck]<6e5){showSec(s,box,HC[ck]);return}
  box.innerHTML="";box.appendChild(secHead(s));
  var n=el("div","note","Loading...");box.appendChild(n);
  var q=sargs(s);q.p=1;q.n=15;
  list(q).then(function(d){
    HC[ck]=d.Page.media.map(norm);HT[ck]=Date.now();showSec(s,box,HC[ck]);
  }).catch(function(){
    n.textContent="Can't load. Tap to retry.";
    n.onclick=function(){loadSec(s,box)};
  });
}
function pList(v,k){
  var s=SECS.filter(function(x){return x.k===k})[0];
  if(!s){location.hash="#home";return}
  v.appendChild(backBtn());
  v.appendChild(el("h1","pt",s.t));
  var c=sargs(s);c.ep=s.ep;c.sc=s.sc;c.sub=1;
  feed(v,c).go(true);
}
var GEN=["All","Action","Adventure","Comedy","Drama","Fantasy","Horror","Romance","Sci-Fi","Slice of Life","Sports","Mystery"];
function pSearch(v){
  v.appendChild(el("h1","pt","Search"));
  var w=el("div","pad"),q=el("input","in");
  q.type="search";q.placeholder="Search all anime";q.autocomplete="off";
  var so=el("select","in");so.style.marginTop="10px";
  [["POPULARITY_DESC","Popular"],["SCORE_DESC","Top rated"],["START_DATE_DESC","Newest"],["TRENDING_DESC","Trending"]].forEach(function(x){
    var o=el("option",0,x[1]);o.value=x[0];so.appendChild(o);
  });
  var won=false,wb=el("button","chip","\u25B6 Watchable");
  wb.style.marginTop="10px";
  w.appendChild(q);w.appendChild(so);w.appendChild(wb);v.appendChild(w);
  var c={o:["POPULARITY_DESC"],sub:1,sc:1,s:"",g:"",ids:0},ch=el("div","chips");
  v.appendChild(ch);
  var f=feed(v,c),tm=null;
  GEN.forEach(function(g,i){
    var b=el("button","chip"+(i?"":" on"),g);
    b.onclick=function(){
      Array.prototype.forEach.call(ch.children,function(x){x.classList.remove("on")});
      b.classList.add("on");c.g=i?g:"";f.go(true);
    };
    ch.appendChild(b);
  });
  wb.onclick=function(){won=!won;wb.className="chip"+(won?" on":"");c.ids=won?watchIds().slice(0,100):0;f.go(true)};
  q.oninput=function(){var t=q.value.trim();clearTimeout(tm);tm=setTimeout(function(){c.s=t;f.go(true)},450)};
  so.onchange=function(){c.o=[so.value];f.go(true)};
  f.go(true);
}
