let data = {}, current, picked, query = '', forced = null;
const nav = document.querySelector('nav'), main = document.querySelector('main');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const when = t => new Date(t).toLocaleString('vi-VN');
const minus = (a, b) => { const s = new Set(b.map(x => x[0])); return a.filter(x => !s.has(x[0])); };

function row([, u, name, pic]) {
  const av = el('span', { className: 'av' }, u[0].toUpperCase());
  if (pic) {
    const img = el('img', { referrerPolicy: 'no-referrer', crossOrigin: 'anonymous', loading: 'lazy', alt: '' });
    img.onerror = () => img.remove();
    img.src = pic;
    av.append(img);
  }
  return el('a', { href: `https://www.instagram.com/${u}/`, target: '_blank' },
    av, el('span', { className: 't' }, u, el('small', {}, name)));
}
function part(title, users, cls = '', empty = 'Không có ai.') {
  return [el('h3', { className: cls }, title, el('span', {}, users ? String(users.length) : '')),
    ...(users?.length ? users.map(row) : [el('p', {}, empty)])];
}
const filter = () => main.querySelectorAll('section a').forEach(a => a.hidden = !a.textContent.toLowerCase().includes(query));

function downloadCSV(p, s) {
  const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['loai', 'username', 'ho_ten'], ...['following', 'followers'].flatMap(k => s[k].map(x => [k, x[1], x[2]]))];
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' });
  el('a', { href: URL.createObjectURL(blob), download: p.username + '.csv' }).click();
}

function render() {
  const keys = Object.keys(data).filter(k => k.startsWith('p:'));
  if (!data[current]) current = keys[0];
  nav.replaceChildren(...keys.map(k => {
    const b = el('button', { onclick: () => { current = k; picked = null; render(); } }, '@' + data[k].username);
    b.setAttribute('aria-pressed', k === current);
    return b;
  }));
  const p = data[current];
  if (!p) return main.replaceChildren(el('p', {}, 'Chưa có dữ liệu. Mở một profile Instagram rồi bấm Scan.'));
  let i = p.scans.findIndex(s => s.t === picked);
  if (i < 0) i = p.scans.length - 1;
  const s = p.scans[i];

  const select = el('select', { onchange: e => { picked = Number(e.target.value); render(); } },
    ...p.scans.map((x, n) => el('option', { value: x.t, selected: n === i }, `Lần ${n + 1}: ${when(x.t)}`)).reverse());
  const search = el('input', { placeholder: 'Tìm username', value: query,
    oninput: e => { query = e.target.value.toLowerCase(); filter(); } });
  const bar = el('div', { className: 'bar' }, el('h2', {}, '@' + p.username), search, select,
    el('button', { onclick: () => downloadCSV(p, s) }, 'Xuất CSV'),
    el('button', { disabled: i === 0, ariaPressed: String(forced === current + s.t), title: 'So với lần quét ngay trước, kể cả khi quét thiếu',
      onclick: () => { forced = forced === current + s.t ? null : current + s.t; render(); } }, 'So sánh với lần trước'),
    el('button', { onclick: async () => {
      if (!confirm('Xóa lần quét này?')) return;
      p.scans.splice(i, 1);
      if (p.scans.length) await chrome.storage.local.set({ [current]: p });
      else await chrome.storage.local.remove(current);
    } }, 'Xóa lần này'),
    el('button', { onclick: () => confirm('Xóa hết dữ liệu profile này?') && chrome.storage.local.remove(current) }, 'Xóa profile'));

  // Chỉ so sánh danh sách đủ số: lần này đủ, và lấy lần đủ gần nhất trước đó
  const full = (x, k) => { const t = x.totals?.[k === 'followers' ? 0 : 1]; return t != null && x[k].length >= t; };
  const short = ['followers', 'following'].filter(k => !full(s, k)).map(k => {
    const t = s.totals?.[k === 'followers' ? 0 : 1];
    return t != null ? `${k} thiếu ${t - s[k].length}` : `${k} không rõ tổng số`;
  }).join(', ');
  const force = i > 0 && forced === current + s.t;
  const note = el('p', {}, force
    ? `Đang so với lần ngay trước. ${short ? `Lần này ${short}. ` : ''}Nếu lần nào quét thiếu, người bị sót có thể hiện nhầm là mới hoặc đã bỏ.`
    : short ? `Lần này ${short}, nên phần đó không được so sánh. Bấm "So sánh với lần trước" nếu vẫn muốn xem.` : 'Lần này quét đủ.');

  const diff = (k, a, b) => {
    const base = force ? p.scans[i - 1] : p.scans.slice(0, i).reverse().find(x => full(x, k));
    const why = force ? '' : !full(s, k) ? 'Quét chưa đủ, không so sánh.' : !base ? 'Đây là mốc đủ đầu tiên.' : '';
    if (why) return [...part(a, null, 'add', why), ...part(b, null, 'del', why)];
    const since = 'Không có ai.';
    return [el('p', {}, 'So với ' + when(base.t)),
      ...part(a, minus(s[k], base[k]), 'add', since), ...part(b, minus(base[k], s[k]), 'del', since)];
  };
  const cols = el('div', { className: 'cols' },
    el('section', {}, ...part('Following', s.following)),
    el('section', {}, ...part('Follower', s.followers)),
    el('section', {}, ...diff('following', 'Following mới', 'Đã bỏ following')),
    el('section', {}, ...diff('followers', 'Follower mới', 'Đã unfollow')));
  main.replaceChildren(bar, note, cols);
  filter();
}
const load = async () => { data = await chrome.storage.local.get(null); render(); };
chrome.storage.onChanged.addListener(load);
load();
document.getElementById('toggle').onclick = e => {
  e.target.textContent = document.body.classList.toggle('nosnow') ? 'Bật tuyết' : 'Tắt tuyết';
};

const form = document.querySelector('#settings form'), retries = document.getElementById('retries');
chrome.storage.local.get('settings').then(({ settings }) => {
  if (settings?.retries == null) return;
  form.elements.mode.value = 'manual';
  retries.value = settings.retries;
});
retries.onfocus = () => form.elements.mode.value = 'manual';
form.oninput = () => document.getElementById('saved').textContent = '';
form.onsubmit = async e => {
  e.preventDefault();
  const n = form.elements.mode.value === 'manual' ? Math.min(10, Math.max(0, Math.round(Number(retries.value)))) : null;
  await chrome.storage.local.set({ settings: { retries: n } });
  if (n !== null) retries.value = n;
  document.getElementById('saved').textContent = 'Đã áp dụng cho lần scan sau.';
};
