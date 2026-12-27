let data = {}, current, picked, query = '';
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
  const s = p.scans[i], prev = p.scans[i - 1];

  const select = el('select', { onchange: e => { picked = Number(e.target.value); render(); } },
    ...p.scans.map((x, n) => el('option', { value: x.t, selected: n === i }, `Lần ${n + 1}: ${when(x.t)}`)).reverse());
  const search = el('input', { placeholder: 'Tìm username', value: query,
    oninput: e => { query = e.target.value.toLowerCase(); filter(); } });
  const bar = el('div', { className: 'bar' }, el('h2', {}, '@' + p.username), search, select,
    el('button', { onclick: () => downloadCSV(p, s) }, 'Xuất CSV'),
    el('button', { onclick: async () => {
      if (!confirm('Xóa lần quét này?')) return;
      p.scans.splice(i, 1);
      if (p.scans.length) await chrome.storage.local.set({ [current]: p });
      else await chrome.storage.local.remove(current);
    } }, 'Xóa lần này'),
    el('button', { onclick: () => confirm('Xóa hết dữ liệu profile này?') && chrome.storage.local.remove(current) }, 'Xóa profile'));

  const short = ['followers', 'following'].map((k, n) => s.totals?.[n] > s[k].length
    ? `${k} thiếu ${s.totals[n] - s[k].length}` : '').filter(Boolean).join(', ');
  const note = el('p', {}, (prev ? `So với lần quét ${when(prev.t)}.` : 'Đây là cột mốc đầu tiên.') +
    (short ? ` Lần này ${short} so với số trên profile.` : ''));

  const diff = (k, a, b) => prev ? [
    ...part(a, minus(s[k], prev[k]), 'add'), ...part(b, minus(prev[k], s[k]), 'del')
  ] : [...part(a, null, 'add', 'Cần quét thêm một lần.'), ...part(b, null, 'del', 'Cần quét thêm một lần.')];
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
