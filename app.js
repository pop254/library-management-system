const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'libranest-v2', DAY = 864e5, RATE = 20;
const CATS = ['Computing', 'Engineering', 'Science', 'Fiction', 'History'];
const COLORS = ['#2F4A3C', '#B8892B', '#6B2D2D', '#4E7A62', '#5C7A8A'];
const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const plus = n => iso(Date.now() + n * DAY), today = () => plus(0);
const gap = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY);


function seed() {
  const B = [['Clean Code', 'Robert C. Martin', 'Computing', 250, 3], ['Eloquent JavaScript', 'Marijn Haverbeke', 'Computing', 230, 3], ['Introduction to Algorithms', 'Thomas H. Cormen', 'Computing', 270, 2], ['Engineering Mechanics', 'R. C. Hibbeler', 'Engineering', 25, 3], ['Circuit Analysis', 'Charles Alexander', 'Engineering', 190, 2], ['Thermodynamics', 'Yunus Cengel', 'Engineering', 10, 3], ['A Brief History of Time', 'Stephen Hawking', 'Science', 200, 3], ['The Selfish Gene', 'Richard Dawkins', 'Science', 140, 3], ['Weep Not, Child', 'Ngũgĩ wa Thiong’o', 'Fiction', 340, 2], ['Things Fall Apart', 'Chinua Achebe', 'Fiction', 20, 3], ['Sapiens', 'Yuval Noah Harari', 'History', 310, 3], ['Guns, Germs, and Steel', 'Jared Diamond', 'History', 160, 2]];
  const M = [['Amina Wanjiru', 'Computing', 'Active'], ['Brian Otieno', 'Science', 'Active'], ['Faith Chebet', 'Engineering', 'Active'], ['Kevin Mutua', 'History', 'Active'], ['Lydia Njoroge', 'Computing', 'Suspended'], ['Samuel Kiprop', 'Engineering', 'Active'], ['Zawadi Hassan', 'Fiction', 'Active'], ['Peter Mwangi', 'Science', 'Active']];
  const L = [[2, 1, -5, 9, null, 0, 0], [7, 2, -20, -6, null, 0, 0], [12, 3, -3, 11, null, 0, 0], [11, 4, -12, 2, -4, 0, 1], [5, 6, -9, -2, null, 0, 0], [1, 6, -6, 8, null, 0, 0], [3, 7, -25, -11, -5, 120, 0]];
  return {
    books: B.map((b, i) => ({ id: i + 1, title: b[0], author: b[1], cat: b[2], hue: b[3], copies: b[4], isbn: '', year: '' })),
    members: M.map((m, i) => ({ id: i + 1, mid: 'STU-' + (1001 + i), name: m[0], faculty: m[1], status: m[2] })),
    loans: L.map((l, i) => ({ id: i + 1, bookId: l[0], memberId: l[1], issued: plus(l[2]), due: plus(l[3]), returned: l[4] === null ? null : plus(l[4]), fine: l[5], paid: !!l[6] })),
    next: { book: 13, member: 9, loan: 8 }
  };
}
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
if (!db) { db = seed(); save(); }
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

const book = id => db.books.find(b => b.id === id), member = id => db.members.find(m => m.id === id);
const bTitle = l => (book(l.bookId) || { title: '(deleted book)' }).title;
const mName = l => (member(l.memberId) || { name: '(deleted member)' }).name;
const active = () => db.loans.filter(l => !l.returned);
const avail = b => b.copies - active().filter(l => l.bookId === b.id).length;
const fineOf = l => l.returned ? l.fine : Math.max(0, gap(l.due, today())) * RATE;
const status = l => l.returned ? 'Returned' : l.due < today() ? 'Overdue' : 'Issued';
const badge = (c, t) => `<span class="badge b-${c}">${t}</span>`;
const kes = n => 'KES ' + n.toLocaleString();
const unpaid = () => db.loans.filter(l => !l.paid && fineOf(l) > 0);

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400); }
const page = document.body.dataset.page;
const sess = JSON.parse(sessionStorage.getItem('ln-user') || 'null');
const views = {};


views.dashboard = () => {
  const od = active().filter(l => l.due < today());
  const cards = [['Book titles', db.books.length, '#2F4A3C'], ['Copies available', db.books.reduce((s, b) => s + avail(b), 0), '#4E7A62'], ['Members', db.members.length, '#5C7A8A'],
    ['Active loans', active().length, '#B8892B'], ['Overdue', od.length, '#9B3B35'], ['Fines owed', kes(unpaid().reduce((s, l) => s + fineOf(l), 0)), '#6B2D2D']];
  $('#stats').innerHTML = cards.map(c => `<div class="stat" style="--c:${c[2]}"><small>${c[0]}</small><b>${c[1]}</b></div>`).join('');
  const per = CATS.map(c => db.loans.filter(l => (book(l.bookId) || {}).cat === c).length), max = Math.max(1, ...per);
  $('#bars').innerHTML = CATS.map((c, i) => `<div title="${per[i]} loans"><span>${per[i]}</span><i style="height:${per[i] / max * 80}%"></i>${c}</div>`).join('');
  const cnt = CATS.map(c => db.books.filter(b => b.cat === c).length), tot = Math.max(1, cnt.reduce((a, b) => a + b, 0));
  let acc = 0;
  $('#donut').style.background = 'conic-gradient(' + cnt.map((n, i) => { const a = acc / tot * 360; acc += n; return `${COLORS[i]} ${a}deg ${acc / tot * 360}deg`; }).join(',') + ')';
  $('#legend').innerHTML = CATS.map((c, i) => `<li><i style="background:${COLORS[i]}"></i>${c} (${cnt[i]})</li>`).join('');
  $('#recent').innerHTML = db.loans.slice().reverse().slice(0, 6).map(l => `<tr><td>${esc(bTitle(l))}</td><td>${esc(mName(l))}</td><td>${l.issued}</td><td>${l.due}</td><td>${badge(status(l), status(l))}</td></tr>`).join('') || '<tr><td colspan="5">No activity yet.</td></tr>';
};


let cat = 'All';
views.catalogue = () => {
  $('#chips').innerHTML = ['All', ...CATS].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
  const q = $('#search').value.toLowerCase(), av = $('#avail').value;
  const list = db.books.filter(b => (cat === 'All' || b.cat === cat) && (b.title + ' ' + b.author + ' ' + b.isbn).toLowerCase().includes(q) &&
    (av === 'all' || (av === 'in') === (avail(b) > 0)));
  $('#books').innerHTML = list.map(b => {
    const a = avail(b);
    return `<article class="book"><div class="cover" style="--h:${b.hue}">${esc(b.title)}</div><div class="binfo"><b>${esc(b.title)}</b><span>${esc(b.author)}</span>
      <span>${a} of ${b.copies} copies in</span><div class="row">${a > 0 ? badge('Available', 'Available') : badge('Borrowed', 'All out')}
      <span class="acts staff"><button class="btn ghost sm" data-act="edit-book" data-id="${b.id}">Edit</button><button class="btn danger sm" data-act="del-book" data-id="${b.id}">Delete</button></span></div></div></article>`;
  }).join('') || '<p class="empty">No books match. Try another search or filter.</p>';
};
function openBook(b) {
  const f = $('#bookForm').elements; $('#bookHead').textContent = b ? 'Edit book' : 'Add book';
  ['bid', 'title', 'author', 'isbn', 'cat', 'copies', 'year'].forEach(k => f[k].value = b ? (k === 'bid' ? b.id : b[k]) : (k === 'copies' ? 1 : ''));
  if (!b) f.cat.value = CATS[0];
  $('#bookDlg').showModal();
}


views.members = () => {
  $('#mBody').innerHTML = db.members.map(m => `<tr><td><div class="person"><span class="avatar">${esc(m.name[0])}</span>${esc(m.name)}</div></td><td>${esc(m.mid)}</td><td>${esc(m.faculty)}</td>
    <td>${badge(m.status === 'Active' ? 'Available' : 'Overdue', m.status)}</td><td>${active().filter(l => l.memberId === m.id).length}</td>
    <td class="staff"><span class="acts"><button class="btn ghost sm" data-act="edit-member" data-id="${m.id}">Edit</button><button class="btn danger sm" data-act="del-member" data-id="${m.id}">Delete</button></span></td></tr>`).join('');
  filterRows();
};
function filterRows() { const q = ($('#tsearch') || { value: '' }).value.toLowerCase(); $$('#mBody tr').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(q)); }
function openMember(m) {
  const f = $('#memberForm').elements; $('#memberHead').textContent = m ? 'Edit member' : 'Register member';
  ['mid2', 'name', 'sid', 'faculty', 'mstatus'].forEach((k, i) => f[k].value = m ? [m.id, m.name, m.mid, m.faculty, m.status][i] : ['', '', '', CATS[0], 'Active'][i]);
  $('#memberDlg').showModal();
}


views.issue = () => {
  const f = $('#issueForm').elements;
  f.memberId.innerHTML = db.members.filter(m => m.status === 'Active').map(m => `<option value="${m.id}">${esc(m.name)} (${esc(m.mid)})</option>`).join('');
  f.bookId.innerHTML = db.books.filter(b => avail(b) > 0).map(b => `<option value="${b.id}">${esc(b.title)} (${avail(b)} in)</option>`).join('');
  if (!f.issued.value) { f.issued.value = today(); f.due.value = plus(14); }
  $('#loanBody').innerHTML = active().map(l => `<tr><td>${esc(bTitle(l))}</td><td>${esc(mName(l))}</td><td>${l.due}</td><td>${badge(status(l), status(l))}</td><td>${kes(fineOf(l))}</td>
    <td><button class="btn ghost sm" data-act="return" data-id="${l.id}">Return</button></td></tr>`).join('') || '<tr><td colspan="6">No books are out right now.</td></tr>';
};


views.overdue = () => {
  const rows = unpaid().sort((a, b) => fineOf(b) - fineOf(a));
  $('#oStats').innerHTML = `<div class="stat" style="--c:#9B3B35"><small>Overdue books</small><b>${active().filter(l => l.due < today()).length}</b></div>
    <div class="stat" style="--c:#B8892B"><small>Fines owed</small><b>${kes(rows.reduce((s, l) => s + fineOf(l), 0))}</b></div>`;
  $('#oBody').innerHTML = rows.map(l => { const d = fineOf(l) / RATE;
    return `<tr><td>${esc(bTitle(l))}</td><td>${esc(mName(l))}</td><td>${l.due}</td><td>${d}</td><td>${kes(fineOf(l))}</td>
    <td>${l.returned ? badge('Issued', 'Returned, unpaid') : badge(d >= 5 ? 'Overdue' : 'Issued', d >= 5 ? 'Critical' : 'Late')}</td>
    <td>${l.returned ? `<button class="btn primary sm" data-act="paid" data-id="${l.id}">Mark paid</button>` : `<button class="btn ghost sm" data-act="remind" data-id="${l.id}">Send reminder</button>`}</td></tr>`; }).join('') || '<tr><td colspan="7">No outstanding fines.</td></tr>';
};


views.reports = () => {
  const ret = db.loans.filter(l => l.returned).length, coll = db.loans.filter(l => l.paid).reduce((s, l) => s + l.fine, 0);
  const sum = [['Book titles', db.books.length], ['Total copies', db.books.reduce((s, b) => s + b.copies, 0)], ['Members', db.members.length], ['Loans recorded', db.loans.length], ['Currently out', active().length], ['Returned', ret], ['Fines collected', kes(coll)], ['Fines outstanding', kes(unpaid().reduce((s, l) => s + fineOf(l), 0))]];
  $('#sumBody').innerHTML = sum.map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td></tr>`).join('');
  const n = {}; db.loans.forEach(l => n[l.bookId] = (n[l.bookId] || 0) + 1);
  $('#topBody').innerHTML = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, c]) => `<tr><td>${esc((book(+id) || { title: '(deleted book)' }).title)}</td><td><b>${c}</b></td></tr>`).join('') || '<tr><td colspan="2">No loans yet.</td></tr>';
};
function exportCSV() {
  const rows = [['Loan', 'Book', 'Member', 'Issued', 'Due', 'Returned', 'Fine (KES)', 'Paid']].concat(db.loans.map(l => [l.id, bTitle(l), mName(l), l.issued, l.due, l.returned || '', fineOf(l), l.paid ? 'yes' : 'no']));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'loans-report.csv'; a.click();
}


const render = () => views[page] && views[page]();
const commit = msg => { save(); render(); if (msg) toast(msg); };
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-cat],[data-close]'); if (!t) return;
  if (t.matches('[data-close]')) return t.closest('dialog').close();
  if (t.dataset.cat) { cat = t.dataset.cat; return render(); }
  const id = +t.dataset.id, a = t.dataset.act;
  if (a === 'add-book') openBook(); if (a === 'edit-book') openBook(book(id));
  if (a === 'del-book') { const b = book(id); if (active().some(l => l.bookId === id)) return toast('Cannot delete: copies are on loan.'); if (confirm(`Delete “${b.title}”?`)) { db.books = db.books.filter(x => x.id !== id); commit('Book deleted.'); } }
  if (a === 'add-member') openMember(); if (a === 'edit-member') openMember(member(id));
  if (a === 'del-member') { const m = member(id); if (active().some(l => l.memberId === id)) return toast('Cannot delete: member has books out.'); if (confirm(`Delete ${m.name}?`)) { db.members = db.members.filter(x => x.id !== id); commit('Member deleted.'); } }
  if (a === 'return') { const l = db.loans.find(x => x.id === id); l.fine = fineOf(l); l.returned = today(); l.paid = l.fine === 0; commit(l.fine ? `Returned late. Fine: ${kes(l.fine)}` : 'Returned on time. No fine.'); }
  if (a === 'paid') { db.loans.find(x => x.id === id).paid = true; commit('Fine marked as paid.'); }
  if (a === 'remind') { const l = db.loans.find(x => x.id === id); toast(`Reminder sent to ${mName(l)}.`); }
  if (a === 'csv') exportCSV(); if (a === 'print') window.print();
  if (a === 'reset' && confirm('Reset all data to the demo set?')) { db = seed(); commit('Demo data restored.'); }
});
const form = (id, fn) => { const f = $(id); if (f) f.onsubmit = e => { e.preventDefault(); fn(f.elements); }; };
form('#bookForm', f => {
  const d = { title: f.title.value.trim(), author: f.author.value.trim(), isbn: f.isbn.value.trim(), cat: f.cat.value, copies: +f.copies.value, year: f.year.value };
  if (f.bid.value) Object.assign(book(+f.bid.value), d); else db.books.push({ id: db.next.book++, hue: Math.floor(Math.random() * 340), ...d });
  $('#bookDlg').close(); commit(f.bid.value ? 'Book updated.' : 'Book added.');
});
form('#memberForm', f => {
  const d = { name: f.name.value.trim(), faculty: f.faculty.value, status: f.mstatus.value };
  if (f.mid2.value) Object.assign(member(+f.mid2.value), d, { mid: f.sid.value.trim() || member(+f.mid2.value).mid });
  else { const id = db.next.member++; db.members.push({ id, mid: f.sid.value.trim() || 'STU-' + (1000 + id), ...d }); }
  $('#memberDlg').close(); commit(f.mid2.value ? 'Member updated.' : 'Member registered.');
});
form('#issueForm', f => {
  const b = book(+f.bookId.value); if (!b || avail(b) < 1) return toast('No copy available.');
  if (f.due.value < f.issued.value) return toast('Due date must be after the issue date.');
  db.loans.push({ id: db.next.loan++, bookId: b.id, memberId: +f.memberId.value, issued: f.issued.value, due: f.due.value, returned: null, fine: 0, paid: false });
  commit(`Issued “${b.title}”. Due ${f.due.value}.`);
});


if (page === 'login') {
  $('form').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    const name = String(f.get('email')).split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    sessionStorage.setItem('ln-user', JSON.stringify({ name, role: f.get('role') })); location.href = 'dashboard.html';
  };
} else if (!sess) { location.replace('index.html'); } else {
  $('.who b').textContent = sess.name; $('.who small').textContent = sess.role; $('.avatar').textContent = sess.name[0] || 'U';
  $('.nav.out').onclick = () => sessionStorage.removeItem('ln-user');
  if (sess.role === 'Student') { document.body.classList.add('student'); $$('.nav').forEach(a => { if (!/dashboard|catalogue|index/.test(a.getAttribute('href'))) a.hidden = true; }); }
  const s = $('#search');
  if (page === 'catalogue') { s.value = new URLSearchParams(location.search).get('q') || ''; s.oninput = render; s.form.onsubmit = e => e.preventDefault(); $('#avail').onchange = render; }
  if ($('#tsearch')) $('#tsearch').oninput = filterRows;
  render();
  window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); render(); } });
}
