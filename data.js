function $(i){return document.getElementById(i)}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var API="https://graphql.anilist.co";
var LF="id title{english romaji}format episodes status seasonYear averageScore genres coverImage{large}nextAiringEpisode{episode}";
var QD="query($id:Int){Media(id:$id,type:ANIME){"+LF+" description(asHtml:false) duration studios(isMain:true){nodes{name}} externalLinks{site url type}}}";
var QR="query($p:Int){Page(page:$p,perPage:1){media(type:ANIME,sort:POPULARITY_DESC,isAdult:false){"+LF+"}}}";
var QS="query($a:Int,$b:Int,$p:Int){Page(page:$p,perPage:40){pageInfo{hasNextPage}airingSchedules(airingAt_greater:$a,airingAt_lesser:$b,sort:TIME){episode airingAt media{"+LF+" isAdult}}}}";

function raw(q,v,t){
  return fetch(API,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query:q,variables:v})})
  .then(function(r){
    if(r.status===429&&!t){
      var w=Math.min((+r.headers.get("Retry-After")||3)*1000,8000);
      return new Promise(function(ok){setTimeout(ok,w)}).then(function(){return raw(q,v,1)});
    }
    return r.json();
  });
}
function gql(q,v){
  return raw(q,v,0).then(function(j){
    if(j.errors||!j.data)throw new Error(j.errors&&j.errors[0]&&j.errors[0].message||"api");
    return j.data;
  });
}
function list(v){
  var d=["$p:Int","$n:Int"],a=["type:ANIME","isAdult:false"],x={p:v.p||1,n:v.n||24};
  if(v.s){d.push("$s:String");a.push("search:$s");x.s=v.s}
  if(v.g){d.push("$g:String");a.push("genre:$g");x.g=v.g}
  if(v.st){d.push("$st:MediaStatus");a.push("status:$st");x.st=v.st}
  if(v.pop){d.push("$pop:Int");a.push("popularity_greater:$pop");x.pop=v.pop}
  if(v.fm){d.push("$fm:MediaFormat");a.push("format:$fm");x.fm=v.fm}
  if(v.sd){d.push("$sd:FuzzyDateInt");a.push("startDate_greater:$sd");x.sd=v.sd}
  if(v.se){d.push("$se:FuzzyDateInt");a.push("startDate_lesser:$se");x.se=v.se}
  if(v.ids){d.push("$ids:[Int]");a.push("id_in:$ids");x.ids=v.ids}
  d.push("$o:[MediaSort]");a.push("sort:$o");x.o=v.o||["POPULARITY_DESC"];
  return gql("query("+d.join(",")+"){Page(page:$p,perPage:$n){pageInfo{hasNextPage}media("+a.join(",")+"){"+LF+"}}}",x);
}
function norm(x){
  var t=x.title||{};
  return{id:x.id,t:t.english||t.romaji||"Untitled",f:(x.format||"").replace(/_/g," "),e:x.episodes||0,st:(x.status||"").replace(/_/g," ").toLowerCase(),y:x.seasonYear||"",sc:x.averageScore||0,g:x.genres||[],img:x.coverImage&&x.coverImage.large||"",ne:x.nextAiringEpisode?x.nextAiringEpisode.episode:0};
}
function lst(){try{return JSON.parse(localStorage.getItem("ha-list")||"[]")}catch(e){return[]}}
function setLst(a){try{localStorage.setItem("ha-list",JSON.stringify(a))}catch(e){}}
function inList(id){return lst().some(function(a){return a.id===id})}
function toggle(a){var l=lst();if(inList(a.id)){l=l.filter(function(x){return x.id!==a.id})}else{l.unshift(a)}setLst(l)}

function progAll(){try{return JSON.parse(localStorage.getItem("ha-prog")||"{}")}catch(e){return{}}}
function putProg(p){try{localStorage.setItem("ha-prog",JSON.stringify(p))}catch(e){}}
function getProg(id){return progAll()[id]||null}
function saveProg(a,ep,url){var p=progAll(),o=p[a.id]||{};p[a.id]={a:a,ep:ep,url:url||o.url||"",ts:Date.now()};putProg(p)}
function delProg(id){var p=progAll();delete p[id];putProg(p)}
function contList(){var p=progAll();return Object.keys(p).map(function(k){return p[k]}).sort(function(x,y){return y.ts-x.ts})}

function card(a,o){
  o=o||{};
  var c=el("button","card"),p=el("div","ph");
  if(a.img){var im=el("img");im.src=a.img;im.alt="";im.loading="lazy";p.appendChild(im)}
  if(o.ep&&a.ne>1){var b=el("div","ep");b.appendChild(el("i"));b.appendChild(document.createTextNode("EP "+(a.ne-1)));p.appendChild(b)}
  if(o.sc&&a.sc)p.appendChild(el("div","sc","\u2605 "+(a.sc/10).toFixed(1)));
  c.appendChild(p);c.appendChild(el("h3",0,a.t));
  if(o.sub){var s=o.ep?(a.f||"TV"):[a.f,a.y].filter(Boolean).join(", ");if(s)c.appendChild(el("p",0,s))}
  c.onclick=function(){location.hash="#a/"+a.id};
  return c;
}
function feed(v,c){
  var g=el("div","grid"),n=el("div","note"),m=el("button","more","Load more");
  v.appendChild(g);v.appendChild(n);v.appendChild(m);m.hidden=true;
  var p=1,tk=0,err=false;
  function go(reset){
    if(reset){p=1;g.innerHTML=""}
    var t=++tk;m.hidden=true;
    if(c.ids&&!c.ids.length){g.innerHTML="";n.textContent="Nothing yet. Install an extension or add a server to an anime.";return}
    n.textContent="Loading...";
    list({p:p,n:24,s:c.s,g:c.g,o:c.o,st:c.st,pop:c.pop,fm:c.fm,sd:c.sd,se:c.se,ids:c.ids}).then(function(d){
      if(t!==tk)return;
      var pg=d.Page;
      pg.media.forEach(function(x){g.appendChild(card(norm(x),c))});
      n.textContent=g.children.length?"":"No anime found.";
      m.textContent="Load more";m.hidden=!pg.pageInfo.hasNextPage;
    }).catch(function(){
      if(t!==tk)return;
      err=true;n.textContent="Can't load. Check your internet.";m.textContent="Retry";m.hidden=false;
    });
  }
  m.onclick=function(){if(!err)p++;err=false;go(false)};
  return{go:go};
}
