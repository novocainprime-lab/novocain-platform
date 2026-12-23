(() => {
 const db=window.novocainSupabase; window.NOVOCAIN_USER=null;
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.NOVOCAIN_READY=(async()=>{
  const {data:{session},error}=await db.auth.getSession();
  if(error)console.error(error);
  const user=session?.user||null;let profile=null;
  if(user){const r=await db.from('profiles').select('role,display_name').eq('id',user.id).maybeSingle();profile=r.data;if(r.error)console.error('Profile lookup failed',r.error);}
  const isAdmin=profile?.role==='admin';
  window.NOVOCAIN_USER=user?{id:user.id,email:user.email,name:profile?.display_name||user.user_metadata?.display_name||user.email,role:isAdmin?'admin':'user'}:null;
  const path=location.pathname.toLowerCase();
  const protectedPage=['admin.html','analysis.html','com.html'].some(x=>path.endsWith(x));
  if(protectedPage&&!isAdmin){location.replace('auth.html?notice=admin');return null;}
  document.querySelectorAll('[data-admin-only]').forEach(el=>el.hidden=!isAdmin);
  document.querySelectorAll('[data-auth-area]').forEach(el=>{
   if(!user){el.innerHTML='<a class="account-link" href="auth.html">Sign in</a><a class="account-cta" href="auth.html?mode=signup">Sign up</a><a class="account-link" href="index.html?guest=1">Continue as guest</a>';}
   else{el.innerHTML=`<span class="account-name">${escape(window.NOVOCAIN_USER.name)}</span>${isAdmin?'<a class="account-link" href="admin.html">Admin</a>':''}<button class="account-cta" data-logout type="button">Log out</button>`;}
  });
  document.querySelectorAll('[data-logout]').forEach(btn=>btn.addEventListener('click',async()=>{
   btn.disabled=true;const {error}=await db.auth.signOut();
   if(error){alert('Logout denied: '+error.message);btn.disabled=false;return;}
   alert('You have been logged out successfully.');location.replace('index.html');
  }));
  return window.NOVOCAIN_USER;
 })();
})();
