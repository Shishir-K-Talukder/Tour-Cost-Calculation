// কামাখ্যা মন্দির ও দার্জিলিং ট্যুর – মাল্টি-ম্যানেজার ব্যাকএন্ড (v3)
// প্রতিটি ট্যুর = একটি Google Drive ফোল্ডার + তার ভেতরে tour-hisab-data.json।
// ওয়েব অ্যাপ "Execute as: User accessing" এবং "Anyone with Google account" হিসেবে deploy করুন।
// তখন প্রতিটি ইউজার নিজের Drive ও Gmail দিয়ে কাজ করে, অন্যের ট্যুর শুধু Drive অ্যাক্সেস থাকলে দেখতে পারে।

var DATA_FILE = 'tour-hisab-data.json';
var DEFAULT_NAMES = ['শিশির তালুকদার', 'সাধন তালুকদার', 'প্ললব ব্যানার্জি', 'অনুজ-প্রতিম প্রামানিক'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('ট্যুর হিসাব')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- ছোট সাহায্যকারী ---------- */
function me_() { return String(Session.getActiveUser().getEmail() || '').toLowerCase(); }
function requireLogin_() {
  var e = me_();
  if (!e) throw new Error('Gmail দিয়ে সাইন-ইন করুন');
  return e;
}
function props_() { return PropertiesService.getUserProperties(); }
function readList_(key) { var s = props_().getProperty(key); return s ? JSON.parse(s) : []; }
function writeList_(key, v) { props_().setProperty(key, JSON.stringify(v)); }
function uuid_() { return Utilities.getUuid(); }
function today_() { return Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyyy-MM-dd'); }
function dateOk_(s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : today_(); }
function num_(v) { var n = Number(v); if (!(n > 0)) throw new Error('টাকার পরিমাণ ঠিক নেই'); return n; }
function text_(v, msg) { var s = String(v || '').replace(/\s+/g, ' ').trim(); if (!s) throw new Error(msg); return s; }
function folderIdOf_(s) {
  s = String(s || '').trim();
  var m = s.match(/folders\/([-\w]+)/);
  return m ? m[1] : s;
}

/* ---------- ডেটা ফাইল ---------- */
function dataFileOf_(folder) {
  var it = folder.getFilesByName(DATA_FILE);
  return it.hasNext() ? it.next() : null;
}
function readDb_(folder) {
  var f = dataFileOf_(folder);
  return f ? JSON.parse(f.getBlob().getDataAsString() || '{}') : null;
}
function normDb_(db) {
  db = db || {};
  db.deposits = db.deposits || [];
  db.expenses = db.expenses || [];
  if (!db.participants || !db.participants.length) {
    db.participants = DEFAULT_NAMES.map(function (n) {
      return { name: n, active: true, email: '', mobile: '', whatsapp: '' };
    });
  }
  return db;
}
function writeDb_(folder, db) {
  var txt = JSON.stringify(db);
  var f = dataFileOf_(folder);
  if (f) { f.setContent(txt); } else { folder.createFile(DATA_FILE, txt, 'application/json'); }
}

/* ---------- ভূমিকা ---------- */
function isEditor_(folder, email) {
  return folder.getEditors().some(function (u) { return u.getEmail().toLowerCase() === email; });
}
function isOwner_(folder, email) {
  var o = folder.getOwner();
  return !!o && o.getEmail().toLowerCase() === email;
}
// 'manager' = মালিক বা এডিটর, 'participant' = তালিকায় থাকা Gmail, না হলে null
function roleOf_(folder, db, email) {
  if (isOwner_(folder, email) || isEditor_(folder, email)) return 'manager';
  var listed = db.participants.some(function (p) {
    return String(p.email || '').toLowerCase() === email;
  });
  return listed ? 'participant' : null;
}
function meOf_(db, email) {
  for (var i = 0; i < db.participants.length; i++) {
    if (String(db.participants[i].email || '').toLowerCase() === email) return db.participants[i];
  }
  return null;
}

/* ---------- ট্যুর তালিকা ও নতুন ট্যুর ---------- */
function listTours() {
  var email = requireLogin_();
  var managed = readList_('TOURS').filter(function (t) {
    try { DriveApp.getFolderById(t.id); return true; } catch (e) { return false; }
  });
  return { email: email, tours: managed, joined: readList_('JOINED') };
}

// নতুন ট্যুর: ফোল্ডার + ডেটা ফাইল তৈরি। share: 'private' | 'view' | 'edit'
function createTour(o) {
  var email = requireLogin_();
  var name = text_(o.name, 'ট্যুরের নাম লিখুন');
  var group = text_(o.group || 'সাধারণ', 'গ্রুপের নাম লিখুন');
  var folder = DriveApp.createFolder(name);
  writeDb_(folder, normDb_({}));
  if (o.share === 'view') {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } else if (o.share === 'edit') {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  }
  var list = readList_('TOURS');
  var t = { id: folder.getId(), name: name, group: group, url: folder.getUrl() };
  list.push(t);
  writeList_('TOURS', list);
  return t;
}

// বিদ্যমান ফোল্ডার লিংক: মালিক হলে ম্যানেজার হিসেবে যুক্ত হবে (ফাইল না থাকলে তৈরি হবে),
// অংশগ্রহণকারী হলে তার ট্যুর তালিকায় যুক্ত হবে।
function linkTour(o) {
  var email = requireLogin_();
  var folder = DriveApp.getFolderById(folderIdOf_(o.link));
  var db = readDb_(folder);
  if (roleOf_(folder, normDb_(db), email) === 'manager') {
    if (!db) writeDb_(folder, normDb_({}));
    var managed = readList_('TOURS');
    if (!managed.some(function (t) { return t.id === folder.getId(); })) {
      managed.push({ id: folder.getId(), name: folder.getName(), group: text_(o.group || 'সাধারণ', 'গ্রুপ'), url: folder.getUrl() });
      writeList_('TOURS', managed);
    }
    return { role: 'manager' };
  }
  if (!db) throw new Error('এই ফোল্ডারে ট্যুরের ডেটা নেই');
  var n = normDb_(db);
  if (roleOf_(folder, n, email) !== 'participant') throw new Error('আপনার Gmail এই ট্যুরের তালিকায় নেই');
  var joined = readList_('JOINED');
  if (!joined.some(function (t) { return t.id === folder.getId(); })) {
    joined.push({ id: folder.getId(), name: folder.getName(), url: folder.getUrl() });
    writeList_('JOINED', joined);
  }
  return { role: 'participant' };
}

function setGroup(id, group) {
  var list = readList_('TOURS');
  list.forEach(function (t) { if (t.id === id) t.group = text_(group, 'গ্রুপের নাম লিখুন'); });
  writeList_('TOURS', list);
  return true;
}

function removeFromList(id, kind) {
  var key = kind === 'joined' ? 'JOINED' : 'TOURS';
  writeList_(key, readList_(key).filter(function (t) { return t.id !== id; }));
  return true;
}

/* ---------- একটি ট্যুর পড়া ---------- */
function getTour(id) {
  var email = requireLogin_();
  var folder = DriveApp.getFolderById(id);
  var db = normDb_(readDb_(folder));
  var role = roleOf_(folder, db, email);
  if (!role) throw new Error('অ্যাক্সেস নেই। ম্যানেজারকে আপনার Gmail যোগ করতে বলুন');
  var me = meOf_(db, email);
  return { id: id, name: folder.getName(), role: role, email: email, me: me ? me.name : '', db: db };
}

/* ---------- ম্যানেজারের কাজ (লেখা) ---------- */
// সব লেখার আগে ম্যানেজার যাচাই হয়; অংশগ্রহণকারী লিখতে পারবে না
function mutate_(id, fn) {
  var email = requireLogin_();
  var folder = DriveApp.getFolderById(id);
  var db = normDb_(readDb_(folder));
  if (roleOf_(folder, db, email) !== 'manager') throw new Error('শুধু ম্যানেজার এটি করতে পারবেন');
  var res = fn(db, folder);
  writeDb_(folder, db);
  return res === undefined ? true : res;
}

function activeNames_(db) {
  return db.participants.filter(function (p) { return p.active; }).map(function (p) { return p.name; });
}

function addDeposit(id, o) {
  return mutate_(id, function (db) {
    if (activeNames_(db).indexOf(o.name) < 0) throw new Error('নাম ঠিক নেই');
    db.deposits.push({ id: uuid_(), date: dateOk_(o.date), name: o.name, amount: num_(o.amount) });
  });
}

function addExpense(id, o) {
  return mutate_(id, function (db) {
    var act = activeNames_(db);
    var mem = o.all ? act : (o.members || []).filter(function (n) { return act.indexOf(n) >= 0; });
    if (!mem.length) throw new Error('কে কে ছিল বেছে নিন');
    db.expenses.push({
      id: uuid_(), date: dateOk_(o.date), desc: text_(o.desc, 'বিবরণ লিখুন'),
      amount: num_(o.amount), all: !!o.all, members: mem
    });
  });
}

function deleteEntry(id, type, entryId) {
  return mutate_(id, function (db) {
    var key = type === 'dep' ? 'deposits' : 'expenses';
    db[key] = db[key].filter(function (x) { return x.id !== entryId; });
  });
}

// নতুন সদস্য + (Gmail দিলে) Drive-এ দেখার অ্যাক্সেস
function addParticipant(id, o) {
  return mutate_(id, function (db, folder) {
    var name = text_(o.name, 'নাম লিখুন');
    if (db.participants.some(function (p) { return p.name === name; })) throw new Error('এই নাম আগেই আছে');
    var email = String(o.email || '').trim().toLowerCase();
    if (email && db.participants.some(function (p) { return String(p.email || '').toLowerCase() === email; })) {
      throw new Error('এই Gmail আগেই যুক্ত আছে');
    }
    db.participants.push({
      name: name, active: true, email: email,
      mobile: String(o.mobile || '').trim(), whatsapp: String(o.whatsapp || '').trim()
    });
    if (email) folder.addViewer(email);
  });
}

function setParticipantActive(id, name, active) {
  return mutate_(id, function (db) {
    db.participants.forEach(function (p) { if (p.name === name) p.active = !!active; });
  });
}

// অ্যাক্সেস বন্ধ: Drive থেকে সরানো হয়, তালিকা থেকে নয় (হিসাব থেকে যায়)
function revokeAccess(id, email) {
  return mutate_(id, function (db, folder) {
    var e = String(email || '').trim().toLowerCase();
    try { folder.removeViewer(e); } catch (err) { /* আগে থেকে না থাকলে */ }
    db.participants.forEach(function (p) {
      if (String(p.email || '').toLowerCase() === e) p.email = '';
    });
  });
}

/* ---------- অংশগ্রহণকারীর প্রোফাইল (ইউজারের নিজের) ---------- */
function getProfile() { return readList_('PROFILE')[0] || null; }
function saveProfile(o) {
  requireLogin_();
  var p = {
    name: text_(o.name, 'নাম লিখুন'),
    mobile: String(o.mobile || '').trim(),
    whatsapp: String(o.whatsapp || '').trim(),
    email: me_()
  };
  writeList_('PROFILE', [p]);
  return p;
}

/* ---------- ব্যাকআপ ---------- */
function backupTour(id) {
  var email = requireLogin_();
  var folder = DriveApp.getFolderById(id);
  var db = normDb_(readDb_(folder));
  if (roleOf_(folder, db, email) !== 'manager') throw new Error('শুধু ম্যানেজার ব্যাকআপ নিতে পারবেন');
  var f = dataFileOf_(folder);
  if (!f) return null;
  return f.makeCopy('backup-' + today_() + '-' + Date.now() + '.json', folder).getUrl();
}

// মौজুদা সদস্যের সাথে Gmail জুড়ে দেওয়া (ডিফল্ট ৪ জনের জন্যও)
function setParticipantEmail(id, name, email) {
  return mutate_(id, function (db, folder) {
    var e = String(email || '').trim().toLowerCase();
    var p = db.participants.filter(function (x) { return x.name === name; })[0];
    if (!p) throw new Error('সদস্য পাওয়া যায়নি');
    if (!e) throw new Error('Gmail লিখুন');
    if (db.participants.some(function (x) { return x !== p && String(x.email || '').toLowerCase() === e; })) {
      throw new Error('এই Gmail আগেই অন্য সদস্যের সাথে যুক্ত');
    }
    p.email = e;
    folder.addViewer(e);
  });
}
