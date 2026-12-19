// Gratwind Kaltfront 3L, Paket Basic
// Sanftes Einblenden, Demo-Warenkorb und Demo-Newsletter. Es wird nichts verschickt.

(function () {
  'use strict';

  // Einblenden beim Scrollen
  var elemente = document.querySelectorAll('[data-einblenden]');
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (ruhig || !('IntersectionObserver' in window)) {
    elemente.forEach(function (el) { el.classList.add('ist-sichtbar'); });
  } else {
    var beobachter = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (eintrag) {
        if (eintrag.isIntersecting) {
          eintrag.target.classList.add('ist-sichtbar');
          beobachter.unobserve(eintrag.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    elemente.forEach(function (el) { beobachter.observe(el); });
  }

  // Warenkorb (nur Demo)
  var warenkorbKnopf = document.getElementById('warenkorb-knopf');
  var warenkorbMeldung = document.getElementById('warenkorb-meldung');
  if (warenkorbKnopf && warenkorbMeldung) {
    warenkorbKnopf.addEventListener('click', function () {
      warenkorbMeldung.textContent = 'Liegt im Warenkorb. Das hier ist aber eine Beispielseite, deshalb wird nichts bestellt und nichts bezahlt.';
      warenkorbMeldung.className = 'meldung ist-ok';
    });
  }

  // Newsletter (nur Demo)
  var formular = document.getElementById('post-formular');
  if (formular) {
    var feld = document.getElementById('post-mail');
    var meldung = document.getElementById('post-meldung');
    var muster = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;

    formular.addEventListener('submit', function (ereignis) {
      ereignis.preventDefault();
      var wert = feld.value.trim();

      if (!wert) {
        zeigeFehler('Bitte trag deine E-Mail-Adresse ein.');
        return;
      }
      if (!muster.test(wert)) {
        zeigeFehler('Diese Adresse sieht unvollständig aus. So sollte sie aussehen: name@beispiel.de');
        return;
      }

      feld.removeAttribute('aria-invalid');
      meldung.className = 'meldung ist-ok';
      meldung.textContent = 'Danke. Weil das eine Beispielseite ist, wurde nichts verschickt und nichts gespeichert.';
      formular.reset();
    });

    feld.addEventListener('input', function () {
      if (feld.getAttribute('aria-invalid') === 'true') {
        feld.removeAttribute('aria-invalid');
        meldung.textContent = '';
        meldung.className = 'meldung';
      }
    });

    function zeigeFehler(text) {
      feld.setAttribute('aria-invalid', 'true');
      meldung.className = 'meldung ist-fehler';
      meldung.textContent = text;
      feld.focus();
    }
  }
})();
