var HC={},HT={};
var SECS=[
 {k:"trending",t:"Trending Now",o:["TRENDING_DESC"]},
 {k:"ongoing",t:"Ongoing",o:["POPULARITY_DESC"],st:"RELEASING",big:1,ep:1,sub:1,all:"View all \u2197"},
 {k:"soon",t:"Coming Soon",o:["POPULARITY_DESC"],st:"NOT_YET_RELEASED",big:1,sub:1,all:"View all \u2197"},
 {k:"recent",t:"Recently Updated",o:["UPDATED_AT_DESC"],st:"RELEASING",pop:3000,ep:1,sub:1},
 {k:"popular",t:"Popular Anime",o:["POPULARITY_DESC"],sub:1}
];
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
  SECS.forEach(function(s){var box=el("div");v.appendChild(box);loadSec(s,box)});
}
function secHead(s){
  var h=el("div","sh"+(s.big?"":" sm"));
  h.appendChild(el("h2",0,s.t));
  var b=el("button",0,s.all||"See all");
  b.onclick=function(){location.hash="#l/"+s.k};
  h.appendChild(b);
  return h;
}
function showSec(s,box,items){
  box.innerHTML="";box.appendChild(secHead(s));
  var r=el("div","row"+(s.big?" big":""));
  items.forEach(function(a){r.appendChild(card(a,s))});
  box.appendChild(r);
}
function loadSec(s,box){
  if(HC[s.k]&&Date.now()-HT[s.k]<6e5){showSec(s,box,HC[s.k]);return}
  box.innerHTML="";box.appendChild(secHead(s));
  var n=el("div","note","Loading...");box.appendChild(n);
  gql(QL,{p:1,n:15,s:null,g:null,o:s.o,st:s.st||null,pop:s.pop||null}).then(function(d){
    HC[s.k]=d.Page.media.map(norm);HT[s.k]=Date.now();showSec(s,box,HC[s.k]);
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
  feed(v,{o:s.o,st:s.st,pop:s.pop,ep:s.ep,sub:1}).go(true);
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
  w.appendChild(q);w.appendChild(so);v.appendChild(w);
  var c={o:["POPULARITY_DESC"],sub:1,sc:1,s:"",g:""},ch=el("div","chips");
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
  q.oninput=function(){var t=q.value.trim();clearTimeout(tm);tm=setTimeout(function(){c.s=t;f.go(true)},450)};
  so.onchange=function(){c.o=[so.value];f.go(true)};
  f.go(true);
}
