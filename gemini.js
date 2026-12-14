// Jeongbi PRO v9 integration for v8.1
const API_URL='https://jeongbi-pro-api.bwtiger.workers.dev';
let accessToken=sessionStorage.getItem('jeongbiSession')||'';
let busy=false;
async function aiCall(body){
 if(!accessToken) throw Error('로그인이 필요합니다.');
 const r=await fetch(API_URL+'/api/gemini',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+accessToken},body:JSON.stringify(body)});
 const o=await r.json(); if(!r.ok||!o.success)throw Error((o.error||'API 오류 '+r.status)+(o.upstreamStatus?' (Gemini HTTP '+o.upstreamStatus+')':''));
 const t=String(o.text||''); let data; try{data=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));}catch{if(body.mode!=='spec')throw Error('AI 응답 형식 오류');} return {data,raw:t,grounding:o.grounding};
}
function captureVehicle(){for(const k of ['plate','vin','km'])if($(k))v[k]=$(k).value;}
const oldHome=home;
home=function(){oldHome();root.querySelector('.home-actions').insertAdjacentHTML('beforeend',btn('AI 연결 설정','aiSettings()'));const b=root.querySelector('button[onclick="ocr()"]');b.insertAdjacentHTML('beforebegin',btn('Gemini 사진 인식','aiOCR()'));};
let personalSettings=null;
async function aiSettings(){
 captureVehicle();root.innerHTML='<h1>개인 AI 연결 설정</h1><p id="settingsStatus" role="status">설정 조회 중...</p><div id="settingsForm" hidden><p id="keyState"></p><label>기본 AI<select id="preferredAI"><option value="chatgpt">ChatGPT</option><option value="gemini">Gemini</option></select></label><label>Gemini 모델<select id="geminiModel"></select><button id="loadModels">사용 가능 모델 조회</button><p id="modelInfo"></p></label><label>보고서 수신 이메일<input id="reportEmail" type="email" autocomplete="email"></label><button id="saveSettings">설정 저장</button><label>개인 Gemini API Key<input id="personalKey" type="password" autocomplete="off" maxlength="4096" spellcheck="false"></label><button id="saveKey">Key 등록 / 변경</button><button id="testKey">연결 테스트</button><button id="deleteKey">Key 삭제</button></div>'+btn('Gemini 검색 및 사용량 관리','quotaScreen1253()')+btn('돌아가기','home()');
 const panel=$('settingsForm'),status=$('settingsStatus');
 function display(s){personalSettings=s;$('keyState').textContent=s.geminiConfigured?'Gemini Key 등록됨':'Gemini Key 미등록';$('preferredAI').value=s.preferredAI;const sel=$('geminiModel');if(![...sel.options].some(o=>o.value===s.geminiModel))sel.add(new Option(s.geminiModel+' (기존 설정)',s.geminiModel));sel.value=s.geminiModel;$('reportEmail').value=s.reportEmail||'';$('testKey').disabled=!s.geminiConfigured;$('deleteKey').disabled=!s.geminiConfigured;}
 async function run(action){if(panel.dataset.busy)return;panel.dataset.busy='1';const controls=[...panel.querySelectorAll('button,input,select')];controls.forEach(x=>x.disabled=true);status.textContent='처리 중...';try{await action();}catch(e){status.textContent=e.message;}finally{delete panel.dataset.busy;controls.forEach(x=>x.disabled=false);if(personalSettings&&panel.isConnected){$('testKey').disabled=!personalSettings.geminiConfigured;$('deleteKey').disabled=!personalSettings.geminiConfigured;}}}
 try{const r=await authRequest('/api/settings');if(!panel.isConnected)return;display(r.settings);panel.hidden=false;status.textContent='설정 조회 완료';}catch(e){status.textContent=e.message;return;}
 async function loadModels(){const r=await authRequest('/api/settings/gemini-models');if(!panel.isConnected)return;const sel=$('geminiModel'),current=sel.value;sel.replaceChildren();if(!r.models.includes(current))sel.add(new Option(current+' (목록에 없음)',current));for(const m of r.models)sel.add(new Option(m+(r.searchModels.includes(m)?' · 앱 검색 허용':''),m));sel.value=current;$('modelInfo').textContent=r.models.length+'개 모델 조회 · 목록은 무료/검색 지원 보장이 아닙니다.';status.textContent='모델 목록 조회 완료';}
 $('loadModels').onclick=()=>run(loadModels);
 if(personalSettings.geminiConfigured)run(loadModels);
 $('saveSettings').onclick=()=>run(async()=>{const email=$('reportEmail');if(!email.checkValidity())throw Error('이메일 형식을 확인하세요.');const r=await authRequest('/api/settings',{preferredAI:$('preferredAI').value,geminiModel:$('geminiModel').value.trim(),reportEmail:email.value.trim()||null});if(!panel.isConnected)return;display(r.settings);status.textContent='설정 저장 완료';});
 $('saveKey').onclick=()=>run(async()=>{const input=$('personalKey');const apiKey=input.value.trim();input.value='';if(!apiKey)throw Error('API Key를 입력하세요.');const r=await authRequest('/api/settings/gemini-key',{apiKey});if(!panel.isConnected)return;display(r.settings);status.textContent='Key 저장 완료';});
 $('testKey').onclick=()=>run(async()=>{if($('geminiModel').value!==personalSettings.geminiModel)throw Error('모델 선택 후 설정 저장을 먼저 누르세요.');const r=await authRequest('/api/settings/gemini-key/test',{});status.textContent=r.connected?'연결 성공: '+r.geminiModel:'연결 확인 필요';});
 $('deleteKey').onclick=()=>{if(confirm('개인 Gemini API Key를 삭제할까요?'))run(async()=>{const r=await authRequest('/api/settings/gemini-key/delete',{});if(!panel.isConnected)return;display(r.settings);status.textContent='Key 삭제 완료';});};
}
function reportEmailDefault(){return personalSettings?personalSettings.reportEmail||'':read('email','');}
async function encodePhoto(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,2000/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return {mimeType:'image/jpeg',data:c.toDataURL('image/jpeg',0.88).split(',')[1]};}finally{URL.revokeObjectURL(url);}}
let aiVehicle={};
async function aiOCR(){if(busy)return;captureVehicle();if(!photos.plate&&!photos.vin)return alert('사진을 선택하세요');if(!confirm('사진을 Google Gemini로 전송합니다. 고객 정보 전송 권한을 확인했습니까?'))return;busy=true;try{$('status').textContent='Gemini 인식 중…';const images=await Promise.all(Object.values(photos).map(encodePhoto));const {data}=await aiCall({mode:'ocr',images});aiVehicle=data;for(const k of ['plate','vin'])if(data[k]&&$(k))$(k).value=String(data[k]);captureVehicle();$('status').textContent='인식 완료. 실제 VIN과 대조 후 승인하세요.';}catch(e){if($('status'))$('status').textContent=e.message;}finally{busy=false;}}
const oldLookup=lookup;
lookup=function(){captureVehicle();if(aiVehicle.vin&&String(aiVehicle.vin).toUpperCase()!==v.vin.trim().toUpperCase())aiVehicle={};oldLookup();};
let autoAttempted=false;
const oldSpec=spec;
spec=function(){
 oldSpec();
 const grid=document.createElement("div");grid.className="spec-grid"; const labels=[...root.querySelectorAll(":scope > label")]; root.insertBefore(grid,labels[0]); labels.forEach(el=>grid.append(el));
 for(const el of root.querySelectorAll('button[onclick="ask()"],button[onclick="importAnswer()"],#answer'))el.remove();
 if(!s.maker&&aiVehicle.manufacturer)$('maker').value=aiVehicle.manufacturer;
 for(const k of ['model','year','engine'])if(!s[k]&&aiVehicle[k])$(k).value=aiVehicle[k];
 const approval=root.querySelector('button[onclick="approve()"]');
 grid.insertAdjacentHTML('beforebegin',btn('Gemini 정비 사양 조회 / 재검사','aiSpec()')+'<p id="aiStatus" role="status" aria-live="polite"></p><div id="aiSources"></div>');
 grid.insertAdjacentHTML('beforebegin',btn('ChatGPT 정비사양 조회 · 질문 복사','copyOil1014()')+btn('피클(Pickle) 정비사양 조회 · 질문 복사',"copy124('oil','피클')")+'<details id="oilPromptBox"><summary>질문 직접 복사</summary><textarea id="oilPrompt" readonly rows="4"></textarea></details><label>ChatGPT / 피클 답변<textarea id="oilAnswer" rows="4" placeholder="답변 전체 붙여넣기"></textarea></label>'+btn('답변 자동 분석 및 적용','applyOil1014()'));

};
async function aiSpec(){
 if(busy)return;
 const status=$('aiStatus'), approval=root.querySelector('button[onclick="approve()"]');
 const vehicle={manufacturer:$('maker').value.trim(),model:$('model').value.trim(),year:$('year').value.trim(),engine:$('engine').value.trim()};
 vehicle.vin=v.vin; if(!vehicle.vin&&!vehicle.model){status.textContent='VIN 또는 차종을 입력하세요.';return;} if(!confirm('차량 식별 정보(VIN 포함)를 Gemini로 전송합니다. 전송 권한을 확인했습니까?'))return;
 if(!accessToken){status.textContent='로그인이 필요합니다.';return;}
 busy=true;approval.disabled=true;
 const controls=[...root.querySelectorAll('input,select,button')];const states=controls.map(e=>e.disabled);controls.forEach(e=>e.disabled=true);
 try{
 status.textContent='Gemini 정비 사양 검색 중…'; $('aiSources').replaceChildren();
 const {data:d,raw,grounding:g}=await aiCall({mode:'spec',vehicle});
 if(!status.isConnected)return;
 const fmt=x=>Array.isArray(x)?x.join('–'):x==null||typeof x==='object'?'':String(x);
 if(d){ for(const [k,val] of Object.entries({maker:d.manufacturer,model:d.model,year:d.year,engine:d.engine}))if(!$(k).value&&val)$(k).value=fmt(val); const filter=d.filterTorqueNm!=null?fmt(d.filterTorqueNm):d.filterTurns!=null?fmt(d.filterTurns)+' 회전 (제조사 절차 확인)':'';
 const capacity=fmt(d.oilCapacity).trim(); const normalizedCapacity=capacity.match(/^(\d+(?:\.\d+)?)\s*(?:L|ℓ|리터)?$/i)?.[1]||capacity; const map={oil:d.oilGrade,volume:normalizedCapacity,drain:d.drainTorqueNm,filter,filterPN:d.oilFilterPart,airPN:d.airFilterPart};
 for(const [k,val] of Object.entries(map))if(fmt(val).trim())$(k).value=fmt(val); }
 status.textContent=d?'':'응답 형식 오류: 다시 조회하거나 직접 입력하세요.';
 if(d)status.textContent='조회 완료 · 실제 차량 사양 확인 후 승인';
 }catch(e){status.textContent='조회 실패: '+e.message+'';}
 finally{busy=false;controls.forEach((e,i)=>e.disabled=states[i]);approval.disabled=false;}
}
const oldReset=reset;reset=function(){aiVehicle={};autoAttempted=false;oldReset();};home();

// Dedicated odometer OCR, separate from plate/VIN photos.
async function kmPhoto1017(el){const file=el.files?.[0];if(!file||busy)return;const status=$('kmStatus1017'),field=$('km');if(!confirm('계기판 사진을 Gemini로 전송하여 누적 주행거리(ODO)를 읽습니다. 전송하시겠습니까?'))return;busy=true;try{status.textContent='계기판 인식 중…';const {data}=await aiCall({mode:'odometer',images:[await encodePhoto(file)]});if(!field.isConnected)return;const n=data?.km;if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>9999999){status.textContent='누적 주행거리 확인 불가 · 직접 입력 또는 다시 촬영';return;}field.value=String(n);captureVehicle();status.textContent='인식 완료 · 실제 ODO 및 km 단위를 확인하세요.';}catch(e){if(status.isConnected)status.textContent='인식 실패: '+e.message+' / 직접 입력 가능';}finally{busy=false;}}

// v12.5.1: VIN-only identification, separate from photo OCR.
const home1251=home;
const vinFields1251={manufacturer:'제조사',model:'차종',year:'연식',engine:'엔진 형식',displacement:'배기량',variant:'세부 트림'};
function vinPreview1251(){
 const panel=$('vinPreview1251');if(!panel)return;
 const vin=$('vin').value.toUpperCase().replace(/\s/g,'');
 panel.textContent=aiVehicle.vin===vin&&vin?Object.entries(vinFields1251).map(([k,l])=>l+': '+(aiVehicle[k]||'미확인')).join(' / ')+' — AI 미검증, 실제 차량과 대조 필요':'';
}
home=function(){home1251();$('vin').closest('.vehicle-row').insertAdjacentHTML('afterend',btn('VIN으로 Gemini 차량 정보 조회','vinLookup1251()')+'<p id="vinPreview1251" role="status"></p>');$('vin').addEventListener('input',vinPreview1251);vinPreview1251();};
async function vinLookup1251(){
 if(busy)return;captureVehicle();const field=$('vin'),status=$('status');const vin=field.value.toUpperCase().replace(/\s/g,'');
 if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)){status.textContent='VIN 17자리를 확인하세요 (I, O, Q 제외).';return;}
 if(!confirm('VIN만 Google Gemini로 전송합니다. 전송 권한을 확인했습니까?'))return;
 field.value=vin;v.vin=vin;const token=accessToken;busy=true;const controls=[...root.querySelectorAll('button,input')],states=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);
 try{status.textContent='VIN 차량 정보 조회 중…';const {data}=await aiCall({mode:'vinLookup',vin});if(!field.isConnected||token!==accessToken||root.hidden)return;
 if(!data||data.vin!==vin)throw Error('VIN 응답 불일치');
 const result={vin};for(const k of Object.keys(vinFields1251)){const x=data[k];if((typeof x==='string'||typeof x==='number')&&String(x).length<=150&&!/^(null|unknown|미확인|확인 불가|추정)$/i.test(String(x).trim()))result[k]=String(x).trim();}
 if(result.year&&!/^\d{4}$/.test(result.year))delete result.year;
 if(!Object.keys(vinFields1251).some(k=>result[k]))throw Error('확인 가능한 차량 정보가 없습니다. 수동 입력하세요.');
 aiVehicle=result;vinPreview1251();status.textContent='AI 차량 정보 조회 완료. 실제 차량과 대조 후 승인하세요.';
 }catch(e){if(status.isConnected&&token===accessToken)status.textContent='VIN 조회 실패: '+e.message;}finally{busy=false;controls.forEach((x,i)=>x.disabled=states[i]);}
}

// v12.5.2: free NHTSA vPIC lookup and manual AI alternatives.
const home1252=home;
home=function(){home1252();$('vinPreview1251').insertAdjacentHTML('beforebegin',btn('NHTSA VIN 조회 (무료 API)','nhtsa1252()')+btn('ChatGPT VIN 조회 · 질문 복사',"copyVin1252('ChatGPT')")+btn('피클 VIN 조회 · 질문 복사',"copyVin1252('피클')")+'<details id="vinManual1252"><summary>VIN 질문 및 답변</summary><textarea id="vinPrompt1252" readonly rows="4"></textarea><textarea id="vinAnswer1252" rows="4" placeholder="JSON 답변 붙여넣기"></textarea>'+btn('차량 정보 반영','applyVin1252()')+'</details><p><a href="https://www.hyundai.com/kr/ko/service-membership/check-specifications" target="_blank" rel="noopener noreferrer">현대자동차 공식 사양 조회</a></p>');};
function validVin1252(){const vin=$('vin').value.toUpperCase().replace(/\s/g,'');if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin))throw Error('VIN 17자리를 확인하세요 (I, O, Q 제외).');return vin;}
function acceptVin1252(vin,data,source){if(validVin1252()!==vin||data.vin!==vin)throw Error('VIN 불일치');const result={vin};for(const k of Object.keys(vinFields1251)){const x=data[k];if((typeof x==='string'||typeof x==='number')&&String(x).trim()&&String(x).length<=150&&!/^(null|unknown|not applicable|미확인|확인 불가|추정)$/i.test(String(x).trim()))result[k]=String(x).trim();}if(result.year&&!/^\d{4}$/.test(result.year))delete result.year;if(!Object.keys(vinFields1251).some(k=>result[k]))throw Error('확인 가능한 차량 정보 없음');aiVehicle=result;$('vin').value=vin;captureVehicle();vinPreview1251();$('status').textContent=source+' 조회 결과 · 실제 차량과 대조 후 승인하세요.';}
async function nhtsa1252(){if(busy)return;const status=$('status'),field=$('vin');let vin;try{vin=validVin1252();}catch(e){status.textContent=e.message;return;}if(!confirm('VIN만 미국 NHTSA vPIC 서버로 전송합니다. 전송 권한을 확인했습니까?'))return;const token=accessToken;busy=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);try{status.textContent='NHTSA 조회 중…';const r=await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/'+encodeURIComponent(vin)+'?format=json',{signal:controller.signal,credentials:'omit',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=(await r.json()).Results?.[0];if(!field.isConnected||token!==accessToken||root.hidden)return;if(!d||String(d.VIN).toUpperCase()!==vin)throw Error('VIN 응답 불일치');if(String(d.ErrorCode).trim()!=='0')throw Error('완전한 VIN 해석 실패: '+String(d.ErrorCode||'unknown')+' / 국내 차량은 다른 조회 방식 사용');acceptVin1252(vin,{vin,manufacturer:d.Manufacturer||d.Make,model:d.Model,year:d.ModelYear,engine:d.EngineModel,displacement:d.DisplacementCC,variant:d.Trim},'NHTSA vPIC');}catch(e){if(field.isConnected&&token===accessToken)status.textContent='NHTSA 조회 실패: '+e.message;}finally{clearTimeout(timer);busy=false;}}
async function copyVin1252(provider){try{const vin=validVin1252();if(!confirm('VIN을 '+provider+'에 제공할 질문을 복사할까요?'))return;const p=$('vinPrompt1252');p.value='VIN '+vin+' 차량을 제조사 공식 자료 우선으로 웹 검색하세요. 정확한 VIN 적용이 확인되지 않은 값은 null, 유사 차량은 notes에만 기록. JSON만 반환: '+JSON.stringify({vin,manufacturer:null,model:null,year:null,engine:null,displacement:null,variant:null,sources:[],notes:''});$('vinManual1252').open=true;try{await navigator.clipboard.writeText(p.value);$('status').textContent=provider+' 질문 복사 완료';}catch{p.focus();p.select();$('status').textContent='질문을 직접 복사하세요.';}}catch(e){$('status').textContent=e.message;}}
function applyVin1252(){try{const vin=validVin1252();const raw=$('vinAnswer1252').value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');acceptVin1252(vin,JSON.parse(raw),'외부 AI 미검증');}catch(e){$('status').textContent='답변 적용 실패: '+e.message;}}
const home1253=home;
home=function(){home1253();root.insertAdjacentHTML('beforeend',btn('Gemini 검색 및 사용량 관리','quotaScreen1253()')+'<p id="quotaHome1253"></p>');refreshQuota1253();};
async function refreshQuota1253(){const el=$('quotaHome1253');if(!el)return;try{const {quota:q}=await authRequest('/api/gemini-quota');if(el.isConnected)el.textContent=`Gemini 앱 호출 ${q.used}/${q.limit} · 예상 잔여 ${q.remaining} · 검색 ${q.search?'ON':'OFF'}`;}catch(e){if(el.isConnected)el.textContent='사용량 조회 실패: '+e.message;}}
async function quotaScreen1253(){captureVehicle();root.innerHTML='<h1>Gemini 검색 및 사용량</h1><p id="quotaStatus1253">조회 중...</p><label>일일 앱 호출 제한<input id="quotaLimit1253" type="number" min="0" max="10000" step="1"></label><label><input id="quotaSearch1253" type="checkbox">VIN 및 정비 사양 Google 검색 활성화</label><label><input id="quotaConfirm1253" type="checkbox">Google 프로젝트의 유료 결제가 연결되지 않았음을 확인했습니다.</label><button id="quotaSave1253" disabled>저장</button><p>앱 자체 집계이며 Google 실제 무료 잔여량이 아닙니다. 다른 앱의 호출 및 내부 검색 횟수는 포함되지 않습니다. 0은 호출 차단입니다.</p><p><a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noopener noreferrer">Google 실제 한도 확인</a></p>'+btn('돌아가기','home()');const el=$('quotaStatus1253'),save=$('quotaSave1253');function show(q){el.textContent=`태평양 날짜 ${q.day} · 오늘 ${q.used}건 · 예상 잔여 ${q.remaining}건${q.blocked?' · 429로 차단됨':''}`;$('quotaLimit1253').value=q.limit;$('quotaSearch1253').checked=q.search;}try{const r=await authRequest('/api/gemini-quota');if(!el.isConnected)return;show(r.quota);save.disabled=false;}catch(e){el.textContent=e.message;return;}save.onclick=async()=>{save.disabled=true;try{if(!$('quotaConfirm1253').checked)throw Error('무료 프로젝트 확인 필요');const limit=Number($('quotaLimit1253').value);if(!Number.isInteger(limit)||limit<0||limit>10000)throw Error('한도 확인 필요');const r=await authRequest('/api/gemini-quota',{limit,search:$('quotaSearch1253').checked,freeProjectConfirmed:true});if(el.isConnected)show(r.quota);}catch(e){el.textContent=e.message;}finally{save.disabled=false;}};}
