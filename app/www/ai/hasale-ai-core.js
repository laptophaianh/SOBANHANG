/* HASALE AI Core: deterministic read-only business intelligence. */
(()=>{'use strict';
const arr=v=>Array.isArray(v)?v:[];
const num=v=>Number.isFinite(Number(v))?Number(v):0;
const parseDate=v=>{const s=String(v||'');if(!s)return null;const d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T12:00:00':s);return Number.isNaN(d.getTime())?null:d;};
const money=v=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(num(v));
const sum=(a,fn)=>a.reduce((n,x)=>n+num(fn(x)),0);
const within=(d,start,end)=>d&&d>=start&&d<end;
function analyze(data,stockFn){
 data=data&&typeof data==='object'?data:{};
 const sales=arr(data.sales),returns=arr(data.returns),products=arr(data.products).filter(p=>p&&!p.archived),purchases=arr(data.purchases);
 const now=new Date(),monthStart=new Date(now.getFullYear(),now.getMonth(),1),nextMonth=new Date(now.getFullYear(),now.getMonth()+1,1),prevStart=new Date(now.getFullYear(),now.getMonth()-1,1);
 const accepted=returns.filter(r=>r.decision==='accepted'),returnedBySale=new Map();
 accepted.forEach(r=>returnedBySale.set(String(r.saleId),num(returnedBySale.get(String(r.saleId)))+num(r.total)));
 const saleValue=s=>num(s.total)||sum(arr(s.items),i=>num(i.qty)*num(i.price));
 const net=s=>Math.max(0,saleValue(s)-num(returnedBySale.get(String(s.id))));
 const dated=sales.map(s=>({s,d:parseDate(s.date)})).filter(x=>x.d);
 const current=dated.filter(x=>within(x.d,monthStart,nextMonth)),previous=dated.filter(x=>within(x.d,prevStart,monthStart));
 const last30=new Date(now.getFullYear(),now.getMonth(),now.getDate()-29);
 const dayAfterToday=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 const recent=dated.filter(x=>x.d>=last30&&x.d<dayAfterToday);
 const returnsIn=(start,end)=>sum(accepted.filter(r=>{const d=parseDate(r.date);return within(d,start,end);}),r=>r.total);
 const totalCurrent=Math.max(0,sum(current,x=>saleValue(x.s))-returnsIn(monthStart,nextMonth));
 const totalPrevious=Math.max(0,sum(previous,x=>saleValue(x.s))-returnsIn(prevStart,monthStart));
 const last30Revenue=Math.max(0,sum(recent,x=>saleValue(x.s))-returnsIn(last30,dayAfterToday));
 const productMap=new Map(products.map(p=>[String(p.id),p])),sold30=new Map();
 recent.forEach(({s})=>arr(s.items).forEach(i=>{if(i.pid)sold30.set(String(i.pid),num(sold30.get(String(i.pid)))+num(i.qty));}));
 const rows=products.map(p=>{let stock=0;try{stock=typeof stockFn==='function'?num(stockFn(p.id)):0;}catch(_){}const sold=num(sold30.get(String(p.id))),daily=sold/30,days=daily>0?stock/daily:null;return {id:String(p.id),name:String(p.name||'Sản phẩm'),sku:String(p.sku||''),unit:String(p.unit||''),stock,cost:num(p.cost),price:num(p.price),sold30:sold,dailySales:daily,daysCover:days,reorderQty:Math.max(0,Math.ceil(daily*14-stock))};});
 const salesCost=current.reduce((n,{s})=>n+arr(s.items).reduce((v,i)=>v+num(i.qty)*num(productMap.get(String(i.pid))?.cost),0),0);
 const salesGross=current.reduce((n,{s})=>n+arr(s.items).reduce((v,i)=>v+num(i.qty)*num(i.price),0),0);
 const returnTotal=sum(accepted,r=>r.total),acceptedCurrent=accepted.filter(r=>{const d=parseDate(r.date);return within(d,monthStart,nextMonth);});
 const returnCurrent=sum(acceptedCurrent,r=>r.total);
 const returnedResaleCost=sum(acceptedCurrent.filter(r=>r.stockDisposition==='resale'),r=>num(r.qty)*num(productMap.get(String(r.pid))?.cost));
 const estimatedGrossProfit=salesGross-salesCost-returnCurrent+returnedResaleCost;
 const topProducts=[...rows].sort((a,b)=>b.sold30-a.sold30).filter(x=>x.sold30>0).slice(0,8),risks=[];
 const push=(level,code,title,detail)=>risks.push({level,code,title,detail});
 rows.forEach(p=>{if(p.stock<0)push('critical','negative_stock','Tồn kho âm',p.name+': '+p.stock+' '+p.unit);else if(p.stock===0)push('warning','out_of_stock','Đã hết hàng',p.name);else if(p.sold30>0&&p.daysCover!==null&&p.daysCover<=7)push('warning','low_stock','Sắp hết hàng',p.name+': còn khoảng '+p.daysCover.toFixed(1)+' ngày bán theo tốc độ 30 ngày.');if(p.sold30>0&&p.price>0&&p.cost>p.price)push('critical','negative_margin','Giá vốn tham chiếu cao hơn giá bán',p.name+': giá vốn '+money(p.cost)+', giá bán lẻ tham chiếu '+money(p.price)+'. Cần kiểm tra lại.');});
 const seen=new Set();
 sales.forEach(s=>{const id=String(s.id||'').trim();if(id&&seen.has(id))push('critical','duplicate_sale_id','Mã phiếu bán bị trùng',id);if(id)seen.add(id);const items=arr(s.items),computed=sum(items,i=>num(i.qty)*num(i.price));if(items.length&&Math.abs(computed-num(s.total))>1)push('warning','sale_total_mismatch','Tổng phiếu không khớp chi tiết','Phiếu '+(id||'(không mã)')+': tổng lưu '+money(s.total)+', chi tiết '+money(computed)+'.');items.forEach(i=>{if(i.pid&&!productMap.has(String(i.pid)))push('warning','missing_product','Sản phẩm không còn trong danh mục','Phiếu '+(id||'bán hàng')+' tham chiếu mã sản phẩm '+i.pid+'.');});});
 const duplicatePhone=new Map();
 arr(data.customers).filter(c=>c&&!c.archived&&String(c.phone||'').trim()).forEach(c=>{const phone=String(c.phone).replace(/\D/g,'');if(!phone)return;if(duplicatePhone.has(phone))push('warning','duplicate_customer_phone','Số điện thoại khách hàng trùng',String(c.name||'Khách hàng')+' và '+String(duplicatePhone.get(phone)||'khách hàng khác'));else duplicatePhone.set(phone,c.name);});
 const purchasesRecent=purchases.filter(p=>{const d=parseDate(p.date);return d&&d>=last30;});
 const summary={generatedAt:now.toISOString(),currency:'VND',sales:{allCount:sales.length,currentCount:current.length,currentRevenue:totalCurrent,previousRevenue:totalPrevious,changePercent:totalPrevious?((totalCurrent-totalPrevious)/totalPrevious)*100:null,averageOrder:current.length?totalCurrent/current.length:0,last30Count:recent.length,last30Revenue,returnsValue:returnTotal,estimatedGrossProfit,estimatedGrossMarginPercent:salesGross?estimatedGrossProfit/salesGross*100:null},inventory:{productCount:rows.length,totalUnits:sum(rows,x=>x.stock),outOfStock:rows.filter(x=>x.stock===0).length,negativeStock:rows.filter(x=>x.stock<0).length,lowStock:rows.filter(x=>x.stock>0&&x.sold30>0&&x.daysCover<=7).length,topProducts},purchases:{last30Count:purchasesRecent.length,last30Value:sum(purchasesRecent,p=>p.total)},risks:{critical:risks.filter(x=>x.level==='critical').length,warning:risks.filter(x=>x.level==='warning').length,total:risks.length}};
 return {summary,inventory:rows,risks};
}
function localAnswer(question,result){
 const q=String(question||'').toLocaleLowerCase('vi'),s=result.summary;
 if(/tồn kho|hết hàng|sắp hết|nhập hàng|kho/.test(q)){const low=result.inventory.filter(x=>x.stock<=0||(x.sold30>0&&x.daysCover<=7)).sort((a,b)=>a.stock-b.stock).slice(0,8);return low.length?'Tôi đã kiểm tra tồn kho bằng công thức hiện có của HASALE. Có '+low.length+' mặt hàng cần chú ý:\n'+low.map(x=>'- '+x.name+': tồn '+x.stock+', bán 30 ngày '+x.sold30+', đề xuất tham khảo nhập '+x.reorderQty+' '+x.unit).join('\n')+'\nĐây là gợi ý tham khảo, chưa tạo phiếu nhập.':'Chưa phát hiện mặt hàng hết hoặc sắp hết theo tốc độ bán 30 ngày.';}
 if(/doanh thu|bán hàng|tháng này|tháng trước/.test(q)){const x=s.sales;return 'Doanh thu ròng tháng này: '+money(x.currentRevenue)+'. Tháng trước: '+money(x.previousRevenue)+'. Số phiếu tháng này: '+x.currentCount+'. Giá trị trung bình mỗi phiếu: '+money(x.averageOrder)+'. Doanh thu ròng đã trừ các phiếu trả hàng được tiếp nhận.';}
 if(/lợi nhuận|lãi|giá vốn/.test(q)){const x=s.sales;return 'Lợi nhuận gộp ước tính trên dữ liệu hiện có: '+money(x.estimatedGrossProfit)+'. Biên lợi nhuận ước tính: '+(x.estimatedGrossMarginPercent===null?'chưa đủ dữ liệu':x.estimatedGrossMarginPercent.toFixed(1)+'%')+'. Phép tính dùng giá vốn tham chiếu hiện tại của sản phẩm, không phải sổ giá vốn bình quân theo từng lô; cần đối chiếu trước khi dùng cho quyết định kế toán/thuế.';}
 if(/rủi ro|cảnh báo|bất thường|kiểm tra/.test(q)){return 'Kết quả rà soát: '+s.risks.critical+' cảnh báo nghiêm trọng và '+s.risks.warning+' cảnh báo cần kiểm tra. '+(result.risks.slice(0,8).map(x=>'- '+x.title+': '+x.detail).join('\n')||'Không phát hiện vấn đề theo các quy tắc hiện có.');}
 return 'Tôi đang chạy chế độ nội bộ, chưa kết nối AI Internet. Tôi có thể tra cứu nhanh doanh thu, tồn kho, lợi nhuận gộp ước tính và cảnh báo dữ liệu. Khi Gateway được cấu hình, câu hỏi tổng hợp sẽ được chuyển đến AI trực tuyến sau khi bạn đồng ý chia sẻ bản tóm tắt dữ liệu.';
}
window.HASALE_AI_CORE={analyze,localAnswer,money};
})();