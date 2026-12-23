(() => {
 const db=window.novocainSupabase, $=id=>document.getElementById(id);
 const signin=$('signInForm'),signup=$('signUpForm');
 function message(id,text,kind='error'){const el=$(id);el.textContent=text;el.className=kind==='success'?'form-success':'form-error';}
 function mode(which){const isIn=which==='in';signin.classList.toggle('hidden',!isIn);signup.classList.toggle('hidden',isIn);$('showSignIn').classList.toggle('active',isIn);$('showSignUp').classList.toggle('active',!isIn);message('loginError','');message('signupError','');}
 $('showSignIn').addEventListener('click',()=>mode('in'));$('showSignUp').addEventListener('click',()=>mode('up'));
 if(new URLSearchParams(location.search).get('mode')==='signup')mode('up');
 if(new URLSearchParams(location.search).get('notice')==='admin')$('accessNotice').textContent='Admin access denied. Please sign in with an authorised administrator account.';
 signin.addEventListener('submit',async e=>{
  e.preventDefault();const b=signin.querySelector('button[type=submit]');b.disabled=true;b.textContent='Signing in…';message('loginError','');
  try{
   const {data,error}=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
   if(error)throw error;
   const {data:profile,error:profileError}=await db.from('profiles').select('role').eq('id',data.user.id).maybeSingle();
   if(profileError)throw new Error('Signed in, but your profile could not be checked: '+profileError.message);
   message('loginError','Sign-in successful. Opening your NOVOCAIN page…','success');
   location.replace(profile?.role==='admin'?'admin.html':'index.html');
  }catch(err){message('loginError','Sign-in denied: '+(err.message||'Please check your details.'));}
  finally{b.disabled=false;b.innerHTML='Sign in <span>↗</span>';}
 });
 signup.addEventListener('submit',async e=>{
  e.preventDefault();message('signupError','');const password=$('newPassword').value;
  if(password!==$('confirmPassword').value){message('signupError','The passwords do not match.');return;}
  const b=signup.querySelector('button[type=submit]');b.disabled=true;
  try{const {data,error}=await db.auth.signUp({email:$('newEmail').value.trim(),password,options:{data:{display_name:$('newName').value.trim()},emailRedirectTo:new URL('index.html',location.href).href}});if(error)throw error;
   if(data.session){message('signupError','Account created successfully. Opening NOVOCAIN…','success');location.replace('index.html');}
   else{message('signupError','Account created. Check your email to confirm it, then sign in.','success');mode('in');}
  }catch(err){message('signupError','Account creation denied: '+err.message);}
  finally{b.disabled=false;}
 });
 db.auth.getSession().then(async({data,error})=>{
  if(error||!data.session)return;
  const {data:profile}=await db.from('profiles').select('role').eq('id',data.session.user.id).maybeSingle();
  location.replace(profile?.role==='admin'?'admin.html':'index.html');
 });
})();
