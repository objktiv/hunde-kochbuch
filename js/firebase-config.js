// =====================================================================
// HIER IHRE FIREBASE-DATEN EINTRAGEN (siehe ANLEITUNG, Schritt 3)
// (Eingetragen am 29.11.2026.) Solange firebaseConfig = null ist, läuft die App im Demo-Modus:
// alles bleibt nur auf dem jeweiligen Gerät, jeder 10-stellige Code geht.
// Der API-Schlüssel ist kein Geheimnis, er darf hier stehen.
// =====================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyBbAoBzWQB0MxI1jKhEsPBydq6GwVPTc7k",
  authDomain: "objktiv-kochbuch.firebaseapp.com",
  projectId: "objktiv-kochbuch",
  storageBucket: "objktiv-kochbuch.firebasestorage.app",
  messagingSenderId: "211980351910",
  appId: "1:211980351910:web:5161303f769ac667047767"
};
/* Beispiel – aus der Firebase-Konsole kopieren (Projekteinstellungen → Ihre Apps → Web-App):
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "ihr-projekt.firebaseapp.com",
  projectId: "ihr-projekt",
  storageBucket: "ihr-projekt.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
*/

// Ihre eigene E-Mail-Adresse: nur damit dürfen Sie in der Verwaltung
// (admin.html) Rezepte hochladen und Codes erzeugen.
// Dieselbe Adresse muss auch in firestore.rules stehen.
export const ADMIN_EMAIL = 'objktiv-fotografie@outlook.de';

// App Check (reCAPTCHA Enterprise), optional aber empfohlen. Leer = aus.
export const APP_CHECK_SITE_KEY = '';

// Link zum Anleitungs-Video "Aufs Handy holen". Leer = Knopf wird nicht gezeigt.
export const VIDEO_URL = '';

// Kontakt für Hilfe-Seite
export const KONTAKT_EMAIL = 'objktiv-fotografie@outlook.de';
