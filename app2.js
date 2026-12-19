function draw(){
  var g=$("grid"),list=S.tab==="b"?S.items:lst();
  $("tools").hidden=S.tab!=="b";
  g.innerHTML="";
  if(!list.length&&!S.busy){
    g.innerHTML='<div class="empty"></div>';
    g.firstChild.textContent=S.tab==="b"?"No anime found. Try another name or genre.":"Your list is empty. Open an anime and tap Add to My List.";
  }
  list.forEach(function(a){
    var el=document.createElement("button");el.className="card";
    var p=document.createElement("div");p.className="poster";
    if(a.img){var im=document.createElement("img");im.src=a.img;im.alt="";im.loading="lazy";p.appendChild(im)}
    if(a.sc){var s=document.createElement("span");s.className="score";s.textContent="★ "+(a.sc/10).toFixed(1);p.appendChild(s)}
    var m=document.createElement("div");m.className="meta";
    var n=document.createElement("strong");n.textContent=a.t;
    var sub=document.createElement("span");sub.textContent=(a.g[0]||"Anime")+(a.y?", "+a.y:"");
    m.appendChild(n);m.appendChild(sub);el.appendChild(p);el.appendChild(m);
    el.onclick=function(){openSheet(a)};
    g.appendChild(el);
  });
  $("more").style.display=(S.tab==="b"&&(S.next||S.err)&&!S.busy)?"inline-block":"none";
}
function openSheet(a){
  cur=a;
  $("st").textContent=a.t;
  $("si").src=a.img;
  var bits=[];
  if(a.sc)bits.push("★ "+(a.sc/10).toFixed(1)+" / 10");
  if(a.f)bits.push(a.f);
  bits.push(a.e?a.e+(a.e===1?" episode":" episodes"):"Episodes unknown");
  if(a.st)bits.push(a.st);
  if(a.y)bits.push(a.y);
  $("sm").textContent=bits.join(", ")+(a.g.length?" | "+a.g.join(", "):"");
  $("sd").textContent=a.d;
  var L=$("links");L.innerHTML="";
  var links=a.links.length?a.links:[{s:"",u:"https://www.google.com/search?q="+encodeURIComponent(a.t+" anime where to watch")}];
  links.forEach(function(l){
    var x=document.createElement("a");x.className="watch";x.target="_blank";x.rel="noopener";x.href=l.u;
    x.textContent=l.s?"Watch on "+l.s:"Find where to watch";
    L.appendChild(x);
  });
  setLT();
  $("sheet").classList.add("open");
}
function setLT(){$("lt").textContent=inList(cur.id)?"Remove from My List":"Add to My List"}
$("lt").onclick=function(){
  var a=lst();
  if(inList(cur.id)){a=a.filter(function(x){return x.id!==cur.id})}else{a.unshift(cur)}
  setLst(a);setLT();if(S.tab==="l")draw();
};
function closeSheet(){$("sheet").classList.remove("open")}
$("close").onclick=closeSheet;
$("sheet").onclick=function(e){if(e.target===$("sheet"))closeSheet()};
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});
$("more").onclick=function(){if(S.err){load(false)}else{S.p++;load(false)}};
$("sort").onchange=function(){S.o=this.value;load(true)};
$("q").oninput=function(){var v=this.value.trim();clearTimeout(timer);timer=setTimeout(function(){S.q=v;load(true)},450)};
function setTab(t){
  S.tab=t;
  $("tb").setAttribute("aria-pressed",String(t==="b"));
  $("tl").setAttribute("aria-pressed",String(t==="l"));
  draw();
}
$("tb").onclick=function(){setTab("b")};
$("tl").onclick=function(){setTab("l")};
drawChips();load(true);function draw(){
  var g=$("grid"),list=S.tab==="b"?S.items:lst();
  $("tools").hidden=S.tab!=="b";
  g.innerHTML="";
  if(!list.length&&!S.busy){
    g.innerHTML='<div class="empty"></div>';
    g.firstChild.textContent=S.tab==="b"?"No anime found. Try another name or genre.":"Your list is empty. Open an anime and tap Add to My List.";
  }
  list.forEach(function(a){
    var el=document.createElement("button");el.className="card";
    var p=document.createElement("div");p.className="poster";
    if(a.img){var im=document.createElement("img");im.src=a.img;im.alt="";im.loading="lazy";p.appendChild(im)}
    if(a.sc){var s=document.createElement("span");s.className="score";s.textContent="★ "+(a.sc/10).toFixed(1);p.appendChild(s)}
    var m=document.createElement("div");m.className="meta";
    var n=document.createElement("strong");n.textContent=a.t;
    var sub=document.createElement("span");sub.textContent=(a.g[0]||"Anime")+(a.y?", "+a.y:"");
    m.appendChild(n);m.appendChild(sub);el.appendChild(p);el.appendChild(m);
    el.onclick=function(){openSheet(a)};
    g.appendChild(el);
  });
  $("more").style.display=(S.tab==="b"&&(S.next||S.err)&&!S.busy)?"inline-block":"none";
}
function openSheet(a){
  cur=a;
  $("st").textContent=a.t;
  $("si").src=a.img;
  var bits=[];
  if(a.sc)bits.push("★ "+(a.sc/10).toFixed(1)+" / 10");
  if(a.f)bits.push(a.f);
  bits.push(a.e?a.e+(a.e===1?" episode":" episodes"):"Episodes unknown");
  if(a.st)bits.push(a.st);
  if(a.y)bits.push(a.y);
  $("sm").textContent=bits.join(", ")+(a.g.length?" | "+a.g.join(", "):"");
  $("sd").textContent=a.d;
  var L=$("links");L.innerHTML="";
  var links=a.links.length?a.links:[{s:"",u:"https://www.google.com/search?q="+encodeURIComponent(a.t+" anime where to watch")}];
  links.forEach(function(l){
    var x=document.createElement("a");x.className="watch";x.target="_blank";x.rel="noopener";x.href=l.u;
    x.textContent=l.s?"Watch on "+l.s:"Find where to watch";
    L.appendChild(x);
  });
  setLT();
  $("sheet").classList.add("open");
}
function setLT(){$("lt").textContent=inList(cur.id)?"Remove from My List":"Add to My List"}
$("lt").onclick=function(){
  var a=lst();
  if(inList(cur.id)){a=a.filter(function(x){return x.id!==cur.id})}else{a.unshift(cur)}
  setLst(a);setLT();if(S.tab==="l")draw();
};
function closeSheet(){$("sheet").classList.remove("open")}
$("close").onclick=closeSheet;
$("sheet").onclick=function(e){if(e.target===$("sheet"))closeSheet()};
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});
$("more").onclick=function(){if(S.err){load(false)}else{S.p++;load(false)}};
$("sort").onchange=function(){S.o=this.value;load(true)};
$("q").oninput=function(){var v=this.value.trim();clearTimeout(timer);timer=setTimeout(function(){S.q=v;load(true)},450)};
function setTab(t){
  S.tab=t;
  $("tb").setAttribute("aria-pressed",String(t==="b"));
  $("tl").setAttribute("aria-pressed",String(t==="l"));
  draw();
}
$("tb").onclick=function(){setTab("b")};
$("tl").onclick=function(){setTab("l")};
drawChips();load(true);
