function $(i){return document.getElementById(i)}
var GQ="query($p:Int,$s:String,$g:String,$o:[MediaSort]){Page(page:$p,perPage:24){pageInfo{hasNextPage}media(type:ANIME,search:$s,genre:$g,sort:$o,isAdult:false){id title{english romaji}genres episodes status format seasonYear averageScore description(asHtml:false)coverImage{large}externalLinks{site url type}}}}";
var GENRES=["All","Action","Adventure","Comedy","Drama","Fantasy","Horror","Romance","Sci-Fi","Slice of Life","Sports","Mystery"];
var S={p:1,q:"",g:"",o:"POPULARITY_DESC",items:[],next:false,tab:"b",busy:false,err:false};
var cur=null,timer=null;

function norm(x){
  return{id:x.id,t:x.title.english||x.title.romaji,g:x.genres||[],e:x.episodes||0,st:(x.status||"").replace(/_/g," ").toLowerCase(),f:(x.format||"").replace(/_/g," "),y:x.seasonYear||"",sc:x.averageScore||0,
    d:(x.description||"No description yet.").replace(/<[^>]*>/g,""),img:x.coverImage&&x.coverImage.large||"",
    links:(x.externalLinks||[]).filter(function(l){return l.type==="STREAMING"&&/^https?:/.test(l.url)}).map(function(l){return{s:l.site,u:l.url}})};
}
function lst(){try{return JSON.parse(localStorage.getItem("ha-list")||"[]")}catch(e){return[]}}
function setLst(a){try{localStorage.setItem("ha-list",JSON.stringify(a))}catch(e){}}
function inList(id){return lst().some(function(a){return a.id===id})}

function drawChips(){
  var c=$("chips");c.innerHTML="";
  GENRES.forEach(function(g){
    var b=document.createElement("button");b.className="chip";b.textContent=g;
    b.setAttribute("aria-pressed",String((S.g||"All")===g));
    b.onclick=function(){S.g=g==="All"?"":g;drawChips();load(true)};
    c.appendChild(b);
  });
}
function load(reset){
  if(reset){S.p=1;S.items=[];S.next=false}
  S.busy=true;S.err=false;$("src").textContent="Loading...";draw();
  fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify({query:GQ,variables:{p:S.p,s:S.q||null,g:S.g||null,o:[S.o]}})})
  .then(function(r){return r.json()})
  .then(function(j){var pg=j.data.Page;S.items=S.items.concat(pg.media.map(norm));S.next=pg.pageInfo.hasNextPage;$("src").textContent=""})
  .catch(function(){S.err=true;$("src").textContent="Can't load anime. Check your internet, then tap Load more to retry."})
  .then(function(){S.busy=false;draw()});
}
