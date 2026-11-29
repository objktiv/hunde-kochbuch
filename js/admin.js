// Verwaltung: Rezepte hochladen, Buch-Codes erzeugen und sperren.
// Nur nutzbar mit der ADMIN_EMAIL aus firebase-config.js.
import { firebaseConfig, ADMIN_EMAIL, APP_CHECK_SITE_KEY } from './firebase-config.js';
import { CODE_ZEICHEN, codeNormal } from './daten.js';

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
    inhalt.innerHTML = `<h1>Verwaltung</h1><p>Anmeldung per E-Mail-Link.</p>
      <form id="f" class="knopfreihe"><input id="em" class="eingabe" type="email" value="${esc(ADMIN_EMAIL)}" required>
      <button class="knopf">Link senden</button><p id="msg" class="leise"></p></form>`;
    $('f').onsubmit = async (e) => {
      e.preventDefault();
      const email = $('em').value.trim();
      localStorage.setItem('hk_admin_email', email);
      await fb.sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname, handleCodeInApp: true });
      $('msg').textContent = 'Link gesendet. Bitte E-Mail öffnen.';
    };
  }

  function oberflaeche() {
    inhalt.innerHTML = `<div class="zeile" style="justify-content:space-between"><h1>Verwaltung</h1><button class="knopf leise klein" id="ab">Abmelden</button></div>

    <section class="karte"><h2>1 · Rezepte hochladen</h2>
      <p class="klein">Datei <code>rezepte-app.json</code> aus dem Ordner „nicht-hochladen“ wählen. Ersetzt alle Rezepte in der App.</p>
      <input type="file" id="datei" accept=".json,application/json">
      <button class="knopf" id="hoch">Hochladen</button><p id="hochMsg" class="leise"></p></section>

    <section class="karte"><h2>2 · Buch-Codes erzeugen</h2>
      <div class="zeile"><input id="anzahl" class="eingabe" type="number" min="1" max="2000" value="50" aria-label="Anzahl">
        <input id="notiz" class="eingabe" type="text" placeholder="Notiz, z. B. Probedruck" aria-label="Notiz"></div>
      <button class="knopf" id="erzeugen">Codes erzeugen</button><p id="codeMsg" class="leise"></p></section>

    <section class="karte"><h2>3 · Codes ansehen und sperren</h2>
      <div class="zeile"><input id="suche" class="eingabe" type="search" placeholder="Code suchen"><button class="knopf klein" id="laden">Liste laden</button>
      <button class="knopf rahmen klein" id="alleCsv">Alle als Tabelle</button></div>
      <div id="liste"></div></section>`;
    $('ab').onclick = () => fb.signOut(auth);

    $('hoch').onclick = async () => {
      const f = $('datei').files[0];
      if (!f) return ($('hochMsg').textContent = 'Bitte erst eine Datei wählen.');
      try {
        const d = JSON.parse(await f.text());
        if (!Array.isArray(d.rezepte) || !d.rezepte.length) throw new Error('Keine Rezepte in der Datei.');
        for (const r of d.rezepte) if (!r.id || !r.titel || !Array.isArray(r.zut)) throw new Error('Rezept unvollständig: ' + (r.titel || r.id));
        await fb.setDoc(fb.doc(db, 'inhalte', 'rezepte'), { stand: d.stand || new Date().toISOString().slice(0, 10), rezepte: d.rezepte, hochgeladen: fb.serverTimestamp() });
        $('hochMsg').textContent = `${d.rezepte.length} Rezepte hochgeladen.`;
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

    async function alleCodes() {
      const s = await fb.getDocs(fb.collection(db, 'codes'));
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    $('laden').onclick = async () => {
      const q = codeNormal($('suche').value);
      let codes = await alleCodes();
      if (q) codes = codes.filter((c) => c.id.includes(q));
      const frei = codes.filter((c) => !c.usedBy).length;
      $('liste').innerHTML = `<p class="klein leise">${codes.length} Codes · ${frei} frei · ${codes.length - frei} eingelöst</p>
        <table><tr><th>Code</th><th>Status</th><th>Notiz</th><th></th></tr>
        ${codes.slice(0, 300).map((c) => `<tr><td><code>${anzeige(c.id)}</code></td>
          <td>${c.gesperrt ? 'gesperrt' : c.usedBy ? 'eingelöst' : 'frei'}</td><td>${esc(c.notiz || '')}</td>
          <td><button class="knopf rahmen klein" data-code="${c.id}" data-sperre="${!c.gesperrt}">${c.gesperrt ? 'Entsperren' : 'Sperren'}</button></td></tr>`).join('')}
        </table>${codes.length > 300 ? '<p class="klein">Nur die ersten 300 angezeigt. Bitte suchen.</p>' : ''}`;
    };
    $('liste').onclick = async (e) => {
      const b = e.target.closest('[data-code]'); if (!b) return;
      const sperre = b.dataset.sperre === 'true';
      if (sperre && !confirm(`Code ${anzeige(b.dataset.code)} sperren? Die Person kommt dann nicht mehr an die Rezepte.`)) return;
      await fb.updateDoc(fb.doc(db, 'codes', b.dataset.code), { gesperrt: sperre });
      $('laden').click();
    };
    $('alleCsv').onclick = async () => {
      const codes = await alleCodes();
      csvLaden(codes.map((c) => [anzeige(c.id), c.gesperrt ? 'gesperrt' : c.usedBy ? 'eingelöst' : 'frei', c.notiz || '']), ['Code', 'Status', 'Notiz'], 'codes-alle.csv');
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
