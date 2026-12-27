
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc,
  query, where, writeBatch, serverTimestamp, arrayUnion, arrayRemove }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { firebaseConfig } from "./config.js";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

/* ---------- মুদ্রা ও সাধারণ ---------- */
const CURRENCIES = {
  BDT: { sym: '৳', bn: 'বাংলাদেশি টাকা', en: 'Bangladeshi Taka' },
  INR: { sym: '₹', bn: 'ভারতীয় রূপি', en: 'Indian Rupee' },
  USD: { sym: '$', bn: 'মার্কিন ডলার', en: 'US Dollar' },
  EUR: { sym: '€', bn: 'ইউরো', en: 'Euro' },
  GBP: { sym: '£', bn: 'ব্রিটিশ পাউন্ড', en: 'British Pound' },
  CNY: { sym: '¥', bn: 'চীনা RMB', en: 'Chinese Yuan (RMB)' },
  JPY: { sym: '¥', bn: 'জাপানি ইয়েন', en: 'Japanese Yen' },
  AED: { sym: 'د.إ', bn: 'সংযুক্ত আরব আমিরাত দিরহাম', en: 'UAE Dirham' },
  SAR: { sym: '﷼', bn: 'সৌদি রিয়াল', en: 'Saudi Riyal' },
  MYR: { sym: 'RM', bn: 'মালয়েশীয় রিঙ্গিত', en: 'Malaysian Ringgit' },
  SGD: { sym: 'S$', bn: 'সিঙ্গাপুর ডলার', en: 'Singapore Dollar' },
  THB: { sym: '฿', bn: 'থাই বাথ', en: 'Thai Baht' },
  NPR: { sym: 'रू', bn: 'নেপালি রুপি', en: 'Nepalese Rupee' },
  AUD: { sym: 'A$', bn: 'অস্ট্রেলীয় ডলার', en: 'Australian Dollar' },
  CAD: { sym: 'C$', bn: 'কানাডিয়ান ডলার', en: 'Canadian Dollar' },
};
const MSG_DEFAULT = {
  fund: 'প্রিয় {নাম}, ট্যুর: {ট্যুর}।\nআপনার মোট জমা: {জমা} {মুদ্রা}\nআপনার ভাগের খরচ: {ভাগ} {মুদ্রা}\nঅবস্থা: {ফলাফল}\nধন্যবাদ।',
  share: 'প্রিয় {নাম}, ট্যুর: {ট্যুর} এর খরচে আপনার ভাগ: {ভাগ} {মুদ্রা}।\nধন্যবাদ।',
  custom: 'প্রিয় {নাম}, ',
};
// Put your social page links here. Empty ones are hidden automatically.
const SOCIAL = { facebook: '', youtube: '', instagram: '', tiktok: '', github: '' };
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, '');
const APP_TITLE = 'Tour Fund Management System · ট্যুর খরচ ও ফান্ড ব্যবস্থাপনা';
const SOCIAL_LABEL = { facebook: 'Facebook', youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', github: 'GitHub' };
function shareButtons() {
  const u = encodeURIComponent(APP_URL), t = encodeURIComponent(APP_TITLE);
  const btn = (href, label, cls) => '<a class="sb ' + cls + '" href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  const social = Object.keys(SOCIAL).filter(k => SOCIAL[k]).map(k => btn(esc(SOCIAL[k]), SOCIAL_LABEL[k], 'soc')).join('');
  return '<div class="sharebar"><div class="sharerow">' +
    btn('https://wa.me/?text=' + t + '%20' + u, 'WhatsApp', 'wa') +
    btn('https://www.facebook.com/sharer/sharer.php?u=' + u, 'Facebook', 'fb') +
    btn('https://twitter.com/intent/tweet?text=' + t + '&url=' + u, 'X', 'x') +
    '<button class="sb cp" id="btnCopyLink" type="button"><span class="bnx">লিংক কপি</span><span class="enx">Copy link</span></button>' +
    '</div>' + (social ? '<div class="socrow">' + social + '</div>' : '') + '</div>';
}
document.addEventListener('click', e => {
  if (!e.target.closest('#btnCopyLink')) return;
  navigator.clipboard.writeText(APP_URL).then(() => toast('লিংক কপি হয়েছে / Link copied')).catch(() => toast('কপি হয়নি', true));
});
function shareBarHtml() { return shareButtons(); }
const STATUS_LABEL = { upcoming: 'আসন্ন', ongoing: 'চলছে', ended: 'সমাপ্ত', settled: 'হিসাব মিটেছে' };
let ME = '', UID = '', PHOTO = '', JOINED_N = 0, PROF = {}, CUR = null, COLORS = ['#2196f3','#1f3864','#ff4da6','#7ac943','#ffb300','#8e63e6','#00bcd4','#ef5350'];
let CUR_MSG = { ...MSG_DEFAULT };

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const today = () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
const bdate = s => { const p = String(s).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; };
const lower = s => String(s || '').trim().toLowerCase();
const curCode = () => (CUR && CUR.currency) || PROF.currency || 'BDT';
const sym = () => (CURRENCIES[curCode()] || CURRENCIES.BDT).sym;
const money = n => sym() + ' ' + fmt(n);
const initial = s => (String(s || '?').trim().charAt(0) || '?').toUpperCase();

let tt;
function toast(m, err) { const t = $('toast'); t.textContent = m; t.className = 'show' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = '', 3400); }
function busy(on) { $('busy').className = on ? 'busyline on' : 'busyline'; document.querySelectorAll('.btn').forEach(b => b.disabled = on); }
async function run(fn, okMsg) {
  busy(true);
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; }
  catch (e) { console.error(e); toast((e.message || String(e)).replace(/^Firebase:\s*/, ''), true); throw e; }
  finally { busy(false); }
}
function fillCurSelect(el, selected) {
  el.innerHTML = Object.keys(CURRENCIES).map(k => '<option value="' + k + '"' + (k === selected ? ' selected' : '') + '>' + esc(k + ' ' + CURRENCIES[k].sym + ' — ' + CURRENCIES[k].bn + ' / ' + CURRENCIES[k].en) + '</option>').join('');
}

/* ---------- হিসাব ---------- */
function compute() {
  const mem = CUR.members, r = { paid: {}, cnt: {}, det: {}, share: {}, items: {} };
  mem.forEach(m => { r.paid[m.id] = 0; r.cnt[m.id] = 0; r.det[m.id] = []; r.share[m.id] = 0; r.items[m.id] = []; });
  let td = 0, te = 0;
  CUR.deposits.forEach(d => { if (r.paid[d.memberId] === undefined) return; r.paid[d.memberId] += d.amount; r.cnt[d.memberId]++; r.det[d.memberId].push(d); td += d.amount; });
  CUR.expenses.forEach(e => {
    te += e.amount;
    const ids = (e.memberIds || []).filter(id => r.share[id] !== undefined);
    if (!ids.length) { e.per = 0; e.who = '-'; return; }
    e.per = e.amount / ids.length;
    e.who = e.all ? 'সবাই (' + ids.length + ' জন)' : ids.map(nameOf).join(', ');
    ids.forEach(id => { r.share[id] += e.per; r.items[id].push({ date: e.date, desc: e.desc, total: e.amount, part: e.per }); });
  });
  r.totDep = td; r.totExp = te;
  r.shown = mem.filter(m => m.active || r.paid[m.id] > 0 || r.share[m.id] > 0).map(m => m.id);
  return r;
}
const nameOf = id => (CUR.members.find(m => m.id === id) || { name: '?' }).name;
const tagOf = id => { const m = CUR.members.find(x => x.id === id); return m && !m.active ? ' (বাদ)' : ''; };
function resultOf(p, s) { const d = p - s, rd = Math.round(d); if (rd > 0) return { cls: 'pos', txt: 'ফেরত পাবে ' + money(d) }; if (rd < 0) return { cls: 'neg', txt: 'আরও দিতে হবে ' + money(-d) }; return { cls: '', txt: 'মিটে গেছে' }; }

/* ---------- চার্ট ---------- */
function pie(items, colors, ct, cv) {
  const tot = items.reduce((a, x) => a + x.value, 0), cx = 110, cy = 110, R = 98, r = 58;
  let svg = '<svg viewBox="0 0 220 220" class="pie" role="img">';
  if (!(tot > 0)) return svg + '<circle cx="110" cy="110" r="78" fill="none" stroke="#e3e8f1" stroke-width="40"/><text class="ct1" x="110" y="115">তথ্য নেই</text></svg>';
  let big = 0; items.forEach((x, i) => { if (x.value > items[big].value) big = i; });
  let a0 = -Math.PI / 2;
  items.forEach((x, i) => {
    if (!(x.value > 0)) return;
    const f = x.value / tot, a1 = a0 + Math.min(f, 0.9999) * 2 * Math.PI, am = (a0 + a1) / 2, large = (a1 - a0) > Math.PI ? 1 : 0;
    const P = (rad, a) => (cx + rad * Math.cos(a)).toFixed(2) + ' ' + (cy + rad * Math.sin(a)).toFixed(2);
    const d = 'M' + P(R, a0) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + P(R, a1) + ' L' + P(r, a1) + ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + P(r, a0) + ' Z';
    const tr = (i === big && items.length > 1) ? ' transform="translate(' + (7 * Math.cos(am)).toFixed(2) + ' ' + (7 * Math.sin(am)).toFixed(2) + ')"' : '';
    svg += '<g' + tr + '><path d="' + d + '" fill="' + colors[i % colors.length] + '" stroke="#fff" stroke-width="3"/>';
    if (f >= 0.06) { const lr = (R + r) / 2; svg += '<text class="pc" text-anchor="middle" dominant-baseline="central" x="' + (cx + lr * Math.cos(am)).toFixed(2) + '" y="' + (cy + lr * Math.sin(am)).toFixed(2) + '">' + Math.round(f * 100) + '%</text>'; }
    svg += '</g>'; a0 = a1;
  });
  return svg + '<circle cx="110" cy="110" r="' + (r - 5) + '" fill="#fff"/><text class="ct1" x="110" y="105">' + esc(ct) + '</text><text class="ct2" x="110" y="125">' + esc(cv) + '</text></svg>';
}
function legend(items, colors) {
  const tot = items.reduce((a, x) => a + x.value, 0);
  return '<ul class="lg">' + items.map((x, i) => { const p = tot > 0 ? Math.round(x.value / tot * 100) : 0; return '<li><i style="background:' + colors[i % colors.length] + '"></i><span>' + esc(x.label) + '</span><b>' + fmt(x.value) + '</b><em>' + p + '%</em></li>'; }).join('') + '</ul>';
}
const chart = (id, items, colors, ct, cv) => { $(id).innerHTML = pie(items, colors, ct, cv) + legend(items, colors); };
function groupItems(list) {
  list = list.slice().sort((a, b) => b.value - a.value);
  if (list.length > 6) { const rest = list.slice(5).reduce((a, x) => a + x.value, 0); list = list.slice(0, 5).concat([{ label: 'অন্যান্য', value: rest }]); }
  return list;
}

/* ---------- হেডার ও ফুটার ---------- */
function avatarHtml(name, kind) {
  const src = PHOTO || ('images/' + (kind === 'manager' ? 'manager' : 'member') + '.svg');
  return '<img class="avimg" src="' + esc(src) + '" alt="' + esc(name || 'profile') + '" referrerpolicy="no-referrer" data-kind="' + (kind === 'manager' ? 'manager' : 'member') + '">';
}
// if a photo fails to load, fall back to the cartoon for that role
document.addEventListener('error', e => {
  const im = e.target;
  if (im && im.tagName === 'IMG' && im.classList.contains('avimg') && !im.dataset.fb) {
    im.dataset.fb = '1';
    im.src = 'images/' + (im.dataset.kind === 'manager' ? 'manager' : 'member') + '.svg';
  }
}, true);
// Tour name in the active language (English name when EN is selected, if set)
function tourTitle() {
  if (!CUR) return '';
  const en = document.documentElement.lang === 'en';
  return en && CUR.nameEn ? CUR.nameEn : CUR.name;
}
function renderTitle() {
  if (!CUR || !$('tName')) return;
  $('tName').textContent = tourTitle();
  const other = document.documentElement.lang === 'en' ? CUR.name : CUR.nameEn;
  if (other && other !== tourTitle()) $('tName').insertAdjacentHTML('beforeend', '<small class="tnen">' + esc(other) + '</small>');
}
const ICON = {
  user: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
  chat: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  logout: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>'
};
function ensureMenu() {
  if (!$('menu')) document.body.insertAdjacentHTML('beforeend', '<div id="menu" class="menu" hidden></div>');
}
function closeMenu() { const m = $('menu'); if (m) m.hidden = true; const b = $('burger'); if (b) b.setAttribute('aria-expanded', 'false'); }
function openMenuWith(items) {
  ensureMenu();
  const m = $('menu');
  m.innerHTML = items.map(it => it.sep ? '<div class="msep"></div>' :
    '<button class="mitem" data-act="' + it.act + '" type="button"' + (it.id ? ' id="' + it.id + '"' : '') + '><span class="mi">' + it.icon + '</span><span>' +
    '<span class="bnx">' + it.bn + '</span><span class="enx">' + it.en + '</span></span></button>').join('');
}
function renderMenu() {
  ensureMenu();
  const isMgr = CUR ? CUR.role === 'manager' : DASH.length > 0;
  const items = [];
  if (!CUR) {
    items.push({ act: 'profile', icon: ICON.user, bn: 'আমার প্রোফাইল', en: 'My profile' });
    items.push({ act: 'new', icon: ICON.plus, bn: 'নতুন ট্যুর', en: 'New tour' });
    items.push({ act: 'restore', icon: ICON.upload, bn: 'JSON থেকে ফেরত', en: 'Restore from JSON' });
    items.push({ sep: true });
    items.push({ act: 'lang', icon: ICON.globe, bn: 'ভাষা পরিবর্তন', en: 'Change language', id: '' });
  } else {
    items.push({ act: 'lang', icon: ICON.globe, bn: 'ভাষা পরিবর্তন', en: 'Change language' });
    if (isMgr) {
      items.push({ act: 'whatsapp', icon: ICON.chat, bn: 'WhatsApp বার্তা', en: 'WhatsApp messages' });
      items.push({ act: 'settings', icon: ICON.gear, bn: 'সেটিংস', en: 'Settings' });
    }
    items.push({ act: 'myacc', icon: ICON.user, bn: 'আমার হিসাব', en: 'My account' });
  }
  items.push({ sep: true });
  items.push({ act: 'logout', icon: ICON.logout, bn: 'লগআউট', en: 'Log out' });
  openMenuWith(items);
  // data-langt on the language item keeps its label in sync with translateDom
  // language item uses the menu handler only (no data-langt, which would toggle twice)
}
document.addEventListener('click', e => {
  const b = e.target.closest('#burger');
  if (b) { ensureMenu(); const m = $('menu'); const open = m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', String(open)); return; }
  const it = e.target.closest('#menu [data-act]');
  if (it) {
    const act = it.dataset.act;
    closeMenu();
    if (act === 'profile') openSheet($('panProf'), 'আমার প্রোফাইল / My profile');
    if (act === 'new') openSheet($('panNew'), 'নতুন ট্যুর / New tour');
    if (act === 'restore') openSheet($('panImp'), 'JSON থেকে ফেরত / Restore from JSON');
    if (act === 'lang') setLang(LANG === 'en' ? 'bn' : 'en');
    if (act === 'whatsapp' || act === 'settings') { showTab('mgr'); showSub(act === 'whatsapp' ? 'msg' : 'set'); }
    if (act === 'myacc') showTab('prof');
    if (act === 'logout') signOut(auth).then(() => toast('লগআউট হয়েছে / Logged out')).catch(() => {});
    return;
  }
  if (!e.target.closest('#menu') && !e.target.closest('#burger')) closeMenu();
});
function renderHeader() {
  if (!ME) { $('hdr').innerHTML = '<div class="hwrap"><div class="hl"><div class="avatar">ট</div><div class="hname"><div class="nm">Tour Fund Management System</div><div class="desig"><span class="bnx">লগইন করুন</span><span class="enx">Please log in</span></div></div></div></div>'; return; }
  const isMgr = CUR ? CUR.role === 'manager' : DASH.length > 0;
  let name = PROF.name || ME.split('@')[0], mobile = PROF.mobile || '', tour = '';
  if (CUR) {
    tour = tourTitle();
    if (isMgr) { name = CUR.managerName || name; mobile = CUR.managerMobile || mobile; }
    else { const me = CUR.members.find(m => lower(m.email) === ME); name = me ? me.name : name; mobile = (me && me.mobile) || mobile; }
  }
  const desig = isMgr ? '<span class="bnx">ম্যানেজার</span><span class="enx">Manager</span>' : '<span class="bnx">সদস্য</span><span class="enx">Member</span>';
  $('hdr').innerHTML =
    '<div class="hwrap">' +
      '<div class="hl">' + avatarHtml(name, isMgr ? 'manager' : 'member') +
        '<div class="hname"><div class="nm">' + esc(name) + '</div>' +
        '<div class="desig">' + desig + (mobile ? '<span class="dot"> · </span><span class="mob">' + esc(mobile) + '</span>' : '') + '</div>' +
        (tour ? '<div class="tn">' + esc(tour) + '</div>' : '') + '</div></div>' +
      '<button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
    '</div>';
  renderMenu();
}
function renderFooter() {
  const contact = CUR ? '<div class="frow"><div class="fh"><span class="bnx">যোগাযোগ (ম্যানেজার)</span><span class="enx">Contact (Manager)</span></div>' +
    '<div class="fv">' + esc(CUR.managerName || '') + '</div>' +
    (CUR.managerEmail ? '<div class="fv small">' + esc(CUR.managerEmail) + '</div>' : '') +
    (CUR.managerMobile ? '<div class="fv small">' + esc(CUR.managerMobile) + '</div>' : '') +
    (CUR.managerWa ? '<a class="fwa" href="https://wa.me/' + esc(waNumber(CUR.managerWa)) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</div>' : '';
  $('ftr').innerHTML =
    '<div class="fbrand"><div><b>Tour Fund Management System</b><span class="fsub"><span class="bnx">ট্যুর খরচ ও ফান্ড ব্যবস্থাপনা</span><span class="enx">Tour expense & fund management</span></span></div></div>' +
    contact +
    '<div class="frow"><div class="fh"><span class="bnx">অ্যাপ ডাউনলোড</span><span class="enx">Download the app</span></div>' +
      '<div class="fapps"><a class="fpill" href="app/tour-hisab.apk" download>Android · <span class="bnx">APK</span><span class="enx">APK</span></a>' +
      '<span class="fpill off">iOS · <span class="bnx">খুব শীঘ্রই</span><span class="enx">Coming soon</span></span></div>' +
      '<div class="fnote"><span class="bnx">iPhone: Safari → Share → Add to Home Screen</span><span class="enx">iPhone: Safari → Share → Add to Home Screen</span></div></div>' +
    '<div class="frow"><div class="fh"><span class="bnx">শেয়ার করুন</span><span class="enx">Share this app</span></div>' +
      shareButtons() + '</div>' +
    '<div class="fcopy"><a href="guide.html"><span class="bnx">নির্দেশনা</span><span class="enx">Guide</span></a> · <a href="index.html"><span class="bnx">হোম</span><span class="enx">Home</span></a> · © ' + new Date().getFullYear() + '</div>';
}



/* ---------- ভাষা (বাংলা / English) ---------- */
const I18N = {"লগইন": "Login", "লগইন করুন": "Log in", "নির্দেশনা": "Guide", "হোম": "Home", "লগআউট": "Log out", "লগআউট হয়েছে": "Logged out", "Google দিয়ে শুরু করুন": "Start with Google", "Google দিয়ে সাইন-ইন": "Sign in with Google", "কীভাবে কাজ করে": "How it works", "ট্যুর ফান্ড ম্যানেজমেন্ট সিস্টেম": "Tour Fund Management System", "ট্যুরের হিসাব হোক স্বচ্ছ, সবার কাছে পরিষ্কার।": "Make tour accounts transparent and clear for everyone.", "অগ্রিম টাকা, খরচের ভাগ, সদস্য ও বাকি হিসাব, সবকিছু এক জায়গায়। ম্যানেজার নিয়ন্ত্রণ রাখেন, সদস্যরা নিজের হিসাব নিজে দেখেন।": "Advance payments, expense shares, members and balances, all in one place. Managers stay in control, and members check their own accounts.", "মুদ্রা সাপোর্ট": "Currencies supported", "বার্তা ও রিমাইন্ডার": "Messages & reminders", "ইনভয়েস ডাউনলোড": "Download invoice", "গন্তব্য ও ট্যুর": "Destinations & tours", "উদাহরণ ট্যুর। আপনার নিজের ট্যুরও এভাবে সাজানো যাবে।": "Sample tours. You can set up your own tour the same way.", "বাংলাদেশ": "Bangladesh", "ভারত": "India", "কক্সবাজার": "Cox's Bazar", "সিলেট": "Sylhet", "সুন্দরবন": "Sundarbans", "সেন্ট মার্টিন": "Saint Martin", "দার্জিলিং": "Darjeeling", "কামাখ্যা": "Kamakhya", "কেন এই অ্যাপ": "Why this app", "ফান্ড ট্র্যাকিং": "Fund tracking", "কে কত জমা দিয়েছে, কত খরচ হয়েছে, এখন কত বাকি, সব এক নজরে।": "Who paid what, what was spent and what is still due, at a glance.", "সদস্য ও অ্যাক্সেস": "Members & access", "Gmail যোগ করলে সদস্য নিজের ফোনে ট্যুর দেখতে পারেন।": "Members see the tour on their own phone once their Gmail is added.", "WhatsApp বার্তা": "WhatsApp messages", "বাকি টাকা বা খরচের ভাগ এক ক্লিকে WhatsApp-এ পাঠান।": "Send due amounts or expense shares to WhatsApp in one click.", "ইনভয়েস ও রিপোর্ট": "Invoices & reports", "ইনভয়েস ডাউনলোড ও সব ট্যুরের CSV রিপোর্ট।": "Download invoices and a CSV report for all tours.", "আপনার পরের ট্যুর এখন থেকেই পরিষ্কার হিসাবে চলুক।": "Run your next tour on clear accounts from today.", "অ্যাপের সম্পূর্ণ নির্দেশনা (বাংলা)": "Full app guide", "ট্যুর খরচ ও ফান্ড ব্যবস্থাপনা": "Tour expense & fund management", "নমস্কার, ": "Hello, ", "মুদ্রা:": "Currency:", "মুদ্রা": "Currency", "ম্যানেজার ড্যাশবোর্ড": "Manager dashboard", "রিপোর্ট (CSV)": "Report (CSV)", "ট্যুর": "Tour", "মোট ফান্ড": "Total fund", "মোট খরচ": "Total expense", "অপেক্ষমাণ অনুরোধ": "Pending requests", "এখনো কোনো ট্যুর নেই": "No tours yet", "নতুন ট্যুর": "New tour", "নতুন ট্যুর বানান": "Create a new tour", "JSON থেকে ফেরত": "Restore from JSON", "আগের ফাইল থেকে ট্যুর আনুন": "Bring tours back from an old file", "আগের ডেটা ফাইল থেকে ট্যুর আনুন": "Bring tours back from an old data file", "পুরনো JSON ফাইল থেকে ট্যুর ফেরত আনুন": "Restore tours from an old JSON file", "আগের tour-hisab-data.json ফাইল বেছে নিন। এটি নতুন ট্যুর হিসেবে যোগ হবে।": "Choose the old tour-hisab-data.json file. It will be added as a new tour.", "ফাইল থেকে ট্যুর যোগ করুন": "Add tours from file", "ট্যুরের নাম": "Tour name", "গ্রুপ": "Group", "ট্যুর তৈরি করুন": "Create tour", "আমার ট্যুর (ম্যানেজার)": "My tours (manager)", "আমার সদস্যতার ট্যুর": "Tours where I'm a member", "ট্যুরে যোগ দিন": "Join a tour", "ট্যুর আইডি দিন, ম্যানেজারের নাম দেখে অনুরোধ পাঠান।": "Enter the tour ID, check the manager's name, then send a request.", "ট্যুর আইডি": "Tour ID", "ম্যানেজার দেখুন": "View manager", "যোগদানের অনুরোধ পাঠান": "Send join request", "ম্যানেজার": "Manager", "সদস্য": "Member", "আপনি নিজেই এই ট্যুরের ম্যানেজার": "You are the manager of this tour", "এই আইডিতে কোনো ট্যুর পাওয়া যায়নি": "No tour found with this ID", "ট্যুর পাওয়া যায়নি": "Tour not found", "আমার অনুরোধ": "My requests", "অপেক্ষমাণ, ম্যানেজার অনুমোদন দিলে ট্যুর আপনার তালিকায় আসবে": "Pending. The tour will appear in your list once the manager approves.", "মুছুন": "Delete", "ট্যুর মুছুন": "Delete tour", "ট্যুর মুছবেন?": "Delete this tour?", "এর সব সদস্য, জমা ও খরচ মুছে যাবে।": "All its members, deposits and expenses will be deleted.", "না": "No", "হ্যাঁ, মুছুন": "Yes, delete", "এই ট্যুর ও এর সব তথ্য মুছে যাবে। নিশ্চিত?": "This tour and all its data will be deleted. Are you sure?", "মুছে ফেলতে চান?": "Do you want to delete it?", "নিশ্চিত?": "Sure?", "সব ট্যুর": "All tours", "ট্যুর খুলুন": "Open tour", "খুলুন": "Open", "হোম ": "Home ", "ইনভয়েস": "Invoice", "ম্যানেজ": "Manage", "প্রোফাইল": "Profile", "রূপি": "Rupee", "আমার": "Mine", "মোট অগ্রিম ফান্ড": "Total advance fund", "এ পর্যন্ত খরচ": "Spent so far", "হাতে আছে": "Balance in hand", "ঘাটতি": "Shortfall", "খরচ অগ্রিম ফান্ডের চেয়ে বেশি হয়ে গেছে।": "Expenses have exceeded the advance fund.", "ফান্ডের অবস্থা": "Fund status", "কে কত অগ্রিম দিয়েছে": "Who paid how much", "কার ভাগে কত খরচ": "Each person's share of expenses", "কোন খরচে কত গেছে": "Spending by item", "মোট জমা": "Total deposits", "যোগদানের অনুরোধ": "Join requests", "ট্যুরের অবস্থা": "Tour status", "সাম্প্রতিক কার্যক্রম": "Recent activity", "এখনো কোনো কার্যক্রম নেই": "No activity yet", "জমা দিয়েছেন": "deposited", "প্রিন্ট / PDF": "Print / PDF", "অংশগ্রহণকারীদের হিসাব": "Participants' accounts", "নাম": "Name", "কয়বার": "Times", "জমার বিস্তারিত": "Deposit details", "নিজের ভাগ": "Own share", "ফলাফল": "Result", "মোট": "Total", "ফলাফল = মোট জমা − নিজের ভাগ। \"ফেরত পাবে\" হলে ম্যানেজার ফেরত দিবেন, \"আরও দিতে হবে\" হলে ম্যানেজারকে দিতে হবে।": "Result = total deposits − own share. If \"To receive\", the manager pays back. If \"To pay\", you pay the manager.", "খরচের বিস্তারিত": "Expense details", "ক্রম": "No.", "তারিখ": "Date", "বিবরণ": "Description", "জনপ্রতি": "Per person", "কারা ছিল": "Who was included", "এখনো কোনো খরচ যোগ হয়নি": "No expenses added yet", "ট্যুর ম্যানেজার": "Tour manager", "অংশগ্রহণকারী": "Participant", "আমার INVOICE": "My invoice", "INVOICE": "INVOICE", "ট্যুর খরচের হিসাব": "Tour expense accounts", "সদস্য:": "Member:", "আমার মোট জমা": "My total deposit", "আমার মোট ভাগ": "My total share", "অবস্থা": "Status", "আমার জমা": "My deposits", "আমার খরচের ভাগ": "My expense share", "এখনো জমা নেই": "No deposits yet", "এখনো কোনো খরচ নেই": "No expenses yet", "ফেরত পাবে": "To receive", "আরও দিতে হবে": "To pay", "মিটে গেছে": "Settled", "এই ট্যুরে আপনার Gmail যুক্ত নেই।": "Your Gmail is not added to this tour.", "সদস্য ও Gmail অ্যাক্সেস": "Members & Gmail access", "অনুমোদন": "Approve", "বাতিল": "Cancel", "কোনো অনুরোধ নেই": "No requests", "বাদ দিন": "Deactivate", "আবার যুক্ত করুন": "Reactivate", "আবার যুক্ত": "Reactivate", "অ্যাক্সেস বন্ধ": "Revoke access", "অ্যাক্সেস বন্ধ করুন": "Revoke access", "সক্রিয়": "Active", "Gmail যুক্ত করুন": "Add Gmail", "নতুন সদস্য যোগ করুন": "Add new member", "সদস্য এই Gmail দিয়ে সাইন-ইন করে ট্যুর দেখতে পারবেন।": "Members can sign in with this Gmail to see the tour.", "Gmail": "Gmail", "মোবাইল": "Mobile", "WhatsApp": "WhatsApp", "সদস্য যোগ করুন": "Add member", "যোগ": "Add", "এই নাম আগেই আছে": "This name already exists", "এই Gmail আগেই যুক্ত": "This Gmail is already added", "কে টাকা দিচ্ছে?": "Who is paying?", "পরিমাণ": "Amount", "অগ্রিম টাকা জমা নিন": "Record an advance payment", "জমা যোগ করুন": "Add deposit", "কিসের খরচ?": "What was the expense for?", "নতুন খরচ লিখুন": "Enter a new expense", "খরচ যোগ করুন": "Add expense", "এই খরচে কে কে ছিল?": "Who was included in this expense?", "সবাই": "Everyone", "WhatsApp বার্তা পাঠান": "Send WhatsApp message", "বার্তার ধরন": "Message type", "ফান্ড বাকি / জমার হিসাব": "Balance / deposit summary", "খরচের ভাগ": "Expense share", "কাস্টম বার্তা": "Custom message", "বার্তা": "Message", "বার্তা সেভ করুন": "Save message", "সদস্যদের কাছে পাঠান": "Send to members", "পাঠান": "Send", "নম্বর নেই": "No number", "ম্যানেজারের যোগাযোগ ও মুদ্রা": "Manager contact & currency", "ম্যানেজারের নাম": "Manager name", "এই ট্যুরের মুদ্রা": "Tour currency", "সেভ করুন": "Save", "ট্যুর আইডি:": "Tour ID:", "কপি": "Copy", "এক্সপোর্ট (JSON)": "Export (JSON)", "JSON এক্সপোর্ট করুন": "Export JSON", "প্রোফাইল সেভ করুন": "Save profile", "আমার প্রোফাইল": "My profile", "আমার ডিফল্ট মুদ্রা (নতুন ট্যুরের জন্য)": "My default currency (for new tours)", "আমার হিসাব": "My account", "আমার খরচ কোথায় গেছে": "Where my money went", "আমার খরচের তালিকা": "My expense list", "টাকা থেকে রূপি": "Taka to rupee", "আজকের রেট (১০০ টাকায় কত রূপি)": "Today's rate (rupees per 100 taka)", "কত টাকা (BDT)": "Amount (BDT)", "রেট ও টাকা লিখুন": "Enter rate and amount", "আপনি পাবেন": "You will get", "নতুন ট্যুর বানান ও সদস্য যোগ করুন": "Create a tour and add members", "ট্যুর তৈরি হয়েছে": "Tour created", "ট্যুর ফেরত আনা হয়েছে": "Tour restored", "মুছে ফেলা হয়েছে": "Deleted", "জমা যোগ হয়েছে": "Deposit added", "খরচ যোগ হয়েছে": "Expense added", "সদস্য যোগ হয়েছে": "Member added", "প্রোফাইল সেভ হয়েছে": "Profile saved", "অনুরোধ পাঠানো হয়েছে": "Request sent", "এক্সপোর্ট হয়েছে": "Exported", "সেটিংস সেভ হয়েছে": "Settings saved", "সদস্য হিসেবে যুক্ত হয়েছে": "Added as member", "অনুরোধ বাতিল হয়েছে": "Request cancelled", "অ্যাক্সেস বন্ধ হয়েছে": "Access revoked", "Gmail যুক্ত হয়েছে": "Gmail added", "আপডেট হয়েছে": "Updated", "বাদ দেওয়া হয়েছে": "Deactivated", "আবার যুক্ত হয়েছে": "Reactivated", "বার্তার ধরন সেভ হয়েছে": "Message settings saved", "টাকার পরিমাণ লিখুন": "Enter the amount", "খরচের বিবরণ লিখুন": "Enter the expense description", "কে কে ছিল বেছে নিন": "Select who was included", "নাম লিখুন": "Enter a name", "সঠিক Gmail লিখুন": "Enter a valid Gmail", "ট্যুরের নাম লিখুন": "Enter a tour name", "ট্যুর আইডি লিখুন": "Enter a tour ID", "আগে JSON ফাইল বেছে নিন": "Choose a JSON file first", "ট্যুর খোলা নেই। ট্যুর তালিকায় ফিরে আবার খুলুন": "No tour is open. Go back to the list and open it again", "ট্যুর তালিকা আনা যায়নি": "Could not load tours", "এই নাম আগেই আছে ": "This name already exists ", "সদস্য ": "Member ", "ইনভয়েস ": "Invoice ", "তথ্য নেই": "No data", "Tour Fund Management System ": "Tour Fund Management System ", "সব তথ্য Firebase-এ নিরাপদে সংরক্ষিত": "All data is safely stored in Firebase", "ট্যুর খরচ ও ফান্ড ব্যবস্থাপনা ": "Tour expense & fund management ", "অ্যাপের নির্দেশনা (বাংলা)": "App guide", "মাথা": "Head", "ট্যুরের হিসাব হোক ": "Make your tour accounts ", "স্বচ্ছ": "transparent", ", সবার কাছে পরিষ্কার।": ", clear for everyone.", "সাসপেন্ড করুন": "Suspend", "সাসপেন্ড তুলুন": "Reactivate", "Gmail অ্যাক্সেস সরান": "Remove Gmail access", "সদস্য মুছুন": "Delete member", "স্থগিত": "Suspended", "(সাসপেন্ডেড)": "(Suspended)", "সদস্যদের": "Members", "সদস্যের": "Member's", "ট্যুরের": "Tour's", "ট্যুরে": "in tour", "চলছে": "On going", "জমা": "Deposits", "খরচ": "Expenses", "সেটিংস": "Settings", "জমার তালিকা": "Deposit list", "খরচের তালিকা": "Expense list", "সব তথ্য একটি JSON ফাইলে নামবে। পরে \"ফাইল থেকে ট্যুর যোগ করুন\" দিয়ে ফেরত আনা যাবে।": "All data will be downloaded as a JSON file. You can bring it back later with \"Add tours from file\".", "এই আইডি সদস্যদের দিন, তারা \"ট্যুরে যোগ দিন\" থেকে অনুরোধ পাঠাবে।": "Give this ID to members. They can send a request from \"Join a tour\".", "এই তথ্য সদস্যদের কাছে ফুটারে ও হেডারে দেখাবে।": "This information is shown to members in the header and footer.", "বার্তার ধরন বেছে নিন, তারপর লেখা বদলান। নিচের চিহ্নগুলো নিজে থেকে বসে যাবে:": "Choose a message type, then edit the text. These placeholders are filled automatically:", "{নাম}": "{Name}", "{ট্যুর}": "{Tour}", "{ফলাফল}": "{Result}", "{মুদ্রা}": "{Currency}", "{ফান্ড}": "{Fund}", "{খরচ}": "{Expense}", "{জমা}": "{Deposit}", "{ভাগ}": "{Share}", "ট্যুর শেষ করা": "End tour", "ট্যুর শেষ করুন": "End tour", "ট্যুর আবার চালু করুন": "Reopen tour", "সমাপ্ত": "Ended", "ট্যুর শেষ হলে নতুন জমা, খরচ বা সদস্য যোগ বন্ধ হবে, তবে সব হিসাব দেখা যাবে।": "When a tour ends, new deposits, expenses and members are blocked, but all records stay visible.", "নাম বদলান": "Rename", "ট্যুরের নাম বদলান": "Rename tour", "নতুন নাম": "New name", "নাম বদলানো হয়েছে": "Name updated", "ট্যুরের অবস্থা বদলানো হয়েছে": "Tour status updated", "এখনো কোনো ট্যুরে যুক্ত নন": "Not joined any tour yet", "টি ট্যুরের সদস্য": " tour(s) joined", "মুদ্রা রূপান্তর": "Currency converter", "থেকে": "From", "তে": "To", "রেট (১ ": "Rate (1 ", "= কত ": "= how many ", "রেট ও পরিমাণ লিখুন": "Enter rate and amount", "ট্যুর শেষ হয়ে গেছে, নতুন যোগ করা যাবে না": "Tour has ended. New entries are not allowed", "Destinations & tours": "Destinations & tours", "আসন্ন": "Upcoming", "হিসাব মিটেছে": "Settled", "অবস্থা সেভ করুন": "Save status", "অবস্থা সেভ হয়েছে": "Status saved", "আমার ভাগের খরচ": "My share of expenses", "আমার খরচ": "My expenses", "সব তথ্য একটি JSON ফাইলে": "All data in one JSON file", "যোগ ও অ্যাক্সেস দিন": "Add & grant access", "ট্যুর শেষ হয়ে গেছে": "Tour has ended"};
const I18N_KEYS = Object.keys(I18N).sort((a, b) => b.length - a.length);
const I18N_RE = new RegExp(I18N_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\u0980-\\u09FF])').join('|'), 'g');
let LANG = localStorage.getItem('lang') || 'bn';
function trStr(src, lang) {
  if (lang !== 'en' || !/[\u0980-\u09FF]/.test(src)) return src;
  return src.replace(I18N_RE, m => I18N[m]);
}
let I18N_BUSY = false;
function translateDom() {
  if (I18N_BUSY) return;
  I18N_BUSY = true;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => {
    const p = n.parentNode && n.parentNode.nodeName;
    if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') return;
    if (n._last === undefined || n.nodeValue !== n._last) n._bn = n.nodeValue;
    const out = trStr(n._bn, LANG);
    if (n.nodeValue !== out) n.nodeValue = out;
    n._last = out;
  });
  document.querySelectorAll('input[placeholder],[title]').forEach(el => {
    ['placeholder', 'title'].forEach(a => {
      const v = el.getAttribute(a);
      if (v === null) return;
      const key = '_bn_' + a;
      if (el[key] === undefined || v !== el[key + 'last']) el[key] = v;
      const out = trStr(el[key], LANG);
      if (v !== out) el.setAttribute(a, out);
      el[key + 'last'] = out;
    });
  });
  document.documentElement.lang = LANG === 'en' ? 'en' : 'bn';
  const langLabel = LANG === 'en' ? 'বাং' : 'EN';
  document.querySelectorAll('[data-langt]').forEach(b => { if (b.textContent !== langLabel) b.textContent = langLabel; });
  I18N_BUSY = false;
}
function setLang(l) {
  LANG = l;
  localStorage.setItem('lang', l);
  translateDom();
  renderHeader();
  renderTitle();
  renderFooter();
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-langt]')) setLang(LANG === 'en' ? 'bn' : 'en');
});
new MutationObserver(() => { if (!I18N_BUSY) translateDom(); })
  .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] });

const PLACES = [{"file": "cox-bazar", "en": "Cox's Bazar", "bn": "কক্সবাজার", "country": "Bangladesh"}, {"file": "sundarbans", "en": "Sundarbans", "bn": "সুন্দরবন", "country": "Bangladesh"}, {"file": "sajek-valley", "en": "Sajek Valley", "bn": "সাজেক ভ্যালি", "country": "Bangladesh"}, {"file": "saint-martin", "en": "Saint Martin's Island", "bn": "সেন্ট মার্টিন", "country": "Bangladesh"}, {"file": "sreemangal", "en": "Sreemangal", "bn": "শ্রীমঙ্গল", "country": "Bangladesh"}, {"file": "bandarban", "en": "Bandarban", "bn": "বান্দরবান", "country": "Bangladesh"}, {"file": "rangamati", "en": "Rangamati (Kaptai Lake)", "bn": "রাঙ্গামাটি", "country": "Bangladesh"}, {"file": "kuakata", "en": "Kuakata", "bn": "কুয়াকাটা", "country": "Bangladesh"}, {"file": "tanguar-haor", "en": "Tanguar Haor", "bn": "টাঙ্গুয়ার হাওর", "country": "Bangladesh"}, {"file": "paharpur", "en": "Paharpur (Somapura Mahavihara)", "bn": "পাহাড়পুর", "country": "Bangladesh"}, {"file": "agra-taj-mahal", "en": "Agra (Taj Mahal)", "bn": "আগ্রা (তাজমহল)", "country": "India"}, {"file": "jaipur", "en": "Jaipur", "bn": "জয়পুর", "country": "India"}, {"file": "udaipur", "en": "Udaipur", "bn": "উদয়পুর", "country": "India"}, {"file": "varanasi", "en": "Varanasi", "bn": "বারাণসী", "country": "India"}, {"file": "amritsar-golden-temple", "en": "Amritsar (Golden Temple)", "bn": "অমৃতসর (স্বর্ণমন্দির)", "country": "India"}, {"file": "munnar", "en": "Munnar", "bn": "মুন্নার", "country": "India"}, {"file": "alleppey", "en": "Alleppey (Alappuzha)", "bn": "আলাপ্পুজা", "country": "India"}, {"file": "manali", "en": "Manali", "bn": "মানালি", "country": "India"}, {"file": "gangtok", "en": "Gangtok", "bn": "গ্যাংটক", "country": "India"}, {"file": "goa", "en": "Goa", "bn": "গোয়া", "country": "India"}, {"file": "kedarnath", "en": "Kedarnath", "bn": "কেদারনাথ", "country": "India"}];
/* ---------- ছবির স্লাইডশো (দেশ অনুযায়ী, শুধু সোয়াইপ) ---------- */
let SLIDE_TIMER = null;
function buildSlides(country) {
  const tr = $('sTrack'), dots = $('sDots');
  const list = PLACES.filter(p => p.country === country);
  tr.innerHTML = list.map(p => '<article><img src="images/places/' + esc(p.file) + '.svg" alt="' + esc(p.en) + '" loading="lazy"><div class="dov"><span class="country">' + esc(p.country) + '</span><h4>' + esc(p.bn) + '</h4><small>' + esc(p.en) + '</small></div></article>').join('');
  dots.innerHTML = list.map((p, i) => '<button class="sdot' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>').join('');
  tr.scrollLeft = 0;
  const n = list.length; let idx = 0;
  const mark = k => [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k));
  const go = k => { idx = (k + n) % n; tr.scrollTo({ left: idx * tr.clientWidth, behavior: 'smooth' }); mark(idx); };
  const start = () => { clearInterval(SLIDE_TIMER); SLIDE_TIMER = setInterval(() => go(idx + 1), 5000); };
  [...dots.children].forEach((d, i) => d.addEventListener('click', () => { go(i); start(); }));
  tr.onscroll = () => { const k = Math.round(tr.scrollLeft / tr.clientWidth); if (k !== idx) { idx = k; mark(k); } };
  start();
}
function initSlider() {
  document.querySelectorAll('.ctab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.ctab').forEach(x => x.classList.toggle('on', x === b));
    buildSlides(b.dataset.ctry);
  }));
  buildSlides('Bangladesh');
}
initSlider();

/* ---------- লগইন ---------- */
['btnLogin', 'btnLogin2', 'btnLogin3'].forEach(id => $(id).addEventListener('click', () => signInWithPopup(auth, provider).catch(e => toast(e.message, true))));
onAuthStateChanged(auth, async user => {
  if (!user) { showOnly('s-land'); CUR = null; renderHeader(); renderFooter(); return; }
  ME = lower(user.email); UID = user.uid; PHOTO = user.photoURL || '';
  if (!user.emailVerified) { toast('এই Gmail যাচাই করা নেই', true); return; }
  PROF = await run(() => ensureProfile(user)).catch(() => ({}));
  fillCurSelect($('cCur'), PROF.currency || 'BDT');
  fillCurSelect($('pCur'), PROF.currency || 'BDT');
  showOnly('s-list'); fillProfileForm(); renderHeader(); renderFooter(); loadTours(); loadMyReqs();
});
showOnly('s-land');
function showOnly(id) {
  ['s-land', 's-list', 's-tour'].forEach(s => $(s).hidden = (s !== id));
  const landing = id === 's-land';
  $('hdr').style.display = landing ? 'none' : '';
  $('ftr').style.display = landing ? 'none' : '';
  document.body.classList.toggle('landing', landing);
  document.body.classList.toggle('intour', id === 's-tour');
}

async function ensureProfile(user) {
  const ref = doc(db, 'users', UID);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  const p = { name: user.displayName || '', mobile: '', whatsapp: '', email: ME, currency: 'BDT' };
  await setDoc(ref, p);
  return p;
}

/* ---------- ট্যুর তালিকা ---------- */
async function loadTours() {
  try {
    busy(true);
    loadDash().catch(err => console.error(err));
    const owned = await getDocs(query(collection(db, 'tours'), where('managerEmail', '==', ME)));
    const joined = await getDocs(query(collection(db, 'tours'), where('memberEmails', 'array-contains', ME)));
    const g = {};
    owned.forEach(d => { const t = { id: d.id, ...d.data() }; (g[t.group || 'সাধারণ'] = g[t.group || 'সাধারণ'] || []).push(t); });
    let h = '';
    Object.keys(g).forEach(k => { h += '<div class="group">' + esc(k) + '</div>'; g[k].forEach(t => h += tourRow(t, 'manager')); });
    $('mgrTours').innerHTML = h || '<div class="empty">এখনো কোনো ট্যুর নেই</div>';
    const seen = new Set(owned.docs.map(d => d.id));
    const jt = joined.docs.filter(d => !seen.has(d.id));
    JOINED_N = jt.length; fillProfileForm();
    $('joinTitle').textContent = 'আমার সদস্যতার ট্যুর (' + jt.length + ')';
    $('joinTours').innerHTML = jt.map(d => tourRow({ id: d.id, ...d.data() }, 'member')).join('') || '<div class="empty">এখনো কোনো ট্যুরে যুক্ত নন</div>';
  } catch (e) {
    console.error(e); toast('ট্যুর তালিকা আনা যায়নি: ' + (e.message || e), true);
  } finally { busy(false); }
}
function tourRow(t, kind) {
  return '<div class="trow" data-open="' + esc(t.id) + '"><div class="grow"><b>' + esc(t.name) + '</b>' + (t.nameEn ? '<div class="sub">' + esc(t.nameEn) + '</div>' : '') +
    '<div class="sub">' + esc(t.group || '') + ' • ' + esc(symOf(t.currency || 'BDT')) + '</div></div>' +
    '<span class="chip' + (kind === 'manager' ? ' mgr' : '') + '">' + (kind === 'manager' ? 'ম্যানেজার' : 'সদস্য') + '</span> <span class="stbadge">' + esc(STATUS_LABEL[t.status || (t.ended ? 'ended' : 'ongoing')] || '') + '</span>' +
    (kind === 'manager' ? '<div class="ract"><button class="btn ghost small" data-rename="' + esc(t.id) + '" data-name="' + esc(t.name) + '" data-nameen="' + esc(t.nameEn || '') + '">নাম বদলান</button><button class="btn danger small" data-del-tour="' + esc(t.id) + '">ট্যুর মুছুন</button></div>' : '') + '</div>';
}

$('btnCreate').addEventListener('click', async () => {
  const name = $('cName').value.trim();
  if (!name) return toast('ট্যুরের নাম লিখুন', true);
  const id = await run(async () => {
    const ref = await addDoc(collection(db, 'tours'), {
      name, nameEn: $('cNameEn').value.trim(), group: $('cGroup').value.trim() || 'সাধারণ', currency: $('cCur').value || 'BDT',
      managerEmail: ME, managerUid: UID, managerName: PROF.name || '', managerMobile: PROF.mobile || '',
      managerWa: PROF.whatsapp || '', memberEmails: [], msgTpl: MSG_DEFAULT, createdAt: serverTimestamp()
    });
    await setDoc(doc(db, 'tourPublic', ref.id), { name, currency: $('cCur').value || 'BDT', managerEmail: ME, managerName: PROF.name || '' });
    return ref.id;
  }, 'ট্যুর তৈরি হয়েছে');
  $('cName').value = ''; $('cNameEn').value = ''; $('cGroup').value = '';
  closeSheet();
  await openTour(id);
});

document.addEventListener('click', async e => {
  const t = e.target;
  const rnT = t.closest('[data-rename]');
  if (rnT) { e.stopPropagation(); $('rnName').value = rnT.dataset.name; $('rnNameEn').value = rnT.dataset.nameen || ''; $('rnName').dataset.id = rnT.dataset.rename; openSheet($('panRen'), 'ট্যুরের নাম বদলান'); return; }
  const delT = t.closest('[data-del-tour]');
  if (delT) {
    e.stopPropagation();
    if (!confirm('এই ট্যুর ও এর সব তথ্য (সদস্য, জমা, খরচ) মুছে যাবে। এটি ফেরানো যাবে না। নিশ্চিত?')) return;
    try {
      await run(() => deleteTourAll(delT.dataset.delTour), 'ট্যুর মুছে ফেলা হয়েছে');
    } catch (err) { return; }
    return loadTours();
  }
  const openEl = t.closest('[data-open]');
  if (openEl) return openTour(openEl.dataset.open);
  if (!CUR) return;
  if (t.dataset.del) { if (!confirm('মুছে ফেলতে চান?')) return; await run(() => deleteDoc(doc(db, 'tours', CUR.id, t.dataset.del === 'dep' ? 'deposits' : 'expenses', t.dataset.id)), 'মুছে ফেলা হয়েছে'); return refresh(); }
  if (t.dataset.delmem) {
    const mem = CUR.members.find(x => x.id === t.dataset.delmem);
    const nd = CUR.deposits.filter(d => d.memberId === t.dataset.delmem).length;
    const ne = CUR.expenses.filter(e => (e.memberIds || []).includes(t.dataset.delmem)).length;
    const msg = (mem ? mem.name : '') + ' কে মুছে ফেলা হবে।' + (nd || ne ? '\nএর ' + nd + 'টি জমা মুছবে এবং ' + ne + 'টি খরচের ভাগ থেকে বাদ যাবে।' : '') + '\nনিশ্চিত?';
    if (!confirm(msg)) return;
    await run(() => deleteMember(t.dataset.delmem), 'সদস্য মুছে ফেলা হয়েছে');
    return refresh();
  }
  if (t.dataset.toggle) { await run(() => updateDoc(doc(db, 'tours', CUR.id, 'members', t.dataset.toggle), { active: t.dataset.active !== '1' }), 'আপডেট হয়েছে'); return refresh(); }
  if (t.dataset.revoke) { if (!confirm('এই Gmail-এর অ্যাক্সেস বন্ধ হবে। নিশ্চিত?')) return; await run(() => revokeAccess(t.dataset.mid, t.dataset.revoke), 'অ্যাক্সেস বন্ধ হয়েছে'); return refresh(); }
  if (t.dataset.attach) {
    const em = lower($('att' + t.dataset.i).value);
    if (!em.includes('@')) return toast('সঠিক Gmail লিখুন', true);
    await run(() => attachEmail(t.dataset.mid, em), 'Gmail যুক্ত হয়েছে'); return refresh();
  }
  if (t.dataset.wa) { const m = CUR.members.find(x => x.id === t.dataset.wa); if (m) waOpen(m, buildMsg(m)); }
});

/* ---------- একটি ট্যুর খোলা ---------- */
async function openTour(id) {
  await run(async () => {
    const snap = await getDoc(doc(db, 'tours', id));
    if (!snap.exists()) throw new Error('ট্যুর পাওয়া যায়নি');
    const t = snap.data();
    const role = t.managerEmail === ME ? 'manager' : 'member';
    const data = await loadSub(id);
    if (role === 'member' && !data.members.some(m => lower(m.email) === ME)) throw new Error('আপনার Gmail এই ট্যুরের তালিকায় নেই');
    CUR = {
      id, name: t.name, nameEn: t.nameEn || '', status: t.status || (t.ended ? 'ended' : 'ongoing'), ended: (t.status || (t.ended ? 'ended' : 'ongoing')) === 'ended', currency: t.currency || 'BDT', managerEmail: t.managerEmail,
      managerName: t.managerName || '', managerMobile: t.managerMobile || '', managerWa: t.managerWa || '',
      msgTpl: { ...MSG_DEFAULT, ...(t.msgTpl || {}) }, memberEmails: t.memberEmails || [], role, ...data
    };
    CUR_MSG = { ...CUR.msgTpl };
    renderTitle();
    $('tRole').textContent = role === 'manager' ? 'ম্যানেজার' : 'সদস্য';
    $('tRole').className = 'chip' + (role === 'manager' ? ' mgr' : '');
    document.querySelectorAll('.mgronly').forEach(el => el.style.display = role === 'manager' ? '' : 'none');
    $('btnDlInv').style.display = '';
    $('stSel').value = CUR.status || 'ongoing';
    showOnly('s-tour'); showTab('home');
    fillCurSelect($('smCur'), CUR.currency);
    $('smName').value = CUR.managerName; $('smMobile').value = CUR.managerMobile; $('smWa').value = CUR.managerWa;
    $('tId').textContent = id;
    if (role === 'manager') setDoc(doc(db, 'tourPublic', id), { name: t.name, currency: t.currency || 'BDT', managerEmail: ME, managerName: t.managerName || '' }, { merge: true }).catch(() => {});
    renderAll(); renderHeader(); renderFooter(); loadReqs(); window.scrollTo(0, 0);
  });
}
async function loadSub(id) {
  const base = ['tours', id];
  const [mem, dep, exp] = await Promise.all([
    getDocs(collection(db, ...base, 'members')),
    getDocs(collection(db, ...base, 'deposits')),
    getDocs(collection(db, ...base, 'expenses')),
  ]);
  const num = v => (typeof v === 'number' ? v : (v && v.toMillis ? v.toMillis() : 0));
  return {
    members: mem.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => num(a.createdAt) - num(b.createdAt)),
    deposits: dep.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.date > b.date ? 1 : -1)),
    expenses: exp.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.date > b.date ? 1 : -1)),
  };
}
async function refresh() {
  if (!CUR) return;
  const id = CUR.id;
  const data = await run(() => loadSub(id));
  if (!CUR || CUR.id !== id) return;
  Object.assign(CUR, data);
  renderAll(); renderHeader();
}

function renderAll() {
  if (!CUR || !Array.isArray(CUR.members)) return;
  const r = compute();
  renderDash(r); renderInvoice(r); renderProf(r);
  if (CUR.role === 'manager') { renderMgr(r); renderMsg(); }
}

function renderDash(r) {
  const left = r.totDep - r.totExp;
  const act = CUR.members.filter(m => m.active).length;
  const stt = STATUS_LABEL[CUR.status] || statusOf(act, r.totDep, r.totExp);
  $('tKpi').innerHTML =
    '<div class="kt"><span>সদস্য</span><b>' + act + '</b></div>' +
    '<div class="kt"><span>মোট জমা</span><b>' + money(r.totDep) + '</b></div>' +
    '<div class="kt"><span>মোট খরচ</span><b>' + money(r.totExp) + '</b></div>' +
    '<div class="kt"><span>' + (left < 0 ? 'ঘাটতি' : 'হাতে আছে') + '</span><b>' + money(Math.abs(left)) + '</b></div>' +
    '<div class="kt"><span>যোগদানের অনুরোধ</span><b>' + ((CUR.requests || []).length) + '</b></div>' +
    '<div class="kt"><span>ট্যুরের অবস্থা</span><b><span class="stchip ' + stClass(stt) + '">' + stt + '</span></b></div>';
  const ev = [
    ...CUR.deposits.map(d => ({ t: 'dep', date: d.date, title: nameOf(d.memberId) + ' জমা দিয়েছেন', amt: d.amount })),
    ...CUR.expenses.map(e => ({ t: 'exp', date: e.date, title: e.desc, amt: e.amount })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  $('recent').innerHTML = ev.length ? ev.map(x => '<div class="rc"><i>' + (x.t === 'dep' ? '💰' : '🧾') + '</i><div class="grow"><b>' + esc(x.title) + '</b><div class="sub">' + bdate(x.date) + '</div></div><span class="amt">' + money(x.amt) + '</span></div>').join('') : '<div class="empty">এখনো কোনো কার্যক্রম নেই</div>';
  $('dTot').textContent = money(r.totDep);
  $('dUsed').textContent = money(r.totExp);
  $('dLeftL').textContent = left < 0 ? 'ঘাটতি' : 'হাতে আছে';
  $('dLeft').textContent = money(Math.abs(left));
  $('dBar').style.width = (r.totDep > 0 ? Math.min(100, r.totExp / r.totDep * 100) : 0).toFixed(1) + '%';
  $('dWarn').innerHTML = left < 0 ? '<div class="warn">খরচ অগ্রিম ফান্ডের চেয়ে বেশি হয়ে গেছে।</div>' : '';
  chart('ch1', [{ label: 'খরচ হয়েছে', value: Math.min(r.totExp, r.totDep) }, { label: 'হাতে আছে', value: Math.max(0, left) }], ['#ff4da6', '#7ac943'], 'মোট ফান্ড', fmt(r.totDep));
  chart('ch2', r.shown.map(id => ({ label: nameOf(id) + tagOf(id), value: r.paid[id] })), COLORS, 'মোট জমা', fmt(r.totDep));
  chart('ch3', r.shown.map(id => ({ label: nameOf(id) + tagOf(id), value: r.share[id] })), COLORS, 'মোট খরচ', fmt(r.totExp));
  chart('ch4', groupItems(CUR.expenses.map(e => ({ label: e.desc, value: e.amount }))), COLORS, 'মোট খরচ', fmt(r.totExp));
}

/* ---------- ইনভয়েস (ম্যানেজার: পুরো, সদস্য: নিজের) ---------- */
function renderInvoice(r) {
  if (CUR.role === 'member') return renderMemberInvoice(r);
  let h = '<div class="head"><h2>' + esc(CUR.name) + '</h2><p>ট্যুর ম্যানেজার: ' + esc(CUR.managerName || CUR.managerEmail) + ' • ' + esc(CUR.managerEmail) + '</p></div>';
  h += '<div class="sub2">INVOICE</div><div class="meta"><span>মুদ্রা: ' + esc((CURRENCIES[curCode()].bn+' / '+CURRENCIES[curCode()].en)) + '</span><span>তারিখ: ' + bdate(today()) + '</span></div>';
  h += '<div class="stats"><div class="stat"><span>মোট অগ্রিম জমা</span><b>' + money(r.totDep) + '</b></div><div class="stat"><span>ট্যুরের মোট খরচ</span><b>' + money(r.totExp) + '</b></div><div class="stat"><span>বাকি টাকা</span><b>' + money(r.totDep - r.totExp) + '</b></div><div class="stat"><span>অংশগ্রহণকারী</span><b>' + r.shown.length + ' জন</b></div></div>';
  h += '<div class="sec">অংশগ্রহণকারীদের হিসাব</div><div class="tw"><table><tr><th>নাম</th><th>কয়বার</th><th>জমার বিস্তারিত</th><th>মোট জমা</th><th>নিজের ভাগ</th><th>ফলাফল</th></tr>';
  let sc = 0, sp = 0, ss = 0;
  r.shown.forEach(id => { const res = resultOf(r.paid[id], r.share[id]); sc += r.cnt[id]; sp += r.paid[id]; ss += r.share[id];
    h += '<tr><td>' + esc(nameOf(id)) + tagOf(id) + '</td><td class="c">' + r.cnt[id] + '</td><td>' + (r.det[id].length ? r.det[id].map(x => fmt(x.amount)).join(' + ') : '-') + '</td><td class="n">' + fmt(r.paid[id]) + '</td><td class="n">' + fmt(r.share[id]) + '</td><td class="' + res.cls + '">' + res.txt + '</td></tr>'; });
  h += '<tr class="tot"><td>মোট</td><td class="c">' + sc + '</td><td></td><td class="n">' + fmt(sp) + '</td><td class="n">' + fmt(ss) + '</td><td></td></tr></table></div>';
  h += '<div class="note">ফলাফল = মোট জমা − নিজের ভাগ। "ফেরত পাবে" হলে ম্যানেজার ফেরত দিবেন, "আরও দিতে হবে" হলে ম্যানেজারকে দিতে হবে।</div>';
  h += '<div class="sec">খরচের বিস্তারিত</div><div class="tw"><table><tr><th>ক্রম</th><th>তারিখ</th><th>বিবরণ</th><th>মোট</th><th>জনপ্রতি</th><th>কারা ছিল</th></tr>';
  if (!CUR.expenses.length) h += '<tr><td colspan="6" class="c">এখনো কোনো খরচ যোগ হয়নি</td></tr>';
  CUR.expenses.forEach((e, i) => { h += '<tr><td class="c">' + (i + 1) + '</td><td class="c">' + bdate(e.date) + '</td><td>' + esc(e.desc) + '</td><td class="n">' + fmt(e.amount) + '</td><td class="n">' + fmt(e.per) + '</td><td>' + esc(e.who) + '</td></tr>'; });
  h += '<tr class="tot"><td colspan="3">মোট খরচ</td><td class="n">' + fmt(r.totExp) + '</td><td></td><td></td></tr></table></div>';
  h += '<div class="sign"><div>ট্যুর ম্যানেজার</div><div>অংশগ্রহণকারী</div></div>';
  $('invoice').innerHTML = h;
}
function renderMemberInvoice(r) {
  const me = CUR.members.find(m => lower(m.email) === ME);
  if (!me) { $('invoice').innerHTML = '<div class="empty">এই ট্যুরে আপনার Gmail যুক্ত নেই।</div>'; return; }
  const res = resultOf(r.paid[me.id] || 0, r.share[me.id] || 0);
  let h = '<div class="head"><h2>' + esc(CUR.name) + '</h2><p>ট্যুর ম্যানেজার: ' + esc(CUR.managerName || CUR.managerEmail) + '</p></div>';
  h += '<div class="sub2">আমার INVOICE</div><div class="meta"><span>সদস্য: ' + esc(me.name) + '</span><span>তারিখ: ' + bdate(today()) + '</span></div>';
  h += '<div class="stats"><div class="stat"><span>আমার মোট জমা</span><b>' + money(r.paid[me.id] || 0) + '</b></div><div class="stat"><span>আমার মোট ভাগ</span><b>' + money(r.share[me.id] || 0) + '</b></div><div class="stat"><span>অবস্থা</span><b class="' + res.cls + '">' + res.txt + '</b></div><div class="stat"><span>মুদ্রা</span><b>' + esc((CURRENCIES[curCode()].bn+' / '+CURRENCIES[curCode()].en)) + '</b></div></div>';
  h += '<div class="sec">আমার জমা</div><div class="tw"><table><tr><th>তারিখ</th><th>পরিমাণ</th></tr>';
  if (!r.det[me.id].length) h += '<tr><td colspan="2" class="c">এখনো জমা নেই</td></tr>';
  r.det[me.id].forEach(d => { h += '<tr><td class="c">' + bdate(d.date) + '</td><td class="n">' + fmt(d.amount) + '</td></tr>'; });
  h += '</table></div>';
  h += '<div class="sec">আমার খরচের ভাগ</div><div class="tw"><table><tr><th>তারিখ</th><th>বিবরণ</th><th>মোট খরচ</th><th>আমার ভাগ</th></tr>';
  if (!r.items[me.id].length) h += '<tr><td colspan="4" class="c">এখনো কোনো খরচ নেই</td></tr>';
  r.items[me.id].forEach(x => { h += '<tr><td class="c">' + bdate(x.date) + '</td><td>' + esc(x.desc) + '</td><td class="n">' + fmt(x.total) + '</td><td class="n">' + fmt(x.part) + '</td></tr>'; });
  h += '<tr class="tot"><td colspan="3">আমার মোট ভাগ</td><td class="n">' + fmt(r.share[me.id] || 0) + '</td></tr></table></div>';
  h += '<div class="sign"><div>ট্যুর ম্যানেজার</div><div>' + esc(me.name) + '</div></div>';
  $('invoice').innerHTML = h;
}

/* ---------- প্রোফাইল ---------- */
function fillProfileForm() {
  $('pName').value = PROF.name || '';
  $('pMobile').value = PROF.mobile || '';
  $('pWa').value = PROF.whatsapp || '';
  fillCurSelect($('pCur'), PROF.currency || 'BDT');
  $('pEmail').textContent = 'Gmail: ' + ME + '  •  ' + JOINED_N + ' টি ট্যুরের সদস্য';
}
function renderProf(r) {
  const me = CUR.members.find(m => lower(m.email) === ME);
  if (!me) { $('myBal').innerHTML = '<div class="empty">এই ট্যুরে আপনার নাম যুক্ত নেই।</div>'; $('pch').innerHTML = ''; $('myExp').innerHTML = ''; return; }
  const res = resultOf(r.paid[me.id] || 0, r.share[me.id] || 0);
  $('myBal').innerHTML = '<p class="sub">Gmail: ' + esc(ME) + '</p><div class="stats" style="padding:0"><div class="stat"><span>মোট জমা</span><b>' + money(r.paid[me.id]) + '</b></div><div class="stat"><span>আমার ভাগের খরচ</span><b>' + money(r.share[me.id]) + '</b></div></div><div class="' + res.cls + '" style="margin-top:10px;padding:10px;border-radius:10px;text-align:center">' + res.txt + '</div>';
  chart('pch', groupItems((r.items[me.id] || []).map(x => ({ label: x.desc, value: x.part }))), COLORS, 'আমার খরচ', fmt(r.share[me.id]));
  $('myExp').innerHTML = (r.items[me.id] || []).map(x => '<div class="row"><div class="grow">' + esc(x.desc) + '<div class="sub">' + bdate(x.date) + ' · মোট ' + fmt(x.total) + '</div></div><div class="amt">' + fmt(x.part) + '</div></div>').join('') || '<div class="empty">এখনো কোনো খরচ নেই</div>';
}
$('btnProf').addEventListener('click', () => run(async () => {
  const p = { name: $('pName').value.trim(), mobile: $('pMobile').value.trim(), whatsapp: $('pWa').value.trim(), email: ME };
  if (CUR && CUR.role === 'manager') p.currency = $('pCur').value;
  if (!p.currency) p.currency = PROF.currency || 'BDT';
  await setDoc(doc(db, 'users', UID), p, { merge: true });
  PROF = { ...PROF, ...p };
  if (!PROF.currency) PROF.currency = 'BDT';
  if (CUR && CUR.role === 'member') {
    const me = CUR.members.find(m => lower(m.email) === ME);
    if (me) await updateDoc(doc(db, 'tours', CUR.id, 'members', me.id), { name: p.name, mobile: p.mobile, whatsapp: p.whatsapp });
    await refresh();
  }
  fillProfileForm(); renderHeader();
}, 'প্রোফাইল সেভ হয়েছে'));

/* ---------- ম্যানেজার: সদস্য/জমা/খরচ ---------- */
function renderMgr() {
  const act = CUR.members.filter(m => m.active);
  $('dName').innerHTML = act.map(m => '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>').join('');
  let c = '<label class="chk full"><input type="checkbox" id="chkAll" checked> সবাই</label>';
  act.forEach(m => c += '<label class="chk"><input type="checkbox" class="mem" value="' + esc(m.id) + '" disabled> ' + esc(m.name) + '</label>');
  $('eChecks').innerHTML = c;
  $('chkAll').onchange = function () { document.querySelectorAll('.mem').forEach(m => { m.disabled = this.checked; if (this.checked) m.checked = false; }); };
  if (!$('dDate').value) $('dDate').value = today();
  if (!$('eDate').value) $('eDate').value = today();
  $('depList').innerHTML = CUR.deposits.slice().reverse().map(d => '<div class="row"><div class="grow">' + esc(nameOf(d.memberId)) + '<div class="sub">' + bdate(d.date) + '</div></div><span class="amt">' + money(d.amount) + '</span><button class="btn danger small" data-del="dep" data-id="' + esc(d.id) + '">✕</button></div>').join('') || '<div class="empty">এখনো কিছু নেই</div>';
  $('expList').innerHTML = CUR.expenses.slice().reverse().map(e => '<div class="row"><div class="grow">' + esc(e.desc) + '<div class="sub">' + bdate(e.date) + ' · ' + esc(e.who || '') + '</div></div><span class="amt">' + money(e.amount) + '</span><button class="btn danger small" data-del="exp" data-id="' + esc(e.id) + '">✕</button></div>').join('') || '<div class="empty">এখনো কিছু নেই</div>';
  $('memList').innerHTML = CUR.members.map((m, i) => {
    const sub = [m.email, m.mobile, m.whatsapp].filter(Boolean).join(' • ') || 'তথ্য নেই';
    const stat = m.active ? '<span class="chip">সক্রিয়</span>' : '<span class="chip off">স্থগিত</span>';
    let row = '<div class="row" style="display:block"><div><b>' + esc(m.name) + '</b> ' + stat + '</div><div class="sub">' + esc(sub) + '</div><div class="rowbtn">';
    row += '<button class="btn ghost small" data-toggle="' + esc(m.id) + '" data-active="' + (m.active ? '1' : '0') + '">' + (m.active ? 'সাসপেন্ড করুন' : 'সাসপেন্ড তুলুন') + '</button>';
    if (m.email) row += '<button class="btn ghost small" data-revoke="' + esc(m.email) + '" data-mid="' + esc(m.id) + '">Gmail অ্যাক্সেস সরান</button>';
    row += '<button class="btn danger small" data-delmem="' + esc(m.id) + '">সদস্য মুছুন</button></div>';
    if (!m.email) row += '<div class="rowbtn"><input type="email" id="att' + i + '" placeholder="Gmail"><button class="btn small" data-attach="1" data-mid="' + esc(m.id) + '" data-i="' + i + '">Gmail যুক্ত করুন</button></div>';
    return row + '</div>';
  }).join('');
}

// সদস্য মুছে ফেলা: তার জমা মুছবে, খরচের ভাগ থেকে বাদ যাবে; খরচ যদি শুধু তার হয় তবে খরচটিও মুছবে
async function deleteMember(memberId) {
  const m = CUR.members.find(x => x.id === memberId);
  if (!m) throw new Error('সদস্য পাওয়া যায়নি');
  const deps = CUR.deposits.filter(d => d.memberId === memberId);
  const exps = CUR.expenses.filter(e => (e.memberIds || []).includes(memberId));
  const ops = [];
  ops.push(['del', doc(db, 'tours', CUR.id, 'members', memberId)]);
  deps.forEach(d => ops.push(['del', doc(db, 'tours', CUR.id, 'deposits', d.id)]));
  exps.forEach(e => {
    const ids = e.memberIds.filter(id => id !== memberId);
    if (!ids.length) ops.push(['del', doc(db, 'tours', CUR.id, 'expenses', e.id)]);
    else ops.push(['upd', doc(db, 'tours', CUR.id, 'expenses', e.id), { memberIds: ids, all: false }]);
  });
  if (m.email) ops.push(['tour', m.email]);
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(db);
    ops.slice(i, i + 400).forEach(o => {
      if (o[0] === 'del') b.delete(o[1]);
      else if (o[0] === 'upd') b.update(o[1], o[2]);
      else b.update(doc(db, 'tours', CUR.id), { memberEmails: arrayRemove(o[1]) });
    });
    await b.commit();
  }
}

$('btnAddMem').addEventListener('click', () => run(async () => {
  if (CUR && CUR.ended) throw new Error('ট্যুর শেষ হয়ে গেছে, নতুন যোগ করা যাবে না');
  const name = $('mName').value.trim(), email = lower($('mEmail').value);
  if (!name) throw new Error('নাম লিখুন');
  if (email && !email.includes('@')) throw new Error('সঠিক Gmail লিখুন');
  if (CUR.members.some(m => m.name === name)) throw new Error('এই নাম আগেই আছে');
  if (email && (CUR.memberEmails || []).includes(email)) throw new Error('এই Gmail আগেই যুক্ত');
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'tours', CUR.id, 'members')), { name, email, mobile: $('mMobile').value.trim(), whatsapp: $('mWa').value.trim(), active: true, createdAt: Date.now() });
  if (email) batch.update(doc(db, 'tours', CUR.id), { memberEmails: arrayUnion(email) });
  await batch.commit();
  ['mName', 'mEmail', 'mMobile', 'mWa'].forEach(i => $(i).value = '');
  await refresh();
}, 'সদস্য যোগ হয়েছে'));

async function attachEmail(memberId, email) {
  if ((CUR.memberEmails || []).includes(email)) throw new Error('এই Gmail আগেই যুক্ত');
  const batch = writeBatch(db);
  batch.update(doc(db, 'tours', CUR.id, 'members', memberId), { email });
  batch.update(doc(db, 'tours', CUR.id), { memberEmails: arrayUnion(email) });
  await batch.commit();
}
async function revokeAccess(memberId, email) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'tours', CUR.id, 'members', memberId), { email: '' });
  batch.update(doc(db, 'tours', CUR.id), { memberEmails: arrayRemove(email) });
  await batch.commit();
}

$('btnDep').addEventListener('click', () => run(async () => {
  if (CUR && CUR.ended) throw new Error('ট্যুর শেষ হয়ে গেছে, নতুন যোগ করা যাবে না');
  const amount = Number($('dAmt').value);
  if (!(amount > 0)) throw new Error('টাকার পরিমাণ লিখুন');
  const memberId = $('dName').value;
  await addDoc(collection(db, 'tours', CUR.id, 'deposits'), { memberId, name: nameOf(memberId), date: $('dDate').value || today(), amount, createdAt: Date.now() });
  $('dAmt').value = '';
  await refresh();
}, 'জমা যোগ হয়েছে'));

$('btnExp').addEventListener('click', () => run(async () => {
  if (CUR && CUR.ended) throw new Error('ট্যুর শেষ হয়ে গেছে, নতুন যোগ করা যাবে না');
  const desc = $('eDesc').value.trim(), amount = Number($('eAmt').value), all = $('chkAll').checked;
  const ids = all ? CUR.members.filter(m => m.active).map(m => m.id) : [...document.querySelectorAll('.mem:checked')].map(m => m.value);
  if (!desc) throw new Error('খরচের বিবরণ লিখুন');
  if (!(amount > 0)) throw new Error('টাকার পরিমাণ লিখুন');
  if (!ids.length) throw new Error('কে কে ছিল বেছে নিন');
  await addDoc(collection(db, 'tours', CUR.id, 'expenses'), { desc, amount, date: $('eDate').value || today(), all, memberIds: ids, createdAt: Date.now() });
  $('eDesc').value = ''; $('eAmt').value = '';
  await refresh();
}, 'খরচ যোগ হয়েছে'));

/* ---------- WhatsApp বার্তা ---------- */
function waNumber(raw) {
  let d = String(raw || '').replace(/[^\d]/g, '');
  if (d.length === 11 && d.startsWith('0')) d = '880' + d.slice(1);
  return d;
}
function buildMsg(m) {
  const r = compute();
  const tpl = $('mTpl') && $('mType') ? $('mTpl').value : (CUR_MSG.fund);
  const paid = r.paid[m.id] || 0, share = r.share[m.id] || 0;
  const res = resultOf(paid, share).txt;
  return tpl.replace(/\{(নাম|Name)\}/g, m.name).replace(/\{(ট্যুর|Tour)\}/g, CUR.name)
    .replace(/\{(জমা|Deposit)\}/g, fmt(paid)).replace(/\{(ভাগ|Share)\}/g, fmt(share))
    .replace(/\{(ফলাফল|Result)\}/g, res).replace(/\{(মুদ্রা|Currency)\}/g, sym())
    .replace(/\{(ফান্ড|Fund)\}/g, fmt(r.totDep)).replace(/\{(খরচ|Expense)\}/g, fmt(r.totExp));
}
function waOpen(m, text) {
  const n = waNumber(m.whatsapp || m.mobile);
  if (!n) return toast(m.name + ' এর WhatsApp নম্বর নেই', true);
  window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(text), '_blank');
}
function renderMsg() {
  const type = $('mType').value;
  if (!$('mTpl').dataset.loaded) { $('mTpl').value = CUR_MSG[type]; $('mTpl').dataset.loaded = '1'; }
  $('waList').innerHTML = CUR.members.map(m => {
    const n = waNumber(m.whatsapp || m.mobile);
    return '<div class="row"><div class="grow"><b>' + esc(m.name) + '</b><div class="sub">' + (n ? '+' + esc(n) : 'নম্বর নেই') + '</div></div>' +
      (n ? '<button class="btn small" data-wa="' + esc(m.id) + '">পাঠান</button>' : '') + '</div>';
  }).join('') || '<div class="empty">কোনো সদস্য নেই</div>';
}
$('mType').addEventListener('change', () => {
  CUR_MSG[$('mType').value] = CUR_MSG[$('mType').value] || MSG_DEFAULT[$('mType').value];
  $('mTpl').value = CUR_MSG[$('mType').value];
});
$('mTpl').addEventListener('input', () => { CUR_MSG[$('mType').value] = $('mTpl').value; });
$('btnSaveTpl').addEventListener('click', () => run(async () => {
  await updateDoc(doc(db, 'tours', CUR.id), { msgTpl: CUR_MSG });
  CUR.msgTpl = { ...CUR_MSG };
}, 'বার্তার ধরন সেভ হয়েছে'));

/* ---------- ম্যানেজার: সেটিংস ---------- */
async function setStatus(status) {
  const ended = status === 'ended';
  await updateDoc(doc(db, 'tours', CUR.id), { status, ended });
  await setDoc(doc(db, 'tourPublic', CUR.id), { status }, { merge: true });
  CUR.status = status; CUR.ended = ended;
  renderAll(); renderMgr(compute()); renderHeader();
  loadTours().catch(() => {});
}
$('btnSaveStatus').addEventListener('click', () => run(async () => {
  await setStatus($('stSel').value);
}, 'অবস্থা সেভ হয়েছে'));
$('btnSaveSet').addEventListener('click', () => run(async () => {
  const upd = { managerName: $('smName').value.trim(), managerMobile: $('smMobile').value.trim(), managerWa: $('smWa').value.trim(), currency: $('smCur').value };
  await updateDoc(doc(db, 'tours', CUR.id), upd);
  await setDoc(doc(db, 'tourPublic', CUR.id), { name: CUR.name, currency: upd.currency, managerEmail: ME, managerName: upd.managerName }, { merge: true });
  Object.assign(CUR, upd);
  renderHeader(); renderFooter(); renderAll();
}, 'সেটিংস সেভ হয়েছে'));

async function deleteTourAll(tourId) {
  for (const sub of ['members', 'deposits', 'expenses']) {
    const s = await getDocs(collection(db, 'tours', tourId, sub));
    for (let i = 0; i < s.docs.length; i += 400) {
      const b = writeBatch(db);
      s.docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
      await b.commit();
    }
  }
  await deleteDoc(doc(db, 'tours', tourId));
  await deleteDoc(doc(db, 'tourPublic', tourId)).catch(() => {});
}

/* ---------- এক্সপোর্ট / ইমপোর্ট (পুরনো JSON ফরম্যাট) ---------- */
function buildExport(name, members, deposits, expenses) {
  const nm = id => (members.find(m => m.id === id) || { name: '' }).name;
  return {
    tour: name,
    participants: members.map(m => ({ name: m.name, active: !!m.active, email: m.email || '', mobile: m.mobile || '', whatsapp: m.whatsapp || '' })),
    deposits: deposits.map(d => ({ id: d.id, date: d.date, name: nm(d.memberId), amount: d.amount })),
    expenses: expenses.map(e => ({ id: e.id, date: e.date, desc: e.desc, amount: e.amount, all: !!e.all, members: (e.memberIds || []).map(nm) })),
  };
}
function parseImport(json) {
  if (!json || !Array.isArray(json.participants) || !Array.isArray(json.deposits) || !Array.isArray(json.expenses)) throw new Error('ফাইলটি ঠিক নয়');
  const nameToKey = {};
  json.participants.forEach((p, i) => nameToKey[p.name] = 'p' + i);
  return {
    members: json.participants.map((p, i) => ({ key: 'p' + i, name: p.name, active: p.active !== false, email: lower(p.email), mobile: p.mobile || '', whatsapp: p.whatsapp || '' })),
    deposits: json.deposits.filter(d => nameToKey[d.name] !== undefined).map(d => ({ date: d.date || today(), memberKey: nameToKey[d.name], amount: Number(d.amount) })),
    expenses: json.expenses.map(e => ({ date: e.date || today(), desc: e.desc || '', amount: Number(e.amount), all: !!e.all, memberKeys: (e.members || []).map(n => nameToKey[n]).filter(Boolean) })),
  };
}
$('btnExport').addEventListener('click', () => run(async () => {
  const data = buildExport(CUR.name, CUR.members, CUR.deposits, CUR.expenses);
  downloadFile(JSON.stringify(data, null, 1), 'application/json', 'tour-hisab-' + lower(CUR.name).replace(/\s+/g, '-') + '-' + today() + '.json');
}, 'এক্সপোর্ট হয়েছে'));

$('btnRestore').addEventListener('click', () => {
  const f = $('rFile').files[0];
  if (!f) return toast('আগে JSON ফাইল বেছে নিন', true);
  const rd = new FileReader();
  rd.onload = () => run(async () => {
    let json; try { json = JSON.parse(rd.result); } catch (e) { throw new Error('JSON পড়া যায়নি'); }
    const imp = parseImport(json);
    const tRef = doc(collection(db, 'tours'));
    const emails = imp.members.map(m => m.email).filter(Boolean);
    await setDoc(doc(db, 'tourPublic', tRef.id), { name: (json.tour || 'ইমপোর্ট করা ট্যুর').toString(), currency: PROF.currency || 'BDT', managerEmail: ME, managerName: PROF.name || '' });
    await setDoc(tRef, { name: (json.tour || 'ইমপোর্ট করা ট্যুর').toString(), group: 'ইমপোর্ট', currency: PROF.currency || 'BDT', managerEmail: ME, managerUid: UID, managerName: PROF.name || '', managerMobile: PROF.mobile || '', managerWa: PROF.whatsapp || '', memberEmails: emails, msgTpl: MSG_DEFAULT, createdAt: serverTimestamp() });
    const keyToId = {}, ops = [];
    imp.members.forEach(m => {
      const ref = doc(collection(db, 'tours', tRef.id, 'members')); keyToId[m.key] = ref.id;
      ops.push({ ref, data: { name: m.name, email: m.email, mobile: m.mobile, whatsapp: m.whatsapp, active: m.active, createdAt: Date.now() } });
    });
    imp.deposits.forEach(d => ops.push({ ref: doc(collection(db, 'tours', tRef.id, 'deposits')), data: { memberId: keyToId[d.memberKey], name: imp.members.find(m => m.key === d.memberKey).name, date: d.date, amount: d.amount, createdAt: Date.now() } }));
    imp.expenses.forEach(e => ops.push({ ref: doc(collection(db, 'tours', tRef.id, 'expenses')), data: { desc: e.desc, amount: e.amount, date: e.date, all: e.all, memberIds: e.memberKeys.map(k => keyToId[k]), createdAt: Date.now() } }));
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(db);
      ops.slice(i, i + 400).forEach(o => b.set(o.ref, o.data));
      await b.commit();
    }
    $('rFile').value = '';
    closeSheet();
    await loadTours();
  }, 'ট্যুর ফেরত আনা হয়েছে');
  rd.readAsText(f);
});

/* ---------- ডাউনলোড ও ইনভয়েস ---------- */
function downloadFile(text, type, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
$('btnDlInv').addEventListener('click', () => {
  if (!CUR) return;
  const css = 'body{font-family:Arial,"Noto Sans Bengali",sans-serif;margin:16px;color:#1c2430}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #ccc;padding:6px}th{background:#d9e2f3}.head{background:#1f3864;color:#fff;text-align:center;padding:14px}.sub2{background:#2f5597;color:#fff;text-align:center;padding:5px}.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}.stat{background:#eef3fb;padding:8px;border-radius:8px}.sec{background:#2f5597;color:#fff;padding:6px;margin-top:10px}.pos{color:#1e7a46;font-weight:bold}.neg{color:#b42318;font-weight:bold}.c{text-align:center}.n{text-align:right}';
  downloadFile('<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><title>' + esc(CUR.name) + '</title><style>' + css + '</style></head><body>' + $('invoice').innerHTML + '</body></html>', 'text/html', 'invoice-' + lower(CUR.name).replace(/\s+/g, '-') + '-' + today() + '.html');
  toast('ইনভয়েস ডাউনলোড হয়েছে। ফাইলটি খুলে প্রিন্ট → PDF করতে পারেন।');
});

/* ---------- ট্যাব ---------- */
function showTab(t) {
  ['home', 'inv', 'mgr', 'prof', 'fx'].forEach(k => $('t-' + k).hidden = (k !== t));
  document.querySelectorAll('.pill button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  window.scrollTo(0, 0);
}
function showSub(s) {
  ['mem', 'dep', 'exp', 'msg', 'set'].forEach(k => $('sub-' + k).hidden = (k !== s));
  document.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.sub === s));
}
document.querySelectorAll('.pill button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => showSub(b.dataset.sub)));

/* ---------- ম্যানেজার ড্যাশবোর্ড ---------- */
let DASH = [];
const statusOf = (mem, dep, exp) => !mem ? 'সদস্য নেই' : (!dep && !exp) ? 'শুরু হয়নি' : (exp > dep ? 'ঘাটতি' : 'চলছে');
const stClass = st => (st === 'চলছে' || st === 'আসন্ন') ? 'st-ok' : (st === 'ঘাটতি' ? 'st-warn' : 'st-idle');
const symOf = c => (CURRENCIES[c] || CURRENCIES.BDT).sym;
async function loadDash() {
  const owned = await getDocs(query(collection(db, 'tours'), where('managerEmail', '==', ME)));
  const reqs = await getDocs(query(collection(db, 'joinRequests'), where('managerEmail', '==', ME)));
  const rows = [];
  for (const d of owned.docs) {
    const t = d.data();
    const s = await loadSub(d.id);
    const dep = s.deposits.reduce((a, x) => a + Number(x.amount || 0), 0);
    const exp = s.expenses.reduce((a, x) => a + Number(x.amount || 0), 0);
    const mem = s.members.filter(m => m.active).length;
    const pend = reqs.docs.filter(r => r.data().tourId === d.id).length;
    rows.push({ id: d.id, name: t.name, group: t.group || 'সাধারণ', cur: t.currency || 'BDT', members: mem, dep, exp, bal: dep - exp, pend, status: STATUS_LABEL[t.status || (t.ended ? 'ended' : 'ongoing')] || statusOf(mem, dep, exp) });
  }
  DASH = rows;
  $('kTours').textContent = rows.length;
  $('kFund').textContent = fmt(rows.reduce((a, x) => a + x.dep, 0));
  $('kExp').textContent = fmt(rows.reduce((a, x) => a + x.exp, 0));
  $('kReq').textContent = reqs.size;
  $('tourStatus').innerHTML = rows.length ? rows.map(x =>
    '<div class="trow" data-open="' + esc(x.id) + '"><div class="grow"><b>' + esc(x.name) + '</b>' +
    '<div class="sub">' + esc(x.group) + ' • সদস্য ' + x.members + (x.pend ? ' • অনুরোধ ' + x.pend : '') + '</div></div>' +
    '<span class="stchip ' + stClass(x.status) + '">' + x.status + '</span>' +
    '<div class="amtc">' + symOf(x.cur) + ' ' + fmt(x.bal) + '</div></div>').join('')
    : '<div class="empty">এখনো কোনো ট্যুর নেই</div>';
}
function downloadReport() {
  if (!DASH.length) return toast('আগে ড্যাশবোর্ড লোড হোক', true);
  const head = ['ট্যুর', 'গ্রুপ', 'মুদ্রা', 'সদস্য', 'মোট জমা', 'মোট খরচ', 'বাকি', 'অবস্থা', 'অপেক্ষমাণ অনুরোধ'];
  const rows = DASH.map(x => [x.name, x.group, x.cur, x.members, x.dep, x.exp, x.bal, x.status, x.pend]);
  const csv = '\uFEFF' + [head, ...rows].map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  downloadFile(csv, 'text/csv', 'tour-report-' + today() + '.csv');
}
async function loadReqs() {
  if (!CUR || CUR.role !== 'manager') return;
  const snap = await getDocs(query(collection(db, 'joinRequests'), where('managerEmail', '==', ME), where('tourId', '==', CUR.id)));
  CUR.requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  $('reqList').innerHTML = CUR.requests.map(r =>
    '<div class="row"><div class="grow"><b>' + esc(r.name || r.userEmail) + '</b><div class="sub">' + esc(r.userEmail) + (r.mobile ? ' • ' + esc(r.mobile) : '') + '</div></div>' +
    '<button class="btn small" data-approve="' + esc(r.id) + '">অনুমোদন</button>' +
    '<button class="btn danger small" data-reject="' + esc(r.id) + '">বাতিল</button></div>').join('') || '<div class="empty">কোনো অনুরোধ নেই</div>';
}
async function approveReq(id) {
  const rq = (CUR.requests || []).find(x => x.id === id);
  if (!rq) return;
  if ((CUR.memberEmails || []).includes(rq.userEmail)) throw new Error('এই Gmail আগেই সদস্য');
  const name = CUR.members.some(m => m.name === rq.name) ? (rq.name + ' (' + rq.userEmail + ')') : (rq.name || rq.userEmail);
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'tours', CUR.id, 'members')), { name, email: rq.userEmail, mobile: rq.mobile || '', whatsapp: rq.whatsapp || '', active: true, createdAt: Date.now() });
  batch.update(doc(db, 'tours', CUR.id), { memberEmails: arrayUnion(rq.userEmail) });
  batch.delete(doc(db, 'joinRequests', id));
  await batch.commit();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-approve],[data-reject]');
  if (!b || !CUR) return;
  if (b.dataset.approve) { await run(() => approveReq(b.dataset.approve), 'সদস্য হিসেবে যুক্ত হয়েছে'); await refresh(); await loadReqs(); }
  else { await run(() => deleteDoc(doc(db, 'joinRequests', b.dataset.reject)), 'অনুরোধ বাতিল হয়েছে'); await loadReqs(); }
});
let JOIN = null;
$('btnFind').addEventListener('click', () => run(async () => {
  const id = $('jTour').value.trim();
  if (!id) throw new Error('ট্যুর আইডি লিখুন');
  const snap = await getDoc(doc(db, 'tourPublic', id));
  if (!snap.exists()) throw new Error('এই আইডিতে কোনো ট্যুর পাওয়া যায়নি');
  const t = snap.data();
  if (t.managerEmail === ME) throw new Error('আপনি নিজেই এই ট্যুরের ম্যানেজার');
  JOIN = { tourId: id, managerEmail: t.managerEmail };
  $('jFound').innerHTML = '<div class="lite"><div class="sub">ট্যুর</div><strong>' + esc(t.name) + '</strong><div class="sub" style="margin-top:6px">ম্যানেজার</div><strong>' + esc(t.managerName || 'নাম দেওয়া নেই') + '</strong>' +
    '<button class="btn" id="btnJoin">যোগদানের অনুরোধ পাঠান</button></div>';
}));
document.addEventListener('click', e => {
  if (!e.target.closest('#btnJoin') || !JOIN) return;
  run(async () => {
    await addDoc(collection(db, 'joinRequests'), { tourId: JOIN.tourId, managerEmail: JOIN.managerEmail, userEmail: ME, name: PROF.name || ME.split('@')[0], mobile: PROF.mobile || '', whatsapp: PROF.whatsapp || '', status: 'pending', createdAt: serverTimestamp() });
    $('jFound').innerHTML = ''; $('jTour').value = ''; JOIN = null;
    await loadMyReqs();
  }, 'অনুরোধ পাঠানো হয়েছে');
});
async function loadMyReqs() {
  const snap = await getDocs(query(collection(db, 'joinRequests'), where('userEmail', '==', ME)));
  $('myReqs').innerHTML = snap.docs.length ? '<h3>আমার অনুরোধ</h3>' + snap.docs.map(d => '<div class="lite"><b>' + esc(d.data().tourId) + '</b><div class="sub">অপেক্ষমাণ, ম্যানেজার অনুমোদন দিলে ট্যুর আপনার তালিকায় আসবে</div></div>').join('') : '';
}
function openSheet(el, title) {
  $('ovlTitle').textContent = title;
  $('ovlBody').innerHTML = '';
  $('ovlBody').appendChild(el);
  el.hidden = false;
  $('ovl').hidden = false;
}
function closeSheet() {
  const kids = [...$('ovlBody').children];
  kids.forEach(k => { k.hidden = true; $('hold').appendChild(k); });
  $('ovl').hidden = true;
}
if ($('togProf')) $('togProf').addEventListener('click', () => openSheet($('panProf'), 'আমার প্রোফাইল / My profile'));
if ($('togNew')) $('togNew').addEventListener('click', () => openSheet($('panNew'), 'নতুন ট্যুর'));
if ($('togImp')) $('togImp').addEventListener('click', () => openSheet($('panImp'), 'JSON থেকে ফেরত'));
$('ovlX').addEventListener('click', closeSheet);
$('ovl').addEventListener('click', e => { if (e.target.id === 'ovl') closeSheet(); });
$('btnRepCsv').addEventListener('click', downloadReport);
$('btnCopyId').addEventListener('click', () => { if (CUR) navigator.clipboard.writeText(CUR.id).then(() => toast('ট্যুর আইডি কপি হয়েছে')); });
$('btnRn').addEventListener('click', () => run(async () => {
  const id = $('rnName').dataset.id, name = $('rnName').value.trim(), nameEn = $('rnNameEn').value.trim();
  if (!name) throw new Error('ট্যুরের নাম (বাংলা) লিখুন');
  await updateDoc(doc(db, 'tours', id), { name, nameEn });
  await setDoc(doc(db, 'tourPublic', id), { name, nameEn }, { merge: true });
  if (CUR && CUR.id === id) { CUR.name = name; CUR.nameEn = nameEn; renderTitle(); }
  closeSheet(); await loadTours();
}, 'নাম বদলানো হয়েছে'));
document.addEventListener('click', e => { if (e.target.closest('#btnOutX')) signOut(auth).then(() => toast('লগআউট হয়েছে')); });

$('btnBack').addEventListener('click', () => { CUR = null; showOnly('s-list'); renderHeader(); renderFooter(); loadTours(); });
$('btnPrint').addEventListener('click', () => window.print());
/* ---------- মুদ্রা রূপান্তর ---------- */
function fillCvSelects() {
  const opts = Object.keys(CURRENCIES).map(k => '<option value="' + k + '">' + esc(k + ' ' + CURRENCIES[k].sym + ' — ' + CURRENCIES[k].en) + '</option>').join('');
  $('cvFrom').innerHTML = opts; $('cvTo').innerHTML = opts;
  $('cvFrom').value = 'BDT'; $('cvTo').value = 'INR';
  cvLabels();
}
function cvLabels() { $('cvFromL').textContent = $('cvFrom').value; $('cvToL').textContent = $('cvTo').value; cvCalc(); }
function cvCalc() {
  const rate = Number($('cvRate').value), amt = Number($('cvAmt').value), o = $('cvOut');
  if (!(rate > 0) || !(amt > 0)) { o.innerHTML = '<span>রেট ও পরিমাণ লিখুন</span>'; return; }
  const to = CURRENCIES[$('cvTo').value];
  o.innerHTML = '<span>আপনি পাবেন</span><b>' + esc(to.sym) + ' ' + fmt(amt * rate) + '</b><small>' + fmt(amt) + ' ' + esc($('cvFrom').value) + ' × ' + rate + ' = ' + fmt(amt * rate) + ' ' + esc($('cvTo').value) + '</small>';
}
$('cvFrom').addEventListener('change', cvLabels);
$('cvTo').addEventListener('change', cvLabels);
$('cvRate').addEventListener('input', cvCalc);
$('cvAmt').addEventListener('input', cvCalc);
$('cvSwap').addEventListener('click', () => { const f = $('cvFrom').value; $('cvFrom').value = $('cvTo').value; $('cvTo').value = f; cvLabels(); });
fillCvSelects();

$('dDate').value = today(); $('eDate').value = today();
