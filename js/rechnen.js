// =====================================================================
// Rechenregeln, Allergien und Zutaten-Ersatz
// Alle Zahlen hier sind VORSCHLÄGE und mit dem Tierernährungsberater
// zu bestätigen. Änderungen an dieser Datei wirken sofort in der App.
// =====================================================================

export const REGELN = {
  basisGewicht: 10,          // Grundmengen gelten für 10 kg, erwachsen, normal aktiv
  exponent: 0.75,            // Stoffwechsel-Gewicht
  aktivitaet: { ruhig: 0.85, normal: 1.0, aktiv: 1.15 },
  kastriert: 0.9,
  basisKcalTag: 575,         // Tagesenergie 10-kg-Hund (Mitte der gekochten Rezepte)
  leckerliAnteil: 0.10,      // Leckerlis höchstens 10 % der Tagesenergie
};

export const ALLERGIEN = [
  { id: 'huhn', label: 'Huhn' },
  { id: 'rind', label: 'Rind' },
  { id: 'getreide', label: 'Getreide' },
  { id: 'fisch', label: 'Fisch' },
  { id: 'ei', label: 'Ei' },
  { id: 'milch', label: 'Milch' },
];

// Woran eine Zutat erkannt wird (Suche im Zutatennamen)
const ERKENNUNG = {
  huhn: /h(ä|ae)hnchen|h(ü|ue)hn|huhn/i,
  rind: /rind|(^|[^a-zäöüß])kalb/i,   // Kalb ist Rind
  getreide: /reis|nudel|hafer|hirse|dinkel|quinoa|weizen|gerste|roggen|grie(ß|ss)/i,
  fisch: /lachs|fisch|kabeljau|thunfisch|forelle|hering|sardin/i,
  ei: /(^|[^a-zäöüß])ei([^a-zäöüß]|$)|eigelb|eiwei(ß|ss)|eierschal/i,
  milch: /quark|joghurt|k(ä|ae)se|milch|sahne|butter/i,
};

export function allergeneVon(name) {
  return Object.keys(ERKENNUNG).filter((a) => ERKENNUNG[a].test(name));
}

// ---------------------------------------------------------------------
// Ersatzregeln. Reihenfolge zählt: die erste passende Regel gilt.
// aktion: 'tauschen' | 'weglassen' | 'hinweis'
// Passt keine Regel, wird das Rezept für diesen Hund ausgeblendet.
// quelle: 'Tabelle' = Übergabe-Tabelle, 'Rezept' = Hinweis im Rezept,
//         'Vorschlag' = noch mit Berater/Nachkochen prüfen
// ---------------------------------------------------------------------
export const ERSATZ = [
  { allergie: 'ei', wenn: (z) => /eierschal/i.test(z.name), aktion: 'tauschen', quelle: 'Tabelle',
    neu: [{ name: 'Calciumcarbonat (Apotheke)', faktor: 1, kcal100: 0 }],
    text: 'Eierschalenpulver ersetzt durch Calciumcarbonat' },
  { allergie: 'ei', wenn: (z, r) => /^ei(gelb)?\b/i.test(z.name) && r.gebacken, aktion: 'tauschen', quelle: 'Tabelle',
    neu: [{ name: 'Leinsamen, geschrotet', faktor: 7 / 60, kcal100: 450 },
          { name: 'Wasser', faktor: 45 / 60, kcal100: 0, einheit: 'ml' }],
    text: 'Ei ersetzt durch Leinsamen-Ei',
    schritt: 'Leinsamen-Ei: geschrotete Leinsamen mit dem Wasser verrühren und 10 Minuten quellen lassen. Wie ein Ei verwenden.' },
  { allergie: 'ei', wenn: (z) => /^ei(gelb)?\b/i.test(z.name), aktion: 'weglassen', quelle: 'Vorschlag',
    text: 'Ei weggelassen' },
  { allergie: 'fisch', wenn: (z) => /lachs(ö|oe)l/i.test(z.name), aktion: 'tauschen', quelle: 'Tabelle',
    neu: [{ name: 'Leinöl', faktor: 1, kcal100: 900 }], text: 'Lachsöl ersetzt durch Leinöl' },
  { allergie: 'getreide', wenn: (z, r) => /dinkel|hafer/i.test(z.name) && r.gebacken, aktion: 'tauschen', quelle: 'Tabelle',
    neu: [{ name: 'Buchweizenmehl', faktor: 1, kcal100: 340 }],
    text: (z) => `${kurz(z.name)} ersetzt durch Buchweizenmehl` },
  { allergie: 'milch', wenn: (z, r) => /quark|joghurt|h(ü|ue)ttenk(ä|ae)se/i.test(z.name) && anteil(z, r) <= 0.15,
    aktion: 'weglassen', quelle: 'Tabelle', text: (z) => `${kurz(z.name)} weggelassen` },
  { allergie: 'huhn', wenn: (z) => /h(ü|ue)hnerh(ä|ae)ls/i.test(z.name), aktion: 'tauschen', quelle: 'Rezept',
    neu: [{ name: 'Lammbrustbein', faktor: 1, kcal100: 250, behalteZusatz: true }],
    text: 'Hühnerhälse ersetzt durch Lammbrustbein' },
  // Rinderblättermagen hat bewusst KEINE Ersatzregel mehr (früher Lammpansen):
  // Rind und Lamm reagieren häufig gemeinsam. Das Rezept wird bei Rindallergie ausgeblendet.
  { allergie: 'rind', wenn: (z) => /leberwurst/i.test(z.name), aktion: 'hinweis', quelle: 'Rezept',
    text: 'Leberwurst ohne Rindfleisch kaufen (Zutatenliste prüfen). Auch Leberwurst vom Schwein kann bei Rindallergie Beschwerden auslösen.' },
];

// ---------------------------------------------------------------------
// Verwandte Tierarten (mögliche Kreuzreaktionen)
// Diese Zutaten werden NICHT getauscht und das Rezept wird NICHT ausgeblendet.
// Der Hund bekommt aber einen deutlichen Hinweis, das mit der Tierarztpraxis
// abzuklären. Geprüft wird nach allen Ersatzregeln, also auch Ersatz-Zutaten.
// Grundlage: Studie zu Kreuzreaktionen bei Hunden (Rind–Lamm, Geflügel
// untereinander, Schwein–Wiederkäuer). Mit dem Ernährungsberater bestätigen.
// ---------------------------------------------------------------------
const VOR = '(^|[^a-zäöüß])';   // Wortanfang (auch in Wörtern wie "Putenbrust")
export const VERWANDT = {
  huhn: {
    muster: new RegExp(VOR + '(pute|puten|truthahn|ente|enten|gans|gänse|wachtel|perlhuhn|geflügel)', 'i'),
    gruppe: 'anderes Geflügel',
  },
  rind: {
    muster: new RegExp(VOR + '(lamm|schaf(?!garbe)|ziege|zicklein|wild(?!reis|lachs|kräuter|kraeuter)|hirsch|reh(?=[^a-zäöüß]|$|fleisch|herz|keule|leber|gulasch|rücken|hack|niere|pansen)|büffel|bison|schwein)', 'i'),
    gruppe: 'Lamm, Ziege, Wild oder Schwein',
  },
};
const VERWANDT_NAME = { huhn: 'Huhn', rind: 'Rind' };

function kurz(name) { return name.split(/[,(]/)[0].trim(); }
function anteil(z, r) {
  const summe = r.zut.reduce((s, x) => s + x.menge, 0);
  return summe ? z.menge / summe : 0;
}

// Rezept für einen Hund anpassen.
// Ergebnis: { geeignet, gruende[], hinweise[], warnungen[], schritteExtra[], zut[] }
export function anpassen(rezept, allergien = []) {
  const res = { geeignet: true, gruende: [], hinweise: [], warnungen: [], schritteExtra: [], zut: [] };
  for (const z of rezept.zut) {
    const treffer = allergeneVon(z.name).filter((a) => allergien.includes(a));
    // Hinweis-Regeln gelten auch ohne Treffer in der Erkennung
    const hinweis = ERSATZ.find((e) => e.aktion === 'hinweis' && allergien.includes(e.allergie) && e.wenn(z, rezept));
    if (hinweis) res.hinweise.push(txt(hinweis, z));
    if (!treffer.length) { res.zut.push({ ...z }); continue; }

    let ersetzt = [z];
    for (const a of treffer) {
      const neu = [];
      for (const teil of ersetzt) {
        if (!allergeneVon(teil.name).includes(a)) { neu.push(teil); continue; }
        const regel = ERSATZ.find((e) => e.allergie === a && e.aktion !== 'hinweis' && e.wenn(teil, rezept));
        if (!regel) {
          res.geeignet = false;
          res.gruende.push(`${kurz(teil.name)} (${ALLERGIEN.find((x) => x.id === a).label})`);
          neu.push(teil);
          continue;
        }
        res.hinweise.push(txt(regel, teil));
        if (regel.schritt) res.schritteExtra.push(regel.schritt);
        if (regel.aktion === 'tauschen') {
          for (const n of regel.neu) {
            const zusatz = n.behalteZusatz && /gewolft/i.test(teil.name) ? ', gewolft' : '';
            neu.push({ name: n.name + zusatz, menge: round1(teil.menge * n.faktor), kcal100: n.kcal100,
              einheit: n.einheit, ersatzFuer: kurz(teil.name) });
          }
        }
      }
      ersetzt = neu;
    }
    res.zut.push(...ersetzt);
  }
  // gleiche Zutaten (z. B. zweimal Wasser) zusammenfassen
  const zus = [];
  for (const z of res.zut) {
    const da = zus.find((x) => x.name === z.name && (x.einheit || 'g') === (z.einheit || 'g'));
    if (da) da.menge = round1(da.menge + z.menge); else zus.push(z);
  }
  res.zut = zus;
  res.hinweise = [...new Set(res.hinweise)];
  res.warnungen = verwandteWarnungen(res.zut, allergien);
  return res;
}

// Hinweise auf verwandte Tierarten (siehe VERWANDT)
export function verwandteWarnungen(zutaten, allergien = []) {
  const out = [];
  for (const a of allergien) {
    const v = VERWANDT[a];
    if (!v) continue;
    const namen = [...new Set(zutaten.filter((z) => v.muster.test(z.name)).map((z) => kurz(z.name)))];
    if (!namen.length) continue;
    out.push(`Enthält ${namen.join(', ')}. Hunde mit ${VERWANDT_NAME[a]}-Allergie reagieren manchmal auch auf ${v.gruppe}. Bitte vorher mit Ihrer Tierarztpraxis abklären.`);
  }
  return out;
}
function txt(regel, z) { return typeof regel.text === 'function' ? regel.text(z) : regel.text; }
function round1(x) { return Math.round(x * 10) / 10; }

// ---------------------------------------------------------------------
// Mengen
// ---------------------------------------------------------------------
export function istWelpenModus(rezept, profil) {
  return rezept.kat === 'welpe' || profil?.phase === 'welpe';
}

// Faktor für Hauptmahlzeiten. Snacks und Welpen werden nicht nach Gewicht skaliert.
export function faktor(rezept, profil, gewicht, tage = 1) {
  if (rezept.art === 'snack') return tage; // hier: "Menge ×1/×2"
  if (istWelpenModus(rezept, profil)) return tage;
  const a = REGELN.aktivitaet[profil?.aktivitaet || 'normal'] ?? 1;
  const k = profil?.kastriert ? REGELN.kastriert : 1;
  return Math.pow(gewicht / REGELN.basisGewicht, REGELN.exponent) * a * k * tage;
}

export function tagesKcal(profil) {
  const g = profil?.gewicht || REGELN.basisGewicht;
  const a = REGELN.aktivitaet[profil?.aktivitaet || 'normal'] ?? 1;
  const k = profil?.kastriert ? REGELN.kastriert : 1;
  return REGELN.basisKcalTag * Math.pow(g / REGELN.basisGewicht, REGELN.exponent) * a * k;
}

export function runden(g) {
  if (g <= 0) return 0;
  if (g >= 20) return Math.round(g / 5) * 5;
  return Math.max(0.5, Math.round(g * 2) / 2);
}

export function formatMenge(g, einheit = 'g') {
  const v = runden(g);
  if (v >= 1000) return (v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + (einheit === 'ml' ? ' l' : ' kg');
  return v.toLocaleString('de-DE') + ' ' + einheit;
}

export function kcalSumme(zut, f = 1) {
  return zut.reduce((s, z) => s + (z.menge * f * z.kcal100) / 100, 0);
}

export function kcalRund(k) { return Math.round(k / 10) * 10; }

// Zutatenzeile für die Anzeige
export function zeile(z, f) {
  if (!z.menge) return { name: z.name, menge: '–', offen: true };
  const g = z.menge * f;
  let extra = '';
  if (z.stueckG) {
    const st = g / z.stueckG;
    const s = Math.round(st * 2) / 2;
    extra = `ca. ${Math.max(0.5, s).toLocaleString('de-DE')} Stück`;
  }
  if (z.rohG) extra = `ca. ${formatMenge((z.rohG / z.menge) * g)} roh`;
  return { name: z.name, menge: formatMenge(g, z.einheit || 'g'), extra };
}

// Kühlschrank-Tage aus dem Haltbarkeitstext ("3 Tage im Kühlschrank")
export function kuehlTage(halt) {
  const m = /(\d+)\s*Tag/i.exec(halt || '');
  if (m) return +m[1];
  if (/24 Stunden|12 Stunden/i.test(halt || '')) return 1;
  return null;
}

// ---------------------------------------------------------------------
// Einkaufsliste
// ---------------------------------------------------------------------
const GETREIDE_ROH = { reis: 1 / 3, hirse: 1 / 3, quinoa: 1 / 3, nudeln: 0.375 };
const SYNONYME = { 'möhre': 'möhren', 'kartoffel': 'kartoffeln', 'pastinake': 'pastinaken' };

export function einkaufsPosten(z, f) {
  if (/^wasser$/i.test(z.name.trim())) return null;
  let name = z.name;
  let key;
  if (/^gemüse-obst-mus/i.test(name)) {
    key = name.toLowerCase();
  } else {
    key = name.split(/[,(]/)[0].trim().toLowerCase();
    key = SYNONYME[key] || key;
    name = name.split(/[,(]/)[0].trim();
  }
  let menge = z.menge * f;
  const gr = Object.keys(GETREIDE_ROH).find((k) => key === k);
  if (gr && /gekocht/i.test(z.name)) {
    menge = z.rohG ? (z.rohG / z.menge) * menge : menge * GETREIDE_ROH[gr];
    key += ' (roh)'; name += ' (roh)';
  }
  if (/^ei$/i.test(name)) name = 'Eier';
  if (key === 'möhren') name = 'Möhren';
  if (key === 'kartoffeln') name = 'Kartoffeln';
  return { key, name, menge: z.menge ? menge : 0, einheit: z.einheit || 'g', stueckG: z.stueckG, kategorie: kategorie(z.name) };
}

export const KATEGORIEN = ['Fleisch & Fisch', 'Obst & Gemüse', 'Kühlregal', 'Vorrat'];
export function kategorie(name) {
  const n = name.toLowerCase();
  if (/(ö|oe)l\b|öl$|mehl|flocken|pulver|carbonat|stärke|erdnussmus|leinsamen|mineralfutter|insekten|^reis|^nudel|^hirse|^quinoa|thunfisch|apfelmus/.test(n)) return 'Vorrat';
  if (/quark|joghurt|käse|^ei\b|^eier|eigelb|leberwurst/.test(n)) return 'Kühlregal';
  if (/fleisch|hack|leber|herz|niere|pansen|magen|häls|brust|schenkel|keule|filet|lachs|seelachs|kabeljau|pute|lamm|rind|pferd|kaninchen|ziege|känguru|hirsch|strau|rippen|karkasse|gulasch|fisch/.test(n)) return 'Fleisch & Fisch';
  return 'Obst & Gemüse';
}
