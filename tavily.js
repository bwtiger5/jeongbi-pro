// v12.5.5: personal Tavily configuration and evidence-based candidate review.
function tavilySummary1255(t){
 return t ? `${t.configured?'Key 등록됨':'Key 미등록'} · ${t.month} · ${t.depth} · 앱 집계 ${t.used}/${t.limit} 크레딧 (예상 잔여 ${t.remaining})` : '사용량 확인 불가';
}
const home1255=home;
home=function(){
 home1255();
 root.insertAdjacentHTML('beforeend',btn('Tavily 웹 검색 설정 및 사용량','tavilySettings1255()')+'<p id="tavilyHome1255" role="status">Tavily 상태 조회 중...</p>');
 const el=$('tavilyHome1255'),token=accessToken;
 authRequest('/api/tavily',undefined,token).then(r=>{if(el?.isConnected&&token===accessToken)el.textContent=tavilySummary1255(r.tavily);}).catch(e=>{if(el?.isConnected)el.textContent='Tavily 상태 확인 실패: '+e.message;});
};
// v12.5.8: visible test progress, quota checks, timeout and Tavily-specific errors.
async function tavilySettingsRequest1258(path,body,token){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),35000);
 try{
  const r=await fetch(API_URL+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,...(body===undefined?{}:{body:JSON.stringify(body)})});
  let data;try{data=await r.json();}catch{throw Error('서버 응답 형식 오류 (HTTP '+r.status+')');}
  if(!r.ok||!data.success){
   const messages={'Tavily key required':'개인 Tavily API Key를 먼저 등록하세요.','Monthly app credit limit reached or disabled':'월간 앱 한도가 0이거나 소진되었습니다. 한도를 확인하고 저장하세요.','Tavily connection failed':'Tavily 서버 연결 실패','Tavily request failed':'Tavily 요청 실패','Unauthorized':'로그인 세션 만료 · 다시 로그인하세요.','Invalid settings or free plan not confirmed':'무료 플랜 확인 및 월간 한도를 확인하세요.','Confirm free plan and valid key':'무료 플랜을 확인하고 올바른 Tavily Key를 입력하세요.'};
   const err=new Error((messages[data.error]||data.error||'서버 요청 실패')+' (HTTP '+r.status+(data.upstreamStatus?', Tavily HTTP '+data.upstreamStatus:'')+')');err.tavily=data.tavily;throw err;
  }
  return data;
 }catch(e){if(controller.signal.aborted)throw Error('35초 응답 시간 초과 · 요청이 처리됐을 수 있으므로 사용량을 확인한 뒤 다시 시도하세요.');throw e;}
 finally{clearTimeout(timer);}
}
async function tavilySettings1255(){
 if(busy)return;captureVehicle();
 root.innerHTML='<h1>Tavily 웹 검색 설정</h1><p id="tvStatus1255" role="status">조회 중...</p><section id="tvForm1255" hidden><label>개인 Tavily API Key<input id="tvKey1255" type="password" autocomplete="off" placeholder="tvly-..."></label><label><input id="tvFree1255" type="checkbox" style="width:auto;min-height:0"> Tavily 무료 플랜이며 유료 결제가 연결되지 않았음을 확인했습니다.</label><button id="tvSaveKey1255">Key 등록 / 변경 (한도 0으로 초기화)</button><label>검색 깊이<select id="tvDepth1255"><option value="basic">Basic (1 크레딧/검색)</option><option value="advanced">Advanced (2 크레딧/검색)</option></select></label><label>월간 앱 크레딧 한도 (0~1000)<input id="tvLimit1255" type="number" min="0" max="1000" step="1"></label><button id="tvSave1255">한도 저장</button><button id="tvTest1255">연결 테스트 (1 크레딧)</button><p id="tvTestResult1258" role="status" aria-live="polite" style="border:1px solid #657585;border-radius:8px;padding:10px;min-height:44px">아직 연결 테스트를 실행하지 않았습니다.</p><button id="tvRefresh1258">사용량 새로고침 (검색 미실행)</button><button id="tvDelete1255">Key 삭제</button><p>앱 자체 예상 사용량입니다. 다른 앱의 사용량이나 실제 무료 잔여량은 Tavily 대시보드에서 확인하세요. 0은 검색 차단입니다.</p><p><a href="https://app.tavily.com/" target="_blank" rel="noopener noreferrer">Tavily 대시보드</a></p></section>'+btn('돌아가기','home()');
 const panel=$('tvForm1255'),status=$('tvStatus1255'),test=$('tvTest1255'),feedback=$('tvTestResult1258'),token=accessToken;
 const active=()=>panel.isConnected&&token===accessToken&&!root.hidden;
 let current=null;
 function tell(text,type='info'){if(!active())return;feedback.textContent=text;feedback.style.color=type==='error'?'#ff9999':type==='success'?'#a6e5af':'#ffc247';}
 function show(r){if(!active())return;const t=r.tavily;if(!t)throw Error('Tavily 설정 응답이 없습니다.');current=t;status.textContent=tavilySummary1255(t);$('tvDepth1255').value=t.depth;$('tvLimit1255').value=t.limit;panel.hidden=false;}
 function free(){if(!$('tvFree1255').checked)throw Error('무료 플랜 및 결제 상태를 확인하세요.');}
 async function run(fn,message='처리 중...'){
  if(busy){tell('다른 요청 처리 중입니다. 완료 후 다시 시도하세요.');return;}
  busy=true;const controls=[...root.querySelectorAll('button,input,select')],states=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);tell(message);
  try{await fn();}catch(e){if(active()){if(e.tavily)show({tavily:e.tavily});tell('실패 · '+e.message,'error');}}finally{busy=false;controls.forEach((x,i)=>x.disabled=states[i]);test.textContent='연결 테스트 (1 크레딧)';}
 }
 $('tvSaveKey1255').onclick=()=>run(async()=>{free();const key=$('tvKey1255').value.trim();$('tvKey1255').value='';if(!key)throw Error('Key를 입력하세요.');show(await tavilySettingsRequest1258('/api/tavily/key',{apiKey:key,freePlanConfirmed:true},token));tell('Key 등록 완료 · 월간 한도를 저장한 뒤 연결 테스트를 실행하세요.','success');});
 $('tvSave1255').onclick=()=>run(async()=>{free();const raw=$('tvLimit1255').value,limit=Number(raw);if(!raw||!Number.isInteger(limit)||limit<0||limit>1000)throw Error('0~1000 정수 한도를 입력하세요.');show(await tavilySettingsRequest1258('/api/tavily/settings',{limit,depth:$('tvDepth1255').value,freePlanConfirmed:true},token));tell('한도 저장 완료 · '+tavilySummary1255(current),'success');});
 test.onclick=()=>{
  if(busy){tell('다른 요청 처리 중입니다. 잠시 기다려 주세요.');return;}
  if(!current?.configured){tell('실행 불가 · API Key를 먼저 등록하세요.','error');return;}
  if(!(current.remaining>=1)){tell('실행 불가 · 저장된 월간 한도가 0이거나 소진되었습니다. 한도를 먼저 저장하세요.','error');return;}
  if(!confirm('Tavily 연결 테스트에 1 크레딧을 사용합니다. 계속할까요?')){tell('연결 테스트를 취소했습니다.');return;}
  test.textContent='연결 테스트 진행 중...';
  return run(async()=>{const r=await tavilySettingsRequest1258('/api/tavily/test',{},token);show(r);if(r.connected!==true)throw Error('검색 연결이 확인되지 않았습니다.');tell('연결 성공 · 검색 결과 '+(Array.isArray(r.results)?r.results.length:0)+'건 · '+tavilySummary1255(r.tavily),'success');},'Tavily 서버 연결 테스트 중… 최대 35초');
 };
 $('tvRefresh1258').onclick=()=>run(async()=>{show(await tavilySettingsRequest1258('/api/tavily',undefined,token));tell('사용량 새로고침 완료 · '+tavilySummary1255(current),'success');});
 $('tvDelete1255').onclick=()=>{if(confirm('개인 Tavily Key를 삭제하고 한도를 0으로 변경할까요?'))run(async()=>{show(await tavilySettingsRequest1258('/api/tavily/key/delete',{},token));tell('Key 삭제 완료','success');});};
 try{show(await tavilySettingsRequest1258('/api/tavily',undefined,token));}catch(e){if(active())status.textContent='조회 실패: '+e.message;}
}
function tavilyPanel1255(kind){
 if(!$('variant124'))return;
 const panel=document.createElement('section');panel.style.cssText='border:1px solid #ffc247;border-radius:9px;padding:10px;margin:10px 0';
 panel.innerHTML='<h2>웹 검색 + Gemini 사양 분석</h2><p>국내 차량 카포스 우선 검색 · 결과는 미검증 후보이며 제조사 확인 필요</p><button type="button">Tavily + Gemini 조회</button><p role="status"></p><div></div>';
 const button=panel.querySelector('button'),status=panel.querySelector('[role=status]'),results=panel.lastElementChild,token=accessToken;
 const active=()=>panel.isConnected&&token===accessToken&&!root.hidden;
 const host=kind==='oil'?$('aiSources'): $('queryPage1011');
 if(host)host.after(panel);else root.append(panel);
 button.onclick=async()=>{
  if(busy||!active())return;
  let controls=[],states=[];
  try{
   const vehicle=vehicle124(kind),identity=JSON.stringify(vehicle);
   if(!vehicle.engine)throw Error('엔진 형식을 먼저 입력하세요.');
   busy=true;controls=[...root.querySelectorAll('button,input,select,textarea')];states=controls.map(e=>e.disabled);controls.forEach(e=>e.disabled=true);
   results.replaceChildren();status.textContent='검색 준비 상태 확인 중...';
   const [health,t,g,q]=await Promise.all([
    fetch(API_URL+'/api/health',{cache:'no-store'}).then(r=>r.json()),
    authRequest('/api/tavily',undefined,token),authRequest('/api/settings',undefined,token),authRequest('/api/gemini-quota',undefined,token)
   ]);
   if(!active())return;
   if(!/^\d+\.\d+(?:\.\d+)?$/.test(String(health.version))|| (Number(String(health.version).split('.')[0])<11 || (Number(String(health.version).split('.')[0])===11 && Number(String(health.version).split('.')[1])<12)))throw Error('Worker v11.12 이상 배포 후 이용하세요.');
   const local=/hyundai|kia|genesis|ssangyong|kg mobility|현대|기아|제네시스|쌍용|르노코리아|한국지엠/i.test(vehicle.manufacturer);
   const credits=(local?4:2)*(t.tavily.depth==='advanced'?2:1);
   if(!t.tavily.configured||t.tavily.remaining<credits)throw Error('Tavily Key 또는 월간 앱 한도를 확인하세요 (필요 크레딧: '+credits+').');
   if(!g.settings.geminiConfigured||!['gemini-3.5-flash-lite','gemini-3.1-flash-lite'].includes(g.settings.geminiModel))throw Error('개인 Gemini Key와 지원 모델을 설정하세요.');
   if(q.quota.remaining<1||q.quota.blocked)throw Error('Gemini 일일 앱 한도를 확인하세요.');
   if(!confirm('차종, 연식, 엔진 및 세부 형식만 외부 검색 및 Gemini로 전송합니다. VIN, 차량번호, 주행거리는 전송하지 않습니다. 최대 Tavily '+credits+' 크레딧 및 Gemini 1회 호출을 사용합니다. 계속할까요?')){status.textContent='검색 취소';return;}
   status.textContent='웹 검색 및 Gemini 분석 중... (여러 검색으로 시간이 걸릴 수 있습니다)';
   const r=await authRequest('/api/tavily/analyze',{job:kind,vehicle,externalSearchConfirmed:true},token);
   if(!active())return;
   if(r.verified!==false||r.requiresReview!==true||!r.candidate||typeof r.candidate!=='object'||Array.isArray(r.candidate))throw Error('미검증 후보 응답 형식 오류');
   status.textContent='조회 완료 · '+tavilySummary1255(r.tavily)+' · Gemini 예상 잔여 '+(r.quota?.remaining??'확인 필요');
   const details=document.createElement('details');details.open=true;const heading=document.createElement('summary');heading.textContent='검색 결과 및 미검증 사양 후보';details.append(heading);
   const pre=document.createElement('pre');pre.textContent=JSON.stringify(r.candidate,null,2);details.append(pre);
   const evidence=document.createElement('p');evidence.textContent='검색 출처 (검색 결과 자체는 적용 근거가 아님):';details.append(evidence);
   for(const x of (r.searchResults||[])){try{const u=new URL(x.url);if(!['https:','http:'].includes(u.protocol))continue;const p=document.createElement('p'),a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=x.title||u.hostname;p.append(a);p.style.overflowWrap='anywhere';details.append(p);}catch{}}
   results.append(details);
   const apply=document.createElement('button');apply.textContent='후보 입력란에 반영 (기존값 교체 / 검증 필요)';results.append(apply);
   apply.onclick=()=>{if(busy||!active())return;try{if(JSON.stringify(vehicle124(kind))!==identity)throw Error('차량 정보가 변경되었습니다. 다시 검색하세요.');if(!confirm('미검증 후보를 입력란에 반영합니다. 기존 입력은 교체되며 미확인 값은 공란으로 남습니다. 실제 작업 전 제조사 자료를 확인하세요.'))return;apply124(kind,r.candidate);apply.disabled=true;status.textContent='미검증 초안 반영 완료 · 실제 작업 및 DB 등록은 별도 확인 필요';}catch(e){status.textContent='반영 실패: '+e.message;}};
  }catch(e){if(active())status.textContent='조회 실패: '+e.message+' · 사용량은 설정 메뉴에서 다시 확인하세요.';}
  finally{busy=false;controls.forEach((e,i)=>{e.disabled=states[i];});}
 };
}
const spec1255=spec,select1255=selectJob;
spec=function(){spec1255();tavilyPanel1255('oil');};
selectJob=function(k){select1255(k);if(k==='brake'||k==='tire')tavilyPanel1255(k);};
