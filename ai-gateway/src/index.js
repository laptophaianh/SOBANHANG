const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const DEFAULT_ORIGINS = ["https://localhost", "capacitor://localhost"];
const memoryBuckets = new Map();
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
function originAllowed(origin, env) {
  if (!origin || origin === "null") return false;
  const configured = String(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (configured.includes(origin) || DEFAULT_ORIGINS.includes(origin)) return true;
  try {
    const u = new URL(origin);
    return (u.protocol === "http:" && (u.hostname === "127.0.0.1" || u.hostname === "localhost")) ||
      (u.protocol === "https:" && u.hostname === "localhost");
  } catch (_) { return false; }
}
function tokenMatches(a, b) {
  const x = new TextEncoder().encode(String(a || "")), y = new TextEncoder().encode(String(b || ""));
  if (!x.length || x.length !== y.length) return false;
  let diff = 0; for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
function cors(origin) {
  return { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, x-hasale-token", "access-control-max-age": "86400", "vary": "Origin" };
}
async function limited(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.AI_LIMITER && typeof env.AI_LIMITER.limit === "function") {
    const result = await env.AI_LIMITER.limit({ key: ip });
    return !result.success;
  }
  const now = Date.now(), prior = memoryBuckets.get(ip);
  if (!prior || now - prior.start > 60000) memoryBuckets.set(ip, { start: now, count: 1 });
  else prior.count++;
  for (const [k, v] of memoryBuckets) if (now - v.start > 120000) memoryBuckets.delete(k);
  return (memoryBuckets.get(ip)?.count || 0) > 10;
}
async function readBody(request, maxBytes = 6 * 1024 * 1024) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > maxBytes) throw new Error("Tệp hoặc yêu cầu vượt giới hạn dung lượng.");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error("Tệp hoặc yêu cầu vượt giới hạn dung lượng.");
  try { return JSON.parse(text); } catch (_) { throw new Error("Dữ liệu gửi lên không đúng định dạng JSON."); }
}
function extractText(data) {
  if (typeof data.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  const out = [];
  for (const item of data.output || []) for (const c of item.content || []) if (c.type === "output_text" && c.text) out.push(c.text);
  return out.join("\n").trim();
}
async function openai(env, input, maxTokens) {
  if (!env.OPENAI_API_KEY) throw new Error("Gateway chưa được cấu hình OPENAI_API_KEY.");
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "authorization": "Bearer " + env.OPENAI_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ model: env.OPENAI_MODEL || "gpt-4.1-mini", input, max_output_tokens: maxTokens, store: false })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 429) throw new Error("Dịch vụ AI đang giới hạn lượt hoặc hết hạn mức. Vui lòng thử lại sau.");
    if (response.status === 401) throw new Error("Gateway chưa có API Key hợp lệ.");
    throw new Error("Dịch vụ AI tạm thời không xử lý được yêu cầu (" + response.status + ").");
  }
  const text = extractText(data);
  if (!text) throw new Error("AI không trả về nội dung hợp lệ.");
  return text;
}
async function chat(env, body) {
  const message = String(body.message || "").trim();
  if (!message || message.length > 3000) throw new Error("Câu hỏi phải có từ 1 đến 3.000 ký tự.");
  const context = JSON.stringify(body.context || {});
  if (context.length > 45000) throw new Error("Bản tóm tắt dữ liệu vượt giới hạn.");
  const instructions = "Bạn là trợ lý phân tích nghiệp vụ HASALE, trả lời bằng tiếng Việt rõ ràng. Chỉ dùng số liệu trong ngữ cảnh được cung cấp; không bịa số. Phân biệt số liệu thực tế với ước tính. Giá vốn sản phẩm là giá vốn tham chiếu hiện tại, không khẳng định là giá vốn kế toán chính xác. Không đưa ra kết luận pháp lý/thuế chắc chắn. Không yêu cầu hoặc tiết lộ dữ liệu định danh khách hàng. Chỉ phân tích và đề xuất, tuyệt đối không tuyên bố đã sửa, lưu, xóa hay thực hiện giao dịch trong HASALE.";
  return openai(env, [{ role: "system", content: instructions }, { role: "user", content: "Dữ liệu tổng hợp HASALE (đã giới hạn, không gồm tên/số điện thoại khách hàng):\n" + context + "\n\nCâu hỏi: " + message }], 900);
}
async function insight(env, body) {
  const kind = String(body.kind || "");
  if (!["analytics", "inventory", "risk"].includes(kind)) throw new Error("Loại phân tích không hợp lệ.");
  const context = JSON.stringify(body.context || {});
  if (context.length > 45000) throw new Error("Bản tóm tắt dữ liệu vượt giới hạn.");
  const tasks = {
    analytics: "Phân tích doanh thu, biến động theo kỳ, cơ cấu bán hàng và lợi nhuận gộp ước tính. Nêu rõ dữ liệu nào là ước tính, không suy diễn chi phí chưa được cung cấp.",
    inventory: "Phân tích tốc độ bán, tồn kho, số ngày đủ bán và đề xuất nhập hàng. Nêu giả định dự báo 14 ngày và cảnh báo sản phẩm có dữ liệu lịch sử ít.",
    risk: "Rà soát các cảnh báo dữ liệu, phân loại mức độ ưu tiên và đề xuất cách kiểm tra thủ công. Không kết luận gian lận hoặc vi phạm khi chưa có chứng cứ."
  };
  const instructions = "Bạn là chuyên gia phân tích vận hành cho phần mềm HASALE. Trả lời tiếng Việt có cấu trúc, ưu tiên hành động cụ thể. Chỉ dùng dữ liệu trong ngữ cảnh; không bịa số. Không kết luận pháp lý/thuế. Giá vốn là giá tham chiếu hiện tại, không phải giá vốn kế toán theo lô. Không tiết lộ danh tính khách hàng. Không tuyên bố đã thực hiện thay đổi dữ liệu.";
  const text = await openai(env, [{ role: "system", content: instructions }, { role: "user", content: tasks[kind] + "\n\nDữ liệu tổng hợp HASALE:\n" + context }], 1100);
  return { insight: text, kind };
}
function parseDataUrl(value, mimeType) {
  const s = String(value || "");
  const match = /^data:(image\/(?:png|jpeg|webp|heic)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!match || match[1] !== mimeType) throw new Error("Dữ liệu ảnh/PDF không hợp lệ.");
  if (match[2].length > 7 * 1024 * 1024) throw new Error("Chứng từ vượt giới hạn dung lượng 5 MB.");
  return s;
}
async function ocr(env, body) {
  const mime = String(body.mimeType || "");
  if (!["image/png", "image/jpeg", "image/webp", "image/heic", "application/pdf"].includes(mime)) throw new Error("Định dạng chứng từ không được hỗ trợ.");
  const dataUrl = parseDataUrl(body.dataUrl, mime);
  const name = String(body.filename || "chung-tu").replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 100);
  const content = mime === "application/pdf"
    ? [{ type: "input_file", filename: name.endsWith(".pdf") ? name : name + ".pdf", file_data: dataUrl }, { type: "input_text", text: "Đọc chứng từ và trích xuất thành JSON gồm document_type, date, seller, buyer, tax_code, invoice_number, items[{name,sku,quantity,unit,unit_price,amount}], subtotal, tax, total, notes. Không suy đoán; trường không rõ để null. Giữ nguyên số liệu đọc được. Trả JSON thuần, không markdown." }]
    : [{ type: "input_image", image_url: dataUrl, detail: "high" }, { type: "input_text", text: "Đọc chứng từ và trích xuất thành JSON gồm document_type, date, seller, buyer, tax_code, invoice_number, items[{name,sku,quantity,unit,unit_price,amount}], subtotal, tax, total, notes. Không suy đoán; trường không rõ để null. Giữ nguyên số liệu đọc được. Trả JSON thuần, không markdown." }];
  const text = await openai(env, [{ role: "system", content: "Bạn là hệ thống OCR chứng từ tiếng Việt. Chỉ trích xuất thông tin nhìn thấy, không tự điền dữ liệu còn thiếu. Kết quả chỉ là bản nháp để con người kiểm tra." }, { role: "user", content }], 1400);
  let extracted = null;
  try { extracted = JSON.parse(text.replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "")); } catch (_) {}
  return { text, extracted, filename: name, reviewRequired: true };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      if (!originAllowed(origin, env)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors(origin) });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      if (origin && !originAllowed(origin, env)) return json({ error: "Nguồn truy cập không được phép." }, 403);
      if (origin && (!env.AI_ACCESS_TOKEN || !tokenMatches(request.headers.get("x-hasale-token"), env.AI_ACCESS_TOKEN))) return json({ error: "Thiếu hoặc sai mã truy cập Gateway." }, 401, cors(origin));
      return json({ ok: true, service: "HASALE AI Gateway", configured: !!env.OPENAI_API_KEY && !!env.AI_ACCESS_TOKEN, model: env.OPENAI_MODEL || "gpt-4.1-mini" }, 200, origin ? cors(origin) : {});
    }
    if (!originAllowed(origin, env)) return json({ error: "Nguồn truy cập không được phép." }, 403);
    if (request.method !== "POST") return json({ error: "Phương thức không được hỗ trợ." }, 405, cors(origin));
    if (!["/v1/chat", "/v1/ocr", "/v1/insight"].includes(url.pathname)) return json({ error: "Không tìm thấy API." }, 404, cors(origin));
    if (!env.AI_ACCESS_TOKEN || !tokenMatches(request.headers.get("x-hasale-token"), env.AI_ACCESS_TOKEN)) return json({ error: "Thiếu hoặc sai mã truy cập Gateway." }, 401, cors(origin));
    try {
      if (await limited(request, env)) return json({ error: "Đã vượt giới hạn yêu cầu. Vui lòng thử lại sau một phút." }, 429, cors(origin));
      const body = await readBody(request);
      const result = url.pathname === "/v1/chat" ? { answer: await chat(env, body) } : url.pathname === "/v1/insight" ? await insight(env, body) : await ocr(env, body);
      return json(result, 200, cors(origin));
    } catch (error) {
      const message = String(error?.message || "Yêu cầu không thể xử lý.");
      const status = /vượt giới hạn|3\.000 ký tự|không hợp lệ|không được hỗ trợ|không đúng định dạng/i.test(message) ? 400 : 502;
      return json({ error: message }, status, cors(origin));
    }
  }
};