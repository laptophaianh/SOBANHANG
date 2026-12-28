/* HASALE AI v1: isolated, read-only local insights. */
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(Number(n)||0);
const d=()=>typeof window.HASALE_AI_DATA==='function'?window.HASALE_AI_DATA():{}, date=s=>{let x=String(s||'');let v=new Date(/^\d{4}-\d\d-\d\d/.test(x)?x.slice(0,10)+'T00:00:00':x);return isNaN(v)?null:v};
function stats(){let a=Array.isArray(d().sales)?d().sales:[],n=new Date(),p=new Date(n.getFullYear(),n.getMonth()-1,1),cur=a.filter(x=>{let t=date(x.date);return t&&t.getMonth()===n.getMonth()&&t.getFullYear()===n.getFullYear()}),prev=a.filter(x=>{let t=date(x.date);return t&&t.getMonth()===p.getMonth()&&t.getFullYear()===p.getFullYear()}),sum=x=>x.reduce((z,r)=>z+(Number(r.total??r.amount)||0),0);return {all:a.length,cur:sum(cur),prev:sum(prev),count:cur.length,avg:cur.length?sum(cur)/cur.length:0}}
function stockRows(){return (Array.isArray(d().products)?d().products:[]).filter(p=>p&&p.id!=null).map(p=>({p,q:typeof window.stock==='function'?Number(window.stock(p.id))||0:0}))}
function risks(){let a=[];stockRows().forEach(x=>{if(x.q<0)a.push(['bad','Tồn kho âm',x.p.name+' — '+x.q]);else if(x.q===0)a.push(['warn','Hết hàng',x.p.name+' — tồn kho bằng 0'])});(d().sales||[]).forEach(x=>{if(Number(x.total)<0)a.push(['bad','Phiếu bán bất thường','Phiếu '+(x.id||'bán hàng')+' có tổng tiền âm'])});return a}
function box(t,b){return '<section class="panel hasale-ai-card"><h3>'+t+'</h3>'+b+'</section>'}
function render(root){let s=stats(),items=stockRows(),r=risks(),gateway=!!String(window.HASALE_AI_GATEWAY||'').trim();
let head='<div class="hasale-ai-head"><div><span class="hasale-ai-kicker">HASALE INTELLIGENCE</span><h2>Trợ lý AI kinh doanh</h2><p>Phân tích nội bộ · Chỉ đọc dữ liệu · Không tự sửa chứng từ</p></div><span class="hasale-ai-state">● '+(gateway?'Gateway đã cấu hình':'Chế độ nội bộ')+'</span></div>';
let tabs='<div class="hasale-ai-tabs">'+[['overview','Tổng quan'],['inventory','Tồn kho'],['risk','Cảnh báo'],['chat','Chat AI'],['ocr','Đọc chứng từ']].map(x=>'<button data-tab="'+x[0]+'" class="'+(x[0]==='overview'?'selected':'')+'">'+x[1]+'</button>').join('')+'</div>';
let ov=box('Kết quả kinh doanh tháng này','<div class="hasale-ai-metrics">'+[['Doanh thu tháng',money(s.cur)],['Số phiếu bán',s.count],['Giá trị TB/phiếu',money(s.avg)],['Doanh thu tháng trước',money(s.prev)]].map(x=>'<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>').join('')+'</div><p class="muted small">Tổng phiếu bán đang lưu: '+s.all+'. Số liệu lấy từ dữ liệu HASALE.</p>');
let iv=box('Danh mục tồn kho','<div class="tablewrap"><table><thead><tr><th>Sản phẩm</th><th>Mã hàng</th><th>Tồn</th><th>Giá trị tham chiếu</th></tr></thead><tbody>'+(items.length?items.map(x=>'<tr><td>'+esc(x.p.name||'Sản phẩm')+'</td><td>'+esc(x.p.sku||'—')+'</td><td><b>'+x.q+'</b></td><td>'+money(x.q*(Number(x.p.cost)||0))+'</td></tr>').join(''):'<tr><td colspan="4" class="empty">Chưa có sản phẩm.</td></tr>')+'</tbody></table></div><p class="muted small">Dùng lại hàm stock(pid) hiện có, không tạo công thức tồn kho thứ hai.</p>');
let rh=box('Kiểm tra rủi ro cơ bản',r.length?r.map(x=>'<div class="hasale-ai-alert '+x[0]+'"><b>'+x[1]+'</b><span>'+esc(x[2])+'</span></div>').join(''):'<div class="notice goodnote">Chưa thấy tồn kho âm, sản phẩm hết hàng hoặc tổng phiếu bán âm theo các quy tắc cơ bản.</div>');
let ch=box('Chat AI trực tuyến','<div class="notice">Đang chờ cấu hình AI Gateway. Bản kiểm thử không gửi dữ liệu kinh doanh ra Internet.</div><p class="muted small">Không lưu API key trong ứng dụng hoặc repository.</p>');
let oc=box('Nhận dạng hóa đơn / chứng từ','<div class="notice">OCR đang chờ AI Gateway và quy trình kiểm soát dữ liệu. Kết quả sau này sẽ là bản nháp để người dùng kiểm tra, không tự ghi sổ.</div><input type="file" accept="image/*,.pdf" disabled>');
root.innerHTML=head+tabs+[['overview',ov],['inventory',iv],['risk',rh],['chat',ch],['ocr',oc]].map(x=>'<div data-panel="'+x[0]+'" '+(x[0]==='overview'?'':'hidden')+'>'+x[1]+'</div>').join('')+'<p class="footerhint">AI chỉ hỗ trợ tham khảo; mọi thay đổi dữ liệu vẫn do người dùng thực hiện qua chức năng HASALE.</p>';
root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('selected',x===b));root.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab)})}
window.HASALE_AI={render};
window.addEventListener('DOMContentLoaded',()=>{let n=document.getElementById('nav');if(n&&!n.querySelector('[data-page="ai"]')){let b=document.createElement('button');b.dataset.page='ai';b.innerHTML='<span class="nav-icon">✦</span>Trợ lý AI';b.onclick=()=>window.go('ai');n.appendChild(b)}let m=document.querySelector('.mobile-more-panel');if(m&&!m.querySelector('[data-page="ai"]')){let b=document.createElement('button');b.dataset.page='ai';b.innerHTML='<span>✦</span>Trợ lý AI';b.onclick=()=>{window.go('ai');m.classList.remove('open');document.querySelector('.mobile-more-backdrop')?.classList.remove('open')};m.appendChild(b)}});
})();

/* HASALE Floating AI Assistant v1 — isolated overlay; existing AI/data flows stay intact. */
(()=>{'use strict';
if(window.__HASALE_FLOAT_AI_V1__)return;
window.__HASALE_FLOAT_AI_V1__=true;
const KEY='hasale_ai_float_position_v1';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function init(){
 if(!document.body){setTimeout(init,50);return;}
 if(document.getElementById('hasale-ai-float-root'))return;
 const root=document.createElement('div');root.id='hasale-ai-float-root';
 root.innerHTML='<button type="button" class="haf-launch" aria-label="Mở trợ lý AI" title="Trợ lý AI"><span class="haf-orbit">✦</span><span class="haf-pulse"></span></button><section class="haf-window" role="dialog" aria-label="Trợ lý AI HASALE" aria-modal="false" hidden><header class="haf-bar"><div class="haf-grip"><span class="haf-brand-mark">✦</span><div class="haf-brand-copy"><b>HASALE AI</b><small>Trợ lý kinh doanh</small></div></div><div class="haf-tools"><button type="button" class="haf-min" aria-label="Thu nhỏ" title="Thu nhỏ">—</button><button type="button" class="haf-close" aria-label="Đóng" title="Đóng">×</button></div></header><div class="haf-content"></div></section>';
 document.body.appendChild(root);
 const launch=root.querySelector('.haf-launch'),panel=root.querySelector('.haf-window'),bar=root.querySelector('.haf-bar'),content=root.querySelector('.haf-content');
 let pos=null,drag=null,clickSuppressed=false;
 try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y))pos=saved;}catch(_){}
 function defaultPos(){const mobile=innerWidth<=600;return {x:Math.max(12,innerWidth-(mobile?68:76)),y:Math.max(12,innerHeight-(mobile?150:92))};}
 function applyPosition(){
  if(!pos)pos=defaultPos();
  const w=launch.offsetWidth||54,h=launch.offsetHeight||54;
  pos.x=clamp(pos.x,8,Math.max(8,innerWidth-w-8));pos.y=clamp(pos.y,8,Math.max(8,innerHeight-h-8));
  launch.style.left=pos.x+'px';launch.style.top=pos.y+'px';launch.style.right='auto';launch.style.bottom='auto';
  const pw=Math.min(panel.offsetWidth||420,innerWidth-20),ph=Math.min(panel.offsetHeight||560,innerHeight-20);
  const px=clamp(pos.x+ w-pw,10,Math.max(10,innerWidth-pw-10));
  const py=clamp(pos.y-ph-12,10,Math.max(10,innerHeight-ph-10));
  panel.style.left=px+'px';panel.style.top=py+'px';panel.style.right='auto';panel.style.bottom='auto';
 }
 function save(){try{localStorage.setItem(KEY,JSON.stringify({x:Math.round(pos.x),y:Math.round(pos.y)}));}catch(_){}}
 function open(){panel.hidden=false;launch.classList.add('is-open');if(!content.dataset.ready){if(window.HASALE_AI&&typeof window.HASALE_AI.render==='function'){window.HASALE_AI.render(content);content.dataset.ready='1';}else content.innerHTML='<div class="notice">Trợ lý AI đang khởi tạo. Vui lòng thử lại sau.</div>';}requestAnimationFrame(applyPosition);}
 function close(){panel.hidden=true;launch.classList.remove('is-open');}
 launch.addEventListener('click',()=>{if(clickSuppressed){clickSuppressed=false;return;}if(panel.hidden)open();else close();});
 root.querySelector('.haf-close').addEventListener('click',close);
 root.querySelector('.haf-min').addEventListener('click',close);
 function begin(e,target){
  if(e.button!==undefined&&e.button!==0)return;
  if(e.target.closest('button')&&target===bar)return;
  const rect=target===launch?launch.getBoundingClientRect():panel.getBoundingClientRect();
  drag={id:e.pointerId,target,dx:e.clientX-rect.left,dy:e.clientY-rect.top,moved:false};
  try{target.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();
 }
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-(drag.dx),dy=e.clientY-(drag.dy);
  const old=pos?{...pos}:defaultPos();
  if(Math.abs(dx-(drag.target===launch?old.x:panel.offsetLeft))>3||Math.abs(dy-(drag.target===launch?old.y:panel.offsetTop))>3)drag.moved=true;
  if(drag.target===launch){pos={x:dx,y:dy};applyPosition();}
  else {const pw=panel.offsetWidth,ph=panel.offsetHeight;panel.style.left=clamp(dx,8,innerWidth-pw-8)+'px';panel.style.top=clamp(dy,8,innerHeight-ph-8)+'px';panel.style.right='auto';panel.style.bottom='auto';}
 }
 function end(e){if(!drag||drag.id!==e.pointerId)return;if(drag.moved){clickSuppressed=true;if(drag.target===launch)save();else{const x=parseFloat(panel.style.left)||10,y=parseFloat(panel.style.top)||10;pos={x:clamp(x+panel.offsetWidth-(launch.offsetWidth||54),8,innerWidth-(launch.offsetWidth||54)-8),y:clamp(y+panel.offsetHeight+12,8,innerHeight-(launch.offsetHeight||54)-8)};launch.style.left=pos.x+'px';launch.style.top=pos.y+'px';save();}}drag=null;}
 launch.addEventListener('pointerdown',e=>begin(e,launch));
 bar.addEventListener('pointerdown',e=>begin(e,bar));
 [launch,bar].forEach(el=>{el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);});
 window.addEventListener('resize',()=>{if(pos){applyPosition();save();}});
 applyPosition();
}
if(document.body)init();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
window.addEventListener('load',init,{once:true});
})();