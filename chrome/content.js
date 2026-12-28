const SKIP = ['explore', 'reels', 'reel', 'direct', 'accounts', 'p', 'stories', 'tv'];
const pageFetch = typeof content !== 'undefined' && content.fetch ? content.fetch.bind(content) : fetch.bind(window);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cookie = n => document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)'))?.[1];
let busy = false, stop = false, box, btn, info;

const username = () => {
  const m = location.pathname.match(/^\/([A-Za-z0-9._]+)\/?((followers|following)\/?)?$/);
  return m && !SKIP.includes(m[1]) ? m[1].toLowerCase() : null;
};

async function request(url, json = true) {
  for (let attempt = 1; ; attempt++) {
    if (stop) throw new Error('Đã dừng.');
    let status = 0;
    try {
      const r = await pageFetch(location.origin + url, { credentials: 'include', headers: json ? {
        'X-Requested-With': 'XMLHttpRequest', 'X-Csrftoken': cookie('csrftoken'),
        'X-Ig-App-Id': '936619743392459', 'X-Asbd-Id': '129477' } : {} });
      status = r.status;
      if (r.ok) {
        if (!json) return await r.text();
        const d = await r.json();
        if (d.status !== 'fail') return d;
      }
    } catch (e) { /* lỗi mạng hoặc trả về HTML: thử lại */ }
    if (status === 429 || status === 404 || attempt === 3)
      throw new Error(`Instagram trả lỗi ${status}. ${status === 429 ? 'Đợi vài giờ rồi quét lại.' : 'Thử tải lại trang.'}`);
    await sleep(attempt * 5000);
  }
}

// Lấy ID theo username trên URL, thử nhiều cách
function pageCount(name, kind) {
  const text = [...document.querySelectorAll('header')].map(h => h.innerText).join('\n').replace(/\n/g, ' ');
  const re = kind === 'followers'
    ? /(\d[\d.,]*)\s*(?:người theo dõi|followers)/i
    : /(?:(\d[\d.,]*)\s*(?:đang theo dõi|following)|đang theo dõi\s*(\d[\d.,]*))/i;
  const m = text.match(re);
  return m ? Number((m[1] || m[2]).replace(/\D/g, '')) : undefined;
}

async function findProfile(name) {
  const errors = [];
  const sources = [
    ['trang của mình', async () =>
      document.querySelector('a[href^="/accounts/edit"]') ? { id: cookie('ds_user_id') } : null],
    ['web_profile_info', async () => {
      const u = (await request(`/api/v1/users/web_profile_info/?username=${name}`)).data.user;
      return { id: u.id, name: u.full_name, followers: u.edge_followed_by?.count, following: u.edge_follow?.count };
    }],
    ['tìm kiếm', async () => {
      for (const url of ['/web/search/topsearch/', '/api/v1/web/search/topsearch/']) {
        try {
          const hit = (await request(`${url}?context=blended&query=${name}`)).users
            .find(x => x.user.username === name);
          if (hit) return { id: hit.user.pk, name: hit.user.full_name };
        } catch (e) { if (stop) throw e; }
      }
    }],
    ['mã trang', async () => {
      const html = await request(`/${name}/`, false);
      const m = html.match(/"profile_id":"(\d+)"/) || html.match(/profilePage_(\d+)/)
        || html.match(/instagram:\/\/user\?id=(\d+)/);
      return m && { id: m[1] };
    }]
  ];
  let found;
  for (const [label, source] of sources) {
    try {
      found = await source();
      if (found?.id) break;
      errors.push(label + ': không thấy');
    } catch (e) {
      if (stop) throw e;
      errors.push(`${label}: ${e.message.match(/lỗi (\d+)/)?.[1] || 'lỗi'}`);
    }
  }
  if (!found?.id) {
    const typed = prompt(`Không tự lấy được ID của @${name}. Nhập ID (số) nếu cậu có:`)?.trim();
    if (!/^\d+$/.test(typed || '')) throw new Error(`Không lấy được ID (${errors.join('; ')}).`);
    found = { id: typed };
  }
  const id = String(found.id);
  let info_;
  try { info_ = (await request(`/api/v1/users/${id}/info/`)).user; }
  catch (e) { if (stop) throw e; }
  if (info_?.username && info_.username !== name) throw new Error('ID này không khớp với profile đang mở.');
  return { id, user: {
    full_name: info_?.full_name ?? found.name ?? '',
    follower_count: info_?.follower_count ?? found.followers ?? pageCount(name, 'followers'),
    following_count: info_?.following_count ?? found.following ?? pageCount(name, 'following') } };
}

async function list(id, kind, total, manual) {
  const seen = new Map();
  const sizes = [50, 100, 25]; // đổi cỡ trang vì mỗi lượt có thể sót người khác nhau
  // Tự động: dưới 100 người không quét bù, cứ thêm 100 người thì thêm 1 lần
  const retries = manual ?? (total === undefined ? 1 : Math.min(10, Math.floor(total / 100)));
  for (let pass = 0; pass <= retries; pass++) {
    if (pass && seen.size >= total) break;
        let max = '';
    const cursors = new Set();
    try {
      do {
        cursors.add(max);
        const d = await request(`/api/v1/friendships/${id}/${kind}/?count=${sizes[pass % 3]}` +
          (max ? '&max_id=' + encodeURIComponent(max) : '') +
          (kind === 'followers' && pass % 2 === 0 ? '&search_surface=follow_list_page' : ''));
        for (const u of d.users || []) {
          const uid = String(u.pk ?? u.id);
          seen.set(uid, [uid, u.username, u.full_name || '', u.profile_pic_url || '']);
        }
        info.textContent = `${kind}: ${seen.size}/${total ?? '?'}` + (pass ? ` (quét bù ${pass}/${retries})` : '');
        max = d.next_max_id ? String(d.next_max_id) : '';
        await sleep(1500 + Math.random() * 1500);
      } while (max && !cursors.has(max));
    } catch (e) {
      if (stop || pass === 0) throw e;
      break; // lỗi ở lượt quét bù: giữ phần đã lấy được
    }
  }
  return [...seen.values()];
}

async function scan() {
  if (busy) { stop = true; return; }
  const name = username();
  if (!name) return;
  busy = true; stop = false; btn.textContent = 'Dừng';
  info.textContent = 'Đang lấy thông tin…';
  try {
    const { id, user } = await findProfile(name);
    const manual = (await chrome.storage.local.get('settings')).settings?.retries ?? null;
    const followers = await list(id, 'followers', user.follower_count, manual);
    const following = await list(id, 'following', user.following_count, manual);
    const totals = [user.follower_count, user.following_count];
    const summary = `${followers.length}/${totals[0] ?? '?'} follower, ${following.length}/${totals[1] ?? '?'} following`;
    const key = 'p:' + id;
    const old = (await chrome.storage.local.get(key))[key] || { scans: [] };
    old.scans.push({ t: Date.now(), followers, following, totals: totals.map(x => x ?? null) });
    await chrome.storage.local.set({ [key]: { ...old, username: name, name: user.full_name } });
    info.textContent = `Đã lưu: ${summary}` + (followers.length >= totals[0] && following.length >= totals[1] ? '' : '. Danh sách thiếu sẽ không được so sánh.');
  } catch (e) {
    info.textContent = e.message + ' Chưa lưu gì.';
  } finally { busy = false; btn.textContent = 'Scan profile này'; }
}

box = document.createElement('div');
box.id = 'idh-box';
box.innerHTML = `<style>
#idh-box{box-sizing:border-box;font-size:14px;margin:8px 0}
#idh-box .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#idh-box button{height:44px;border:0;border-radius:12px;background:rgba(120,130,145,.22);color:inherit;font:600 14px system-ui;cursor:pointer}
#idh-box button:hover{background:rgba(120,130,145,.34)}
#idh-box .info:not(:empty){margin-top:6px;font-size:12px;opacity:.7;text-align:center}
#idh-box.float{position:fixed;right:20px;bottom:90px;width:300px;z-index:2147483647;background:#25292e;color:#fff;padding:8px;border-radius:14px}
</style><div class="row"></div><div class="info"></div>`;
btn = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Scan profile này', onclick: scan });
const dash = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Mở dashboard', onclick: () => chrome.runtime.sendMessage('dashboard') });
box.querySelector('.row').append(btn, dash);
info = box.querySelector('.info');

const ACTIONS = /^(chỉnh sửa trang cá nhân|edit profile|đang theo dõi|theo dõi|theo dõi lại|đã yêu cầu|nhắn tin|following|follow|follow back|requested|message)$/i;

// Chèn dưới hàng nút: thử từng cấp, chỉ nhận chỗ không làm méo nút gốc
let placedAfter;
function place() {
  if (placedAfter?.isConnected && box.previousElementSibling === placedAfter) return; // đã đúng chỗ thì giữ nguyên
  box.remove();
  const anchor = [...document.querySelectorAll('main header a, main header button, main header [role="button"], main a[href^="/accounts/edit"]')]
    .find(e => ACTIONS.test(e.innerText.trim()));
  if (anchor) {
    const before = anchor.getBoundingClientRect();
    box.className = '';
    for (let row = anchor; row.parentElement && !['MAIN', 'HEADER', 'BODY'].includes(row.tagName); row = row.parentElement) {
      box.style.width = row.offsetWidth > 250 ? row.offsetWidth + 'px' : '300px';
      row.after(box);
      const now = anchor.getBoundingClientRect();
      const below = box.getBoundingClientRect().top >= row.getBoundingClientRect().bottom - 4;
      if (below && Math.abs(now.width - before.width) < 2 && Math.abs(now.height - before.height) < 2) {
        placedAfter = row;
        return;
      }
      box.remove();
    }
  }
  placedAfter = null;
  box.className = 'float';
  box.style.width = '';
  document.body.append(box);
}

let last;
setInterval(() => {
  const n = username();
  if (!n && !busy) { box.remove(); last = n; return; }
  if (!busy && n !== last) { last = n; info.textContent = ''; box.remove(); }
  place();
}, 800);
