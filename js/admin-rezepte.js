// Rezept-Editor für die Verwaltung.
// Alle Rezepte liegen in Firestore im Dokument inhalte/rezepte.
import * as R from './rechnen.js';

const KAPITEL = [['alltag', 'Alltag (gekocht)'], ['barf', 'BARF'], ['allergie', 'Allergiker'], ['senior', 'Senioren'], ['welpe', 'Welpen'], ['snack', 'Leckerlis']];
const ARTEN = [['gekocht', 'Gekocht'], ['barf', 'BARF (roh)'], ['snack', 'Leckerli / Snack']];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STOP = ['mit', 'und', 'fuer'];

export function kurzname(titel, vorhandene) {
  let s = titel.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const w = s.split(/[^a-z0-9]+/).filter((x) => x && !STOP.includes(x)).slice(0, 4);
  let id = w.join('-') || 'rezept';
  let n = 2; const basis = id;
  while (vorhandene.includes(id)) id = `${basis}-${n++}`;
  return id;
}

export function rezeptEditor(box, fb, db, meldung) {
  let daten = null;      // { stand, rezepte }
  let suche = '';
  let bearbeitet = null; // Kopie des Rezepts, das gerade bearbeitet wird
  let istNeu = false;
  const ref = fb.doc(db, 'inhalte', 'rezepte');

  async function laden() {
    box.innerHTML = '<p class="leise">Rezepte werden geladen …</p>';
    try {
      const s = await fb.getDoc(ref);
      daten = s.exists() ? s.data() : { rezepte: [] };
      daten.rezepte = daten.rezepte || [];
      liste();
    } catch (e) { box.innerHTML = `<p class="fehler">Laden nicht möglich: ${esc(e.message)}</p>`; }
  }

  async function speichern(text) {
    daten.stand = new Date().toISOString().slice(0, 10);
    await fb.setDoc(ref, { stand: daten.stand, rezepte: daten.rezepte, geaendert: fb.serverTimestamp() });
    meldung(text);
  }

  function liste() {
    bearbeitet = null;
    const q = suche.toLowerCase();
    const gruppen = KAPITEL.map(([k, label]) => {
      const rs = daten.rezepte.filter((r) => r.kat === k && (!q || r.titel.toLowerCase().includes(q) || r.id.includes(q)));
      if (!rs.length) return '';
      return `<h3 style="margin:14px 0 4px">${label} <span class="leise klein">(${rs.length})</span></h3>
        <table>${rs.map((r) => `<tr style="${r.versteckt ? 'opacity:.5' : ''}">
          <td><strong>${esc(r.titel)}</strong>${r.versteckt ? ' <span class="leise">(ausgeblendet)</span>' : ''}<br><span class="leise klein">/r/${esc(r.id)} · ca. ${Math.round(R.kcalSumme(r.zut))} kcal</span></td>
          <td style="text-align:right;white-space:nowrap"><button class="knopf rahmen klein" data-ak="bearbeiten" data-id="${esc(r.id)}">Bearbeiten</button>
          <button class="knopf leise klein" data-ak="${r.versteckt ? 'zeigen' : 'verstecken'}" data-id="${esc(r.id)}">${r.versteckt ? 'Einblenden' : 'Ausblenden'}</button></td></tr>`).join('')}</table>`;
    }).join('');
    box.innerHTML = `<div class="zeile">
        <input id="rSuche" class="eingabe" type="search" placeholder="Rezept suchen" value="${esc(suche)}">
        <button class="knopf klein" data-ak="neu">+ Neues Rezept</button>
        <button class="knopf rahmen klein" data-ak="sichern">Sicherung herunterladen</button></div>
      <p class="klein leise">${daten.rezepte.length} Rezepte, davon ${daten.rezepte.filter((r) => r.versteckt).length} ausgeblendet. Ausgeblendete Rezepte sieht in der App niemand, sie bleiben aber gespeichert.</p>
      ${gruppen || '<p class="leise">Keine Rezepte gefunden.</p>'}`;
    const f = box.querySelector('#rSuche');
    f.oninput = () => { suche = f.value; const pos = f.selectionStart; liste(); const g = box.querySelector('#rSuche'); g.focus(); g.setSelectionRange(pos, pos); };
  }

  function leeresRezept() {
    return { id: '', kat: 'alltag', art: 'gekocht', titel: '', intro: '', merkmale: [], zut: [{ name: '', menge: 0, kcal100: 0 }],
      schritte: [], halt: '', foto: '', stueck: null };
  }

  function zutatZeile(z, i) {
    const al = R.allergeneVon(z.name || '').map((a) => R.ALLERGIEN.find((x) => x.id === a).label);
    return `<tr data-i="${i}">
      <td style="min-width:240px"><input class="eingabe" data-f="name" value="${esc(z.name)}" placeholder="z. B. Rindfleisch, mager (ohne Mengenangabe)" style="min-height:44px;font-size:16px">
        <span class="klein leise">${al.length ? 'erkannt als: ' + al.join(', ') : ''}</span></td>
      <td><input class="eingabe" data-f="menge" type="number" step="0.5" min="0" value="${z.menge ?? ''}" style="min-height:44px;font-size:16px;width:90px"></td>
      <td><select class="eingabe" data-f="einheit" style="min-height:44px;font-size:16px;width:72px"><option value="g">g</option><option value="ml" ${z.einheit === 'ml' ? 'selected' : ''}>ml</option></select></td>
      <td><input class="eingabe" data-f="kcal100" type="number" step="1" min="0" value="${z.kcal100 ?? ''}" style="min-height:44px;font-size:16px;width:90px"></td>
      <td><input class="eingabe" data-f="stueckG" type="number" step="1" min="0" value="${z.stueckG ?? ''}" placeholder="–" style="min-height:44px;font-size:16px;width:80px"></td>
      <td><input class="eingabe" data-f="rohG" type="number" step="1" min="0" value="${z.rohG ?? ''}" placeholder="–" style="min-height:44px;font-size:16px;width:80px"></td>
      <td><button class="knopf leise klein" data-ak="zWeg" data-i="${i}" aria-label="Zutat entfernen">✕</button></td></tr>`;
  }

  function formular() {
    const r = bearbeitet;
    const url = `${location.origin}/r/${r.id || kurzname(r.titel || 'neu', daten.rezepte.map((x) => x.id))}`;
    box.innerHTML = `<div class="zeile" style="justify-content:space-between"><h3 style="margin:0">${istNeu ? 'Neues Rezept' : 'Rezept bearbeiten'}</h3>
        <button class="knopf leise klein" data-ak="abbrechen">Abbrechen</button></div>
      <div class="feld"><label>Titel</label><input class="eingabe" id="eTitel" value="${esc(r.titel)}"></div>
      <div class="zeile">
        <div class="feld" style="flex:1"><label>Kapitel</label><select class="eingabe" id="eKat">${KAPITEL.map(([k, l]) => `<option value="${k}" ${r.kat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="feld" style="flex:1"><label>Art</label><select class="eingabe" id="eArt">${ARTEN.map(([k, l]) => `<option value="${k}" ${r.art === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
      <div class="feld"><label>Kurzer Einleitungstext</label><textarea class="eingabe" id="eIntro" rows="2">${esc(r.intro)}</textarea></div>
      <div class="feld"><label>Merkmale (mit Komma trennen, z. B. „getreidefrei, ohne Huhn, fettarm“)</label><input class="eingabe" id="eMerk" value="${esc((r.merkmale || []).join(', '))}"></div>

      <div class="feld"><label>Zutaten ${r.art === 'snack' ? '(für die ganze Backmenge)' : r.kat === 'welpe' ? '(Beispielration Welpe)' : '(Tagesration für 10 kg, erwachsen, normal aktiv)'}</label>
        <div style="overflow-x:auto"><table id="eZut">
          <tr><th>Zutat</th><th>Menge</th><th></th><th>kcal pro 100 g</th><th title="Nur bei Stückzutaten wie Ei: Gramm pro Stück">g pro Stück</th><th title="Nur bei gekochtem Reis, Hirse usw.: Rohgewicht für die Einkaufsliste">roh g</th><th></th></tr>
          ${r.zut.map(zutatZeile).join('')}</table></div>
        <button class="knopf rahmen klein" data-ak="zNeu" style="align-self:flex-start">+ Zutat</button>
        <p class="klein leise">„g pro Stück“ nur bei Zutaten wie Ei (60). „roh g“ nur bei gekochten Beilagen (z. B. 150 g gekochter Reis = 50 g roh), damit die Einkaufsliste das Rohgewicht zeigt. Menge 0 = „nach Rationsberechnung“ (z. B. Mineralfutter).</p></div>

      <div class="info" id="eKontrolle"></div>

      <div class="feld"><label>Zubereitung (ein Schritt pro Zeile)</label><textarea class="eingabe" id="eSchritte" rows="6">${esc((r.schritte || []).join('\n'))}</textarea></div>
      <div class="zeile">
        <div class="feld" style="flex:2"><label>Haltbarkeit</label><input class="eingabe" id="eHalt" value="${esc(r.halt)}" placeholder="3 Tage im Kühlschrank, 3 Monate eingefroren"></div>
        ${r.art === 'snack' ? `<div class="feld" style="flex:1"><label>Ergibt Stück</label><input class="eingabe" id="eStueck" type="number" min="1" value="${r.stueck ?? ''}"></div>` : ''}
      </div>
      <div class="feld"><label>Foto-Idee (wird angezeigt, solange kein Foto da ist)</label><input class="eingabe" id="eFoto" value="${esc(r.foto)}"></div>

      <div class="info"><span><strong>QR-Adresse:</strong> ${esc(url)}<br>
        <span class="klein">${istNeu ? 'Wird beim ersten Speichern festgelegt und danach nie mehr geändert, auch wenn Sie den Titel ändern.' : 'Bleibt immer gleich, auch wenn Sie den Titel ändern.'}
        Foto-Datei für dieses Rezept: <code>bilder/${esc(r.id || kurzname(r.titel || 'neu', daten.rezepte.map((x) => x.id)))}.jpg</code></span></span></div>
      <p id="eFehler" class="fehler" role="alert"></p>
      <button class="knopf" data-ak="speichern">Rezept speichern</button>`;
    kontrolle();
  }

  function kontrolle() {
    const r = bearbeitet; const el = box.querySelector('#eKontrolle'); if (!el) return;
    const kcal = R.kcalSumme(r.zut.filter((z) => z.menge && z.kcal100));
    const al = [...new Set(r.zut.flatMap((z) => R.allergeneVon(z.name || '')))].map((a) => R.ALLERGIEN.find((x) => x.id === a).label);
    el.innerHTML = `<span><strong>Kontrolle:</strong> zusammen ca. ${Math.round(kcal)} kcal${r.art === 'snack' && r.stueck ? `, ca. ${Math.round(kcal / r.stueck)} kcal pro Stück` : ''}${r.art !== 'snack' && r.kat !== 'welpe' ? ' (die anderen Hauptrezepte liegen bei 460–610 kcal)' : ''}.<br>Erkannte Allergene: ${al.length ? al.join(', ') : 'keine'}.</span>`;
  }

  // Formularwerte in das Rezept übernehmen
  function auslesen() {
    const r = bearbeitet; const v = (id) => box.querySelector('#' + id)?.value ?? '';
    r.titel = v('eTitel').trim(); r.kat = v('eKat'); r.art = v('eArt'); r.intro = v('eIntro').trim();
    r.merkmale = v('eMerk').split(',').map((x) => x.trim()).filter(Boolean);
    r.schritte = v('eSchritte').split('\n').map((x) => x.trim()).filter(Boolean);
    r.halt = v('eHalt').trim(); r.foto = v('eFoto').trim();
    if (box.querySelector('#eStueck')) r.stueck = +v('eStueck') || null;
    r.zut = [...box.querySelectorAll('#eZut tr[data-i]')].map((tr) => {
      const g = (f) => tr.querySelector(`[data-f="${f}"]`).value;
      // Mengenangaben vorne im Namen entfernen ("1 Ei", "2 g Eierschalenpulver"), die Menge steht in der eigenen Spalte
      const z = { name: g('name').trim().replace(/^\d+([,.]\d+)?\s*(g|ml|EL|TL)?\s+/i, ''), menge: +g('menge') || 0, kcal100: +g('kcal100') || 0 };
      if (g('einheit') === 'ml') z.einheit = 'ml';
      if (+g('stueckG')) z.stueckG = +g('stueckG');
      if (+g('rohG')) z.rohG = +g('rohG');
      return z;
    });
  }

  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-ak]'); if (!b) return;
    const ak = b.dataset.ak;
    if (ak === 'neu') { istNeu = true; bearbeitet = leeresRezept(); formular(); box.scrollIntoView(); }
    else if (ak === 'bearbeiten') { istNeu = false; bearbeitet = structuredClone(daten.rezepte.find((r) => r.id === b.dataset.id)); formular(); box.scrollIntoView(); }
    else if (ak === 'abbrechen') { if (confirm('Änderungen verwerfen?')) liste(); }
    else if (ak === 'zNeu') { auslesen(); bearbeitet.zut.push({ name: '', menge: 0, kcal100: 0 }); formular(); }
    else if (ak === 'zWeg') { auslesen(); bearbeitet.zut.splice(+b.dataset.i, 1); formular(); }
    else if (ak === 'verstecken' || ak === 'zeigen') {
      const r = daten.rezepte.find((x) => x.id === b.dataset.id);
      if (ak === 'verstecken' && !confirm(`„${r.titel}“ ausblenden? Kunden sehen es dann nicht mehr. Sie können es jederzeit wieder einblenden.`)) return;
      r.versteckt = ak === 'verstecken' ? true : undefined; if (!r.versteckt) delete r.versteckt;
      try { await speichern(ak === 'verstecken' ? 'Rezept ausgeblendet.' : 'Rezept wieder eingeblendet.'); liste(); }
      catch (err) { alert('Speichern nicht möglich: ' + err.message); }
    }
    else if (ak === 'sichern') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(daten, null, 1)], { type: 'application/json' }));
      a.download = `rezepte-sicherung-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    }
    else if (ak === 'speichern') {
      auslesen();
      const r = bearbeitet; const fehler = box.querySelector('#eFehler');
      r.zut = r.zut.filter((z) => z.name);
      if (!r.titel) { fehler.textContent = 'Bitte einen Titel eingeben.'; return; }
      if (!r.zut.length) { fehler.textContent = 'Bitte mindestens eine Zutat eingeben.'; formular(); return; }
      const ohneKcal = r.zut.filter((z) => z.menge > 0 && !z.kcal100 && !/wasser|carbonat|eierschal/i.test(z.name));
      if (ohneKcal.length && !confirm(`Bei ${ohneKcal.map((z) => z.name).join(', ')} fehlen die kcal pro 100 g. Trotzdem speichern?`)) { formular(); return; }
      if (!r.schritte.length) { fehler.textContent = 'Bitte die Zubereitung eingeben (ein Schritt pro Zeile).'; return; }
      r.gebacken = r.schritte.some((x) => /backen/i.test(x));
      if (istNeu) {
        r.id = kurzname(r.titel, daten.rezepte.map((x) => x.id));
        r.nr = daten.rezepte.filter((x) => x.kat === r.kat).length + 1;
        daten.rezepte.push(r);
      } else {
        const i = daten.rezepte.findIndex((x) => x.id === r.id); daten.rezepte[i] = r;
      }
      try { await speichern(`„${r.titel}“ gespeichert. In der App ist es beim nächsten Öffnen da.`); liste(); }
      catch (err) { fehler.textContent = 'Speichern nicht möglich: ' + err.message; }
    }
  });
  box.addEventListener('change', (e) => {
    // Kapitel/Art ändern oder Mengen/kcal fertig eingegeben: Kontrolle neu berechnen
    if (!bearbeitet) return;
    if (['eKat', 'eArt'].includes(e.target.id)) { const y = window.scrollY; auslesen(); formular(); window.scrollTo(0, y); }
  });
  box.addEventListener('input', (e) => {
    if (!bearbeitet) return;
    if (e.target.dataset.f || e.target.id === 'eStueck') { auslesen(); kontrolle(); }
    // Allergie-Erkennung bei Zutaten live anzeigen
    if (e.target.dataset.f === 'name') {
      const al = R.allergeneVon(e.target.value).map((a) => R.ALLERGIEN.find((x) => x.id === a).label);
      e.target.nextElementSibling.textContent = al.length ? 'erkannt als: ' + al.join(', ') : '';
    }
  });

  laden();
}
