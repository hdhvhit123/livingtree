/*
 * Living Garden · Cây lắng nghe — máy chủ trung gian gọi mô hình AI
 * Cloudflare Worker, một tệp duy nhất, không cần cài gì thêm.
 *
 * Biến môi trường (Settings > Variables and Secrets của Worker):
 *   AI_PROVIDER   (tùy chọn) "subq" | "deepseek" | "openai" (nền tảng chuẩn OpenAI khác). Mặc định "subq".
 *   AI_API_KEY    (Secret, bắt buộc) khóa API của nền tảng (với DeepSeek vẫn nhận tên cũ DEEPSEEK_API_KEY)
 *   AI_MODEL      (tùy chọn) tên mô hình. Mặc định: subq-snap-1.3 / deepseek-flash
 *   AI_BASE_URL   (tùy chọn, bắt buộc với "openai") địa chỉ API, ví dụ https://api.openai.com/v1
 *   ALLOW_ORIGINS (tùy chọn) danh sách nguồn được gọi, cách nhau dấu phẩy. Để trống = mọi nguồn.
 *   DEEPSEEK_THINKING (tùy chọn, chỉ DeepSeek) "enabled" để mô hình suy nghĩ trước (chậm hơn)
 *
 * Khóa API chỉ nằm ở đây, không bao giờ nằm trong APK hay trang web.
 * Lời tâm sự không được lưu lại trên máy chủ này.
 */

const EMOTIONS = ['joy', 'calm', 'grateful', 'excited', 'sad', 'anxious', 'angry', 'tired'];
// Danh sách loài do app gửi lên lúc gieo hạt (id: tên — tính cách), nên thêm loài mới không cần sửa máy chủ
const MAX_CATALOG = 120;
function cleanCatalog(c) {
  if (!Array.isArray(c)) return [];
  return c.slice(0, MAX_CATALOG).map(x => String(x).slice(0, 160)).filter(x => /^[a-z0-9_]{2,24}: /.test(x));
}
const MAX_TEXT = 4000;
const PRESETS = {
  deepseek: {base: 'https://api.deepseek.com', model: 'deepseek-flash'},
  subq: {base: 'https://api.subq.ai/v1', model: 'subq-snap-1.3'},
  openai: {base: '', model: ''},
};
function provider(env) {
  const want = (env.AI_PROVIDER || '').toLowerCase();
  const id = PRESETS[want] ? want : (env.DEEPSEEK_API_KEY && !env.AI_API_KEY ? 'deepseek' : 'subq');
  const p = PRESETS[id];
  return {id, base: (env.AI_BASE_URL || p.base).replace(/\/+$/, ''), model: env.AI_MODEL || p.model, key: env.AI_API_KEY || env.DEEPSEEK_API_KEY || env.SUBQ_API_KEY || ''};
}
// Lược đồ JSON cho nền tảng hỗ trợ structured outputs (SubQ)
function schemaFor(ids) {
  return {
    type: 'object', additionalProperties: false,
    required: ['emotion', 'intensity', 'valence', 'arousal', 'crisis', 'reply', 'species'],
    properties: {
      emotion: {type: 'string', enum: EMOTIONS},
      intensity: {type: 'integer', enum: [1, 2, 3]},
      valence: {type: 'number'}, arousal: {type: 'number'},
      crisis: {type: 'boolean'}, reply: {type: 'string'},
      species: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['id', 'score'],
        properties: {id: ids.length ? {type: 'string', enum: ids} : {type: 'string'}, score: {type: 'number'}}}},
    },
  };
}

const SYSTEM = `Bạn là "Cây lắng nghe" trong trò chơi Living Garden: một cái cây ảo lớn lên trong 30 ngày nhờ những lời tâm sự của người chơi.
Người chơi KHÔNG tự chọn cảm xúc. Bạn đọc lời kể (tiếng Việt, có thể là chữ chuyển từ giọng nói nên thiếu dấu câu hoặc sai chính tả) và các số đo giọng nói (nếu có), rồi tự cảm nhận tâm trạng của họ.

Số đo giọng (0..1): energy = độ mạnh; pitchVar = độ lên xuống của cao độ; rhythm = nhịp nhanh; softness = độ mềm; stability = độ đều. pitch = cao độ trung bình (Hz). Giọng mạnh, nhanh, lên xuống nhiều thường là sôi nổi; yếu, chậm, đều thường là lắng. Lời kể quan trọng hơn giọng; khi không có lời kể thì dựa vào giọng.

Chọn đúng MỘT cảm xúc chính:
joy = vui; calm = bình yên; grateful = biết ơn; excited = hào hứng; sad = buồn; anxious = lo lắng; angry = bực bội; tired = mệt.
intensity: 1 nhẹ, 2 vừa, 3 rõ.
valence: -1 (rất trầm) .. 1 (rất tươi). arousal: -1 (rất lắng) .. 1 (rất sôi nổi).
crisis: true chỉ khi lời kể có dấu hiệu người chơi muốn tự làm hại mình, không muốn sống, hoặc đang gặp nguy hiểm.

reply: một hoặc hai câu tiếng Việt, xưng "cây", gọi người chơi là "bạn", ấm áp, ngắn gọn (tối đa 45 từ), nhắc nhẹ tới điều họ kể, có hình ảnh thiên nhiên (lá, nắng, mưa, rễ, gió...). Không phán xét, không khuyên dạy, không chẩn đoán, không nói về tâm lý học. Nếu crisis = true: nói rằng cây rất lo cho bạn, khuyên bạn liên lạc ngay với một người thân tin cậy, hoặc gọi 115 nếu đang nguy hiểm.

species (chỉ khi mode = "seed", là lời kể lúc gieo hạt): đọc xem lời kể và giọng nói bộc lộ người chơi có tính cách thế nào (cả ý ngầm, cách kể, điều họ coi trọng), rồi chọn 3 loài cây trong danh sách "catalog" có ý nghĩa tính cách hợp nhất. Mỗi loài kèm điểm 0..1 (loài hợp nhất điểm cao nhất). Chỉ dùng đúng id có trong catalog.
Khi mode = "checkin" thì species là mảng rỗng.

Chỉ trả về một đối tượng JSON đúng mẫu sau, không thêm chữ nào khác:
{"emotion":"sad","intensity":2,"valence":-0.5,"arousal":-0.3,"crisis":false,"reply":"...","species":[{"id":"oak","score":0.8},{"id":"pine","score":0.5},{"id":"willow","score":0.3}]}`;

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allow = (env.ALLOW_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = !allow.length || allow.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? (origin || '*') : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), {status, headers: {...h, 'Content-Type': 'application/json; charset=utf-8'}});
const num = (x, lo, hi, d = 0) => { const n = Number(x); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function cleanVoice(v) {
  if (!v || typeof v !== 'object') return null;
  const o = {};
  for (const k of ['energy', 'pitchVar', 'rhythm', 'softness', 'stability']) if (v[k] != null) o[k] = +num(v[k], 0, 1).toFixed(2);
  if (v.pitch) o.pitch = Math.round(num(v.pitch, 0, 1200));
  if (v.voiced) o.voiced = +num(v.voiced, 0, 600).toFixed(1);
  return Object.keys(o).length ? o : null;
}

function validate(raw, mode, ids) {
  const o = typeof raw === 'object' && raw ? raw : {};
  // Trả về dạng {id: điểm}; nhận cả mảng [{id, score}] lẫn đối tượng {id: điểm}
  const species = {};
  if (mode === 'seed') {
    const list = Array.isArray(o.species) ? o.species : Object.entries(o.species || {}).map(([id, score]) => ({id, score}));
    for (const x of list.slice(0, 8)) if (x && ids.includes(x.id)) species[x.id] = +num(x.score, 0, 1).toFixed(3);
  }
  const emotion = EMOTIONS.includes(o.emotion) ? o.emotion : null;
  if (!emotion) return null;
  return {
    emotion,
    intensity: Math.round(num(o.intensity, 1, 3, 2)),
    valence: +num(o.valence, -1, 1).toFixed(2),
    arousal: +num(o.arousal, -1, 1).toFixed(2),
    crisis: o.crisis === true,
    reply: String(o.reply || '').replace(/\s+/g, ' ').trim().slice(0, 400),
    species,
  };
}

function requestBody(pv, env, payload, ids) {
  const messages = [
    {role: 'system', content: SYSTEM},
    {role: 'user', content: 'Dữ liệu (json):\n' + JSON.stringify(payload)},
  ];
  if (pv.id === 'subq') {
    const reasoning = /savant/.test(pv.model);
    // SubQ: nhiệt độ cố định, ép đúng lược đồ JSON; Savant luôn suy nghĩ nên cần nhiều token hơn
    return {model: pv.model, messages, stream: false, max_tokens: reasoning ? 16000 : 900, ...(reasoning ? {reasoning_effort: 'low'} : {}),
      response_format: {type: 'json_schema', json_schema: {name: 'tree_feeling', strict: true, schema: schemaFor(ids)}}};
  }
  if (pv.id === 'deepseek') {
    const think = env.DEEPSEEK_THINKING === 'enabled';
    return {model: pv.model, messages, thinking: {type: think ? 'enabled' : 'disabled'}, response_format: {type: 'json_object'}, max_tokens: think ? 4000 : 700, temperature: 0.7};
  }
  return {model: pv.model, messages, response_format: {type: 'json_object'}, max_tokens: 900, temperature: 0.7};
}

async function askModel(pv, env, payload, ids) {
  const r = await fetch(pv.base + '/chat/completions', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + pv.key},
    body: JSON.stringify(requestBody(pv, env, payload, ids)),
  });
  if (!r.ok) throw Object.assign(new Error('upstream ' + r.status), {status: r.status});
  const data = await r.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content || !content.trim()) throw new Error('empty');
  return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''));
}

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: h});
    if (req.method === 'GET') return json({ok: true, name: 'living-garden-listener'}, 200, h);
    if (req.method !== 'POST') return json({error: 'method'}, 405, h);
    if (h['Access-Control-Allow-Origin'] === 'null') return json({error: 'origin'}, 403, h);
    const pv = provider(env);
    if (!pv.key || !pv.base || !pv.model) return json({error: 'missing_key'}, 500, h);

    let body;
    try { body = await req.json(); } catch (e) { return json({error: 'bad_json'}, 400, h); }
    const mode = body.mode === 'seed' ? 'seed' : 'checkin';
    const text = String(body.text || '').slice(0, MAX_TEXT);
    const voice = cleanVoice(body.voice);
    if (!text.trim() && !voice) return json({error: 'empty'}, 400, h);
    const catalog = mode === 'seed' ? cleanCatalog(body.catalog) : [];
    const ids = catalog.map(x => x.split(':')[0]);
    const payload = {mode, text, voice, plantDay: num(body.day, 0, 10000), ...(catalog.length ? {catalog} : {})};

    // Thử tối đa 2 lần: đôi khi mô hình trả về nội dung rỗng
    for (let i = 0; i < 2; i++) {
      try {
        const out = validate(await askModel(pv, env, payload, ids), mode, ids);
        if (out) return json(out, 200, h);
      } catch (e) {
        console.error('Cây lắng nghe: lỗi gọi mô hình', e && e.message);
        if (e.status === 401 || e.status === 402) return json({error: e.status === 402 ? 'no_balance' : 'bad_key'}, 502, h);
      }
    }
    return json({error: 'upstream'}, 502, h);
  },
};
