// App shell: hash router, sidebar layout and notification badge.
import { $, esc, icon, session, clearSession, api, act, hydrateImages, BRAND } from './lib.js';

let CFG = null, cleanup = null, notificationTimer = null, unread = 0, current = { path: '', query: {} };

const compile = list => list.map(([p, fn]) => [new RegExp('^' + p + '$'), fn]);

export const refresh = () => navigate(true);
function startNotificationPolling() {
  if (notificationTimer || !session.token) return;
  const update = async () => {
    if (!session.token) {
      clearInterval(notificationTimer);
      notificationTimer = null;
      return;
    }
    try {
      const d = await api('/notifications?unread=true');
      unread = d.unread;
      paintBadge();
    } catch (e) {
      console.warn('Could not refresh notification count:', e);
    }
  };
  update();
  notificationTimer = setInterval(update, 120000);
}
function paintBadge() {
  document.querySelectorAll('[data-badge]').forEach(b => { b.textContent = unread; b.style.display = unread ? '' : 'none'; });
}

function shell(html, title) {
  const u = session.user, path = current.path;
  const links = CFG.nav.map(([p, label, ic, badge]) => {
    const on = path === p || (p !== CFG.home && path.startsWith(p + '/')) ? 'on' : '';
    return `<a href="#${p}" class="${on}">${icon(ic)}<span>${esc(label)}</span>${badge ? '<span class="badge" data-badge style="display:none"></span>' : ''}</a>`;
  }).join('');
  return `<aside class="side"><div class="logo"><i></i>${esc(BRAND)}</div><nav class="nav">${links}</nav>
    <div class="who"><span class="av">${esc((u.full_name || '?')[0])}</span><div><b>${esc(u.full_name)}</b><small>${esc(CFG.roleLabel)}</small></div>
    <button data-act="logout" title="Log out" aria-label="Log out">${icon('out')}</button></div></aside>
    <main class="main"><div class="topbar"><a class="bell" href="#/notifications" aria-label="Notifications">${icon('bell')}<span class="badge" data-badge style="display:none"></span></a></div>${html}</main>`;
}

async function navigate(keepScroll) {
  const raw = location.hash.slice(1) || '/';
  const [path, qs] = raw.split('?');
  current = { path, query: Object.fromEntries(new URLSearchParams(qs || '')) };
  if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
  const authed = !!session.token && session.user && session.user.role === CFG.role;
  if (session.token && !authed) clearSession();
  const table = authed ? CFG.routes : CFG.publicRoutes;
  const hit = compile(table).map(([re, fn]) => [re.exec(path), fn]).find(([m]) => m);
  if (!hit) { location.hash = authed ? '#' + CFG.home : '#' + CFG.loginPath; return; }
  const [m, fn] = hit;
  if (authed) startNotificationPolling();
  const app = $('#app');
  if (!keepScroll) app.innerHTML = authed ? shell('<div class="empty">Loading...</div>') : '<div class="empty">Loading...</div>';
  try {
    const page = await fn(m.groups || m.slice(1).reduce((o, v, i) => ({ ...o, [i]: v, id: o.id ?? v }), {}), current.query);
    document.title = (page.title ? page.title + ' | ' : '') + BRAND;
    app.innerHTML = authed ? shell(page.html, page.title) : page.html;
    paintBadge();
    await hydrateImages(app);
    if (page.after) cleanup = (await page.after(app)) || null;
    if (!keepScroll) window.scrollTo(0, 0);
  } catch (e) {
    app.innerHTML = authed ? shell(`<div class="card"><h3>Something went wrong</h3><p class="bad">${esc(e.message)}</p><a class="btn" href="#${CFG.home}">Back to dashboard</a></div>`) : `<div class="pub"><div class="card authcard"><p class="bad">${esc(e.message)}</p></div></div>`;
  }
}

export function logout() {
  if (notificationTimer) { clearInterval(notificationTimer); notificationTimer = null; }
  clearSession(); unread = 0;
  location.hash = '#' + CFG.loginPath;
}
act('logout', () => logout());

// cfg: { role, roleLabel, home, loginPath, nav:[[path,label,icon,hasBadge]], routes:[[regex,handler]], publicRoutes:[[regex,handler]] }
export function startApp(cfg) {
  CFG = cfg;
  window.addEventListener('hashchange', () => navigate(false));
  navigate(false);
}
export const afterLogin = () => { location.hash = '#' + CFG.home; };
export const currentRoute = () => current;
