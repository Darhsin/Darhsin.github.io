/* 口說日記 — 所有資料只在使用者自己的裝置加密保存；可選擇同步到使用者自己的 Google 雲端硬碟。
   本程式沒有任何伺服器、沒有分析追蹤。 */
'use strict';
const VER = '20261226u';
const GOOGLE_CLIENT_ID = '138035305211-ggle40agqbbtlakdgopco49962eamjug.apps.googleusercontent.com';          // 由 App 提供者在 Google Cloud 建立後填入
const DISC_VER = 1;
const PW_ITER = 300000, RC_ITER = 150000;
const DEFAULT_TAGS = ['旅行','工作','家庭','朋友','美食','健康','學習','心情記錄'];
const WD = ['日','一','二','三','四','五','六'];
const I = ART.icon;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = s => { const d = parseD(s); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）`; };
const fmtShort = s => { const d = parseD(s); return `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; };
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, '0')).join('');
const inAppBrowser = () => /\bLine\/|FBAN|FBAV|FB_IAB|Instagram|MicroMessenger/i.test(navigator.userAgent);
const isMobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const sizeTxt = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

/* ---------------- IndexedDB ---------------- */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('voice-diary', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('entries', {keyPath: 'id'}); d.createObjectStore('media', {keyPath: 'id'}); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode); const s = t.objectStore(store); let out;
      const r = fn(s); if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  get(st, k) { return this.tx(st, 'readonly', s => s.get(k)); },
  put(st, v, k) { return this.tx(st, 'readwrite', s => k === undefined ? s.put(v) : s.put(v, k)); },
  del(st, k) { return this.tx(st, 'readwrite', s => s.delete(k)); },
  all(st) { return this.tx(st, 'readonly', s => s.getAll()); },
  keys(st) { return this.tx(st, 'readonly', s => s.getAllKeys()); },
  clear(st) { return this.tx(st, 'readwrite', s => s.clear()); },
  putMany(st, list) { return this.tx(st, 'readwrite', s => { list.forEach(v => s.put(v)); }); }
};

/* ---------------- 加密 ---------------- */
const te = new TextEncoder(), td = new TextDecoder();
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function ub64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function pwKey(pw, salt, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function wrapRaw(key, raw) { const iv = rnd(12); return {iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, raw)))}; }
async function unwrapRaw(key, w) { return new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: ub64(w.iv)}, key, ub64(w.ct))); }
const importDEK = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function encBytes(buf, key) {
  const iv = rnd(12); const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key || S.key, buf));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
async function decBytes(u8, key) { return new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u8.subarray(0, 12)}, key || S.key, u8.subarray(12))); }
const encObj = async (o, key) => b64(await encBytes(te.encode(JSON.stringify(o)), key));
const decObj = async (s, key) => JSON.parse(td.decode(await decBytes(ub64(s), key)));
const RC_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newRecovery() { const b = rnd(20); let s = ''; for (let i = 0; i < 20; i++) { s += RC_ABC[b[i] % RC_ABC.length]; if (i % 4 === 3 && i < 19) s += '-'; } return s; }
const normRC = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
async function makeHeader(raw, pw, rc, id) {
  const salt = rnd(16); const h = {v: 1, id: id || uid(), iter: PW_ITER, salt: b64(salt), updated: Date.now()};
  h.pw = await wrapRaw(await pwKey(pw, salt, PW_ITER), raw);
  if (rc) { const rs = rnd(16); h.rc = Object.assign({salt: b64(rs)}, await wrapRaw(await pwKey(normRC(rc), rs, RC_ITER), raw)); }
  return h;
}
async function rawFromPw(h, pw) { return unwrapRaw(await pwKey(pw, ub64(h.salt), h.iter || PW_ITER), h.pw); }
async function rawFromRC(h, rc) { if (!h.rc) throw new Error('norc'); return unwrapRaw(await pwKey(normRC(rc), ub64(h.rc.salt), RC_ITER), h.rc); }

/* ---------------- 狀態 ---------------- */
const S = {key: null, raw: null, vault: null, entries: new Map(), settings: {autolock: 1, autoplace: true}, stack: [], urls: new Map(),
  cal: null, sel: null, draft: null, hiddenAt: 0, gate: null};
const mainTabs = ['home', 'search', 'map', 'mood', 'more'];

/* ---------------- 小工具：提示、對話框 ---------------- */
let toastT;
function toast(msg, ms) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { t.style.display = 'none'; }, ms || 2600); }
function modal(html, onBind) {
  closeModal(); const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg); if (onBind) onBind(bg.firstChild); return bg.firstChild;
}
function closeModal() { const m = $('.modal-bg'); if (m) { if (m._onclose) m._onclose(); m.remove(); } }
function ask(title, text, okLabel, danger) {
  return new Promise(res => {
    const m = modal(`<h2>${esc(title)}</h2><p>${text}</p><div class="row"><button class="btn ghost" data-x="no">取消</button><span class="spacer"></span><button class="btn ${danger ? 'primary' : 'yellow'}" data-x="ok">${esc(okLabel || '確定')}</button></div>`);
    m.parentNode._onclose = () => res(false);
    m.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; m.parentNode._onclose = null; closeModal(); res(b.dataset.x === 'ok'); });
  });
}
function askPw(title, text) {
  return new Promise(res => {
    const m = modal(`<h2>${esc(title)}</h2><p>${text}</p><input type="password" id="apw" autocomplete="current-password" placeholder="密碼或復原碼"><p class="small muted">也可以輸入那本日記的復原碼。</p><div class="row"><button class="btn ghost" data-x="no">取消</button><span class="spacer"></span><button class="btn yellow" data-x="ok">確定</button></div>`);
    m.parentNode._onclose = () => res(null);
    setTimeout(() => { const x = $('#apw'); if (x) x.focus(); }, 50);
    m.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const v = $('#apw').value; m.parentNode._onclose = null; closeModal(); res(b.dataset.x === 'ok' ? v : null); });
  });
}
async function secretToRaw(h, s) {
  try { return await rawFromPw(h, s); } catch (e) {}
  if (h.rc && normRC(s).length === 20) { try { return await rawFromRC(h, s); } catch (e) {} }
  return null;
}
async function saveFile(blob, name) {
  if (isMobile() && navigator.canShare) {
    const file = new File([blob], name, {type: blob.type || 'application/octet-stream'});
    if (navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file], title: name}); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000); return true;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
}

/* ---------------- 日記資料 ---------------- */
async function loadAll() {
  S.entries = new Map();
  for (const r of await DB.all('entries')) { if (r.del) continue; try { S.entries.set(r.id, await decObj(r.data)); } catch (e) { console.warn('decrypt', r.id); } }
}
async function saveEntry(e) {
  e.updated = Date.now(); S.entries.set(e.id, e);
  await DB.put('entries', {id: e.id, updated: e.updated, del: 0, data: await encObj(e)}); queueSync();
}
async function deleteEntry(e) {
  for (const m of e.media || []) { await DB.del('media', m.id); dropURL(m.id); }
  S.entries.delete(e.id); await DB.put('entries', {id: e.id, updated: Date.now(), del: 1}); queueSync();
}
async function addMedia(blob, type) {
  const id = uid(); const buf = new Uint8Array(await blob.arrayBuffer());
  await DB.put('media', {id, updated: Date.now(), mime: blob.type || '', size: buf.length, data: await encBytes(buf)});
  return {id, type, mime: blob.type || '', size: buf.length};
}
async function mediaURL(id) {
  if (S.urls.has(id)) return S.urls.get(id);
  const r = await DB.get('media', id); if (!r) return null;
  const u = URL.createObjectURL(new Blob([await decBytes(r.data)], {type: r.mime}));
  S.urls.set(id, u); return u;
}
function dropURL(id) { const u = S.urls.get(id); if (u) { URL.revokeObjectURL(u); S.urls.delete(id); } }
const list = () => Array.from(S.entries.values()).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.created - a.created);
const byDate = d => list().filter(e => e.date === d || (e.range && e.range.includes(d))).reverse();
const daysWith = () => { const m = new Map(); for (const e of S.entries.values()) { if (e.kind === 'note') continue; if (!m.has(e.date)) m.set(e.date, []); m.get(e.date).push(e); } return m; };
function allTags() { const s = new Set(DEFAULT_TAGS); for (const e of S.entries.values()) (e.tags || []).forEach(t => s.add(t)); return Array.from(s); }
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file, {imageOrientation: 'from-image'});
    const sc = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); return b || file;
  } catch (e) { return file; }
}

/* ---------------- 鎖定與解鎖 ---------------- */
async function openVault(raw, header) {
  S.raw = raw; S.key = await importDEK(raw); S.vault = header || S.vault;
  await loadAll(); S.unlocked = true;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  S.stack = []; go('home', null, true);
  if (S.pendingSync) { S.pendingSync = false; setTimeout(() => driveSync(true), 400); }
  else if (gdToken() && (await DB.get('kv', 'gd') || {}).folderId) setTimeout(() => driveSync(false), 800);
}
function lock() {
  Dict.stop(); Rec.cancel();
  S.unlocked = false; if (S.raw) S.raw.fill(0);
  S.key = null; S.raw = null; S.entries = new Map(); S.draft = null; S.sel = null;
  for (const u of S.urls.values()) URL.revokeObjectURL(u); S.urls.clear();
  closeModal(); gate('lock');
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { S.hiddenAt = Date.now(); return; }
  if (!S.unlocked || !S.hiddenAt) return;
  const lim = Math.max(10000, (S.settings.autolock || 0) * 60000);
  if (S.settings.autolock >= 0 && Date.now() - S.hiddenAt >= lim) lock();
});

/* Face ID／指紋（WebAuthn PRF） */
async function faceAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
}
async function enrollFace() {
  const salt = rnd(32); const host = location.hostname;
  const cred = await navigator.credentials.create({publicKey: {
    challenge: rnd(32), rp: {name: '口說日記', id: host}, user: {id: rnd(16), name: '口說日記', displayName: '口說日記'},
    pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}],
    authenticatorSelection: {authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required'},
    timeout: 60000, extensions: {prf: {eval: {first: salt}}}}});
  const ext = cred.getClientExtensionResults ? cred.getClientExtensionResults() : {};
  let secret = ext.prf && ext.prf.results && ext.prf.results.first;
  if (!secret) {
    if (ext.prf && ext.prf.enabled === false) throw new Error('noprf');
    const a = await navigator.credentials.get({publicKey: {challenge: rnd(32), rpId: host, allowCredentials: [{type: 'public-key', id: cred.rawId}], userVerification: 'required', timeout: 60000, extensions: {prf: {eval: {first: salt}}}}});
    const e2 = a.getClientExtensionResults(); secret = e2.prf && e2.prf.results && e2.prf.results.first;
    if (!secret) throw new Error('noprf');
  }
  const k = await crypto.subtle.importKey('raw', new Uint8Array(secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  await DB.put('kv', {credId: b64(new Uint8Array(cred.rawId)), salt: b64(salt), w: await wrapRaw(k, S.raw), vid: S.vault.id}, 'faceid');
}
async function unlockFace() {
  const f = await DB.get('kv', 'faceid'); const h = await DB.get('kv', 'vault');
  if (!f || !h || f.vid !== h.id) throw new Error('nofid');
  const a = await navigator.credentials.get({publicKey: {challenge: rnd(32), rpId: location.hostname, allowCredentials: [{type: 'public-key', id: ub64(f.credId)}], userVerification: 'required', timeout: 60000, extensions: {prf: {eval: {first: ub64(f.salt)}}}}});
  const e = a.getClientExtensionResults(); const secret = e.prf && e.prf.results && e.prf.results.first;
  if (!secret) throw new Error('noprf');
  const k = await crypto.subtle.importKey('raw', new Uint8Array(secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {raw: await unwrapRaw(k, f.w), h};
}

/* ---------------- 語音輸入 ---------------- */
const Dict = {
  rec: null, on: false, got: false, wd: null,
  supported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); },
  toggle(ta, btn) {
    if (this.on) { this.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { dictHelp('none'); return; }
    if (Rec.mr) { toast('錄音中，請先停止錄音'); return; }
    const r = new SR(); r.lang = 'zh-TW'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    const base = ta.value; const sep = base && !/\s$/.test(base) ? '\n' : '';
    this.rec = r; this.on = true; this.got = false; this.ta = ta; this.btn = btn; this.paint();
    r.onresult = ev => {
      this.got = true; let f = '', im = '';
      for (let i = 0; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) f += t; else im += t; }
      ta.value = base + sep + f + im; ta.dispatchEvent(new Event('input', {bubbles: true}));
    };
    r.onerror = ev => {
      const er = ev.error; this.stop();
      if (er === 'not-allowed' || er === 'service-not-allowed') dictHelp('denied');
      else if (er === 'no-speech') toast('沒有聽到聲音，請再按一次麥克風');
      else if (er === 'network') toast('語音辨識需要網路，請檢查連線');
      else if (er !== 'aborted') dictHelp('silent');
    };
    r.onend = () => { this.on = false; clearTimeout(this.wd); this.paint(); };
    try { r.start(); } catch (e) { this.on = false; this.paint(); dictHelp('silent'); return; }
    clearTimeout(this.wd);
    this.wd = setTimeout(() => { if (this.on && !this.got) { this.stop(); dictHelp('silent'); } }, 8000);
  },
  stop() { clearTimeout(this.wd); if (this.rec) { try { this.rec.stop(); } catch (e) {} } this.on = false; this.paint(); },
  paint() { const b = this.btn; if (b && b.isConnected) { b.classList.toggle('live', this.on); b.innerHTML = this.on ? I('stop') : I('mic'); const l = $('#dictLabel'); if (l) l.textContent = this.on ? '正在聽…說完請再按一下' : '按一下麥克風開始說話'; } }
};
function dictHelp(why) {
  const head = {none: '這個瀏覽器不能直接聽寫', denied: '麥克風或語音辨識沒有被允許', silent: '好像沒有收到聲音'}[why] || '';
  modal(`<h2>${head}</h2>
  <p><b>最穩的方法：用手機鍵盤上的麥克風說話。</b></p>
  <ol><li>點一下下面的日記文字框，叫出鍵盤。</li><li>按鍵盤上的<b>麥克風</b>（iPhone 在鍵盤右下角或下方）。</li><li>直接說國語，說完再按一下。可以說「逗號」「句號」「換行」。</li></ol>
  <div class="warn">iPhone 鍵盤看不到麥克風？到「設定 → 一般 → 鍵盤」打開「啟用聽寫」，並確定有「繁體中文」鍵盤。</div>
  <p class="small muted">${why === 'denied' ? '若要用 App 內的麥克風鈕，請到手機的設定允許麥克風與語音辨識。' : '有些 iPhone 版本從桌面圖示打開時，App 內的麥克風鈕只在第一次有反應，這是系統的已知問題；改用鍵盤上的麥克風就不受影響。'}</p>
  <button class="btn block" data-x="ok">知道了</button>`, m => m.addEventListener('click', e => { if (e.target.closest('[data-x]')) { closeModal(); const t = $('#etext'); if (t) t.focus(); } }));
}

/* ---------------- 錄音 ---------------- */
const Rec = {
  mr: null, chunks: [], t0: 0, tm: null, cancelled: false,
  async start(onDone) {
    if (Dict.on) Dict.stop();
    if (!window.MediaRecorder) { toast('這個瀏覽器不能錄音'); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { toast('沒有取得麥克風權限'); return; }
    const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
    const mime = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    this.mr = new MediaRecorder(stream, mime ? {mimeType: mime} : {}); this.chunks = []; this.cancelled = false;
    this.mr.ondataavailable = e => { if (e.data && e.data.size) this.chunks.push(e.data); };
    this.mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); const b = new Blob(this.chunks, {type: (this.mr.mimeType || mime || 'audio/mp4').split(';')[0]}); const c = this.cancelled; this.mr = null; clearInterval(this.tm); if (!c && b.size) onDone(b); };
    this.mr.start(1000); this.t0 = Date.now();
    this.tm = setInterval(() => { const el = $('#recTime'); if (el) { const s = Math.floor((Date.now() - this.t0) / 1000); el.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); } }, 500);
  },
  stop() { if (this.mr && this.mr.state !== 'inactive') this.mr.stop(); },
  cancel() { if (this.mr) { this.cancelled = true; this.stop(); } }
};

/* ---------------- 地點與天氣 ---------------- */
function getPos() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('nogeo'));
    navigator.geolocation.getCurrentPosition(p => res({lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5)}), rej, {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000});
  });
}
async function placeName(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&accept-language=zh-TW`);
    const j = await r.json(); const a = j.address || {};
    const city = a.city || a.county || a.state || ''; const dist = a.suburb || a.town || a.city_district || a.district || a.village || '';
    const spot = j.name || a.amenity || a.tourism || a.road || '';
    const s = [city + (dist && dist !== city ? dist : ''), spot].filter(Boolean).join('・');
    if (s) return s;
  } catch (e) {}
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=zh`);
    const j = await r.json(); return [j.principalSubdivision, j.city, j.locality].filter((v, i, a) => v && a.indexOf(v) === i).join('');
  } catch (e) {}
  return '';
}
const WX = c => c === 0 ? '晴' : c === 1 ? '大致晴朗' : c === 2 ? '晴時多雲' : c === 3 ? '陰天' : (c === 45 || c === 48) ? '有霧' : (c >= 51 && c <= 57) ? '毛毛雨' : (c >= 61 && c <= 67) ? '下雨' : (c >= 71 && c <= 77) ? '下雪' : (c >= 80 && c <= 82) ? '陣雨' : (c === 85 || c === 86) ? '陣雪' : c >= 95 ? '雷雨' : '—';
async function getWeather(lat, lng, date) {
  const today = ymd(new Date());
  try {
    if (date === today) {
      const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=auto`)).json();
      return {code: j.current.weather_code, t: Math.round(j.current.temperature_2m)};
    }
    const diff = (parseD(today) - parseD(date)) / 864e5; if (diff < 0) return null;
    const base = diff <= 60 ? 'https://api.open-meteo.com/v1/forecast' : 'https://archive-api.open-meteo.com/v1/archive';
    const j = await (await fetch(`${base}?latitude=${lat}&longitude=${lng}&start_date=${date}&end_date=${date}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`)).json();
    if (!j.daily || j.daily.weather_code[0] == null) return null;
    return {code: j.daily.weather_code[0], hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0])};
  } catch (e) { return null; }
}
const wxText = w => !w ? '' : WX(w.code) + (w.t != null ? ` ${w.t}°C` : (w.hi != null ? ` ${w.lo}–${w.hi}°C` : ''));
const gmaps = l => `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`;

/* ---------------- 畫面切換 ---------------- */
function go(v, p, replace) {
  if (mainTabs.includes(v) && !replace) S.stack = [];
  if (replace) S.stack = [];
  S.stack.push({v, p});
  try { history.pushState({n: S.stack.length}, ''); } catch (e) {}
  render();
}
async function back() {
  if (S.stack.length <= 1) return;
  const cur = S.stack[S.stack.length - 1];
  if (cur.v === 'edit' && S.draft && S.draft.dirty) { if (!await ask('還沒儲存', '這篇日記還沒儲存，確定要離開嗎？', '離開', true)) { try { history.pushState({}, ''); } catch (e) {} return; } await discardDraft(); }
  S.stack.pop(); render();
}
window.addEventListener('popstate', () => { if (S.unlocked && S.stack.length > 1) back(); });
function render(keep) {
  if (!S.unlocked) return;
  const keepY = window.scrollY;
  Dict.stop();
  if (S.map) { try { S.map.remove(); } catch (e) {} S.map = null; }
  const cur = S.stack[S.stack.length - 1] || {v: 'home'};
  const tab = mainTabs.includes(S.stack[0] && S.stack[0].v) ? S.stack[0].v : 'more';
  const html = (V[cur.v] || V.home)(cur.p);
  const pic = ['mood', 'review'].includes(cur.v);
  $('#app').innerHTML = `<div class="${pic ? 'picasso' : ''}"><div class="page">${html}</div></div>` + tabsHTML(tab);
  document.body.style.background = pic ? '#efe4cf' : '';
  window.scrollTo(0, keep ? keepY : 0);
  const after = A['after_' + cur.v]; if (after) after(cur.p);
  fillThumbs();
}
function tabsHTML(on) {
  const t = [['home', 'cal', '月曆'], ['search', 'search', '搜尋'], ['map', 'map', '足跡'], ['mood', 'mood', '心情'], ['more', 'more', '更多']];
  return `<nav class="tabs"><div class="in">${t.map(([v, ic, l]) => `<button data-act="tab" data-v="${v}" class="${on === v ? 'on' : ''}">${I(ic)}${l}</button>`).join('')}</div></nav>`;
}
const topBar = (title, right) => `<div class="top"><button class="iconbtn" data-act="back" aria-label="返回">${I('back')}</button><h1>${esc(title)}</h1>${right || ''}</div>`;
async function fillThumbs() {
  for (const img of $$('img[data-mid]')) { const u = await mediaURL(img.dataset.mid); if (u) img.src = u; }
  for (const el of $$('[data-mfull]')) {
    const u = await mediaURL(el.dataset.mfull); if (!u) { el.textContent = '（這個檔案還沒同步到這台裝置）'; continue; }
    const t = el.dataset.t;
    el.innerHTML = t === 'photo' ? `<img src="${u}" alt="照片">` : t === 'video' ? `<video src="${u}" controls playsinline preload="metadata"></video>` : `<audio src="${u}" controls preload="metadata"></audio>`;
  }
}

/* ---------------- 各畫面 ---------------- */
const V = {};
const A = {};

function entryLi(e) {
  const ph = (e.media || []).find(m => m.type === 'photo');
  const left = ph ? `<img class="thumb" data-mid="${ph.id}" alt="">` : (e.mood ? ART.cubistCat(e.mood, 50) : `<span style="width:50px;flex:none">${ART.paw('#e8b4ae')}</span>`);
  const kind = e.kind === 'note' ? (e.noteType || '心情記錄') + '・' : '';
  const when = e.range ? `${fmtShort(e.range[0])}～${fmtShort(e.range[e.range.length - 1])}` : `${fmtShort(e.date)} ${e.time || ''}`;
  return `<button class="entry-li" data-act="open" data-id="${e.id}">${left}<span style="min-width:0"><span class="when">${kind}${when}${e.place && e.place.name ? '・' + esc(e.place.name) : ''}</span><span class="tx">${esc((e.text || '').slice(0, 120)) || '<span class="muted">（沒有文字）</span>'}</span></span></button>`;
}

V.home = () => {
  const now = new Date(); const t = ymd(now);
  if (!S.cal) S.cal = {y: now.getFullYear(), m: now.getMonth()};
  const greet = now.getHours() < 11 ? '早安' : now.getHours() < 18 ? '午安' : '晚安';
  const md = t.slice(5); const ago = list().filter(e => e.kind !== 'note' && e.date.slice(5) === md && e.date < t);
  const recent = list().slice(0, 5);
  const selBar = S.sel ? `<div class="card" style="position:sticky;top:6px;z-index:5;background:#fff4f0"><b>選日子給 AI 改寫成心情記錄</b><div class="small">點有小腳印的日子來選，已選 <b>${S.sel.size}</b> 天。</div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="selCancel">取消</button><span class="spacer"></span><button class="btn sm primary" data-act="selGo" ${S.sel.size ? '' : 'disabled'}>下一步</button></div></div>` : '';
  return `<div class="top"><h1>口說日記</h1><button class="iconbtn" data-act="lock" aria-label="上鎖">${I('lock')}</button></div>
  ${selBar}
  <div id="noticeBox">${noticeHTML()}</div>
  <div id="bkRemind"></div>
  <div class="hero" data-act="nextCover" title="點一下換封面">${coverSVG()}<div class="greet">${greet}</div><span class="scene-name">${esc(coverName())}</span></div>
  ${WXC()}
  <button class="write-big" data-act="new" data-d="${t}"><span class="mic dotty-red">${I('mic')}</span><span><b>寫今天的日記</b><span class="muted small">按麥克風說話，或直接打字</span></span></button>
  ${calHTML()}
  <div class="row" style="margin-top:8px"><span class="small muted">有小腳印的日子都寫了日記。</span><span class="spacer"></span><button class="btn sm ghost" data-act="selStart">選幾天給 AI</button></div>
  ${ago.length ? `<h2>以前的今天</h2>${ago.map(e => `<div class="small muted">${parseD(t).getFullYear() - parseD(e.date).getFullYear()} 年前的今天</div>${entryLi(e)}`).join('')}` : ''}
  <h2>最近的日記</h2>
  ${recent.length ? recent.map(entryLi).join('') : `<div class="empty">還沒有日記。<br>按上面的「寫今天的日記」開始吧。</div>`}
  <div style="margin-top:22px">${privacyCard('data-act="go" data-v="privacy"')}</div>`;
};
/* 隱私保證（首頁與歡迎頁） */
const privacyCard = act => `<div class="card privacy"><b class="pv-h">${I('lock')} 隱私保證：開發者絕對看不到你的日記</b>
<ul><li>開發者沒有伺服器，也<b>沒有任何權限或管道</b>讀取你的日記。</li><li>日記在你的手機上加密，只存在你的手機和你自己選擇的 Google 雲端硬碟（上傳的也是加密檔）。</li><li>只有你自己按「複製給 AI」「匯出」或「分享」時，日記內容才會離開 App。</li><li>想驗證？開飛航模式照樣能寫、能存。程式碼公開在 GitHub，誰都能檢查。</li></ul>
<button class="link" ${act}>看完整隱私說明</button></div>`;

/* 公告欄：只讀取網站上的 notice.json，不送出任何資料 */
function noticeSeen() { try { return JSON.parse(localStorage.getItem('vd_notice_seen') || '[]'); } catch (e) { return []; } }
function noticeHTML() {
  const n = S.notice; if (!n || !n.id || !(n.text || n.title) || noticeSeen().includes(n.id)) return '';
  return `<div class="card notice"><div class="row" style="align-items:flex-start"><div style="flex:1"><div class="small muted">公告${n.date ? '・' + esc(n.date) : ''}</div>${n.title ? `<b>${esc(n.title)}</b>` : ''}<div style="white-space:pre-wrap">${esc(n.text || '')}</div></div><button class="iconbtn" data-act="noticeClose" aria-label="關閉公告" style="width:36px;height:36px">×</button></div></div>`;
}
async function loadNotice() {
  try {
    const j = await (await fetch('notice.json?t=' + Date.now(), {cache: 'no-store'})).json();
    S.notice = j && j.id ? j : null;
    const b = $('#noticeBox'); if (b) b.innerHTML = noticeHTML();
  } catch (e) {}
}
/* 每月備份提醒 */
async function backupRemind() {
  const box = $('#bkRemind'); if (!box || !S.entries.size) return;
  const now = Date.now(); let first = await DB.get('kv', 'firstUse'); if (!first) { first = now; await DB.put('kv', first, 'firstUse'); }
  const last = await DB.get('kv', 'lastBackup'); const snooze = await DB.get('kv', 'backupSnooze') || 0;
  if (now < snooze || now - (last || first) < 30 * 864e5) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="card remind"><b>${last ? '距離上次備份已經超過 30 天' : '還沒有備份過日記'}</b><div class="small">日記只存在這支手機裡。做一個加密備份檔存到「檔案」或電腦，手機遺失或網站關閉時日記也不會不見。</div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="bkLater">下次再說</button><span class="spacer"></span><button class="btn sm yellow" data-act="bkNow">立即備份</button></div></div>`;
}

/* 首頁封面：每天輪播，可固定或點一下換 */
let coverRoll = Math.random(), hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 10 * 6e4) { coverRoll = Math.random(); try { refreshCover(); } catch (e) {} } });
function lastWx() { const d = S.homeWx && S.homeWx.data; if (d) return {cat: ART.wxCat(d.code), isDay: d.isDay}; try { const j = JSON.parse(localStorage.getItem('vd_lastwx') || 'null'); if (j && Date.now() - j.at < 3 * 36e5) return j; } catch (e) {} return null; }
function coverIdx() {
  const c = S.settings.cover; const t = ymd(new Date());
  if (S.settings.coverDay && S.settings.coverDay.d === t) return S.settings.coverDay.i;
  if (c != null && c !== 'auto' && c !== 'weather' && ART.SCENES[c]) return +c;
  if (c === 'auto') return Math.floor(coverRoll * ART.SCENES.length) % ART.SCENES.length;
  return ART.pickScene(Object.assign({}, lastWx() || {}, {roll: coverRoll}));
}
function refreshCover() {
  const i = coverIdx();
  $$('.hero').forEach(h => { const old = h.querySelector('svg.hero-art'); if (!old || old.dataset.i === String(i)) return; old.outerHTML = ART.scene(i).replace('<svg ', `<svg data-i="${i}" `); const n = h.querySelector('.scene-name'); if (n) n.textContent = ART.SCENES[i].name; });
}
const coverSVG = () => { const i = coverIdx(); return ART.scene(i).replace('<svg ', `<svg data-i="${i}" `); };
const coverName = () => ART.SCENES[coverIdx()].name;
async function nextCover(el) {
  const i = (coverIdx() + 1) % ART.SCENES.length;
  S.settings.coverDay = {d: ymd(new Date()), i}; await DB.put('kv', S.settings, 'settings');
  const h = el.closest('.hero'); if (!h) return;
  const old = h.querySelector('svg.hero-art'); if (old) old.outerHTML = ART.scene(i).replace('<svg ', `<svg data-i="${i}" `);
  const n = h.querySelector('.scene-name'); if (n) n.textContent = ART.SCENES[i].name;
}

/* 首頁：所在地今天的天氣 */
function homeWxHTML() {
  const w = S.homeWx;
  if (w && w.loading) return '<div class="muted small">正在取得你所在地的天氣…</div>';
  if (w && w.data) {
    const d = w.data;
    return `<div class="row"><span class="wxbig">${ART.weatherIcon(d.code)}</span><div style="flex:1;min-width:0"><div class="small muted">${I('pin')} ${esc(d.place || '你所在的地方')}・今天</div><div><b class="wxt">${d.t}°C</b> <span>${WX(d.code)}</span></div><div class="small">最高 ${d.hi}°C・最低 ${d.lo}°C${d.rain != null ? `・降雨機率 ${d.rain}%` : ''}</div></div><button class="iconbtn" data-act="wxRefresh" aria-label="重新整理天氣" style="width:38px;height:38px">↻</button></div>`;
  }
  if (w && w.err === 'denied') return '<div class="small">看不到你所在地的天氣，因為沒有允許取得位置。可以到手機的「設定 → 隱私權 → 定位服務」允許 Safari 網站（用 Chrome 的話是「設定 → Chrome → 位置」）取得位置，再按一下這裡。<br><button class="btn sm" data-act="wxRefresh" style="margin-top:6px">再試一次</button></div>';
  if (w && w.err) return '<div class="small">暫時查不到天氣，請確定有網路。<button class="btn sm" data-act="wxRefresh" style="margin-left:6px">再試一次</button></div>';
  return `<div class="row"><span class="wxbig">${ART.weatherIcon(1)}</span><div style="flex:1"><b>今天天氣如何？</b><div class="small muted">開啟定位，就能看到你所在地今天的天氣。</div></div><button class="btn sm yellow" data-act="wxRefresh">開啟定位看天氣</button></div>`;
}
async function loadHomeWx(force) {
  const w = S.homeWx;
  if (!force && w && (w.loading || (w.data && Date.now() - w.at < 30 * 60000))) return;
  S.homeWx = {loading: true}; paintHomeWx();
  try {
    const p = await getPos();
    const [j, place] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`).then(r => r.json()),
      placeName(p.lat, p.lng)
    ]);
    S.homeWx = {at: Date.now(), data: {code: j.current.weather_code, isDay: j.current.is_day == null ? null : !!j.current.is_day, t: Math.round(j.current.temperature_2m), hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), rain: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[0] : null, place: (place || '').split('・')[0]}};
    try { localStorage.setItem('vd_lastwx', JSON.stringify({cat: ART.wxCat(S.homeWx.data.code), isDay: S.homeWx.data.isDay, at: Date.now()})); } catch (e) {}
  } catch (e) { S.homeWx = {err: e && e.code === 1 ? 'denied' : 'fail'}; }
  paintHomeWx(); refreshCover();
}
function clockHTML() { const d = new Date(); return `<span>${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${WD[d.getDay()]}</span><b class="clk">${pad(d.getHours())}:${pad(d.getMinutes())}<small>:${pad(d.getSeconds())}</small></b>`; }
setInterval(() => { const c = document.getElementById('clock'); if (c) c.innerHTML = clockHTML(); }, 1000);
function paintHomeWx() { const b = $('#homeWx'); if (b) b.innerHTML = homeWxHTML(); }
A.after_home = async () => {
  if (S.unlocked) backupRemind();
  if (S.homeWx && (S.homeWx.data || S.homeWx.loading)) { loadHomeWx(false); return; }
  let st = 'prompt';
  try { if (navigator.permissions) st = (await navigator.permissions.query({name: 'geolocation'})).state; } catch (e) {}
  if (st === 'granted' || (S.homeWx && S.homeWx.asked)) loadHomeWx(false);
};

function calHTML() {
  const {y, m} = S.cal; const first = new Date(y, m, 1); const days = new Date(y, m + 1, 0).getDate();
  const t = ymd(new Date()); const dw = daysWith(); let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<div class="d out"></div>';
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`; const es = dw.get(ds); const fut = ds > t;
    const mood = es ? Math.round(es.filter(e => e.mood).reduce((a, e) => a + e.mood, 0) / (es.filter(e => e.mood).length || 1)) : 0;
    const col = mood ? ART.MOODS[mood].a : '#e0453a';
    const sel = S.sel && S.sel.has(ds);
    cells += `<button class="d ${ds === t ? 'today' : ''} ${es ? 'has' : ''} ${fut ? 'future' : ''}" style="${sel ? 'outline:3px solid #e0453a;outline-offset:1px;background:#ffe3dc' : ''}" data-act="day" data-d="${ds}">${d}${es ? ART.paw(col) : ''}</button>`;
  }
  return `<div class="cal-head"><button class="iconbtn" data-act="calPrev" aria-label="上個月">${I('back')}</button><h2 class="center">${y}年${m + 1}月</h2><button class="btn sm ghost" data-act="calToday">今天</button><button class="iconbtn" data-act="calNext" aria-label="下個月">${I('chev')}</button></div>
  <div class="cal">${WD.map(w => `<div class="wd">${w}</div>`).join('')}${cells}</div><div class="dot-strip"></div>`;
}

V.day = d => {
  const es = byDate(d); const fut = d > ymd(new Date());
  return `${topBar(fmtD(d))}
  ${es.length ? es.map(entryLi).join('') : `<div class="empty">${ART.sleepy()}<br>這一天還沒有日記。</div>`}
  ${fut ? '<p class="center muted">這一天還沒到喔。</p>' : `<button class="btn primary block" data-act="new" data-d="${d}">${I('plus')}寫這一天的日記</button>`}`;
};

V.entry = id => {
  const e = S.entries.get(id); if (!e) return topBar('日記') + '<p>找不到這篇日記。</p>';
  const w = e.weather;
  return `${topBar(e.range ? '心情記錄' : fmtD(e.date), `<button class="iconbtn" data-act="edit" data-id="${e.id}" aria-label="編輯">${I('edit')}</button>`)}
  ${e.range ? `<p class="muted">${fmtD(e.range[0])}～${fmtD(e.range[e.range.length - 1])}</p>` : ''}
  <div class="meta">${e.time ? `<span>${e.time}</span>` : ''}${e.mood ? `<span>${ART.cubistCat(e.mood, 34)} ${ART.MOODS[e.mood].name}</span>` : ''}${w ? `<span>${ART.weatherIcon(w.code)} ${wxText(w)}</span>` : ''}${e.place ? `<span>${I('pin')} ${esc(e.place.name || '地點')}</span>` : ''}</div>
  ${(e.tags || []).length ? `<div class="chips">${e.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
  <div class="entry-text">${esc(e.text || '')}</div>
  <div class="media-full">${(e.media || []).map(m => `<div data-mfull="${m.id}" data-t="${m.type}" class="small muted">載入中…</div>`).join('')}</div>
  ${e.place && e.place.lat != null ? `<a class="btn block" href="${gmaps(e.place)}" target="_blank" rel="noopener" style="margin-top:12px">${I('map')}在 Google 地圖開啟這個地點</a>` : ''}
  <div class="row" style="margin-top:16px"><button class="btn ghost" data-act="delEntry" data-id="${e.id}">${I('trash')}刪除</button><span class="spacer"></span><button class="btn yellow" data-act="edit" data-id="${e.id}">${I('edit')}編輯</button></div>`;
};

/* 編輯 */
async function discardDraft() { const d = S.draft; if (!d) return; for (const id of d.newMedia) { await DB.del('media', id); dropURL(id); } S.draft = null; }
function startDraft(e, isNew) {
  S.draft = {e: JSON.parse(JSON.stringify(e)), isNew, newMedia: [], removed: [], dirty: isNew ? false : false};
}
V.edit = p => {
  const d = S.draft; if (!d) return topBar('寫日記');
  const e = d.e; const tags = allTags();
  return `<div class="top"><button class="iconbtn" data-act="back" aria-label="返回">${I('back')}</button><h1>${d.isNew ? '寫日記' : '編輯日記'}</h1><button class="btn sm primary" data-act="save">儲存</button></div>
  ${e.range ? `<p class="muted">${fmtD(e.range[0])}～${fmtD(e.range[e.range.length - 1])} 的心情記錄</p>` : `<div class="row"><input type="date" id="edate" value="${e.date}" max="${ymd(new Date())}"><input type="time" id="etime" value="${e.time}" style="max-width:130px"></div>`}
  ${e.range ? '' : `<div class="card soft" id="placeBox" style="margin-top:10px">${placeBoxHTML(e)}</div>`}
  <div class="dict-row"><button class="mic-btn dotty-red" id="micBtn" data-act="dict" aria-label="語音輸入">${I('mic')}</button><div><b id="dictLabel">按一下麥克風開始說話</b><br><button class="link" data-act="dictHelp">沒反應？改用鍵盤上的麥克風</button></div></div>
  <textarea id="etext" placeholder="今天發生了什麼事？可以直接說，也可以打字。">${esc(e.text || '')}</textarea>
  <label class="f">心情</label>
  <div class="moods">${[5, 4, 3, 2, 1].map(m => `<button data-act="mood" data-m="${m}" class="${e.mood === m ? 'on' : ''}">${ART.cubistCat(m, 52)}${ART.MOODS[m].name}</button>`).join('')}</div>
  <label class="f">標籤</label>
  <div class="chips">${tags.map(t => `<button class="chip ${(e.tags || []).includes(t) ? 'on' : ''}" data-act="tag" data-t="${esc(t)}">${esc(t)}</button>`).join('')}<button class="chip add" data-act="newTag">＋新標籤</button></div>
  <label class="f">照片、影片、錄音</label>
  <div class="row wrap"><button class="btn sm" data-act="addPhoto">${I('photo')}照片</button><button class="btn sm" data-act="addVideo">${I('video')}影片</button><button class="btn sm" data-act="recToggle" id="recBtn">${I('rec')}${Rec.mr ? '停止錄音' : '錄音'}</button></div>
  <div id="recBar" class="recbar ${Rec.mr ? '' : 'hide'}">● 錄音中 <span id="recTime">00:00</span><span class="spacer"></span><button class="btn sm" data-act="recToggle">停止</button></div>
  <div class="media-grid" id="mediaGrid">${mediaGridHTML(e)}</div>
  <button class="btn primary block" data-act="save" style="margin-top:16px">儲存這篇日記</button>
  ${d.isNew ? '' : `<button class="btn ghost block" data-act="delEntry" data-id="${e.id}" style="margin-top:10px">${I('trash')}刪除這篇</button>`}`;
};
function placeBoxHTML(e) {
  const isT = e.date === ymd(new Date()); const hd = `<div style="font-weight:700;margin-bottom:4px">${isT ? '今天的天氣與地點' : '那天的天氣與地點'}</div>`;
  if (S.draft && S.draft.locating) return hd + '<span class="muted">正在找你的位置和天氣…</span>';
  const p = e.place, w = e.weather;
  if (!p) return hd + `<div class="row wrap"><button class="btn sm" data-act="locHere">${I('pin')}用現在的位置</button><button class="btn sm" data-act="locPick">${I('map')}在地圖上選</button></div><div class="small muted" style="margin-top:6px">會一起記下那天的天氣。</div>`;
  return hd + `<div class="meta" style="font-size:16px">${w ? `<span>${ART.weatherIcon(w.code)} <b>${wxText(w)}</b></span>` : '<span class="muted">（查不到天氣）</span>'}<span>${I('pin')} <b>${esc(p.name || '未命名地點')}</b></span>${p.lat != null ? `<a href="${gmaps(p)}" target="_blank" rel="noopener">Google 地圖</a>` : ''}</div>
  <label class="f small">地點名稱（可以自己改）</label><input type="text" id="pname" value="${esc(p.name || '')}" placeholder="例如：淡水漁人碼頭">
  <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="locPick">換地點</button><span class="spacer"></span><button class="btn sm ghost" data-act="locClear">移除地點</button></div>`;
}
function mediaGridHTML(e) {
  return (e.media || []).map(m => `<div class="m">${m.type === 'photo' ? `<img data-mid="${m.id}" alt="">` : m.type === 'video' ? `<span>影片<br>${sizeTxt(m.size)}</span>` : `<span>錄音<br>${sizeTxt(m.size)}</span>`}<button class="x" data-act="rmMedia" data-mid="${m.id}" aria-label="移除">×</button></div>`).join('');
}
A.after_edit = () => {
  const d = S.draft; if (!d) return; const e = d.e;
  const ta = $('#etext'); ta.addEventListener('input', () => { e.text = ta.value; d.dirty = true; });
  const de = $('#edate'); if (de) de.addEventListener('change', async () => { if (!de.value) return; e.date = de.value; d.dirty = true; if (e.place && e.place.lat != null) { e.weather = await getWeather(e.place.lat, e.place.lng, e.date); } refreshPlace(); });
  const ti = $('#etime'); if (ti) ti.addEventListener('change', () => { e.time = ti.value; d.dirty = true; });
  bindPname();
  if (d.isNew && !d.autoDone && !e.range && S.settings.autoplace && e.date === ymd(new Date())) { d.autoDone = true; locate(false); }
};
function bindPname() { const pn = $('#pname'); if (pn) pn.addEventListener('input', () => { if (S.draft && S.draft.e.place) { S.draft.e.place.name = pn.value; S.draft.dirty = true; } }); }
function refreshPlace() { const b = $('#placeBox'); if (b && S.draft) { b.innerHTML = placeBoxHTML(S.draft.e); bindPname(); } }
async function setPlace(lat, lng, name) {
  const d = S.draft; if (!d) return; d.locating = true; refreshPlace();
  const [nm, wx] = await Promise.all([name != null ? Promise.resolve(name) : placeName(lat, lng), getWeather(lat, lng, d.e.date)]);
  if (S.draft !== d) return;
  d.locating = false; d.e.place = {lat, lng, name: nm || ''}; if (wx) d.e.weather = wx; d.dirty = true; refreshPlace();
}
async function locate(loud) {
  const d = S.draft; if (!d) return; d.locating = true; refreshPlace();
  try { const p = await getPos(); d.locating = false; await setPlace(p.lat, p.lng); }
  catch (e) { d.locating = false; refreshPlace(); if (loud) toast(e && e.code === 1 ? '沒有允許取得位置，可以在地圖上選' : '找不到位置，可以在地圖上選'); }
}
function pickOnMap() {
  const d = S.draft; const cur = d && d.e.place;
  const m = modal(`<h2>在地圖上點一下選地點</h2><div class="mapbox sm" id="pickMap"></div><div class="row"><button class="btn sm ghost" data-x="here">${I('pin')}跳到我的位置</button><span class="spacer"></span><button class="btn sm ghost" data-x="no">取消</button><button class="btn sm yellow" data-x="ok">用這個地點</button></div>`);
  let pt = cur && cur.lat != null ? [cur.lat, cur.lng] : null;
  const map = L.map('pickMap', {zoomControl: true}).setView(pt || [23.7, 121], pt ? 15 : 7);
  tiles().addTo(map); let mk = pt ? L.marker(pt, {icon: pawIcon('#e0453a')}).addTo(map) : null;
  map.on('click', ev => { pt = [+ev.latlng.lat.toFixed(5), +ev.latlng.lng.toFixed(5)]; if (mk) mk.setLatLng(pt); else mk = L.marker(pt, {icon: pawIcon('#e0453a')}).addTo(map); });
  m.parentNode._onclose = () => map.remove();
  m.addEventListener('click', async e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'here') { try { const p = await getPos(); map.setView([p.lat, p.lng], 16); } catch (er) { toast('取不到目前位置'); } return; }
    closeModal(); if (b.dataset.x === 'ok' && pt) setPlace(pt[0], pt[1]);
  });
}
function tiles() { return L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {maxZoom: 19, subdomains: 'abcd', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'}); }
function pawIcon(c) { return L.divIcon({className: 'paw-marker', html: `<div style="width:34px;height:34px;background:#fffdf8;border:2px solid #5b5552;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center"><div style="transform:rotate(45deg);width:22px;height:22px">${ART.paw(c)}</div></div>`, iconSize: [34, 34], iconAnchor: [4, 34], popupAnchor: [14, -30]}); }
function pickFiles(accept, multiple) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple; i.style.display = 'none'; document.body.appendChild(i); i.addEventListener('change', () => { res(Array.from(i.files || [])); i.remove(); }); i.click(); });
}
async function addFiles(type) {
  const d = S.draft; if (!d) return;
  const files = await pickFiles(type === 'photo' ? 'image/*' : 'video/*', type === 'photo');
  for (const f of files) {
    if (type === 'video' && f.size > 60 * 1048576 && !await ask('影片很大', `這段影片有 ${sizeTxt(f.size)}，會佔用手機不少空間，同步也會比較久。還是要加入嗎？`, '加入')) continue;
    toast(type === 'photo' ? '加入照片中…' : '加入影片中…', 1500);
    const blob = type === 'photo' ? await shrinkImage(f) : f;
    const m = await addMedia(blob, type); d.newMedia.push(m.id); d.e.media = (d.e.media || []).concat(m); d.dirty = true;
  }
  const g = $('#mediaGrid'); if (g) { g.innerHTML = mediaGridHTML(d.e); fillThumbs(); }
}
async function saveDraft() {
  const d = S.draft; if (!d) return; Dict.stop();
  if (Rec.mr) { toast('請先停止錄音'); return; }
  const e = d.e; const ta = $('#etext'); if (ta) e.text = ta.value;
  if (!e.text.trim() && !(e.media || []).length) { toast('寫一點字或放張照片再儲存吧'); return; }
  for (const id of d.removed) { await DB.del('media', id); dropURL(id); }
  if (!e.created) e.created = Date.now();
  await saveEntry(e); S.draft = null;
  toast('已儲存'); S.stack.pop();
  const top = S.stack[S.stack.length - 1];
  if (!top || top.v !== 'entry') S.stack.push({v: 'entry', p: e.id});
  render();
}

/* 搜尋 */
const STOP = new Set('我們 你們 他們 她們 自己 一個 一些 什麼 這個 那個 這樣 那樣 因為 所以 但是 可是 然後 還是 就是 不是 沒有 已經 可以 覺得 今天 現在 時候 一下 一直 還有 而且 如果 雖然 這些 那些 這裡 那裡 怎麼 為什麼 真的 非常 比較 其實 大家 一起 一點 有點 東西 事情 知道 應該 可能 需要 開始 出來 起來 下來 過來 之後 之前 以後 以前 一樣 很多 好像 還要 而已 這麼 那麼 只是 不會 不要 也是 都是 就會 會是 這次 今年 明天 昨天 他的 我的 你的 她的 一天 還是 時間 感覺 這種 那種 有些 那天 這天 這是 那是 每次 一次 剛剛 終於 然而 並且 或是 或者 覺得很 三個 兩個 很多 有點 一定 the and for are was with that this you have but not'.split(' '));
function words(text) {
  const out = [];
  if (window.Intl && Intl.Segmenter) {
    const seg = new Intl.Segmenter('zh-TW', {granularity: 'word'});
    for (const w of seg.segment(text)) { if (!w.isWordLike) continue; const t = w.segment.toLowerCase(); if (/^\d+$/.test(t)) continue; if (/[\u4e00-\u9fff]/.test(t) ? t.length < 2 : t.length < 3) continue; if (STOP.has(t)) continue; out.push(t); }
  } else {
    const cjk = text.match(/[\u4e00-\u9fff]+/g) || []; cjk.forEach(r => { for (let i = 0; i < r.length - 1; i++) { const t = r.slice(i, i + 2); if (!STOP.has(t)) out.push(t); } });
  }
  return out;
}
function countIn(text, k) { if (!k) return 0; const t = (text || '').toLowerCase(); let n = 0, i = 0; while ((i = t.indexOf(k, i)) >= 0) { n++; i += k.length; } return n; }
function places() { return Array.from(new Set(list().filter(e => e.place && e.place.name).map(e => e.place.name))).sort(); }
V.search = () => {
  const q = S.q = Object.assign({text: '', tag: '', mood: 0, from: '', to: '', place: '', more: false}, S.q || {});
  const pl = places();
  return `<div class="top"><h1>搜尋日記</h1><button class="btn sm ghost" data-act="go" data-v="words">常用詞統計</button></div>
  <input type="search" id="sq" placeholder="輸入關鍵字（說過的話也找得到）" value="${esc(q.text)}">
  <div class="chips">${allTags().map(t => `<button class="chip ${q.tag === t ? 'on' : ''}" data-act="sTag" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <div class="moods" style="margin:6px 0">${[5, 4, 3, 2, 1].map(m => `<button data-act="sMood" data-m="${m}" class="${q.mood === m ? 'on' : ''}">${ART.cubistCat(m, 40)}${ART.MOODS[m].name}</button>`).join('')}</div>
  <button class="link" data-act="sMore">${q.more ? '收起' : '更多篩選：地點、日期區間'}</button>
  <div class="${q.more ? '' : 'hide'}" id="sMoreBox">
    <label class="f small">地點</label><select id="splace"><option value="">全部地點</option>${pl.map(x => `<option ${q.place === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
    <label class="f small">日期區間</label><div class="row"><input type="date" id="sfrom" value="${q.from}"><span>到</span><input type="date" id="sto" value="${q.to}"></div>
    <button class="btn sm ghost" data-act="sClear" style="margin-top:8px">清除所有篩選</button>
  </div>
  <div id="sres"></div>`;
};
A.after_search = () => {
  const i = $('#sq'); i.addEventListener('input', () => { S.q.text = i.value; doSearch(); });
  $('#splace').addEventListener('change', e => { S.q.place = e.target.value; doSearch(); });
  $('#sfrom').addEventListener('change', e => { S.q.from = e.target.value; doSearch(); });
  $('#sto').addEventListener('change', e => { S.q.to = e.target.value; doSearch(); });
  doSearch();
};
function doSearch() {
  const q = S.q; const t = (q.text || '').trim().toLowerCase();
  let r = list();
  if (q.tag) r = r.filter(e => (e.tags || []).includes(q.tag));
  if (q.mood) r = r.filter(e => e.mood === q.mood);
  if (q.place) r = r.filter(e => e.place && e.place.name === q.place);
  if (q.from) r = r.filter(e => e.date >= q.from);
  if (q.to) r = r.filter(e => e.date <= q.to);
  if (t) r = r.filter(e => (e.text || '').toLowerCase().includes(t) || (e.place && (e.place.name || '').toLowerCase().includes(t)) || (e.tags || []).some(x => x.toLowerCase().includes(t)));
  const box = $('#sres'); if (!box) return;
  if (!t && !q.tag && !q.mood && !q.place && !q.from && !q.to) { box.innerHTML = `<p class="muted small">共有 ${S.entries.size} 篇日記。輸入關鍵字，或點標籤、心情來篩選。</p>`; return; }
  let stat = '';
  if (t) {
    const total = r.reduce((a, e) => a + countIn(e.text, t), 0); const inText = r.filter(e => countIn(e.text, t)).length;
    const byM = {}; r.forEach(e => { const c = countIn(e.text, t); if (c) byM[e.date.slice(0, 7)] = (byM[e.date.slice(0, 7)] || 0) + c; });
    const ms = Object.keys(byM).sort(); let bars = '';
    if (ms.length) {
      const start = parseD(ms[0] + '-01'), end = parseD(ms[ms.length - 1] + '-01'); const all = [];
      for (let d = new Date(start); d <= end && all.length < 36; d.setMonth(d.getMonth() + 1)) all.push(d.getFullYear() + '-' + pad(d.getMonth() + 1));
      const mx = Math.max(...all.map(k => byM[k] || 0));
      bars = `<div style="display:flex;gap:3px;align-items:flex-end;height:80px;margin-top:8px">${all.map(k => `<i title="${k}：${byM[k] || 0}" style="flex:1;display:block;min-height:3px;height:${Math.round((byM[k] || 0) / mx * 74) + 3}px;background:${byM[k] ? '#e0453a' : '#e6dcd2'};border-radius:3px 3px 0 0"></i>`).join('')}</div><div class="row small muted"><span>${all[0].replace('-', '/')}</span><span class="spacer"></span><span>${all[all.length - 1].replace('-', '/')}</span></div>`;
    }
    stat = `<div class="card"><b>「${esc(q.text.trim())}」出現 ${total} 次</b>，在 ${inText} 篇日記的內文裡。${ms.length > 1 ? '<div class="small muted">每個月出現的次數：</div>' + bars : ''}</div>`;
  }
  box.innerHTML = stat + `<p class="muted small">找到 ${r.length} 篇</p>` + r.slice(0, 200).map(entryLi).join('');
  if (t) $$('.tx, .when', box).forEach(el => { el.innerHTML = el.innerHTML.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), s2 => `<mark class="hl">${s2}</mark>`); });
  fillThumbs();
}
V.words = () => {
  const w = S.wq = S.wq || {p: 90};
  const today = ymd(new Date()); let from = '';
  if (w.p > 0) { const d = parseD(today); d.setDate(d.getDate() - w.p + 1); from = ymd(d); } else if (w.p === -1) from = today.slice(0, 4) + '-01-01';
  const es = list().filter(e => !from || e.date >= from);
  const cnt = new Map(); const docs = new Map();
  es.forEach(e => { const seen = new Set(); words(e.text || '').forEach(x => { cnt.set(x, (cnt.get(x) || 0) + 1); seen.add(x); }); seen.forEach(x => docs.set(x, (docs.get(x) || 0) + 1)); });
  const top = Array.from(cnt.entries()).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 40);
  const mx = top.length ? top[0][1] : 1;
  const cloud = top.slice(0, 24).map(([x, n], i) => `<button data-act="wordGo" data-w="${esc(x)}" style="border:0;background:none;padding:2px 6px;font-weight:700;font-size:${Math.round(15 + n / mx * 20)}px;color:${['#e0453a', '#2f5d9e', '#d9a441', '#8a9a5b', '#d77a7a', '#5b5552'][i % 6]}">${esc(x)}</button>`).join('');
  return `${topBar('常用詞統計')}
  <div class="seg">${[[30, '30 天'], [90, '3 個月'], [-1, '今年'], [0, '全部']].map(([v, l]) => `<button data-act="wRange" data-v="${v}" class="${w.p === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <p class="small muted">在 ${es.length} 篇日記裡，最常出現的詞（已去掉「我們、因為、覺得」這類常用字）。全部在你的手機上計算。點一個詞可以看它出現在哪些日記。</p>
  ${top.length ? `<div class="card center" style="line-height:2.1">${cloud}</div>
  <div class="card">${top.map(([x, n]) => `<button class="row" data-act="wordGo" data-w="${esc(x)}" style="width:100%;border:0;background:none;padding:5px 0;text-align:left"><span style="width:88px;font-weight:600">${esc(x)}</span><span style="flex:1;height:12px;background:linear-gradient(90deg,#e0453a ${n / mx * 100}%,#efe6dc 0);border-radius:6px"></span><span class="small" style="width:96px;text-align:right">${n} 次・${docs.get(x)} 篇</span></button>`).join('')}</div>` : '<div class="empty">日記再多寫幾篇，這裡就會出現你最常寫的詞。</div>'}`;
};
/* 足跡地圖 */
V.map = () => {
  const pl = list().filter(e => e.place && e.place.lat != null);
  const g = new Map(); pl.forEach(e => { const k = e.place.name || `${e.place.lat.toFixed(3)},${e.place.lng.toFixed(3)}`; if (!g.has(k)) g.set(k, []); g.get(k).push(e); });
  const places = Array.from(g.entries()).sort((a, b) => b[1].length - a[1].length);
  return `<h1>我的足跡</h1><p class="small muted">記過地點的日記都在這裡，共 ${places.length} 個地方。點小腳印看日記，或用 Google 地圖打開。</p>
  <div id="map"></div>
  ${places.length ? `<h2>去過的地方</h2>${places.map(([k, es]) => `<div class="place-li"><button class="link" style="color:inherit;text-decoration:none;text-align:left" data-act="flyTo" data-lat="${es[0].place.lat}" data-lng="${es[0].place.lng}">${I('pin')} ${esc(k)}</button><span class="muted small">${es.length} 次・${fmtShort(es[0].date)}</span></div>`).join('')}` : '<div class="empty">還沒有記過地點。寫日記時按「用現在的位置」就會出現在這裡。</div>'}`;
};
A.after_map = () => {
  if (!window.L) { $('#map').innerHTML = '<p class="center muted">地圖需要網路才能顯示。</p>'; return; }
  const map = L.map('map'); S.map = map; tiles().addTo(map);
  const pts = [];
  list().filter(e => e.place && e.place.lat != null).forEach(e => {
    const ll = [e.place.lat, e.place.lng]; pts.push(ll);
    L.marker(ll, {icon: pawIcon(e.mood ? ART.MOODS[e.mood].a : '#e0453a')}).addTo(map).bindPopup(`<b>${fmtD(e.date)}</b><br>${esc(e.place.name || '')}<br><span style="color:#777">${esc((e.text || '').slice(0, 60))}</span><br><button class="btn sm" data-act="open" data-id="${e.id}" style="margin-top:6px">看日記</button> <a class="btn sm" href="${gmaps(e.place)}" target="_blank" rel="noopener" style="margin-top:6px">Google 地圖</a>`);
  });
  if (pts.length) map.fitBounds(pts, {padding: [36, 36], maxZoom: 14}); else map.setView([23.7, 121], 7);
};

/* 心情（畢卡索風） */
V.mood = () => {
  const rng = S.moodRange || 30; const t = parseD(ymd(new Date()));
  const from = new Date(t); from.setDate(from.getDate() - rng + 1); const fs = ymd(from);
  const es = list().filter(e => e.mood && e.date >= fs);
  const cnt = [0, 0, 0, 0, 0, 0]; es.forEach(e => cnt[e.mood]++);
  const max = Math.max(1, ...cnt); const avg = es.length ? es.reduce((a, e) => a + e.mood, 0) / es.length : 0;
  const face = avg ? Math.round(avg) : 3;
  const tagAvg = {}; es.forEach(e => (e.tags || []).forEach(x => { (tagAvg[x] = tagAvg[x] || []).push(e.mood); }));
  const tagRows = Object.entries(tagAvg).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const wd = [0, 1, 2, 3, 4, 5, 6].map(i => { const v = es.filter(e => parseD(e.date).getDay() === i).map(e => e.mood); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; });
  return `${ART.cubistBanner()}
  <h1>心情變化</h1>
  <div class="seg">${[[30, '30 天'], [90, '3 個月'], [365, '一年']].map(([v, l]) => `<button data-act="mRange" data-v="${v}" class="${rng === v ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="pcard"><div class="row">${ART.cubistCat(face, 92)}<div><b style="font-size:20px">${es.length ? '平均心情：' + ART.MOODS[face].name : '還沒有心情紀錄'}</b><div class="small">這段時間有 ${es.length} 篇日記記了心情${avg ? `（平均 ${avg.toFixed(1)} 分，滿分 5 分）` : ''}。</div></div></div></div>
  <div class="pcard alt"><h2 style="margin-top:0">心情分布</h2><div class="mood-dist">${[5, 4, 3, 2, 1].map(m => `<div><div class="bar"><i style="height:${Math.round(cnt[m] / max * 66) + 3}px;background:${ART.MOODS[m].a}"></i></div>${ART.cubistCat(m, 40)}<div>${ART.MOODS[m].name}<br><b>${cnt[m]}</b></div></div>`).join('')}</div></div>
  <div class="pcard blue"><h2 style="margin-top:0">心情走勢</h2>${moodChart(es, from, t, rng)}</div>
  ${tagRows.length ? `<div class="pcard"><h2 style="margin-top:0">做什麼事時比較開心</h2>${tagRows.map(([k, a, n]) => `<div class="row" style="margin:6px 0"><span style="width:76px">${esc(k)}</span><span style="flex:1;height:16px;border:2px solid #1c1c1c;background:linear-gradient(90deg,${ART.MOODS[Math.round(a)].a} ${a / 5 * 100}%,transparent 0)"></span><span class="small">${a.toFixed(1)}（${n} 篇）</span></div>`).join('')}</div>` : ''}
  ${es.length >= 5 ? `<div class="pcard alt"><h2 style="margin-top:0">星期幾的心情</h2><div class="months" style="grid-template-columns:repeat(7,1fr);height:90px">${wd.map(v => `<i style="height:${v ? Math.round(v / 5 * 84) : 3}px;background:${v ? ART.MOODS[Math.round(v)].a : '#ccc'}"></i>`).join('')}</div><div class="months-l" style="grid-template-columns:repeat(7,1fr);font-size:13px">${WD.map(w => `<span>${w}</span>`).join('')}</div></div>` : ''}
  <p class="small" style="color:#555">心情只是自己的紀錄，不是診斷。如果低落的日子很多，找信任的人聊聊或尋求專業協助都很好。</p>`;
};
function moodChart(es, from, to, rng) {
  if (!es.length) return '<p class="small">寫日記時點一個貓臉記下心情，這裡就會畫出走勢。</p>';
  const W = 340, H = 170, L0 = 26, B = 22; const span = Math.max(1, (to - from) / 864e5);
  let pts;
  if (rng <= 90) {
    const byD = {}; es.forEach(e => { (byD[e.date] = byD[e.date] || []).push(e.mood); });
    pts = Object.keys(byD).sort().map(d => [(parseD(d) - from) / 864e5, byD[d].reduce((a, b) => a + b, 0) / byD[d].length]);
  } else {
    const byM = {}; es.forEach(e => { const k = e.date.slice(0, 7); (byM[k] = byM[k] || []).push(e.mood); });
    pts = Object.keys(byM).sort().map(k => [(parseD(k + '-15') - from) / 864e5, byM[k].reduce((a, b) => a + b, 0) / byM[k].length]);
  }
  const X = x => L0 + Math.max(0, Math.min(1, x / span)) * (W - L0 - 8), Y = v => 8 + (5 - v) / 4 * (H - B - 16);
  const grid = [1, 2, 3, 4, 5].map(v => `<line x1="${L0}" x2="${W - 4}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1c1c1c" stroke-opacity=".15" stroke-width="1"/><text x="2" y="${Y(v) + 4}" font-size="11" fill="#333">${v}</text>`).join('');
  const line = pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const dotsS = pts.map(p => { const m = Math.round(p[1]); return `<rect x="${X(p[0]) - 5}" y="${Y(p[1]) - 5}" width="10" height="10" transform="rotate(45 ${X(p[0])} ${Y(p[1])})" fill="${ART.MOODS[m].a}" stroke="#1c1c1c" stroke-width="1.6"/>`; }).join('');
  const lab = `<text x="${L0}" y="${H - 4}" font-size="11" fill="#333">${fmtShort(ymd(from))}</text><text x="${W - 4}" y="${H - 4}" font-size="11" fill="#333" text-anchor="end">今天</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">${grid}<polyline points="${line}" fill="none" stroke="#1c1c1c" stroke-width="3" stroke-linejoin="bevel"/>${dotsS}${lab}</svg><p class="small" style="margin:4px 0 0">5 是超開心，1 是難過。${rng > 90 ? '一年的圖是每個月的平均。' : ''}</p>`;
}

/* 更多 */
V.more = () => `<h1>更多</h1>
  <div class="card" style="padding:4px 10px">
  ${[['review', 'book', '年度與月度回顧'], ['ai', 'edit', 'AI 回顧與心情記錄'], ['words', 'search', '常用詞統計'], ['notion', 'book', '匯出到 Notion'], ['backup', 'cloud', '備份與還原'], ['sync', 'cloud', 'Google 雲端硬碟同步'], ['settings', 'lock', '密碼、Face ID 與設定'], ['guide', 'book', '使用說明'], ['privacy', 'lock', '隱私說明：我們看不到你的日記'], ['disc', 'book', '免責聲明']].map(([v, ic, l]) => `<button class="list-btn" data-act="go" data-v="${v}">${I(ic)}${l}<svg class="chev" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3"><path d="M15 8l12 12-12 12"/></svg></button>`).join('')}
  </div>
  <div class="center" style="margin-top:20px">${ART.sleepy()}</div>
  <p class="center small muted">口說日記 版本 ${VER}</p>`;

/* 回顧（畢卡索風） */
function periodEntries(y, m) { return list().filter(e => e.kind !== 'note' && e.date.slice(0, 4) === String(y) && (!m || +e.date.slice(5, 7) === m)).reverse(); }
function longestStreak(dates) { const s = Array.from(new Set(dates)).sort(); let best = 0, cur = 0, prev = null; for (const d of s) { if (prev && (parseD(d) - parseD(prev)) / 864e5 === 1) cur++; else cur = 1; best = Math.max(best, cur); prev = d; } return best; }
V.review = () => {
  const now = new Date(); const r = S.rev || {y: now.getFullYear(), m: 0}; S.rev = r;
  const years = Array.from(new Set(list().map(e => +e.date.slice(0, 4)).concat([now.getFullYear()]))).sort((a, b) => b - a);
  const es = periodEntries(r.y, r.m);
  const chars = es.reduce((a, e) => a + (e.text || '').replace(/\s/g, '').length, 0);
  const places = new Set(es.filter(e => e.place && e.place.name).map(e => e.place.name));
  const photos = es.reduce((a, e) => a + (e.media || []).filter(m => m.type === 'photo').length, 0);
  const tagc = {}; es.forEach(e => (e.tags || []).forEach(t => { tagc[t] = (tagc[t] || 0) + 1; }));
  const topTags = Object.entries(tagc).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const months = Array.from({length: 12}, (_, i) => periodEntries(r.y, i + 1).length); const mx = Math.max(1, ...months);
  const happy = es.filter(e => e.mood === 5).slice(-3);
  const label = r.m ? `${r.y}年${r.m}月` : `${r.y}年`;
  return `${topBar('回顧')}${ART.cubistBanner()}
  <div class="row"><select id="ry">${years.map(y => `<option ${y === r.y ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="rm"><option value="0">整年</option>${Array.from({length: 12}, (_, i) => `<option value="${i + 1}" ${r.m === i + 1 ? 'selected' : ''}>${i + 1}月</option>`).join('')}</select></div>
  <h1 style="margin-top:12px">${label}的我</h1>
  <div class="stat-grid"><div class="stat">日記<b>${es.length}</b>篇</div><div class="stat">寫日記的日子<b>${new Set(es.map(e => e.date)).size}</b>天</div><div class="stat">總字數<b>${chars.toLocaleString()}</b>字</div><div class="stat">最長連續<b>${longestStreak(es.map(e => e.date))}</b>天</div><div class="stat">去過的地方<b>${places.size}</b>個</div><div class="stat">照片<b>${photos}</b>張</div></div>
  ${r.m ? '' : `<div class="pcard"><h2 style="margin-top:0">每個月寫了幾篇</h2><div class="months">${months.map((v, i) => `<i style="height:${Math.round(v / mx * 100) + 4}px;background:${['#2f5d9e', '#d9a441', '#d77a7a', '#8a9a5b'][i % 4]}" title="${v}"></i>`).join('')}</div><div class="months-l">${months.map((_, i) => `<span>${i + 1}</span>`).join('')}</div></div>`}
  ${topTags.length ? `<div class="pcard alt"><h2 style="margin-top:0">最常寫的主題</h2><div class="chips">${topTags.map(([t, n]) => `<span class="chip">${esc(t)} ${n}</span>`).join('')}</div></div>` : ''}
  ${places.size ? `<div class="pcard blue"><h2 style="margin-top:0">去過的地方</h2><p>${Array.from(places).slice(0, 30).map(esc).join('、')}</p></div>` : ''}
  ${happy.length ? `<div class="pcard"><h2 style="margin-top:0">超開心的日子</h2>${happy.map(entryLi).join('')}</div>` : ''}
  <div class="pcard alt"><h2 style="margin-top:0">把這段日子交給 AI 寫回顧</h2><p class="small">按一下，App 會把${label}的日記整理好、加上提示詞，讓你貼到自己常用的 AI（例如 ChatGPT、Claude、Gemini）。AI 寫好後可以貼回來存成一篇回顧。</p>
  <button class="btn block yellow" data-act="aiReview">${I('edit')}整理${label}給 AI</button>
  <button class="btn block" data-act="printPdf" style="margin-top:10px">${I('book')}匯出${label}成 PDF</button>
  <button class="btn block" data-act="go" data-v="notion" style="margin-top:10px">${I('book')}匯出到 Notion</button></div>`;
};
A.after_review = () => { $('#ry').addEventListener('change', e => { S.rev.y = +e.target.value; render(); }); $('#rm').addEventListener('change', e => { S.rev.m = +e.target.value; render(); }); };

/* AI 協助（不呼叫任何付費 API：整理文字給使用者自己的 AI） */
function entryPlain(e) {
  const bits = [`${fmtD(e.date)} ${e.time || ''}`.trim()];
  if (e.place && e.place.name) bits.push('地點：' + e.place.name);
  if (e.weather) bits.push('天氣：' + wxText(e.weather));
  if (e.mood) bits.push('心情：' + ART.MOODS[e.mood].name);
  if ((e.tags || []).length) bits.push('標籤：' + e.tags.join('、'));
  return bits.join('｜') + '\n' + (e.text || '').trim();
}
function buildPrompt(kind, es, label) {
  const head = kind === 'mood'
    ? `請幫我把下面這幾天的日記，改寫成一篇「心情記錄」。請用繁體中文（台灣用語），以第一人稱「我」來寫，溫柔、真誠、不誇張：\n1. 先用兩三句話說說這幾天整體的心情。\n2. 依時間順序，寫出心情的起伏和讓我有感覺的事。\n3. 最後寫一兩句給自己的溫暖提醒。\n請只根據日記內容，不要編造沒有發生的事，長度約 300 到 500 字。`
    : `請當我的日記回顧小幫手。下面是我${label}的日記，共 ${es.length} 篇。請用溫暖、具體的繁體中文（台灣用語）幫我：\n1. 寫一段 300 到 500 字的回顧，說說這段時間我做了什麼、去了哪裡、心情怎麼變化。\n2. 列出 3 到 5 個值得記住的時刻。\n3. 從日記裡看出我在意的人和事。\n4. 給我一句溫柔的鼓勵。\n請只根據日記內容，不要編造。`;
  return head + '\n\n=====\n\n' + es.map(entryPlain).join('\n\n-----\n\n');
}
V.ai = () => {
  const p = S.aiJob;
  if (!p) return `${topBar('AI 回顧與心情記錄')}
  <div class="card"><h3 style="margin-top:0">把幾天的日記改寫成心情記錄</h3><p class="small">回到首頁，按月曆下面的「選幾天給 AI」，在月曆上點選日子，再按「下一步」。</p><button class="btn block yellow" data-act="selStartHome">去月曆選日子</button></div>
  <div class="card"><h3 style="margin-top:0">月度、年度回顧</h3><p class="small">到「回顧」選好年份和月份，按「整理給 AI」。</p><button class="btn block" data-act="go" data-v="review">打開回顧</button></div>
  ${aiNote()}`;
  return `${topBar(p.kind === 'mood' ? '改寫成心情記錄' : 'AI 回顧')}
  <p>${p.kind === 'mood' ? `已選 ${p.dates.length} 天：${p.dates.map(fmtShort).join('、')}` : `${esc(p.label)}，共 ${p.count} 篇日記`}</p>
  <div class="card"><b>第 1 步：複製給你的 AI</b><p class="small">App 已經把日記整理好、加上提示詞。按下面的按鈕，再到你常用的 AI App 貼上送出。</p>
  <div class="row wrap"><button class="btn yellow" data-act="aiCopy">${I('edit')}複製</button>${navigator.share ? `<button class="btn" data-act="aiShare">分享到 AI App</button>` : ''}<button class="btn ghost sm" data-act="aiShow">看內容</button></div>
  <textarea id="aiText" class="hide" readonly style="min-height:160px;margin-top:8px">${esc(p.text)}</textarea></div>
  <div class="card"><b>第 2 步：把 AI 的回覆貼回來</b><textarea id="aiBack" placeholder="把 AI 寫好的內容貼在這裡" style="min-height:180px;margin-top:8px"></textarea>
  <button class="btn primary block" data-act="aiSave" style="margin-top:10px">存成${p.kind === 'mood' ? '心情記錄' : '一篇回顧'}</button></div>
  ${aiNote()}`;
};
const aiNote = () => `<div class="warn small">貼給 AI 的文字會離開這個 App、送到那家 AI 公司，由你自己決定要不要這樣做。這個 App 本身不會把日記傳給任何 AI。</div>`;
function aiStart(kind, es, label, dates) {
  if (!es.length) { toast('這段時間沒有日記'); return; }
  S.aiJob = {kind, label, count: es.length, dates: dates || [], text: buildPrompt(kind, es, label)};
  go('ai');
}
async function aiSave() {
  const j = S.aiJob; const t = ($('#aiBack').value || '').trim(); if (!t) { toast('請先貼上 AI 的回覆'); return; }
  const today = ymd(new Date());
  const e = {id: uid(), kind: 'note', noteType: j.kind === 'mood' ? '心情記錄' : '回顧', created: Date.now(), time: hm(new Date()), text: t, tags: [j.kind === 'mood' ? '心情記錄' : '回顧'], media: []};
  if (j.kind === 'mood') { e.range = j.dates.slice().sort(); e.date = e.range[e.range.length - 1]; }
  else { e.date = today; e.text = `【${j.label}回顧】\n` + t; }
  await saveEntry(e); S.aiJob = null; toast('已存好'); S.stack = [{v: 'home'}]; S.stack.push({v: 'entry', p: e.id}); render();
}

/* 匯出到 Notion：Markdown＋照片打包成 zip，使用者自己匯入 */
V.notion = () => {
  const now = new Date(); const n = S.notion || {y: now.getFullYear(), m: now.getMonth() + 1, photos: true}; S.notion = n;
  const years = Array.from(new Set(list().map(e => +e.date.slice(0, 4)).concat([now.getFullYear()]))).sort((a, b) => b - a);
  return `${topBar('匯出到 Notion')}
  <p>把選好的日記做成 Notion 可以直接匯入的檔案。檔案由你自己匯入，不經過任何人的伺服器。</p>
  <div class="row"><select id="ny"><option value="0">全部年份</option>${years.map(y => `<option ${y === n.y ? 'selected' : ''}>${y}</option>`).join('')}</select><select id="nm"><option value="0">整年</option>${Array.from({length: 12}, (_, i) => `<option value="${i + 1}" ${n.m === i + 1 ? 'selected' : ''}>${i + 1}月</option>`).join('')}</select></div>
  <label class="check"><input type="checkbox" id="nph" ${n.photos ? 'checked' : ''}><span>一起放入照片（影片和錄音不會放入）</span></label>
  <p class="small muted" id="ncount"></p>
  <button class="btn primary block" data-act="notionGo">${I('book')}做成匯入檔（.zip）</button>
  <div class="card soft small"><b>怎麼匯入 Notion</b><ol><li>按上面的按鈕，把 .zip 檔存到「檔案」或電腦。</li><li>打開 Notion，在左邊選單按「匯入」（Import）。</li><li>選「文字和 Markdown」（Text & Markdown），再選剛剛的 .zip 檔。</li><li>每一篇日記會變成一個 Notion 頁面，照片也在裡面。</li></ol>
  <p>注意：匯入 Notion 的日記是<b>沒有加密的一般文字</b>，之後由 Notion 保管。用電腦版 Notion 匯入最順。</p></div>`;
};
function notionSel() { const n = S.notion; return list().filter(e => (!n.y || e.date.slice(0, 4) === String(n.y)) && (!n.y || !n.m || +e.date.slice(5, 7) === n.m)).reverse(); }
A.after_notion = () => {
  const upd = () => { const c = $('#ncount'); if (c) c.textContent = `會匯出 ${notionSel().length} 篇日記。`; };
  $('#ny').addEventListener('change', e => { S.notion.y = +e.target.value; upd(); });
  $('#nm').addEventListener('change', e => { S.notion.m = +e.target.value; upd(); });
  $('#nph').addEventListener('change', e => { S.notion.photos = e.target.checked; });
  upd();
};
async function notionExport() {
  const es = notionSel(); if (!es.length) { toast('這段時間沒有日記'); return; }
  toast('製作中…', 4000);
  const files = []; const used = new Set();
  for (const e of es) {
    let base = `${e.date} ${(e.time || '').replace(':', '')} ${(e.text || '').split('\n')[0].replace(/[\\/:*?"<>|#\[\]]/g, '').slice(0, 18)}`.trim();
    while (used.has(base)) base += '_'; used.add(base);
    const title = (e.kind === 'note' ? (e.noteType || '心情記錄') + '：' : '') + `${fmtD(e.date)} ${e.time || ''}`.trim();
    let md = `# ${title}\n\n`;
    if (e.range) md += `- 期間：${fmtD(e.range[0])}～${fmtD(e.range[e.range.length - 1])}\n`;
    if (e.place && e.place.name) md += `- 地點：${e.place.name}${e.place.lat != null ? `（[Google 地圖](${gmaps(e.place)})）` : ''}\n`;
    if (e.weather) md += `- 天氣：${wxText(e.weather)}\n`;
    if (e.mood) md += `- 心情：${ART.MOODS[e.mood].name}\n`;
    if ((e.tags || []).length) md += `- 標籤：${e.tags.join('、')}\n`;
    md += `\n${(e.text || '').trim()}\n`;
    if (S.notion.photos) {
      let k = 0;
      for (const m of (e.media || []).filter(x => x.type === 'photo')) {
        const r = await DB.get('media', m.id); if (!r) continue;
        const ext = (r.mime || '').includes('png') ? 'png' : 'jpg'; const fn = `images/${base.replace(/\s+/g, '_')}_${++k}.${ext}`;
        files.push({name: fn, data: await decBytes(r.data)}); md += `\n![照片](${encodeURI(fn)})\n`;
      }
    }
    const nv = (e.media || []).filter(x => x.type !== 'photo').length; if (nv) md += `\n（這篇另有 ${nv} 個影片或錄音，沒有放進匯入檔。）\n`;
    files.push({name: base + '.md', data: te.encode(md)});
  }
  const n = S.notion; const nm = `口說日記_Notion_${n.y || '全部'}${n.y && n.m ? '-' + pad(n.m) : ''}.zip`;
  await saveFile(makeZip(files), nm);
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) {
  const parts = [], cen = []; let off = 0; const d = new Date();
  const dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  for (const f of files) {
    const nm = te.encode(f.name), c = crc32(f.data), len = f.data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true);
    lh.setUint32(14, c, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nm, f.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true);
    ch.setUint32(16, c, true); ch.setUint32(20, len, true); ch.setUint32(24, len, true); ch.setUint16(28, nm.length, true);
    ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + len;
  }
  const csize = cen.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], {type: 'application/zip'});
}

/* 列印成 PDF */
async function printPdf() {
  const r = S.rev; const es = periodEntries(r.y, r.m); if (!es.length) { toast('這段時間沒有日記'); return; }
  const label = r.m ? `${r.y}年${r.m}月` : `${r.y}年`;
  let h = `<div class="cover"><h1>${label}的日記</h1><p>共 ${es.length} 篇</p></div>`;
  for (const e of es) {
    const photos = []; for (const m of (e.media || []).filter(x => x.type === 'photo').slice(0, 4)) { const u = await mediaURL(m.id); if (u) photos.push(`<img src="${u}">`); }
    h += `<div class="pe"><div class="pd">${fmtD(e.date)} ${e.time || ''}</div><div class="pm">${[e.place && e.place.name, e.weather && wxText(e.weather), e.mood && '心情：' + ART.MOODS[e.mood].name, (e.tags || []).join('、')].filter(Boolean).map(esc).join('｜')}</div><div class="pt">${esc(e.text || '')}</div>${photos.join('')}</div>`;
  }
  let p = $('#print'); if (!p) { p = document.createElement('div'); p.id = 'print'; document.body.appendChild(p); }
  p.innerHTML = h;
  await Promise.all($$('#print img').map(i => i.complete ? 0 : new Promise(r2 => { i.onload = i.onerror = r2; })));
  toast(isIOS() ? '在列印畫面按右上角的分享，選「儲存到檔案」就是 PDF' : '在列印畫面選「另存為 PDF」', 4500);
  setTimeout(() => window.print(), 300);
}

/* 備份與還原 */
V.backup = () => `${topBar('備份與還原')}
  <div class="card"><h3 style="margin-top:0">備份到檔案</h3><p class="small">做一個<b>加密</b>的備份檔（.vdiary），存到「檔案」、電腦或隨身碟。要用這本日記的密碼或復原碼才能打開。</p>
  <label class="check"><input type="checkbox" id="bkMedia" checked><span>包含照片、影片和錄音（檔案會比較大）</span></label>
  <button class="btn yellow block" data-act="backupGo">${I('cloud')}建立備份檔</button></div>
  <div class="card"><h3 style="margin-top:0">從備份檔還原或合併</h3><p class="small">選一個備份檔，裡面的日記會<b>合併</b>到這台裝置，不會刪掉現有的日記。</p>
  <button class="btn block" data-act="restoreGo">選擇備份檔</button></div>
  <p class="small muted">提醒：手機遺失、壞掉或清除資料時，沒有備份的日記就找不回來了。建議每個月備份一次，或打開 Google 雲端硬碟同步。</p>`;
async function bundleOut(withMedia) {
  const entries = await DB.all('entries');
  const media = []; if (withMedia) for (const m of await DB.all('media')) media.push({id: m.id, updated: m.updated, mime: m.mime, size: m.size, data: b64(m.data)});
  return {app: 'voice-diary', kind: 'backup', v: 1, created: Date.now(), vault: S.vault, entries, media};
}
async function backupGo(withMedia) {
  toast('製作備份中…', 3000);
  const cb = $('#bkMedia'); const b = await bundleOut(withMedia != null ? withMedia : (cb ? cb.checked : true));
  const blob = new Blob([JSON.stringify(b)], {type: 'application/octet-stream'});
  const ok = await saveFile(blob, `口說日記備份_${ymd(new Date()).replace(/-/g, '')}.vdiary`);
  if (ok) { await DB.put('kv', Date.now(), 'lastBackup'); const r = $('#bkRemind'); if (r) r.innerHTML = ''; toast('備份檔已建立'); }
}
async function readBundleFile() {
  const [f] = await pickFiles('.vdiary,application/octet-stream,application/json', false); if (!f) return null;
  try { const j = JSON.parse(await f.text()); if (j.app !== 'voice-diary' || !j.vault) throw 0; return j; } catch (e) { toast('這不是口說日記的備份檔'); return null; }
}
/* 把別人（別本）的加密紀錄合併進來 */
async function mergeRecords(recs, mediaList, srcKey) {
  const same = !srcKey; let n = 0;
  const local = new Map((await DB.all('entries')).map(r => [r.id, r]));
  for (const r of recs) {
    const l = local.get(r.id); if (l && l.updated >= r.updated) continue;
    let rec = r;
    if (!same && !r.del) { try { rec = {id: r.id, updated: r.updated, del: 0, data: await encObj(await decObj(r.data, srcKey))}; } catch (e) { continue; } }
    await DB.put('entries', rec); n++;
  }
  const have = new Set(await DB.keys('media'));
  for (const m of mediaList || []) {
    if (have.has(m.id)) continue;
    let data = typeof m.data === 'string' ? ub64(m.data) : m.data;
    if (!same) { try { data = await encBytes(await decBytes(data, srcKey)); } catch (e) { continue; } }
    await DB.put('media', {id: m.id, updated: m.updated || Date.now(), mime: m.mime, size: m.size, data});
  }
  return n;
}
async function restoreGo() {
  const b = await readBundleFile(); if (!b) return;
  let srcKey = null;
  if (b.vault.id !== S.vault.id) {
    const s = await askPw('打開備份檔', '這個備份檔是另一本日記（或用不同的密碼建立）。請輸入當時的密碼。'); if (s == null) return;
    const raw = await secretToRaw(b.vault, s); if (!raw) { toast('密碼不對'); return; }
    srcKey = await importDEK(raw);
  }
  toast('合併中…', 3000);
  const n = await mergeRecords(b.entries || [], b.media || [], srcKey);
  await loadAll(); queueSync(); toast(`已合併 ${n} 篇`); render();
}

/* ---------------- Google 雲端硬碟同步（只用 drive.file 權限） ---------------- */
const GD_FOLDER = '口說日記（加密）';
function gdToken() { try { const t = JSON.parse(sessionStorage.getItem('gd_tok') || 'null'); return t && t.exp > Date.now() ? t.t : null; } catch (e) { return null; } }
function driveAuth() {
  if (!GOOGLE_CLIENT_ID) { toast('雲端同步還在設定中，請先用備份檔'); return; }
  const state = b64(rnd(12)).replace(/[^A-Za-z0-9]/g, ''); localStorage.setItem('gd_state', state);
  const p = new URLSearchParams({client_id: GOOGLE_CLIENT_ID, redirect_uri: location.origin + location.pathname, response_type: 'token', scope: 'https://www.googleapis.com/auth/drive.file', include_granted_scopes: 'true', state, prompt: 'select_account'});
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + p.toString();
}
function catchToken() {
  const h = location.hash; if (!h || (h.indexOf('access_token') < 0 && h.indexOf('error') < 0)) return;
  const q = new URLSearchParams(h.slice(1)); const st = localStorage.getItem('gd_state');
  if (q.get('access_token') && st && q.get('state') === st) {
    sessionStorage.setItem('gd_tok', JSON.stringify({t: q.get('access_token'), exp: Date.now() + (Math.max(300, +q.get('expires_in') || 3600) - 120) * 1000}));
    S.pendingSync = true;
  } else if (q.get('error')) S.gdErr = q.get('error');
  localStorage.removeItem('gd_state');
  history.replaceState(null, '', location.pathname + location.search);
}
async function gfetch(url, opt) {
  const t = gdToken(); if (!t) throw new Error('auth');
  opt = opt || {}; opt.headers = Object.assign({Authorization: 'Bearer ' + t}, opt.headers || {});
  const r = await fetch(url, opt);
  if (r.status === 401) { sessionStorage.removeItem('gd_tok'); throw new Error('auth'); }
  if (!r.ok) throw new Error('http ' + r.status);
  return r;
}
const GAPI = 'https://www.googleapis.com/drive/v3/files', GUP = 'https://www.googleapis.com/upload/drive/v3/files';
async function gdFolder(st) {
  if (st.folderId) { try { const j = await (await gfetch(`${GAPI}/${st.folderId}?fields=id,trashed`)).json(); if (!j.trashed) return st.folderId; } catch (e) { if (e.message === 'auth') throw e; } }
  const q = encodeURIComponent(`name='${GD_FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const j = await (await gfetch(`${GAPI}?q=${q}&fields=files(id)&spaces=drive`)).json();
  if (j.files && j.files.length) return j.files[0].id;
  const c = await (await gfetch(GAPI + '?fields=id', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name: GD_FOLDER, mimeType: 'application/vnd.google-apps.folder'})})).json();
  return c.id;
}
async function gdList(fid) {
  const out = []; let tok = '';
  do {
    const q = encodeURIComponent(`'${fid}' in parents and trashed=false`);
    const j = await (await gfetch(`${GAPI}?q=${q}&fields=nextPageToken,files(id,name,modifiedTime)&pageSize=1000${tok ? '&pageToken=' + tok : ''}`)).json();
    out.push(...(j.files || [])); tok = j.nextPageToken || '';
  } while (tok);
  return out;
}
async function gdUpload(fid, name, blob, existingId) {
  if (existingId) { await gfetch(`${GUP}/${existingId}?uploadType=media`, {method: 'PATCH', headers: {'Content-Type': blob.type || 'application/octet-stream'}, body: blob}); return existingId; }
  const boundary = 'vd' + uid();
  const meta = JSON.stringify({name, parents: [fid]});
  const body = new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`, blob, `\r\n--${boundary}--`]);
  const j = await (await gfetch(`${GUP}?uploadType=multipart&fields=id`, {method: 'POST', headers: {'Content-Type': `multipart/related; boundary=${boundary}`}, body})).json();
  return j.id;
}
const gdGet = async id => new Uint8Array(await (await gfetch(`${GAPI}/${id}?alt=media`)).arrayBuffer());
let syncT = null, syncing = false;
function queueSync() { if (!gdToken()) return; clearTimeout(syncT); syncT = setTimeout(() => driveSync(false), 4000); }
async function driveSync(loud) {
  if (syncing || !S.unlocked) return; if (!gdToken()) { if (loud) driveAuth(); return; }
  syncing = true; const st = await DB.get('kv', 'gd') || {};
  const say = m => { if (loud) toast(m, 3000); const el = $('#syncMsg'); if (el) el.textContent = m; };
  try {
    say('同步中…');
    const fid = await gdFolder(st); st.folderId = fid;
    const files = await gdList(fid); const byName = new Map(files.map(f => [f.name, f]));
    const vf = byName.get('vault.json');
    let remote = null; if (vf) { try { remote = JSON.parse(td.decode(await gdGet(vf.id))); } catch (e) { remote = null; } }
    if (remote && remote.vault && remote.vault.id !== S.vault.id) {
      const ok = await adoptRemote(remote); if (!ok) { say('沒有同步：雲端硬碟裡是另一本日記'); syncing = false; return; }
    }
    if (remote) {
      if (remote.vault && remote.vault.updated > S.vault.updated) { S.vault = remote.vault; await DB.put('kv', S.vault, 'vault'); }
      await mergeRecords(remote.entries || [], [], null); await loadAll();
    }
    const live = new Set(); for (const e of S.entries.values()) (e.media || []).forEach(m => live.add(m.id));
    const localM = new Set(await DB.keys('media'));
    let up = 0, down = 0;
    for (const id of live) {
      const nm = 'm_' + id + '.bin';
      if (localM.has(id) && !byName.has(nm)) { const r = await DB.get('media', id); await gdUpload(fid, nm, new Blob([JSON.stringify({mime: r.mime, size: r.size, updated: r.updated}), '\n', r.data], {type: 'application/octet-stream'})); up++; say(`上傳照片影片 ${up}…`); }
      else if (!localM.has(id) && byName.has(nm)) {
        const u8 = await gdGet(byName.get(nm).id); const nl = u8.indexOf(10);
        const meta = JSON.parse(td.decode(u8.subarray(0, nl)));
        await DB.put('media', {id, updated: meta.updated || Date.now(), mime: meta.mime, size: meta.size, data: u8.slice(nl + 1)}); down++; say(`下載照片影片 ${down}…`);
      }
    }
    for (const f of files) { const m = /^m_([0-9a-f]+)\.bin$/.exec(f.name); if (m && !live.has(m[1]) && Date.now() - Date.parse(f.modifiedTime) > 36e5) { try { await gfetch(`${GAPI}/${f.id}`, {method: 'DELETE'}); } catch (e) {} } }
    const out = {app: 'voice-diary', kind: 'sync', v: 1, updated: Date.now(), vault: S.vault, entries: await DB.all('entries')};
    st.vaultFileId = await gdUpload(fid, 'vault.json', new Blob([JSON.stringify(out)], {type: 'application/json'}), vf && vf.id);
    st.lastSync = Date.now(); st.on = true; await DB.put('kv', st, 'gd');
    say('已同步 ' + hm(new Date())); if (S.stack.length && ['home', 'search', 'map', 'sync'].includes(S.stack[S.stack.length - 1].v) && !S.draft) render();
  } catch (e) {
    say(e.message === 'auth' ? '和 Google 的連線過期了，請按「立即同步」重新連線' : '同步失敗，請稍後再試（' + e.message + '）');
  }
  syncing = false;
}
async function adoptRemote(remote) {
  const okGo = await ask('雲端上已經有一本日記', '你的 Google 雲端硬碟裡已經有另一本口說日記（可能是在別台裝置建立的）。<br><br>要把這台裝置的日記<b>併入雲端那本</b>嗎？之後這台裝置要改用<b>雲端那本的密碼</b>解鎖，Face ID 也要重新開啟。', '併入雲端那本');
  if (!okGo) return false;
  const s = await askPw('輸入雲端那本的密碼', '請輸入當初在別台裝置設定的密碼。'); if (s == null) return false;
  const raw = await secretToRaw(remote.vault, s); if (!raw) { toast('密碼不對'); return false; }
  const newKey = await importDEK(raw); const oldKey = S.key;
  for (const r of await DB.all('entries')) { if (r.del) continue; try { await DB.put('entries', {id: r.id, updated: r.updated, del: 0, data: await encObj(await decObj(r.data, oldKey), newKey)}); } catch (e) {} }
  for (const m of await DB.all('media')) { try { m.data = await encBytes(await decBytes(m.data, oldKey), newKey); await DB.put('media', m); } catch (e) {} }
  S.raw = raw; S.key = newKey; S.vault = remote.vault; await DB.put('kv', S.vault, 'vault'); await DB.del('kv', 'faceid');
  for (const u of S.urls.values()) URL.revokeObjectURL(u); S.urls.clear();
  return true;
}
V.sync = () => {
  const ready = !!GOOGLE_CLIENT_ID; const tok = gdToken(); const st = S.gdState || {};
  return `${topBar('Google 雲端硬碟同步')}
  <div class="promise"><b class="big">日記會存在「你自己的」Google 雲端硬碟</b>上傳前先在手機上加密，Google 和開發者都看不懂內容。App 只拿得到「它自己建立的檔案」的權限，看不到你雲端硬碟裡的其他東西。</div>
  ${ready ? `<div class="card"><p>${st.on ? `已開啟同步。上次同步：${st.lastSync ? new Date(st.lastSync).toLocaleString('zh-TW') : '—'}` : '還沒開啟。按下面的按鈕，用你的 Google 帳號登入，就會開始同步。'}</p>
  <p class="small" id="syncMsg">${tok ? '已連上 Google。' : (st.on ? '為了安全，和 Google 的連線每次打開 App 都要重新按一下。' : '')}</p>
  <button class="btn primary block" data-act="syncNow">${I('cloud')}${st.on ? '立即同步' : '連結我的 Google 雲端硬碟'}</button>
  ${st.on ? `<button class="btn ghost block" data-act="syncOff" style="margin-top:10px">停止同步（雲端的檔案會留著）</button>` : ''}</div>
  <div class="card soft small"><b>在別台手機或電腦上看同一本日記</b><ol><li>在那台裝置打開口說日記，第一頁選「從 Google 雲端硬碟還原」。</li><li>登入同一個 Google 帳號，輸入這本日記的密碼。</li></ol>雲端硬碟裡會有一個「${GD_FOLDER}」資料夾，請不要刪除或改動裡面的檔案。</div>`
  : `<div class="warn">雲端同步正在設定中，很快就會開放。在那之前，請用「備份與還原」把加密備份檔存到你自己的雲端硬碟或電腦。</div><button class="btn block" data-act="go" data-v="backup" style="margin-top:12px">去備份</button>`}`;
};
A.after_sync = async () => { S.gdState = await DB.get('kv', 'gd') || {}; const m = $('#syncMsg'); if (m && S.gdErr) { m.textContent = '沒有完成 Google 登入。'; S.gdErr = null; } };

/* 設定 */
V.settings = () => `${topBar('密碼、Face ID 與設定')}
  <div class="card"><h3 style="margin-top:0">Face ID／指紋解鎖</h3><p class="small" id="fidState">檢查中…</p><div id="fidBtns"></div></div>
  <div class="card"><h3 style="margin-top:0">首頁封面</h3><p class="small">共有 ${ART.SCENES.length} 張封面，有奈良美智式、梵谷式、畢卡索式、草間彌生式，以及極簡線條、昭和懷舊、清透電影感、未來科技等現代日系插畫風。預設每次打開都會從適合當地天氣和時間的封面裡隨機挑一張（下雨就是雨天的畫面，晚上就是夜晚的畫面）；在首頁點一下封面也可以換。</p><select id="coverSel"><option value="weather" ${S.settings.cover == null || S.settings.cover === 'weather' ? 'selected' : ''}>跟著天氣和時間隨機換（推薦）</option><option value="auto" ${S.settings.cover === 'auto' ? 'selected' : ''}>全部隨機換</option>${ART.SCENES.map((s, i) => `<option value="${i}" ${String(S.settings.cover) === String(i) ? 'selected' : ''}>固定用：${esc(s.name)}</option>`).join('')}</select></div>
  <div class="card"><h3 style="margin-top:0">離開多久自動上鎖</h3><select id="alock">${[[0, '馬上（離開超過 10 秒）'], [1, '1 分鐘'], [5, '5 分鐘'], [15, '15 分鐘'], [60, '1 小時']].map(([v, l]) => `<option value="${v}" ${S.settings.autolock === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="card"><label class="check" style="margin:0"><input type="checkbox" id="aplace" ${S.settings.autoplace ? 'checked' : ''}><span>寫今天的日記時，自動記下地點和天氣</span></label></div>
  <div class="card"><h3 style="margin-top:0">更改密碼</h3><input type="password" id="np1" placeholder="新密碼（至少 6 個字）" autocomplete="new-password"><input type="password" id="np2" placeholder="再輸入一次" style="margin-top:8px" autocomplete="new-password"><button class="btn yellow block" data-act="chgPw" style="margin-top:10px">更改密碼</button></div>
  <div class="card"><h3 style="margin-top:0">復原碼</h3><p class="small">忘記密碼時，可以用復原碼打開日記。重新產生後，舊的復原碼就不能用了。</p><button class="btn block" data-act="newRC">重新產生復原碼</button></div>
  <div class="card"><h3 style="margin-top:0">儲存空間</h3><p class="small" id="storeInfo">計算中…</p></div>
  <div class="card" style="border-color:#9f2d25"><h3 style="margin-top:0">清除這台裝置上的日記</h3><p class="small">會刪掉這台裝置上所有日記、照片和設定，無法復原。雲端硬碟和備份檔裡的不會被刪。</p><button class="btn ghost block" data-act="wipe" style="color:#9f2d25">清除這台裝置的資料</button></div>`;
A.after_settings = async () => {
  $('#alock').addEventListener('change', async e => { S.settings.autolock = +e.target.value; await DB.put('kv', S.settings, 'settings'); toast('已更新'); });
  $('#coverSel').addEventListener('change', async e => { S.settings.cover = (e.target.value === 'auto' || e.target.value === 'weather') ? e.target.value : +e.target.value; S.settings.coverDay = null; await DB.put('kv', S.settings, 'settings'); toast('已更新首頁封面'); });
  $('#aplace').addEventListener('change', async e => { S.settings.autoplace = e.target.checked; await DB.put('kv', S.settings, 'settings'); });
  const f = await DB.get('kv', 'faceid'); const av = await faceAvailable();
  const fs = $('#fidState'); if (!fs) return;
  if (f && f.vid === S.vault.id) { fs.textContent = '已開啟。上鎖畫面可以按「用 Face ID 解鎖」。'; $('#fidBtns').innerHTML = '<button class="btn ghost block" data-act="fidOff">關閉 Face ID 解鎖</button>'; }
  else if (av) { fs.textContent = '還沒開啟。開啟後，解鎖時看一下手機就好（密碼仍然可以用）。'; $('#fidBtns').innerHTML = `<button class="btn yellow block" data-act="fidOn">${I('face')}開啟 Face ID／指紋解鎖</button>`; }
  else fs.textContent = '這台裝置或瀏覽器不支援。iPhone 需要 iOS 18 以上，並在「設定」開啟 Face ID 與 iCloud 鑰匙圈。';
  try { const e = await navigator.storage.estimate(); const p = navigator.storage.persisted ? await navigator.storage.persisted() : false; $('#storeInfo').textContent = `日記和照片約佔 ${sizeTxt(e.usage || 0)}。${p ? '系統已同意保留這些資料。' : ''}`; } catch (e) { $('#storeInfo').textContent = '無法取得。'; }
};

/* 使用說明、隱私、免責 */
const DISC_HTML = `<ol>
<li>本 App 免費提供，依現狀使用，不保證不會中斷、沒有錯誤，也不保證適合特定用途。</li>
<li>你的日記只存在你自己的裝置，以及你自己選擇連結的 Google 雲端硬碟。開發者沒有伺服器，<b>看不到、拿不到，也無法幫你找回</b>任何日記內容。</li>
<li>密碼和復原碼只有你知道。兩個都忘記時，日記就打不開，任何人都救不回來。請記好復原碼，並定期備份。</li>
<li>因手機遺失或損壞、清除瀏覽器資料、系統或瀏覽器更新、第三方服務（Google、地圖、天氣、地名查詢、語音辨識）變動或中斷，或其他任何原因造成的資料遺失或損害，開發者不負任何責任。</li>
<li>使用地點、天氣、地圖、語音輸入時，相關資料（例如位置座標、說話的聲音）會依各服務提供者的規定處理，但<b>日記內容不會送出</b>。</li>
<li>你自己把日記貼給 AI、匯出到 Notion 或分享給別人時，內容的去向由你決定並自行負責。</li>
<li>本 App 不提供醫療、心理或法律建議。心情紀錄只是自己的紀錄，不是診斷；如果長期心情低落，請尋求專業協助。</li>
<li>按下「我同意，開始使用」，即表示你已閱讀並同意以上內容。</li></ol>`;
const PRIVACY_HTML = `<div class="promise"><b class="big">開發者絕對看不到你的日記。</b>這不是一句承諾，而是 App 的設計讓它做不到。</div>
<div class="feature"><i></i><div><b>沒有伺服器。</b>這個 App 只是一個網頁程式，下載到你的手機後就在手機裡執行。日記不會傳到開發者那裡，因為開發者根本沒有可以接收的地方。</div></div>
<div class="feature"><i></i><div><b>在手機上加密。</b>每一篇日記、每張照片，存進手機前都先用你的密碼加密（AES-256）。密碼本身不會被儲存，沒有密碼就只看得到一堆亂碼。</div></div>
<div class="feature"><i></i><div><b>同步也只到你自己的雲端。</b>開啟 Google 雲端硬碟同步時，是你的手機直接連到你自己的 Google 帳號，上傳的是<b>已加密</b>的檔案。App 只拿到「只能碰它自己建立的檔案」的權限；登入的鑰匙只留在你的手機上，開發者拿不到。開發者在 Google 那邊最多只看得到「有多少人用」這類次數統計，看不到任何檔案或內容。</div></div>
<div class="feature"><i></i><div><b>日記只在你按了才會離開。</b>只有你自己按「複製給 AI」「匯出」（備份檔、PDF、Notion）或「分享」時，日記內容才會離開 App，而且是交到你自己選的地方。</div></div>
<div class="feature"><i></i><div><b>自己就能驗證。</b>打開飛航模式，照樣能寫日記、存日記，因為日記本來就不需要送到任何地方。</div></div>
<div class="feature"><i></i><div><b>沒有廣告、沒有追蹤。</b>App 裡沒有任何分析或追蹤程式。</div></div>
<div class="feature"><i></i><div><b>程式公開。</b>這個 App 的程式碼放在公開的 GitHub 上，懂程式的人都可以自己檢查。</div></div>
<h3>哪些功能會用到別家的服務？</h3>
<ul><li><b>地點名稱：</b>把位置座標送到 OpenStreetMap 查地名。</li><li><b>天氣：</b>把位置座標和日期送到 Open-Meteo 查天氣。</li><li><b>地圖：</b>從 CARTO／OpenStreetMap 下載地圖圖片。</li><li><b>App 內的麥克風：</b>由你手機的系統（Apple 或 Google）把聲音轉成文字。</li></ul>
<p>這些服務只會收到座標、日期或聲音，<b>不會收到你的日記內容</b>。不想用的話，可以在設定關掉自動記地點，改用打字或鍵盤聽寫。</p>`;
const GUIDE_HTML = () => `
<div class="promise"><b class="big">開發者絕對看不到你的日記</b>日記只加密存在你自己的手機，和你自己選擇的 Google 雲端硬碟。這個 App 沒有伺服器，日記不會經過任何人。詳見下面「隱私」一節。</div>
<h2>特色一覽</h2>
${[['用說的寫日記', '按麥克風說國語，自動變成繁體中文。'], ['自動記日期時間', '每篇日記都記下日期和時間，也可以補寫以前的日子。'], ['照片、影片、錄音', '日記裡可以放照片、影片和一段錄音。'], ['地點與天氣', '自動記下你在哪裡、當天天氣如何。'], ['足跡地圖', '所有去過的地方都在地圖上，一鍵用 Google 地圖打開。'], ['月曆回顧', '寫過的日子會出現小貓腳印，點一下就能回顧那天。'], ['以前的今天', '首頁會出現一年前、兩年前的今天寫了什麼。'], ['跟著天氣換封面', `${ART.SCENES.length} 張小貓封面，每次打開隨機換，配合當地天氣和時間，有梵谷、畢卡索、草間彌生和現代日系插畫等畫風。`], ['標籤與搜尋', '用旅行、工作、家庭等標籤分類；用關鍵字、心情、地點、日期區間都能找。'], ['關鍵字統計', '看一個詞出現幾次、出現在哪幾個月，以及你最常寫的詞。'], ['心情紀錄', '用立體派的小貓臉記心情，看心情的長期變化。'], ['密碼、Face ID、加密', '日記全部加密；可以用 Face ID 或指紋解鎖。'], ['雲端同步', '可以選擇同步到你自己的 Google 雲端硬碟，換手機也不怕。'], ['AI 回顧與心情記錄', '一鍵整理成給 AI 的文字，請你自己的 AI 寫月度、年度回顧，或把幾天的日記改寫成心情記錄。'], ['匯出', '可以匯出加密備份、整年 PDF，或匯出到 Notion。']].map(([a, b]) => `<div class="feature"><i></i><div><b>${a}</b>：${b}</div></div>`).join('')}
<h2>1. 加到手機桌面</h2>
<div class="warn"><b>先複製網址再打開：</b>請先複製網址 <b>darhsin.github.io/diary</b>，再貼到 Safari 或 Chrome 打開。<b>不要在 LINE、Facebook 裡直接點連結</b>，那裡面的瀏覽器不能加到主畫面，寫的日記也會存在別的地方。</div>
<p><b>iPhone（Safari）：</b>用 Safari 打開這個網址 → 按下方的「分享」按鈕 → 選「加入主畫面」→ 按「加入」。之後從桌面的小貓圖示打開，就像一般 App。</p>
<p><b>iPhone（Chrome）：</b>iOS 16.4 以上可以用。用 Chrome 打開這個網址 → 按網址列旁邊的「分享」圖示（方框加向上的箭頭，有的在左邊、有的在右邊）→ 往下滑，按「檢視更多內容」→ 選「加入主畫面」→ 按「加入」。之後一樣從桌面的小貓圖示打開。</p>
<ul class="small"><li>在 Chrome 分頁裡寫的日記，和從桌面圖示打開的日記<b>分開存放</b>。請加到主畫面後，固定從小貓圖示打開；如果已經在分頁裡寫了，先到「備份」存一份，再到圖示打開的 App 裡還原。</li><li>要看所在地天氣和記錄地點，請到手機的「設定 → Chrome → 位置」選「使用 App 期間」。</li><li>如果按麥克風沒有反應，可以用鍵盤上的麥克風（聽寫）說話，一樣會變成文字。</li><li>Face ID 如果不能開啟，用密碼解鎖就好，日記一樣是加密的。</li></ul>
<p><b>Android：</b>用 Chrome 打開 → 按右上角「⋮」→ 選「加到主畫面」或「安裝應用程式」。</p>
<p><b>封面：</b>首頁有 ${ART.SCENES.length} 張小貓封面，畫風有奈良美智式、梵谷式、畢卡索式、草間彌生式，還有極簡線條、復古平面、昭和懷舊、清透電影感、未來科技、繽紛可愛等現代日系插畫風。每次打開 App 會隨機換一張；開啟定位後，會從適合你所在地天氣和時間的封面裡挑：晴天、陰天、下雨、打雷、起霧、下雪、清晨、黃昏和晚上，各有適合的畫面。點一下封面可以換下一張，也可以在「設定」改成全部隨機換，或固定用某一張。</p>
<h2>2. 第一次使用</h2>
<ol><li>讀完免責聲明，按「我同意，開始使用」。</li><li>設定密碼（至少 6 個字）。這個密碼用來加密日記，<b>沒有人能幫你重設</b>。</li><li>App 會給你一組<b>復原碼</b>。請抄在紙上或拍照存好，忘記密碼時要用它。</li><li>iPhone 可以開啟 Face ID 解鎖，之後看一下手機就能打開日記。</li></ol>
<h2>3. 寫日記</h2>
<ol><li>首頁按「寫今天的日記」，或在月曆點某一天補寫。</li><li>按紅色麥克風開始說話，說完再按一下。</li><li>點一個小貓臉記下心情，點選標籤分類。</li><li>按「照片」「影片」「錄音」加入檔案。影片很佔空間，建議短一點。</li><li>按「儲存」。</li></ol>
<div class="warn"><b>iPhone 語音的小撇步：</b>如果按 App 裡的麥克風沒有反應，請點一下文字框，改按<b>鍵盤上的麥克風</b>說話，效果一樣好，還可以說「逗號」「句號」「換行」。鍵盤沒有麥克風的話，到「設定 → 一般 → 鍵盤」打開「啟用聽寫」。</div>
<h2>4. 地點、天氣與足跡地圖</h2>
<p>寫今天的日記時，畫面最上方會直接顯示<b>今天的天氣和你現在的地點</b>（第一次會問你能不能取得位置），並一起存進這篇日記。補寫以前的日子時，可以按「在地圖上選」。地點名稱可以自己改。</p>
<p>到下方「足跡」分頁，可以看到所有去過的地方。點小腳印看那天的日記，或按「Google 地圖」打開。</p>
<h2>5. 月曆、搜尋與心情</h2>
<p>月曆上有小腳印的日子都寫了日記，腳印的顏色跟著心情變化。</p><p><b>搜尋：</b>輸入關鍵字（用說的寫下的內容也找得到），還可以用標籤、心情、地點和日期區間篩選，找到的字會用黃色標出來。搜尋一個詞時，會告訴你它<b>出現幾次、在幾篇日記、每個月出現幾次</b>。按「常用詞統計」可以看一段時間裡你最常寫的詞。</p><p>「心情」分頁用畢卡索風格的圖表，告訴你最近 30 天、3 個月或一年的心情變化，還有做什麼事時比較開心。</p>
<h2>6. AI 回顧與心情記錄（免費）</h2>
<p>App 不會自己把日記傳給 AI。它會幫你把日記整理好、加上寫好的提示詞，你再貼到自己常用的 AI（ChatGPT、Claude、Gemini 等），把 AI 的回覆貼回 App 存起來。</p>
<ul><li><b>把幾天改寫成心情記錄：</b>首頁月曆下面按「選幾天給 AI」→ 點選日子 → 下一步 → 複製 → 貼到 AI → 把回覆貼回來 → 存成心情記錄。</li><li><b>月度、年度回顧：</b>「更多 → 年度與月度回顧」→ 選年份月份 →「整理給 AI」。</li></ul>
<p class="small muted">貼給 AI 的內容會離開這個 App，由你自己決定。</p>
<h2>7. 備份、同步與匯出</h2>
<ul><li><b>加密備份檔：</b>「更多 → 備份與還原」建立 .vdiary 檔，存到檔案或電腦。要用密碼或復原碼才能打開。</li><li><b>Google 雲端硬碟同步：</b>「更多 → Google 雲端硬碟同步」，用你自己的 Google 帳號登入。日記會加密後存在你雲端硬碟的「${GD_FOLDER}」資料夾，換手機時登入同一個帳號就能還原。</li><li><b>每月備份提醒：</b>超過 30 天沒有備份，首頁會出現提醒，按「立即備份」就能存一個加密備份檔。</li><li><b>整年 PDF：</b>「回顧 → 匯出成 PDF」。iPhone 在列印畫面按分享，選「儲存到檔案」。</li><li><b>匯出到 Notion：</b>「更多 → 匯出到 Notion」做成 .zip 檔，在 Notion 選「匯入 → 文字和 Markdown」。匯入後是沒有加密的文字，由 Notion 保管。</li></ul>
<h2>8. 安全小提醒</h2>
<ul><li>離開 App 一段時間會自動上鎖，時間可以在設定裡調整。</li><li>忘記密碼時，在上鎖畫面按「用復原碼解鎖」。<b>密碼和復原碼都忘記，日記就救不回來</b>。</li><li>清除 Safari 的網站資料會把手機上的日記一起清掉，請先備份或開啟雲端同步。</li></ul>
<h2>9. 隱私</h2>${PRIVACY_HTML}
<h2>10. 公告</h2><p>App 有新消息時（例如新功能），首頁會出現一則公告，看完按 × 關掉，同一則不會再出現。App 只是去網站讀這則公告，<b>不會送出任何你的資料</b>。</p>
<h2>11. 常見問題</h2>
<p><b>Q：可以在電腦上用嗎？</b><br>可以，用 Chrome、Edge 或 Safari 打開同一個網址。開啟 Google 雲端硬碟同步後，手機和電腦會是同一本日記。</p>
<p><b>Q：沒有網路可以寫嗎？</b><br>可以寫字和放照片；地點名稱、天氣、地圖和 App 內的語音需要網路。</p>
<p><b>Q：要錢嗎？</b><br>完全免費，沒有廣告。</p>
<div class="contact"><b>歡迎提供意見</b><br>有任何建議或發現問題，歡迎寫信到<br><a href="mailto:dhchen@ntu.edu.tw?subject=${encodeURIComponent('口說日記 意見')}">dhchen@ntu.edu.tw</a></div>`;
V.guide = () => `${topBar('使用說明')}<div class="guide">${GUIDE_HTML()}</div>`;
V.privacy = () => `${topBar('隱私說明')}<div class="guide">${PRIVACY_HTML}</div>`;
V.disc = () => `${topBar('免責聲明')}<div class="disc" style="max-height:none">${DISC_HTML}</div>`;

/* ---------------- 上鎖前的畫面（免責、建立、解鎖、還原） ---------------- */
const WXC = () => `<div class="card wxcard"><div class="clockrow" id="clock">${clockHTML()}</div><div id="homeWx">${homeWxHTML()}</div></div>`;
async function gate(kind, p) {
  S.gate = kind; document.body.style.background = '';
  const G = {
    disclaimer: () => `<div class="gate">${inAppBrowser() ? `<div class="warn" style="margin-bottom:12px"><b>你現在是在 LINE 或 Facebook 裡打開的。</b>請先複製網址 darhsin.github.io/diary，再貼到 Safari 或 Chrome 打開，才能加到主畫面，日記也才會好好保存。</div>` : ''}<div class="hero" style="margin-bottom:10px">${coverSVG()}</div><h1 class="center">口說日記</h1><p class="center muted" style="margin-top:0">用說的寫日記，只有你看得到。</p>
      <h2>免責聲明</h2><div class="disc">${DISC_HTML}</div>
      <label class="check"><input type="checkbox" id="agree"><span>我已閱讀並同意以上免責聲明</span></label>
      <button class="btn primary block" id="agreeBtn" disabled>我同意，開始使用</button></div>`,
    welcome: () => `<div class="gate">${inAppBrowser() ? `<div class="warn" style="margin-bottom:12px"><b>你現在是在 LINE 或 Facebook 裡打開的。</b>請先複製網址 darhsin.github.io/diary，再貼到 Safari 或 Chrome 打開，才能加到主畫面，日記也才會好好保存。</div>` : ''}<div class="hero" data-act="nextCover" title="點一下換封面">${coverSVG()}<span class="scene-name">${esc(coverName())}</span></div>${WXC()}<h1 class="center">口說日記</h1>
      <button class="btn primary block" data-g="create">${I('plus')}建立我的日記</button>
      <button class="btn block" data-g="restoreFile" style="margin-top:10px">從備份檔還原</button>
      ${GOOGLE_CLIENT_ID ? `<button class="btn block" data-g="restoreDrive" style="margin-top:10px">${I('cloud')}從 Google 雲端硬碟還原</button>` : ''}
      <p class="center" style="margin:14px 0 0">按麥克風說話就能寫日記。<br>日記全部加密，<b>只有你看得到</b>。</p>
      <div class="row" style="justify-content:center;margin-top:14px"><button class="link" data-g="guide">使用說明</button><button class="link" data-g="disc">免責聲明</button></div>
      <div style="margin-top:18px">${privacyCard('data-g="privacy"')}</div></div>`,
    create: () => `<div class="gate"><h1>設定密碼</h1><p>這個密碼用來加密你的日記。開發者不知道它，也<b>沒有辦法幫你重設</b>。</p>
      <input type="password" id="p1" placeholder="密碼（至少 6 個字）" autocomplete="new-password"><input type="password" id="p2" placeholder="再輸入一次" style="margin-top:10px" autocomplete="new-password">
      <label class="check"><input type="checkbox" id="pshow"><span>顯示密碼</span></label>
      <div class="warn">建議用一句自己記得住、別人猜不到的話，例如「我家小貓叫麻糬2026」。</div>
      <button class="btn primary block" data-g="doCreate" style="margin-top:14px">下一步</button><button class="btn ghost block" data-g="welcome" style="margin-top:10px">返回</button></div>`,
    showcode: () => `<div class="gate"><h1>你的復原碼</h1><p>忘記密碼時，可以用這組復原碼打開日記。<b>它只會出現這一次</b>，請抄在紙上或拍照存好，不要給別人。</p>
      <div class="code">${p}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-g="copyRC">複製</button></div>
      <label class="check"><input type="checkbox" id="rcok"><span>我已經把復原碼存好了</span></label>
      <button class="btn primary block" id="rcBtn" disabled data-g="afterCode">繼續</button></div>`,
    faceoffer: () => `<div class="gate"><div class="center">${ART.sleepy()}</div><h1 class="center">要用 Face ID 解鎖嗎？</h1><p class="center">開啟後，打開日記時看一下手機就好。密碼還是可以用。</p>
      <button class="btn primary block" data-g="fidYes">${I('face')}開啟 Face ID／指紋解鎖</button><button class="btn ghost block" data-g="enter" style="margin-top:10px">以後再說</button></div>`,
    lock: () => `<div class="gate"><div id="noticeBox">${noticeHTML()}</div>${WXC()}${ART.sleepy()}<h1 class="center">日記上鎖了</h1>
      <div id="fidArea"></div>
      <input type="password" id="lpw" placeholder="輸入密碼" autocomplete="current-password" style="margin-top:8px"><button class="btn primary block" data-g="unlock" style="margin-top:10px">${I('lock')}解鎖</button>
      <div class="row" style="justify-content:center;margin-top:14px;flex-wrap:wrap"><button class="link" data-g="recover">用復原碼解鎖</button><button class="link" data-g="guide">使用說明</button><button class="link" data-g="disc">免責聲明</button></div><p class="center small muted">版本 ${VER}</p></div>`,
    recover: () => `<div class="gate"><h1>用復原碼解鎖</h1><input type="text" id="rc" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off"><p class="small">解鎖後請設定新密碼。</p>
      <input type="password" id="n1" placeholder="新密碼（至少 6 個字）" autocomplete="new-password"><input type="password" id="n2" placeholder="再輸入一次" style="margin-top:10px" autocomplete="new-password">
      <button class="btn primary block" data-g="doRecover" style="margin-top:14px">解鎖並設定新密碼</button><button class="btn ghost block" data-g="lock" style="margin-top:10px">返回</button></div>`,
    guide: () => `<div class="page full"><div class="top"><button class="iconbtn" data-g="${p || 'welcome'}">${I('back')}</button><h1>使用說明</h1></div><div class="guide">${GUIDE_HTML()}</div></div>`,
    disc: () => `<div class="page full"><div class="top"><button class="iconbtn" data-g="${p || 'welcome'}">${I('back')}</button><h1>免責聲明</h1></div><div class="disc" style="max-height:none">${DISC_HTML}</div></div>`,
    privacy: () => `<div class="page full"><div class="top"><button class="iconbtn" data-g="${p || 'welcome'}">${I('back')}</button><h1>隱私說明</h1></div><div class="guide">${PRIVACY_HTML}</div></div>`
  };
  $('#app').innerHTML = (G[kind] || G.lock)(); window.scrollTo(0, 0);
  if (kind === 'lock' || kind === 'welcome') { A.after_home(); const nb = $('#noticeBox'); if (nb) nb.innerHTML = noticeHTML(); }
  if (kind === 'disclaimer') { const c = $('#agree'), b = $('#agreeBtn'); c.addEventListener('change', () => { b.disabled = !c.checked; }); b.addEventListener('click', async () => { await DB.put('kv', DISC_VER, 'agreed'); startGate(); }); }
  if (kind === 'create') $('#pshow').addEventListener('change', e => { $('#p1').type = $('#p2').type = e.target.checked ? 'text' : 'password'; });
  if (kind === 'showcode') $('#rcok').addEventListener('change', e => { $('#rcBtn').disabled = !e.target.checked; });
  if (kind === 'lock') {
    const f = await DB.get('kv', 'faceid'); const h = await DB.get('kv', 'vault');
    if (f && h && f.vid === h.id) $('#fidArea').innerHTML = `<button class="btn yellow block" data-g="fid">${I('face')}用 Face ID 解鎖</button>`;
    const pw = $('#lpw'); pw.addEventListener('keydown', e => { if (e.key === 'Enter') gateAct('unlock'); });
    if (S.pendingSync) $('#fidArea').insertAdjacentHTML('afterbegin', '<div class="ok small" style="margin-bottom:10px">已連上 Google，解鎖後會開始同步。</div>');
  }
}
async function gateAct(g, el) {
  if (g === 'welcome' || g === 'create' || g === 'lock' || g === 'recover') return gate(g);
  if (g === 'guide' || g === 'disc' || g === 'privacy') return gate(g, S.gate === 'lock' ? 'lock' : 'welcome');
  if (g === 'doCreate') {
    const a = $('#p1').value, b = $('#p2').value;
    if (a.length < 6) return toast('密碼至少要 6 個字'); if (a !== b) return toast('兩次輸入的密碼不一樣');
    toast('建立中…', 1500);
    const raw = rnd(32); const rc = newRecovery(); const h = await makeHeader(raw, a, rc);
    await DB.put('kv', h, 'vault'); S.raw = raw; S.key = await importDEK(raw); S.vault = h; S._rc = rc;
    return gate('showcode', rc);
  }
  if (g === 'copyRC') { const ok = await copyText(S._rc || ''); return toast(ok ? '已複製，記得貼到安全的地方' : '請手動抄下'); }
  if (g === 'afterCode') { S._rc = null; return (await faceAvailable()) ? gate('faceoffer') : gateAct('enter'); }
  if (g === 'fidYes') { try { await enrollFace(); toast('已開啟 Face ID 解鎖'); } catch (e) { toast(e.message === 'noprf' ? '這台裝置還不支援用 Face ID 解開加密，請用密碼' : '沒有開啟 Face ID'); } return gateAct('enter'); }
  if (g === 'enter') return openVault(S.raw, S.vault);
  if (g === 'unlock') {
    const h = await DB.get('kv', 'vault'); const pw = $('#lpw').value; if (!pw) return;
    const btn = el || $('[data-g=unlock]'); if (btn) btn.disabled = true;
    try { const raw = await rawFromPw(h, pw); await openVault(raw, h); }
    catch (e) { if (btn) btn.disabled = false; toast('密碼不對，請再試一次'); $('#lpw').select(); }
    return;
  }
  if (g === 'fid') { try { const r = await unlockFace(); await openVault(r.raw, r.h); } catch (e) { toast(e.message === 'noprf' ? '這台裝置不支援 Face ID 解鎖，請輸入密碼' : 'Face ID 沒有成功，請輸入密碼'); } return; }
  if (g === 'doRecover') {
    const h = await DB.get('kv', 'vault'); const a = $('#n1').value, b = $('#n2').value;
    if (a.length < 6) return toast('新密碼至少要 6 個字'); if (a !== b) return toast('兩次輸入的新密碼不一樣');
    let raw; try { raw = await rawFromRC(h, $('#rc').value); } catch (e) { return toast('復原碼不對'); }
    const salt = rnd(16); h.salt = b64(salt); h.iter = PW_ITER; h.pw = await wrapRaw(await pwKey(a, salt, PW_ITER), raw); h.updated = Date.now();
    await DB.put('kv', h, 'vault'); toast('已設定新密碼'); return openVault(raw, h);
  }
  if (g === 'restoreFile') {
    const b = await readBundleFile(); if (!b) return;
    const s = await askPw('打開備份檔', '請輸入這本日記的密碼。'); if (s == null) return;
    const raw = await secretToRaw(b.vault, s); if (!raw) return toast('密碼不對');
    await DB.putMany('entries', b.entries || []);
    for (const m of b.media || []) await DB.put('media', {id: m.id, updated: m.updated, mime: m.mime, size: m.size, data: ub64(m.data)});
    await DB.put('kv', b.vault, 'vault'); toast('已還原'); return openVault(raw, b.vault);
  }
  if (g === 'restoreDrive') { localStorage.setItem('gd_restore', '1'); return driveAuth(); }
}
async function restoreFromDrive() {
  localStorage.removeItem('gd_restore');
  $('#app').innerHTML = `<div class="gate">${ART.sleepy()}<h1 class="center">正在讀取雲端硬碟…</h1></div>`;
  try {
    const st = {}; const fid = await gdFolder(st); const files = await gdList(fid); const vf = files.find(f => f.name === 'vault.json');
    if (!vf) { toast('你的雲端硬碟裡還沒有口說日記', 4000); return gate('welcome'); }
    const remote = JSON.parse(td.decode(await gdGet(vf.id)));
    const s = await askPw('輸入日記密碼', '請輸入這本日記的密碼。'); if (s == null) return gate('welcome');
    const raw = await secretToRaw(remote.vault, s); if (!raw) { toast('密碼不對'); return gate('welcome'); }
    await DB.putMany('entries', remote.entries || []); await DB.put('kv', remote.vault, 'vault');
    await DB.put('kv', {folderId: fid, on: true, lastSync: 0}, 'gd');
    S.pendingSync = true; toast('已還原，照片會在背景下載'); return openVault(raw, remote.vault);
  } catch (e) { toast('讀取失敗，請再試一次'); gate('welcome'); }
}

/* ---------------- 點擊事件 ---------------- */
document.addEventListener('click', async ev => {
  const g = ev.target.closest('[data-g]'); if (g && !S.unlocked) { ev.preventDefault(); return gateAct(g.dataset.g, g); }
  const el = ev.target.closest('[data-act]');
  if (el && el.dataset.act === 'wxRefresh') { S.homeWx = {asked: true}; loadHomeWx(true); return; }
  if (el && el.dataset.act === 'doUpdate') { doUpdate(); return; }
  if (el && el.dataset.act === 'nextCover') { nextCover(el); return; }
  if (el && el.dataset.act === 'noticeClose') { const s2 = noticeSeen(); if (S.notice) s2.push(S.notice.id); localStorage.setItem('vd_notice_seen', JSON.stringify(s2.slice(-50))); const b = $('#noticeBox'); if (b) b.innerHTML = ''; return; }
  if (!el || !S.unlocked) return;
  const a = el.dataset.act; const d = S.draft;
  switch (a) {
    case 'tab': if (S.stack.length && S.stack[S.stack.length - 1].v === 'edit' && d && d.dirty && !await ask('還沒儲存', '這篇日記還沒儲存，確定要離開嗎？', '離開', true)) return; if (S.stack.some(x => x.v === 'edit')) await discardDraft(); go(el.dataset.v); break;
    case 'back': back(); break;
    case 'go': go(el.dataset.v); break;
    case 'lock': lock(); break;
    case 'wxRefresh': S.homeWx = {asked: true}; loadHomeWx(true); break;
    case 'calPrev': S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } render(true); break;
    case 'calNext': S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } render(true); break;
    case 'calToday': S.cal = null; render(true); break;
    case 'day': {
      const ds = el.dataset.d;
      if (S.sel) { if (!daysWith().has(ds)) { toast('這天沒有日記'); return; } S.sel.has(ds) ? S.sel.delete(ds) : S.sel.add(ds); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
      go('day', ds); break;
    }
    case 'selStart': S.sel = new Set(); render(true); toast('在月曆上點選日子'); break;
    case 'selStartHome': S.sel = new Set(); S.stack = []; go('home'); toast('在月曆上點選日子'); break;
    case 'selCancel': S.sel = null; render(true); break;
    case 'selGo': { const ds = Array.from(S.sel).sort(); const es = list().filter(e => e.kind !== 'note' && ds.includes(e.date)).reverse(); S.sel = null; aiStart('mood', es, '', ds); break; }
    case 'new': { const t = new Date(); startDraft({id: uid(), date: el.dataset.d || ymd(t), time: el.dataset.d === ymd(t) || !el.dataset.d ? hm(t) : '21:00', text: '', tags: [], media: [], mood: 0}, true); go('edit'); break; }
    case 'open': closeModal(); go('entry', el.dataset.id); break;
    case 'edit': { const e = S.entries.get(el.dataset.id); if (!e) return; startDraft(e, false); go('edit'); break; }
    case 'delEntry': { const e = S.entries.get(el.dataset.id); if (!e) { S.draft = null; S.stack.pop(); render(); return; } if (!await ask('刪除日記', `確定要刪除 ${fmtD(e.date)} 這篇日記嗎？照片、影片和錄音也會一起刪除，無法復原。`, '刪除', true)) return; await deleteEntry(e); S.draft = null; while (S.stack.length > 1 && ['entry', 'edit'].includes(S.stack[S.stack.length - 1].v)) S.stack.pop(); toast('已刪除'); render(); break; }
    case 'dict': Dict.toggle($('#etext'), el); break;
    case 'dictHelp': dictHelp('help'); break;
    case 'mood': if (!d) return; d.e.mood = d.e.mood === +el.dataset.m ? 0 : +el.dataset.m; d.dirty = true; $$('.moods button').forEach(b => b.classList.toggle('on', +b.dataset.m === d.e.mood)); break;
    case 'tag': { if (!d) return; const t = el.dataset.t; d.e.tags = d.e.tags || []; const i = d.e.tags.indexOf(t); i >= 0 ? d.e.tags.splice(i, 1) : d.e.tags.push(t); el.classList.toggle('on', i < 0); d.dirty = true; break; }
    case 'newTag': { if (!d) return; const t = (prompt('新標籤名稱（例如：運動、寵物）') || '').trim().slice(0, 12); if (!t) return; d.e.tags = d.e.tags || []; if (!d.e.tags.includes(t)) d.e.tags.push(t); d.dirty = true; el.insertAdjacentHTML('beforebegin', `<button class="chip on" data-act="tag" data-t="${esc(t)}">${esc(t)}</button>`); break; }
    case 'locHere': locate(true); break;
    case 'locPick': if (!window.L) return toast('地圖需要網路'); pickOnMap(); break;
    case 'locClear': if (!d) return; d.e.place = null; d.e.weather = null; d.dirty = true; refreshPlace(); break;
    case 'addPhoto': addFiles('photo'); break;
    case 'addVideo': addFiles('video'); break;
    case 'recToggle': {
      if (!d) return;
      if (Rec.mr) { Rec.stop(); }
      else {
        await Rec.start(async blob => { const dd = S.draft; if (!dd) return; const m = await addMedia(blob, 'audio'); dd.newMedia.push(m.id); dd.e.media = (dd.e.media || []).concat(m); dd.dirty = true; const g = $('#mediaGrid'); if (g) g.innerHTML = mediaGridHTML(dd.e); const rb = $('#recBar'); if (rb) rb.classList.add('hide'); const b = $('#recBtn'); if (b) b.innerHTML = I('rec') + '錄音'; toast('已加入錄音'); });
        if (Rec.mr) { $('#recBar').classList.remove('hide'); $('#recBtn').innerHTML = I('stop') + '停止錄音'; }
      }
      break;
    }
    case 'rmMedia': { if (!d) return; const id = el.dataset.mid; d.e.media = (d.e.media || []).filter(m => m.id !== id); if (d.newMedia.includes(id)) { d.newMedia = d.newMedia.filter(x => x !== id); await DB.del('media', id); dropURL(id); } else d.removed.push(id); d.dirty = true; $('#mediaGrid').innerHTML = mediaGridHTML(d.e); fillThumbs(); break; }
    case 'save': saveDraft(); break;
    case 'sMore': S.q.more = !S.q.more; $('#sMoreBox').classList.toggle('hide', !S.q.more); el.textContent = S.q.more ? '收起' : '更多篩選：地點、日期區間'; break;
    case 'sClear': S.q = {text: '', tag: '', mood: 0, from: '', to: '', place: '', more: true}; render(); break;
    case 'wRange': S.wq.p = +el.dataset.v; render(); break;
    case 'wordGo': S.q = {text: el.dataset.w, tag: '', mood: 0, from: '', to: '', place: '', more: false}; go('search'); break;
    case 'sTag': S.q = S.q || {text: ''}; S.q.tag = S.q.tag === el.dataset.t ? '' : el.dataset.t; $$('[data-act=sTag]').forEach(b => b.classList.toggle('on', b.dataset.t === S.q.tag)); doSearch(); break;
    case 'sMood': S.q = S.q || {text: ''}; S.q.mood = S.q.mood === +el.dataset.m ? 0 : +el.dataset.m; $$('[data-act=sMood]').forEach(b => b.classList.toggle('on', +b.dataset.m === S.q.mood)); doSearch(); break;
    case 'flyTo': if (S.map) { S.map.setView([+el.dataset.lat, +el.dataset.lng], 15); window.scrollTo({top: 0, behavior: 'smooth'}); } break;
    case 'mRange': S.moodRange = +el.dataset.v; render(); break;
    case 'aiReview': { const r = S.rev; const label = r.m ? `${r.y}年${r.m}月` : `${r.y}年`; aiStart('review', periodEntries(r.y, r.m), label); break; }
    case 'aiCopy': { const ok = await copyText(S.aiJob.text); toast(ok ? '已複製，到 AI App 貼上送出' : '複製失敗，請按「看內容」手動選取'); break; }
    case 'aiShare': try { await navigator.share({text: S.aiJob.text}); } catch (e) {} break;
    case 'aiShow': $('#aiText').classList.toggle('hide'); break;
    case 'aiSave': aiSave(); break;
    case 'printPdf': printPdf(); break;
    case 'notionGo': notionExport(); break;
    case 'backupGo': backupGo(); break;
    case 'bkNow': backupGo(true); break;
    case 'bkLater': await DB.put('kv', Date.now() + 7 * 864e5, 'backupSnooze'); $('#bkRemind').innerHTML = ''; toast('7 天後再提醒你'); break;
    case 'restoreGo': restoreGo(); break;
    case 'syncNow': driveSync(true); break;
    case 'syncOff': { if (!await ask('停止同步', '這台裝置不再同步。雲端硬碟裡的檔案會留著，可以之後再開啟。', '停止')) return; await DB.put('kv', {}, 'gd'); sessionStorage.removeItem('gd_tok'); render(); break; }
    case 'fidOn': try { await enrollFace(); toast('已開啟 Face ID 解鎖'); } catch (e) { toast(e.message === 'noprf' ? '這台裝置還不支援用 Face ID 解開加密' : '沒有開啟'); } render(); break;
    case 'fidOff': await DB.del('kv', 'faceid'); toast('已關閉 Face ID 解鎖'); render(); break;
    case 'chgPw': {
      const a1 = $('#np1').value, a2 = $('#np2').value; if (a1.length < 6) return toast('新密碼至少要 6 個字'); if (a1 !== a2) return toast('兩次輸入的新密碼不一樣');
      const salt = rnd(16); S.vault.salt = b64(salt); S.vault.iter = PW_ITER; S.vault.pw = await wrapRaw(await pwKey(a1, salt, PW_ITER), S.raw); S.vault.updated = Date.now();
      await DB.put('kv', S.vault, 'vault'); queueSync(); toast('密碼已更改'); $('#np1').value = $('#np2').value = ''; break;
    }
    case 'newRC': {
      if (!await ask('重新產生復原碼', '舊的復原碼會失效。確定嗎？', '產生')) return;
      const rc = newRecovery(); const rs = rnd(16); S.vault.rc = Object.assign({salt: b64(rs)}, await wrapRaw(await pwKey(normRC(rc), rs, RC_ITER), S.raw)); S.vault.updated = Date.now();
      await DB.put('kv', S.vault, 'vault'); queueSync();
      modal(`<h2>新的復原碼</h2><p>請抄下或拍照存好，它只會出現這一次。</p><div class="code">${rc}</div><div class="row" style="margin-top:12px"><button class="btn" data-x="copy">複製</button><span class="spacer"></span><button class="btn yellow" data-x="ok">我存好了</button></div>`, m => m.addEventListener('click', async e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'copy') { await copyText(rc); toast('已複製'); } else closeModal(); }));
      break;
    }
    case 'wipe': {
      if (!await ask('清除這台裝置的資料', '所有日記、照片和設定都會從這台裝置刪除，無法復原。確定嗎？', '全部清除', true)) return;
      const t = prompt('請輸入「刪除」兩個字確認'); if (t !== '刪除') return toast('沒有清除');
      await DB.clear('entries'); await DB.clear('media'); await DB.del('kv', 'vault'); await DB.del('kv', 'faceid'); await DB.del('kv', 'gd');
      lock(); gate('welcome'); toast('已清除'); break;
    }
  }
});

/* ---------------- 新版本檢查 ---------------- */
async function checkUpdate() {
  try {
    const j = await (await fetch('version.json?t=' + Date.now(), {cache: 'no-store'})).json();
    if (!j || !j.v || j.v === VER) return;
    if (!S.unlocked) { if (sessionStorage.getItem('vd_up_' + j.v)) return; sessionStorage.setItem('vd_up_' + j.v, '1'); return doUpdate(); }
    if (!$('#updBar')) { const b = document.createElement('div'); b.id = 'updBar'; b.innerHTML = `<button data-act="doUpdate">有新版本，按這裡更新（更新後要重新解鎖）</button>`; document.body.appendChild(b); }
  } catch (e) {}
}
async function doUpdate() {
  if (S.draft && S.draft.dirty) { toast('請先儲存正在寫的日記，再更新'); return; }
  try { if (navigator.serviceWorker) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.update().catch(() => {}))); } } catch (e) {}
  try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
  location.reload();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdate(); loadNotice(); } });

/* ---------------- 啟動 ---------------- */
async function boot() {
  catchToken();
  try { await DB.open(); } catch (e) { $('#app').innerHTML = '<div class="gate"><h1>無法開啟</h1><p>這個瀏覽器不允許儲存資料（可能是無痕模式）。請用一般模式的 Safari 或 Chrome 打開。</p></div>'; return; }
  S.settings = Object.assign({autolock: 1, autoplace: true}, await DB.get('kv', 'settings') || {});
  const agreed = await DB.get('kv', 'agreed');
  setTimeout(checkUpdate, 1500); loadNotice();
  if (agreed !== DISC_VER) return gate('disclaimer');
  startGate();
}
async function startGate() {
  const h = await DB.get('kv', 'vault');
  if (!h) { if (localStorage.getItem('gd_restore') && gdToken()) return restoreFromDrive(); return gate('welcome'); }
  gate('lock');
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
