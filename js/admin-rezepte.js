// Rezept-Editor (Dashboard): Liste | Formular | Live-Vorschau im Handy-Rahmen.
// Alle Rezepte liegen in Firestore im Dokument inhalte/rezepte.
import * as R from './rechnen.js';

const KAPITEL = [['alltag', 'Alltag (gekocht)'], ['barf', 'BARF'], ['allergie', 'Allergiker'], ['senior', 'Senioren'], ['welpe', 'Welpen'], ['snack', 'Leckerlis']];
const KAT_KURZ = { alltag: 'Alltag', barf: 'BARF', allergie: 'Allergiker', senior: 'Senioren', welpe: 'Welpen', snack: 'Leckerli' };
const ARTEN = [['gekocht', 'Gekocht'], ['barf', 'BARF (roh)'], ['snack', 'Leckerli / Snack']];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STOP = ['mit', 'und', 'fuer'];

async function bildLaden(datei) {
  const url = URL.createObjectURL(datei);
  try { return await new Promise((ok, fehler) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fehler; i.src = url; }); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
// Großes Foto: längste Seite max. 1400 px, Datei klein genug für Firestore (< 1 MB)
function grossBild(img) {
  let max = 1400, q = 0.82, url = '';
  for (let i = 0; i < 8; i++) {
    const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    url = c.toDataURL('image/jpeg', q);
    if (url.length < 850000) return url;
    if (q > 0.6) q -= 0.1; else max -= 200;
  }
  return url;
}
// Kleines quadratisches Vorschaubild für die Rezeptliste
function kleinBild(img, groesse = 160) {
  const seite = Math.min(img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas'); c.width = c.height = groesse;
  c.getContext('2d').drawImage(img, (img.naturalWidth - seite) / 2, (img.naturalHeight - seite) / 2, seite, seite, 0, 0, groesse, groesse);
  return c.toDataURL('image/jpeg', 0.7);
}

export function kurzname(titel, vorhandene) {
  const s = titel.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const w = s.split(/[^a-z0-9]+/).filter((x) => x && !STOP.includes(x)).slice(0, 4);
  let id = w.join('-') || 'rezept'; let n = 2; const basis = id;
  while (vorhandene.includes(id)) id = `${basis}-${n++}`;
  return id;
}

// Gibt eine Funktion zurück: darf die Ansicht verlassen werden? (fragt bei ungespeicherten Änderungen)
export function rezeptEditor(h, fb, db, meldung) {
  const ref = fb.doc(db, 'inhalte', 'rezepte');
  const refBilder = fb.doc(db, 'inhalte', 'vorschaubilder');
  let bilder = {};         // id -> kleines Vorschaubild
  let gross = null;        // großes Foto des gewählten Rezepts
  let daten = null;        // { stand, rezepte }
  let suche = '';
  let r = null;            // bearbeitete Kopie
  let istNeu = false;
  let geaendert = false;

  h.innerHTML = `<div class="a-kopf"><div><h1>Rezepte</h1><p>Links auswählen, in der Mitte bearbeiten, rechts sehen Sie live, wie es in der App aussieht.</p></div>
      <div style="display:flex;gap:10px"><button class="a-knopf" data-ak="neu">+ Neues Rezept</button></div></div>
    <div class="r-grid"><aside class="r-liste" id="rListe"><p class="leise" style="padding:14px">Lädt …</p></aside>
      <section class="r-form" id="rForm"></section>
      <aside class="r-vorschau"><span class="lbl">Vorschau · 10-kg-Hund</span><div class="telefon" id="rVorschau"></div></aside></div>
    <div class="r-leiste" id="rLeiste" hidden><span class="status" id="rStatus"></span>
      <button class="a-knopf leise" data-ak="verwerfen">Verwerfen</button>
      <button class="a-knopf" data-ak="speichern">Speichern</button></div>`;
  const $ = (id) => h.querySelector('#' + id);

  // ---------------------------------------------------------------- Laden / Speichern
  (async () => {
    try {
      const [s, sb] = await Promise.all([fb.getDoc(ref), fb.getDoc(refBilder).catch(() => null)]);
      bilder = sb && sb.exists() ? (sb.data().bilder || {}) : {};
      daten = s.exists() ? s.data() : { rezepte: [] };
      daten.rezepte = daten.rezepte || [];
      const ziel = location.hash.split('/')[1];
      if (ziel === 'neu') neu();
      else if (ziel && daten.rezepte.some((x) => x.id === ziel)) waehlen(ziel);
      else if (daten.rezepte.length) waehlen(daten.rezepte[0].id);
      else neu();
    } catch (e) { $('rListe').innerHTML = `<p class="fehler" style="padding:14px">Laden nicht möglich: ${esc(e.message)}</p>`; }
  })();

  async function speichernDB() {
    daten.stand = new Date().toISOString().slice(0, 10);
    await fb.setDoc(ref, { stand: daten.stand, rezepte: daten.rezepte, geaendert: fb.serverTimestamp() });
  }

  // ---------------------------------------------------------------- Liste
  function liste() {
    const q = suche.toLowerCase();
    const gr = KAPITEL.map(([k, label]) => {
      const rs = daten.rezepte.filter((x) => x.kat === k && (!q || x.titel.toLowerCase().includes(q) || x.zut.some((z) => z.name.toLowerCase().includes(q))));
      if (!rs.length) return '';
      return `<h3>${label} (${rs.length})</h3>${rs.map((x) => `<button class="eintrag ${r && !istNeu && r.id === x.id ? 'aktiv' : ''} ${x.versteckt ? 'aus' : ''}" data-ak="waehlen" data-id="${esc(x.id)}">${bilder[x.id] ? `<img class="mini" src="${bilder[x.id]}" alt="">` : ''}${esc(x.titel)}<small>${x.versteckt ? 'ausgeblendet · ' : ''}ca. ${Math.round(R.kcalSumme(x.zut))} kcal</small></button>`).join('')}`;
    }).join('');
    $('rListe').innerHTML = `<div class="kopf"><input class="a-in" id="rSuche" type="search" placeholder="Rezept oder Zutat suchen" value="${esc(suche)}">
        <span class="a-hinweis">${daten.rezepte.length} Rezepte · ${daten.rezepte.filter((x) => x.versteckt).length} ausgeblendet</span></div>
      <div class="inhalt">${istNeu ? '<button class="eintrag aktiv">Neues Rezept<small>noch nicht gespeichert</small></button>' : ''}${gr || '<p class="leise" style="padding:14px">Nichts gefunden.</p>'}</div>`;
    const f = $('rSuche');
    f.oninput = () => { suche = f.value; const p = f.selectionStart; liste(); const g = $('rSuche'); g.focus(); g.setSelectionRange(p, p); };
    h.querySelector('.r-liste .aktiv')?.scrollIntoView({ block: 'nearest' });
  }

  function fragen() { return !geaendert || confirm('Ungespeicherte Änderungen verwerfen?'); }
  function waehlen(id) {
    if (!fragen()) return;
    r = structuredClone(daten.rezepte.find((x) => x.id === id)); istNeu = false; geaendert = false; gross = null;
    history.replaceState(null, '', '#rezepte/' + id);
    liste(); formular(); vorschau(); leiste();
    if (r.bild) fb.getDoc(fb.doc(db, 'inhalte', 'foto-' + id)).then((d) => {
      if (r && r.id === id && d.exists()) { gross = d.data().bild; fotoKarte(); vorschau(); }
    }).catch(() => {});
  }
  function neu() {
    if (!fragen()) return;
    r = { id: '', kat: 'alltag', art: 'gekocht', titel: '', intro: '', merkmale: [], zut: [{ name: '', menge: 0, kcal100: 0 }], schritte: [''], halt: '', foto: '', stueck: null };
    istNeu = true; geaendert = false; gross = null;
    history.replaceState(null, '', '#rezepte/neu');
    liste(); formular(); vorschau(); leiste();
  }

  // ---------------------------------------------------------------- Formular
  function zutatZeile(z, i) {
    const al = R.allergeneVon(z.name || '').map((a) => R.ALLERGIEN.find((x) => x.id === a).label);
    return `<tr data-i="${i}">
      <td style="min-width:140px"><input class="a-in" data-f="name" value="${esc(z.name)}" placeholder="z. B. Rindfleisch, mager"><span class="al">${al.length ? '⚠ ' + al.join(', ') : ''}</span></td>
      <td><input class="a-in" data-f="menge" type="number" step="0.5" min="0" value="${z.menge || ''}" style="width:72px"></td>
      <td><select class="a-in" data-f="einheit" style="width:60px"><option value="g">g</option><option value="ml" ${z.einheit === 'ml' ? 'selected' : ''}>ml</option></select></td>
      <td><input class="a-in" data-f="kcal100" type="number" step="1" min="0" value="${z.kcal100 || ''}" style="width:72px"></td>
      <td><input class="a-in" data-f="stueckG" type="number" step="1" min="0" value="${z.stueckG ?? ''}" placeholder="–" style="width:64px"></td>
      <td><input class="a-in" data-f="rohG" type="number" step="1" min="0" value="${z.rohG ?? ''}" placeholder="–" style="width:64px"></td>
      <td style="white-space:nowrap"><button class="r-icon" data-ak="zHoch" data-i="${i}" title="nach oben" aria-label="Zutat nach oben">↑</button>
        <button class="r-icon" data-ak="zWeg" data-i="${i}" title="entfernen" aria-label="Zutat entfernen">✕</button></td></tr>`;
  }
  function schrittZeile(t, i) {
    return `<div class="r-schritt" data-s="${i}"><span class="nr">${i + 1}</span>
      <textarea class="a-in" data-sf="text" rows="2" placeholder="z. B. Reis ohne Salz weich kochen.">${esc(t)}</textarea>
      <span class="knoepfe"><button class="r-icon" data-ak="sHoch" data-i="${i}" title="nach oben" aria-label="Schritt nach oben">↑</button>
      <button class="r-icon" data-ak="sWeg" data-i="${i}" title="entfernen" aria-label="Schritt entfernen">✕</button></span></div>`;
  }
  function formular() {
    const url = `${location.origin}/r/${r.id || kurzname(r.titel || 'neu', daten.rezepte.map((x) => x.id))}`;
    const basis = r.art === 'snack' ? 'für die ganze Backmenge' : r.kat === 'welpe' ? 'Beispielration für einen ca. 5 kg schweren Welpen' : 'Tagesration für 10 kg, erwachsen, normal aktiv';
    $('rForm').innerHTML = `
      <section class="a-karte"><h2>${istNeu ? 'Neues Rezept' : 'Grunddaten'}</h2>
        <div class="a-feld"><label for="eTitel">Titel</label><input class="a-in" id="eTitel" value="${esc(r.titel)}" style="font-size:18px;min-height:48px"></div>
        <div class="a-zeile">
          <div class="a-feld"><label for="eKat">Kapitel</label><select class="a-in" id="eKat">${KAPITEL.map(([k, l]) => `<option value="${k}" ${r.kat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="a-feld"><label for="eArt">Art</label><select class="a-in" id="eArt">${ARTEN.map(([k, l]) => `<option value="${k}" ${r.art === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        </div>
        <div class="a-feld"><label for="eIntro">Einleitung</label><textarea class="a-in" id="eIntro" rows="2" placeholder="Ein, zwei Sätze, die Lust auf das Rezept machen.">${esc(r.intro)}</textarea></div>
        <div class="a-feld"><label for="eMerk">Merkmale</label><input class="a-in" id="eMerk" value="${esc((r.merkmale || []).join(', '))}" placeholder="getreidefrei, ohne Huhn, fettarm"><small>Mit Komma trennen. Erscheinen als kleine Schilder über dem Titel.</small></div>
      </section>

      <section class="a-karte" id="eFotoKarte"></section>

      <section class="a-karte"><h2>Zutaten</h2><p class="a-hinweis">Mengen als ${basis}. Die App rechnet sie für jeden Hund um.</p>
        <div style="overflow-x:auto"><table class="r-zut" id="eZut" style="width:100%">
          <tr><th>Zutat</th><th>Menge</th><th></th><th>kcal / 100 g</th><th title="Nur bei Stückzutaten wie Ei">g / Stück</th><th title="Nur bei gekochten Beilagen: Rohgewicht für die Einkaufsliste">roh g</th><th></th></tr>
          ${r.zut.map(zutatZeile).join('')}</table></div>
        <div class="a-zeile" style="justify-content:space-between;align-items:center">
          <button class="a-knopf hell" data-ak="zNeu">+ Zutat</button>
          <span class="a-hinweis" id="eKontrolle"></span></div>
        <p class="a-hinweis">„g / Stück“ nur bei Zutaten wie Ei (60). „roh g“ nur bei gekochten Beilagen (150 g gekochter Reis = 50 g roh). Menge leer = „nach Rationsberechnung“. ⚠ zeigt, welche Allergie die App bei dieser Zutat erkennt.</p>
      </section>

      <section class="a-karte"><h2>Zubereitung</h2>
        <div id="eSchritte" style="display:flex;flex-direction:column;gap:10px">${r.schritte.map(schrittZeile).join('')}</div>
        <button class="a-knopf hell" data-ak="sNeu" style="align-self:flex-start">+ Schritt</button>
      </section>

      <section class="a-karte"><h2>Details</h2>
        <div class="a-zeile">
          <div class="a-feld" style="flex:2"><label for="eHalt">Haltbarkeit</label><input class="a-in" id="eHalt" value="${esc(r.halt)}" placeholder="3 Tage im Kühlschrank, 3 Monate eingefroren"><small>Die Zahl der Tage im Kühlschrank nutzt der Wochenplan für den Einfrier-Hinweis.</small></div>
          ${r.art === 'snack' ? `<div class="a-feld"><label for="eStueck">Ergibt Stück</label><input class="a-in" id="eStueck" type="number" min="1" value="${r.stueck ?? ''}"></div>` : ''}
        </div>
        <div class="a-feld"><label for="eFoto">Foto-Idee</label><input class="a-in" id="eFoto" value="${esc(r.foto)}"><small>Wird angezeigt, solange es kein Foto gibt.</small></div>
        <div class="a-hinweis" style="background:#F6F3EE;padding:12px 14px">
          <strong>QR-Adresse:</strong> <code>${esc(url)}</code>${istNeu ? ' (wird beim ersten Speichern festgelegt)' : ''}<br>
          Die QR-Adresse bleibt immer gleich, auch wenn Sie den Titel ändern.</div>
        ${istNeu ? '' : `<div class="a-zeile"><button class="a-knopf hell" data-ak="${r.versteckt ? 'zeigen' : 'verstecken'}">${r.versteckt ? 'Wieder einblenden' : 'Für Kunden ausblenden'}</button>
          <span class="a-hinweis">${r.versteckt ? 'Dieses Rezept ist für Kunden ausgeblendet.' : 'Ausgeblendete Rezepte bleiben gespeichert und können jederzeit wieder eingeblendet werden.'}</span></div>`}
      </section>
      <p id="eFehler" class="fehler" role="alert"></p>`;
    kontrolle(); fotoKarte();
  }

  function bildFuer(id) { return gross || bilder[id] || (id ? `bilder/${id}.jpg` : ''); }
  function fotoKarte() {
    const k = $('eFotoKarte'); if (!k) return;
    if (istNeu) { k.innerHTML = `<h2>Foto</h2><p class="a-hinweis">Bitte das Rezept zuerst speichern, danach können Sie hier ein Foto hochladen.</p>`; return; }
    const src = bildFuer(r.id);
    k.innerHTML = `<h2>Foto</h2>
      <div class="r-foto">
        <div class="bild">${src ? `<img src="${esc(src)}" alt="" onerror="this.remove()">` : ''}<span>Noch kein Foto</span></div>
        <div style="display:flex;flex-direction:column;gap:10px;align-items:flex-start">
          <label class="a-knopf" style="cursor:pointer">${r.bild ? 'Anderes Foto wählen' : 'Foto hochladen'}<input type="file" id="eBildDatei" accept="image/*" hidden></label>
          ${r.bild ? '<button class="a-knopf leise" data-ak="bildWeg">Foto entfernen</button>' : ''}
          <p class="a-hinweis" id="eBildMsg">Querformat wirkt am besten. Das Foto wird automatisch verkleinert und ist sofort in der App zu sehen.</p>
        </div></div>`;
  }
  async function bildHochladen(datei) {
    if (geaendert) { alert('Bitte zuerst die Änderungen am Rezept speichern oder verwerfen.'); return; }
    const msg = $('eBildMsg'); msg.textContent = 'Foto wird vorbereitet und hochgeladen …';
    try {
      const img = await bildLaden(datei);
      const g = grossBild(img), k = kleinBild(img);
      const stand = Date.now();
      await fb.setDoc(fb.doc(db, 'inhalte', 'foto-' + r.id), { bild: g, stand });
      bilder[r.id] = k;
      await fb.setDoc(refBilder, { bilder, geaendert: fb.serverTimestamp() });
      const x = daten.rezepte.find((y) => y.id === r.id); x.bild = stand; r.bild = stand;
      await speichernDB();
      gross = g; fotoKarte(); vorschau(); liste();
      meldung('Foto gespeichert.');
    } catch (err) { msg.textContent = 'Das Foto konnte nicht gespeichert werden: ' + (err.message || 'Datei nicht lesbar'); }
  }
  async function bildEntfernen() {
    if (geaendert) { alert('Bitte zuerst die Änderungen am Rezept speichern oder verwerfen.'); return; }
    if (!confirm('Foto von diesem Rezept entfernen?')) return;
    try {
      await fb.deleteDoc(fb.doc(db, 'inhalte', 'foto-' + r.id));
      delete bilder[r.id];
      await fb.setDoc(refBilder, { bilder, geaendert: fb.serverTimestamp() });
      const x = daten.rezepte.find((y) => y.id === r.id); delete x.bild; delete r.bild;
      await speichernDB();
      gross = null; fotoKarte(); vorschau(); liste();
      meldung('Foto entfernt.');
    } catch (err) { alert('Entfernen nicht möglich: ' + err.message); }
  }

  function auslesen() {
    const v = (id) => $(id)?.value ?? '';
    r.titel = v('eTitel').trim(); r.kat = v('eKat'); r.art = v('eArt'); r.intro = v('eIntro').trim();
    r.merkmale = v('eMerk').split(',').map((x) => x.trim()).filter(Boolean);
    r.halt = v('eHalt').trim(); r.foto = v('eFoto').trim();
    if ($('eStueck')) r.stueck = +v('eStueck') || null;
    r.zut = [...h.querySelectorAll('#eZut tr[data-i]')].map((tr) => {
      const g = (f) => tr.querySelector(`[data-f="${f}"]`).value;
      const z = { name: g('name').trim().replace(/^\d+([,.]\d+)?\s*(g|ml|EL|TL)?\s+/i, ''), menge: +g('menge') || 0, kcal100: +g('kcal100') || 0 };
      if (g('einheit') === 'ml') z.einheit = 'ml';
      if (+g('stueckG')) z.stueckG = +g('stueckG');
      if (+g('rohG')) z.rohG = +g('rohG');
      return z;
    });
    r.schritte = [...h.querySelectorAll('#eSchritte [data-sf="text"]')].map((t) => t.value.trim());
  }

  function kontrolle() {
    const el = $('eKontrolle'); if (!el) return;
    const kcal = R.kcalSumme(r.zut.filter((z) => z.menge && z.kcal100));
    const hinweis = r.art === 'snack' ? (r.stueck ? ` · ca. ${Math.round(kcal / r.stueck)} kcal pro Stück` : '')
      : r.kat === 'welpe' ? '' : (kcal && (kcal < 400 || kcal > 700) ? ' <span class="a-warn">· ungewöhnlich, andere Hauptrezepte liegen bei 460–610 kcal</span>' : ' · passt zu den anderen Rezepten');
    el.innerHTML = `<strong>Zusammen ca. ${Math.round(kcal)} kcal</strong>${hinweis}`;
  }

  // ---------------------------------------------------------------- Vorschau (wie in der App)
  function vorschau() {
    const v = $('rVorschau'); if (!v) return;
    const zut = r.zut.filter((z) => z.name);
    const tags = [{ gekocht: 'Gekocht', barf: 'BARF', snack: 'Leckerli' }[r.art], ...(r.merkmale || [])].filter(Boolean);
    const kcal = R.kcalSumme(zut.filter((z) => z.menge && z.kcal100));
    v.innerHTML = `<div class="foto" style="min-height:170px">${r.id ? `<img src="${esc(bildFuer(r.id))}" alt="" onerror="this.remove()">` : ''}<span>Ihr Foto: ${esc(r.foto || '…')}</span></div>
      <div class="seite">
        <div style="display:flex;flex-direction:column;gap:8px">
          <div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
          <h1>${esc(r.titel || 'Titel des Rezepts')}</h1>
          <p class="leise">${esc(r.intro)}</p></div>
        <div class="karte" style="gap:8px"><span style="font-weight:600">${r.art === 'snack' ? 'Menge' : r.kat === 'welpe' ? 'Beispielmenge' : 'Menge für 10 kg'}</span>
          <div class="summe"><span class="leise klein">${r.art === 'snack' ? (r.stueck ? `Ergibt ca. ${r.stueck} Stück` : 'Ganze Menge') : 'Energie pro Tag'}</span><span style="font-weight:600">ca. ${R.kcalRund(kcal).toLocaleString('de-DE')} kcal</span></div></div>
        <section><h2 style="margin-bottom:6px">Zutaten</h2>
          ${zut.map((z) => { const zl = R.zeile(z, 1); return `<div class="zutat"><span>${esc(zl.name)}</span><span class="menge">${esc(zl.menge)}${zl.extra ? `<small>${esc(zl.extra)}</small>` : ''}</span></div>`; }).join('') || '<p class="leise">Noch keine Zutaten.</p>'}</section>
        <section style="display:flex;flex-direction:column;gap:12px"><h2>Zubereitung</h2>
          ${r.schritte.filter(Boolean).map((s, i) => `<div class="schritt"><span class="nr">${i + 1}</span><p>${esc(s)}</p></div>`).join('') || '<p class="leise">Noch keine Schritte.</p>'}</section>
        ${r.halt ? `<div class="info"><span class="etikett">Haltbarkeit</span><span>${esc(r.halt)}.</span></div>` : ''}
      </div>`;
  }

  function leiste() {
    $('rLeiste').hidden = !geaendert;
    $('rStatus').textContent = istNeu ? 'Neues Rezept, noch nicht gespeichert' : geaendert ? 'Ungespeicherte Änderungen' : '';
  }
  function geaendertSetzen() { geaendert = true; leiste(); }

  // ---------------------------------------------------------------- Ereignisse
  h.addEventListener('input', (e) => {
    if (!r || !e.target.closest('#rForm') || e.target.type === 'file') return;
    auslesen(); kontrolle(); vorschau(); geaendertSetzen();
    if (e.target.dataset.f === 'name') {
      const al = R.allergeneVon(e.target.value).map((a) => R.ALLERGIEN.find((x) => x.id === a).label);
      e.target.nextElementSibling.textContent = al.length ? '⚠ ' + al.join(', ') : '';
    }
  });
  h.addEventListener('change', (e) => {
    if (e.target.id === 'eBildDatei' && e.target.files[0]) { bildHochladen(e.target.files[0]); return; }
    if (r && ['eKat', 'eArt'].includes(e.target.id)) { auslesen(); const y = scrollY; formular(); vorschau(); scrollTo(0, y); }
  });
  h.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ak]'); if (!b) return;
    const ak = b.dataset.ak, i = +b.dataset.i;
    const neuZeichnen = () => { const y = scrollY; formular(); vorschau(); geaendertSetzen(); scrollTo(0, y); };
    if (ak === 'waehlen') waehlen(b.dataset.id);
    else if (ak === 'neu') neu();
    else if (ak === 'zNeu') { auslesen(); r.zut.push({ name: '', menge: 0, kcal100: 0 }); neuZeichnen(); h.querySelector(`#eZut tr[data-i="${r.zut.length - 1}"] [data-f="name"]`)?.focus(); }
    else if (ak === 'zWeg') { auslesen(); r.zut.splice(i, 1); neuZeichnen(); }
    else if (ak === 'zHoch' && i > 0) { auslesen(); [r.zut[i - 1], r.zut[i]] = [r.zut[i], r.zut[i - 1]]; neuZeichnen(); }
    else if (ak === 'sNeu') { auslesen(); r.schritte.push(''); neuZeichnen(); h.querySelector(`[data-s="${r.schritte.length - 1}"] textarea`)?.focus(); }
    else if (ak === 'sWeg') { auslesen(); r.schritte.splice(i, 1); neuZeichnen(); }
    else if (ak === 'sHoch' && i > 0) { auslesen(); [r.schritte[i - 1], r.schritte[i]] = [r.schritte[i], r.schritte[i - 1]]; neuZeichnen(); }
    else if (ak === 'verwerfen') {
      if (!confirm('Änderungen verwerfen?')) return;
      geaendert = false;
      if (istNeu) { istNeu = false; daten.rezepte.length ? waehlen(daten.rezepte[0].id) : neu(); } else waehlen(r.id);
    }
    else if (ak === 'verstecken' || ak === 'zeigen') {
      if (geaendert) { alert('Bitte zuerst speichern oder verwerfen.'); return; }
      if (ak === 'verstecken' && !confirm(`„${r.titel}“ für Kunden ausblenden?`)) return;
      const x = daten.rezepte.find((y) => y.id === r.id);
      if (ak === 'verstecken') x.versteckt = true; else delete x.versteckt;
      try { await speichernDB(); meldung(ak === 'verstecken' ? 'Rezept ausgeblendet.' : 'Rezept wieder eingeblendet.'); waehlen(r.id); }
      catch (err) { alert('Speichern nicht möglich: ' + err.message); }
    }
    else if (ak === 'speichern') speichern(b);
    else if (ak === 'bildWeg') bildEntfernen();
  });

  async function speichern(knopf) {
    auslesen();
    const fehler = $('eFehler'); fehler.textContent = '';
    r.zut = r.zut.filter((z) => z.name); r.schritte = r.schritte.filter(Boolean);
    const zeige = (t) => { fehler.textContent = t; fehler.scrollIntoView({ block: 'center' }); formular(); $('eFehler').textContent = t; };
    if (!r.titel) return zeige('Bitte einen Titel eingeben.');
    if (!r.zut.length) return zeige('Bitte mindestens eine Zutat eingeben.');
    if (!r.schritte.length) return zeige('Bitte mindestens einen Zubereitungsschritt eingeben.');
    const ohneKcal = r.zut.filter((z) => z.menge > 0 && !z.kcal100 && !/wasser|carbonat|eierschal/i.test(z.name));
    if (ohneKcal.length && !confirm(`Bei ${ohneKcal.map((z) => z.name).join(', ')} fehlen die kcal pro 100 g. Trotzdem speichern?`)) return;
    r.gebacken = r.schritte.some((x) => /backen/i.test(x));
    const vorher = structuredClone(daten.rezepte);
    if (istNeu) {
      r.id = kurzname(r.titel, daten.rezepte.map((x) => x.id));
      r.nr = daten.rezepte.filter((x) => x.kat === r.kat).length + 1;
      daten.rezepte.push(structuredClone(r));
    } else {
      daten.rezepte[daten.rezepte.findIndex((x) => x.id === r.id)] = structuredClone(r);
    }
    knopf.disabled = true;
    try {
      await speichernDB();
      meldung(`„${r.titel}“ gespeichert. In der App ist es beim nächsten Öffnen da.`);
      geaendert = false; istNeu = false; waehlen(r.id);
    } catch (err) { daten.rezepte = vorher; zeige('Speichern nicht möglich: ' + err.message); }
    knopf.disabled = false;
  }

  return (stumm) => { if (!geaendert) return true; if (stumm) return false; if (confirm('Ungespeicherte Änderungen verwerfen?')) { geaendert = false; istNeu = false; return true; } return false; };
}
