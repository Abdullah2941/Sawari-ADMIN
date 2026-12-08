import { esc, api, act, setSession, fd2obj, field, BRAND } from '../core/lib.js';
import { afterLogin } from '../core/shell.js';

export async function login() {
  return { title: 'Admin login', html: `<div class="pub"><div class="card authcard" style="margin-top:12vh"><div class="logo" style="color:var(--ink);margin-bottom:14px"><i></i>${esc(BRAND)} Admin</div><h2>Sign in</h2><p class="mut small">Staff only. Every login is recorded.</p>
    <form data-form="adminLogin">${field('email', 'Email', { type: 'email', required: true })}${field('password', 'Password', { type: 'password', required: true })}<p class="err"></p><button class="btn p" type="submit" style="width:100%">Sign in</button></form></div></div>` };
}
act('adminLogin', async fd => { const r = await api('/auth/admin-login', { method: 'POST', body: fd2obj(fd) }); setSession(r.token, r.user); afterLogin(); });
