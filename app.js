// 日隱陳設 — 前台程式。API 是 Cloudflare Worker 網址（後端＋D1 資料庫）
const API = 'https://tight-truth-9640.bin-086.workers.dev';
const $ = s => document.querySelector(s), sh = $('#sh');
const V = ['home', 'shop', 'journal', 'partner', 'about'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#dedcd7"/><text x="200" y="210" font-size="20" text-anchor="middle" fill="#8a857c" font-family="sans-serif" letter-spacing="6">照片待補</text></svg>');
const src = p => !p ? PH : p.startsWith('/img/') ? API + p : p;
const fmtDate = d => d ? new Date(d).toLocaleDateString('zh-TW') : '';
let items = [], posts = [], comments = [], cats = ['全部'], lat = [];
let bag = new Set(), cat = '全部', q = '', srt = 'default', mode = 'swipe', list = [], view = [], cur = 0;

// 匿名代碼（防洗版用，不含個資）
let uid = '';
try { uid = localStorage.getItem('sh_uid') || ''; if (!uid) { uid = crypto.randomUUID(); localStorage.setItem('sh_uid', uid) } } catch { uid = crypto.randomUUID() }

const price = x => x.hold ? '暫不販售' : x.price == null ? '待確認' : 'NT$ ' + Number(x.price).toLocaleString();
const card = (x, h) => `<div class="c" onclick="show('${x.id}'${h ? ',1' : ''})"><img src="${esc(src(x.img))}" alt="${esc(x.name)}" loading="lazy"><h3>${esc(x.name)}</h3><p>${price(x)}</p></div>`;

function route() {
  let h = location.hash.slice(1); if (!V.includes(h)) h = 'home';
  V.forEach(v => { $('#v-' + v).classList.toggle('on', v == h); $('#t-' + v).classList.toggle('on', v == h) }); scrollTo(0, 0)
}
addEventListener('hashchange', route); route();

async function load() {
  const [base, seedPosts] = await Promise.all([fetch('items.json?v=20261204b').then(r => r.json()), fetch('posts.json?v=20261204b').then(r => r.json()).catch(() => [])]);
  let live = { items: [], posts: [], comments: [] };
  try {
    const r = await fetch(API + '/api/all');
    const j = await r.json(); if (j.ok) live = j;
  } catch (e) { console.warn('後端暫時連不到，先顯示網頁內建資料', e) }
  const map = new Map(base.map(x => [x.id, { ...x, status: 'active' }]));
  live.items.forEach(x => {
    const o = map.get(x.id) || {};
    const n = { ...o }; Object.entries(x).forEach(([k, v]) => { if (v !== null && v !== '' && v !== undefined) n[k] = v });
    if (!map.has(x.id) && !x.name) return;
    map.set(x.id, n);
  });
  items = [...map.values()].filter(x => x.status !== 'hidden').sort((a, b) => a.id.localeCompare(b.id));
  posts = (live.posts || []).concat(seedPosts.filter(s => !(live.posts || []).some(p => p.id == s.id))); comments = live.comments || [];
  cats = ['全部', ...new Set(items.map(x => x.cat))];
  lat = items.filter(x => !x.hold && x.img).slice(-3).reverse();
  $('#latest').innerHTML = lat.map(x => card(x, 1)).join('');
  render(); renderPosts();
}

function render() {
  list = items.filter(x => (cat == '全部' || x.cat == cat) && (x.name + x.id).toLowerCase().includes(q.toLowerCase()));
  if (srt == 'default') list.sort((a, b) => (!!b.img - !!a.img) || b.id.localeCompare(a.id)); else list.sort((a, b) => srt == 'low' ? (a.price ?? 1e9) - (b.price ?? 1e9) : (b.price ?? 0) - (a.price ?? 0));
  const L = $('#list'); L.innerHTML = list.map(x => card(x)).join('') || '<p>沒有符合的物件</p>'; L.className = mode; L.scrollLeft = 0;
  $('#n').textContent = `老物選集 · ${list.length} 件` + (mode == 'swipe' ? ' · 左右滑動 →' : '');
  const C = $('#chips'), s = C.scrollLeft; C.innerHTML = cats.map((c, i) => `<button class="chip${c == cat ? ' on' : ''}" onclick="setCat(${i})">${esc(c)}</button>`).join(''); C.scrollLeft = s
}
function setCat(i) { cat = cats[i]; render() }
$('#q').oninput = e => { q = e.target.value; render() }; $('#srt').onchange = e => { srt = e.target.value; render() };
$('#vm').onclick = e => { mode = mode == 'swipe' ? 'gridv' : 'swipe'; e.target.textContent = mode == 'swipe' ? '格狀' : '橫滑'; render() };

function renderPosts() {
  $('#posts').innerHTML = posts.length ? posts.map(p => `<div class="post" onclick="showPost('${p.id}')">${p.cover ? `<img src="${esc(src(p.cover))}" alt="${esc(p.title)}" loading="lazy">` : '<img alt="">'}<div><small>${esc(p.tag || 'JOURNAL')} · ${fmtDate(p.created)}</small><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p></div></div>`).join('')
    : '<p class="empty">第一篇日誌準備中。</p>';
}

document.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (!b) return; const v = b.closest('.v'); v.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x == b)); v.querySelectorAll('.pn').forEach(p => p.classList.toggle('on', p.dataset.n == b.dataset.t)) });
sh.addEventListener('click', e => { if (e.target == sh) sh.close() });
function cl() { sh.close() }
// 寬螢幕：詳情改成右側面板，主畫面同步縮窄；手機：維持底部抽屜
const wide = matchMedia('(min-width:900px)');
function sheet(h) {
  $('#sb').innerHTML = '<button class="x" onclick="cl()" aria-label="關閉">×</button>' + h;
  if (!sh.open) { if (wide.matches) { sh.classList.add('side'); sh.show(); document.body.classList.add('panel') } else { sh.classList.remove('side'); sh.showModal() } }
  sh.scrollTop = 0
}
sh.addEventListener('close', () => document.body.classList.remove('panel'));
addEventListener('keydown', e => { if (e.key == 'Escape' && sh.open) sh.close() });
function show(id, h) { view = h ? lat : list; cur = view.findIndex(x => x.id == id); detail() }
function step(d) { cur = (cur + d + view.length) % view.length; detail() }

// 留言區
function cmBox(target) {
  const l = comments.filter(c => c.target == target);
  return `<div class="cm"><h3>留言 · ${l.length}</h3><div id="cml">${l.map(cmItem).join('') || '<p class="hint">還沒有留言，留下第一則吧。</p>'}</div>
  <form class="cmf" onsubmit="sendCm(event,'${target}')"><input name="name" maxlength="20" placeholder="暱稱（選填）"><textarea name="text" maxlength="500" required placeholder="想問品況、尺寸，或分享你的想法…"></textarea><input class="hp" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn" type="submit">送出留言</button><small>留言會公開顯示，請勿留下電話等個資。</small><p class="st" id="cms" aria-live="polite"></p></form></div>`
}
const cmItem = c => `<div class="cmi"><b>${esc(c.name)}</b><time>${fmtDate(c.created)}</time><p>${esc(c.text)}</p></div>`;
async function sendCm(e, target) {
  e.preventDefault(); const f = e.target, fd = new FormData(f), st = $('#cms'), btn = f.querySelector('button');
  btn.disabled = true; st.textContent = '送出中…';
  try {
    const r = await fetch(API + '/api/comment', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ target, name: fd.get('name'), text: fd.get('text'), hp: fd.get('hp'), uid }) });
    const j = await r.json();
    if (!j.ok) { st.textContent = j.msg || '送出失敗'; return }
    comments.push(j.comment); f.reset(); st.textContent = '已送出，謝謝你的留言。';
    const box = $('#cml'); if (box.querySelector('.hint')) box.innerHTML = ''; box.insertAdjacentHTML('beforeend', cmItem(j.comment));
    f.parentElement.querySelector('h3').textContent = '留言 · ' + comments.filter(c => c.target == target).length;
  } catch { st.textContent = '網路連線失敗，請稍後再試。' } finally { btn.disabled = false }
}

function detail() {
  const x = view[cur], m = [[x.img, '商品展示影像']]; if (x.real) m.push([x.real, '實物照片']);
  sheet(`<div class="nv"><button onclick="step(-1)" aria-label="上一件">‹</button><span>${cur + 1} / ${view.length}</span><button onclick="step(1)" aria-label="下一件">›</button></div><div class="slides">${m.map(([k, c]) => `<figure><img src="${esc(src(k))}" alt="${esc(x.name)}"><figcaption>${c}${m.length > 1 ? ' · 左右滑動切換' : ''}</figcaption></figure>`).join('')}</div><div class="tag" style="margin-top:10px">${x.id} / ${esc(x.cat)}</div><h2>${esc(x.name)}</h2><p class="pr">${price(x)}</p><p>${esc(x.note)}</p><small>尺寸、年代、產地及配送方式：待確認。</small>${x.hold ? '' : `<button class="btn full" onclick="tog('${x.id}')">${bag.has(x.id) ? '移出詢問清單' : '加入詢問清單'}</button>`}${cmBox(x.id)}`)
}
function showPost(id) {
  const p = posts.find(x => x.id == id); if (!p) return;
  sheet(`${p.cover ? `<div class="slides"><figure><img src="${esc(src(p.cover))}" alt="${esc(p.title)}"></figure></div>` : ''}<div class="tag" style="margin-top:10px">${esc(p.tag || 'JOURNAL')} · ${fmtDate(p.created)}</div><h2>${esc(p.title)}</h2><div class="article">${esc(p.body)}</div>${(p.images || []).length ? `<div class="gal">${p.images.map(i => `<img src="${esc(src(i))}" alt="" loading="lazy">`).join('')}</div>` : ''}${cmBox(p.id)}`)
}
function tog(id, b) { bag.has(id) ? bag.delete(id) : bag.add(id); $('#count').textContent = bag.size; b ? showBag() : detail() }
function showBag() {
  const l = [...bag].map(id => items.find(x => x.id == id)).filter(Boolean);
  sheet('<h2>詢問清單</h2>' + (l.length ? l.map(x => `<div class="bi"><span>${x.id} ${esc(x.name)}<small>${price(x)}</small></span><button onclick="tog('${x.id}',1)">移除</button></div>`).join('') + `<textarea id="msg" readonly rows="${l.length + 2}">您好，我想詢問以下物件：\n${l.map(x => x.id + ' ' + esc(x.name)).join('\n')}</textarea><button class="btn full" onclick="cp()">複製詢問內容</button><p id="cps"></p>` : '<p>尚未加入物件。在物件頁點「加入詢問清單」即可。</p>'))
}
async function cp() { const m = $('#msg'); m.select(); try { await navigator.clipboard.writeText(m.value); $('#cps').textContent = '已複製詢問內容。' } catch { $('#cps').textContent = '請手動複製上方文字。' } }
function openForm() { sheet($('#ft').innerHTML) }
document.addEventListener('submit', async e => {
  if (e.target.id != 'partner-form') return; e.preventDefault(); const f = new FormData(e.target), o = $('#partner-output'), t = $('#partner-status');
  o.value = ['您好，我想洽詢日隱陳設合作。', '店家／聯絡人：' + f.get('name'), '聯絡方式：' + f.get('contact'), '合作類型：' + f.get('type'), '所在地：' + f.get('location'), '需求：' + f.get('notes')].join('\n'); o.hidden = false; o.select();
  try { await navigator.clipboard.writeText(o.value); t.textContent = '已複製詢問內容，請自行傳送給品牌。' } catch { t.textContent = '詢問內容已產生，請手動複製。' }
});
load();
