const db=window.novocainSupabase;
let kind='Movie', editingId=null;
const $=id=>document.getElementById(id);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=['title','tagline','description','year','age','quality','vj','genres','tags','categories','director','cast','videoRef','seriesStatus','seasonNo','seasonTitle','episodeCount'];
function setKind(next){kind=next;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.kind===kind));$('moviePanel').classList.toggle('hidden',kind!=='Movie');$('seriesPanel').classList.toggle('hidden',kind!=='Series');}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setKind(b.dataset.kind)));
function preview(input,img){input.addEventListener('change',()=>{const f=input.files[0];if(f){img.src=URL.createObjectURL(f);img.classList.remove('hidden')}else{img.removeAttribute('src');img.classList.add('hidden')}})}
preview($('poster'),$('posterPreview'));preview($('backdrop'),$('backdropPreview'));
$('description').addEventListener('input',e=>$('descCount').textContent=e.target.value.length+' / 500');
$('videoFile').addEventListener('change',e=>{const f=e.target.files[0];$('videoInfo').textContent=f?`${f.name} · ${(f.size/1024/1024).toFixed(1)} MB · ready to upload`:'No video selected.'});
async function upload(bucket,file,folder,onProgress){
 if(!file)return null;
 const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'');
 const path=folder+'/'+crypto.randomUUID()+'.'+ext;
 if(typeof onProgress==='function'){
  const {data:{session},error:sessionError}=await db.auth.getSession();
  if(sessionError)throw sessionError;
  if(!session?.access_token)throw new Error('Your admin session has expired. Sign in again.');
  const objectPath=path.split('/').map(encodeURIComponent).join('/');
  const endpoint=SUPABASE_URL+'/storage/v1/object/'+encodeURIComponent(bucket)+'/'+objectPath;
  await new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();
   xhr.open('POST',endpoint);
   xhr.setRequestHeader('apikey',SUPABASE_ANON_KEY);
   xhr.setRequestHeader('Authorization','Bearer '+session.access_token);
   xhr.setRequestHeader('x-upsert','false');
   xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');
   xhr.upload.addEventListener('progress',event=>{
    if(event.lengthComputable)onProgress(Math.round((event.loaded/event.total)*100),event.loaded,event.total);
   });
   xhr.addEventListener('load',()=>{
    if(xhr.status>=200&&xhr.status<300){onProgress(100,file.size,file.size);resolve();}
    else{let message='Upload failed ('+xhr.status+').';try{const body=JSON.parse(xhr.responseText);message=body.message||body.error||message;}catch{}reject(new Error(message));}
   });
   xhr.addEventListener('error',()=>reject(new Error('Network error during upload. Check your connection and try again.')));
   xhr.addEventListener('abort',()=>reject(new Error('Upload was cancelled.')));
   xhr.send(file);
  });
 }else{
  const {error}=await db.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});
  if(error)throw error;
 }
 const result=db.storage.from(bucket).getPublicUrl(path);
 return result.data.publicUrl;
}
function readForm(){return {title:$('title').value.trim(),tagline:$('tagline').value,description:$('description').value,year:Number($('year').value)||null,age_rating:$('age').value,quality:$('quality').value,vj:$('vj').value,genre:$('genres').value,tags:$('tags').value,categories:$('categories').value,director:$('director').value,cast_members:$('cast').value,type:kind,rating:null,video_reference:$('videoRef').value.trim(),series_status:kind==='Series'?$('seriesStatus').value:null,season:kind==='Series'?{number:Number($('seasonNo').value)||1,title:$('seasonTitle').value,episodeCount:Number($('episodeCount').value)||0}:null,published:true};}
function fillForm(t){setKind(t.type);$('title').value=t.title||'';$('tagline').value=t.tagline||'';$('description').value=t.description||'';$('year').value=t.year||'';$('age').value=t.age_rating||'';$('quality').value=t.quality||'1080p';$('vj').value=t.vj||'';$('genres').value=t.genre||'';$('tags').value=t.tags||'';$('categories').value=t.categories||'';$('director').value=t.director||'';$('cast').value=t.cast_members||'';$('videoRef').value=t.video_reference||'';$('seriesStatus').value=t.series_status||'Ongoing';$('seasonNo').value=t.season?.number||1;$('seasonTitle').value=t.season?.title||'';$('episodeCount').value=t.season?.episodeCount||0;$('descCount').textContent=$('description').value.length+' / 500';$('posterPreview').classList.toggle('hidden',!t.poster);if(t.poster)$('posterPreview').src=t.poster;$('backdropPreview').classList.toggle('hidden',!t.backdrop);if(t.backdrop)$('backdropPreview').src=t.backdrop;$('contentForm').scrollIntoView({behavior:'smooth'});}
async function renderSaved(){const {data,error}=await db.from('titles').select('*').order('created_at',{ascending:false});if(error){$('savedList').textContent=error.message;return;}window.novocainTitles=data||[];$('savedList').innerHTML=data?.length?data.map(t=>`<div class="saved-row"><div><strong>${safe(t.title)}</strong><small>${safe(t.type)} · ${safe(t.year||'Year unknown')} · ${safe(t.genre||'No genre')}</small></div><div class="row-actions"><button type="button" data-edit="${t.id}">Edit</button><button type="button" data-delete="${t.id}">Delete</button></div></div>`).join(''):'<p class="muted">No catalogue records yet.</p>';}
$('savedList').addEventListener('click',async e=>{const edit=e.target.closest('[data-edit]');if(edit){const t=window.novocainTitles.find(x=>String(x.id)===edit.dataset.edit);if(t){editingId=t.id;fillForm(t);$('contentForm').querySelector('[type=submit]').textContent='Update content ↗';}return;}const del=e.target.closest('[data-delete]');if(!del)return;if(!confirm('Delete this catalogue record?'))return;const {error}=await db.from('titles').delete().eq('id',Number(del.dataset.delete));if(error)alert('Delete denied: '+error.message);else{alert('Title deleted successfully.');renderSaved();}});
$('contentForm').addEventListener('reset',()=>{editingId=null;setTimeout(()=>{$('contentForm').querySelector('[type=submit]').innerHTML='Save content details <span>↗</span>';},0)});
$('contentForm').addEventListener('submit',async e=>{e.preventDefault();const btn=$('contentForm').querySelector('[type=submit]');btn.disabled=true;try{const poster=await upload('novocain-artwork',$('poster').files[0],'posters');const backdrop=await upload('novocain-artwork',$('backdrop').files[0],'backdrops');const movieFile=$('videoFile').files[0];const bunnyVideo=movieFile?await window.novocainBunnyUpload(movieFile,$('title').value.trim(),(value,loaded,total)=>{const info=$('videoInfo');info.textContent='Bunny upload '+value+'% · '+(loaded/1024/1024).toFixed(1)+' MB of '+(total/1024/1024).toFixed(1)+' MB';}):null;const row=readForm();if(poster)row.poster=poster;if(backdrop)row.backdrop=backdrop;if(bunnyVideo)row.video_reference=bunnyVideo.playbackUrl;if(editingId){const {error}=await db.from('titles').update(row).eq('id',editingId);if(error)throw error;alert('NOVOCAIN title updated.');}else{const {error}=await db.from('titles').insert(row);if(error)throw error;alert('NOVOCAIN title published.');}editingId=null;$('contentForm').reset();$('posterPreview').classList.add('hidden');$('backdropPreview').classList.add('hidden');$('descCount').textContent='0 / 500';$('videoInfo').textContent='No video selected.';btn.innerHTML='Save content details <span>↗</span>';await renderSaved();await refreshEpisodeSeries();}catch(err){alert('Could not save: '+(err.message||err));}finally{btn.disabled=false;}});
window.NOVOCAIN_READY.then(user=>{if(user?.role==='admin'){renderSaved();refreshEpisodeSeries();}});


/* Series episode manager */
async function refreshEpisodeSeries(){
 const {data,error}=await db.from('titles').select('id,title,season').eq('type','Series').order('title');
 const select=$('episodeSeries');if(!select)return;
 if(error){select.innerHTML='<option value="">Could not load series</option>';return;}
 const current=select.value;
 select.innerHTML='<option value="">Select a saved series</option>'+(data||[]).map(t=>'<option value="'+t.id+'">'+safe(t.title)+'</option>').join('');
 if((data||[]).some(t=>String(t.id)===current))select.value=current;
}
async function renderEpisodes(){
 const seriesId=Number($('episodeSeries')?.value);
 if(!seriesId){$('episodeList').innerHTML='<p class="muted">Choose a series to view its episodes.</p>';return;}
 const {data,error}=await db.from('episodes').select('*').eq('series_id',seriesId).order('season_number').order('episode_number');
 if(error){$('episodeList').textContent='Episode list unavailable: '+error.message;return;}
 $('episodeList').innerHTML=data?.length?data.map(ep=>'<div class="saved-row"><div><strong>S'+ep.season_number+' · E'+ep.episode_number+' — '+safe(ep.title)+'</strong><small>'+(ep.video_url?'Playback attached':'No playback URL')+'</small></div><div class="row-actions"><button type="button" data-episode-delete="'+ep.id+'">Delete</button></div></div>').join(''):'<p class="muted">No episodes added to this series yet.</p>';
}
$('episodeSeries')?.addEventListener('change',renderEpisodes);
$('saveEpisode')?.addEventListener('click',async()=>{
 const seriesId=Number($('episodeSeries').value),season=Number($('episodeSeason').value),number=Number($('episodeNumber').value),title=$('episodeTitle').value.trim(),file=$('episodeFile').files[0],url=$('episodeUrl').value.trim(),btn=$('saveEpisode');
 if(!seriesId||season<1||number<1||!title||(!file&&!url)){alert('Choose a series, season, episode number, title, and a video file or playback URL.');return;}
 if(url&&!/^https:\/\//i.test(url)){alert('Use a secure https:// playback URL.');return;}
 btn.disabled=true;try{
  const {data:series,error:seriesError}=await db.from('titles').select('id').eq('id',seriesId).eq('type','Series').single();if(seriesError||!series)throw seriesError||new Error('Series not found.');
  let videoUrl=url||null;
  if(file){
   const progress=$('episodeUploadProgress'),bar=$('episodeUploadBar'),percent=$('episodeUploadPercent'),status=$('episodeUploadStatus'),details=$('episodeUploadDetails');
   progress.classList.remove('hidden');bar.value=0;percent.textContent='0%';status.textContent='Uploading episode video…';details.textContent='Preparing upload';
   const bunnyVideo=await window.novocainBunnyUpload(file,$('episodeTitle').value.trim(),(value,loaded,total)=>{
    bar.value=value;percent.textContent=value+'%';status.textContent=value===100?'Upload complete. Saving episode…':'Uploading episode video…';
    details.textContent=(loaded/1024/1024).toFixed(1)+' MB of '+(total/1024/1024).toFixed(1)+' MB';
   });
   videoUrl=bunnyVideo.playbackUrl;
  }
  const {error}=await db.from('episodes').upsert({series_id:seriesId,season_number:season,episode_number:number,title,video_url:videoUrl,published:true},{onConflict:'series_id,season_number,episode_number'});
  if(error)throw error;
  $('episodeTitle').value='';$('episodeUrl').value='';$('episodeFile').value='';if($('episodeUploadStatus'))$('episodeUploadStatus').textContent='Episode saved successfully.';alert('Episode saved.');await renderEpisodes();
 }catch(err){if($('episodeUploadStatus'))$('episodeUploadStatus').textContent='Upload/save failed: '+(err.message||err);alert('Could not save episode: '+(err.message||err));}finally{btn.disabled=false;}
});
$('episodeList')?.addEventListener('click',async e=>{const b=e.target.closest('[data-episode-delete]');if(!b)return;if(!confirm('Delete this episode record?'))return;const {error}=await db.from('episodes').delete().eq('id',Number(b.dataset.episodeDelete));if(error)alert('Delete denied: '+error.message);else renderEpisodes();});
