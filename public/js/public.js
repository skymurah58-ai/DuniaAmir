async function j(u){const r=await fetch(u);return r.json()}
function esc(s){return (s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
(async()=>{
  document.getElementById('yr').textContent=new Date().getFullYear();
  const [p,edu,org,prof,proj,albums,soc,skills]=await Promise.all([
    j('/api/profile'),j('/api/education'),j('/api/org'),j('/api/professional'),j('/api/project'),j('/api/albums'),j('/api/social'),j('/api/skills')
  ]);
  // hero
  document.getElementById('capName').textContent=(p.name||'').toUpperCase();
  document.getElementById('mIdentity').textContent=p.identity||'';
  document.getElementById('mInst').textContent=`${p.institution||''} • ${p.period||''}`;
  document.getElementById('mTagline').textContent=p.tagline||'';
  document.getElementById('bio').textContent=p.bio||'';
  const fr=document.getElementById('photoFrame');
  if(p.photo_url){fr.innerHTML=`<img src="${esc(p.photo_url)}" alt="Foto profil">`}
  // edu
  document.getElementById('eduList').innerHTML=edu.map((e,i)=>`<div class="t-item${i===edu.length-1?' hot':''}"><div class="period">${esc(e.period)}</div><h3 style="margin:4px 0">${esc(e.school)}</h3></div>`).join('')||'<p>—</p>';
  // org
  document.getElementById('orgList').innerHTML=org.map(o=>`<div class="t-item"><div class="period">${esc(o.period)}</div><h3 style="margin:4px 0">${esc(o.title)} — ${esc(o.org)}</h3>${o.description?`<p style="margin:0;color:#555">${esc(o.description)}</p>`:''}</div>`).join('')||'<p>—</p>';
  // prof (tanpa detail pekerjaan, sesuai permintaan)
  document.getElementById('profList').innerHTML=prof.map(x=>`<div class="card"><h3>${esc(x.company)}</h3><span class="tag">${esc(x.unit)}</span><span class="tag">${esc(x.period)}</span></div>`).join('')||'<p>—</p>';
  document.getElementById('skillList').innerHTML=skills.map(s=>`<span class="skill">${esc(s)}</span>`).join('');
  // project tunggal
  document.getElementById('projectCard').innerHTML=`<span class="tag">${esc(proj.status)}</span><h3 style="font-family:var(--font-d);font-size:30px;margin:10px 0">${esc(proj.name)}</h3><p><b>Peran:</b> ${esc(proj.role)}<br><b>Bidang:</b> ${esc(proj.field)}<br><b>Hasil pekerjaan:</b> ${esc(proj.output)}</p>${proj.description?`<p>${esc(proj.description)}</p>`:''}`;
  // gallery
  const box=document.getElementById('albums');
  if(!albums.length){box.innerHTML='<p>Belum ada album. Upload via dashboard /admin</p>'}
  else box.innerHTML=albums.map(a=>`<div class="album"><div class="album-head"><h3>${esc(a.title)}</h3><span>${a.photos.length} foto</span></div>${a.description?`<p style="padding:0 18px;color:#555">${esc(a.description)}</p>`:''}<div class="thumbs">${a.photos.map(ph=>`<img loading="lazy" src="${esc(ph.url)}" alt="${esc(ph.caption||a.title)}" title="${esc(ph.caption||'')}" onclick="document.getElementById('lbImg').src=this.src;document.getElementById('lightbox').classList.add('open')">`).join('')||'<p style="padding:0 18px">Album kosong.</p>'}</div></div>`).join('');
  // contact
  const email=soc.email||p.email||'';
  document.getElementById('cEmail').textContent=email;
  document.getElementById('bEmail').href='mailto:'+email;
  const ig=(soc.instagram||'').replace('@','');
  document.getElementById('bIg').href='https://instagram.com/'+ig;
  document.getElementById('bIg').textContent='@'+ig+' ↗';
  document.getElementById('bLi').href=soc.linkedin||'#';
  // reveal
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.08});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  document.getElementById('lightbox').addEventListener('click',e=>{if(e.target.id==='lightbox')e.target.classList.remove('open')});
})();
