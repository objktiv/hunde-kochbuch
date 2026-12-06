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

// Allergien zum Antippen. gruppe 'fleisch' = Abschnitt „Fleisch und Fisch“,
// gruppe 'fisch' = Abschnitt „Fisch“ ('fisch' = alle Sorten),
// gruppe 'weitere' = Abschnitt „Weitere Zutaten“. Dazu kommen frei gewählte
// Zutaten aus der Suche (id beginnt mit "z:", z. B. "z:Pastinake").
export const ALLERGIEN = [
  { id: 'huhn', label: 'Huhn', gruppe: 'fleisch' },
  { id: 'pute', label: 'Pute', gruppe: 'fleisch' },
  { id: 'ente', label: 'Ente', gruppe: 'fleisch' },
  { id: 'rind', label: 'Rind', gruppe: 'fleisch' },
  { id: 'lamm', label: 'Lamm / Schaf', gruppe: 'fleisch' },
  { id: 'ziege', label: 'Ziege', gruppe: 'fleisch' },
  { id: 'pferd', label: 'Pferd', gruppe: 'fleisch' },
  { id: 'kaninchen', label: 'Kaninchen', gruppe: 'fleisch' },
  { id: 'wild', label: 'Wild (Hirsch, Reh)', gruppe: 'fleisch' },
  { id: 'kaenguru', label: 'Känguru', gruppe: 'fleisch' },
  { id: 'schwein', label: 'Schwein', gruppe: 'fleisch' },
  { id: 'insekten', label: 'Insekten', gruppe: 'fleisch' },
  { id: 'fisch', label: 'Fisch', knopf: 'Alle Fischsorten', gruppe: 'fisch' },
  { id: 'lachs', label: 'Lachs', gruppe: 'fisch' },
  { id: 'kabeljau', label: 'Kabeljau', gruppe: 'fisch' },
  { id: 'seelachs', label: 'Seelachs', gruppe: 'fisch' },
  { id: 'forelle', label: 'Forelle', gruppe: 'fisch' },
  { id: 'hering', label: 'Hering', gruppe: 'fisch' },
  { id: 'sardine', label: 'Sardine', gruppe: 'fisch' },
  { id: 'thunfisch', label: 'Thunfisch', gruppe: 'fisch' },
  { id: 'ei', label: 'Ei', gruppe: 'weitere' },
  { id: 'milch', label: 'Milchprodukte', gruppe: 'weitere' },
  { id: 'getreide', label: 'Getreide', gruppe: 'weitere' },
];

const VOR = '(^|[^a-zäöüß])';   // Wortanfang (auch in Wörtern wie "Putenbrust")
const wort = (muster) => new RegExp(VOR + '(' + muster + ')', 'i');

// Woran eine Zutat erkannt wird (Suche im Zutatennamen)
const ERKENNUNG = {
  huhn: /h(ä|ae)hnchen|h(ü|ue)hn|huhn/i,
  pute: wort('pute|truthahn'),
  ente: wort('ente(?!n?rich)|enten'),
  rind: /rind|(^|[^a-zäöüß])kalb/i,   // Kalb ist Rind
  lamm: wort('lamm|schaf(?!garbe)|hammel'),
  ziege: wort('ziege|zicklein'),
  pferd: /pferd/i,
  kaninchen: wort('kaninchen|hase(?!l)'),
  wild: wort('wild(?!reis|lachs|kr(ä|ae)uter)|hirsch|reh(?=[^a-zäöüß]|$|fleisch|herz|keule|leber|gulasch|rücken|hack|niere|pansen)'),
  kaenguru: /k(ä|ae)nguru/i,
  schwein: /schwein/i,
  fisch: /lachs|fisch|kabeljau|thunfisch|forelle|hering|sardin|seelachs|dorsch|makrele|k(ö|oe)hler|scholle|rotbarsch/i,
  lachs: /(^|[^a-zäöüß]|wild)lachs/i,   // nicht Seelachs (andere Fischart)
  kabeljau: /kabeljau|dorsch/i,
  seelachs: /seelachs|k(ö|oe)hler/i,
  forelle: /forelle/i,
  hering: /hering/i,
  sardine: /sardin/i,
  thunfisch: /thunfisch/i,
  insekten: /insekt|mehlwurm|grille|soldatenfliege/i,
  getreide: /reis|nudel|hafer|hirse|dinkel|quinoa|weizen|gerste|roggen|grie(ß|ss)/i,
  ei: /(^|[^a-zäöüß])ei([^a-zäöüß]|$)|eigelb|eiwei(ß|ss)|eierschal/i,
  milch: /quark|joghurt|k(ä|ae)se|milch|sahne|butter/i,
};

// Nur die festen Allergien (für Dashboard und Kennzeichnung)
export function allergeneVon(name) {
  return Object.keys(ERKENNUNG).filter((a) => ERKENNUNG[a].test(name));
}

// Frei gewählte Zutat ("z:Pastinake") erkennen
const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Mehrzahl abschneiden, damit „Kartoffeln“ auch „Kartoffel“ findet
function freiMuster(id) {
  let t = id.slice(2).trim();
  if (t.length > 4) t = t.replace(/(n|s)$/i, '');
  return wort(escRe(t));
}
export function istFrei(id) { return typeof id === 'string' && id.startsWith('z:'); }

// Alle Allergien des Hundes, die in dieser Zutat stecken (feste und frei gewählte)
export function trefferVon(name, allergien = []) {
  return allergien.filter((a) => istFrei(a) ? freiMuster(a).test(name) : ERKENNUNG[a]?.test(name));
}

export function allergieLabel(id) {
  if (istFrei(id)) return id.slice(2);
  return ALLERGIEN.find((x) => x.id === id)?.label || id;
}

// Liste aller Zutaten aus den Rezepten für die Suche „Weitere Zutaten“.
// Fleisch, Fisch, Ei, Milch, Getreide und Wasser fehlen hier, die gibt es als Knöpfe.
export function zutatenListe(rezepte = []) {
  const namen = new Map();
  for (const r of rezepte) for (const z of r.zut || []) {
    const n = kurz(z.name || '');
    if (!n || /^wasser$/i.test(n) || allergeneVon(n).length) continue;
    const key = n.toLowerCase();
    if (!namen.has(key)) namen.set(key, n);
  }
  return [...namen.values()].sort((a, b) => a.localeCompare(b, 'de'));
}

// ---------------------------------------------------------------------
// Ersatzregeln. Reihenfolge zählt: die erste passende Regel gilt.
// aktion: 'tauschen' | 'weglassen' | 'hinweis'
// allergie: eine id oder eine Liste von ids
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
  { allergie: ['fisch', 'lachs'], wenn: (z) => /lachs(ö|oe)l/i.test(z.name), aktion: 'tauschen', quelle: 'Tabelle',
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
// Einzelne Fischsorte: Hinweis bei anderen Fischen (Fische haben sehr ähnliche Eiweiße)
for (const f of ['lachs', 'kabeljau', 'seelachs', 'forelle', 'hering', 'sardine', 'thunfisch']) {
  VERWANDT[f] = { muster: ERKENNUNG.fisch, gruppe: 'andere Fischsorten' };
  VERWANDT_NAME[f] = ALLERGIEN.find((x) => x.id === f).label;
}

function kurz(name) { return name.split(/[,(]/)[0].trim(); }
function anteil(z, r) {
  const summe = r.zut.reduce((s, x) => s + x.menge, 0);
  return summe ? z.menge / summe : 0;
}

// ---------------------------------------------------------------------
// Tausch für Obst, Gemüse und Öle (gilt für alle Allergien, vor allem für
// frei gewählte Zutaten). Die erste Alternative, die der Hund verträgt, wird
// genommen. kcal100 = Durchschnittswert. Mit dem Ernährungsberater bestätigen.
// ---------------------------------------------------------------------
export const TAUSCH = [
  { muster: /pastinak/i, neu: [['Möhre', 36], ['Kürbis', 26]] },
  { muster: /m(ö|oe)hre|karotte/i, neu: [['Pastinake', 60], ['Kürbis', 26]] },
  { muster: /k(ü|ue)rbis/i, neu: [['Möhre', 36], ['Zucchini', 20]] },
  { muster: /zucchini/i, neu: [['Kürbis', 26], ['Möhre', 36]] },
  { muster: /s(ü|ue)(ß|ss)kartoffel/i, neu: [['Kartoffel', 70], ['Kürbis', 26]] },
  { muster: /kartoffel/i, neu: [['Süßkartoffel', 86], ['Pastinake', 60]] },
  { muster: /topinambur/i, neu: [['Pastinake', 60], ['Kartoffel', 70]] },
  { muster: /fenchel|brokkoli|blumenkohl|spinat|mangold/i, neu: [['Zucchini', 20], ['Möhre', 36]] },
  { muster: /rote bete/i, neu: [['Möhre', 36], ['Kürbis', 26]] },
  { muster: /apfel(?!mus|essig)/i, neu: [['Birne', 55]] },
  { muster: /birne/i, neu: [['Apfel', 52]] },
  { muster: /blaubeer|heidelbeer/i, neu: [['Himbeeren', 43]] },
  { muster: /himbeer/i, neu: [['Blaubeeren', 57]] },
  { muster: /leinöl|leinoel/i, neu: [['Hanföl', 900]] },
  { muster: /hanföl|hanfoel|rapsöl|rapsoel/i, neu: [['Leinöl', 900]] },
];

function tauschVorschlag(z, allergien) {
  const t = TAUSCH.find((x) => x.muster.test(z.name));
  if (!t) return null;
  for (const [name, kcal100] of t.neu) {
    if (trefferVon(name, allergien).length) continue;
    const rest = z.name.includes(',') ? z.name.slice(z.name.indexOf(',')) : '';
    return { name: name + rest, menge: z.menge, kcal100, einheit: z.einheit, ersatzFuer: kurz(z.name) };
  }
  return null;
}
// Kleine Beigaben (höchstens 10 % der Menge) dürfen wegfallen, wenn sie
// Obst, Gemüse, Kräuter oder Öl sind. Alles andere bleibt Pflicht.
function darfWeg(z, r) {
  return kategorie(z.name) === 'Obst & Gemüse' || /(ö|oe)l\b|öl$|kräuter|kraeuter|petersilie|kokos/i.test(z.name)
    ? anteil(z, r) <= 0.10 : false;
}

// Rezept für einen Hund anpassen.
// Ergebnis: { geeignet, gruende[], hinweise[], warnungen[], schritteExtra[], zut[] }
export function anpassen(rezept, allergien = []) {
  const res = { geeignet: true, gruende: [], hinweise: [], warnungen: [], schritteExtra: [], zut: [] };
  const gesperrt = (teil, a) => {
    res.geeignet = false;
    res.gruende.push(`${kurz(teil.name)} (${allergieLabel(a)})`);
  };
  for (const z of rezept.zut) {
    const treffer = trefferVon(z.name, allergien);
    // Hinweis-Regeln gelten auch ohne Treffer in der Erkennung
    const hinweis = ERSATZ.find((e) => e.aktion === 'hinweis' && [].concat(e.allergie).some((x) => allergien.includes(x)) && e.wenn(z, rezept));
    if (hinweis) res.hinweise.push(txt(hinweis, z));
    if (!treffer.length) { res.zut.push({ ...z }); continue; }

    let ersetzt = [z];
    for (const a of treffer) {
      const neu = [];
      for (const teil of ersetzt) {
        if (!trefferVon(teil.name, [a]).length) { neu.push(teil); continue; }
        const regel = ERSATZ.find((e) => [].concat(e.allergie).includes(a) && e.aktion !== 'hinweis' && e.wenn(teil, rezept));
        if (regel) {
          res.hinweise.push(txt(regel, teil));
          if (regel.schritt) res.schritteExtra.push(regel.schritt);
          if (regel.aktion === 'tauschen') {
            for (const n of regel.neu) {
              const zusatz = n.behalteZusatz && /gewolft/i.test(teil.name) ? ', gewolft' : '';
              neu.push({ name: n.name + zusatz, menge: round1(teil.menge * n.faktor), kcal100: n.kcal100,
                einheit: n.einheit, ersatzFuer: kurz(teil.name) });
            }
          }
          continue;
        }
        const tausch = tauschVorschlag(teil, allergien);
        if (tausch) {
          res.hinweise.push(`${kurz(teil.name)} ersetzt durch ${kurz(tausch.name)}`);
          neu.push(tausch);
          continue;
        }
        if (darfWeg(teil, rezept)) { res.hinweise.push(`${kurz(teil.name)} weggelassen`); continue; }
        gesperrt(teil, a);
        neu.push(teil);
      }
      ersetzt = neu;
    }
    res.zut.push(...ersetzt);
  }
  // Sicherheitsprüfung: Auch Ersatz-Zutaten dürfen nichts enthalten, was der Hund nicht verträgt
  if (res.geeignet) {
    for (const z of res.zut) {
      const t = trefferVon(z.name, allergien);
      if (t.length) gesperrt(z, t[0]);
    }
  }
  // gleiche Zutaten (z. B. zweimal Wasser) zusammenfassen
  const zus = [];
  for (const z of res.zut) {
    const da = zus.find((x) => x.name === z.name && (x.einheit || 'g') === (z.einheit || 'g'));
    if (da) da.menge = round1(da.menge + z.menge); else zus.push(z);
  }
  res.zut = zus;
  res.gruende = [...new Set(res.gruende)];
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
// Bekannter Mangel: Rezepte markieren, die reich an diesem Stoff sind.
// Ein Rezept gilt als „reich an“, wenn die passenden Zutaten zusammen
// mindestens den Anteil "min" der Rezeptmenge ausmachen.
// Kalzium, Phosphor, Natrium/Kalium und Kupfer fehlen bewusst: Sie stecken
// in (fast) jedem Rezept oder gehören allein in die Hand des Tierarztes.
// Die App dosiert nichts. Zuordnung mit dem Ernährungsberater prüfen.
// ---------------------------------------------------------------------
export const MANGEL = [
  { id: 'magnesium', label: 'Magnesium', muster: /hirse|hafer|spinat|banane/i, min: 0.05 },
  { id: 'eisen', label: 'Eisen', muster: /leber|herz|milz|rind|lamm|pferd|hirsch|(^|[^a-zäöüß])wild(?!reis)/i, min: 0.15 },
  { id: 'zink', label: 'Zink', muster: /rind|lamm|pansen|leber/i, min: 0.15 },
  { id: 'jod', label: 'Jod', muster: /seelachs|kabeljau|dorsch|hering|sardin|makrele|lachs(?!(ö|oe)l)|alge/i, min: 0.10 },
  { id: 'selen', label: 'Selen', muster: /fisch|lachs(?!(ö|oe)l)|kabeljau|hering|sardin|niere|eigelb|(^|[^a-zäöüß])ei([^a-zäöüß]|$)/i, min: 0.10 },
  { id: 'mangan', label: 'Mangan', muster: /hafer|hirse|dinkel|spinat/i, min: 0.05 },
];

// Liefert die Einträge aus MANGEL, für die das Rezept reich ist, mit den Zutaten dazu
export function reichAn(zut = [], mangel = []) {
  const summe = zut.reduce((s, z) => s + (z.menge || 0), 0) || 1;
  const out = [];
  for (const m of MANGEL) {
    if (!mangel.includes(m.id)) continue;
    const treffer = zut.filter((z) => m.muster.test(z.name));
    const menge = treffer.reduce((s, z) => s + (z.menge || 0), 0);
    if (menge / summe >= m.min) out.push({ ...m, zutaten: [...new Set(treffer.map((z) => kurz(z.name)))] });
  }
  return out;
}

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
