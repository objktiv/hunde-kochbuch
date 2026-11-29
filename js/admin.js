// Verwaltung: Rezepte hochladen, Buch-Codes erzeugen und sperren.
// Nur nutzbar mit der ADMIN_EMAIL aus firebase-config.js.
import { firebaseConfig, ADMIN_EMAIL, APP_CHECK_SITE_KEY } from './firebase-config.js';
import { CODE_ZEICHEN, codeNormal } from './daten.js';
import { rezeptEditor } from './admin-rezepte.js';

const FB = 'https://www.gstatic.com/firebasejs/13.2.0';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inhalt = $('inhalt');

if (!firebaseConfig) {
  inhalt.innerHTML = `<h1>Verwaltung</h1><div class="hinweis"><p>Firebase ist noch nicht eingetragen (js/firebase-config.js). Die Verwaltung funktioniert erst danach.</p></div>`;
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

  fb.onAuthStateChanged(auth, (u) => {
    if (!u) return anmeldung();
    if ((u.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      inhalt.innerHTML = `<h1>Verwaltung</h1><div class="hinweis"><p>Angemeldet als ${esc(u.email)}. Diese Adresse ist nicht als Verwalter eingetragen.</p></div><button class="knopf rahmen" id="ab">Abmelden</button>`;
      $('ab').onclick = () => fb.signOut(auth);
      return;
    }
    oberflaeche();
  });

  function anmeldung() {
    inhalt.innerHTML = `<h1>Verwaltung</h1>
      <form id="f" class="knopfreihe" style="gap:14px">
        <div class="feld"><label for="em">E-Mail</label><input id="em" class="eingabe" type="email" autocomplete="username" value="${esc(localStorage.getItem('hk_admin_email') || ADMIN_EMAIL)}" required></div>
        <div class="feld"><label for="pw">Passwort</label><input id="pw" class="eingabe" type="password" autocomplete="current-password" required></div>
        <button class="knopf">Anmelden</button>
        <p id="msg" class="fehler" role="alert"></p>
      </form>
      <div class="knopfreihe">
        <button class="knopf leise" id="vergessen">Passwort vergessen?</button>
        <button class="knopf leise" id="link">Stattdessen Anmelde-Link per E-Mail senden</button>
      </div>`;
    const email = () => { const e = $('em').value.trim(); localStorage.setItem('hk_admin_email', e); return e; };
    $('f').onsubmit = async (e) => {
      e.preventDefault(); $('msg').textContent = '';
      try { await fb.signInWithEmailAndPassword(auth, email(), $('pw').value); }
      catch (err) {
        $('msg').textContent = err.code === 'auth/too-many-requests' ? 'Zu viele Versuche. Bitte kurz warten.'
          : 'E-Mail oder Passwort stimmen nicht. Noch kein Passwort festgelegt? Dann einmal per Link anmelden und oben „Passwort festlegen“ nutzen.';
      }
    };
    $('vergessen').onclick = async () => {
      try { await fb.sendPasswordResetEmail(auth, email()); } catch (err) { /* aus Sicherheitsgründen keine Details */ }
      $('msg').textContent = 'Falls ein Konto existiert, ist eine E-Mail zum Zurücksetzen unterwegs (auch im Junk-Ordner nachsehen).';
    };
    $('link').onclick = async () => {
      try {
        await fb.sendSignInLinkToEmail(auth, email(), { url: location.origin + location.pathname, handleCodeInApp: true });
        $('msg').textContent = 'Link gesendet. Bitte E-Mail öffnen (auch im Junk-Ordner nachsehen).';
      } catch (err) { $('msg').textContent = 'Senden nicht möglich (Tageslimit erreicht?). Bitte später erneut versuchen.'; }
    };
  }

  function oberflaeche() {
    inhalt.innerHTML = `<div class="zeile" style="justify-content:space-between"><h1>Verwaltung</h1><button class="knopf leise klein" id="ab">Abmelden</button></div>

    <details class="karte" style="gap:10px"><summary>Passwort festlegen oder ändern</summary>
      <p class="klein">Danach melden Sie sich hier mit E-Mail und Passwort an, ohne Link. Bitte ein langes Passwort wählen (mindestens 12 Zeichen) und nirgends sonst verwenden.</p>
      <input id="neuPw" class="eingabe" type="password" autocomplete="new-password" placeholder="Neues Passwort">
      <input id="neuPw2" class="eingabe" type="password" autocomplete="new-password" placeholder="Neues Passwort wiederholen">
      <button class="knopf" id="pwSpeichern">Passwort speichern</button><p id="pwMsg" class="leise"></p></details>

    <section class="karte"><h2>1 · Rezepte</h2>
      <p id="rMeldung" class="leise" role="status"></p>
      <div id="rEditor"></div>
      <details style="margin-top:10px"><summary>Alle Rezepte aus einer Datei ersetzen (fortgeschritten)</summary>
        <p class="klein">Ersetzt <strong>alle</strong> Rezepte durch die Datei, z. B. eine Sicherung. Vorher am besten oben „Sicherung herunterladen“.</p>
        <input type="file" id="datei" accept=".json,application/json">
        <button class="knopf" id="hoch">Datei hochladen</button><p id="hochMsg" class="leise"></p></details></section>

    <section class="karte"><h2>2 · Buch-Codes erzeugen</h2>
      <div class="zeile"><input id="anzahl" class="eingabe" type="number" min="1" max="2000" value="50" aria-label="Anzahl">
        <input id="notiz" class="eingabe" type="text" placeholder="Notiz, z. B. Probedruck" aria-label="Notiz"></div>
      <button class="knopf" id="erzeugen">Codes erzeugen</button><p id="codeMsg" class="leise"></p></section>

    <section class="karte"><h2>3 · Codes und Kunden-Support</h2>
      <div id="stat" class="zeile klein"></div>
      <div class="zeile"><input id="suche" class="eingabe" type="search" placeholder="Code oder E-Mail suchen" autocomplete="off">
      <button class="knopf rahmen klein" id="laden">Neu laden</button>
      <button class="knopf rahmen klein" id="alleCsv">Alle als Tabelle</button></div>
      <p class="klein leise">„Wieder freigeben“: Der Code kann danach neu eingelöst werden (z. B. mit der richtigen E-Mail-Adresse). Das bisherige Konto verliert dann den Zugang zu den Rezepten.</p>
      <div id="liste"></div></section>`;
    $('ab').onclick = () => fb.signOut(auth);
    rezeptEditor($('rEditor'), fb, db, (t) => { $('rMeldung').textContent = '✓ ' + t; setTimeout(() => { $('rMeldung').textContent = ''; }, 6000); });
    $('pwSpeichern').onclick = async () => {
      const a = $('neuPw').value, b = $('neuPw2').value;
      if (a.length < 12) return ($('pwMsg').textContent = 'Bitte mindestens 12 Zeichen.');
      if (a !== b) return ($('pwMsg').textContent = 'Die beiden Eingaben sind nicht gleich.');
      try { await fb.updatePassword(auth.currentUser, a); $('pwMsg').textContent = 'Passwort gespeichert. Ab jetzt können Sie sich damit anmelden.'; $('neuPw').value = $('neuPw2').value = ''; }
      catch (err) { $('pwMsg').textContent = err.code === 'auth/requires-recent-login' ? 'Aus Sicherheitsgründen bitte einmal abmelden, per Link neu anmelden und dann sofort das Passwort festlegen.' : 'Speichern nicht möglich: ' + err.message; }
    };

    $('hoch').onclick = async () => {
      const f = $('datei').files[0];
      if (!f) return ($('hochMsg').textContent = 'Bitte erst eine Datei wählen.');
      try {
        const d = JSON.parse(await f.text());
        if (!Array.isArray(d.rezepte) || !d.rezepte.length) throw new Error('Keine Rezepte in der Datei.');
        for (const r of d.rezepte) if (!r.id || !r.titel || !Array.isArray(r.zut)) throw new Error('Rezept unvollständig: ' + (r.titel || r.id));
        await fb.setDoc(fb.doc(db, 'inhalte', 'rezepte'), { stand: d.stand || new Date().toISOString().slice(0, 10), rezepte: d.rezepte, hochgeladen: fb.serverTimestamp() });
        $('hochMsg').textContent = `${d.rezepte.length} Rezepte hochgeladen. Bitte Seite neu laden.`;
      } catch (e) { $('hochMsg').textContent = 'Fehler: ' + e.message; }
    };

    $('erzeugen').onclick = async () => {
      const n = Math.min(2000, Math.max(1, +$('anzahl').value || 0));
      const notiz = $('notiz').value.trim();
      const codes = new Set();
      while (codes.size < n) codes.add(neuerCode());
      const liste = [...codes];
      try {
        for (let i = 0; i < liste.length; i += 400) {
          const b = fb.writeBatch(db);
          for (const c of liste.slice(i, i + 400)) b.set(fb.doc(db, 'codes', c), { usedBy: null, gesperrt: false, notiz, erstellt: fb.serverTimestamp() });
          await b.commit();
        }
        csvLaden(liste.map((c) => [anzeige(c), c, appUrl(c), notiz]), ['Code', 'Code ohne Strich', 'Link mit Code (für QR auf der Karte)', 'Notiz'], `codes-${new Date().toISOString().slice(0, 10)}.csv`);
        $('codeMsg').textContent = `${liste.length} Codes erzeugt und als Tabelle heruntergeladen. Bitte die Datei gut aufbewahren.`;
      } catch (e) { $('codeMsg').textContent = 'Fehler: ' + e.message; }
    };

    let CODES = [];
    const status = (c) => c.gesperrt ? 'gesperrt' : c.usedBy ? 'eingelöst' : 'frei';
    const datum = (ts) => ts && ts.toDate ? ts.toDate().toLocaleDateString('de-DE') : '';
    async function alleCodes() {
      const s = await fb.getDocs(fb.collection(db, 'codes'));
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    function zeigen() {
      const roh = $('suche').value.trim().toLowerCase();
      const qCode = codeNormal(roh);
      let codes = CODES;
      if (roh) codes = codes.filter((c) => (qCode && c.id.includes(qCode)) || (c.usedEmail || '').toLowerCase().includes(roh) || (c.notiz || '').toLowerCase().includes(roh));
      codes = [...codes].sort((a, b) => (b.usedAt?.seconds || 0) - (a.usedAt?.seconds || 0));
      const n = (st) => CODES.filter((c) => status(c) === st).length;
      $('stat').innerHTML = `<strong>${CODES.length}</strong>&nbsp;Codes · <strong>${n('eingelöst')}</strong>&nbsp;eingelöst · <strong>${n('frei')}</strong>&nbsp;frei · <strong>${n('gesperrt')}</strong>&nbsp;gesperrt`;
      $('liste').innerHTML = codes.length ? `<table><tr><th>Code</th><th>Status</th><th>E-Mail / Datum</th><th>Notiz</th><th></th></tr>
        ${codes.slice(0, 300).map((c) => `<tr><td><code>${anzeige(c.id)}</code></td>
          <td>${status(c)}</td>
          <td>${c.usedBy ? `${esc(c.usedEmail || '(E-Mail nicht gespeichert)')}<br><span class="leise">${datum(c.usedAt)}</span>` : ''}</td>
          <td>${esc(c.notiz || '')}</td>
          <td><div class="zeile" style="gap:6px">
            <button class="knopf rahmen klein" data-code="${c.id}" data-aktion="${c.gesperrt ? 'entsperren' : 'sperren'}">${c.gesperrt ? 'Entsperren' : 'Sperren'}</button>
            ${c.usedBy ? `<button class="knopf rahmen klein" data-code="${c.id}" data-aktion="freigeben">Wieder freigeben</button>` : ''}
          </div></td></tr>`).join('')}
        </table>${codes.length > 300 ? '<p class="klein">Nur die ersten 300 angezeigt. Bitte suchen.</p>' : ''}`
        : '<p class="leise">Nichts gefunden.</p>';
    }
    async function laden() {
      $('liste').innerHTML = '<p class="leise">Lädt …</p>';
      try { CODES = await alleCodes(); zeigen(); }
      catch (e) { $('liste').innerHTML = '<p class="fehler">Laden nicht möglich: ' + esc(e.message) + '</p>'; }
    }
    $('laden').onclick = laden;
    $('suche').oninput = zeigen;
    laden();
    $('liste').onclick = async (e) => {
      const b = e.target.closest('[data-code]'); if (!b) return;
      const code = b.dataset.code, ak = b.dataset.aktion, c = CODES.find((x) => x.id === code);
      if (ak === 'sperren' && !confirm(`Code ${anzeige(code)} sperren? Die Person kommt dann nicht mehr an die Rezepte.`)) return;
      if (ak === 'freigeben' && !confirm(`Code ${anzeige(code)} wieder freigeben?\n\nEingelöst von: ${c.usedEmail || 'unbekannt'}\nDieses Konto verliert den Zugang zu den Rezepten. Der Code kann danach neu eingelöst werden.`)) return;
      b.disabled = true;
      try {
        if (ak === 'freigeben') await fb.updateDoc(fb.doc(db, 'codes', code), { usedBy: null, usedAt: null, usedEmail: null });
        else await fb.updateDoc(fb.doc(db, 'codes', code), { gesperrt: ak === 'sperren' });
        await laden();
      } catch (err) { alert('Das hat nicht geklappt: ' + err.message); b.disabled = false; }
    };
    $('alleCsv').onclick = async () => {
      const codes = await alleCodes();
      csvLaden(codes.map((c) => [anzeige(c.id), status(c), c.usedEmail || '', datum(c.usedAt), c.notiz || '']), ['Code', 'Status', 'E-Mail', 'Eingelöst am', 'Notiz'], 'codes-alle.csv');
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
