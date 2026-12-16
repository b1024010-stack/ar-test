/* =========================================================
   ジャッチュ「キャラを作る」画面の中で、電車も作る（chara.html から使う）

   上の切りかえの「🚋 電車」を押すと、3D の場面にキャラの代わりに電車を出して、
   下のパネルが「色・模様・文字・もっと」に切りかわる。
   保存すると「作る」（maker.html）で作った電車と同じ形で保存されるので、
   「走らせる」「自分の電車」でもそのまま使える。
   電車の絵のかき方は maker.html と同じ（あちらを直したら、こちらもそろえる）
   ========================================================= */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = (id) => document.getElementById(id);
const PRESET1 = ['#ffffff', '#1d4e89', '#b22222', '#2e7d32', '#222222', '#f2c14e'];   // 車体
const PRESET2 = ['#cfd6de', '#f2c14e', '#ff7aa2', '#4fd8ff', '#e65100', '#1d4e89'];   // 模様・帯
const PRESET3 = ['#1c2a44', '#ffffff', '#b22222', '#222222', '#f2c14e', '#ff7aa2'];   // 文字
const PATTERNS = [['none', 'なし'], ['stripe', 'ストライプ'], ['dots', '水玉'], ['seigaiha', '青海波'], ['check', 'チェック'], ['wave', '波']];
const FONTS = [["'Noto Sans JP',sans-serif", 'ゴシック', 900], ["'Noto Serif JP',serif", '明朝', 700], ["'Kosugi Maru',sans-serif", 'まる文字', 400]];
const SIDES = [[81, 103, 1966, 501], [81, 605, 1966, 1003]];
const ENDS = [[8, 1092, 375, 1515], [416, 1092, 784, 1515]];
const SW = SIDES[0][2] - SIDES[0][0], SH = SIDES[0][3] - SIDES[0][1];
const DEFAULT = { c1: '#ffffff', c2: '#cfd6de', c3: '#1c2a44', pat: 'none', font: 0, text: '', rider: null };
let S = { ...DEFAULT };

/* ---------- 電車の絵（maker.html と同じかき方） ---------- */
function pattern(g, w, h, kind, col) {
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = col; g.strokeStyle = col;
  if (kind === 'stripe') { g.globalAlpha = 0.55; for (let x = -h; x < w; x += 70) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 26, 0); g.lineTo(x + 26, h); g.fill(); } }
  if (kind === 'dots') { g.globalAlpha = 0.6; for (let y = 18, r = 0; y < h; y += 44, r++) for (let x = (r % 2 ? 22 : 0); x < w; x += 44) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }
  if (kind === 'check') { g.globalAlpha = 0.35; const s = 40; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) if (((x + y) / s) % 2 === 0) g.fillRect(x, y, s, s); }
  if (kind === 'wave') { g.globalAlpha = 0.7; g.lineWidth = 6; for (let y = 24; y < h; y += 40) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + 9 * Math.sin(x / 28)); g.stroke(); } }
  if (kind === 'seigaiha') {
    g.globalAlpha = 0.55; g.lineWidth = 4; const r = 34;
    for (let row = 0; row * r / 2 < h + r; row++) {
      const y = row * r / 2, off = (row % 2) * r;
      for (let x = -2 * r; x < w + 2 * r; x += 2 * r) for (let k = r; k > 0; k -= r / 4) { g.beginPath(); g.arc(x + off, y, k, Math.PI, 0); g.stroke(); }
    }
  }
  g.restore();
}
function fitText(g, text, maxW, size, fam, weight) {
  let s = size; g.font = `${weight} ${s}px ${fam}`;
  while (g.measureText(text).width > maxW && s > 20) { s -= 4; g.font = `${weight} ${s}px ${fam}`; }
  return s;
}
function drawSide(g, w, h) {
  const [fam, , wt] = FONTS[S.font];
  g.fillStyle = S.c1; g.fillRect(0, 0, w, h);
  pattern(g, w, h * 0.52, S.pat, S.c2);
  g.fillStyle = S.c2; g.fillRect(0, 0, w, h * 0.07); g.fillRect(0, h * 0.52, w, h * 0.025); g.fillRect(0, h - h * 0.05, w, h * 0.05);
  if (S.text) {
    const s = fitText(g, S.text, w * 0.9, h * 0.3, fam, wt);
    g.fillStyle = S.c3; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = s * 0.08; g.strokeStyle = 'rgba(0,0,0,.35)';
    g.strokeText(S.text, w * 0.5, h * 0.76); g.fillText(S.text, w * 0.5, h * 0.76);
  }
}
function drawEnd(g, w, h) {
  const [fam, , wt] = FONTS[S.font];
  g.fillStyle = S.c1; g.fillRect(0, 0, w, h);
  pattern(g, w, h * 0.5, S.pat, S.c2);
  g.fillStyle = S.c2; g.fillRect(0, h * 0.5, w, h * 0.03); g.fillRect(0, h - h * 0.05, w, h * 0.05);
  if (S.text) {
    const t = S.text.length > 6 ? S.text.slice(0, 6) : S.text;
    fitText(g, t, w * 0.86, h * 0.18, fam, wt);
    g.fillStyle = S.c3; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.75);
  }
}
const tex = document.createElement('canvas'); tex.width = tex.height = 2048;
const tg = tex.getContext('2d');
const side = document.createElement('canvas'); side.width = SW; side.height = SH;
const sg = side.getContext('2d');
const base = new Image(); base.src = 'wrap-base.jpg?v=1';
function paint() {
  if (base.complete && base.naturalWidth) tg.drawImage(base, 0, 0, 2048, 2048);
  else { tg.fillStyle = '#3a2a24'; tg.fillRect(0, 0, 2048, 2048); }
  sg.clearRect(0, 0, SW, SH); drawSide(sg, SW, SH);
  for (const [x0, y0] of SIDES) tg.drawImage(side, x0, y0);
  for (const [x0, y0, x1, y1] of ENDS) { tg.save(); tg.beginPath(); tg.rect(x0, y0, x1 - x0, y1 - y0); tg.clip(); tg.translate(x0, y0); drawEnd(tg, x1 - x0, y1 - y0); tg.restore(); }
  if (window.JatchuDB) JatchuDB.markTexture(tg);        // 「AR合成」のマーク（消せない）
  if (map) map.needsUpdate = true;
}
base.onload = () => paint();

/* ---------- 3D の電車 ---------- */
let ED = null, tramGroup = null, map = null, ready = null;
function waitEditor() {
  return new Promise((ok) => {
    if (window.JatchuEditor) ok(window.JatchuEditor);
    else addEventListener('jatchu-editor-ready', () => ok(window.JatchuEditor), { once: true });
  });
}
function setup() {
  return ready || (ready = (async () => {
    ED = await waitEditor();
    const THREE = ED.THREE;
    const gltf = await new GLTFLoader().loadAsync('tram-hanamomen.glb?v=2');
    const m = gltf.scene;
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    map = new THREE.CanvasTexture(tex); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    m.traverse((o) => {
      if (!o.isMesh) return;
      for (const mt of (Array.isArray(o.material) ? o.material : [o.material])) if (mt && mt.name === 'H500_Wrap_Baked') { mt.map = map; mt.needsUpdate = true; }
    });
    tramGroup = new THREE.Group(); tramGroup.add(m);
    tramGroup.scale.setScalar(0.1);                      // 実物大（長さ約13m）を、画面の床に収まる大きさに
    tramGroup.visible = false; ED.scene.add(tramGroup);
    paint();
  })());
}

/* ---------- パネル（色・模様・文字・もっと） ---------- */
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function colorRow(label, key, list) {
  return `<div class="color-row"><div class="color-head"><span class="color-label">${label}</span>
    <input type="color" class="color-input" data-key="${key}" value="${S[key]}" aria-label="${label}（自由に選ぶ）"></div>
    <div class="color-presets">${list.map((c) => `<button type="button" class="color-chip${S[key] === c ? ' active' : ''}" data-key="${key}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>`;
}
function render() {
  $('tp-color').innerHTML = colorRow('車体の色', 'c1', PRESET1) + colorRow('模様・帯の色', 'c2', PRESET2);
  $('tp-pat').innerHTML = `<div class="parts-section"><p class="parts-label">模様</p><div class="parts-options">${PATTERNS.map(([k, l]) => `<button type="button" class="parts-option${S.pat === k ? ' active' : ''}" data-pat="${k}">${l}</button>`).join('')}</div></div>`;
  $('tp-text').innerHTML = `<div class="parts-section"><p class="parts-label">車体の文字</p>
      <input type="text" id="tp-txt" class="name-input" maxlength="14" placeholder="例：いちご号（なくてもOK）" value="${esc(S.text)}" style="width:100%">
      <p class="tab-hint" id="tp-ng" style="color:#b91c1c;margin-top:6px" hidden></p></div>
    <div class="parts-section"><p class="parts-label">文字の形</p><div class="parts-options">${FONTS.map(([, l], i) => `<button type="button" class="parts-option${S.font === i ? ' active' : ''}" data-font="${i}">${l}</button>`).join('')}</div></div>
    ${colorRow('文字の色', 'c3', PRESET3)}`;
  $('tp-txt').addEventListener('input', (e) => {
    const v = e.target.value, why = window.JatchuGuard && JatchuGuard.check(v);
    $('tp-ng').hidden = !why; if (why) { $('tp-ng').textContent = `広告のような言葉（${why}）は使えません`; return; }
    S.text = v; paint();
  });
}
const panel = () => $('tram-panel');
document.addEventListener('click', (e) => {
  if (!panel() || panel().hidden || !panel().contains(e.target)) return;
  const t = e.target.closest('[data-ttab]');
  if (t) {
    panel().querySelectorAll('[data-ttab]').forEach((b) => b.classList.toggle('active', b === t));
    panel().querySelectorAll('[data-tpane]').forEach((p) => p.classList.toggle('active', p.dataset.tpane === t.dataset.ttab));
    return;
  }
  const chip = e.target.closest('.color-chip[data-key]');
  if (chip) { S[chip.dataset.key] = chip.dataset.c; paint(); render(); return; }
  const pat = e.target.closest('[data-pat]');
  if (pat) { S.pat = pat.dataset.pat; paint(); render(); return; }
  const font = e.target.closest('[data-font]');
  if (font) { S.font = +font.dataset.font; loadFont().then(paint); render(); return; }
  if (e.target.closest('#tp-more-save')) save(true);
});
document.addEventListener('input', (e) => {
  const c = e.target.closest('#tram-panel .color-input'); if (!c) return;
  S[c.dataset.key] = c.value; paint();
});
// 文字の形（Google Fonts）を読みこんでから、もう一度かく
function loadFont() {
  const [fam, , wt] = FONTS[S.font];
  return document.fonts ? document.fonts.load(`${wt} 40px ${fam}`, 'あア漢A').catch(() => {}) : Promise.resolve();
}

/* ---------- 切りかえ ---------- */
const keep = {};
const JatchuTram = window.JatchuTram = {
  active: false,
  async enter() {
    if (this.active) return;
    this.active = true;
    const name = $('work-name'), btn = $('save-btn');
    keep.name = name.value; keep.ph = name.placeholder; keep.title = document.querySelector('.page-title').textContent;
    name.value = keep.tramName || ''; name.placeholder = '電車の名前（例：いちご号）';
    btn.textContent = '保存する';
    document.querySelector('.page-title').textContent = '電車を作る';
    const back = document.querySelector('.back-link'); if (back) { keep.back = back.textContent; back.textContent = '← もどる'; }
    document.querySelector('.customize-panel:not(#tram-panel)').hidden = true;
    panel().hidden = false;
    render();
    try {
      await setup();
      if (!this.active) return;
      ED.setCharaHidden(true); tramGroup.visible = true; ED.frameModel(tramGroup);
      loadFont().then(paint);
    } catch (e) { console.error(e); alert('電車を読み込めませんでした。電波のよい所で、もう一度試してください。'); }
  },
  exit() {
    if (!this.active) return;
    this.active = false;
    const name = $('work-name');
    keep.tramName = name.value; name.value = keep.name || ''; name.placeholder = keep.ph;
    document.querySelector('.page-title').textContent = keep.title || 'キャラを作る';
    const back = document.querySelector('.back-link'); if (back && keep.back) back.textContent = keep.back;
    document.querySelector('.customize-panel:not(#tram-panel)').hidden = false;
    panel().hidden = true;
    if (tramGroup) tramGroup.visible = false;
    if (ED) ED.setCharaHidden(false);
  },
  random() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    S.c1 = pick(PRESET1); do { S.c2 = pick(PRESET2); } while (S.c2 === S.c1);
    S.pat = pick(PATTERNS)[0];
    paint(); render();
  },
  reset() {
    if (!confirm('いまの電車を消して、白い電車から作りなおしますか？')) return;
    S = { ...DEFAULT }; $('work-name').value = ''; paint(); render();
  },
  // 保存：「作る」で作った電車と同じ形で保存して、くわしく作る画面（maker.html）へ
  async save() {
    const btn = $('save-btn'), name = $('work-name').value.trim() || S.text || '自分の電車';
    const ng = window.JatchuGuard && (JatchuGuard.check(name) || JatchuGuard.check(S.text));
    if (ng) { alert('広告のような言葉（' + ng + '）は使えません'); return; }
    if (!window.JatchuDB) { alert('保存できませんでした'); return; }
    btn.disabled = true; btn.textContent = '保存中…';
    try {
      await loadFont(); paint();
      const texture = await new Promise((r) => tex.toBlob(r, 'image/jpeg', 0.85));
      const th = document.createElement('canvas'); th.width = 640; th.height = Math.round(640 * SH / SW);
      th.getContext('2d').drawImage(side, 0, 0, th.width, th.height);
      const id = JatchuDB.newId(), now = Date.now();
      await JatchuDB.put({ id, name, created: now, updated: now,
        state: { S: { ...S }, strokes: [], stickers: [], photos: {} }, photo: null, texture, marked: true, thumb: th.toDataURL('image/jpeg', 0.8) });
      JatchuDB.current = id;
      btn.textContent = '保存しました！';
      setTimeout(() => { location.href = 'maker.html?id=' + encodeURIComponent(id); }, 700);
    } catch (e) {
      console.error(e); btn.disabled = false; btn.textContent = '保存する';
      alert('保存できませんでした（プライベートブラウズでは保存できません）');
    }
  },
};
// chara.html?mode=tram で開いたときは、はじめから電車
if (new URLSearchParams(location.search).get('mode') === 'tram') {
  waitEditor().then(() => setTimeout(() => { const c = document.querySelector('.tram-chip'); if (c) c.click(); }, 0));
}
