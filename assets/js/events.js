(function(){
  var URL='https://vdglfbvmahbcawrjuuzh.supabase.co/rest/v1/rpc/public_events';
  var KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZkZ2xmYnZtYWhiY2F3cmp1dXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyMTM3MzQsImV4cCI6MjExMDc4OTczNH0.8WJbU8F9B7VJvux-WoR6IKOd80zVggF70pwql0E9z78';
  var grid=document.getElementById('ev-grid'), q=document.getElementById('ev-q'), chips=document.getElementById('ev-cities');
  var all=[], city='';
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var fmt=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
  function when(e){
    var s=new Date(e.starts_at), t=new Date(e.ends_at), now=new Date();
    if(e.kind==='outlet') return 'Open now';
    if(s<=now) return 'On now · until '+fmt.format(t);
    var a=fmt.format(s), b=fmt.format(t);
    return a===b?a:a+' – '+b;
  }
  function render(){
    var term=q.value.trim().toLowerCase();
    var list=all.filter(function(e){
      if(city && e.city!==city) return false;
      if(!term) return true;
      return [e.name,e.city,e.venue,e.organiser].join(' ').toLowerCase().indexOf(term)>=0;
    });
    if(!list.length){
      grid.innerHTML='<div class="ev-empty" style="grid-column:1/-1"><h2 style="margin-top:0">'+(all.length?'Nothing matches that search.':'No public events right now.')+'</h2><p>Organisers can list an event or café here from its settings in the app. Have a code from a poster? Enter it at <a href="/w/">tokenwala.co/w</a>.</p></div>';
      return;
    }
    grid.innerHTML=list.map(function(e){
      var art=e.card_art_url?'background-image:url(&quot;'+esc(e.card_art_url)+'&quot;)':'';
      var acc=e.accent?'--acc:'+esc(e.accent)+';':'';
      var place=[e.venue,e.city].filter(Boolean).map(esc).join(', ');
      return '<a class="ev-card" href="/e/'+encodeURIComponent(e.public_code)+'">'+
        '<div class="ev-art" style="'+acc+art+'"><span class="ev-badge">'+(e.kind==='outlet'?'Café / shop':'Event')+'</span></div>'+
        '<div class="ev-body"><h3>'+esc(e.name)+'</h3>'+
        '<p class="ev-meta">'+esc(when(e))+'</p>'+
        (place?'<p class="ev-meta">'+place+'</p>':'')+
        '<p class="ev-meta">By '+esc(e.organiser)+'</p>'+
        '<span class="ev-go">Open pass →</span></div></a>';
    }).join('');
  }
  function renderCities(){
    var cs=[]; all.forEach(function(e){ if(e.city && cs.indexOf(e.city)<0) cs.push(e.city); });
    cs.sort();
    if(cs.length<2){chips.innerHTML='';return;}
    chips.innerHTML=['All'].concat(cs).map(function(c){
      var v=c==='All'?'':c;
      return '<button type="button" class="ev-chip" data-c="'+esc(v)+'" aria-pressed="'+(v===city)+'">'+esc(c)+'</button>';
    }).join('');
  }
  chips.addEventListener('click',function(ev){
    var b=ev.target.closest('.ev-chip'); if(!b) return;
    city=b.getAttribute('data-c'); renderCities(); render();
  });
  q.addEventListener('input',render);
  fetch(URL,{method:'POST',headers:{'apikey':KEY,'Authorization':'Bearer '+KEY,'Content-Type':'application/json'},body:'{}'})
    .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){ all=Array.isArray(d)?d:[]; renderCities(); render(); })
    .catch(function(){ grid.innerHTML='<div class="ev-empty" style="grid-column:1/-1"><p>Could not load events right now. Please try again in a minute.</p></div>'; });
})();
