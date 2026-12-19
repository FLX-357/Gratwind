/* Gratwind Kaltfront 3L, Paket Mittel. Reines JS, keine Bibliotheken. */
(() => {
  'use strict';

  const doc = document.documentElement;
  doc.classList.add('js');

  const ruhigAbfrage = matchMedia('(prefers-reduced-motion: reduce)');
  let ruhig = ruhigAbfrage.matches;
  const zahlFormat = new Intl.NumberFormat('de-DE');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* Kopf, Fortschritt, Parallaxe */
  const kopf = $('#kopf');
  const fortschritt = $('.fortschritt');
  const videoHuelle = $('.start-video-huelle');
  const startInhalt = $('.start-inhalt');
  const parallaxe = $$('[data-parallaxe]');
  let geplant = false;

  function rahmen() {
    geplant = false;
    const y = window.scrollY;
    const h = window.innerHeight;
    kopf.classList.toggle('gescrollt', y > 40);
    const max = doc.scrollHeight - h;
    fortschritt.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;

    if (ruhig) return;

    if (y < h * 1.3) {
      videoHuelle.style.transform = `translate3d(0, ${(y * 0.32).toFixed(1)}px, 0)`;
      startInhalt.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0)`;
      startInhalt.style.opacity = String(Math.max(0, 1 - y / (h * 0.8)).toFixed(3));
    }

    for (const el of parallaxe) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -200 || box.top > h + 200) continue;
      const faktor = parseFloat(el.dataset.parallaxe) || 0.1;
      const abstand = box.top + box.height / 2 - h / 2;
      el.style.transform = `translate3d(0, ${(-abstand * faktor).toFixed(1)}px, 0)`;
    }
  }
  function planen() {
    if (!geplant) {
      geplant = true;
      requestAnimationFrame(rahmen);
    }
  }
  addEventListener('scroll', planen, { passive: true });
  addEventListener('resize', planen);
  rahmen();

  function ruheAnwenden() {
    if (!ruhig) return;
    videoHuelle.style.transform = '';
    startInhalt.style.transform = '';
    startInhalt.style.opacity = '';
    parallaxe.forEach((el) => { el.style.transform = ''; });
  }
  ruhigAbfrage.addEventListener?.('change', (e) => {
    ruhig = e.matches;
    ruheAnwenden();
    planen();
  });

  /* Sanftes Einblenden */
  const einblenden = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (e.isIntersecting) {
        e.target.classList.add('sichtbar');
        einblenden.unobserve(e.target);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  $$('[data-reveal]').forEach((el) => einblenden.observe(el));

  /* Zahlen zählen hoch, zeitbasiert */
  function hochzaehlen(el) {
    const ziel = Number(el.dataset.ziel);
    const anzeige = $('.zahl-wert', el);
    if (ruhig) {
      anzeige.textContent = zahlFormat.format(ziel);
      return;
    }
    const dauer = 1800;
    const start = performance.now();
    const schritt = (jetzt) => {
      const t = Math.min(1, (jetzt - start) / dauer);
      const kurve = 1 - Math.pow(1 - t, 4);
      anzeige.textContent = zahlFormat.format(Math.round(ziel * kurve));
      if (t < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
    setTimeout(() => { anzeige.textContent = zahlFormat.format(ziel); }, dauer + 150);
  }
  const zahlen = $$('.zahl[data-ziel]');
  if (!ruhig) zahlen.forEach((el) => { $('.zahl-wert', el).textContent = '0'; });
  const zaehler = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (e.isIntersecting) {
        hochzaehlen(e.target);
        zaehler.unobserve(e.target);
      }
    }
  }, { threshold: 0.6 });
  zahlen.forEach((el) => zaehler.observe(el));

  /* Balken wachsen */
  const balkenBlock = $('#balken-block');
  if (balkenBlock) {
    new IntersectionObserver((eintraege, beobachter) => {
      if (eintraege.some((e) => e.isIntersecting)) {
        balkenBlock.classList.add('an');
        beobachter.disconnect();
      }
    }, { threshold: 0.3 }).observe(balkenBlock);
  }

  /* Merkmale: Jacke steht, Punkte zeigen die Stelle */
  const merkmale = $$('.merkmal');
  const punkte = $$('.punkt');
  function aktivSetzen(index) {
    merkmale.forEach((m, i) => m.classList.toggle('ist-aktiv', i === index));
    punkte.forEach((p, i) => {
      p.classList.toggle('ist-aktiv', i === index);
      p.setAttribute('aria-pressed', i === index ? 'true' : 'false');
    });
  }
  aktivSetzen(0);
  const merkmalBeobachter = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      if (e.isIntersecting) aktivSetzen(merkmale.indexOf(e.target));
    }
  }, { rootMargin: '-48% 0px -48% 0px' });
  merkmale.forEach((m) => merkmalBeobachter.observe(m));
  punkte.forEach((p) => {
    const ziel = merkmale[Number(p.dataset.index)];
    const name = $('.punkt-name', p).textContent;
    p.setAttribute('aria-label', `${name}: zur Beschreibung springen`);
    p.addEventListener('click', () => {
      aktivSetzen(Number(p.dataset.index));
      ziel.scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth', block: 'center' });
      ziel.focus({ preventScroll: true });
    });
  });

  /* Farbwahl, Schnitt, Größe */
  const konfig = $('#konfig');
  const buehne = $('.buehne');
  const jacken = $$('.buehne-jacke');
  const farbeWert = $('#farbe-wert');
  const auswahlText = $('#konfig-auswahl');
  const farbNamen = { glut: 'Glut', gletscher: 'Gletscher', basalt: 'Basalt' };

  function auswahl() {
    const d = new FormData(konfig);
    return {
      farbe: d.get('farbe') || 'glut',
      schnitt: d.get('schnitt') || 'Herren',
      groesse: d.get('groesse') || 'M',
    };
  }
  function konfigZeigen() {
    const a = auswahl();
    buehne.dataset.farbe = a.farbe;
    jacken.forEach((j) => j.classList.toggle('ist-aktiv', j.dataset.farbe === a.farbe));
    farbeWert.textContent = farbNamen[a.farbe];
    auswahlText.textContent = `${farbNamen[a.farbe]}, ${a.schnitt}schnitt, Größe ${a.groesse}`;
  }
  konfig.addEventListener('change', konfigZeigen);
  konfigZeigen();

  /* Demo-Warenkorb */
  const korb = [];
  const korbAnzahl = $('#korb-anzahl');
  const korbZahl = $('#korb-zahl');
  const korbKnopf = $('#korb-knopf');
  const korbPanel = $('#korb-panel');
  const korbListe = $('#korb-liste');
  const korbLeer = $('#korb-leer');
  const toast = $('#toast');
  let toastZeit;

  function meldung(text) {
    clearTimeout(toastZeit);
    toast.textContent = text;
    toast.classList.add('zeigen');
    toastZeit = setTimeout(() => toast.classList.remove('zeigen'), 4200);
  }

  function korbZeigen() {
    korbAnzahl.textContent = String(korb.length);
    korbZahl.classList.toggle('hat-inhalt', korb.length > 0);
    korbListe.innerHTML = '';
    korbLeer.hidden = korb.length > 0;
    korb.forEach((a) => {
      const li = document.createElement('li');
      li.innerHTML = `<span></span><span>389 €</span>`;
      li.firstChild.textContent = `Kaltfront 3L, ${farbNamen[a.farbe]}, ${a.schnitt}, ${a.groesse}`;
      korbListe.append(li);
    });
    if (korb.length > 1) {
      const li = document.createElement('li');
      li.className = 'summe';
      li.innerHTML = `<span>Summe</span><span>${zahlFormat.format(korb.length * 389)} €</span>`;
      korbListe.append(li);
    }
  }

  konfig.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = auswahl();
    korb.push(a);
    korbZeigen();
    korbZahl.classList.remove('huepft');
    void korbZahl.offsetWidth;
    korbZahl.classList.add('huepft');
    meldung(`Im Demo-Warenkorb: Kaltfront 3L, ${farbNamen[a.farbe]}, ${a.schnitt}, ${a.groesse}. Bestellt wird nichts.`);
  });

  function korbOeffnen(auf) {
    korbPanel.hidden = !auf;
    korbKnopf.setAttribute('aria-expanded', String(auf));
    if (auf) menueOeffnen(false);
  }
  korbKnopf.addEventListener('click', () => korbOeffnen(korbPanel.hidden));
  $('#korb-zu').addEventListener('click', () => { korbOeffnen(false); korbKnopf.focus(); });
  $('#korb-leeren').addEventListener('click', () => {
    korb.length = 0;
    korbZeigen();
    meldung('Demo-Warenkorb geleert.');
  });
  korbPanel.addEventListener('click', (e) => {
    if (e.target.closest('a')) korbOeffnen(false);
  });

  /* Menü auf dem Handy */
  const menueKnopf = $('#menue-knopf');
  function menueOeffnen(auf) {
    kopf.classList.toggle('menue-offen', auf);
    menueKnopf.setAttribute('aria-expanded', String(auf));
    menueKnopf.textContent = auf ? 'Schließen' : 'Menü';
  }
  menueKnopf.addEventListener('click', () => {
    const auf = !kopf.classList.contains('menue-offen');
    menueOeffnen(auf);
    if (auf) korbOeffnen(false);
  });
  $$('.hauptnav a').forEach((a) => a.addEventListener('click', () => menueOeffnen(false)));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!korbPanel.hidden) { korbOeffnen(false); korbKnopf.focus(); }
    if (kopf.classList.contains('menue-offen')) { menueOeffnen(false); menueKnopf.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (!korbPanel.hidden && !korbPanel.contains(e.target) && !korbKnopf.contains(e.target)) korbOeffnen(false);
  });

  /* Galerie */
  const band = $('#galerie-band');
  const bilder = $$('.galerie-bild', band);
  const zurueck = $('#galerie-zurueck');
  const weiter = $('#galerie-weiter');
  const nummer = $('#galerie-nr');

  function bandRand() {
    return parseFloat(getComputedStyle(band).scrollPaddingLeft) || 0;
  }
  function aktuellesBild() {
    const links = band.scrollLeft + bandRand();
    let bester = 0;
    let kleinster = Infinity;
    bilder.forEach((b, i) => {
      const d = Math.abs(b.offsetLeft - links);
      if (d < kleinster) { kleinster = d; bester = i; }
    });
    return bester;
  }
  function galerieStand() {
    const ende = band.scrollWidth - band.clientWidth - 4;
    const amEnde = band.scrollLeft >= ende;
    const i = amEnde ? bilder.length - 1 : aktuellesBild();
    nummer.textContent = String(i + 1);
    zurueck.disabled = band.scrollLeft <= 4;
    weiter.disabled = amEnde;
  }
  function zuBild(i) {
    const ziel = bilder[Math.max(0, Math.min(bilder.length - 1, i))];
    band.scrollTo({ left: ziel.offsetLeft - bandRand(), behavior: ruhig ? 'auto' : 'smooth' });
  }
  zurueck.addEventListener('click', () => zuBild(aktuellesBild() - 1));
  weiter.addEventListener('click', () => zuBild(aktuellesBild() + 1));
  let galerieGeplant = false;
  band.addEventListener('scroll', () => {
    if (galerieGeplant) return;
    galerieGeplant = true;
    requestAnimationFrame(() => { galerieGeplant = false; galerieStand(); });
  }, { passive: true });
  addEventListener('resize', galerieStand);
  galerieStand();

  /* Newsletter (Demo) */
  const nlForm = $('#newsletter-form');
  const nlFeld = $('#nl-mail');
  const nlMeldung = $('#nl-meldung');
  nlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const wert = nlFeld.value.trim();
    const gueltig = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wert);
    nlMeldung.classList.remove('fehler', 'ok');
    if (!wert || !gueltig) {
      nlFeld.setAttribute('aria-invalid', 'true');
      nlMeldung.classList.add('fehler');
      nlMeldung.textContent = !wert
        ? 'Trag bitte deine E-Mail-Adresse ein.'
        : 'Das ist noch keine vollständige E-Mail-Adresse. So sieht eine aus: name@beispiel.de';
      nlFeld.focus();
      return;
    }
    nlFeld.removeAttribute('aria-invalid');
    nlMeldung.classList.add('ok');
    nlMeldung.textContent = 'Danke. Weil das eine Demo ist, wurde nichts verschickt und deine Adresse nicht gespeichert.';
    nlFeld.value = '';
  });
  nlFeld.addEventListener('input', () => {
    if (nlFeld.getAttribute('aria-invalid') === 'true') {
      nlFeld.removeAttribute('aria-invalid');
      nlMeldung.textContent = '';
      nlMeldung.classList.remove('fehler');
    }
  });

  /* Startvideo */
  const video = $('.start-video');
  const videoKnopf = $('#video-knopf');
  let vonHandAngehalten = false;
  function videoKnopfText() {
    videoKnopf.textContent = video.paused ? 'Video abspielen' : 'Video anhalten';
  }
  if (video) {
    if (ruhig) {
      video.removeAttribute('autoplay');
      video.pause();
      vonHandAngehalten = true;
    }
    video.addEventListener('loadeddata', () => { videoKnopf.hidden = false; videoKnopfText(); });
    video.addEventListener('play', videoKnopfText);
    video.addEventListener('pause', videoKnopfText);
    videoKnopf.addEventListener('click', () => {
      if (video.paused) {
        vonHandAngehalten = false;
        video.play().catch(() => {});
      } else {
        vonHandAngehalten = true;
        video.pause();
      }
    });
    new IntersectionObserver(([e]) => {
      if (vonHandAngehalten || video.readyState < 2) return;
      if (e.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }).observe(video);
  }
})();
