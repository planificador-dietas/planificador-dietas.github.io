'use strict';
/* Portal del paciente: solo lee lo que su dietista ha compartido y deja apuntar el peso. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 0) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const fdate = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const VIEWS = ['vLoad', 'vLogin', 'vVerify', 'vEmpty', 'vApp', 'vErr'];
const show = v => { VIEWS.forEach(id => { $(id).hidden = id !== v; }); $('tabs').hidden = v !== 'vApp'; };
const lMsg = (t, err) => { $('lMsg').textContent = t; $('lMsg').classList.toggle('err', !!err); };

// Invitación: el token llega en el #, no en la URL que ve el servidor. Se guarda hasta vincular la cuenta.
let tok = null;
{
  const m = location.hash.match(/t=([a-z0-9]{30,64})/);
  if (m) { tok = m[1]; try { localStorage.setItem('portalTok', tok); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); }
  else { try { tok = localStorage.getItem('portalTok'); } catch (e) {} }
}
const clearTok = () => { tok = null; try { localStorage.removeItem('portalTok'); } catch (e) {} };

if (!window.firebase || !window.FIREBASE_CONFIG) { $('errMsg').textContent = 'No se ha podido conectar. Revisa la conexión y vuelve a cargar la página.'; show('vErr'); throw Error('sin firebase'); }
firebase.initializeApp(window.FIREBASE_CONFIG);
if (window.APP_CHECK_KEY) { try { firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(window.APP_CHECK_KEY), true); } catch (e) {} }
const auth = firebase.auth(); auth.languageCode = 'es';
const db = firebase.firestore();
const VER = { url: location.origin + location.pathname + '?verificado=1' };
const authErr = e => ({ 'auth/invalid-credential': 'Correo o contraseña incorrectos.', 'auth/wrong-password': 'Contraseña incorrecta.', 'auth/user-not-found': 'No hay ninguna cuenta con ese correo.', 'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Pulsa «Entrar».', 'auth/weak-password': 'La contraseña es demasiado débil.', 'auth/password-does-not-meet-requirements': 'La contraseña necesita 10 caracteres o más, con mayúsculas, minúsculas y números.', 'auth/invalid-email': 'El correo no es válido.', 'auth/popup-closed-by-user': 'Has cerrado la ventana de Google.', 'auth/popup-blocked': 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes.', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.', 'auth/network-request-failed': 'Sin conexión a internet.' }[e && e.code] || 'No se ha podido completar. Inténtalo de nuevo.');

let portals = [], cur = null, pesos = [], unsubPesos = null, dayIx = (new Date().getDay() + 6) % 7, verPoll = null;

auth.onAuthStateChanged(async u => {
  if (unsubPesos) { unsubPesos(); unsubPesos = null; }
  clearInterval(verPoll);
  if (!u) { show('vLogin'); return; }
  const pwd = u.providerData.some(p => p.providerId === 'password');
  if (pwd && !u.emailVerified) {
    try { await u.reload(); } catch (e) {}
    if (!auth.currentUser.emailVerified) {
      $('vMail').textContent = u.email || ''; show('vVerify');
      verPoll = setInterval(async () => { try { await auth.currentUser.reload(); if (auth.currentUser.emailVerified) { clearInterval(verPoll); await auth.currentUser.getIdToken(true); location.replace(location.pathname); } } catch (e) {} }, 4000);
      return;
    }
    await auth.currentUser.getIdToken(true);
  }
  show('vLoad');
  if (tok) {
    try {
      const ref = db.collection('portal').doc(tok), s = await ref.get();
      if (!s.exists) { clearTok(); return fail('Esta invitación ya no existe. Pide una nueva a tu dietista.'); }
      const d = s.data();
      if (d.owner === u.uid) { clearTok(); return fail('Este enlace es la invitación de tu paciente: tiene que abrirlo con su propia cuenta. Para probarlo tú, entra con otra cuenta (por ejemplo, otro correo).'); }
      if (d.patientUid == null) await ref.update({ patientUid: u.uid, patientEmail: u.email || '' });
      else if (d.patientUid !== u.uid && d.owner !== u.uid) { clearTok(); return fail('Esta invitación ya se ha abierto con otra cuenta. Si es tuya, sal y entra con esa cuenta. Si no, pide una invitación nueva a tu dietista.'); }
      clearTok();
    } catch (e) { clearTok(); return fail('No se ha podido abrir la invitación. Puede que ya no sea válida: pide una nueva a tu dietista.'); }
  }
  if (/verificado=1/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  try {
    const q = await db.collection('portal').where('patientUid', '==', u.uid).get();
    portals = q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado)));
  } catch (e) { return fail('No se ha podido cargar tu plan. Revisa la conexión y vuelve a intentarlo.'); }
  if (!portals.length) { $('eWho').textContent = u.email || ''; show('vEmpty'); return; }
  $('pick').innerHTML = portals.map((p, i) => `<option value="${i}">${esc(p.dietista || p.consulta || 'Tu dietista')} · ${esc(fdate(p.actualizado))}</option>`).join('');
  $('pickL').hidden = portals.length < 2;
  openPlan(0);
});
function fail(t) { $('errMsg').textContent = t; show('vErr'); }

function openPlan(i) {
  cur = portals[i]; show('vApp');
  $('hHola').textContent = cur.nombre ? `Hola, ${cur.nombre}` : 'Tu plan';
  $('hSub').textContent = [cur.dietista ? `Plan de ${cur.dietista}` : '', cur.consulta, cur.periodo].filter(Boolean).join(' · ');
  renderWeek(); renderDay(); renderShop(); renderTips();
  if (unsubPesos) unsubPesos();
  unsubPesos = db.collection('portal').doc(cur.id).collection('pesos').onSnapshot(s => { pesos = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(a.f).localeCompare(String(b.f))); renderPeso(); }, () => { pesos = []; renderPeso(); });
  if (!$('pF').value) $('pF').value = ymd(new Date());
}
$('pick').onchange = () => openPlan(+$('pick').value);

function renderWeek() {
  const today = (new Date().getDay() + 6) % 7, ab = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  $('week').innerHTML = (cur.menu || []).map((d, i) => `<button type="button" data-d="${i}" aria-pressed="${i === dayIx}" class="${i === today ? 'today' : ''}" aria-label="${esc(d.n)}${i === today ? ' (hoy)' : ''}"><b>${ab[i] || i + 1}</b><small>${i === today ? 'hoy' : esc(String(d.n).slice(0, 3).toLowerCase())}</small></button>`).join('');
  $('week').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { dayIx = +b.dataset.d; renderWeek(); renderDay(); });
}
function renderDay() {
  const d = (cur.menu || [])[dayIx]; if (!d) { $('day').innerHTML = '<p class="sub">No hay menú para este día.</p>'; return; }
  $('day').innerHTML = `<h2 style="margin:0 0 6px">${esc(d.n)}${d.ex ? '<span class="tag">día de ejercicio</span>' : ''}</h2>` + (d.m || []).map((m, mi) => `<div class="meal"><h3>${esc(m.n)}</h3>${(m.i || []).map((it, ii) => `<div class="dish"><p>${esc(it.t)}</p>${it.q && it.q.length ? `<ul>${it.q.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${it.r >= 0 && cur.recetas && cur.recetas[it.r] ? `<button class="rec" type="button" data-r="${it.r}" aria-expanded="false">Ver cómo se prepara</button><div class="recipe" hidden id="r${mi}_${ii}"></div>` : ''}</div>`).join('')}</div>`).join('');
  $('day').querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const box = b.nextElementSibling, r = cur.recetas[+b.dataset.r], open = box.hidden;
    if (open) box.innerHTML = `<strong>Ingredientes:</strong> ${esc(r.ing)}<ol>${(r.st || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
    box.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Ocultar la receta' : 'Ver cómo se prepara';
  });
}
const shopKey = () => 'shop_' + cur.id + '_' + cur.actualizado;
function shopState() { try { return JSON.parse(localStorage.getItem(shopKey()) || '{}'); } catch (e) { return {}; } }
function renderShop() {
  const st = shopState();
  $('shop').innerHTML = (cur.compra || []).map((x, i) => `<li class="${st[i] ? 'done' : ''}"><label><input type="checkbox" data-s="${i}" ${st[i] ? 'checked' : ''}><span>${esc(x.t)}: ${esc(x.v)}</span></label></li>`).join('') || '<li><p class="sub">Sin lista de la compra.</p></li>';
  $('shop').querySelectorAll('[data-s]').forEach(c => c.onchange = () => { const s = shopState(); s[c.dataset.s] = c.checked; try { localStorage.setItem(shopKey(), JSON.stringify(s)); } catch (e) {} c.closest('li').classList.toggle('done', c.checked); });
}
$('bShopClear').onclick = () => { try { localStorage.removeItem(shopKey()); } catch (e) {} renderShop(); };
function renderTips() { $('tips').innerHTML = (cur.consejos || []).map(t => `<li>${esc(t)}</li>`).join(''); }

function renderPeso() {
  if (!cur) return;
  const a = (cur.evol || []).map(v => ({ f: v.f, p: v.p, k: 'c' })), b = pesos.map(v => ({ f: v.f, p: v.p, k: 'p' }));
  const all = a.concat(b).filter(x => x.f && x.p > 0).sort((x, y) => x.f.localeCompare(y.f));
  if (!all.length) $('pChart').innerHTML = '<p class="sub">Todavía no hay pesos. Apunta el de hoy abajo.</p>';
  else {
    const W = Math.max(300, Math.min(640, ($('pChart').clientWidth || 640) - 36)), H = W < 420 ? 200 : 220, pad = 34, ps = all.map(x => x.p).concat(cur.pesoObj ? [cur.pesoObj] : []), mn = Math.min(...ps) - 1, mx = Math.max(...ps) + 1;
    const t0 = +new Date(all[0].f), t1 = Math.max(+new Date(all[all.length - 1].f), t0 + 864e5);
    const X = f => pad + (+new Date(f) - t0) / (t1 - t0) * (W - 2 * pad), Y = p => H - pad - (p - mn) / (mx - mn) * (H - 2 * pad);
    const last = all[all.length - 1];
    $('pChart').innerHTML = `<p style="margin:0 0 8px"><strong style="font-size:26px">${fmt(last.p, 1)} kg</strong> <span class="sub">el ${esc(fdate(last.f))}</span></p>
     <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de tu peso">
      ${[mn, (mn + mx) / 2, mx].map(p => `<line x1="${pad}" x2="${W - pad}" y1="${Y(p)}" y2="${Y(p)}" stroke="currentColor" stroke-opacity=".12"/><text x="2" y="${Y(p) + 4}" font-size="12" fill="currentColor" opacity=".6">${fmt(p, 1)}</text>`).join('')}
      ${cur.pesoObj ? `<line x1="${pad}" x2="${W - pad}" y1="${Y(cur.pesoObj)}" y2="${Y(cur.pesoObj)}" stroke="#c3922e" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - pad}" y="${Y(cur.pesoObj) - 6}" text-anchor="end" font-size="12" fill="#c3922e" font-weight="700">objetivo ${fmt(cur.pesoObj, 1)} kg</text>` : ''}
      <polyline points="${all.map(x => `${X(x.f).toFixed(1)},${Y(x.p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--sage)" stroke-width="3" stroke-linejoin="round"/>
      ${all.map(x => `<circle cx="${X(x.f)}" cy="${Y(x.p)}" r="5" fill="${x.k === 'c' ? 'var(--sage)' : 'var(--panel)'}" stroke="var(--sage)" stroke-width="2.5"/>`).join('')}
     </svg>
     <div class="legend"><span><i style="background:var(--sage)"></i>en consulta</span><span><i style="border:2.5px solid var(--sage);background:var(--panel)"></i>apuntado por ti</span></div>`;
  }
  $('pList').innerHTML = pesos.length ? `<h2>Lo que has apuntado</h2><div class="card" style="padding-top:4px;padding-bottom:4px"><table><tbody>${pesos.slice().reverse().map(p => `<tr><td>${esc(fdate(p.f))}</td><td class="n">${fmt(p.p, 1)} kg</td><td>${esc(p.nota || '')}</td><td class="n"><button class="del" type="button" data-del="${esc(p.id)}" aria-label="Borrar el peso del ${esc(fdate(p.f))}">Borrar</button></td></tr>`).join('')}</tbody></table></div>` : '';
  $('pList').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (b.dataset.c !== '1') { b.dataset.c = '1'; b.textContent = '¿Seguro?'; setTimeout(() => { b.dataset.c = ''; b.textContent = 'Borrar'; }, 4000); return; } try { await db.collection('portal').doc(cur.id).collection('pesos').doc(b.dataset.del).delete(); } catch (e) { $('pMsg').textContent = 'No se ha podido borrar.'; } });
}
$('fPeso').addEventListener('submit', async e => {
  e.preventDefault(); const f = $('pF').value, p = parseFloat(String($('pP').value).replace(',', '.')), nota = $('pN').value.trim().slice(0, 200);
  if (!/^\d{4}-\d\d-\d\d$/.test(f) || !(p >= 25 && p <= 350)) { $('pMsg').textContent = 'Pon la fecha y un peso entre 25 y 350 kg.'; return; }
  if (f > ymd(new Date())) { $('pMsg').textContent = 'La fecha no puede ser futura.'; return; }
  try { await db.collection('portal').doc(cur.id).collection('pesos').add({ f, p: Math.round(p * 10) / 10, nota, uid: auth.currentUser.uid, creado: firebase.firestore.FieldValue.serverTimestamp() }); $('pP').value = ''; $('pN').value = ''; $('pMsg').textContent = 'Guardado. Tu dietista lo verá en tu ficha.'; }
  catch (err) { $('pMsg').textContent = 'No se ha podido guardar. Revisa la conexión.'; }
});

document.querySelectorAll('#tabs [data-t]').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabs [data-t]').forEach(x => { x.setAttribute('aria-selected', String(x === b)); $(x.dataset.t).hidden = x !== b; });
  scrollTo({ top: 0 });
});

// Cuenta
const cred = () => [$('lEmail').value.trim(), $('lPass').value];
$('fLogin').addEventListener('submit', async e => { e.preventDefault(); const [em, pw] = cred(); lMsg('Entrando…'); try { await auth.signInWithEmailAndPassword(em, pw); lMsg(''); } catch (err) { lMsg(authErr(err), 1); } });
$('bSignup').onclick = async () => { const [em, pw] = cred(); if (!em || pw.length < 10) { lMsg('Escribe tu correo y una contraseña de 10 caracteres o más.', 1); return; } lMsg('Creando la cuenta…'); try { const r = await auth.createUserWithEmailAndPassword(em, pw); await r.user.sendEmailVerification(VER); lMsg(''); } catch (err) { lMsg(authErr(err), 1); } };
$('bGoogle').onclick = async () => { try { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (err) { lMsg(authErr(err), 1); } };
$('bReset').onclick = async () => { const [em] = cred(); if (!em) { lMsg('Escribe tu correo y vuelve a pulsar.', 1); return; } try { await auth.sendPasswordResetEmail(em); } catch (e) {} lMsg('Si existe una cuenta con ese correo, te llegará un enlace para cambiar la contraseña.'); };
$('bVerified').onclick = async () => { const u = auth.currentUser; if (!u) return; await u.reload(); if (auth.currentUser.emailVerified) { await auth.currentUser.getIdToken(true); location.replace(location.pathname); } else $('vMsg').textContent = 'Todavía no consta como confirmado. Abre el enlace del correo.'; };
$('bResend').onclick = async () => { const u = auth.currentUser; if (!u) return; try { await u.sendEmailVerification(VER); $('vMsg').textContent = 'Correo reenviado. Mira también en spam.'; } catch (err) { $('vMsg').textContent = authErr(err); } };
['bOut', 'bOut2', 'bOut3', 'bOut4'].forEach(id => $(id).onclick = () => { cur = null; auth.signOut(); });
