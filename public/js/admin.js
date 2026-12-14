const $=id=>document.getElementById(id);
async function api(m,u,b){const r=await fetch(u,{method:m,headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||('HTTP '+r.status));return d}
async function uploadImg(file){const f=new FormData();f.append('image',file);const r=await fetch('/api/upload',{method:'POST',body:f});const d=await r.json();if(!r.ok)throw new Error(d.error||'Upload gagal');return d.url}
async function refresh(){
  const me=await api('GET','/api/auth/me');
  const logged=!!me.user;
  $('loginBox').style.display=logged?'none':'block';
  $('dash').style.display=logged?'block':'none';
  $('logoutBtn').style.display=logged?'inline-block':'none';
  if(!logged)return;
  const [p,edu,org,prof,proj,alb,soc]=await Promise.all(['/api/profile','/api/education','/api/org','/api/professional','/api/project','/api/albums','/api/social'].map(u=>api('GET',u)));
  window._P=p;
  $('f-name').value=p.name||'';$('f-tagline').value=p.tagline||'';$('f-identity').value=p.identity||'';
  $('f-inst').value=p.institution||'';$('f-period').value=p.period||'';$('f-email').value=p.email||'';$('f-bio').value=p.bio||'';
  if(p.photo_url)$('photoPrev').src=p.photo_url;
  $('eduRows').innerHTML=edu.map(e=>`<div class="row"><input value="${e.school.replace(/"/g,'&quot;')}" data-id="${e.id}" data-k="school"><input value="${(e.period||'').replace(/"/g,'&quot;')}" data-id="${e.id}" data-k="period" data-t="edu"><button class="b" onclick="saveRow('education',${e.id},this)">Simpan</button> <button class="b danger" onclick="delRow('education',${e.id})">Hapus</button></div>`).join('');
  $('orgRows').innerHTML=org.map(o=>`<div class="row"><b>${o.title} — ${o.org}</b><input value="${(o.title||'').replace(/"/g,'&quot;')}" data-id="${o.id}" data-k="title" data-t="org"><input value="${(o.org||'').replace(/"/g,'&quot;')}" data-id="${o.id}" data-k="org" data-t="org"><input value="${(o.period||'').replace(/"/g,'&quot;')}" data-id="${o.id}" data-k="period" data-t="org"><input value="${(o.description||'').replace(/"/g,'&quot;')}" data-id="${o.id}" data-k="description" data-t="org"><button class="b" onclick="saveRow('org_experience',${o.id},this)">Simpan</button> <button class="b danger" onclick="delRow('org_experience',${o.id})">Hapus</button></div>`).join('');
  $('profRows').innerHTML=prof.map(x=>`<div class="row"><input value="${(x.company||'').replace(/"/g,'&quot;')}" data-id="${x.id}" data-k="company" data-t="prof"><input value="${(x.unit||'').replace(/"/g,'&quot;')}" data-id="${x.id}" data-k="unit" data-t="prof"><input value="${(x.period||'').replace(/"/g,'&quot;')}" data-id="${x.id}" data-k="period" data-t="prof"><button class="b" onclick="saveRow('professional',${x.id},this)">Simpan</button> <button class="b danger" onclick="delRow('professional',${x.id})">Hapus</button></div>`).join('');
  $('pj-name').value=proj.name||'';$('pj-role').value=proj.role||'';$('pj-field').value=proj.field||'';$('pj-output').value=proj.output||'';$('pj-status').value=proj.status||'';$('pj-desc').value=proj.description||'';
  $('s-ig').value=soc.instagram||'';$('s-li').value=soc.linkedin||'';$('s-em').value=soc.email||'';
  $('albRows').innerHTML=alb.map(a=>`<div class="row"><b>${a.title}</b> (${a.photos.length} foto)<br><span style="color:#666">${a.description||''}</span><div class="thumbrow">${a.photos.map(ph=>`<div><img src="${ph.url}"><input value="${(ph.caption||'').replace(/"/g,'&quot;')}" id="cap-${ph.id}"><br><button class="b" onclick="capSave(${ph.id})">Capt</button> <button class="b danger" onclick="phDel(${ph.id})">✕</button></div>`).join('')}</div><br><input type="file" id="file-${a.id}" accept="image/*" multiple><button class="b" onclick="phUp(${a.id})">Upload foto</button> <button class="b danger" onclick="delRow('albums',${a.id})">Hapus album</button></div>`).join('')||'<p>Belum ada album.</p>';
}
window.saveRow=async(table,id,btn)=>{
  const scope=btn.parentElement;const body={};
  scope.querySelectorAll('input').forEach(i=>{if(i.dataset.id==id)body[i.dataset.k]=i.value});
  // sertakan field lama agar tidak terhapus
  const cur = table==='education'? (await api('GET','/api/education')).find(x=>x.id===id)
    : table==='org_experience'? (await api('GET','/api/org')).find(x=>x.id===id)
    : (await api('GET','/api/professional')).find(x=>x.id===id);
  await api('PUT',`/api/${table}/${id}`,{...cur,...body});alert('Tersimpan');refresh();
};
window.delRow=async(table,id)=>{if(!confirm('Hapus?'))return;await api('DELETE',`/api/${table}/${id}`);refresh()};
window.capSave=async id=>{await api('PUT','/api/photos/'+id,{caption:$('cap-'+id).value});alert('Caption tersimpan')};
window.phDel=async id=>{if(!confirm('Hapus foto?'))return;await api('DELETE','/api/photos/'+id);refresh()};
window.phUp=async aid=>{
  const inp=$('file-'+aid);if(!inp.files.length)return alert('Pilih file dulu');
  for(const f of inp.files){const url=await uploadImg(f);await api('POST','/api/photos',{album_id:aid,url,caption:''})}
  alert('Upload selesai');refresh();
};
$('loginBtn').onclick=async()=>{try{await api('POST','/api/auth/login',{username:$('u').value,password:$('pw').value});refresh()}catch(e){$('loginErr').textContent=e.message}};
$('logoutBtn').onclick=async()=>{await api('POST','/api/auth/logout');location.reload()};
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs button').forEach(x=>x.classList.remove('on'));document.querySelectorAll('.pane').forEach(x=>x.classList.remove('on'));b.classList.add('on');$(b.dataset.p).classList.add('on')});
$('saveProfile').onclick=async()=>{await api('PUT','/api/profile',{name:$('f-name').value,tagline:$('f-tagline').value,identity:$('f-identity').value,institution:$('f-inst').value,period:$('f-period').value,email:$('f-email').value,bio:$('f-bio').value,photo_url:window._P.photo_url||''});$('msgP').textContent='✓ tersimpan'};
$('upPhoto').onclick=async()=>{const f=$('photoFile').files[0];if(!f)return alert('Pilih foto dulu');const url=await uploadImg(f);window._P.photo_url=url;await api('PUT','/api/profile',{...window._P});$('photoPrev').src=url;alert('Foto profil diganti')};
$('addEdu').onclick=async()=>{await api('POST','/api/education',{school:$('ne-s').value,period:$('ne-p').value,sort_order:99});refresh()};
$('addOrg').onclick=async()=>{await api('POST','/api/org_experience',{title:$('no-t').value,org:$('no-o').value,period:$('no-p').value,description:$('no-d').value,sort_order:99});refresh()};
$('addProf').onclick=async()=>{await api('POST','/api/professional',{company:$('np-c').value,unit:$('np-u').value,period:$('np-p').value,sort_order:99});refresh()};
$('saveProj').onclick=async()=>{await api('PUT','/api/project',{name:$('pj-name').value,role:$('pj-role').value,field:$('pj-field').value,output:$('pj-output').value,status:$('pj-status').value,description:$('pj-desc').value});$('msgJ').textContent='✓ tersimpan'};
$('addAlb').onclick=async()=>{await api('POST','/api/albums',{title:$('na-t').value,description:$('na-d').value});refresh()};
$('saveSoc').onclick=async()=>{await api('PUT','/api/social',{instagram:$('s-ig').value,linkedin:$('s-li').value,email:$('s-em').value});$('msgS').textContent='✓ tersimpan'};
$('chPw').onclick=async()=>{try{await api('POST','/api/auth/change-password',{oldPassword:$('c-old').value,newPassword:$('c-new').value});$('msgC').textContent='✓ password diganti'}catch(e){$('msgC').textContent=e.message}};
refresh();
