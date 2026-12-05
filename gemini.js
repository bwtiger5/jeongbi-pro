// Jeongbi PRO v9 integration for v8.1
const API_URL='https://jeongbi-pro-api.bwtiger.workers.dev';
let accessToken=sessionStorage.getItem('jeongbiToken')||'';
let busy=false;
async function aiCall(body){
 if(!accessToken) throw Error('AI 연결 설정에서 접근용 비밀번호를 입력하세요.');
 const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+accessToken},body:JSON.stringify(body)});
 const o=await r.json(); if(!r.ok||!o.success)throw Error(o.error||'API 오류 '+r.status);
 const t=o.text; return {data:JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)),grounding:o.grounding};
}
function captureVehicle(){for(const k of ['plate','vin','km'])if($(k))v[k]=$(k).value;}
const oldHome=home;
home=function(){oldHome();root.insertAdjacentHTML('beforeend',btn('AI 연결 설정','aiSettings()'));const b=root.querySelector('button[onclick="ocr()"]');b.insertAdjacentHTML('beforebegin',btn('Gemini 사진 인식','aiOCR()'));};
function aiSettings(){captureVehicle();root.innerHTML='<h1>AI 연결 설정</h1><p>'+API_URL+'</p><label>APP_ACCESS_TOKEN<input id="token" type="password" autocomplete="off"></label><p id="status"></p>'+btn('저장 및 연결 테스트','testAI()')+btn('돌아가기','home()');$('token').value=accessToken;}
async function testAI(){accessToken=$('token').value.trim();sessionStorage.setItem('jeongbiToken',accessToken);try{$('status').textContent='연결 중…';const r=await aiCall({mode:'test'});$('status').textContent=r.data.status==='connected'?'연결 성공':'응답 확인 필요';}catch(e){$('status').textContent=e.message;}}
async function encodePhoto(file){const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const scale=Math.min(1,2000/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return {mimeType:'image/jpeg',data:c.toDataURL('image/jpeg',0.88).split(',')[1]};}finally{URL.revokeObjectURL(url);}}
let aiVehicle={};
async function aiOCR(){if(busy)return;captureVehicle();if(!photos.plate&&!photos.vin)return alert('사진을 선택하세요');if(!confirm('사진을 Google Gemini로 전송합니다. 고객 정보 전송 권한을 확인했습니까?'))return;busy=true;try{$('status').textContent='Gemini 인식 중…';const images=await Promise.all(Object.values(photos).map(encodePhoto));const {data}=await aiCall({mode:'ocr',images});aiVehicle=data;for(const k of ['plate','vin'])if(data[k]&&$(k))$(k).value=String(data[k]);captureVehicle();$('status').textContent='인식 완료. 실제 VIN과 대조 후 승인하세요.';}catch(e){if($('status'))$('status').textContent=e.message;}finally{busy=false;}}
const oldSpec=spec;
spec=function(){oldSpec();if(!s.maker&&aiVehicle.manufacturer)$('maker').value=aiVehicle.manufacturer;for(const k of ['model','year','engine'])if(!s[k]&&aiVehicle[k])$(k).value=aiVehicle[k];root.insertAdjacentHTML('beforeend',btn('Gemini 정비 사양 조회','aiSpec()')+'<p id="aiStatus"></p>');};
async function aiSpec(){if(busy)return;busy=true;try{const vehicle={manufacturer:$('maker').value,model:$('model').value,year:$('year').value,engine:$('engine').value,market:$('market').value};if(!vehicle.manufacturer||!vehicle.model||!vehicle.year||!vehicle.engine||!vehicle.market)throw Error('제조사, 차종, 연식, 엔진 및 판매 시장을 먼저 확인하세요.');$('aiStatus').textContent='정비 사양 검색 중…';const {data:d,grounding:g}=await aiCall({mode:'spec',vehicle});const map={oil:d.oilGrade,volume:d.oilCapacity,drain:d.drainTorqueNm,filter:d.filterTorqueNm??d.filterTurns,filterPN:d.oilFilterPart,airPN:d.airFilterPart};for(const [k,val] of Object.entries(map))if(val!=null&&$(k))$(k).value=Array.isArray(val)?val.join('–'):typeof val==='object'?'':String(val);const links=(g?.groundingChunks||[]).map(x=>x.web?.uri).filter(Boolean);$('source').value=links.join(' / ');$('aiStatus').textContent='AI 미검증 결과입니다. '+(links.length?'검색 출처를 직접 확인하세요.':'검색 출처 없음: 제조사 자료를 별도로 확인하세요.')+' '+String(d.notes||'');}catch(e){if($('aiStatus'))$('aiStatus').textContent=e.message;}finally{busy=false;}}
const oldReset=reset;reset=function(){aiVehicle={};oldReset();};home();
