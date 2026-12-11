// Jeongbi PRO v9 integration for v8.1
const API_URL='https://jeongbi-pro-api.bwtiger.workers.dev';
let accessToken=sessionStorage.getItem('jeongbiToken')||'';
let busy=false;
async function aiCall(body){
 if(!accessToken) throw Error('AI 연결 설정에서 접근용 비밀번호를 입력하세요.');
 const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+accessToken},body:JSON.stringify(body)});
 const o=await r.json(); if(!r.ok||!o.success)throw Error((o.error||'API 오류 '+r.status)+(o.upstreamStatus?' (Gemini HTTP '+o.upstreamStatus+')':''));
 const t=String(o.text||''); let data; try{data=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));}catch{if(body.mode!=='spec')throw Error('AI 응답 형식 오류');} return {data,raw:t,grounding:o.grounding};
}
function captureVehicle(){for(const k of ['plate','vin','km'])if($(k))v[k]=$(k).value;}
const oldHome=home;
home=function(){oldHome();root.querySelector('.home-actions').insertAdjacentHTML('beforeend',btn('AI 연결 설정','aiSettings()'));const b=root.querySelector('button[onclick="ocr()"]');b.insertAdjacentHTML('beforebegin',btn('Gemini 사진 인식','aiOCR()'));};
function aiSettings(){captureVehicle();root.innerHTML='<h1>AI 연결 설정</h1><p>'+API_URL+'</p><label>APP_ACCESS_TOKEN<input id="token" type="password" autocomplete="off"></label><p id="status"></p>'+btn('저장 및 연결 테스트','testAI()')+btn('돌아가기','home()');$('token').value=accessToken;}
async function testAI(){accessToken=$('token').value.trim();sessionStorage.setItem('jeongbiToken',accessToken);try{$('status').textContent='연결 중…';const r=await aiCall({mode:'test'});$('status').textContent=r.data.status==='connected'?'연결 성공':'응답 확인 필요';}catch(e){$('status').textContent=e.message;}}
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
 grid.insertAdjacentHTML('beforebegin',btn('ChatGPT 정비사양 조회 · 질문 복사','copyOil1014()')+'<details id="oilPromptBox"><summary>질문 직접 복사</summary><textarea id="oilPrompt" readonly rows="4"></textarea></details><label>ChatGPT JSON 답변<textarea id="oilAnswer" rows="4" placeholder="JSON 붙여넣기"></textarea></label>'+btn('JSON 사양 적용','applyOil1014()'));

};
async function aiSpec(){
 if(busy)return;
 const status=$('aiStatus'), approval=root.querySelector('button[onclick="approve()"]');
 const vehicle={manufacturer:$('maker').value.trim(),model:$('model').value.trim(),year:$('year').value.trim(),engine:$('engine').value.trim()};
 vehicle.vin=v.vin; if(!vehicle.vin&&!vehicle.model){status.textContent='VIN 또는 차종을 입력하세요.';return;} if(!confirm('차량 식별 정보(VIN 포함)를 Gemini로 전송합니다. 전송 권한을 확인했습니까?'))return;
 if(!accessToken){status.textContent='AI 연결 설정에서 접근용 비밀번호를 먼저 입력하세요.';return;}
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
