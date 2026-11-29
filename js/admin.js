// Verwaltung (Dashboard): Übersicht, Rezepte, Codes & Support, Konto.
// Nur nutzbar mit der ADMIN_EMAIL aus firebase-config.js.
import { firebaseConfig, ADMIN_EMAIL, APP_CHECK_SITE_KEY } from './firebase-config.js';
import { CODE_ZEICHEN, codeNormal } from './daten.js';
import { rezeptEditor } from './admin-rezepte.js';

const FB = 'https://www.gstatic.com/firebasejs/13.2.0';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const root = $('admin');

export function meldung(text) {
  document.querySelector('.a-meldung')?.remove();
  const el = document.createElement('div'); el.className = 'a-meldung'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.appendChild(el); setTimeout(() => el.remove(), 4500);
}

if (!firebaseConfig) {
  root.innerHTML = `<div class="a-mitte"><h1>Verwaltung</h1><p>Firebase ist noch nicht eingetragen (js/firebase-config.js).</p></div>`;
} else {
  start();
}

async function start() {
  const [a, au, fs] = await Promise.all([import(`${FB}/firebase-app.js`), import(`${FB}/firebase-auth.js`), import(`${FB}/firebase-firestore.js`)]);
  const fb = { ...a, ...au, ...fs };
  const app = fb.initializeApp(firebaseConfig);
  if (APP_CHECK_SITE_KEY) {
    const ac = await import(`${FB}/firebase-app-check.js`);
    ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  const auth = fb.getAuth(app); auth.languageCode = 'de';
  const db = fb.getFirestore(app);

  if (fb.isSignInWithEmailLink(auth, location.href)) {
    const email = localStorage.getItem('hk_admin_email') || prompt('E-Mail-Adresse bestätigen:');
    try { await fb.signInWithEmailLink(auth, email, location.href); } catch (e) { alert('Anmelde-Link ungültig oder abgelaufen.'); }
    history.replaceState(null, '', location.pathname);
  }

  let dashboardDa = false;
  fb.onAuthStateChanged(auth, (u) => {
    if (!u) { dashboardDa = false; return anmeldung(); }
    if ((u.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      root.innerHTML = `<div class="a-mitte"><h1>Verwaltung</h1><p>Angemeldet als ${esc(u.email)}. Diese Adresse ist nicht als Verwalter eingetragen.</p><button class="a-knopf" id="ab">Abmelden</button></div>`;
      $('ab').onclick = () => fb.signOut(auth);
      return;
    }
    if (!dashboardDa) { dashboardDa = true; dashboard(u); }
  });

  // ------------------------------------------------------------------ Anmeldung
  function anmeldung() {
    root.innerHTML = `<div class="a-mitte">
      <div style="display:flex;align-items:center;gap:12px"><img src="bilder/logo.png" alt="" style="width:52px;height:52px;object-fit:contain" onerror="this.remove()">
        <div><div class="zier" style="font-size:15px">Hunde-Kochbuch</div><div class="leise klein">Verwaltung</div></div></div>
      <form id="f" style="display:flex;flex-direction:column;gap:14px">
        <div class="a-feld"><label for="em">E-Mail</label><input id="em" class="a-in" type="email" autocomplete="username" value="${esc(localStorage.getItem('hk_admin_email') || ADMIN_EMAIL)}" required></div>
        <div class="a-feld"><label for="pw">Passwort</label><input id="pw" class="a-in" type="password" autocomplete="current-password" required autofocus></div>
        <button class="knopf">Anmelden</button>
        <p id="msg" class="fehler" role="alert"></p>
      </form>
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px">
        <button class="a-knopf leise" id="vergessen">Passwort vergessen?</button>
        <button class="a-knopf leise" id="link">Stattdessen Anmelde-Link per E-Mail senden</button>
      </div></div>`;
    const email = () => { const e = $('em').value.trim(); localStorage.setItem('hk_admin_email', e); return e; };
    $('f').onsubmit = async (e) => {
      e.preventDefault(); $('msg').textContent = '';
      try { await fb.signInWithEmailAndPassword(auth, email(), $('pw').value); }
      catch (err) {
        $('msg').textContent = err.code === 'auth/too-many-requests' ? 'Zu viele Versuche. Bitte kurz warten.'
          : 'E-Mail oder Passwort stimmen nicht.';
      }
    };
    $('vergessen').onclick = async () => {
      try { await fb.sendPasswordResetEmail(auth, email()); } catch (err) { /* keine Details */ }
      $('msg').textContent = 'Falls ein Konto existiert, ist eine E-Mail zum Zurücksetzen unterwegs (auch im Junk-Ordner nachsehen).';
    };
    $('link').onclick = async () => {
      try {
        await fb.sendSignInLinkToEmail(auth, email(), { url: location.origin + location.pathname, handleCodeInApp: true });
        $('msg').textContent = 'Link gesendet. Bitte E-Mail öffnen (auch im Junk-Ordner nachsehen).';
      } catch (err) { $('msg').textContent = 'Senden nicht möglich (Tageslimit erreicht?). Bitte später erneut versuchen.'; }
    };
  }

  // ------------------------------------------------------------------ Dashboard-Gerüst
  const ANSICHTEN = [
    ['uebersicht', '▦', 'Übersicht'],
    ['rezepte', '✎', 'Rezepte'],
    ['codes', '#', 'Codes & Support'],
    ['konto', '⚙', 'Konto & Sicherung'],
  ];
  let aktiveAnsicht = null;
  let darfVerlassen = () => true; // Rezept-Editor meldet ungespeicherte Änderungen

  function dashboard(u) {
    root.innerHTML = `<div class="a-layout">
      <nav class="a-seite" aria-label="Verwaltung">
        <div class="a-marke"><img src="bilder/logo.png" alt="" onerror="this.remove()"><span>Hunde-Kochbuch<br>Verwaltung</span></div>
        ${ANSICHTEN.map(([id, sym, label]) => `<a href="#${id}" data-ansicht="${id}"><span aria-hidden="true" style="width:18px;text-align:center">${sym}</span>${label}</a>`).join('')}
        <div class="a-unten"><span>${esc(u.email)}</span>
          <a href="./" target="_blank" rel="noopener">App öffnen ↗</a>
          <button id="ab">Abmelden</button></div>
      </nav>
      <main class="a-haupt" id="haupt"></main></div>`;
    $('ab').onclick = () => { if (darfVerlassen()) fb.signOut(auth); };
    window.onhashchange = zeigen;
    window.onbeforeunload = (e) => { if (!darfVerlassen(true)) { e.preventDefault(); e.returnValue = ''; } };
    zeigen();
  }

  function zeigen() {
    const id = (location.hash.slice(1) || 'uebersicht').split('/')[0];
    if (aktiveAnsicht && aktiveAnsicht !== id && !darfVerlassen()) { history.replaceState(null, '', '#' + aktiveAnsicht); return; }
    darfVerlassen = () => true;
    aktiveAnsicht = id;
    document.querySelectorAll('[data-ansicht]').forEach((a) => { if (a.dataset.ansicht === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const h = $('haupt');
    if (id === 'rezepte') {
      darfVerlassen = rezeptEditor(h, fb, db, meldung);
    } else if (id === 'codes') codesAnsicht(h);
    else if (id === 'konto') kontoAnsicht(h);
    else uebersicht(h);
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ Hilfen
  const status = (c) => c.gesperrt ? 'gesperrt' : c.usedBy ? 'eingelöst' : 'frei';
  const datum = (ts) => ts && ts.toDate ? ts.toDate().toLocaleDateString('de-DE') : '';
  async function alleCodes() {
    const s = await fb.getDocs(fb.collection(db, 'codes'));
    return s.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  async function rezepteDaten() {
    const s = await fb.getDoc(fb.doc(db, 'inhalte', 'rezepte'));
    return s.exists() ? s.data() : { rezepte: [] };
  }

  // ------------------------------------------------------------------ Übersicht
  async function uebersicht(h) {
    h.innerHTML = `<div class="a-kopf"><div><h1>Übersicht</h1><p>Alles Wichtige auf einen Blick.</p></div></div><p class="leise">Lädt …</p>`;
    try {
      const [codes, rd] = await Promise.all([alleCodes(), rezepteDaten()]);
      const rz = rd.rezepte || [];
      const n = (st) => codes.filter((c) => status(c) === st).length;
      const letzte = codes.filter((c) => c.usedBy).sort((a, b) => (b.usedAt?.seconds || 0) - (a.usedAt?.seconds || 0)).slice(0, 6);
      const woche = codes.filter((c) => c.usedAt?.seconds && Date.now() / 1000 - c.usedAt.seconds < 7 * 86400).length;
      h.innerHTML = `<div class="a-kopf"><div><h1>Übersicht</h1><p>Rezepte zuletzt geändert am ${esc(rd.stand ? new Date(rd.stand).toLocaleDateString('de-DE') : '–')}.</p></div>
          <div style="display:flex;gap:10px"><a class="a-knopf" href="#rezepte/neu">+ Neues Rezept</a><a class="a-knopf hell" href="#codes">Codes erzeugen</a></div></div>
        <div class="a-raster">
          <div class="a-zahl"><b>${rz.filter((r) => !r.versteckt).length}</b><span>Rezepte sichtbar</span></div>
          <div class="a-zahl"><b>${rz.filter((r) => r.versteckt).length}</b><span>ausgeblendet</span></div>
          <div class="a-zahl"><b>${n('eingelöst')}</b><span>Codes eingelöst</span></div>
          <div class="a-zahl"><b>${n('frei')}</b><span>Codes frei</span></div>
          <div class="a-zahl"><b>${woche}</b><span>neue Kunden (7 Tage)</span></div>
        </div>
        <div class="a-raster" style="margin-top:18px;grid-template-columns:repeat(auto-fit,minmax(360px,1fr))">
          <section class="a-karte"><h2>Zuletzt eingelöst</h2>
            ${letzte.length ? `<table class="a-tab"><tr><th>Code</th><th>E-Mail</th><th>Datum</th></tr>${letzte.map((c) => `<tr><td><code>${anzeige(c.id)}</code></td><td>${esc(c.usedEmail || '–')}</td><td>${datum(c.usedAt)}</td></tr>`).join('')}</table>` : '<p class="leise">Noch keine Einlösungen.</p>'}
            <a class="a-knopf leise" href="#codes" style="align-self:flex-start">Alle Codes ansehen</a></section>
          <section class="a-karte"><h2>Rezepte je Kapitel</h2>
            <table class="a-tab">${[['alltag', 'Alltag'], ['barf', 'BARF'], ['allergie', 'Allergiker'], ['senior', 'Senioren'], ['welpe', 'Welpen'], ['snack', 'Leckerlis']].map(([k, l]) => `<tr><td>${l}</td><td style="text-align:right"><strong>${rz.filter((r) => r.kat === k && !r.versteckt).length}</strong></td></tr>`).join('')}</table>
            <a class="a-knopf leise" href="#rezepte" style="align-self:flex-start">Rezepte bearbeiten</a></section>
        </div>`;
    } catch (e) { h.innerHTML += `<p class="fehler">Laden nicht möglich: ${esc(e.message)}</p>`; }
  }

  // ------------------------------------------------------------------ Codes & Support
  function codesAnsicht(h) {
    let CODES = [];
    h.innerHTML = `<div class="a-kopf"><div><h1>Codes & Support</h1><p>Buch-Codes erzeugen, nachsehen, sperren und wieder freigeben.</p></div></div>
      <div class="a-raster" id="cStat"></div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;margin-top:18px;align-items:start" class="c-grid">
        <section class="a-karte">
          <div class="a-zeile"><div class="a-feld" style="flex:3"><label for="suche">Suchen</label><input id="suche" class="a-in" type="search" placeholder="Code, E-Mail oder Notiz" autocomplete="off"></div>
            <div class="a-feld" style="flex:1;min-width:140px"><label for="filter">Status</label><select id="filter" class="a-in"><option value="">Alle</option><option>eingelöst</option><option>frei</option><option>gesperrt</option></select></div>
            <button class="a-knopf hell" id="laden">Neu laden</button><button class="a-knopf hell" id="alleCsv">Als Tabelle</button></div>
          <div id="liste"></div>
        </section>
        <aside style="display:flex;flex-direction:column;gap:18px">
          <section class="a-karte"><h2>Neue Codes erzeugen</h2>
            <div class="a-feld"><label for="anzahl">Anzahl</label><input id="anzahl" class="a-in" type="number" min="1" max="2000" value="50"></div>
            <div class="a-feld"><label for="notiz">Notiz</label><input id="notiz" class="a-in" type="text" placeholder="z. B. 1. Auflage, Probedruck"><small>Hilft später beim Wiederfinden.</small></div>
            <button class="a-knopf" id="erzeugen">Codes erzeugen</button><p id="codeMsg" class="a-hinweis"></p></section>
          <section class="a-karte"><h2>Hilfe</h2>
            <p class="a-hinweis"><strong>Sperren:</strong> Der Kunde kommt nicht mehr an die Rezepte (z. B. Code öffentlich geteilt).</p>
            <p class="a-hinweis"><strong>Wieder freigeben:</strong> Der Code kann neu eingelöst werden (z. B. falsche E-Mail-Adresse). Das bisherige Konto verliert den Zugang.</p>
            <p class="a-hinweis">Kundenkonten löschen: Firebase-Konsole → Authentication → Nutzer.</p></section>
        </aside></div>`;
    if (innerWidth < 1100) h.querySelector('.c-grid').style.gridTemplateColumns = '1fr';

    function zeigeCodes() {
      const roh = $('suche').value.trim().toLowerCase(); const qCode = codeNormal(roh); const f = $('filter').value;
      let codes = CODES.filter((c) => !f || status(c) === f);
      if (roh) codes = codes.filter((c) => (qCode && c.id.includes(qCode)) || (c.usedEmail || '').toLowerCase().includes(roh) || (c.notiz || '').toLowerCase().includes(roh));
      codes = [...codes].sort((a, b) => (b.usedAt?.seconds || 0) - (a.usedAt?.seconds || 0));
      const n = (st) => CODES.filter((c) => status(c) === st).length;
      $('cStat').innerHTML = `<div class="a-zahl"><b>${CODES.length}</b><span>Codes gesamt</span></div><div class="a-zahl"><b>${n('eingelöst')}</b><span>eingelöst</span></div><div class="a-zahl"><b>${n('frei')}</b><span>frei</span></div><div class="a-zahl"><b>${n('gesperrt')}</b><span>gesperrt</span></div>`;
      $('liste').innerHTML = codes.length ? `<table class="a-tab"><tr><th>Code</th><th>Status</th><th>E-Mail</th><th>Eingelöst am</th><th>Notiz</th><th></th></tr>
        ${codes.slice(0, 400).map((c) => `<tr><td><code>${anzeige(c.id)}</code></td>
          <td><span class="${c.gesperrt ? 'a-warn' : c.usedBy ? '' : 'a-ok'}">${status(c)}</span></td>
          <td>${c.usedBy ? esc(c.usedEmail || '(nicht gespeichert)') : ''}</td><td>${datum(c.usedAt)}</td><td>${esc(c.notiz || '')}</td>
          <td style="text-align:right;white-space:nowrap">
            <button class="a-knopf hell klein" data-code="${c.id}" data-aktion="${c.gesperrt ? 'entsperren' : 'sperren'}">${c.gesperrt ? 'Entsperren' : 'Sperren'}</button>
            ${c.usedBy ? `<button class="a-knopf hell klein" data-code="${c.id}" data-aktion="freigeben">Freigeben</button>` : ''}</td></tr>`).join('')}
        </table>${codes.length > 400 ? '<p class="a-hinweis">Nur die ersten 400 angezeigt. Bitte suchen.</p>' : ''}`
        : '<p class="leise">Nichts gefunden.</p>';
    }
    async function laden() {
      $('liste').innerHTML = '<p class="leise">Lädt …</p>';
      try { CODES = await alleCodes(); zeigeCodes(); }
      catch (e) { $('liste').innerHTML = `<p class="fehler">Laden nicht möglich: ${esc(e.message)}</p>`; }
    }
    $('laden').onclick = laden; $('suche').oninput = zeigeCodes; $('filter').onchange = zeigeCodes;
    laden();

    $('liste').onclick = async (e) => {
      const b = e.target.closest('[data-code]'); if (!b) return;
      const code = b.dataset.code, ak = b.dataset.aktion, c = CODES.find((x) => x.id === code);
      if (ak === 'sperren' && !confirm(`Code ${anzeige(code)} sperren? Die Person kommt dann nicht mehr an die Rezepte.`)) return;
      if (ak === 'freigeben' && !confirm(`Code ${anzeige(code)} wieder freigeben?\n\nEingelöst von: ${c.usedEmail || 'unbekannt'}\nDieses Konto verliert den Zugang zu den Rezepten.`)) return;
      b.disabled = true;
      try {
        if (ak === 'freigeben') await fb.updateDoc(fb.doc(db, 'codes', code), { usedBy: null, usedAt: null, usedEmail: null });
        else await fb.updateDoc(fb.doc(db, 'codes', code), { gesperrt: ak === 'sperren' });
        meldung(ak === 'freigeben' ? 'Code freigegeben.' : ak === 'sperren' ? 'Code gesperrt.' : 'Code entsperrt.');
        await laden();
      } catch (err) { alert('Das hat nicht geklappt: ' + err.message); b.disabled = false; }
    };
    $('alleCsv').onclick = () => csvLaden(CODES.map((c) => [anzeige(c.id), status(c), c.usedEmail || '', datum(c.usedAt), c.notiz || '']), ['Code', 'Status', 'E-Mail', 'Eingelöst am', 'Notiz'], 'codes-alle.csv');

    $('erzeugen').onclick = async () => {
      const n = Math.min(2000, Math.max(1, +$('anzahl').value || 0));
      const notiz = $('notiz').value.trim();
      const set = new Set(); while (set.size < n) set.add(neuerCode());
      const liste = [...set];
      $('erzeugen').disabled = true;
      try {
        for (let i = 0; i < liste.length; i += 400) {
          const b = fb.writeBatch(db);
          for (const c of liste.slice(i, i + 400)) b.set(fb.doc(db, 'codes', c), { usedBy: null, gesperrt: false, notiz, erstellt: fb.serverTimestamp() });
          await b.commit();
        }
        csvLaden(liste.map((c) => [anzeige(c), c, appUrl(c), notiz]), ['Code', 'Code ohne Strich', 'Link mit Code (für QR auf der Karte)', 'Notiz'], `codes-${new Date().toISOString().slice(0, 10)}.csv`);
        $('codeMsg').textContent = `${liste.length} Codes erzeugt und als Tabelle heruntergeladen. Bitte die Datei gut aufbewahren.`;
        meldung(`${liste.length} Codes erzeugt.`);
        await laden();
      } catch (e) { $('codeMsg').textContent = 'Fehler: ' + e.message; }
      $('erzeugen').disabled = false;
    };
  }

  // ------------------------------------------------------------------ Konto & Sicherung
  function kontoAnsicht(h) {
    h.innerHTML = `<div class="a-kopf"><div><h1>Konto & Sicherung</h1><p>Passwort, Sicherungen und Wiederherstellung der Rezepte.</p></div></div>
      <div class="a-raster" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))">
        <section class="a-karte"><h2>Passwort ändern</h2>
          <p class="a-hinweis">Mindestens 12 Zeichen, nirgends sonst verwenden.</p>
          <div class="a-feld"><label for="neuPw">Neues Passwort</label><input id="neuPw" class="a-in" type="password" autocomplete="new-password"></div>
          <div class="a-feld"><label for="neuPw2">Wiederholen</label><input id="neuPw2" class="a-in" type="password" autocomplete="new-password"></div>
          <button class="a-knopf" id="pwSpeichern" style="align-self:flex-start">Passwort speichern</button><p id="pwMsg" class="a-hinweis"></p></section>
        <section class="a-karte"><h2>Sicherung der Rezepte</h2>
          <p class="a-hinweis">Die Rezepte liegen nur in Firebase. Laden Sie nach größeren Änderungen eine Sicherung auf Ihren Computer.</p>
          <button class="a-knopf" id="sichern" style="align-self:flex-start">Sicherung herunterladen</button>
          <hr class="trennlinie" style="height:1px;background:var(--rand);border:0;width:100%">
          <h2>Aus Sicherung wiederherstellen</h2>
          <p class="a-hinweis"><strong>Ersetzt alle Rezepte</strong> durch die gewählte Datei.</p>
          <input type="file" id="datei" accept=".json,application/json">
          <button class="a-knopf hell" id="hoch" style="align-self:flex-start">Wiederherstellen</button><p id="hochMsg" class="a-hinweis"></p></section>
      </div>`;
    $('pwSpeichern').onclick = async () => {
      const a = $('neuPw').value, b = $('neuPw2').value;
      if (a.length < 12) return ($('pwMsg').textContent = 'Bitte mindestens 12 Zeichen.');
      if (a !== b) return ($('pwMsg').textContent = 'Die beiden Eingaben sind nicht gleich.');
      try { await fb.updatePassword(auth.currentUser, a); $('pwMsg').textContent = 'Passwort gespeichert.'; $('neuPw').value = $('neuPw2').value = ''; meldung('Passwort gespeichert.'); }
      catch (err) { $('pwMsg').textContent = err.code === 'auth/requires-recent-login' ? 'Aus Sicherheitsgründen bitte abmelden, neu anmelden und dann sofort das Passwort ändern.' : 'Speichern nicht möglich: ' + err.message; }
    };
    $('sichern').onclick = async () => {
      const d = await rezepteDaten();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ stand: d.stand, rezepte: d.rezepte }, null, 1)], { type: 'application/json' }));
      a.download = `rezepte-sicherung-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      meldung('Sicherung heruntergeladen.');
    };
    $('hoch').onclick = async () => {
      const f = $('datei').files[0];
      if (!f) return ($('hochMsg').textContent = 'Bitte erst eine Datei wählen.');
      try {
        const d = JSON.parse(await f.text());
        if (!Array.isArray(d.rezepte) || !d.rezepte.length) throw new Error('Keine Rezepte in der Datei.');
        for (const r of d.rezepte) if (!r.id || !r.titel || !Array.isArray(r.zut)) throw new Error('Rezept unvollständig: ' + (r.titel || r.id));
        if (!confirm(`Alle Rezepte durch die ${d.rezepte.length} Rezepte aus der Datei ersetzen?`)) return;
        await fb.setDoc(fb.doc(db, 'inhalte', 'rezepte'), { stand: new Date().toISOString().slice(0, 10), rezepte: d.rezepte, geaendert: fb.serverTimestamp() });
        $('hochMsg').textContent = `${d.rezepte.length} Rezepte wiederhergestellt.`; meldung('Rezepte wiederhergestellt.');
      } catch (e) { $('hochMsg').textContent = 'Fehler: ' + e.message; }
    };
  }
}

function neuerCode() {
  const z = new Uint32Array(10); crypto.getRandomValues(z);
  return [...z].map((x) => CODE_ZEICHEN[x % CODE_ZEICHEN.length]).join('');
}
function anzeige(c) { return c.slice(0, 5) + '-' + c.slice(5); }
function appUrl(c) { return location.origin + location.pathname.replace(/admin\.html$/, '') + '?code=' + c + '#/start'; }
function csvLaden(zeilen, kopf, name) {
  const t = '﻿' + [kopf, ...zeilen].map((z) => z.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click();
}
