// =====================================================================
// Datenzugriff: Firebase (echt) oder Demo-Modus (nur dieses Gerät)
// =====================================================================
import { firebaseConfig, APP_CHECK_SITE_KEY } from './firebase-config.js';

const FB = 'https://www.gstatic.com/firebasejs/13.2.0';
export const CODE_ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

let fb = null;          // geladene Firebase-Module
let app, auth, db;
let nutzer = null;      // { uid, email }
let abmeldenCb = [];

export const modus = firebaseConfig && firebaseConfig.apiKey ? 'firebase' : 'demo';

// ---------- lokaler Zwischenspeicher (für schnellen Start und offline) ----------
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem('hk_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hk_' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('hk_' + k); } catch {} },
};
export { LS };

export function codeNormal(c) {
  return (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
export function codeGueltigesFormat(c) {
  const n = codeNormal(c);
  return n.length === 10 && [...n].every((z) => CODE_ZEICHEN.includes(z));
}
export function codeAnzeige(c) { const n = codeNormal(c); return n.slice(0, 5) + (n.length > 5 ? '-' + n.slice(5) : ''); }

// ---------- Start ----------
export async function starten(onNutzer) {
  if (modus === 'demo') {
    nutzer = LS.get('demo_nutzer');
    onNutzer(nutzer);
    return;
  }
  const [a, au, fs] = await Promise.all([
    import(`${FB}/firebase-app.js`), import(`${FB}/firebase-auth.js`), import(`${FB}/firebase-firestore.js`),
  ]);
  fb = { ...a, ...au, ...fs };
  app = fb.initializeApp(firebaseConfig);
  if (APP_CHECK_SITE_KEY) {
    const ac = await import(`${FB}/firebase-app-check.js`);
    ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  auth = fb.getAuth(app);
  auth.languageCode = 'de';
  db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  fb.onAuthStateChanged(auth, (u) => {
    nutzer = u ? { uid: u.uid, email: u.email } : null;
    onNutzer(nutzer);
  });
}

// ---------- Anmeldung ----------
export async function codePruefen(code) {
  const c = codeNormal(code);
  if (!codeGueltigesFormat(c)) return { ok: false, grund: 'format' };
  if (modus === 'demo') return { ok: true };
  try {
    let s;
    try { s = await fb.getDoc(fb.doc(db, 'codes', c)); }
    catch (e) { if (e.code === 'permission-denied') return { ok: true, vergeben: true }; throw e; }
    if (!s.exists()) return { ok: false, grund: 'unbekannt' };
    const d = s.data();
    if (d.gesperrt) return { ok: false, grund: 'gesperrt' };
    if (d.usedBy && (!nutzer || d.usedBy !== nutzer.uid)) return { ok: true, vergeben: true };
    return { ok: true };
  } catch (e) {
    return { ok: false, grund: 'netz' };
  }
}

export async function linkSenden(email, code) {
  LS.set('email', email);
  if (code) LS.set('code_offen', codeNormal(code));
  if (modus === 'demo') {
    nutzer = { uid: 'demo', email };
    LS.set('demo_nutzer', nutzer);
    return { demo: true };
  }
  const url = location.origin + location.pathname.replace(/[^/]*$/, '') + '?anmeldung=1';
  await fb.sendSignInLinkToEmail(auth, email, { url, handleCodeInApp: true });
  return {};
}

// ---------- Anmeldung mit E-Mail und Passwort ----------
const FEHLER = {
  'auth/invalid-email': 'Bitte prüfen Sie die E-Mail-Adresse.',
  'auth/weak-password': 'Das Passwort ist zu einfach. Bitte mindestens 8 Zeichen.',
  'auth/password-does-not-meet-requirements': 'Das Passwort ist zu einfach. Bitte mindestens 8 Zeichen.',
  'auth/invalid-credential': 'E-Mail-Adresse oder Passwort stimmen nicht. Bitte prüfen Sie beides.',
  'auth/wrong-password': 'Das Passwort stimmt nicht.',
  'auth/user-not-found': 'Zu dieser E-Mail-Adresse gibt es noch kein Konto. Bitte schalten Sie zuerst Ihr Buch mit dem Code frei.',
  'auth/too-many-requests': 'Zu viele Versuche. Bitte warten Sie ein paar Minuten oder setzen Sie das Passwort zurück.',
  'auth/network-request-failed': 'Keine Verbindung. Bitte prüfen Sie Ihr Internet.',
  'auth/user-disabled': 'Dieses Konto ist gesperrt. Bitte schreiben Sie uns.',
};
const fehlerText = (e) => FEHLER[e?.code] || 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.';

// Neues Konto mit Buch-Code. Gibt es die E-Mail schon, wird mit dem Passwort angemeldet.
export async function registrieren(email, passwort, code) {
  LS.set('email', email);
  LS.set('code_offen', codeNormal(code));
  if (modus === 'demo') {
    nutzer = { uid: 'demo', email }; LS.set('demo_nutzer', nutzer); return { demo: true };
  }
  try {
    await fb.createUserWithEmailAndPassword(auth, email, passwort);
    return {};
  } catch (e) {
    if (e.code === 'auth/email-already-in-use') {
      try { await fb.signInWithEmailAndPassword(auth, email, passwort); return {}; }
      catch (e2) { return { fehler: 'Für diese E-Mail-Adresse gibt es schon ein Konto, aber das Passwort stimmt nicht. Tippen Sie unten auf „Schon freigeschaltet? Hier anmelden“ und dort bei Bedarf auf „Passwort vergessen?“.' }; }
    }
    LS.del('code_offen');
    return { fehler: fehlerText(e) };
  }
}

export async function anmelden(email, passwort) {
  LS.set('email', email);
  if (modus === 'demo') {
    nutzer = { uid: 'demo', email }; LS.set('demo_nutzer', nutzer); return { demo: true };
  }
  try { await fb.signInWithEmailAndPassword(auth, email, passwort); return {}; }
  catch (e) { return { fehler: fehlerText(e) }; }
}

export async function passwortVergessen(email) {
  if (modus === 'demo') return;
  await fb.sendPasswordResetEmail(auth, email);
}

export function istAnmeldeLink(href = location.href) {
  return modus === 'firebase' && fb.isSignInWithEmailLink(auth, href);
}
export async function anmeldenMitLink(email, href = location.href) {
  await fb.signInWithEmailLink(auth, email, href);
  LS.set('email', email);
}
export function gespeicherteEmail() { return LS.get('email', ''); }

export async function abmelden() {
  LS.del('cache_nutzer'); LS.del('demo_nutzer'); LS.del('freigeschaltet');
  if (modus === 'demo') { nutzer = null; return; }
  await fb.signOut(auth);
}

// ---------- Code an das Konto binden ----------
// Ergebnis: 'ok' | 'kein_code' | 'unbekannt' | 'vergeben' | 'gesperrt' | 'netz'
export async function freischalten() {
  const offen = LS.get('code_offen');
  if (modus === 'demo') {
    if (offen) { LS.set('freigeschaltet', true); LS.del('code_offen'); }
    return LS.get('freigeschaltet') ? 'ok' : 'kein_code';
  }
  const userRef = fb.doc(db, 'users', nutzer.uid);
  try {
    if (offen) {
      let r;
      try { r = await fb.runTransaction(db, async (t) => {
        const cRef = fb.doc(db, 'codes', offen);
        const c = await t.get(cRef);
        if (!c.exists()) return 'unbekannt';
        const d = c.data();
        if (d.gesperrt) return 'gesperrt';
        if (d.usedBy && d.usedBy !== nutzer.uid) return 'vergeben';
        if (!d.usedBy) t.update(cRef, { usedBy: nutzer.uid, usedAt: fb.serverTimestamp(), ...(nutzer.email ? { usedEmail: nutzer.email } : {}) });
        t.set(userRef, { code: offen }, { merge: true });
        return 'ok';
      }); } catch (e) {
        // Code gehört einem anderen Konto (darf nicht gelesen werden)
        if (e && e.code === 'permission-denied') { LS.del('code_offen'); return 'vergeben'; }
        throw e;
      }
      if (r === 'ok') LS.del('code_offen');
      if (r !== 'ok') return r;
    }
    // Prüfen, ob die Rezepte lesbar sind (= Code gültig und eingelöst)
    await fb.getDoc(fb.doc(db, 'inhalte', 'rezepte'));
    LS.set('freigeschaltet', true);
    return 'ok';
  } catch (e) {
    if (e && e.code === 'permission-denied') { LS.del('freigeschaltet'); return 'kein_code'; }
    return LS.get('freigeschaltet') ? 'ok' : 'netz';
  }
}

// ---------- Rezepte ----------
export async function rezepteLaden() {
  const cache = LS.get('rezepte');
  try {
    let daten;
    if (modus === 'demo') {
      daten = await (await fetch('demo/rezepte-demo.json', { cache: 'no-cache' })).json();
    } else {
      const s = await fb.getDoc(fb.doc(db, 'inhalte', 'rezepte'));
      daten = s.exists() ? s.data() : null;
    }
    if (daten && daten.rezepte) { LS.set('rezepte', daten); return daten.rezepte.filter((r) => !r.versteckt); }
  } catch (e) { /* offline: Zwischenspeicher nutzen */ }
  return cache ? cache.rezepte.filter((r) => !r.versteckt) : [];
}

// ---------- Rezeptfotos (in Firestore: inhalte/vorschaubilder und inhalte/foto-<id>) ----------
export function vorschaubilderAusCache() { return LS.get('vorschaubilder', {}); }
export async function vorschaubilderLaden() {
  if (modus === 'demo') return {};
  try {
    const s = await fb.getDoc(fb.doc(db, 'inhalte', 'vorschaubilder'));
    const d = s.exists() ? (s.data().bilder || {}) : {};
    try { LS.set('vorschaubilder', d); } catch { /* Speicher voll: egal */ }
    return d;
  } catch { return LS.get('vorschaubilder', {}); }
}
const grossCache = new Map();
export async function fotoLaden(id) {
  if (modus === 'demo') return null;
  if (grossCache.has(id)) return grossCache.get(id);
  try {
    const s = await fb.getDoc(fb.doc(db, 'inhalte', 'foto-' + id));
    const url = s.exists() ? s.data().bild : null;
    grossCache.set(id, url); return url;
  } catch { return null; }
}

// ---------- Profil und Einkaufsliste ----------
export function nutzerdatenAusCache() { return LS.get('cache_nutzer', {}); }

export async function nutzerdatenLaden() {
  if (modus === 'demo') return LS.get('cache_nutzer', {});
  try {
    const s = await fb.getDoc(fb.doc(db, 'users', nutzer.uid));
    const d = s.exists() ? s.data() : {};
    LS.set('cache_nutzer', { profil: d.profil, einkauf: d.einkauf });
    return d;
  } catch { return LS.get('cache_nutzer', {}); }
}

let timer = null; let ausstehend = {};
export function speichern(teil) {
  const c = LS.get('cache_nutzer', {});
  Object.assign(c, teil);
  LS.set('cache_nutzer', c);
  if (modus === 'demo') return;
  Object.assign(ausstehend, teil);
  clearTimeout(timer);
  timer = setTimeout(() => {
    const daten = { ...ausstehend, geaendert: fb.serverTimestamp() };
    ausstehend = {};
    fb.setDoc(fb.doc(db, 'users', nutzer.uid), daten, { merge: true }).catch(() => {});
  }, 600);
}

// Änderungen von anderen Geräten (z. B. Einkaufsliste am Handy des Partners)
export function aufAenderungenHoeren(cb) {
  if (modus === 'demo' || !nutzer) return () => {};
  return fb.onSnapshot(fb.doc(db, 'users', nutzer.uid), (s) => {
    if (s.metadata.hasPendingWrites || !s.exists()) return;
    const d = s.data();
    LS.set('cache_nutzer', { profil: d.profil, einkauf: d.einkauf });
    cb(d);
  }, () => {});
}

export async function kontoLoeschen() {
  if (modus === 'demo') { localStorage.clear(); nutzer = null; return; }
  await fb.deleteDoc(fb.doc(db, 'users', nutzer.uid));
  try { await fb.deleteUser(auth.currentUser); } catch (e) {
    if (e.code === 'auth/requires-recent-login') throw new Error('neu_anmelden');
    throw e;
  }
  localStorage.clear();
}

export function aktuellerNutzer() { return nutzer; }
