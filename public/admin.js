import * as auth from './identity.js';

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k || k === 0)); return e; };
let data, inviteToken, toastTimer;

const toast = (msg, bad) => { const t = $('toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 8000 : 3500); };
const call = async (method, path, body) => {
  const binary = body instanceof Blob;
  const r = await fetch('/api/admin/' + path, { method, body: binary ? body : body && JSON.stringify(body), headers: body ? { 'Content-Type': binary ? body.type : 'application/json' } : {} });
  const out = await r.json().catch(() => ({ error: 'The staff page is not fully set up yet. Please see the guide.' }));
  if (r.ok && !out.error) return out;
  if (r.status === 401) { data = null; gate('signin', 'Please sign in again.'); }
  throw Object.assign(new Error(out.error || 'That did not work. Please try again.'), { status: r.status });
};
const run = async (button, job, done) => {
  button.disabled = true;
  try { await job(); if (done) toast(done); } catch (e) { toast(e.message || 'That did not work. Please try again.', true); } finally { button.disabled = false; }
};
const sure = (text, yes = 'Delete') => new Promise(ok => {
  $('askText').textContent = text; $('askYes').textContent = yes; $('ask').returnValue = '';
  $('askYes').onclick = () => $('ask').close('yes'); $('askNo').onclick = () => $('ask').close();
  $('ask').onclose = () => ok($('ask').returnValue === 'yes'); $('ask').showModal();
});

/* Signing in */
const gate = (form, msg = '') => {
  $('gate').hidden = false; $('app').hidden = true;
  for (const f of ['signin', 'choose']) $(f).hidden = f !== form;
  $('gateOut').hidden = form !== 'refused'; $('gateMsg').textContent = msg;
  $('gateTitle').textContent = form === 'choose' ? 'Choose a password' : 'Staff sign-in';
};
const load = async () => {
  try { data = await call('GET', 'all'); }
  catch (e) { if (e.status !== 401) gate(e.status === 403 ? 'refused' : 'signin', e.message); return; }
  $('gate').hidden = true; $('app').hidden = false; $('who').textContent = data.user; draw();
};
$('signin').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter || $('signin').querySelector('.main'); b.disabled = true; $('gateMsg').textContent = '';
  try { await auth.login($('email').value.trim(), $('password').value); $('password').value = ''; await load(); }
  catch { $('gateMsg').textContent = 'That email and password did not match an invited account.'; }
  b.disabled = false;
};
$('forgot').onclick = async () => {
  if (!$('email').reportValidity()) return;
  try { await auth.requestPasswordRecovery($('email').value.trim()); } catch {}
  $('gateMsg').textContent = 'If that address has an account, a reset link is on its way.';
};
$('choose').onsubmit = async e => {
  e.preventDefault(); const p = $('new1').value;
  if (p !== $('new2').value) { $('gateMsg').textContent = 'The two passwords are not the same.'; return; }
  try {
    if (inviteToken) await auth.acceptInvite(inviteToken, p); else await auth.updateUser({ password: p });
    inviteToken = null; $('choose').reset(); await load();
  } catch { $('gateMsg').textContent = 'That link may have expired. Ask for a new invitation or password link.'; }
};
$('signout').onclick = $('gateOut').onclick = async () => { try { await auth.logout(); } catch {} data = null; for (const id of ['guestList', 'tributeList']) $(id).replaceChildren(); gate('signin', 'You are signed out.'); };

/* Tabs */
const tab = name => { for (const b of document.querySelectorAll('[data-tab]')) { const on = b.dataset.tab === name; b.setAttribute('aria-selected', on); $(b.dataset.tab).hidden = !on; } };
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => tab(b.dataset.tab);

/* Guest list. The newest reply counts when the same name and email reply twice. */
const when = iso => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sorted = () => {
  const seen = new Set(), now = [], old = [];
  for (const g of data.rsvps) { const k = (g.email + '|' + g.name).toLowerCase().replace(/\s+/g, ' '); (seen.has(k) ? old : now).push(g); seen.add(k); }
  return { now: now.sort((a, b) => a.name.localeCompare(b.name)), old };
};
const drawGuests = () => {
  const { now, old } = sorted(), coming = now.filter(g => g.attendance === 'Attending'), f = $('f').value, q = $('q').value.trim().toLowerCase();
  $('nYes').textContent = coming.length; $('nNo').textContent = now.length - coming.length; $('nNeeds').textContent = coming.filter(g => g.needs).length;
  const list = (f === 'old' ? old : now).filter(g => (f === 'all' || f === 'old' || (f === 'needs' ? g.needs && g.attendance === 'Attending' : g.attendance === f)) && (!q || [g.name, g.email, g.organisation, g.designation].join(' ').toLowerCase().includes(q)));
  if (!list.length) { $('guestList').replaceChildren(make('p', { className: 'none soft', textContent: data.rsvps.length ? 'No guests match.' : 'No replies yet. They will appear here as guests respond.' })); return; }
  const rows = list.map(g => {
    const del = make('button', { className: 'text risk', textContent: 'Delete' }); del.setAttribute('aria-label', 'Delete reply from ' + g.name);
    del.onclick = async () => { if (await sure('Delete the reply from ' + g.name + '? This cannot be undone.')) run(del, async () => { await call('DELETE', 'entry', { key: g.key }); data.rsvps = data.rsvps.filter(x => x.key !== g.key); drawGuests(); }, 'Reply deleted'); };
    return make('tr', {}, make('td', {}, make('b', { textContent: g.name }), make('small', { textContent: g.email })), make('td', {}, g.organisation, make('small', { textContent: g.designation })),
      make('td', { className: g.attendance === 'Attending' ? 'yes' : 'no', textContent: g.attendance }), make('td', { textContent: g.needs }), make('td', { className: 'soft', textContent: when(g.at) }), make('td', {}, del));
  });
  $('guestList').replaceChildren(make('table', {}, make('thead', {}, make('tr', {}, ...['Guest', 'Organisation', 'Reply', 'Dietary or access needs', 'Received', ''].map(t => make('th', { textContent: t, scope: 'col' }))))  , make('tbody', {}, ...rows)));
};
$('q').oninput = $('f').onchange = drawGuests;
$('refresh').onclick = e => run(e.target, async () => { const d = await call('GET', 'all'); data.rsvps = d.rsvps; data.tributes = d.tributes; drawGuests(); drawTributes(); }, 'Up to date');
$('print').onclick = () => print();

const save = (name, head, rows) => {
  // A leading apostrophe stops Excel from running a reply that starts like a formula.
  const cell = v => { v = String(v ?? ''); return '"' + (/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"'; };
  const a = make('a', { href: URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
$('csv').onclick = () => save('send-forth-guest-list.csv', ['Full name', 'Email', 'Organisation', 'Designation', 'Reply', 'Dietary or access needs', 'Received'], sorted().now.map(g => [g.name, g.email, g.organisation, g.designation, g.attendance, g.needs, when(g.at)]));
$('csvT').onclick = () => save('send-forth-tributes.csv', ['Full name', 'Organisation or role', 'Tribute', 'May be shown', 'On website', 'Received'], data.tributes.map(t => [t.name, t.organisation, t.text, t.mayShare ? 'Yes' : 'No', t.show ? 'Yes' : 'No', when(t.at)]));

/* Tributes */
const drawTributes = () => {
  if (!data.tributes.length) { $('tributeList').replaceChildren(make('p', { className: 'none soft', textContent: 'No tributes yet. They will appear here for you to read first.' })); return; }
  $('tributeList').replaceChildren(make('div', { className: 'cards' }, ...data.tributes.map(t => {
    const show = make('button', { className: t.show ? '' : 'main', textContent: t.show ? 'Take off website' : 'Show on website' }), del = make('button', { className: 'text risk', textContent: 'Delete' });
    show.onclick = () => run(show, async () => { await call('POST', 'tribute', { key: t.key, show: !t.show }); t.show = !t.show; drawTributes(); }, t.show ? 'Taken off the website' : 'Now on the website');
    del.onclick = async () => { if (await sure('Delete the tribute from ' + t.name + '? This cannot be undone.')) run(del, async () => { await call('DELETE', 'entry', { key: t.key }); data.tributes = data.tributes.filter(x => x.key !== t.key); drawTributes(); }, 'Tribute deleted'); };
    return make('article', {}, make('div', {}, make('h3', { textContent: t.name }), make('p', { className: 'soft', textContent: [t.organisation, when(t.at)].filter(Boolean).join(', ') })), make('blockquote', { textContent: t.text }),
      make('p', { className: t.show ? 'yes' : 'soft', textContent: t.show ? 'On the website' : t.mayShare ? 'Waiting for your decision' : 'Private: this person did not agree to have it shown' }), make('div', { className: 'row' }, t.mayShare && show, del));
  })));
};

/* Every picture is cropped to the exact shape of its box on the website and saved at one fixed size.
   This happens in the browser before sending, which also removes any location data. */
const SIZES = { landing: [1200, 1257], hero: [1800, 720] }, sizeOf = slot => SIZES[slot] || [1500, 1000];
const toFile = (canvas, type) => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('That picture could not be prepared.')), type, .87));
const prepare = async (file, slot) => {
  let pic; try { pic = await createImageBitmap(file); } catch { throw new Error('That file could not be opened. Please choose a JPG or PNG picture.'); }
  if (slot === 'logo') { // a logo is never cropped, only made smaller
    const k = Math.min(1, 900 / Math.max(pic.width, pic.height)), c = make('canvas', { width: Math.round(pic.width * k), height: Math.round(pic.height * k) });
    c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); return toFile(c, 'image/png');
  }
  const [W, H] = sizeOf(slot), c = $('fitBox'), x = c.getContext('2d'), fill = Math.max(W / pic.width, H / pic.height);
  c.width = W; c.height = H; $('fitZoom').value = 1;
  let px = .5, py = slot.startsWith('photo') ? .3 : .5; // where to start: keep heads in view
  const limit = v => Math.min(1, Math.max(0, v));
  const draw = () => {
    const k = fill * $('fitZoom').value, w = pic.width * k, h = pic.height * k;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(pic, (W - w) * px, (H - h) * py, w, h);
    $('fitSmall').hidden = k < 1.7;
  };
  const move = (dx, dy) => { // in picture pixels
    const k = fill * $('fitZoom').value, w = pic.width * k - W, h = pic.height * k - H;
    if (w > .5) px = limit(px - dx / w); if (h > .5) py = limit(py - dy / h); draw();
  };
  let last;
  c.onpointerdown = e => { last = e; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!last) return; const r = W / c.clientWidth; move((e.clientX - last.clientX) * r, (e.clientY - last.clientY) * r); last = e; };
  c.onpointerup = c.onpointercancel = () => { last = null; };
  c.onkeydown = e => { const d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key]; if (d) { e.preventDefault(); move(...d); } };
  $('fitZoom').oninput = draw; draw();
  const use = await new Promise(ok => {
    $('fit').returnValue = ''; $('fitYes').onclick = () => $('fit').close('yes'); $('fitNo').onclick = () => $('fit').close();
    $('fit').onclose = () => ok($('fit').returnValue === 'yes'); $('fit').showModal();
  });
  return use ? toFile(c, 'image/jpeg') : null;
};
const url = slot => data.images[slot] ? (window.PREVIEW_PICS?.[slot] || '/api/image/' + slot + '?v=' + data.images[slot]) : { logo: '/logo.png', hero: '/hero.jpg', landing: '/landing.jpg' }[slot];
const picture = (slot, title, note, extra) => {
  const box = make('div', { className: 'pic ' + slot }), input = make('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true }), pick = make('button', { className: 'main' }), undo = make('button', { className: 'text risk' });
  if (slot !== 'logo') box.style.aspectRatio = sizeOf(slot).join('/'); if (slot === 'landing') box.style.width = 'min(100%,230px)';
  pick.setAttribute('aria-label', 'Choose picture: ' + title);
  const draw = () => {
    const src = url(slot), own = !!data.images[slot], builtIn = !slot.startsWith('photo');
    box.replaceChildren(src ? make('img', { src, alt: '' }) : 'No picture yet'); pick.textContent = src ? 'Change picture' : 'Upload picture';
    undo.textContent = builtIn ? 'Go back to the original' : 'Remove picture'; undo.hidden = !own;
  };
  pick.onclick = () => input.click();
  input.onchange = () => { const file = input.files[0]; input.value = ''; if (file) run(pick, async () => { const ready = await prepare(file, slot); if (!ready) return; data.images = (await call('POST', 'image/' + slot, ready)).images; draw(); toast('Picture saved'); }); };
  undo.onclick = async () => { if (await sure('Remove this picture from the website?', 'Remove')) run(undo, async () => { data.images = (await call('DELETE', 'image/' + slot)).images; draw(); }, 'Picture removed'); };
  draw();
  return make('article', {}, make('div', {}, make('h3', { textContent: title }), note && make('p', { className: 'soft', textContent: note })), box, make('div', { className: 'row' }, pick, undo, input), extra);
};
const drawPictures = () => {
  $('mainPics').replaceChildren(picture('landing', 'Landing picture', 'Almost square, beside the RSVP form'), picture('hero', 'Achievements background', 'Wide photo, shown under a navy tint'), picture('logo', 'InfraCredit logo', 'PNG with a clear or white background'));
  $('eventPics').replaceChildren(...data.settings.moments.map((m, i) => {
    const f = (label, value, max, tag = 'input') => { const e = make(tag, { value, maxLength: max }); return [e, make('label', {}, label, e)]; };
    const [y, ly] = f('Year', m.year, 12), [t, lt] = f('Title', m.title, 90), [x, lx] = f('Caption', m.text, 220, 'textarea'), b = make('button', { textContent: 'Save wording' });
    b.onclick = () => run(b, async () => { data.settings = (await call('POST', 'settings', { moment: { index: i, year: y.value, title: t.value, text: x.value } })).settings; }, 'Wording saved');
    return picture('photo-' + (i + 1), 'Event photo ' + (i + 1), '', make('div', { className: 'tri' }, ly, lt, lx, b));
  }));
};

/* Programme. Edits stay on this page until they are saved. */
let plan = [], dirty = false;
const mark = on => { dirty = on; $('progDirty').textContent = on ? 'You have changes that are not saved yet.' : ''; };
const drawProgramme = focus => {
  $('progParts').replaceChildren(...plan.map((p, pi) => {
    const field = (obj, key, label, max, extra = {}) => { const e = make('input', { value: obj[key], maxLength: max, ...extra }); e.oninput = () => { obj[key] = e.value; mark(true); }; return make('label', {}, label, e); };
    const rows = p.items.map((x, i) => {
      const bold = make('input', { type: 'checkbox', checked: x.bold }); bold.onchange = () => { x.bold = bold.checked; mark(true); };
      const name = x.title || 'new item', move = (by, sign, word) => { const b = make('button', { textContent: sign, disabled: !p.items[i + by] }); b.setAttribute('aria-label', 'Move ' + word + ': ' + name); b.onclick = () => { [p.items[i], p.items[i + by]] = [p.items[i + by], p.items[i]]; mark(true); drawProgramme([pi, i + by]); }; return b; };
      const del = make('button', { className: 'text risk', textContent: 'Remove' }); del.setAttribute('aria-label', 'Remove: ' + name); del.onclick = () => { p.items.splice(i, 1); mark(true); drawProgramme(); };
      return make('li', {}, field(x, 'time', 'Time', 30, { placeholder: '4:30 – 5:15' }), field(x, 'title', 'What happens', 200), field(x, 'note', 'Smaller line (optional)', 200), make('div', { className: 'mv' }, move(-1, '↑', 'up'), move(1, '↓', 'down'), del), make('label', { className: 'tick' }, bold, 'Show in bold'));
    });
    const add = make('button', { textContent: 'Add an item', disabled: p.items.length >= 40 }); add.onclick = () => { p.items.push({ time: '', title: '', note: '', bold: false }); mark(true); drawProgramme([pi, p.items.length - 1]); };
    return make('div', { className: 'panel part' }, field(p, 'heading', pi ? 'Second part heading' : 'First part heading', 80), make('ol', {}, ...rows), add);
  }));
  if (focus) document.querySelectorAll('#progParts .part')[focus[0]].querySelectorAll('li')[focus[1]].querySelector('input').focus();
};
const resetProgramme = () => { plan = structuredClone(data.settings.programme); mark(false); drawProgramme(); };
$('progSave').onclick = $('progSave2').onclick = e => run(e.target, async () => {
  const items = plan.flatMap(p => p.items);
  if (items.some(x => !x.title.trim() && (x.time.trim() || x.note.trim()))) throw new Error('One item has no name. Fill in “What happens”, or remove it.');
  data.settings = (await call('POST', 'settings', { programme: plan })).settings; resetProgramme();
}, 'Programme saved. It is on the website now');
$('progUndo').onclick = async () => { if (!dirty || await sure('Undo the changes you have not saved?', 'Undo')) resetProgramme(); };
addEventListener('beforeunload', e => { if (dirty || achDirty) e.preventDefault(); });

/* Achievements. Edits stay on this page until they are saved. */
let ach, achDirty = false;
const markAch = on => { achDirty = on; $('achDirty').textContent = on ? 'You have changes that are not saved yet.' : ''; };
const drawAch = focus => {
  const field = (obj, key, label, max, extra = {}) => { const e = make('input', { value: obj[key], maxLength: max, ...extra }); e.oninput = () => { obj[key] = e.value; markAch(true); }; return make('label', {}, label, e); };
  const part = (index, title, before, items, max, big, bigLabel, hint, textLabel) => {
    const rows = items.map((x, i) => {
      const name = [x[big], x.text].filter(Boolean).join(' ') || 'new item';
      const move = (by, sign, word) => { const b = make('button', { textContent: sign, disabled: !items[i + by] }); b.setAttribute('aria-label', 'Move ' + word + ': ' + name); b.onclick = () => { [items[i], items[i + by]] = [items[i + by], items[i]]; markAch(true); drawAch([index, i + by]); }; return b; };
      const del = make('button', { className: 'text risk', textContent: 'Remove' }); del.setAttribute('aria-label', 'Remove: ' + name); del.onclick = () => { items.splice(i, 1); markAch(true); drawAch(); };
      return make('li', { className: 'two' }, field(x, big, bigLabel, big === 'year' ? 12 : 24, { placeholder: hint }), field(x, 'text', textLabel, 160), make('div', { className: 'mv' }, move(-1, '↑', 'up'), move(1, '↓', 'down'), del));
    });
    const add = make('button', { textContent: 'Add an item', disabled: items.length >= max }); add.onclick = () => { items.push({ [big]: '', text: '' }); markAch(true); drawAch([index, items.length - 1]); };
    return make('div', { className: 'panel part' }, make('h3', { textContent: title }), before, make('ol', {}, ...rows), add);
  };
  const intro = field(ach, 'intro', 'Line under the section title', 300); intro.className = 'long';
  $('achParts').replaceChildren(
    part(0, 'Headline figures', intro, ach.figures, 12, 'value', 'Figure', '₦426bn', 'What it means'),
    part(1, 'List of firsts', field(ach, 'firstsHeading', 'Heading', 80), ach.firsts, 15, 'year', 'Year', '2017', 'What was first'),
    make('div', { className: 'panel part' }, make('h3', { textContent: 'Source' }), make('p', { className: 'soft', textContent: 'Guests see this under the figures. Keep it true if you change them.' }), field(ach, 'source', 'Name of the source', 160), field(ach, 'sourceUrl', 'Web link (optional)', 400, { type: 'url', placeholder: 'https://' })));
  if (focus) document.querySelectorAll('#achParts .part')[focus[0]].querySelectorAll('li')[focus[1]].querySelector('input').focus();
};
const resetAch = () => { ach = structuredClone(data.settings.achievements); markAch(false); drawAch(); };
$('achSave').onclick = $('achSave2').onclick = e => run(e.target, async () => {
  if ([...ach.figures.map(x => [x.value, x.text]), ...ach.firsts.map(x => [x.year, x.text])].some(([a, b]) => a.trim() && !b.trim())) throw new Error('One item has no description. Fill it in, or remove the item.');
  if (ach.sourceUrl.trim() && !/^https:\/\/\S+$/.test(ach.sourceUrl.trim())) throw new Error('The source link must start with https://');
  ach.sourceUrl = ach.sourceUrl.trim();
  data.settings = (await call('POST', 'settings', { achievements: ach })).settings; resetAch();
}, 'Achievements saved. They are on the website now');
$('achUndo').onclick = async () => { if (!achDirty || await sure('Undo the changes you have not saved?', 'Undo')) resetAch(); };

/* Event details */
const fields = ['venue', 'address', 'replyBy', 'contact', 'landingAlt'];
const drawDetails = () => { for (const k of fields) $(k).value = data.settings[k]; $('showStatements').checked = data.settings.showStatements; };
$('detailForm').onsubmit = e => { e.preventDefault(); run(e.submitter || $('detailForm').querySelector('.main'), async () => { data.settings = (await call('POST', 'settings', { ...Object.fromEntries(fields.map(k => [k, $(k).value])), showStatements: $('showStatements').checked })).settings; drawDetails(); }, 'Details saved. They are on the website now'); };

const draw = () => { drawGuests(); drawTributes(); resetProgramme(); resetAch(); drawPictures(); drawDetails(); };
tab('guests');
(async () => {
  gate('', 'Loading…');
  try {
    const r = await auth.handleAuthCallback();
    if (/_token=/.test(location.hash)) history.replaceState(null, '', location.pathname);
    if (r?.type === 'invite') { inviteToken = r.token; gate('choose'); return; }
    if (r?.type === 'recovery') { gate('choose'); return; }
  } catch { gate('signin', 'That link has expired or was already used. Ask for a new one.'); return; }
  let user = null; try { user = await auth.getUser(); } catch {}
  if (user) await load(); else gate('signin');
})();
