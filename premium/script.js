/* ==========================================================================
   Gratwind Kaltfront 3L, Paket Premium (Beispielseite)
   --------------------------------------------------------------------------
   1  Hilfen, Takt und Zeiger
   2  Szenen messen
   3  Filme aus Einzelbildern (Gipfel, Wald)
   4  Regen über der Seite, Wind in den Überschriften, Höhenmesser
   5  Drei Lagen
   6  Wetterlabor
   7  Details: Kamera fährt heran
   8  Hütte
   9  Konfigurator
   10 Takt und Start
   ========================================================================== */
"use strict";

/* ---------- 1 Hilfen, Takt und Zeiger ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const glatt = t => { t = klemm(t); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;

let B = innerWidth, H = innerHeight, schmal = B < 760, dpr = Math.min(2, devicePixelRatio || 1);
let takt = 1;                                    // vergangene Zeit in 60stel Sekunden
const nach = k => ruhig ? 1 : 1 - Math.pow(1 - k, takt);
let tempo = 0;                                   // Scrolltempo in Pixeln pro 60stel Sekunde

const zeiger = { x: -999, y: -999, vx: 0, vy: 0, zeit: 0 };
function zeigerSetzen(x, y) {
  const jetzt = performance.now();
  if (zeiger.zeit && jetzt - zeiger.zeit < 120) {
    const dt = Math.max(8, jetzt - zeiger.zeit);
    zeiger.vx = (x - zeiger.x) / dt * 16; zeiger.vy = (y - zeiger.y) / dt * 16;
  }
  zeiger.x = x; zeiger.y = y; zeiger.zeit = jetzt;
}
addEventListener("pointermove", e => zeigerSetzen(e.clientX, e.clientY), { passive: true });
addEventListener("touchmove", e => { const t = e.touches[0]; if (t) zeigerSetzen(t.clientX, t.clientY); }, { passive: true });

/* ---------- 2 Szenen messen ---------- */
const szenen = {};
$$("[data-szene]").forEach(el => { szenen[el.dataset.szene] = { el, top: 0, h: 0 }; });
const fort = k => { const s = szenen[k]; return klemm((scrollY - s.top) / Math.max(1, s.h - H)); };
const sichtbar = (k, rand = 0) => { const s = szenen[k]; return scrollY + H > s.top - rand && scrollY < s.top + s.h + rand; };

/* Texte mit data-ab und data-bis blenden passend zum Fortschritt ein und aus */
function saetze(buehne) {
  return $$(".satz", buehne).map(el => ({ el, ab: +el.dataset.ab, bis: +el.dataset.bis, o: -1 }));
}
function saetzeSetzen(liste, p) {
  for (const s of liste) {
    let o;
    if (s.ab < 0) o = 1 - glatt((p - (s.bis - .08)) / .08);
    else o = glatt((p - s.ab) / .05) * (1 - glatt((p - (s.bis - .05)) / .05));
    if (Math.abs(o - s.o) > .003) {
      s.o = o;
      s.el.style.setProperty("--o", o.toFixed(3));
      s.el.style.setProperty("--sicht", o < .01 ? "hidden" : "visible");
    }
  }
}

/* ---------- 3 Filme aus Einzelbildern ---------- */
function film(name) {
  const sektion = szenen[name].el, buehne = $(".buehne", sektion);
  const cv = $(".film", buehne), g = cv.getContext("2d");
  const N = +sektion.dataset.bilder, ordner = sektion.dataset.ordner;
  const bilder = new Array(N).fill(null);
  const texte = saetze(buehne), wolke = $(".wolke", buehne);
  let jetzt = 0, schluessel = "", geladen = 0, gestartet = false, blick = 0;

  function laden() {
    if (gestartet) return; gestartet = true;
    const reihe = [], drin = new Set(), minSchritt = schmal ? 2 : 1;
    for (let s = 16; s >= minSchritt; s /= 2) for (let i = 0; i < N; i += s) if (!drin.has(i)) { drin.add(i); reihe.push(i); }
    if (!drin.has(N - 1)) reihe.push(N - 1);
    let pos = 0;
    const weiter = () => {
      if (pos >= reihe.length) return;
      const i = reihe[pos++], img = new Image();
      img.decoding = "async";
      img.onload = () => { bilder[i] = img; if (++geladen === 1) cv.classList.add("bereit"); schluessel = ""; weiter(); };
      img.onerror = weiter;
      img.src = `${ordner}/${String(i).padStart(3, "0")}.avif`;
    };
    for (let k = 0; k < 6; k++) weiter();
  }
  function naechstes(i) {
    if (bilder[i]) return i;
    for (let d = 1; d < N; d++) { if (bilder[i - d]) return i - d; if (bilder[i + d]) return i + d; }
    return -1;
  }
  function groesse() { cv.width = Math.round(B * dpr); cv.height = Math.round(H * dpr); schluessel = ""; }
  function malen(f) {
    const i = Math.floor(f), t = f - i, a = naechstes(i);
    if (a < 0) return;
    const img = bilder[a], W = cv.width, Hh = cv.height;
    const s = Math.max(W / img.naturalWidth, Hh / img.naturalHeight) * 1.06;
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    const x = (W - w) / 2 + blick * (w - W) / 2, y = (Hh - h) / 2;
    g.globalAlpha = 1;
    g.drawImage(img, x, y, w, h);
    if (t > .02 && a === i && bilder[i + 1]) { g.globalAlpha = t; g.drawImage(bilder[i + 1], x, y, w, h); g.globalAlpha = 1; }
  }
  function schritt(p) {
    jetzt += (p - jetzt) * nach(.12);
    if (Math.abs(p - jetzt) < .0002) jetzt = p;
    if (!schmal && zeiger.x > -999) blick += ((zeiger.x / B - .5) * -1.2 - blick) * nach(.05);
    const f = jetzt * (N - 1), k = f.toFixed(3) + "|" + blick.toFixed(3);
    if (k !== schluessel) { malen(f); schluessel = k; }
    saetzeSetzen(texte, jetzt);
    if (wolke) {
      const w = wolke.classList.contains("wolke-auf") ? 1 - glatt(jetzt / .1) : glatt((jetzt - .86) / .13);
      wolke.style.setProperty("--wolke", w.toFixed(3));
    }
    return jetzt;
  }
  return { laden, groesse, schritt, get geladen() { return geladen; } };
}
const gipfel = film("gipfel"), wald = film("wald");

/* ---------- 4 Regen über der Seite, Wind, Höhenmesser ---------- */
const regen = (() => {
  const cv = $("#regen"), g = cv.getContext("2d");
  const striche = [];
  let staerke = 0, ziel = 0, wind = 0, windZiel = 0;
  function groesse() {
    cv.width = Math.round(B * dpr); cv.height = Math.round(H * dpr);
    const n = ruhig ? 0 : (schmal ? 140 : 320);
    striche.length = 0;
    for (let i = 0; i < n; i++) striche.push(neu({}, true));
  }
  function neu(s, irgendwo) {
    s.x = Math.random() * (B + 200) - 100; s.y = irgendwo ? Math.random() * H : -20 - Math.random() * 60;
    s.v = 14 + Math.random() * 12; s.l = .6 + Math.random() * .8; s.a = .15 + Math.random() * .35; s.schwelle = Math.random();
    return s;
  }
  function schritt(z, w) {
    ziel = z; windZiel = w;
    staerke += (ziel - staerke) * nach(.05);
    // Wind: Grundwind der Szene, Maus links oder rechts, Scrolltempo
    const maus = zeiger.x > -999 ? (zeiger.x / B - .5) * 6 : 0;
    wind += ((windZiel + maus + klemm(tempo * .05, -3, 3)) - wind) * nach(.04);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, B, H);
    if (staerke < .01) return;
    g.lineCap = "round";
    g.strokeStyle = "rgba(220,230,238,1)";
    for (const s of striche) {
      s.y += s.v * takt; s.x += wind * s.v * .12 * takt;
      if (s.y > H + 30 || s.x < -120 || s.x > B + 120) neu(s, false);
      if (s.schwelle > staerke) continue;
      const len = s.v * s.l * 1.6;
      g.globalAlpha = s.a * Math.min(1, staerke * 1.4);
      g.lineWidth = s.l * 1.3;
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - wind * len * .12, s.y - len); g.stroke();
    }
    g.globalAlpha = 1;
  }
  return { groesse, schritt };
})();

const wurzel = document.documentElement;
let breite = 100;
function windSchrift() {
  const ziel = ruhig ? 100 : 100 + klemm(Math.abs(tempo) * 1.1, 0, 38);
  breite += (ziel - breite) * nach(ziel > breite ? .25 : .06);
  if (Math.abs(breite - (windSchrift.alt || 0)) > .3) { windSchrift.alt = breite; wurzel.style.setProperty("--breite", breite.toFixed(1) + "%"); }
}

const hoehe = $("#hoehe"), hoeheZahl = $("#hoeheZahl"), hoeheOrt = $("#hoeheOrt");
let hoeheJetzt = 2962, ortAlt = "";
function hoehenmesser() {
  let ziel = null, ort = "";
  const y = scrollY;
  if (y < szenen.wald.top) { const p = fort("gipfel"); ziel = mix(2962, 2700, glatt((p - .84) / .16)); ort = p > .86 ? "In den Wolken" : "Gipfel"; }
  else if (y < szenen.lagen.top - H * .5) { const p = fort("wald"); ziel = mix(1680, 1290, p); ort = "Bergwald"; }
  else if (y > szenen.huette.top - H * .5 && y < szenen.huette.top + szenen.huette.h - H * .6) { ziel = 1240; ort = "Hütte"; }
  hoehe.classList.toggle("weg", ziel === null);
  if (ziel === null) return;
  hoeheJetzt += (ziel - hoeheJetzt) * nach(.08);
  hoeheZahl.textContent = Math.round(hoeheJetzt).toLocaleString("de-DE");
  if (ort !== ortAlt) { ortAlt = ort; hoeheOrt.textContent = ort; }
}

/* ---------- 5 Drei Lagen ---------- */
const lagen = (() => {
  const cv = $("#lagenBild"), g = cv.getContext("2d");
  const texte = $$(".lagen-text li"), zahl = $(".lagen-zahl"), saeule = $("#saeule");
  const quellen = ["../bilder/stoff-aussen.avif", "../bilder/stoff-membran.avif", "../bilder/stoff-innen.avif"];
  const stoffe = quellen.map(q => { const i = new Image(); i.src = q; return i; });
  const DICKE = [7, 2, 5], KANTE = ["#9C3A1D", "#BFC4C6", "#2B2E31"];
  const tropfen = [], dampf = [];
  let geo = null, jetzt = 0, offen = 0;

  function groesse() { cv.width = Math.round(B * dpr); cv.height = Math.round(H * dpr); }
  function ecken(i) { // obere Ecke einer Lage
    const { O, u, v } = geo; const versatz = [-1, 0, 1][i] * geo.abstand;
    return { x: O.x, y: O.y + versatz };
  }
  function punkt(i, a, b) { const o = ecken(i), { u, v } = geo; return { x: o.x + a * u.x + b * v.x, y: o.y + a * u.y + b * v.y }; }

  function lage(i) {
    const o = ecken(i), { u, v } = geo, d = DICKE[i];
    // Seitenkanten (vorne links und vorne rechts)
    const r = { x: o.x + u.x, y: o.y + u.y }, un = { x: o.x + u.x + v.x, y: o.y + u.y + v.y }, l = { x: o.x + v.x, y: o.y + v.y };
    g.fillStyle = KANTE[i];
    g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(un.x, un.y); g.lineTo(un.x, un.y + d); g.lineTo(l.x, l.y + d); g.closePath(); g.fill();
    g.globalAlpha = .8;
    g.beginPath(); g.moveTo(un.x, un.y); g.lineTo(r.x, r.y); g.lineTo(r.x, r.y + d); g.lineTo(un.x, un.y + d); g.closePath(); g.fill();
    g.globalAlpha = 1;
    // Oberfläche mit Stoff
    g.save();
    g.setTransform(u.x * dpr, u.y * dpr, v.x * dpr, v.y * dpr, o.x * dpr, o.y * dpr);
    if (i === 1) g.globalAlpha = .9;
    if (stoffe[i].complete && stoffe[i].naturalWidth) g.drawImage(stoffe[i], 0, 0, 1, 1);
    else { g.fillStyle = KANTE[i]; g.fillRect(0, 0, 1, 1); }
    // Licht von oben links
    const licht = g.createLinearGradient(0, 0, 1, 1);
    licht.addColorStop(0, "rgba(255,255,255,.16)"); licht.addColorStop(1, "rgba(0,0,0,.28)");
    g.globalAlpha = 1; g.fillStyle = licht; g.fillRect(0, 0, 1, 1);
    g.restore();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function neuerTropfen() {
    const a = .08 + Math.random() * .84, b = .08 + Math.random() * .84;
    return { a, b, y: -20 - Math.random() * H * .4, v: 9 + Math.random() * 5, zustand: 0, zeit: 0, richtung: Math.random() < .5 ? 0 : 1, x: 0 };
  }
  function neuerDampf() { return { a: .1 + Math.random() * .8, b: .1 + Math.random() * .8, hoch: 0, v: .5 + Math.random() * .7, r: 1.2 + Math.random() * 2.2 }; }

  function schritt(p) {
    jetzt += (p - jetzt) * nach(.1);
    if (Math.abs(p - jetzt) < .0003) jetzt = p;
    offen = glatt((jetzt - .06) / .22) * (1 - glatt((jetzt - .8) / .12));
    const s = schmal ? Math.min(B * .35, H * .22) : Math.min(B * .24, H * .34);
    const cx = B * .5, cy = schmal ? H * .47 : H * .55;
    const u = { x: s * .866, y: s * .5 }, v = { x: -s * .866, y: s * .5 };
    geo = { O: { x: cx, y: cy - s * .5 }, u, v, abstand: offen * H * (schmal ? .08 : .17) };

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, B, H);
    lage(2); lage(1); lage(0);

    // Dampf steigt von innen durch alle Lagen nach oben
    if (!ruhig && offen > .2 && dampf.length < (schmal ? 26 : 50)) dampf.push(neuerDampf());
    for (let i = dampf.length - 1; i >= 0; i--) {
      const d = dampf[i], start = punkt(2, d.a, d.b);
      d.hoch += d.v * takt;
      const y = start.y - d.hoch, alpha = Math.min(1, d.hoch / 30) * (1 - klemm((d.hoch - geo.abstand * 2 - 60) / 80));
      if (alpha <= 0 && d.hoch > 40) { dampf.splice(i, 1); continue; }
      g.globalAlpha = alpha * .55 * offen;
      g.fillStyle = "#E8F1F5";
      g.beginPath(); g.arc(start.x + Math.sin(d.hoch * .05 + d.a * 9) * 4, y, d.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;

    // Regen trifft die oberste Lage, perlt und rollt über die Kante ab
    if (!ruhig && tropfen.length < (schmal ? 22 : 40)) tropfen.push(neuerTropfen());
    g.strokeStyle = "rgba(205,228,240,.85)"; g.fillStyle = "rgba(210,232,244,.95)";
    for (let i = tropfen.length - 1; i >= 0; i--) {
      const t = tropfen[i];
      if (t.zustand === 0) { // fällt
        const ziel = punkt(0, t.a, t.b);
        t.y += t.v * takt; t.x = ziel.x;
        if (t.y >= ziel.y) { t.y = ziel.y; t.zustand = 1; t.zeit = 0; }
        g.lineWidth = 1.6; g.beginPath(); g.moveTo(t.x, t.y - 16); g.lineTo(t.x, t.y); g.stroke();
      } else if (t.zustand === 1) { // perlt und rollt Richtung Vorderkante
        t.zeit += takt;
        if (t.zeit > 18) { if (t.richtung) t.a += .012 * takt; else t.b += .012 * takt; }
        const q = punkt(0, t.a, t.b); t.x = q.x; t.y = q.y;
        const r = 2.2 + Math.min(1.4, t.zeit * .05);
        g.beginPath(); g.ellipse(t.x, t.y - r * .4, r, r * .7, 0, 0, Math.PI * 2); g.fill();
        if (t.a > 1 || t.b > 1) { t.zustand = 2; t.v = 2; }
      } else { // fällt an der Kante herunter
        t.v += .5 * takt; t.y += t.v * takt;
        g.lineWidth = 1.4; g.beginPath(); g.moveTo(t.x, t.y - 8); g.lineTo(t.x, t.y); g.stroke();
        if (t.y > H + 20) tropfen.splice(i, 1);
      }
    }

    // Texte an den Lagen
    const aktiv = jetzt < .44 ? 0 : jetzt < .62 ? 1 : 2;
    texte.forEach((li, i) => {
      const o = ecken(i), rechts = o.x + u.x + 34, hoehe = o.y + u.y - 30;
      const sichtbar = schmal ? (i === aktiv ? offen : 0) : offen * (i === aktiv ? 1 : .42);
      li.style.setProperty("--o", sichtbar.toFixed(3));
      if (!schmal) li.style.transform = `translate(${rechts.toFixed(0)}px, ${hoehe.toFixed(0)}px)`;
    });
    const z = glatt((jetzt - .82) / .08);
    zahl.style.setProperty("--o", z.toFixed(3));
    saeule.textContent = Math.round(glatt((jetzt - .83) / .12) * 28000).toLocaleString("de-DE");
  }
  return { groesse, schritt };
})();

/* ---------- 6 Wetterlabor ---------- */
const labor = (() => {
  const sektion = szenen.labor.el, cv = $("#laborWetter"), g = cv.getContext("2d");
  const jacke = $(".labor-jacke"), knoepfe = $$(".wetter button");
  const mNieder = $("#mNieder"), mWind = $("#mWind");
  const maske = { w: 180, h: 240, daten: null };
  const teile = [], laeufer = [];
  let art = "regen", jr = null, Wc = 0, Hc = 0, letzteMessung = 0;

  // Maske der Jacke laden, um Treffer zu erkennen
  const mimg = new Image();
  mimg.onload = () => {
    const c = document.createElement("canvas"); c.width = maske.w; c.height = maske.h;
    const x = c.getContext("2d"); x.drawImage(mimg, 0, 0, maske.w, maske.h);
    maske.daten = x.getImageData(0, 0, maske.w, maske.h).data;
  };
  mimg.src = "../bilder/jacke-glut-maske.png";
  function trifft(x, y) {
    if (!maske.daten || !jr) return false;
    const mx = Math.floor((x - jr.left) / jr.width * maske.w), my = Math.floor((y - jr.top) / jr.height * maske.h);
    if (mx < 0 || my < 0 || mx >= maske.w || my >= maske.h) return false;
    return maske.daten[(my * maske.w + mx) * 4 + 3] > 140;
  }

  knoepfe.forEach(k => k.addEventListener("click", () => {
    art = k.dataset.wetter;
    knoepfe.forEach(x => x.setAttribute("aria-checked", String(x === k)));
  }));

  function groesse() {
    const r = cv.getBoundingClientRect(); Wc = r.width; Hc = r.height;
    cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr);
  }
  function neu(t) {
    t.art = art; t.x = Math.random() * (Wc + 300) - 150; t.y = -20 - Math.random() * 80;
    t.v = art === "schnee" ? 1.2 + Math.random() * 1.4 : 13 + Math.random() * 9;
    t.r = art === "schnee" ? 1.5 + Math.random() * 2.5 : .8 + Math.random() * .7;
    t.vx = 0; t.phase = Math.random() * 6.3; t.lebt = true;
    return t;
  }
  function spritzer(x, y, n) {
    for (let i = 0; i < n; i++) teile.push({ art: "spritz", x, y, vx: (Math.random() - .5) * 5, vy: -1.5 - Math.random() * 3, r: .8 + Math.random(), leben: 22 });
  }

  function schritt(p, zeit) {
    const rr = $(".labor .buehne").getBoundingClientRect();
    const j = jacke.getBoundingClientRect();
    jr = { left: j.left - rr.left, top: j.top - rr.top, width: j.width, height: j.height };
    const menge = ruhig ? .15 : .12 + .88 * glatt(p / .75);
    const basisWind = art === "sturm" ? 2.2 + menge * 3 : art === "schnee" ? .6 : .5 + menge * .8;
    const mausWind = zeiger.x > -999 ? (zeiger.x / B - .5) * 3 : 0;
    const wind = basisWind + mausWind;
    const ziel = Math.round((schmal ? 160 : 380) * menge * (art === "sturm" ? 1.25 : art === "schnee" ? .8 : 1));
    let anzahl = 0;
    for (const t of teile) if (t.art !== "spritz") anzahl++;
    for (let i = anzahl; i < ziel; i++) teile.push(neu({}));

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, Wc, Hc);
    const R = schmal ? 80 : 130;
    let ueberzaehlig = Math.max(0, anzahl - ziel);
    for (let i = teile.length - 1; i >= 0; i--) {
      const t = teile[i];
      if (t.art === "spritz") {
        t.vy += .35 * takt; t.x += t.vx * takt; t.y += t.vy * takt; t.leben -= takt;
        g.globalAlpha = klemm(t.leben / 22) * .9; g.fillStyle = "#DCEAF2";
        g.beginPath(); g.arc(t.x, t.y, t.r, 0, 6.3); g.fill();
        if (t.leben <= 0) teile.splice(i, 1);
        continue;
      }
      // Zeigerwind
      if (zeiger.x > -999) {
        const dx = t.x - (zeiger.x - rr.left), dy = t.y - (zeiger.y - rr.top), ab = Math.hypot(dx, dy);
        if (ab < R && ab > 0) t.vx += (zeiger.vx * .25 + dx / ab * 1.2) * (1 - ab / R);
      }
      t.vx *= .92;
      const schnee = t.art === "schnee";
      t.x += (t.vx + wind * (schnee ? 1.2 : t.v * .1) + (schnee ? Math.sin(zeit * .002 + t.phase) * .6 : 0)) * takt;
      t.y += t.v * takt;
      if (trifft(t.x, t.y)) {
        if (schnee) { if (laeufer.length < 140) laeufer.push({ x: t.x, y: t.y, r: t.r, leben: 160, schnee: true }); }
        else { spritzer(t.x, t.y, 2); if (laeufer.length < 90 && Math.random() < .35) laeufer.push({ x: t.x, y: t.y, r: 1.6, leben: 220, schnee: false }); }
        if (ueberzaehlig > 0) { teile.splice(i, 1); ueberzaehlig--; } else neu(t);
        continue;
      }
      if (t.y > Hc + 20 || t.x < -200 || t.x > Wc + 200) { if (ueberzaehlig > 0) { teile.splice(i, 1); ueberzaehlig--; } else neu(t); continue; }
      if (schnee) {
        g.globalAlpha = .85; g.fillStyle = "#F4F7FA";
        g.beginPath(); g.arc(t.x, t.y, t.r, 0, 6.3); g.fill();
      } else {
        const len = t.v * 1.3, schraeg = wind * t.v * .1;
        g.globalAlpha = .55; g.strokeStyle = "#CFE2EE"; g.lineWidth = t.r;
        g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x - schraeg * 1.3, t.y - len); g.stroke();
      }
    }
    // Wasser läuft an der Jacke herunter, Schnee bleibt kurz liegen
    for (let i = laeufer.length - 1; i >= 0; i--) {
      const l = laeufer[i];
      l.leben -= takt;
      if (l.schnee) { l.y += .05 * takt; }
      else {
        const ny = l.y + 1.6 * takt;
        if (trifft(l.x, ny)) l.y = ny;
        else if (trifft(l.x - 2, ny)) { l.x -= 2; l.y = ny; }
        else if (trifft(l.x + 2, ny)) { l.x += 2; l.y = ny; }
        else { teile.push({ art: "spritz", x: l.x, y: l.y, vx: 0, vy: 2, r: 1.6, leben: 40 }); l.leben = 0; }
      }
      if (l.leben <= 0) { laeufer.splice(i, 1); continue; }
      g.globalAlpha = klemm(l.leben / 40) * (l.schnee ? .9 : .75);
      g.fillStyle = l.schnee ? "#FFFFFF" : "#E4F1F8";
      g.beginPath(); g.ellipse(l.x, l.y, l.r, l.schnee ? l.r : l.r * 1.4, 0, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
    zeiger.vx *= .9; zeiger.vy *= .9;

    if (zeit - letzteMessung > 120) {
      letzteMessung = zeit;
      const nieder = art === "schnee" ? 1 + menge * 14 : art === "sturm" ? 8 + menge * 62 : 2 + menge * 38;
      mNieder.textContent = Math.round(nieder);
      mWind.textContent = Math.round(Math.abs(wind) * (art === "sturm" ? 22 : 16));
    }
  }
  return { groesse, schritt };
})();

/* ---------- 7 Details: Kamera fährt heran ---------- */
const details = (() => {
  const rahmen = $(".details-rahmen"), kamera = $("#kamera"), ziel = $("#ziel"), titel = $(".details-titel");
  const karten = $$(".details-liste li").map(li => { const [x, y, z] = li.dataset.punkt.split(",").map(Number); return { li, x, y, z, o: -1 }; });
  // Haltepunkte: Übersicht, vier Stellen, Übersicht
  const halt = [{ x: .5, y: .5, z: 1, von: 0, bis: .06 }];
  karten.forEach((k, i) => halt.push({ x: k.x, y: k.y, z: k.z, von: .14 + i * .18, bis: .23 + i * .18 }));
  halt.push({ x: .5, y: .5, z: 1, von: .9, bis: 1 });
  let jetzt = 0, Fw = 0, Fh = 0;
  function groesse() { Fw = rahmen.clientWidth; Fh = rahmen.clientHeight; }
  function lage(p) {
    for (let i = 0; i < halt.length; i++) {
      const a = halt[i];
      if (p <= a.bis) {
        if (p >= a.von || i === 0) return { x: a.x, y: a.y, z: a.z, halt: i };
        const b = halt[i - 1], t = glatt((p - b.bis) / (a.von - b.bis));
        return { x: mix(b.x, a.x, t), y: mix(b.y, a.y, t), z: mix(b.z, a.z, t), halt: -1, t, i };
      }
    }
    const l = halt[halt.length - 1]; return { x: l.x, y: l.y, z: l.z, halt: halt.length - 1 };
  }
  function schritt(p) {
    jetzt += (p - jetzt) * nach(.1);
    if (Math.abs(p - jetzt) < .0003) jetzt = p;
    const L = lage(jetzt);
    const tx = Fw / 2 - L.x * Fw * L.z, ty = Fh / 2 - L.y * Fh * L.z;
    kamera.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${L.z.toFixed(4)})`;
    kamera.style.setProperty("--zoom", L.z.toFixed(3));
    ziel.style.left = (L.x * 100) + "%"; ziel.style.top = (L.y * 100) + "%";
    const imZoom = L.halt > 0 && L.halt < halt.length - 1;
    ziel.style.setProperty("--zielO", imZoom ? "1" : "0");
    karten.forEach((k, i) => {
      const h = halt[i + 1];
      const o = glatt((jetzt - (h.von - .04)) / .04) * (1 - glatt((jetzt - h.bis) / .04));
      if (Math.abs(o - k.o) > .003) { k.o = o; k.li.style.setProperty("--o", o.toFixed(3)); k.li.style.setProperty("--sicht", o < .01 ? "hidden" : "visible"); }
    });
    titel.style.setProperty("--titel", (1 - glatt((jetzt - .06) / .06) + glatt((jetzt - .88) / .06)).toFixed(3));
  }
  return { groesse, schritt };
})();

/* ---------- 8 Hütte ---------- */
const huette = (() => {
  const buehne = $(".huette .buehne"), text = $(".huette-text");
  let jetzt = 0;
  function schritt(p) {
    jetzt += (p - jetzt) * nach(.1);
    buehne.style.setProperty("--hz", mix(1.25, 1.02, glatt(jetzt / .8)).toFixed(4));
    buehne.style.setProperty("--licht", glatt((jetzt - .15) / .4).toFixed(3));
    text.style.setProperty("--o", glatt((jetzt - .25) / .15).toFixed(3));
    return jetzt;
  }
  return { schritt };
})();

/* ---------- 9 Konfigurator ---------- */
const konfBild = $("#konfBild"), farbName = $("#farbName"), korb = $("#korb");
const form = $("#konfForm"), meldung = $("#konfMeldung");
let imKorb = 0;
$$("input[name=farbe]").forEach(inp => inp.addEventListener("change", () => {
  const f = inp.value, alt = $$(".konf-jacke", konfBild);
  farbName.textContent = inp.dataset.name;
  const neu = new Image();
  neu.className = "maskiert konf-jacke neu";
  neu.width = 900; neu.height = 1200;
  neu.alt = "Kaltfront 3L in " + inp.dataset.name;
  neu.style.setProperty("--maske", `url(../bilder/jacke-${f}-maske.png)`);
  // Die neue Farbe breitet sich von der gewählten Farbe aus
  const r = konfBild.getBoundingClientRect(), k = inp.parentElement.getBoundingClientRect();
  neu.style.setProperty("--cx", klemm((k.left + k.width / 2 - r.left) / r.width * 100, 0, 100) + "%");
  neu.style.setProperty("--cy", klemm((k.top + k.height / 2 - r.top) / r.height * 100, 0, 100) + "%");
  neu.src = `../bilder/jacke-${f}.avif`;
  neu.onload = () => {
    konfBild.appendChild(neu);
    setTimeout(() => { alt.forEach(a => a.remove()); neu.classList.remove("neu"); }, ruhig ? 30 : 950);
  };
}));
form.addEventListener("submit", e => {
  e.preventDefault();
  const daten = new FormData(form);
  const knopf = $("#inKorb"), start = knopf.getBoundingClientRect(), ziel = korb.getBoundingClientRect();
  const fertig = () => {
    imKorb++; korb.textContent = imKorb; korb.classList.remove("hupf"); void korb.offsetWidth; korb.classList.add("hupf");
    meldung.textContent = `Kaltfront 3L in ${$("input[name=farbe]:checked").dataset.name}, ${daten.get("schnitt") === "damen" ? "Damen" : "Herren"} ${daten.get("groesse")} liegt im Warenkorb. Das ist eine Beispielseite, es wird nichts bestellt.`;
  };
  if (ruhig) return fertig();
  // Ein Punkt fliegt in den Warenkorb
  const punkt = document.createElement("span"); punkt.className = "flug"; document.body.appendChild(punkt);
  const x0 = start.left + start.width / 2, y0 = start.top + start.height / 2, x1 = ziel.left + ziel.width / 2, y1 = ziel.top + ziel.height / 2;
  const t0 = performance.now();
  (function flug(t) {
    const k = klemm((t - t0) / 700), e2 = 1 - Math.pow(1 - k, 3);
    punkt.style.left = mix(x0, x1, e2) + "px";
    punkt.style.top = (mix(y0, y1, e2) - Math.sin(k * Math.PI) * 140) + "px";
    if (k < 1) requestAnimationFrame(flug); else { punkt.remove(); fertig(); }
  })(t0);
});

/* ---------- 10 Takt und Start ---------- */
function messen() {
  B = innerWidth; H = innerHeight; schmal = B < 760; dpr = Math.min(2, devicePixelRatio || 1);
  for (const k in szenen) { const s = szenen[k]; s.top = s.el.getBoundingClientRect().top + scrollY; s.h = s.el.offsetHeight; }
  gipfel.groesse(); wald.groesse(); regen.groesse(); lagen.groesse(); labor.groesse(); details.groesse();
}
let altZeit = 0, altY = scrollY;
function rahmen(zeit) {
  takt = altZeit ? klemm((zeit - altZeit) / 16.7, .25, 40) : 1; altZeit = zeit;
  const y = scrollY;
  tempo = tempo * .75 + klemm((y - altY) / takt, -120, 120) * .25; altY = y;

  // Regenstärke und Grundwind je nach Ort
  let regenZiel = 0, windZiel = 0;
  if (sichtbar("gipfel")) { const p = gipfel.schritt(fort("gipfel")); regenZiel = 1 - glatt((p - .88) / .1) * .6; windZiel = 2.6; }
  if (sichtbar("wald")) { const p = wald.schritt(fort("wald")); if (y >= szenen.wald.top - H * .5) { regenZiel = .75; windZiel = .6; } }
  if (sichtbar("lagen")) { lagen.schritt(fort("lagen")); if (y >= szenen.lagen.top - H * .5) { regenZiel = .12; windZiel = .4; } }
  if (sichtbar("labor")) { labor.schritt(fort("labor"), zeit); if (y >= szenen.labor.top - H * .5) regenZiel = 0; }
  if (sichtbar("details")) { details.schritt(fort("details")); if (y >= szenen.details.top - H * .5) { regenZiel = .2; windZiel = .8; } }
  if (sichtbar("huette")) { const p = huette.schritt(fort("huette")); if (y >= szenen.huette.top - H * .5) { regenZiel = .7 * (1 - glatt((p - .05) / .45)); windZiel = .3; } }
  if (y > szenen.huette.top + szenen.huette.h - H) regenZiel = 0;
  regen.schritt(regenZiel, windZiel);
  windSchrift();
  hoehenmesser();
  requestAnimationFrame(rahmen);
}
let warte;
let breiteAlt = innerWidth;
addEventListener("resize", () => {
  clearTimeout(warte);
  // Auf dem Handy ändert die Adressleiste nur die Höhe: dann nicht alles neu aufbauen
  warte = setTimeout(() => { if (innerWidth !== breiteAlt || Math.abs(innerHeight - H) > 120) { breiteAlt = innerWidth; messen(); } }, 150);
});
messen();
gipfel.laden();
// Wald nachladen, sobald der Gipfel grob da ist oder man in seine Nähe kommt
(function waldVorbereiten() {
  if (gipfel.geladen > 20 || scrollY > szenen.gipfel.top + szenen.gipfel.h * .4) wald.laden();
  else setTimeout(waldVorbereiten, 400);
})();
if (document.fonts) document.fonts.ready.then(messen);
addEventListener("load", messen);
requestAnimationFrame(rahmen);
