(() => {
 const cfg=window.KINJAL_CONFIG||{};const db=window.supabase?.createClient&&cfg.supabaseUrl&&cfg.supabaseAnonKey?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const money=n=>'₹ '+Number(n||0).toLocaleString('en-IN');
 function msg(el,text){if(el){el.textContent=text;el.style.display='block'}}function toast(text){const el=$('#toast');if(el){el.textContent=text;el.style.display='block';setTimeout(()=>el.style.display='none',3000)}}
 async function guard(){if(!db){location.href='login.html?setup=1';return false}const {data:{session}}=await db.auth.getSession();if(!session){location.href='login.html';return false}const {data,error}=await db.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();if(error||!data){await db.auth.signOut();location.href='login.html?unauthorized=1';return false}return true}
 
async function login() {
  const form = $('#loginForm');
  if (!form) return;

  if (!db) {
    msg($('#loginError'), 'Supabase is not configured. Check config.js.');
    return;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const f = new FormData(form);
    const { data, error } = await db.auth.signInWithPassword({
      email: f.get('email'),
      password: f.get('password')
    });

    if (error) {
      msg($('#loginError'), 'Login failed: ' + error.message);
      return;
    }

    const { data: admin, error: adminError } = await db
      .from('admin_users')
      .select('user_id')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (adminError) {
      await db.auth.signOut();
      msg($('#loginError'), 'Admin verification failed: ' + adminError.message);
      return;
    }

    if (!admin) {
      await db.auth.signOut();
      msg($('#loginError'), 'This account is not authorised as an administrator.');
      return;
    }

    location.href = 'index.html';
  });
}

 async function dashboard(){if(!$('#adminProperties'))return;if(!(await guard()))return;await loadAll();$('#logoutBtn')?.addEventListener('click',async()=>{await db.auth.signOut();location.href='login.html'});$('#newPropertyBtn')?.addEventListener('click',openNew);$('#addPropertyBtn')?.addEventListener('click',openNew);$('#closeModal')?.addEventListener('click',closeModal);$('#cancelModal')?.addEventListener('click',closeModal);$('#propertyForm')?.addEventListener('submit',saveProperty)}
 async function loadAll(){const [{data:props,error:pe},{data:leads,error:le}]=await Promise.all([db.from('properties').select('*').order('created_at',{ascending:false}),db.from('leads').select('*,properties(title)').order('created_at',{ascending:false}).limit(100)]);if(pe)toast(pe.message);if(le)toast(le.message);const p=props||[],l=leads||[];$('#statPublished').textContent=p.filter(x=>x.is_published).length;$('#statDraft').textContent=p.filter(x=>!x.is_published).length;$('#statNewLeads').textContent=l.filter(x=>x.status==='new').length;$('#statLeads').textContent=l.length;$('#adminProperties').innerHTML=p.length?p.map(x=>`<tr><td><strong>${esc(x.title)}</strong></td><td>${esc(x.locality)}</td><td>${money(x.price)}</td><td>${esc(x.intent)}</td><td><span class="status ${esc(x.availability)}">${esc(x.availability)}</span></td><td>${x.is_published?'Published':'Draft'}</td><td><button class="btn btn-outline" data-edit="${x.id}" style="padding:6px 9px">Edit</button> <button class="btn btn-outline" data-delete="${x.id}" style="padding:6px 9px;color:#a83b35">Delete</button></td></tr>`).join(''):'<tr><td colspan="7">No listings yet. Add your first verified property.</td></tr>';$('#adminLeads').innerHTML=l.length?l.map(x=>`<tr><td>${esc(x.customer_name)}</td><td><a href="tel:${esc(x.phone)}">${esc(x.phone)}</a></td><td>${esc(x.message||'Property enquiry')}</td><td>${esc(x.properties?.title||'General enquiry')}</td><td>${new Date(x.created_at).toLocaleDateString('en-IN')}</td><td><select data-lead-status="${x.id}" style="padding:6px;border:1px solid #ddd;border-radius:4px">${['new','contacted','site_visit_scheduled','negotiation','converted','lost'].map(s=>`<option value="${s}" ${x.status===s?'selected':''}>${s.replaceAll('_',' ')}</option>`).join('')}</select></td></tr>`).join(''):'<tr><td colspan="6">No enquiries received yet.</td></tr>';document.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>editProperty(p.find(x=>x.id===b.dataset.edit))));document.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>deleteProperty(b.dataset.delete)));document.querySelectorAll('[data-lead-status]').forEach(s=>s.addEventListener('change',async()=>{const {error}=await db.from('leads').update({status:s.value}).eq('id',s.dataset.leadStatus);if(error)toast(error.message);else toast('Lead status updated')}))}
 function openNew(){const f=$('#propertyForm');f.reset();f.elements.id.value='';$('#propertyFormTitle').textContent='Add property';$('#propertyModal').classList.remove('hidden')};function closeModal(){$('#propertyModal').classList.add('hidden')}
 function editProperty(p){const f=$('#propertyForm');Object.entries(p).forEach(([k,v])=>{if(f.elements[k]&&k!=='cover_image')f.elements[k].value=v??''});f.elements.is_published.value=String(!!p.is_published);$('#propertyFormTitle').textContent='Edit property';$('#propertyModal').classList.remove('hidden')}
 async function saveProperty(e){e.preventDefault();const f=e.currentTarget,fd=new FormData(f),id=fd.get('id');const data={title:fd.get('title').trim(),locality:fd.get('locality').trim(),property_type:fd.get('property_type'),intent:fd.get('intent'),price:Number(fd.get('price')),area_sqft:fd.get('area_sqft')?Number(fd.get('area_sqft')):null,bhk:fd.get('bhk')?Number(fd.get('bhk')):null,bathrooms:fd.get('bathrooms')?Number(fd.get('bathrooms')):null,address:fd.get('address')||null,description:fd.get('description').trim(),availability:fd.get('availability'),is_published:fd.get('is_published')==='true'};const file=f.elements.cover_image.files[0];if(file){if(file.size>8*1024*1024){msg($('#propertyFormError'),'Image must be smaller than 8 MB.');return}const safe=file.name.toLowerCase().replace(/[^a-z0-9.-]/g,'-');const path=`${crypto.randomUUID()}-${safe}`;const {error:upErr}=await db.storage.from('property-images').upload(path,file,{upsert:false,contentType:file.type});if(upErr){msg($('#propertyFormError'),'Image upload failed: '+upErr.message);return}const {data:pub}=db.storage.from('property-images').getPublicUrl(path);data.cover_image_url=pub.publicUrl;data.cover_image_path=path}const result=id?await db.from('properties').update(data).eq('id',id):await db.from('properties').insert(data);if(result.error){msg($('#propertyFormError'),result.error.message);return}closeModal();toast('Property saved successfully');await loadAll()}
 async function deleteProperty(id){if(!confirm('Delete this property listing? This cannot be undone.'))return;const {error}=await db.from('properties').delete().eq('id',id);if(error)toast(error.message);else{toast('Property deleted');loadAll()}}
 document.addEventListener('DOMContentLoaded',()=>{login();dashboard()});
})();
