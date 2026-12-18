// v12.0 authentication pilot. Local data is bound to one account per browser profile.
const authPanel = document.getElementById('authPanel');
const accountBar = document.getElementById('accountBar');
sessionStorage.removeItem('jeongbiToken');
async function authRequest(path, body, token=accessToken){
 const headers={'Content-Type':'application/json'};
 if(token) headers.Authorization='Bearer '+token;
 const r=await fetch(API_URL+path,{method:body===undefined?'GET':'POST',headers,cache:'no-store',...(body===undefined?{}:{body:JSON.stringify(body)})});
 const o=await r.json();
 if(!r.ok||!o.success){const e=new Error((o.error||'HTTP '+r.status)+(o.upstreamStatus?' | Google HTTP '+o.upstreamStatus:'')+(o.upstreamCode?' '+o.upstreamCode:'')+(o.hint?' | '+o.hint:''));e.status=r.status;throw e;}
 return o;
}
function clearSession(){personalSettings=null;accessToken='';sessionStorage.removeItem('jeongbiSession');root.hidden=true;accountBar.hidden=true;}
// v12.5.6: remember only the login email on this browser profile.
const rememberedEmailKey1256='jeongbiRememberedLoginEmail';
function getRememberedEmail1256(){try{return localStorage.getItem(rememberedEmailKey1256)||'';}catch{return '';}}
function setRememberedEmail1256(email){try{if(email)localStorage.setItem(rememberedEmailKey1256,email);else localStorage.removeItem(rememberedEmailKey1256);}catch{/* Storage may be unavailable in private browsing. */}}
function loginScreen(message='',register=false){
 root.hidden=true;accountBar.hidden=true;authPanel.hidden=false;
 authPanel.innerHTML=`<h1>${register?'초대 회원가입':'로그인'}</h1><form id="authForm"><label>이메일<input name="email" type="email" autocomplete="username" required></label>${register?'':'<label style="display:flex;align-items:center;gap:8px;margin:6px 0 12px"><input id="rememberEmail1256" type="checkbox" style="width:24px;height:24px;min-height:0;margin:0;accent-color:#ffc247">이메일 기억하기 (이 기기)</label>'}${register?'<label>이름<input name="name" required maxlength="100"></label><label>초대 코드<input name="token" required autocomplete="off"></label>':''}<label>비밀번호<input name="password" type="password" autocomplete="${register?'new-password':'current-password'}" required ${register?'minlength="12"':''}></label><button type="submit">${register?'가입':'로그인'}</button></form><button id="authSwitch">${register?'로그인으로':'초대 회원가입'}</button><p id="authMessage" role="status"></p>`;
 document.getElementById('authMessage').textContent=message;
 document.getElementById('authSwitch').onclick=()=>loginScreen('',!register);
 const form=document.getElementById('authForm');
 const remember=document.getElementById('rememberEmail1256');
 if(!register&&remember){
  const saved=getRememberedEmail1256();
  if(saved){form.elements.email.value=saved;remember.checked=true;}
  remember.onchange=()=>{if(!remember.checked)setRememberedEmail1256('');};
 }
 form.onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget;const b=f.querySelector('button');b.disabled=true;const data=Object.fromEntries(new FormData(f));f.elements.password.value='';
  try{const o=await authRequest(register?'/api/auth/register':'/api/auth/login',data,'');if(register){loginScreen('가입 완료. 로그인하세요.');return;}if(!o.token)throw Error('세션 토큰 없음');accessToken=o.token;sessionStorage.setItem('jeongbiSession',accessToken);await verifySession();setRememberedEmail1256(remember?.checked?String(data.email||'').trim():'');}
  catch(err){clearSession();loginScreen(err.message,register);}finally{data.password='';b.disabled=false;}
 };
}
async function verifySession(){
 const o=await authRequest('/api/auth/me');const u=o.user;if(!u?.id)throw Error('사용자 정보 없음');
 const owner=localStorage.getItem('jeongbiLocalOwner');
 if(owner&&owner!==u.id)throw Error('이 브라우저의 정비 데이터는 다른 계정에 연결되어 있습니다. 별도 브라우저 프로필을 사용하세요.');
 if(!owner){if(!confirm('이 브라우저의 기존 차량, 정비 이력 및 사진을 현재 계정에 연결할까요? 공유 기기에서는 별도 브라우저 프로필을 사용하세요.'))throw Error('로컬 데이터 연결 취소');localStorage.setItem('jeongbiLocalOwner',u.id);}
 authPanel.hidden=true;accountBar.hidden=false;accountBar.replaceChildren();const label=document.createElement('p');label.textContent=(u.name||u.email)+' / '+u.role;const b=document.createElement('button');b.textContent='로그아웃';b.onclick=logoutAccount;accountBar.append(label,b);root.hidden=false;try{personalSettings=(await authRequest('/api/settings')).settings;}catch{personalSettings=null;}home();
}
async function logoutAccount(){if(!confirm('로그아웃할까요? 진행 중인 미저장 작업은 사라질 수 있습니다.'))return;let failed=false;try{await authRequest('/api/auth/logout',{});}catch{failed=true;}finally{clearSession();if(failed)alert('서버 세션 폐기 실패. 이 기기의 토큰은 삭제했습니다.');location.reload();}}
(async()=>{if(!accessToken){loginScreen();return;}try{await verifySession();}catch(e){clearSession();loginScreen(e.message);}})();
