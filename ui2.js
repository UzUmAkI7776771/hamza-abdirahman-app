function pSched(v){
  v.appendChild(el("h1","pt","Schedule"));
  var ch=el("div","chips"),box=el("div"),n=el("div","note"),m=el("button","more","Load more");
  v.appendChild(ch);v.appendChild(box);v.appendChild(n);v.appendChild(m);m.hidden=true;
  var now=new Date(),days=[],cur=0,p=1,tk=0,err=false;
  for(var i=0;i<7;i++)days.push(new Date(now.getFullYear(),now.getMonth(),now.getDate()+i));
  days.forEach(function(d,i){
    var lb=i===0?"Today":i===1?"Tomorrow":d.toLocaleDateString(undefined,{weekday:"short",day:"numeric"});
    var b=el("button","chip"+(i?"":" on"),lb);
    b.onclick=function(){
      Array.prototype.forEach.call(ch.children,function(x){x.classList.remove("on")});
      b.classList.add("on");cur=i;go(true);
    };
    ch.appendChild(b);
  });
  function go(reset){
    if(reset){box.innerHTML="";p=1}
    var t=++tk,d=days[cur],e=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
    n.textContent="Loading...";m.hidden=true;
    gql(QS,{a:Math.floor(d.getTime()/1000),b:Math.floor(e.getTime()/1000),p:p}).then(function(r){
      if(t!==tk)return;
      var pg=r.Page;
      pg.airingSchedules.filter(function(s){return !s.media.isAdult}).forEach(function(s){
        var a=norm(s.media),row=el("button","sr");
        row.appendChild(el("time",0,new Date(s.airingAt*1000).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})));
        if(a.img){var im=el("img");im.src=a.img;im.alt="";im.loading="lazy";row.appendChild(im)}
        var w=el("div");w.appendChild(el("h3",0,a.t));
        w.appendChild(el("p",0,"Episode "+s.episode+(a.f?", "+a.f:"")));
        row.appendChild(w);
        row.onclick=function(){location.hash="#a/"+a.id};
        box.appendChild(row);
      });
      n.textContent=box.children.length?"":"Nothing scheduled.";
      m.textContent="Load more";m.hidden=!pg.pageInfo.hasNextPage;
    }).catch(function(){
      if(t!==tk)return;
      err=true;n.textContent="Can't load. Check your internet.";m.textContent="Retry";m.hidden=false;
    });
  }
  m.onclick=function(){if(!err)p++;err=false;go(false)};
  go(true);
}
function pLib(v){
  v.appendChild(el("h1","pt","Library"));
  var l=lst();
  if(!l.length){v.appendChild(el("div","note","Your library is empty. Open an anime and tap Add to Library."));return}
  var g=el("div","grid");
  l.forEach(function(a){g.appendChild(card(a,{sub:1,sc:1}))});
  v.appendChild(g);
}
function pRand(v){
  v.appendChild(el("h1","pt","Random"));
  var box=el("div","pad");v.appendChild(box);
  function roll(){
    box.innerHTML="";box.appendChild(el("div","note","Rolling..."));
    gql(QR,{p:Math.floor(Math.random()*500)+1}).then(function(d){
      var a=norm(d.Page.media[0]);box.innerHTML="";
      var c=card(a,{sub:1,sc:1});c.className+=" rc";box.appendChild(c);
      var b=el("button","btn","Roll again");b.onclick=roll;box.appendChild(b);
    }).catch(function(){
      box.innerHTML="";box.appendChild(el("div","note","Can't load. Check your internet."));
      var b=el("button","btn","Try again");b.onclick=roll;box.appendChild(b);
    });
  }
  roll();
}
function pProf(v){
  v.appendChild(el("h1","pt","Profile"));
  var l=lst(),sc=l.filter(function(a){return a.sc});
  var avg=sc.length?(sc.reduce(function(s,a){return s+a.sc},0)/sc.length/10).toFixed(1):"-";
  var st=el("div","stat");
  [[l.length,"In library"],[avg,"Avg rating"]].forEach(function(x){
    var b=el("div","box");b.appendChild(el("b",0,String(x[0])));b.appendChild(el("span",0,x[1]));st.appendChild(b);
  });
  v.appendChild(st);
  var cnt={};
  l.forEach(function(a){(a.g||[]).forEach(function(g){cnt[g]=(cnt[g]||0)+1})});
  var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]}).slice(0,6);
  var h=el("div","sh sm");h.appendChild(el("h2",0,"Top genres"));v.appendChild(h);
  var tg=el("div","tags");
  if(top.length){top.forEach(function(g){tg.appendChild(el("span",0,g))})}else{tg.appendChild(el("span",0,"Save anime to see your genres"))}
  v.appendChild(tg);
  var w=el("div","pad");
  var b1=el("button","btn","Open my library");b1.onclick=function(){location.hash="#library"};
  var b2=el("button","btn ghost","Clear library"),sure=false;
  b2.onclick=function(){
    if(!sure){sure=true;b2.textContent="Tap again to confirm";return}
    setLst([]);route();
  };
  var bs=el("button","btn","Playback & Streaming");bs.onclick=function(){location.hash="#s/servers"};
  w.appendChild(bs);w.appendChild(b1);if(l.length)w.appendChild(b2);
  w.appendChild(el("div","note","Your library is saved on this phone. Anime data comes from AniList."));
  v.appendChild(w);
}
