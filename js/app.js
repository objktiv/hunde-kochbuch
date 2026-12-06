import * as D from './daten.js';
import * as R from './rechnen.js';
import { MINERALE, KUECHE, MINERALFUTTER } from './wissen.js';
import { VIDEO_URL, KONTAKT_EMAIL } from './firebase-config.js';

// ---------------------------------------------------------------------
// Zustand
// ---------------------------------------------------------------------
const PROFIL_LEER = { name: '', gewicht: 10, phase: 'erwachsen', aktivitaet: 'normal', kastriert: false, allergien: [], mangel: [], maengel: '', foto: '' };
const S = {
  bereit: false, nutzer: null, frei: false, freiStatus: null,
  profil: { ...PROFIL_LEER }, einkauf: { items: [], vorrat: [], plan: {}, gekauft: [] }, planWoche: 0, planOffen: false, planWahl: null,
  rezepte: [], filter: 'alle', suche: '', zeigeAus: false, zutatSuche: '',
  rechner: {}, installEvent: null, entwurf: null,
};
const $app = document.getElementById('app');

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  pfote: (c = '#2B4C3F', s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M12 11c-3 0-5.5 3.5-5.5 6 0 1.7 1.3 2.5 2.8 2.5 1.1 0 1.8-.6 2.7-.6s1.6.6 2.7.6c1.5 0 2.8-.8 2.8-2.5 0-2.5-2.5-6-5.5-6z"/></svg>`,
  kamera: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6l1.5-2h4l1.5 2"/></svg>`,
  zurueck: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1E2B24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
  person: (c = 'currentColor') => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>`,
  buch: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5a2 2 0 012-2h12v18H6a2 2 0 01-2-2z"/><path d="M8 7h6"/></svg>`,
  liste: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><path d="M4 6h.01"/><path d="M4 12h.01"/><path d="M4 18h.01"/></svg>`,
  lupe: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4D5B54" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  filter: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2B4C3F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>`,
  achtung: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8C5327" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16.5h.01"/></svg>`,
  kalender: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/></svg>`,
  haken: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  wissen: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/></svg>`,
  weiter: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`,
  teilen: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1E6FD9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Teilen-Symbol"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/></svg>`,
};
const KAT = { alltag: 'Alltag', barf: 'BARF', allergie: 'Allergiker', senior: 'Senioren', welpe: 'Welpen', snack: 'Leckerli' };
const FILTER = [
  ['alle', 'Alle'], ['gekocht', 'Gekocht'], ['barf', 'BARF'], ['allergie', 'Allergiker'],
  ['senior', 'Senioren'], ['welpe', 'Welpen'], ['snack', 'Leckerlis'],
];
const hund = () => S.profil.name || 'Ihren Hund';
const hundKurz = () => S.profil.name || 'Ihr Hund';

function marke() {
  return `<div class="marke"><span style="position:relative;display:inline-flex;width:56px;height:56px;align-items:center;justify-content:center">${I.pfote('#2B4C3F', 34)}<img src="bilder/logo.png" alt="objktiv" style="position:absolute;inset:0;background:var(--bg)" onerror="this.remove()"></span>
    <span><span class="name">Hunde-Kochbuch</span><span class="zeile2">ein Buch von objktiv</span></span></div>`;
}
let BILDER = D.vorschaubilderAusCache();
const bildQuelle = (id) => BILDER[id] || `bilder/${id}.jpg`;
function foto(id, text, klasse = '') {
  return `<div class="foto ${klasse}">${I.kamera}<span>${esc(text)}</span>${id ? `<img src="${esc(bildQuelle(id))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
}
function toast(t) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; el.dataset.zeit = Date.now();
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function gehe(route) { if (location.hash === route) render(); else location.hash = route; }

function nav(aktiv) {
  const offen = S.einkauf.items.filter((x) => !x.erledigt && !S.einkauf.vorrat.includes(x.key)).length;
  return `<nav class="nav" aria-label="Hauptmenü"><div>
    <a href="#/rezepte" ${aktiv === 'rezepte' ? 'aria-current="page"' : ''}>${I.buch}Rezepte</a>
    <a href="#/plan" ${aktiv === 'plan' ? 'aria-current="page"' : ''}>${I.kalender}Wochenplan</a>
    <a href="#/einkauf" ${aktiv === 'einkauf' ? 'aria-current="page"' : ''}>${I.liste}Einkauf${offen ? `<span class="zahl">${offen}</span>` : ''}</a>
    <a href="#/wissen" ${aktiv === 'wissen' ? 'aria-current="page"' : ''}>${I.wissen}Wissen</a>
    <a href="#/profil" ${aktiv === 'profil' ? 'aria-current="page"' : ''}>${I.person()}${esc(S.profil.name || 'Mein Hund')}</a>
  </div></nav>`;
}
const demoBand = () => D.modus === 'demo' ? `<div class="demo-band">Demo-Modus: Daten bleiben nur auf diesem Gerät</div>` : '';

// ---------------------------------------------------------------------
// Seiten
// ---------------------------------------------------------------------
function seiteStart(param = {}) {
  const nurEmail = param.nurEmail; // = Anmelden (schon freigeschaltet)
  const code = new URLSearchParams(location.search).get('code') || D.LS.get('code_offen') || '';
  return `${demoBand()}<main class="seite">
    ${marke()}
    ${foto('start', 'Ihr Foto: Hund in der Küche')}
    <div style="display:flex;flex-direction:column;gap:10px">
      <h1>${nurEmail ? 'Willkommen zurück' : 'Willkommen in der Hundeküche'}</h1>
      <p class="leise">${nurEmail
        ? 'Melden Sie sich mit Ihrer E-Mail-Adresse und Ihrem Passwort an.'
        : 'Geben Sie einmalig den Code ein, der vorne in Ihrem Buch steht. Wählen Sie dazu ein Passwort, damit Sie das Kochbuch auf allen Geräten nutzen können.'}</p>
    </div>
    <form id="startForm" class="knopfreihe" style="gap:18px" novalidate>
      ${nurEmail ? '' : `<div class="feld"><label for="code">Ihr Buch-Code</label>
        <input id="code" name="code" class="eingabe code-eingabe" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="z. B. K7F4M-29XQA" value="${esc(D.codeAnzeige(code))}" maxlength="13" required></div>`}
      <div class="feld"><label for="email">Ihre E-Mail-Adresse</label>
        <input id="email" name="email" class="eingabe" type="email" inputmode="email" autocomplete="${nurEmail ? 'username' : 'email'}" autocapitalize="none" spellcheck="false" value="${esc(D.gespeicherteEmail())}" required></div>
      <div class="feld"><label for="passwort">${nurEmail ? 'Ihr Passwort' : 'Passwort wählen (mindestens 8 Zeichen)'}</label>
        <input id="passwort" name="passwort" class="eingabe" type="password" autocomplete="${nurEmail ? 'current-password' : 'new-password'}" autocapitalize="none" spellcheck="false" required>
        <label class="klein" style="display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer"><input type="checkbox" id="pwZeigen" style="width:24px;height:24px"> Passwort anzeigen</label></div>
      <p id="startFehler" class="fehler" role="alert"></p>
      <button class="knopf" type="submit">${nurEmail ? 'Anmelden' : 'Buch freischalten'}</button>
    </form>
    <div class="knopfreihe">
      ${nurEmail ? `<button class="knopf leise" data-aktion="pwVergessen">Passwort vergessen?</button>
        <a class="knopf leise" href="#/start">Ich habe einen neuen Buch-Code</a>`
        : `<a class="knopf leise" href="#/anmelden">Schon freigeschaltet? Hier anmelden</a>`}
      <a class="knopf leise" href="#/hilfe">${nurEmail ? 'Hilfe' : 'Wo finde ich den Code?'}</a>
    </div>
  </main>`;
}

function seiteLinkGesendet() {
  return `<main class="seite">
    ${marke()}
    <h1>Bitte schauen Sie in Ihr E-Mail-Postfach</h1>
    <p>Wir haben eine E-Mail an <strong>${esc(D.gespeicherteEmail())}</strong> geschickt. Tippen Sie in der E-Mail auf den Link. Danach sind Sie angemeldet.</p>
    <div class="info"><span class="etikett">Keine E-Mail da?</span><span>Warten Sie zwei Minuten und schauen Sie auch im Ordner „Spam“ oder „Werbung“ nach.</span></div>
    <details><summary>Der Link öffnet sich im falschen Programm?</summary>
      <form id="linkForm" class="knopfreihe" style="margin-top:10px">
        <p class="klein">Halten Sie den Link in der E-Mail gedrückt, wählen Sie „Link kopieren“ und fügen Sie ihn hier ein:</p>
        <input id="linkFeld" class="eingabe" type="url" placeholder="Link hier einfügen" required>
        <p id="linkFehler" class="fehler" role="alert"></p>
        <button class="knopf" type="submit">Anmelden</button>
      </form>
    </details>
    <a class="knopf rahmen" href="#/start">Zurück</a>
  </main>`;
}

function seiteEmailBestaetigen() {
  return `<main class="seite">
    ${marke()}
    <h1>Fast geschafft</h1>
    <p>Bitte geben Sie zur Sicherheit noch einmal Ihre E-Mail-Adresse ein.</p>
    <form id="bestForm" class="knopfreihe">
      <input id="bestEmail" class="eingabe" type="email" autocomplete="email" required>
      <p id="bestFehler" class="fehler" role="alert"></p>
      <button class="knopf" type="submit">Anmelden</button>
    </form>
  </main>`;
}

function seiteFreischaltFehler() {
  const t = {
    unbekannt: 'Diesen Code kennen wir nicht. Bitte prüfen Sie die Schreibweise.',
    vergeben: 'Dieser Code wurde schon mit einer anderen E-Mail-Adresse verwendet. Melden Sie sich mit dieser Adresse an oder schreiben Sie uns.',
    gesperrt: 'Dieser Code ist gesperrt. Bitte schreiben Sie uns.',
    kein_code: 'Für diese E-Mail-Adresse ist noch kein Buch freigeschaltet. Bitte geben Sie den Code aus Ihrem Buch ein.',
    netz: 'Keine Verbindung. Bitte prüfen Sie Ihr Internet und versuchen Sie es noch einmal.',
  }[S.freiStatus] || 'Das hat nicht geklappt.';
  return `<main class="seite">
    ${marke()}
    <h1>Buch freischalten</h1>
    <div class="hinweis">${I.achtung}<p>${esc(t)}</p></div>
    <form id="codeNachForm" class="knopfreihe" style="gap:18px">
      <div class="feld"><label for="code2">Ihr Buch-Code</label>
        <input id="code2" class="eingabe code-eingabe" type="text" autocomplete="off" autocapitalize="characters" maxlength="13" required></div>
      <p id="code2Fehler" class="fehler" role="alert"></p>
      <button class="knopf" type="submit">Freischalten</button>
    </form>
    <button class="knopf leise" data-aktion="abmelden">Mit anderer E-Mail anmelden</button>
    <a class="knopf leise" href="#/hilfe">Hilfe</a>
  </main>`;
}

function allergieKnoepfe(p, gruppe) {
  const alleFische = p.allergien.includes('fisch');
  return R.ALLERGIEN.filter((a) => a.gruppe === gruppe).map((a) => {
    const an = p.allergien.includes(a.id) || (a.gruppe === 'fisch' && alleFische);
    return `<button type="button" class="chip" data-aktion="allergie" data-wert="${a.id}" aria-pressed="${an}">${a.knopf || a.label}</button>`;
  }).join('');
}
function zutatTreffer(p) {
  const q = S.zutatSuche.trim().toLowerCase();
  if (q.length < 2) return '';
  const liste = R.zutatenListe(S.rezepte).filter((n) => n.toLowerCase().includes(q) && !p.allergien.includes('z:' + n)).slice(0, 8);
  if (!liste.length) return `<span class="klein leise">Diese Zutat kommt in keinem Rezept vor.</span>`;
  return liste.map((n) => `<button type="button" class="chip" data-aktion="zutatWahl" data-wert="${esc(n)}">+ ${esc(n)}</button>`).join('');
}

function seiteProfil() {
  const p = S.entwurf || (S.entwurf = structuredClone(S.profil));
  const erst = !S.profil.name;
  const w = (feld, wert, label) => `<button type="button" class="chip" data-aktion="wahl" data-feld="${feld}" data-wert="${wert}" aria-pressed="${p[feld] === wert}">${label}</button>`;
  return `${demoBand()}<main class="seite ${erst ? '' : 'mit-nav'}">
    <div class="kopfzeile">${erst ? '' : `<a class="rund" href="#/rezepte" aria-label="Zurück">${I.zurueck}</a>`}
      <span class="leise klein" style="font-weight:500">${erst ? 'Einmalig ausfüllen' : 'Profil ändern'}</span></div>
    <div style="display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center">
      <label class="hundefoto" title="Foto von Ihrem Hund">
        ${p.foto ? `<img src="${p.foto}" alt="Foto von ${esc(p.name || 'Ihrem Hund')}">` : `${I.kamera}<span>Foto hinzufügen</span>`}
        <input type="file" id="fotoWahl" accept="image/*" class="nur-sr">
      </label>
      ${p.foto ? `<button type="button" class="knopf leise" style="min-height:40px;width:auto" data-aktion="fotoWeg">Foto entfernen</button>` : ''}
      <h1>${erst ? 'Erzählen Sie uns von Ihrem Hund' : 'Ihr Hund'}</h1>
      <p class="leise">Damit passen wir jedes Rezept an. Sie können alles später ändern.</p>
    </div>
    <div class="feld"><label for="pname">Name</label>
      <input id="pname" class="eingabe" type="text" autocomplete="off" value="${esc(p.name)}" data-feld="name"></div>
    <div class="feld"><span class="etikett">Gewicht</span>
      <div class="stepper"><button type="button" data-aktion="pgewicht" data-d="-1" aria-label="Gewicht verringern">−</button>
      <span class="wert" aria-live="polite">${p.gewicht.toLocaleString('de-DE')} kg</span>
      <button type="button" data-aktion="pgewicht" data-d="1" aria-label="Gewicht erhöhen">+</button></div></div>
    <div class="feld"><span class="etikett">Lebensphase</span>
      <div class="wahl drei">${w('phase', 'welpe', 'Welpe')}${w('phase', 'erwachsen', 'Erwachsen')}${w('phase', 'senior', 'Senior')}</div></div>
    ${p.phase === 'welpe' ? `<div class="hinweis">${I.achtung}<p>Welpen brauchen eine genau berechnete Ration. Die App zeigt deshalb die Mengen aus dem Buch und rechnet sie <strong>nicht</strong> um. Bitte lassen Sie die Ration vom Tierarzt oder Ernährungsberater berechnen.</p></div>` : ''}
    <div class="feld"><span class="etikett">Wie aktiv ist Ihr Hund?</span>
      <div class="wahl drei">${w('aktivitaet', 'ruhig', 'Ruhig')}${w('aktivitaet', 'normal', 'Normal')}${w('aktivitaet', 'aktiv', 'Aktiv')}</div></div>
    <div class="feld"><span class="etikett">Kastriert?</span>
      <div class="wahl zwei">${w('kastriert', true, 'Ja')}${w('kastriert', false, 'Nein')}</div></div>
    <div class="feld"><span class="etikett">Welches Fleisch verträgt ${esc(p.name || 'Ihr Hund')} nicht?</span>
      <span class="klein leise">Bitte alles antippen, was nicht passt. Nichts antippen, wenn alles vertragen wird.</span>
      <div class="wahl">${allergieKnoepfe(p, 'fleisch')}</div></div>
    <div class="feld"><span class="etikett">Welchen Fisch verträgt ${esc(p.name || 'Ihr Hund')} nicht?</span>
      <span class="klein leise">Viele Hunde vertragen gar keinen Fisch. Dann einfach „Alle Fischsorten“ antippen.</span>
      <div class="wahl">${allergieKnoepfe(p, 'fisch')}</div></div>
    <div class="feld"><span class="etikett">Weitere Zutaten, die nicht vertragen werden</span>
      <div class="wahl">${allergieKnoepfe(p, 'weitere')}${p.allergien.filter(R.istFrei).map((a) => `<button type="button" class="chip" data-aktion="allergie" data-wert="${esc(a)}" aria-pressed="true" aria-label="${esc(R.allergieLabel(a))} entfernen">${esc(R.allergieLabel(a))} ✕</button>`).join('')}</div>
      <label for="zutatSuche" class="klein leise" style="margin-top:6px">Andere Zutat suchen, z. B. Pastinake oder Apfel</label>
      <div class="suche">${I.lupe}<input id="zutatSuche" type="search" placeholder="Zutat eingeben" value="${esc(S.zutatSuche)}" autocomplete="off"></div>
      <div id="zutatTreffer" class="wahl">${zutatTreffer(p)}</div></div>
    <div class="feld"><span class="etikett">Hat ${esc(p.name || 'Ihr Hund')} einen bekannten Mangel?</span>
      <span class="klein leise">Nur antippen, wenn der Tierarzt es festgestellt hat. Passende Rezepte werden dann markiert.</span>
      <div class="wahl">${R.MANGEL.map((m) => `<button type="button" class="chip" data-aktion="mangel" data-wert="${m.id}" aria-pressed="${(p.mangel || []).includes(m.id)}">${m.label}</button>`).join('')}</div></div>
    <div class="feld"><label for="pmaengel">Sonstige Krankheiten oder Hinweise (freiwillig)</label>
      <textarea id="pmaengel" class="eingabe" data-feld="maengel" placeholder="z. B. Arthrose">${esc(p.maengel)}</textarea></div>
    <div class="hinweis">${I.achtung}<p>Futterzusätze bitte immer mit Ihrem Tierarzt absprechen. Die App dosiert keine Zusätze.</p></div>
    <p id="profilFehler" class="fehler" role="alert"></p>
    <button class="knopf" data-aktion="profilSpeichern">${erst ? 'Passende Rezepte zeigen' : 'Speichern'}</button>
    ${erst ? `<button class="knopf leise" data-aktion="abmelden">Abmelden</button>` : `<div class="karte" style="gap:6px">
      <h2 style="font-size:19px">Konto</h2>
      <p class="klein leise">Angemeldet als ${esc(S.nutzer?.email || '')}</p>
      <a class="knopf leise" href="#/installieren">Kochbuch aufs Handy holen</a>
      <a class="knopf leise" href="#/hilfe">Hilfe</a>
      <button class="knopf leise" data-aktion="abmelden">Abmelden</button>
      <button class="knopf leise" data-aktion="kontoLoeschen">Meine Daten löschen</button>
    </div>
    <p class="fuss"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a></p>`}
  </main>${erst ? '' : nav('profil')}`;
}

function profilText() {
  const p = S.profil;
  const teile = [`${p.gewicht.toLocaleString('de-DE')} kg`, { ruhig: 'ruhig', normal: 'normal aktiv', aktiv: 'aktiv' }[p.aktivitaet]];
  if (p.kastriert) teile.push('kastriert');
  if (p.phase !== 'erwachsen') teile.push(p.phase === 'welpe' ? 'Welpe' : 'Senior');
  const al = p.allergien.map((a) => 'ohne ' + R.allergieLabel(a));
  const mg = (p.mangel || []).map((id) => R.MANGEL.find((m) => m.id === id)?.label).filter(Boolean);
  if (mg.length) teile.push('Mangel: ' + mg.join(', '));
  return esc(teile.join(' · ')) + (al.length ? ` · <strong>${esc(al.join(', '))}</strong>` : '');
}

function gruss() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
}

function rezeptMeta(r, a) {
  if (r.art === 'snack') {
    const k = R.kcalSumme(a.zut) / (r.stueck || 1);
    return `${r.stueck ? `ca. ${r.stueck} Stück · ` : ''}ca. ${Math.max(1, Math.round(k))} kcal pro Stück`;
  }
  const f = R.faktor(r, S.profil, S.profil.gewicht, 1);
  const k = R.kcalRund(R.kcalSumme(a.zut, f));
  const welpe = R.istWelpenModus(r, S.profil);
  return `ca. ${k} kcal ${welpe ? 'pro Tag (Beispiel)' : 'pro Tag für ' + esc(hundKurz())}${a.hinweise.length ? ' · angepasst' : ''}${a.warnungen.length ? ' · bitte Hinweis lesen' : ''}`;
}

function seiteRezepte() {
  const q = S.suche.trim().toLowerCase();
  const passtFilter = (r) => S.filter === 'alle' ? true
    : S.filter === 'gekocht' ? r.art === 'gekocht'
    : S.filter === 'barf' ? r.art === 'barf'
    : S.filter === 'snack' ? r.art === 'snack' : r.kat === S.filter;
  const passtSuche = (r) => !q || r.titel.toLowerCase().includes(q) || r.zut.some((z) => z.name.toLowerCase().includes(q));
  // Lebensphase: nur passende Kapitel zeigen, Senioren-Rezepte für Senioren zuerst
  const KAPITEL = { welpe: ['welpe', 'snack'], erwachsen: ['alltag', 'barf', 'allergie', 'snack'], senior: ['senior', 'alltag', 'barf', 'allergie', 'snack'] };
  const erlaubt = KAPITEL[S.profil.phase] || KAPITEL.erwachsen;
  const passend = S.rezepte.filter((r) => erlaubt.includes(r.kat))
    .sort((x, y) => erlaubt.indexOf(x.kat) - erlaubt.indexOf(y.kat));
  const andere = S.rezepte.length - passend.length;
  const zaehle = (id) => passend.filter((r) => id === 'alle' ? true : id === 'gekocht' ? r.art === 'gekocht' : id === 'barf' ? r.art === 'barf' : id === 'snack' ? r.art === 'snack' : r.kat === id).length;
  const chips = FILTER.filter(([id]) => id === 'alle' || (zaehle(id) > 0 && zaehle(id) < passend.length));
  if (!chips.some(([id]) => id === S.filter)) S.filter = 'alle';
  const phaseText = { welpe: 'Welpen', erwachsen: 'erwachsene Hunde', senior: 'Senioren' }[S.profil.phase] || 'erwachsene Hunde';
  const alle = passend.filter((r) => passtFilter(r) && passtSuche(r)).map((r) => ({ r, a: R.anpassen(r, S.profil.allergien) }));
  const gut = alle.filter((x) => x.a.geeignet);
  const aus = alle.filter((x) => !x.a.geeignet);
  const al = [...new Set(aus.flatMap((x) => x.a.gruende.map((g) => (/\(([^)]*)\)$/.exec(g) || [])[1]).filter(Boolean)))].join(', ');
  const karte = ({ r, a }, ausgeblendet) => {
    const reich = ausgeblendet ? [] : R.reichAn(a.zut, S.profil.mangel || []);
    return `<a class="rezeptkarte ${ausgeblendet ? 'aus' : ''}" href="#/rezept/${esc(r.id)}">
      ${reich.length ? '<span class="reich-ecke" aria-hidden="true">+</span>' : ''}${foto(r.id, 'Foto')}
      <div class="txt"><span class="kat">${KAT[r.kat]}${r.art === 'barf' && r.kat !== 'barf' ? ' · BARF' : ''}</span>
      <span class="titel">${esc(r.titel)}</span>
      <span class="meta">${ausgeblendet ? 'Enthält ' + esc(a.gruende.join(', ')) : rezeptMeta(r, a)}</span>
      ${reich.length ? `<span class="reich"><i aria-hidden="true">+</i>Reich an ${esc(reich.map((m) => m.label).join(' und '))}</span>` : ''}</div></a>`;
  };
  const installHinweis = zeigeInstallHinweis() ? `<a class="hinweis" href="#/installieren" style="text-decoration:none;align-items:center">${I.pfote('#8C5327', 26)}<span><strong>Kochbuch aufs Handy holen</strong><br>Dann ist es immer mit einem Tipp da.</span></a>` : '';
  return `${demoBand()}<main class="seite mit-nav">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="display:flex;flex-direction:column;gap:4px"><span class="zier leise" style="font-size:13px">${gruss()}</span>
      <h1>Rezepte für ${esc(hund())}</h1></div>
      ${S.profil.foto ? `<a href="#/profil" aria-label="Profil öffnen" style="flex:none"><img src="${S.profil.foto}" alt="" style="width:64px;height:64px;border-radius:999px;object-fit:cover;display:block;border:2px solid var(--weiss);box-shadow:var(--schatten)"></a>` : ''}
    </div>
    <a class="profilzeile" href="#/profil">${I.person('#2B4C3F')}<span>${profilText()}</span><span style="color:var(--gruen);font-weight:600">Ändern</span></a>
    ${installHinweis}
    <label for="suche" class="nur-sr">Rezept suchen</label>
    <div class="suche">${I.lupe}<input id="suche" type="search" placeholder="Rezept oder Zutat suchen" value="${esc(S.suche)}" autocomplete="off"></div>
    <div class="chips-scroll" role="group" aria-label="Filter">${chips.map(([id, l]) => `<button type="button" class="chip" data-aktion="filter" data-wert="${id}" aria-pressed="${S.filter === id}">${l}</button>`).join('')}</div>
    ${andere ? `<p class="klein leise">Sie sehen die passenden Rezepte für ${phaseText}. Die Lebensphase können Sie im Profil ändern.</p>` : ''}
    ${aus.length ? `<div class="filterinfo">${I.filter}<span>${aus.length} ${aus.length === 1 ? 'Rezept' : 'Rezepte'} mit ${esc(al)} ${aus.length === 1 ? 'ist' : 'sind'} ausgeblendet.</span>
      <button data-aktion="zeigeAus">${S.zeigeAus ? 'Verbergen' : 'Anzeigen'}</button></div>` : ''}
    <div id="trefferliste" class="liste">
      ${gut.length ? gut.map((x) => karte(x, false)).join('') : `<p class="leise">Keine passenden Rezepte gefunden.</p>`}
      ${S.zeigeAus && aus.length ? `<h2 style="font-size:19px;margin-top:10px">Nicht passend für ${esc(hundKurz())}</h2>${aus.map((x) => karte(x, true)).join('')}` : ''}
    </div>
    <p class="fuss">Die Rezepte ersetzen keine tierärztliche Beratung.<br><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a></p>
  </main>${nav('rezepte')}`;
}

function rechnerFuer(r) {
  const welpe = R.istWelpenModus(r, S.profil);
  const st = S.rechner[r.id] || (S.rechner[r.id] = { gewicht: welpe ? (r.kat === 'welpe' ? 5 : 10) : S.profil.gewicht, tage: 1 });
  return st;
}

function seiteRezept(id) {
  const r = S.rezepte.find((x) => x.id === id);
  if (!r) return `<main class="seite"><a class="rund" href="#/rezepte" aria-label="Zurück">${I.zurueck}</a><h1>Rezept nicht gefunden</h1><p>Vielleicht ist es noch nicht geladen. Bitte prüfen Sie die Internetverbindung.</p><a class="knopf" href="#/rezepte">Zur Übersicht</a></main>`;
  const a = R.anpassen(r, S.profil.allergien);
  const st = rechnerFuer(r);
  const snack = r.art === 'snack';
  const welpe = !snack && R.istWelpenModus(r, S.profil);
  const f = R.faktor(r, S.profil, st.gewicht, st.tage);
  const kcal = R.kcalSumme(a.zut, f);
  const tags = [{ gekocht: 'Gekocht', barf: 'BARF', snack: 'Leckerli' }[r.art], ...r.merkmale.map((m) => m.replace(/\s*\(.*\)$/, ''))];
  const kt = R.kuehlTage(r.halt);

  let rechner;
  if (snack) {
    const proStueck = r.stueck ? R.kcalSumme(a.zut) / r.stueck : null;
    const maxSt = proStueck ? Math.floor((R.tagesKcal(S.profil) * R.REGELN.leckerliAnteil) / proStueck) : null;
    rechner = `<section class="karte">
      <h2 style="font-family:Inter,sans-serif;font-size:18px;font-weight:600">Menge</h2>
      <div class="wahl zwei">${[[1, 'Einfache Menge'], [2, 'Doppelte Menge']].map(([n, l]) => `<button type="button" class="chip" data-aktion="tage" data-id="${r.id}" data-wert="${n}" aria-pressed="${st.tage === n}">${l}</button>`).join('')}</div>
      ${r.stueck ? `<div class="summe"><span class="leise klein">Ergibt</span><span style="font-weight:600">ca. ${r.stueck * st.tage} Stück</span></div>` : ''}
      ${proStueck ? `<div class="summe"><span class="leise klein">Pro Stück</span><span style="font-weight:600">ca. ${Math.max(1, Math.round(proStueck))} kcal</span></div>
      <div class="info"><span>Für ${esc(hundKurz())} höchstens <strong>${Math.max(1, maxSt)} ${maxSt === 1 ? 'Stück' : 'Stück'} am Tag</strong> (10 % der Tagesenergie). An Tagen mit vielen Leckerlis die Hauptmahlzeit etwas verkleinern.</span></div>` : ''}
    </section>`;
  } else {
    const prof = [{ ruhig: 'ruhig', normal: 'normal aktiv', aktiv: 'aktiv' }[S.profil.aktivitaet], S.profil.kastriert ? 'kastriert' : ''].filter(Boolean).join(' · ');
    rechner = `<section class="karte">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <h2 style="font-family:Inter,sans-serif;font-size:18px;font-weight:600">${welpe ? 'Beispielmenge' : 'Menge für ' + esc(hundKurz())}</h2>
        ${welpe ? '' : `<span class="leise" style="font-size:14px">${esc(prof)}</span>`}</div>
      ${welpe ? `<div class="hinweis">${I.achtung}<p>${r.kat === 'welpe' ? 'Diese Mengen sind ein Beispiel für einen ca. 5 kg schweren Welpen.' : 'Für Welpen rechnet die App nicht um. Die Mengen gelten für einen erwachsenen 10-kg-Hund.'} Bitte lassen Sie die Ration vom Tierarzt oder Ernährungsberater berechnen.</p></div>`
        : `<div class="stepper"><button type="button" data-aktion="rgewicht" data-id="${r.id}" data-d="-1" aria-label="Gewicht verringern">−</button>
        <span class="wert" aria-live="polite">${st.gewicht.toLocaleString('de-DE')} kg</span>
        <button type="button" data-aktion="rgewicht" data-id="${r.id}" data-d="1" aria-label="Gewicht erhöhen">+</button></div>`}
      <div class="feld"><span class="etikett" style="font-size:15px">Vorkochen für</span>
        <div class="wahl drei">${[1, 3, 5].concat([1, 3, 5].includes(st.tage) ? [] : [st.tage]).sort((x, y) => x - y).map((n) => [n, n === 1 ? '1 Tag' : n + ' Tage']).map(([n, l]) => `<button type="button" class="chip" data-aktion="tage" data-id="${r.id}" data-wert="${n}" aria-pressed="${st.tage === n}">${l}</button>`).join('')}</div></div>
      <div class="summe"><span class="leise klein">Energie ${st.tage > 1 ? 'gesamt' : 'pro Tag'}</span><span style="font-weight:600">ca. ${R.kcalRund(kcal).toLocaleString('de-DE')} kcal</span></div>
      ${kt && st.tage > kt ? `<div class="info"><span>Hält ${kt} ${kt === 1 ? 'Tag' : 'Tage'} im Kühlschrank. Portionen für die übrigen Tage gleich nach dem Abkühlen einfrieren.</span></div>` : ''}
    </section>`;
  }

  const zeilen = a.zut.map((z) => {
    const zl = R.zeile(z, f);
    return `<div class="zutat" title="Antippen zum Abhaken"><span>${esc(zl.name)}${z.ersatzFuer ? `<span class="neu">statt ${esc(z.ersatzFuer)}</span>` : ''}</span>
      <span class="menge">${esc(zl.menge)}${zl.extra ? `<small>${esc(zl.extra)}</small>` : ''}</span></div>`;
  }).join('');
  const schritte = [...a.schritteExtra, ...r.schritte];

  return `<main style="flex:1;padding-bottom:112px">
    <div class="rezeptkopf foto" style="border-radius:0;min-height:320px">${I.kamera}<span>Ihr Foto: ${esc(r.foto)}</span>
      <img src="${esc(bildQuelle(r.id))}" alt="" ${r.bild ? `data-gross="${esc(r.id)}"` : ''} onerror="this.remove()">
      <a class="rund zurueck" href="#/rezepte" aria-label="Zurück zur Übersicht">${I.zurueck}</a></div>
    <div class="seite rezeptinhalt">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        <h1>${esc(r.titel)}</h1>
        <p class="leise">${esc(r.intro)}</p>
      </div>
      ${!a.geeignet ? `<div class="hinweis">${I.achtung}<p><strong>Passt nicht zu ${esc(hundKurz())}:</strong> enthält ${esc(a.gruende.join(', '))}. Für diese Zutat gibt es keinen sicheren Ersatz.</p></div>` : ''}
      ${a.warnungen.length ? `<div class="hinweis">${I.achtung}<div><strong>Bitte beachten:</strong><ul>${a.warnungen.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div></div>` : ''}
      ${a.hinweise.length ? `<div class="hinweis">${I.achtung}<div><strong>Für ${esc(hundKurz())} angepasst:</strong><ul>${a.hinweise.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div></div>` : ''}
      ${R.reichAn(a.zut, S.profil.mangel || []).map((m) => {
        const w = MINERALE.find((x) => x.id === m.id);
        const z = m.zutaten.join(' und ');
        return `<div class="info"><span class="etikett">Reich an ${esc(m.label)}</span><span>${esc(z)} ${m.zutaten.length > 1 ? 'liefern' : 'liefert'} viel ${esc(m.label)}. Ob ${esc(hundKurz())} zusätzlich etwas braucht und wie viel, legt Ihr Tierarzt fest.${w ? ` <a href="#/wissen/${w.id}">Mehr über ${esc(w.name)} ›</a>` : ''}</span></div>`;
      }).join('')}
      ${rechner}
      <section style="display:flex;flex-direction:column;gap:4px">
        <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px">
          <h2>Zutaten</h2>
          <span class="klein leise">Antippen zum Abhaken</span>
        </div>
        ${zeilen}
        <button class="knopf" style="margin-top:16px" data-aktion="aufListe" data-id="${r.id}">Auf die Einkaufsliste</button>
        ${!snack && a.geeignet ? (() => {
          const geplant = planTageVon(r.id);
          return `${geplant.length ? `<p class="klein leise" style="margin-top:10px">Im Wochenplan: ${geplant.map((t) => { const d = ausIso(t); return TAGE_KURZ[d.getDay()] + ' ' + datumKurz(d); }).join(', ')}. Die Zutaten kommen über den Wochenplan auf die Einkaufsliste.</p>` : ''}
          <button class="knopf rahmen" style="margin-top:10px" data-aktion="planOffen" aria-expanded="${S.planOffen}">In den Wochenplan</button>
          ${S.planOffen ? `<div class="karte" style="margin-top:10px;gap:10px">
            <span><strong>Ab welchem Tag?</strong> Das Rezept wird für ${st.tage} ${st.tage === 1 ? 'Tag' : 'Tage'} eingetragen (wie oben bei „Vorkochen für“).</span>
            <div class="wahl">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const d = heute(); d.setDate(d.getDate() + i); const t = isoTag(d);
              return `<button type="button" class="chip" data-aktion="planAb" data-tag="${t}" data-id="${r.id}" data-n="${st.tage}">${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : TAGE_KURZ[d.getDay()] + ' ' + datumKurz(d)}</button>`; }).join('')}</div>
            <a class="knopf leise" style="min-height:40px" href="#/plan">Zum Wochenplan</a></div>` : ''}`; })() : ''}
      </section>
      <section style="display:flex;flex-direction:column;gap:14px">
        <h2>Zubereitung</h2>
        ${schritte.map((s, i) => `<div class="schritt"><span class="nr">${i + 1}</span><p>${esc(s)}</p></div>`).join('')}
      </section>
      <div class="info"><span class="etikett">Haltbarkeit</span><span>${esc(r.halt)}.${!snack ? ' Tagesration auf zwei Mahlzeiten verteilen.' : ''}</span></div>
      ${S.profil.maengel?.trim() || (S.profil.mangel || []).length ? `<div class="hinweis">${I.achtung}<p>Sie haben im Profil Mängel oder Krankheiten notiert. Ob und welche Zusätze nötig sind, besprechen Sie bitte mit Ihrem Tierarzt. Die App dosiert keine Zusätze.</p></div>` : ''}
      <p class="fuss">Kalorien sind Durchschnittswerte. Die Rezepte ersetzen keine tierärztliche Beratung.</p>
    </div>
  </main>${nav('rezepte')}`;
}


// ---------------------------------------------------------------------
// Wochenplan
// ---------------------------------------------------------------------
const TAGE_KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const TAGE_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
function isoTag(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function ausIso(t) { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); }
function heute() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function wochentage(offset = 0) {
  const d = heute(); d.setDate(d.getDate() + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return x; });
}
function datumKurz(d) { return `${d.getDate()}.${d.getMonth() + 1}.`; }
function planEintragen(start, id, n) {
  const ersetzt = [];
  const d = ausIso(start);
  for (let i = 0; i < n; i++) {
    const t = isoTag(d);
    if (S.einkauf.plan[t] && S.einkauf.plan[t] !== id) ersetzt.push(d.getDay());
    if (S.einkauf.plan[t] !== id) S.einkauf.gekauft = (S.einkauf.gekauft || []).filter((x) => x !== t);
    S.einkauf.plan[t] = id;
    d.setDate(d.getDate() + 1);
  }
  planSpeichern();
  return ersetzt;
}
function zeitraum(start, n) {
  const a = ausIso(start); const b = ausIso(start); b.setDate(b.getDate() + n - 1);
  return n === 1 ? `${TAGE_LANG[a.getDay()]}, ${datumKurz(a)}` : `${TAGE_KURZ[a.getDay()]} ${datumKurz(a)} – ${TAGE_KURZ[b.getDay()]} ${datumKurz(b)}`;
}
function planTageVon(id) {
  return Object.keys(S.einkauf.plan).filter((t) => S.einkauf.plan[t] === id && ausIso(t) >= heute()).sort();
}
function planSpeichern() {
  const grenze = heute(); grenze.setDate(grenze.getDate() - 14);
  for (const t of Object.keys(S.einkauf.plan)) if (ausIso(t) < grenze) delete S.einkauf.plan[t];
  S.einkauf.gekauft = (S.einkauf.gekauft || []).filter((t) => ausIso(t) >= grenze && S.einkauf.plan[t]);
  D.speichern({ einkauf: S.einkauf });
}
function passendeHauptmahlzeiten() {
  const KAPITEL = { welpe: ['welpe'], erwachsen: ['alltag', 'barf', 'allergie'], senior: ['senior', 'alltag', 'barf', 'allergie'] };
  const erlaubt = KAPITEL[S.profil.phase] || KAPITEL.erwachsen;
  return S.rezepte.filter((r) => r.art !== 'snack' && erlaubt.includes(r.kat))
    .sort((x, y) => erlaubt.indexOf(x.kat) - erlaubt.indexOf(y.kat))
    .map((r) => ({ r, a: R.anpassen(r, S.profil.allergien) })).filter((x) => x.a.geeignet);
}
function tagesKcalRezept(r) {
  const a = R.anpassen(r, S.profil.allergien);
  return R.kcalRund(R.kcalSumme(a.zut, R.faktor(r, S.profil, S.profil.gewicht, 1)));
}

function seitePlan() {
  const tage = wochentage(S.planWoche);
  const h = isoTag(heute());
  const plan = S.einkauf.plan;
  const titelWoche = (S.planWoche === 0 ? 'Ab heute · ' : '') + `${datumKurz(tage[0])} – ${datumKurz(tage[6])}`;
  const gruppen = [];
  for (const d of tage) {
    const id = plan[isoTag(d)];
    const letzte = gruppen[gruppen.length - 1];
    if (id && letzte && letzte.id === id && (d - letzte.bis) === 864e5) { letzte.bis = d; letzte.n++; }
    else if (id) gruppen.push({ id, von: d, bis: d, n: 1 });
  }
  const zeilen = tage.map((d) => {
    const t = isoTag(d); const r = S.rezepte.find((x) => x.id === plan[t]);
    const istHeute = t === h;
    return `<div class="plantag ${istHeute ? 'heute' : ''}">
      <div class="plandatum"><span class="zier">${TAGE_KURZ[d.getDay()]}</span><span>${datumKurz(d)}</span>${istHeute ? '<small>heute</small>' : ''}</div>
      ${r ? `<a class="planrezept" href="#/rezept/${esc(r.id)}"><span class="titel">${esc(r.titel)}</span><span class="meta">ca. ${tagesKcalRezept(r)} kcal${(S.einkauf.gekauft || []).includes(t) ? ' · auf der Liste ✓' : ''}</span></a>
        <div class="planaktionen"><a class="daheim" href="#/plan/waehlen/${t}" aria-label="Rezept für ${TAGE_LANG[d.getDay()]} ändern">Ändern</a>
        <button class="daheim" data-aktion="planWeg" data-tag="${t}" aria-label="Rezept für ${TAGE_LANG[d.getDay()]} entfernen">✕</button></div>`
        : `<a class="planleer" href="#/plan/waehlen/${t}">+ Rezept wählen</a>`}
    </div>`;
  }).join('');
  const geplant = tage.filter((d) => plan[isoTag(d)]).length;
  const kochen = gruppen.map((g) => {
    const r = S.rezepte.find((x) => x.id === g.id); if (!r) return '';
    const kt = R.kuehlTage(r.halt);
    const zeit = g.n === 1 ? `${TAGE_LANG[g.von.getDay()]}` : `${TAGE_KURZ[g.von.getDay()]}–${TAGE_KURZ[g.bis.getDay()]}`;
    return `<li><strong>${esc(zeit)}:</strong> <a href="#/rezept/${esc(r.id)}?tage=${g.n}">${esc(r.titel)}</a>${g.n > 1 ? `, einmal für ${g.n} Tage kochen` : ''}${kt && g.n > kt ? `. Hält ${kt} ${kt === 1 ? 'Tag' : 'Tage'} im Kühlschrank, den Rest gleich einfrieren` : ''}.</li>`;
  }).join('');
  return `${demoBand()}<main class="seite mit-nav">
    <h1>Wochenplan</h1>
    <div class="wochenwahl">
      <button class="daheim" data-aktion="planWoche" data-d="-1" aria-label="Woche zurück">‹</button>
      <span class="zier">${titelWoche}</span>
      <button class="daheim" data-aktion="planWoche" data-d="1" aria-label="Woche vor">›</button>
    </div>
    <div class="planliste">${zeilen}</div>
    ${geplant ? `<button class="knopf" data-aktion="planEinkauf">Woche auf die Einkaufsliste</button>
      <div class="info"><span class="etikett">So kochen Sie</span><ul style="margin:0;padding-left:20px">${kochen}</ul><span class="klein leise">Tippen Sie auf ein Rezept, dann sehen Sie die Mengen für alle Tage zusammen.</span></div>`
      : `<div class="info"><span>Tippen Sie bei einem Tag auf <strong>„+ Rezept wählen“</strong>. Danach können Sie die Zutaten für die ganze Woche mit einem Tipp auf die Einkaufsliste setzen.</span></div>`}
    <p class="klein leise">Abwechslung bei den Fleischsorten ist gut für Ihren Hund. Wenn Sie dauerhaft selbst kochen, sprechen Sie den Plan bitte mit Ihrem Tierarzt oder Ernährungsberater ab.</p>
  </main>${nav('plan')}`;
}

function seitePlanWahl(t) {
  const d = ausIso(t);
  const wahl = S.planWahl && S.planWahl.tag === t ? S.rezepte.find((x) => x.id === S.planWahl.id) : null;
  if (wahl) {
    const kt = R.kuehlTage(wahl.halt);
    return `<main class="seite">
      <div class="kopfzeile"><button class="rund" data-aktion="planWahlZurueck" aria-label="Zurück">${I.zurueck}</button>
        <span class="leise klein">${TAGE_LANG[d.getDay()]}, ${datumKurz(d)}</span></div>
      <h1>Für wie viele Tage kochen?</h1>
      <p class="leise">${esc(wahl.titel)}. Sie kochen einmal und füttern davon mehrere Tage.</p>
      <div class="liste">${[1, 2, 3, 4, 5].map((n) => {
        const belegt = [];
        for (let i = 0; i < n; i++) { const x = ausIso(t); x.setDate(x.getDate() + i); const id = S.einkauf.plan[isoTag(x)]; if (id && id !== wahl.id) belegt.push(TAGE_KURZ[x.getDay()]); }
        return `<button class="karte" style="gap:4px;text-align:left;cursor:pointer;font:inherit" data-aktion="planTage" data-tag="${t}" data-id="${esc(wahl.id)}" data-n="${n}">
          <strong>${n === 1 ? 'Nur diesen Tag' : n + ' Tage'}</strong><span class="klein leise">${zeitraum(t, n)}${kt && n > kt ? ` · ab Tag ${kt + 1} einfrieren` : ''}${belegt.length ? ` · ersetzt das Rezept am ${belegt.join(', ')}` : ''}</span></button>`; }).join('')}</div>
    </main>`;
  }
  const liste = passendeHauptmahlzeiten();
  const aktuell = S.einkauf.plan[t];
  return `<main class="seite">
    <div class="kopfzeile"><a class="rund" href="#/plan" aria-label="Zurück">${I.zurueck}</a>
      <span class="leise klein">${TAGE_LANG[d.getDay()]}, ${datumKurz(d)}</span></div>
    <h1>Rezept wählen</h1>
    <p class="leise">Passend für ${esc(hundKurz())}. Die Menge wird für ${esc(hundKurz())} berechnet.</p>
    <div class="liste">${liste.map(({ r, a }) => `<button class="rezeptkarte" style="text-align:left;width:100%;cursor:pointer;font:inherit${r.id === aktuell ? ';border:2px solid var(--gruen)' : ''}" data-aktion="planSetzen" data-tag="${t}" data-id="${esc(r.id)}">
      ${foto(r.id, 'Foto')}<span class="txt"><span class="kat">${KAT[r.kat]}${r.art === 'barf' && r.kat !== 'barf' ? ' · BARF' : ''}</span>
      <span class="titel">${esc(r.titel)}</span><span class="meta">ca. ${tagesKcalRezept(r)} kcal${a.hinweise.length ? ' · angepasst' : ''}${a.warnungen.length ? ' · bitte Hinweis lesen' : ''}</span></span></button>`).join('')}</div>
  </main>`;
}

function planWocheAufListe() {
  const alle = wochentage(S.planWoche).map(isoTag).filter((t) => S.einkauf.plan[t]);
  S.einkauf.gekauft = S.einkauf.gekauft || [];
  const tage = alle.filter((t) => !S.einkauf.gekauft.includes(t));
  if (!tage.length) { toast('Alle geplanten Tage stehen schon auf der Einkaufsliste.'); gehe('#/einkauf'); return; }
  for (const t of tage) {
    S.einkauf.gekauft.push(t);
    const r = S.rezepte.find((x) => x.id === S.einkauf.plan[t]); if (!r) continue;
    const a = R.anpassen(r, S.profil.allergien);
    const f = R.faktor(r, S.profil, S.profil.gewicht, 1);
    for (const z of a.zut) {
      const p = R.einkaufsPosten(z, f); if (!p) continue;
      let da = S.einkauf.items.find((x) => x.key === p.key);
      if (!da) { da = { ...p, menge: 0, quellen: [] }; S.einkauf.items.push(da); }
      da.menge += p.menge; da.erledigt = false;
      if (!da.quellen.includes(r.titel)) da.quellen.push(r.titel);
    }
  }
  D.speichern({ einkauf: S.einkauf });
  const schon = alle.length - tage.length;
  toast(`Zutaten für ${tage.length} ${tage.length === 1 ? 'Tag' : 'Tage'} stehen auf der Einkaufsliste.${schon ? ` ${schon} ${schon === 1 ? 'Tag stand' : 'Tage standen'} schon drauf.` : ''}`);
  gehe('#/einkauf');
}

function postenMenge(p) {
  if (!p.menge) return '–';
  if (p.stueckG && /^eier$/i.test(p.name)) {
    const n = Math.max(1, Math.ceil(p.menge / p.stueckG - 0.15));
    return `${n} Stück`;
  }
  return R.formatMenge(p.menge, p.einheit);
}

function seiteEinkauf() {
  const items = S.einkauf.items;
  const daheim = items.filter((x) => S.einkauf.vorrat.includes(x.key));
  const offen = items.filter((x) => !S.einkauf.vorrat.includes(x.key));
  const posten = (p, istDaheim) => `<div class="posten ${p.erledigt ? 'erledigt' : ''}">
      ${istDaheim ? '' : `<button class="haken" data-aktion="abhaken" data-key="${esc(p.key)}" aria-pressed="${!!p.erledigt}" aria-label="${esc(p.name)} ${p.erledigt ? 'nicht erledigt' : 'erledigt'}">${p.erledigt ? I.haken : ''}</button>`}
      <div class="was"><span>${esc(p.name)}</span><small>${esc(p.quellen.join(', '))}</small></div>
      <span class="wieviel">${esc(postenMenge(p))}</span>
      ${p.kategorie === 'Vorrat' ? `<button class="daheim" data-aktion="daheim" data-key="${esc(p.key)}">${istDaheim ? 'Doch kaufen' : 'Habe ich da'}</button>` : ''}
    </div>`;
  const gruppen = R.KATEGORIEN.map((k) => {
    const g = offen.filter((p) => p.kategorie === k);
    return g.length ? `<section class="gruppe"><h2>${k}</h2>${g.map((p) => posten(p, false)).join('')}</section>` : '';
  }).join('');
  const erledigt = offen.filter((x) => x.erledigt).length;
  return `${demoBand()}<main class="seite mit-nav">
    <h1>Einkaufsliste</h1>
    ${items.length ? `<p class="leise">${offen.length} ${offen.length === 1 ? 'Zutat' : 'Zutaten'}${erledigt ? ` · ${erledigt} erledigt` : ''}. ${D.modus === 'firebase' ? ' Die Liste ist auf allen Ihren Geräten gleich.' : ''}</p>
      ${gruppen}
      ${daheim.length ? `<section class="gruppe"><h2>Habe ich da</h2>${daheim.map((p) => posten(p, true)).join('')}</section>` : ''}
      <div class="knopfreihe">
        ${erledigt ? `<button class="knopf rahmen" data-aktion="erledigteWeg">Erledigte entfernen</button>` : ''}
        <button class="knopf leise" data-aktion="listeLeeren">Ganze Liste leeren</button>
      </div>`
      : `<div class="info"><span>Ihre Liste ist noch leer. Öffnen Sie ein Rezept und tippen Sie auf <strong>„Auf die Einkaufsliste“</strong>.</span></div>
         <a class="knopf" href="#/rezepte">Zu den Rezepten</a>`}
  </main>${nav('einkauf')}`;
}

function istIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function istInstalliert() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function zeigeInstallHinweis() {
  return !istInstalliert() && (D.LS.get('besuche', 0) >= 2) && !D.LS.get('install_spaeter');
}

function seiteInstallieren() {
  const ios = istIOS();
  const fertig = istInstalliert();
  return `<main class="seite">
    <div class="kopfzeile"><a class="rund" href="#/rezepte" aria-label="Zurück">${I.zurueck}</a></div>
    <div style="display:flex;gap:14px;align-items:center">
      <div style="width:64px;height:64px;border-radius:18px;background:var(--gruen);display:flex;align-items:center;justify-content:center;flex:none">${I.pfote('#FFFFFF', 34)}</div>
      <div><h1 style="font-size:26px">Kochbuch aufs Handy holen</h1><span class="leise">Dann ist es immer mit einem Tipp da.</span></div>
    </div>
    ${fertig ? `<div class="info"><span>Das Kochbuch ist schon auf Ihrem Handy gespeichert.</span></div>` : ios ? `
    <ol class="schritte-install">
      <li><span class="nr">1</span><span>Unten auf ${I.teilen} tippen</span></li>
      <li><span class="nr">2</span><span><strong>„Zum Home-Bildschirm“</strong> wählen (eventuell erst etwas nach unten wischen)</span></li>
      <li><span class="nr">3</span><span>Oben rechts auf <strong>„Hinzufügen“</strong> tippen</span></li>
    </ol>
    <p class="klein leise">Wichtig: Das klappt nur im Programm <strong>Safari</strong>.</p>` : S.installEvent ? `
    <button class="knopf" data-aktion="installieren">Auf dem Handy speichern</button>
    <p class="klein leise">Danach finden Sie das Kochbuch als Symbol auf Ihrem Startbildschirm.</p>` : `
    <ol class="schritte-install">
      <li><span class="nr">1</span><span>Oben rechts auf die <strong>drei Punkte ⋮</strong> tippen</span></li>
      <li><span class="nr">2</span><span><strong>„Zum Startbildschirm hinzufügen“</strong> oder <strong>„App installieren“</strong> wählen</span></li>
      <li><span class="nr">3</span><span>Mit <strong>„Hinzufügen“</strong> bestätigen</span></li>
    </ol>`}
    <div class="knopfreihe">
      ${VIDEO_URL ? `<a class="knopf rahmen" href="${esc(VIDEO_URL)}" target="_blank" rel="noopener">Video ansehen</a>` : ''}
      <button class="knopf leise" data-aktion="installSpaeter">Später</button>
    </div>
  </main>`;
}

function seiteHilfe() {
  return `<main class="seite">
    <div class="kopfzeile"><a class="rund" href="javascript:history.back()" aria-label="Zurück">${I.zurueck}</a></div>
    <h1>Hilfe</h1>
    <div class="info"><span class="etikett">Wo finde ich den Code?</span><span>Der Code steht vorne in Ihrem Buch auf der Innenseite des Umschlags. Er hat 10 Zeichen, zum Beispiel K7F4M-29XQA. Groß- und Kleinschreibung ist egal.</span></div>
    <div class="info"><span class="etikett">Warum E-Mail und Passwort?</span><span>Damit Sie das Kochbuch auf mehreren Geräten nutzen können, zum Beispiel auf Handy und Tablet. Den Buch-Code brauchen Sie nur beim ersten Mal. Danach melden Sie sich überall mit E-Mail-Adresse und Passwort an.</span></div>
    <div class="info"><span class="etikett">Passwort vergessen?</span><span>Tippen Sie auf der Anmelde-Seite auf „Passwort vergessen?“. Sie bekommen dann eine E-Mail, mit der Sie ein neues Passwort wählen können.</span></div>
    <div class="info"><span class="etikett">Der Code funktioniert nicht</span><span>Jeder Code kann nur mit einer E-Mail-Adresse verwendet werden. Wenn Sie den Code schon einmal eingegeben haben, tippen Sie auf „Schon freigeschaltet? Hier anmelden“ und melden sich mit derselben E-Mail-Adresse an.</span></div>
    <div class="info"><span class="etikett">Wie rechnet die App die Mengen?</span><span>Die Rezepte im Buch gelten für einen erwachsenen, normal aktiven Hund mit 10 kg. Die App passt sie an Gewicht, Aktivität und Kastration an. Für Welpen rechnet sie nicht um.</span></div>
    <div class="info"><span class="etikett">Kontakt</span><span><a href="mailto:${esc(KONTAKT_EMAIL)}">${esc(KONTAKT_EMAIL)}</a></span></div>
    <p class="fuss"><a href="impressum.html">Impressum</a> · <a href="datenschutz.html">Datenschutz</a></p>
  </main>`;
}

// ---------------------------------------------------------------------
// Wissen (Küchenpraxis, Mineralstoffe, Mineralfutter)
// ---------------------------------------------------------------------
const liste = (xs) => `<ul class="w-liste">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const wZeile = (href, links, titel, text) => `<a class="w-zeile" href="${href}">${links}<span class="txt"><span class="titel">${esc(titel)}</span>${text ? `<span class="meta">${esc(text)}</span>` : ''}</span>${I.weiter}</a>`;
const symbol = (m, gross) => `<span class="w-symbol${gross ? ' gross' : ''}" aria-hidden="true">${esc(m.sym)}</span>`;

function seiteWissen() {
  const menge = MINERALE.filter((m) => m.art.startsWith('Mengen'));
  const spuren = MINERALE.filter((m) => !m.art.startsWith('Mengen'));
  return `${demoBand()}<main class="seite mit-nav">
    <div style="display:flex;flex-direction:column;gap:6px"><span class="zier leise" style="font-size:13px">Wissen aus dem Buch</span>
      <h1>Gut zu wissen</h1>
      <p class="leise">Was in den Napf gehört, warum, und worauf Sie in der Küche achten sollten.</p></div>
    <section class="w-gruppe"><h2>Küche und Zusätze</h2>
      ${wZeile('#/wissen/kueche', `<span class="w-symbol" aria-hidden="true">${I.pfote('#fff', 22)}</span>`, KUECHE.titel, 'Eierschalenpulver selbst machen, Hygiene, BARF')}
      ${wZeile('#/wissen/mineralfutter', `<span class="w-symbol" aria-hidden="true">+</span>`, MINERALFUTTER.titel, 'Wann Sie es brauchen und worauf Sie achten')}
    </section>
    <section class="w-gruppe"><h2>Mengenelemente</h2>
      <p class="klein leise">Braucht Ihr Hund in größeren Mengen.</p>
      ${menge.map((m) => wZeile('#/wissen/' + m.id, symbol(m), m.name, m.kurz)).join('')}
    </section>
    <section class="w-gruppe"><h2>Spurenelemente</h2>
      <p class="klein leise">Nur in winzigen Spuren nötig, trotzdem geht ohne sie nichts.</p>
      ${spuren.map((m) => wZeile('#/wissen/' + m.id, symbol(m), m.name, m.kurz)).join('')}
    </section>
    <p class="fuss">Diese Seiten ersetzen keine Untersuchung beim Tierarzt.</p>
  </main>${nav('wissen')}`;
}

function rezeptTipp(m) {
  const n = (t) => t.toLowerCase().replace(/[^a-zäöüß]/g, '');
  const r = S.rezepte.find((x) => n(x.titel) === n(m.rezept)) || S.rezepte.find((x) => n(x.titel).includes(n(m.rezept)));
  const karte = (x, aus, zeile) => `<a class="rezeptkarte ${aus ? 'aus' : ''}" href="#/rezept/${esc(x.id)}">${foto(x.id, 'Foto')}<div class="txt"><span class="kat">${KAT[x.kat]}</span><span class="titel">${esc(x.titel)}</span>${zeile ? `<span class="meta">${esc(zeile)}</span>` : ''}</div></a>`;
  const passt = (x) => R.anpassen(x, S.profil.allergien).geeignet;
  let inhalt;
  if (r && passt(r)) inhalt = karte(r, false, 'Rezept aus dem Buch');
  else {
    // Ersatz: ein anderes Rezept mit einer passenden Zutat, das der Hund verträgt
    const phase = { welpe: ['welpe', 'snack'], senior: ['senior', 'alltag', 'barf', 'allergie', 'snack'] }[S.profil.phase] || ['alltag', 'barf', 'allergie', 'snack'];
    const ersatz = S.rezepte.filter((x) => x !== r && phase.includes(x.kat) && x.zut.some((z) => m.alt && m.alt.test(z.name)) && passt(x))
      .sort((x, y) => phase.indexOf(x.kat) - phase.indexOf(y.kat))[0];
    const grund = r ? [...new Set(R.anpassen(r, S.profil.allergien).gruende.map((g) => (/\(([^)]*)\)$/.exec(g) || [, g])[1]))].join(', ') : '';
    inhalt = (r ? `<p class="klein leise">Das Rezept aus dem Buch, „${esc(r.titel)}“, passt nicht zu ${esc(hundKurz())}${grund ? ` (enthält ${esc(grund)})` : ''}.</p>` : '')
      + (ersatz ? `<p class="klein" style="font-weight:600">Stattdessen für ${esc(hundKurz())}:</p>${karte(ersatz, false, '')}`
        : `<div class="hinweis">${I.achtung}<span>Wegen ${esc(hundKurz())}s Unverträglichkeiten gibt es hier leider keinen passenden Rezept-Tipp.</span></div>`);
  }
  return `<section style="display:flex;flex-direction:column;gap:10px"><h2>Rezept-Tipp</h2>${inhalt}</section>`;
}

// Feine Linien-Symbole für den Bereich „Wo es drinsteckt“
const svgW = (inhalt, gr = 20) => `<svg width="${gr}" height="${gr}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
const W = {
  fleisch: svgW('<path d="M15.5 4.5c3 1.2 4.6 4.6 3.4 7.6-1.4 3.6-5.6 6.3-9.6 6.1-2.6-.1-4.8-1.8-4.8-4.4 0-2 1.3-3.3 2.9-4.1 1.5-.8 2.3-1.9 2.9-3.4.9-2 3.2-2.7 5.2-1.8z"/><circle cx="14" cy="10" r="2.2"/>'),
  fisch: svgW('<path d="M3 12c3-4.5 8.5-6 13-3.5L21 6v12l-5-2.5C11.5 18 6 16.5 3 12z"/><circle cx="7.5" cy="11" r=".6" fill="currentColor"/>'),
  ei: svgW('<path d="M12 3c-3.5 0-6.5 5.5-6.5 10a6.5 6.5 0 0013 0C18.5 8.5 15.5 3 12 3z"/>'),
  getreide: svgW('<path d="M12 21V8"/><path d="M12 8c-2-1-3-3-3-5 2 .5 3 2.3 3 5zM12 8c2-1 3-3 3-5-2 .5-3 2.3-3 5z"/><path d="M12 13c-2.5-.5-4-2.3-4-4.5 2.3.3 4 2 4 4.5zM12 13c2.5-.5 4-2.3 4-4.5-2.3.3-4 2-4 4.5z"/><path d="M12 18c-2.5-.5-4-2.3-4-4.5 2.3.3 4 2 4 4.5zM12 18c2.5-.5 4-2.3 4-4.5-2.3.3-4 2-4 4.5z"/>'),
  milch: svgW('<path d="M8 3h8M9 3v3l-2 3v12h10V9l-2-3V3"/><path d="M7 13h10"/>'),
  pflanze: svgW('<path d="M5 19c0-8 6-13 14-14-1 8-6 14-14 14z"/><path d="M5 19l8-8"/>'),
  knochen: svgW('<path d="M7.5 9.5l7 7M6 11a2.5 2.5 0 11-1.8-4.2A2.5 2.5 0 118.5 5l.5.5M18 13a2.5 2.5 0 111.8 4.2 2.5 2.5 0 11-4.3 1.8l-.5-.5"/>'),
  punkt: svgW('<circle cx="12" cy="12" r="4"/>'),
  buch: svgW('<path d="M5 4h11a2 2 0 012 2v14H7a2 2 0 01-2-2V4z"/><path d="M5 18a2 2 0 012-2h11"/><path d="M9 8h5M9 11h5"/>', 24),
  lampe: svgW('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>', 22),
  runter: svgW('<path d="M12 5v14M6 13l6 6 6-6"/>', 18),
  glas: svgW('<path d="M8 3h8v3H8z"/><path d="M7 6h10l1 3v10a2 2 0 01-2 2H8a2 2 0 01-2-2V9z"/><path d="M6 13h12"/><path d="M10 17.5c0-1.3.9-2.5 2-2.5s2 1.2 2 2.5"/>', 26),
  spray: svgW('<path d="M9 9h6v12H9z"/><path d="M10 9V6h4v3"/><path d="M14 6h3l1 2"/><path d="M4 17h4v4H4z" /><path d="M3 4l1 1M6 3v1.5M3 7.5h1.5"/>', 26),
  haken: svgW('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 22),
  hoch: svgW('<path d="M12 19V5M6 11l6-6 6 6"/>', 18),
};
function quellenSymbol(q) {
  const t = q.toLowerCase();
  if (/fisch|lachs|hering|sardin|seefisch|algen/.test(t)) return W.fisch;
  if (/knochen/.test(t)) return W.knochen;
  if (/(^|\W)ei(er|gelb)?(\W|$)|eigelb|eierschal/.test(t)) return W.ei;
  if (/fleisch|innerei|leber|herz|milz|niere|pansen|rind|lamm|pferd|wild|geflügel|pute|huhn/.test(t)) return W.fleisch;
  if (/getreide|hirse|hafer|reis|dinkel|weizen|quinoa|vollkorn/.test(t)) return W.getreide;
  if (/quark|joghurt|käse|milch/.test(t)) return W.milch;
  if (/gemüse|spinat|banane|kartoffel|obst|kürbis|möhre|samen|nüss|öl|blatt|kräuter/.test(t)) return W.pflanze;
  return W.punkt;
}

function wissenKopf(oben, titel, rechts = '') {
  return `<div class="kopfzeile"><a class="rund" href="#/wissen" aria-label="Zurück zu Gut zu wissen">${I.zurueck}</a></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px">
      <div style="display:flex;flex-direction:column;gap:6px"><span class="zier" style="font-size:12px;color:var(--gruen)">${esc(oben)}</span><h1>${esc(titel)}</h1></div>${rechts}</div>`;
}

function seiteWissenDetail(id) {
  if (id === 'kueche') {
    const k = KUECHE;
    return `<main class="seite mit-nav">${wissenKopf('Küchenpraxis', k.titel)}
      <p class="w-intro">${esc(k.intro)}</p>
      <section class="karte k-karte">
        <div class="k-kopf"><span class="k-kachel">${W.glas}</span><h2>Eierschalenpulver selbst machen</h2><span class="k-marke">10 Min. · Mehrere Monate haltbar</span></div>
        <div class="k-schritte">${k.eierschale.map((t, i) => `<div class="schritt"><span class="nr">${i + 1}</span><p>${esc(t)}</p></div>`).join('')}</div>
        <a class="k-link" href="#/wissen/kalzium">Warum Kalzium so wichtig ist ›</a></section>
      <section class="k-hygiene">
        <div class="karte k-karte">
          <div class="k-kopf"><span class="k-kachel">${W.spray}</span><h2>Hygiene in der Hundeküche</h2></div>
          <ul class="k-check">${k.hygiene.map((t) => `<li>${W.haken}<span>${esc(t)}</span></li>`).join('')}</ul>
        </div>
        <div class="k-barf"><span class="etikett">Zusätzlich bei BARF</span>
          <ul>${k.barf.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      </section>
    </main>${nav('wissen')}`;
  }
  if (id === 'mineralfutter') {
    const f = MINERALFUTTER;
    return `<main class="seite mit-nav">${wissenKopf('Zusätze', f.titel)}
      <p class="w-intro">${esc(f.intro)}</p>
      <section class="karte"><h2>Wann Sie ein Mineralfutter brauchen</h2>${liste(f.wann)}</section>
      <section class="karte"><h2>Worauf Sie beim Kauf achten</h2>${liste(f.kauf)}</section>
      <section class="karte"><h2>Weniger ist mehr</h2><p>${esc(f.weniger)}</p></section>
      <div class="info"><span class="etikett">Unser Rat</span><span>${esc(f.rat)}</span></div>
    </main>${nav('wissen')}`;
  }
  const i = MINERALE.findIndex((x) => x.id === id);
  const m = MINERALE[i];
  if (!m) return seiteWissen();
  const bild = m.id === 'natrium-kalium' ? 'natrium' : m.id;
  const nachbar = (j) => MINERALE[(j + MINERALE.length) % MINERALE.length];
  return `<main class="seite mit-nav">${wissenKopf('Mineralstoffe · ' + m.art, m.name, symbol(m, true))}
    <p class="w-intro">${esc(m.intro)}</p>
    <div class="w-bild"><img src="bilder/mineral-${bild}.jpg" alt="" onerror="this.parentNode.remove()"></div>
    <section class="karte"><h2>Wofür braucht ${esc(hundKurz())} ${esc(m.name)}?</h2>${liste(m.wofuer)}</section>
    <section class="w-bento">
      <div class="w-bento-inhalt">
        <h2>Wo es drinsteckt</h2>
        <div class="w-chips">${m.quellen.map((q) => `<span>${quellenSymbol(q)}${esc(q)}</span>`).join('')}</div>
        <div class="w-buch">${W.buch}<p><strong>In diesem Buch:</strong> ${esc(m.buch)}</p></div>
        <div class="w-zwei">
          <div class="w-box wenig"><span class="etikett">Bei zu wenig ${W.runter}</span><p>${esc(m.wenig)}</p></div>
          <div class="w-box viel"><span class="etikett">Bei zu viel ${W.hoch}</span><p>${esc(m.viel)}</p></div>
        </div>
      </div>
      <div class="w-tipp"><span class="w-lampe">${W.lampe}</span><p><strong>Gut zu wissen:</strong> ${esc(m.tipp)}</p></div>
    </section>
    ${rezeptTipp(m)}
    <div class="w-blaettern">
      <a href="#/wissen/${nachbar(i - 1).id}">‹ ${esc(nachbar(i - 1).name)}</a>
      <a href="#/wissen/${nachbar(i + 1).id}">${esc(nachbar(i + 1).name)} ›</a>
    </div>
    <p class="fuss">Ersetzt keine Untersuchung beim Tierarzt.</p>
  </main>${nav('wissen')}`;
}

const laden = (t = 'Einen Moment …') => `<div class="laden">${t}</div>`;

// ---------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------
const OFFEN = ['#/hilfe', '#/start', '#/anmelden', '#/gesendet', '#/installieren'];
function render() {
  const h = location.hash || '#/rezepte';
  if (!S.bereit) { $app.innerHTML = laden(); return; }
  if (!S.nutzer && !OFFEN.some((o) => h.startsWith(o))) {
    if (h.startsWith('#/rezept/')) D.LS.set('ziel', h);
    if (S.brauchtEmail) { $app.innerHTML = seiteEmailBestaetigen(); return; }
    location.replace('#/start'); return;
  }
  if (S.nutzer && !S.frei && !OFFEN.some((o) => h.startsWith(o))) {
    $app.innerHTML = S.freiStatus ? seiteFreischaltFehler() : laden('Ihr Buch wird freigeschaltet …'); return;
  }
  if (S.nutzer && S.frei && !S.profil.name && !h.startsWith('#/profil') && !OFFEN.some((o) => h.startsWith(o))) {
    if (h.startsWith('#/rezept/')) D.LS.set('ziel', h);
    location.replace('#/profil'); return;
  }
  if (S.nutzer && S.frei && (h.startsWith('#/start') || h.startsWith('#/anmelden'))) { location.replace('#/rezepte'); return; }
  let html;
  if (h.startsWith('#/start')) html = seiteStart();
  else if (h.startsWith('#/anmelden')) html = seiteStart({ nurEmail: true });
  else if (h.startsWith('#/gesendet')) html = seiteLinkGesendet();
  else if (h.startsWith('#/profil')) html = seiteProfil();
  else if (h.startsWith('#/rezept/')) {
    const [id, q] = decodeURIComponent(h.slice(9)).split('?');
    const n = +(new URLSearchParams(q || '').get('tage') || 0);
    const r = S.rezepte.find((x) => x.id === id);
    if (r && n) { const st = rechnerFuer(r); st.tage = n; st.gewicht = R.istWelpenModus(r, S.profil) ? st.gewicht : S.profil.gewicht; }
    html = seiteRezept(id);
  }
  else if (h.startsWith('#/einkauf')) html = seiteEinkauf();
  else if (h.startsWith('#/plan/waehlen/')) html = seitePlanWahl(h.slice(15));
  else if (h.startsWith('#/plan')) html = seitePlan();
  else if (h.startsWith('#/installieren')) html = seiteInstallieren();
  else if (h.startsWith('#/hilfe')) html = seiteHilfe();
  else if (h.startsWith('#/wissen/')) html = seiteWissenDetail(h.slice(9));
  else if (h.startsWith('#/wissen')) html = seiteWissen();
  else html = seiteRezepte();
  $app.innerHTML = html;
  const gross = $app.querySelector('img[data-gross]');
  if (gross) D.fotoLaden(gross.dataset.gross).then((url) => { if (url && gross.isConnected) gross.src = url; });
}
let letzteRoute = '';
window.addEventListener('hashchange', () => {
  const neu = location.hash.split('/')[1];
  if (neu !== 'profil') { S.entwurf = null; S.zutatSuche = ''; }
  S.planOffen = false;
  if (!location.hash.startsWith('#/plan/waehlen/')) S.planWahl = null;
  const tt = document.querySelector('.toast'); if (tt && Date.now() - +tt.dataset.zeit > 800) tt.remove();
  render();
  if (letzteRoute !== location.hash) window.scrollTo(0, 0);
  letzteRoute = location.hash;
});

// ---------------------------------------------------------------------
// Aktionen
// ---------------------------------------------------------------------
function schrittGewicht(g, d) {
  const step = (d < 0 ? g <= 10 : g < 10) ? 0.5 : 1;
  const n = Math.round((g + d * step) * 2) / 2;
  return Math.min(90, Math.max(1, n));
}

function aufListe(r) {
  const a = R.anpassen(r, S.profil.allergien);
  const st = rechnerFuer(r);
  const f = R.faktor(r, S.profil, st.gewicht, st.tage);
  for (const z of a.zut) {
    const p = R.einkaufsPosten(z, f);
    if (!p) continue;
    let da = S.einkauf.items.find((x) => x.key === p.key);
    if (!da) { da = { ...p, menge: 0, quellen: [] }; S.einkauf.items.push(da); }
    da.menge += p.menge;
    da.erledigt = false;
    if (!da.quellen.includes(r.titel)) da.quellen.push(r.titel);
  }
  D.speichern({ einkauf: S.einkauf });
  const was = r.art === 'snack' ? '' : st.tage > 1 ? ` für ${st.tage} Tage` : ' für 1 Tag';
  toast(`Zutaten${was} stehen auf der Einkaufsliste.`);
  render();
}

document.addEventListener('click', async (e) => {
  const zutatEl = e.target.closest('.zutat');
  if (zutatEl) {
    zutatEl.classList.toggle('abgehakt');
    return;
  }
  const el = e.target.closest('[data-aktion]');
  if (!el) return;
  const ak = el.dataset.aktion;
  const p = S.entwurf;
  if (ak === 'wahl') {
    const v = el.dataset.wert === 'true' ? true : el.dataset.wert === 'false' ? false : el.dataset.wert;
    p[el.dataset.feld] = v; render();
  } else if (ak === 'allergie') {
    const v = el.dataset.wert;
    const fische = R.ALLERGIEN.filter((a) => a.gruppe === 'fisch' && a.id !== 'fisch').map((a) => a.id);
    if (v === 'fisch') {
      // „Alle Fischsorten“ an: einzelne Sorten sind damit abgedeckt. Aus: alle Fisch-Auswahlen weg.
      const an = p.allergien.includes('fisch');
      p.allergien = p.allergien.filter((x) => x !== 'fisch' && !fische.includes(x));
      if (!an) p.allergien.push('fisch');
    } else if (fische.includes(v) && p.allergien.includes('fisch')) {
      // Bei „Alle Fischsorten“ eine Sorte abwählen: alle anderen Sorten bleiben ausgewählt
      p.allergien = [...p.allergien.filter((x) => x !== 'fisch'), ...fische.filter((x) => x !== v)];
    } else {
      p.allergien = p.allergien.includes(v) ? p.allergien.filter((x) => x !== v) : [...p.allergien, v];
    }
    render();
  } else if (ak === 'mangel') {
    const v = el.dataset.wert; const m = p.mangel || [];
    p.mangel = m.includes(v) ? m.filter((x) => x !== v) : [...m, v]; render();
  } else if (ak === 'zutatWahl') {
    const v = 'z:' + el.dataset.wert;
    if (!p.allergien.includes(v)) p.allergien = [...p.allergien, v];
    S.zutatSuche = ''; render();
    document.getElementById('zutatSuche')?.focus();
  } else if (ak === 'pgewicht') {
    p.gewicht = schrittGewicht(p.gewicht, +el.dataset.d); render();
  } else if (ak === 'profilSpeichern') {
    p.name = p.name.trim();
    if (!p.name) { document.getElementById('profilFehler').textContent = 'Bitte geben Sie den Namen Ihres Hundes ein.'; document.getElementById('pname').focus(); return; }
    S.profil = structuredClone(p); S.entwurf = null; S.rechner = {};
    D.speichern({ profil: S.profil });
    const ziel = D.LS.get('ziel'); D.LS.del('ziel');
    toast('Gespeichert.');
    gehe(ziel || '#/rezepte');
  } else if (ak === 'filter') {
    S.filter = el.dataset.wert; render();
  } else if (ak === 'zeigeAus') {
    S.zeigeAus = !S.zeigeAus; render();
  } else if (ak === 'rgewicht') {
    const st = S.rechner[el.dataset.id]; st.gewicht = schrittGewicht(st.gewicht, +el.dataset.d); render();
  } else if (ak === 'tage') {
    S.rechner[el.dataset.id].tage = +el.dataset.wert; render();
  } else if (ak === 'aufListe') {
    aufListe(S.rezepte.find((x) => x.id === el.dataset.id));
  } else if (ak === 'abhaken') {
    const it = S.einkauf.items.find((x) => x.key === el.dataset.key); it.erledigt = !it.erledigt;
    D.speichern({ einkauf: S.einkauf }); render();
  } else if (ak === 'daheim') {
    const k = el.dataset.key; const v = S.einkauf.vorrat;
    S.einkauf.vorrat = v.includes(k) ? v.filter((x) => x !== k) : [...v, k];
    D.speichern({ einkauf: S.einkauf }); render();
  } else if (ak === 'erledigteWeg') {
    S.einkauf.items = S.einkauf.items.filter((x) => !x.erledigt || S.einkauf.vorrat.includes(x.key));
    D.speichern({ einkauf: S.einkauf }); render();
  } else if (ak === 'listeLeeren') {
    if (!confirm('Die ganze Einkaufsliste leeren?')) return;
    S.einkauf.items = []; S.einkauf.gekauft = []; D.speichern({ einkauf: S.einkauf }); render();
  } else if (ak === 'installieren') {
    S.installEvent.prompt();
    const r = await S.installEvent.userChoice; S.installEvent = null;
    if (r.outcome === 'accepted') toast('Das Kochbuch ist jetzt auf Ihrem Startbildschirm.');
    render();
  } else if (ak === 'planWoche') {
    S.planWoche = Math.max(-1, Math.min(4, S.planWoche + +el.dataset.d)); render();
  } else if (ak === 'planWeg') {
    delete S.einkauf.plan[el.dataset.tag]; planSpeichern(); render();
  } else if (ak === 'planSetzen') {
    S.planWahl = { tag: el.dataset.tag, id: el.dataset.id }; render(); window.scrollTo(0, 0);
  } else if (ak === 'planWahlZurueck') {
    S.planWahl = null; render();
  } else if (ak === 'planTage') {
    const n = +el.dataset.n; planEintragen(el.dataset.tag, el.dataset.id, n); S.planWahl = null;
    toast(`Eingetragen: ${zeitraum(el.dataset.tag, n)}`); gehe('#/plan');
  } else if (ak === 'planAb') {
    const n = +el.dataset.n; const ersetzt = planEintragen(el.dataset.tag, el.dataset.id, n); S.planOffen = false;
    toast(`Im Wochenplan: ${zeitraum(el.dataset.tag, n)}${ersetzt.length ? ` (ersetzt ${ersetzt.map((x) => TAGE_KURZ[x]).join(', ')})` : ''}`); render();
  } else if (ak === 'planEinkauf') {
    planWocheAufListe();
  } else if (ak === 'planOffen') {
    S.planOffen = !S.planOffen; render();
  } else if (ak === 'fotoWeg') {
    p.foto = ''; render();
  } else if (ak === 'pwVergessen') {
    const email = (document.getElementById('email')?.value || '').trim();
    const fehler = document.getElementById('startFehler');
    if (!/^\S+@\S+\.\S+$/.test(email)) { fehler.textContent = 'Bitte tragen Sie oben zuerst Ihre E-Mail-Adresse ein.'; return; }
    try { await D.passwortVergessen(email); }
    catch (err) { console.error(err); }
    fehler.textContent = '';
    toast('Falls es ein Konto mit dieser Adresse gibt, haben wir eine E-Mail zum Zurücksetzen geschickt. Bitte auch im Spam-Ordner nachsehen.');
  } else if (ak === 'installSpaeter') {
    D.LS.set('install_spaeter', Date.now()); gehe('#/rezepte');
  } else if (ak === 'abmelden') {
    await D.abmelden(); S.nutzer = null; S.frei = false; S.freiStatus = null; S.profil = { ...PROFIL_LEER }; S.einkauf = { items: [], vorrat: [], plan: {}, gekauft: [] };
    gehe('#/start');
  } else if (ak === 'kontoLoeschen') {
    if (!confirm('Alle Ihre Daten (Hundeprofil, Einkaufsliste, Konto) werden gelöscht. Ihr Buch-Code kann danach nicht mehr verwendet werden. Fortfahren?')) return;
    try { await D.kontoLoeschen(); toast('Ihre Daten wurden gelöscht.'); location.hash = '#/start'; location.reload(); }
    catch (err) { toast(err.message === 'neu_anmelden' ? 'Bitte melden Sie sich ab und wieder an, dann noch einmal löschen.' : 'Das hat nicht geklappt.'); }
  }
});

async function fotoVerkleinern(datei, groesse = 400) {
  const url = URL.createObjectURL(datei);
  try {
    const img = await new Promise((ok, fehler) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fehler; i.src = url; });
    const seite = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = c.height = groesse;
    c.getContext('2d').drawImage(img, (img.naturalWidth - seite) / 2, (img.naturalHeight - seite) / 2, seite, seite, 0, 0, groesse, groesse);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

document.addEventListener('change', async (e) => {
  if (e.target.id === 'fotoWahl' && e.target.files[0] && S.entwurf) {
    try { S.entwurf.foto = await fotoVerkleinern(e.target.files[0]); render(); toast('Foto übernommen. Bitte unten auf Speichern tippen.'); }
    catch { toast('Dieses Foto konnte nicht geöffnet werden. Bitte ein anderes wählen.'); }
    return;
  }
  if (e.target.id === 'pwZeigen') document.getElementById('passwort').type = e.target.checked ? 'text' : 'password';
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'suche') {
    S.suche = t.value;
    const tmp = document.createElement('div'); tmp.innerHTML = seiteRezepte();
    document.getElementById('trefferliste').replaceWith(tmp.querySelector('#trefferliste'));
    const alt = document.querySelector('.filterinfo'); const neu = tmp.querySelector('.filterinfo');
    if (alt && neu) alt.replaceWith(neu); else if (alt) alt.remove();
  } else if (t.id === 'zutatSuche' && S.entwurf) {
    S.zutatSuche = t.value;
    document.getElementById('zutatTreffer').innerHTML = zutatTreffer(S.entwurf);
  } else if (t.dataset.feld && S.entwurf) {
    S.entwurf[t.dataset.feld] = t.value;
  } else if (t.classList.contains('code-eingabe')) {
    const pos = t.value.length; t.value = D.codeAnzeige(t.value); if (pos === t.value.length) t.setSelectionRange(pos, pos);
  }
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const knopf = f.querySelector('button[type=submit]');
  if (f.id === 'startForm') {
    const fehler = document.getElementById('startFehler');
    const code = f.code ? f.code.value : null;
    const email = f.email.value.trim();
    const pw = f.passwort.value;
    fehler.textContent = '';
    if (code !== null && !D.codeGueltigesFormat(code)) { fehler.textContent = 'Der Code hat 10 Zeichen, zum Beispiel K7F4M-29XQA. Bitte prüfen Sie die Eingabe.'; return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { fehler.textContent = 'Bitte prüfen Sie die E-Mail-Adresse.'; return; }
    if (code !== null && pw.length < 8) { fehler.textContent = 'Das Passwort braucht mindestens 8 Zeichen.'; return; }
    if (!pw) { fehler.textContent = 'Bitte geben Sie Ihr Passwort ein.'; return; }
    const text = knopf.textContent;
    knopf.disabled = true; knopf.textContent = 'Einen Moment …';
    try {
      if (code !== null) {
        const pr = await D.codePruefen(code);
        if (!pr.ok) {
          fehler.textContent = { unbekannt: 'Diesen Code kennen wir nicht. Bitte prüfen Sie die Schreibweise.', gesperrt: 'Dieser Code ist gesperrt. Bitte schreiben Sie uns.', netz: 'Keine Verbindung. Bitte prüfen Sie Ihr Internet.' }[pr.grund] || 'Bitte prüfen Sie den Code.';
          return;
        }
      }
      const r = code !== null ? await D.registrieren(email, pw, code) : await D.anmelden(email, pw);
      if (r.fehler) { fehler.textContent = r.fehler; return; }
      if (r.demo) await nachAnmeldung();
    } catch (err) {
      fehler.textContent = 'Das hat nicht geklappt. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.';
      console.error(err);
    } finally { knopf.disabled = false; knopf.textContent = text; }
  } else if (f.id === 'linkForm' || f.id === 'bestForm') {
    const link = f.id === 'linkForm' ? document.getElementById('linkFeld').value.trim() : location.href;
    const email = f.id === 'bestForm' ? document.getElementById('bestEmail').value.trim() : D.gespeicherteEmail();
    const fehler = document.getElementById(f.id === 'linkForm' ? 'linkFehler' : 'bestFehler');
    if (!D.istAnmeldeLink(link)) { fehler.textContent = 'Das ist kein gültiger Anmelde-Link.'; return; }
    knopf.disabled = true;
    try { await D.anmeldenMitLink(email, link); S.brauchtEmail = false; history.replaceState(null, '', location.pathname + '#/rezepte'); }
    catch (err) { fehler.textContent = 'Der Link ist abgelaufen oder gehört zu einer anderen E-Mail-Adresse. Bitte fordern Sie einen neuen an.'; knopf.disabled = false; }
  } else if (f.id === 'codeNachForm') {
    const c = document.getElementById('code2').value;
    const fehler = document.getElementById('code2Fehler');
    if (!D.codeGueltigesFormat(c)) { fehler.textContent = 'Der Code hat 10 Zeichen. Bitte prüfen Sie die Eingabe.'; return; }
    D.LS.set('code_offen', D.codeNormal(c));
    S.freiStatus = null; render();
    await nachAnmeldung();
  }
});

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvent = e; if (location.hash.startsWith('#/installieren')) render(); });

// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------
function nutzerdatenUebernehmen(d) {
  if (d.profil) S.profil = { ...PROFIL_LEER, ...d.profil };
  if (d.einkauf) S.einkauf = { items: d.einkauf.items || [], vorrat: d.einkauf.vorrat || [], plan: d.einkauf.plan || {}, gekauft: d.einkauf.gekauft || [] };
}

async function nachAnmeldung() {
  S.nutzer = D.aktuellerNutzer();
  nutzerdatenUebernehmen(D.nutzerdatenAusCache());
  const st = await D.freischalten();
  S.frei = st === 'ok'; S.freiStatus = S.frei ? null : st;
  if (S.frei) {
    const [rz, nd] = await Promise.all([D.rezepteLaden(), D.nutzerdatenLaden()]);
    S.rezepte = rz; nutzerdatenUebernehmen(nd);
    D.vorschaubilderLaden().then((b) => { if (JSON.stringify(b) !== JSON.stringify(BILDER)) { BILDER = b; render(); } });
    D.aufAenderungenHoeren((d) => {
      nutzerdatenUebernehmen(d);
      if (!location.hash.startsWith('#/profil')) render();
    });
    const ziel = D.LS.get('ziel');
    if (ziel && S.profil.name) { D.LS.del('ziel'); location.hash = ziel; }
    else if (location.hash.startsWith('#/start') || location.hash.startsWith('#/anmelden') || location.hash.startsWith('#/gesendet') || !location.hash) location.hash = '#/rezepte';
  }
  render();
}

try {
  if (!sessionStorage.getItem('hk_gezaehlt')) { sessionStorage.setItem('hk_gezaehlt', '1'); D.LS.set('besuche', D.LS.get('besuche', 0) + 1); }
} catch {}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

render();
let ersterAufruf = true;
D.starten(async (u) => {
  const war = ersterAufruf; ersterAufruf = false;
  if (war && !u && D.modus === 'firebase' && D.istAnmeldeLink()) {
    const email = D.gespeicherteEmail();
    S.bereit = true;
    if (!email) { S.brauchtEmail = true; render(); return; }
    try { await D.anmeldenMitLink(email); history.replaceState(null, '', location.pathname + '#/rezepte'); return; }
    catch { S.brauchtEmail = true; render(); return; }
  }
  S.bereit = true;
  if (u) await nachAnmeldung();
  else { S.nutzer = null; S.frei = false; render(); }
}).catch((e) => { console.error(e); S.bereit = true; $app.innerHTML = `<main class="seite"><h1>Keine Verbindung</h1><p>Das Kochbuch konnte nicht geladen werden. Bitte prüfen Sie Ihr Internet und laden Sie die Seite neu.</p><button class="knopf" onclick="location.reload()">Neu laden</button></main>`; });
