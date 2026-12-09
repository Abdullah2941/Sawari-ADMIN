import { $, esc, money, fdate, fdt, pill, empty, api, act, toast, fd2obj, fileImg, statCards, table, openModal, closeModal, barChart, TYPES } from '../core/lib.js';
import { refresh } from '../core/shell.js';

const head = (t, sub = '') => `<div class="pagehead"><div><h2>${t}</h2>${sub ? `<span class="mut">${sub}</span>` : ''}</div></div>`;

// ---------------- Overview ----------------
export async function overview() {
  const d = await api('/admin/overview'), s = d.stats;
  const q = (n, label, href) => `<a class="rb" href="${href}" style="color:inherit"><div><b>${n}</b><small>${label}</small></div><div class="rr"><span class="btn sm">Open</span></div></a>`;
  const html = `${head('Overview', 'Everything happening on the platform')}
    ${statCards([['users', 'Owners', s.owners], ['user', 'Clients', s.clients], ['car', 'Vehicles', s.vehicles], ['list', 'Bookings', s.bookings]])}
    ${statCards([['wallet', 'Booking value', money(s.booking_value)], ['shield', 'Commission earned', money(s.commission_earned)], ['alert', 'Cash commission to collect', money(s.commission_to_collect)], ['wallet', 'Payouts due to owners', money(s.payouts_due)]])}
    <div class="dg"><div class="card"><h3>Needs your attention</h3>${q(s.pending_vehicles, 'vehicles waiting for Excise verification', '#/vehicles')}${q(s.pending_owners, 'owners waiting for approval', '#/users')}${q(s.open_complaints, 'open complaints', '#/complaints')}${q(s.flagged_users, 'users with flagged chats', '#/flagged')}</div>
    <div class="card"><h3>Price requests this week</h3><small class="mut">By weekday</small>${barChart(d.requests_by_weekday, d.weekdays)}</div></div>
    <div class="card"><h3>Recent bookings</h3>${d.recent.length ? d.recent.map(b => `<a class="rb" href="#/booking/${b.id}" style="color:inherit"><span class="av">${esc((b.client_name || '?')[0])}</span><div><b>${esc(b.client_name)}</b><small>${fdate(b.trip_date)}</small></div><div class="rr"><b>${b.agreed_amount ? money(b.agreed_amount) : '-'}</b>${pill(b.status)}</div></a>`).join('') : empty('No bookings yet')}</div>`;
  return { title: 'Overview', html };
}

// ---------------- Users ----------------
let uTab = 'pending';
const UT = { pending: ['Waiting approval', '?status=pending'], owner: ['Owners', '?role=owner'], client: ['Clients', '?role=client'], blocked: ['Blocked', '?status=blocked'] };
export async function users() {
  const list = await api('/admin/users' + UT[uTab][1]);
  const rows = list.map(u => `<tr><td><b>${esc(u.full_name)}</b><br><span class="mut small">${esc(u.role)} &middot; joined ${fdate(u.created_at)}</span></td><td>${esc(u.email)}<br><span class="small mut">${esc(u.phone || '')}</span></td><td>${esc(u.cnic || '-')}${u.father_name ? `<br><span class="small mut">s/o ${esc(u.father_name)}</span>` : ''}</td><td>${pill(u.status)}${u.chat_strikes ? ` <span class="chip" style="background:rgba(192,57,43,.14);color:var(--bad)">${u.chat_strikes} chat strikes</span>` : ''}</td>
    <td class="nowrap">${u.cnic_image ? `<button class="btn sm" data-act="docs" data-id="${u.id}" data-c="${esc(u.cnic_image)}" data-l="${esc(u.license_image || '')}" data-n="${esc(u.full_name)}">Documents</button> ` : ''}${u.status !== 'active' ? `<button class="btn sm p" data-act="ustatus" data-id="${u.id}" data-s="active">Approve</button> ` : ''}${u.status !== 'blocked' ? `<button class="btn sm d" data-act="ustatus" data-id="${u.id}" data-s="blocked">Block</button>` : ''}${u.chat_strikes ? ` <button class="btn sm" data-act="resetStrikes" data-id="${u.id}">Reset strikes</button>` : ''} <button class="btn sm d" data-act="deleteUser" data-id="${u.id}" data-n="${esc(u.full_name)}">Delete</button></td></tr>`);
  return { title: 'Users', html: `${head('Users')}<div class="tabs">${Object.entries(UT).map(([k, [l]]) => `<button class="${uTab === k ? 'on' : ''}" data-act="utab" data-k="${k}">${l}</button>`).join('')}</div><div class="card">${table(['Name', 'Contact', 'CNIC', 'Status', ''], rows)}</div>` };
}
act('utab', d => { uTab = d.k; refresh(); });
act('ustatus', async d => { await api(`/admin/users/${d.id}/status`, { method: 'PATCH', body: { status: d.s } }); toast('Updated'); refresh(); });
act('resetStrikes', async d => { await api(`/admin/users/${d.id}/reset-chat-strikes`, { method: 'POST' }); toast('Strikes reset'); refresh(); });
act('deleteUser', async d => {
  if (!confirm('Permanently delete ' + d.n + '? Their vehicles, drivers and notifications will also be removed. This cannot be undone.')) return;
  await api('/admin/users/' + d.id, { method: 'DELETE' });
  toast('User deleted');
  refresh();
});
act('docs', d => openModal(`<h3>Documents: ${esc(d.n)}</h3><p class="mut small">Private. Only admins can see these.</p><label>CNIC</label>${fileImg('private', d.c, '', 'CNIC')}${d.l ? `<label>Driving license</label>${fileImg('private', d.l, '', 'License')}` : ''}<p style="margin-top:14px"><button class="btn" data-act="close">Close</button></p>`));

// ---------------- Vehicle verification ----------------
let vTab = 'pending';
export async function vehicles() {
  const list = await api('/admin/vehicles?status=' + vTab);
  const html = `${head('Verify vehicles', 'Check each number plate on the Sindh Excise record. The registered owner name must match.')}
    <div class="tabs">${['pending', 'verified', 'rejected'].map(k => `<button class="${vTab === k ? 'on' : ''}" data-act="vtab" data-k="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
    ${list.length ? list.map(v => `<div class="card"><div class="flex between"><div><h3 style="margin:0">${esc(v.plate_number)} &middot; ${esc(TYPES[v.type])}</h3><span class="mut small">${v.seats ? v.seats + ' seats &middot; ' : ''}${v.has_ac ? 'AC &middot; ' : ''}added ${fdate(v.created_at)}</span></div>${pill(v.status)}</div>
      <div class="row" style="margin-top:12px"><div><label>Number plate picture</label>${fileImg('private', v.plate_image, '', 'Number plate')}</div>
      <div><label>Registered owner on the record</label><p style="margin:0"><b>${esc(v.registered_owner_name)}</b></p><label>Account holder</label><p style="margin:0">${esc(v.owner_name)}<br><span class="mut small">CNIC ${esc(v.owner_cnic || '-')} &middot; ${esc(v.owner_phone || '')}</span></p>${v.excise_note ? `<label>Note</label><p style="margin:0">${esc(v.excise_note)}</p>` : ''}
      <label>Vehicle photos</label><div class="flex">${(v.photos || []).slice(0, 4).map(p => fileImg('public', p, '', 'Vehicle').replace('<img ', '<img style="width:90px;height:64px;object-fit:cover;border-radius:8px" ')).join('')}</div></div></div>
      ${v.status === 'pending' ? `<form data-form="verifyVehicle" data-id="${v.id}" style="margin-top:12px"><label>Excise check note (optional)</label><input name="note" maxlength="300" placeholder="e.g. Checked on Excise portal, name matches"><p class="err"></p><div class="flex" style="margin-top:10px"><button class="btn p" type="submit">Verified: approve</button><button class="btn d" type="button" data-act="rejectVehicle" data-id="${v.id}" data-plate="${esc(v.plate_number)}">Reject and block plate</button></div></form>` : ''}</div>`).join('') : `<div class="card">${empty('Nothing here')}</div>`}`;
  return { title: 'Verify vehicles', html };
}
act('vtab', d => { vTab = d.k; refresh(); });
act('verifyVehicle', async (fd, f, d) => { await api(`/admin/vehicles/${d.id}/verify`, { method: 'POST', body: fd2obj(fd) }); toast('Vehicle verified'); refresh(); });
act('rejectVehicle', d => openModal(`<h3>Reject ${esc(d.plate)}</h3><p class="mut small">The plate will be blocked. It can only return if you unblock it.</p><form data-form="doReject" data-id="${d.id}"><label>Reason</label><input name="reason" required maxlength="300" placeholder="e.g. Not found on Excise record"><p class="err"></p><div class="flex" style="margin-top:12px"><button class="btn d" type="submit">Reject and block</button><button class="btn" type="button" data-act="close">Cancel</button></div></form>`));
act('doReject', async (fd, f, d) => { await api(`/admin/vehicles/${d.id}/reject`, { method: 'POST', body: fd2obj(fd) }); closeModal(); toast('Rejected and blocked'); refresh(); });

// ---------------- Bookings (admin sees contact details) ----------------
export async function bookings() {
  const list = await api('/bookings');
  const rows = list.map(b => `<tr><td><a href="#/booking/${b.id}"><b>#${b.id} ${esc(b.pickup_location)} &rarr; ${esc(b.destination)}</b></a><br><span class="mut small">${esc(b.plate_number)} &middot; owner ${esc(b.owner_name)}</span></td><td>${esc(b.client_name)}<br><span class="small mut">${esc(b.client_phone || '')}<br>${esc(b.client_email || '')}</span></td><td class="nowrap">${fdate(b.trip_date)}</td><td>${pill(b.status)}</td><td class="nowrap">${b.agreed_amount ? money(b.agreed_amount) : '-'}<br>${b.payment_status ? pill(b.payment_status) : ''}</td></tr>`);
  return { title: 'Bookings', html: `${head('All bookings')}<div class="card">${table(['Trip', 'Client (private)', 'Date', 'Status', 'Amount'], rows)}</div>` };
}

// ---------------- Payments, payouts, salaries ----------------
export async function payments() {
  const [pay, po, sal] = await Promise.all([api('/admin/payments'), api('/admin/payouts'), api('/admin/salary-payments')]);
  const prow = pay.map(p => `<tr><td><a href="#/booking/${p.booking_id}">#${p.booking_id}</a><br><span class="small mut">${esc(p.plate_number)}</span></td><td>${esc(p.client_name)}<br><span class="small mut">to ${esc(p.owner_name)}</span></td><td class="nowrap">${money(p.amount)}<br><span class="small mut">commission ${money(p.commission)}</span></td><td>${esc(p.method)}${p.reference ? `<br><span class="small mut">ref ${esc(p.reference)}</span>` : ''}</td><td>${pill(p.status)}</td>
    <td>${p.status === 'pending' && p.method !== 'cash' ? `<button class="btn sm p" data-act="held" data-id="${p.id}">Money received: hold</button>` : ''}${p.status === 'cash_collected' ? `<button class="btn sm p" data-act="settle" data-id="${p.id}">Commission received</button>` : ''}</td></tr>`);
  const orow = po.map(p => `<tr><td>${esc(p.owner_name)}</td><td><a href="#/booking/${p.booking_id}">#${p.booking_id}</a></td><td>${money(p.amount)}</td><td>${pill(p.status)}${p.reference ? `<br><span class="small mut">${esc(p.reference)}</span>` : ''}</td><td>${p.status === 'due' ? `<button class="btn sm p" data-act="payout" data-id="${p.id}">Mark paid</button>` : fdate(p.paid_at)}</td></tr>`);
  const srow = sal.map(s => `<tr><td>${esc(s.owner_name)}</td><td>${esc(s.driver_name)}</td><td>${esc(s.month)}</td><td>${money(s.amount)}</td><td>${fdt(s.paid_at)}</td></tr>`);
  return { title: 'Payments', html: `${head('Payments and payouts', 'Money held by the platform is released to owners when the trip is completed.')}<div class="card"><h3>Payments</h3>${table(['Trip', 'Client', 'Amount', 'Method', 'Status', ''], prow)}</div>
    <div class="card"><h3>Payouts to owners</h3>${table(['Owner', 'Trip', 'Amount', 'Status', ''], orow)}</div><div class="card"><h3>Driver salary records (from owners)</h3>${table(['Owner', 'Driver', 'Month', 'Amount', 'Recorded'], srow)}</div>` };
}
act('held', async d => { await api(`/admin/payments/${d.id}/held`, { method: 'PATCH' }); toast('Payment is held'); refresh(); });
act('settle', async d => { await api(`/admin/payments/${d.id}/commission-settled`, { method: 'PATCH' }); toast('Commission received'); refresh(); });
act('payout', d => openModal(`<h3>Mark payout as paid</h3><form data-form="doPayout" data-id="${d.id}"><label>Transfer reference (optional)</label><input name="reference" maxlength="60"><p class="err"></p><div class="flex" style="margin-top:12px"><button class="btn p" type="submit">Mark paid</button><button class="btn" type="button" data-act="close">Cancel</button></div></form>`));
act('doPayout', async (fd, f, d) => { await api(`/admin/payouts/${d.id}/paid`, { method: 'PATCH', body: fd2obj(fd) }); closeModal(); toast('Marked as paid'); refresh(); });

// ---------------- Complaints ----------------
let cTab = 'open';
export async function complaints() {
  const all = await api('/admin/complaints');
  const list = all.filter(c => (cTab === 'open' ? c.status !== 'resolved' : c.status === 'resolved'));
  const html = `${head('Complaints')}<div class="tabs"><button class="${cTab === 'open' ? 'on' : ''}" data-act="ctab" data-k="open">Open</button><button class="${cTab === 'done' ? 'on' : ''}" data-act="ctab" data-k="done">Resolved</button></div>
    ${list.length ? list.map(c => `<div class="card"><div class="flex between"><div><b>${esc(c.category.replace(/_/g, ' '))}</b> <span class="mut small">on <a href="#/booking/${c.booking_id}">trip #${c.booking_id}</a> &middot; ${fdt(c.created_at)}</span></div>${pill(c.status)}</div>
      <p>${esc(c.description)}</p><p class="small mut">Raised by <b>${esc(c.raised_by_name)}</b> against <b>${esc(c.against_name)}</b></p>${c.resolution ? `<p class="small"><b>Resolution:</b> ${esc(c.resolution)}</p>` : ''}
      ${c.status !== 'resolved' ? `<form data-form="resolveComplaint" data-id="${c.id}"><label>Resolution note</label><input name="resolution" maxlength="1000"><div class="flex" style="margin-top:10px"><button class="btn" type="button" data-act="review" data-id="${c.id}">Mark in review</button><button class="btn p" type="submit">Resolve</button></div><p class="err"></p></form>` : ''}</div>`).join('') : `<div class="card">${empty('No complaints here')}</div>`}`;
  return { title: 'Complaints', html };
}
act('ctab', d => { cTab = d.k; refresh(); });
act('review', async d => { await api(`/admin/complaints/${d.id}`, { method: 'PATCH', body: { status: 'in_review' } }); refresh(); });
act('resolveComplaint', async (fd, f, d) => { await api(`/admin/complaints/${d.id}`, { method: 'PATCH', body: { status: 'resolved', resolution: fd.get('resolution') } }); toast('Resolved'); refresh(); });

// ---------------- Flagged chats ----------------
export async function flagged() {
  const list = await api('/admin/flagged-chats');
  const rows = list.map(f => `<tr><td><b>${esc(f.full_name)}</b><br><span class="small mut">${esc(f.role)} &middot; ${f.chat_strikes} strikes</span></td><td>${esc(f.body)}</td><td><a href="#/booking/${f.booking_id}">#${f.booking_id}</a></td><td class="nowrap">${fdt(f.created_at)}</td><td class="nowrap">${f.reviewed ? pill('resolved').replace('resolved', 'reviewed') : `<button class="btn sm" data-act="reviewed" data-id="${f.id}">Mark reviewed</button>`} <button class="btn sm" data-act="resetStrikes" data-id="${f.user_id}">Reset strikes</button></td></tr>`);
  return { title: 'Flagged chats', html: `${head('Flagged chats', 'Messages blocked for sharing a phone number, email or link. 5 strikes restricts chat.')}<div class="card">${table(['User', 'Blocked message', 'Trip', 'When', ''], rows)}</div>` };
}
act('reviewed', async d => { await api(`/admin/flagged-chats/${d.id}/reviewed`, { method: 'PATCH' }); refresh(); });

// ---------------- Expiring documents ----------------
export async function documents(_p, q) {
  const days = Number(q.days) || 30;
  const list = await api('/admin/expiring-documents?days=' + days);
  const label = { owner_license: 'Owner license', driver_license: 'Driver license', vehicle_fitness: 'Vehicle fitness', vehicle_insurance: 'Vehicle insurance' };
  return { title: 'Expiring documents', html: `${head('Expiring documents', `Expiring within ${days} days (or already expired)`)}<div class="tabs">${[14, 30, 60, 90].map(n => `<a class="${n === days ? 'on' : ''}" href="#/documents?days=${n}">${n} days</a>`).join('')}</div><div class="card">${table(['Document', 'Who or which vehicle', 'Expires'], list.map(d => `<tr><td>${label[d.kind]}</td><td>${esc(d.name)}</td><td class="${new Date(d.expires) < new Date() ? 'bad' : ''}">${fdate(d.expires)}</td></tr>`))}</div>` };
}

// ---------------- Activity log ----------------
export async function audit(_p, q) {
  const act2 = q.action ? '&action=' + encodeURIComponent(q.action) : '';
  const list = await api('/admin/audit-logs?limit=300' + act2);
  const rows = list.map(l => `<tr><td class="nowrap">${fdt(l.created_at)}</td><td>${l.full_name ? esc(l.full_name) : '<span class="mut">not logged in</span>'}<br><span class="small mut">${esc(l.email || '')}</span></td><td>${esc(l.role || '-')}</td><td><b>${esc(l.action.replace(/_/g, ' '))}</b></td><td class="small mut">${esc(l.details && Object.keys(l.details).length ? JSON.stringify(l.details) : '')}</td><td class="small mut">${esc(l.ip || '')}</td></tr>`);
  return { title: 'Activity log', html: `${head('Activity log', 'Every login and action with date and time')}<form class="flex" data-form="auditFilter" style="margin-bottom:14px"><input name="action" placeholder="Filter by action, e.g. login_failed" value="${esc(q.action || '')}" style="max-width:340px"><button class="btn p" type="submit">Filter</button><a class="btn" href="#/audit">Clear</a></form><div class="card">${table(['When', 'Who', 'Role', 'Action', 'Details', 'IP'], rows)}</div>` };
}
act('auditFilter', fd => { const a = fd.get('action'); location.hash = '#/audit' + (a ? '?action=' + encodeURIComponent(a) : ''); });

// ---------------- Blocked plates ----------------
export async function blocked() {
  const list = await api('/admin/blocked-plates');
  return { title: 'Blocked plates', html: `${head('Blocked plates', 'Rejected plates cannot be listed again until you unblock them.')}<div class="card">${table(['Plate', 'Reason', 'Blocked', ''], list.map(p => `<tr><td><b>${esc(p.plate_norm)}</b></td><td>${esc(p.reason || '')}</td><td>${fdate(p.blocked_at)}</td><td><button class="btn sm" data-act="unblock" data-p="${esc(p.plate_norm)}">Unblock</button></td></tr>`))}</div>` };
}
act('unblock', async d => { if (!confirm('Allow this plate to be listed again? It will need verification.')) return; await api('/admin/blocked-plates/' + encodeURIComponent(d.p), { method: 'DELETE' }); toast('Unblocked'); refresh(); });
