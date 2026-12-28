/* HASALE AI Gateway client. Stores only the endpoint URL; never stores provider API keys. */
(()=>{'use strict';
const KEY='hasale_ai_gateway_url_v1',TOKEN_KEY='hasale_ai_gateway_token_v1',PROVIDER_KEY='hasale_ai_provider_v1';
const normalize=v=>String(v||'').trim().replace(/\/+$/,'');
function getUrl(){try{return normalize(localStorage.getItem(KEY)||window.HASALE_AI_GATEWAY||'');}catch(_){return normalize(window.HASALE_AI_GATEWAY||'');}}
function getToken(){try{return localStorage.getItem(TOKEN_KEY)||'';}catch(_){return '';}}\nfunction getProvider(){try{return localStorage.getItem(PROVIDER_KEY)==='gemini'?'gemini':'openai';}catch(_){return 'openai';}}\nfunction setProvider(value){const provider=String(value||'openai').toLowerCase();if(!['openai','gemini'].includes(provider))throw new Error('Nhà cung cấp AI không hợp lệ.');localStorage.setItem(PROVIDER_KEY,provider);return getProvider();}
function setToken(value){const token=String(value||'').trim();if(token)localStorage.setItem(TOKEN_KEY,token);else localStorage.removeItem(TOKEN_KEY);return getToken();}
function setUrl(value){const url=normalize(value);if(url){const u=new URL(url);if(u.protocol!=='https:')throw new Error('Gateway bắt buộc sử dụng HTTPS.');if(u.username||u.password||u.search||u.hash)throw new Error('Địa chỉ Gateway không được chứa tài khoản, mật khẩu, query hoặc fragment.');localStorage.setItem(KEY,url);}else localStorage.removeItem(KEY);return getUrl();}
async function request(path,payload,timeout=45000){
 const base=getUrl();if(!base)throw new Error('Chưa cấu hình địa chỉ AI Gateway.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
 try{const response=await fetch(base+path,{method:payload?'POST':'GET',headers:{'x-hasale-token':getToken(),...(payload?{'Content-Type':'application/json'}:{})},body:payload?JSON.stringify(payload):undefined,signal:controller.signal,cache:'no-store'});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||('Gateway trả về HTTP '+response.status+'.'));return data;}
 catch(e){if(e.name==='AbortError')throw new Error('AI Gateway phản hồi quá thời gian chờ.');if(e instanceof TypeError)throw new Error('Không kết nối được AI Gateway. Kiểm tra Internet, HTTPS và cấu hình CORS.');throw e;}
 finally{clearTimeout(timer);}
}
function contextFor(data,analysis){const s=analysis.summary;return {period:'Tháng hiện tại và 30 ngày gần nhất',sales:s.sales,inventory:s.inventory,purchases:s.purchases,riskCounts:s.risks,products:analysis.inventory.slice(0,80).map(p=>({name:p.name,sku:p.sku,unit:p.unit,stock:p.stock,costReference:p.cost,retailPriceReference:p.price,soldLast30Days:p.sold30,estimatedDaysCover:p.daysCover}))};}
async function chat(message,data,analysis){const text=String(message||'').trim();if(!text||text.length>3000)throw new Error('Câu hỏi phải có từ 1 đến 3.000 ký tự.');return request('/v1/chat',{provider:getProvider(),message:text,context:contextFor(data,analysis)});}
async function insight(kind,data,analysis){if(!['analytics','inventory','risk'].includes(kind))throw new Error('Loại phân tích không hợp lệ.');return request('/v1/insight',{provider:getProvider(),kind,context:contextFor(data,analysis)});}
async function ocr(file){if(!file)throw new Error('Chưa chọn chứng từ.');if(!/^(image\/(png|jpeg|webp|heic)|application\/pdf)$/i.test(file.type||''))throw new Error('Chỉ hỗ trợ ảnh PNG/JPEG/WEBP/HEIC hoặc PDF.');if(file.size>5*1024*1024)throw new Error('Tệp vượt quá 5 MB. Hãy chọn tệp nhỏ hơn.');const dataUrl=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(new Error('Không đọc được tệp.'));r.readAsDataURL(file);});return request('/v1/ocr',{provider:getProvider(),filename:String(file.name||'chung-tu').slice(0,120),mimeType:file.type,dataUrl},60000);}
async function health(){return request('/health',null,12000);}
window.HASALE_AI_CLIENT={getUrl,setUrl,getToken,setToken,getProvider,setProvider,health,chat,insight,ocr};
})();