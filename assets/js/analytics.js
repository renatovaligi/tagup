/* =============================================================
   analytics.js - tagup.it
   Consenso ai cookie e Google Analytics 4 (Consent Mode v2, modalita' base).

   - Google Analytics viene scaricato SOLO dopo "Accetta". Prima non parte
     nessuna richiesta a Google e non viene scritto nessun cookie.
   - I segnali pubblicitari (ad_storage, ad_user_data, ad_personalization)
     restano sempre "denied": qui si misurano solo le visite.
   - Gli eventi non contengono mai nomi, email o altri dati delle persone.
   - La scelta si cambia da "Gestisci cookie" in fondo a ogni pagina.
   - Finche' GA_MEASUREMENT_ID e' quello di esempio il file non fa nulla:
     niente banner, niente tracciamento.
   ============================================================= */
(function () {
  "use strict";

  var GA_MEASUREMENT_ID = "G-JKM1TT1BYN";

  if (!/^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) || /^G-X+$/.test(GA_MEASUREMENT_ID)) { return; }

  var doc = document;
  var STORAGE_KEY = "tagup-consenso-statistiche";
  var DAY = 86400000;
  var RENEW_DENIED = 183 * DAY;   // dopo un rifiuto non richiedo prima di 6 mesi
  var RENEW_GRANTED = 365 * DAY;  // dopo un'accettazione richiedo dopo 12 mesi
  var PRIVACY_URL = "privacy.html#cookie";
  var banner = null;
  var gaLoaded = false;

  /* ----- Scelta salvata ------------------------------------ */
  function readChoice() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      var maxAge = data.value === "granted" ? RENEW_GRANTED : RENEW_DENIED;
      if (!data.time || Date.now() - data.time > maxAge) return null;
      return data.value;
    } catch (e) { return null; }
  }

  function saveChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ value: value, time: Date.now() }));
    } catch (e) { /* storage non disponibile: la scelta vale solo per questa pagina */ }
  }

  /* ----- Google Analytics ---------------------------------- */
  function loadGA() {
    if (gaLoaded) return;
    gaLoaded = true;
    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };

    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 34128000          // 13 mesi
    });

    var s = doc.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    doc.head.appendChild(s);
  }

  function deleteCookie(name) {
    var host = window.location.hostname;
    var parts = host.split(".");
    var domains = ["", host, "." + host];
    if (parts.length > 2) { domains.push("." + parts.slice(-2).join(".")); }
    domains.forEach(function (d) {
      doc.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
    });
  }

  function stopGA() {
    window["ga-disable-" + GA_MEASUREMENT_ID] = true;
    doc.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid") { deleteCookie(name); }
    });
  }

  function track(name, params) {
    if (!gaLoaded || typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  }

  /* ----- Banner -------------------------------------------- */
  function closeBanner() {
    if (banner && banner.parentNode) { banner.parentNode.removeChild(banner); }
    banner = null;
  }

  function decide(value) {
    saveChoice(value);
    if (value === "granted") { loadGA(); } else { stopGA(); }
    closeBanner();
  }

  function showBanner() {
    if (banner) return;
    banner = doc.createElement("div");
    banner.className = "tgck";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Preferenze cookie");
    banner.innerHTML =
      '<button type="button" class="tgck__x" data-consent="denied" aria-label="Chiudi: continua senza accettare">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<p class="tgck__t">Cookie e statistiche</p>' +
      '<p class="tgck__p">Usiamo Google Analytics per contare in forma aggregata le visite e capire quali pagine interessano di più, ' +
      "solo se accetti. Se rifiuti non scriviamo nessun cookie di analisi e il sito funziona uguale. " +
      'Puoi cambiare idea da "Gestisci cookie" in fondo alla pagina. <a href="' + PRIVACY_URL + '">Informativa</a></p>' +
      '<div class="tgck__b">' +
      '<button type="button" class="tgck__btn" data-consent="denied">Rifiuta</button>' +
      '<button type="button" class="tgck__btn" data-consent="granted">Accetta</button>' +
      "</div>";
    doc.body.appendChild(banner);
    banner.querySelectorAll("[data-consent]").forEach(function (btn) {
      btn.addEventListener("click", function () { decide(btn.getAttribute("data-consent")); });
    });
  }

  /* ----- "Gestisci cookie" nel footer ---------------------- */
  function showFooterLinks() {
    doc.querySelectorAll("[data-consent-open]").forEach(function (b) { b.hidden = false; });
  }

  doc.addEventListener("click", function (e) {
    var opener = e.target.closest ? e.target.closest("[data-consent-open]") : null;
    if (opener) { e.preventDefault(); showBanner(); }
  });

  /* ----- Eventi -------------------------------------------- */
  function pagina() {
    var p = window.location.pathname.replace(/^.*\//, "").replace(/\.html$/, "");
    return p || "index";
  }

  function posizione(el) {
    if (el.closest(".mbar, .hud-top, .mn, .mnp")) return "menu";
    if (el.closest("footer")) return "footer";
    if (el.closest(".tgcb, [class*='tgcb']")) return "assistente";
    var sec = el.closest("section[id], article[id], main[id]");
    return sec ? sec.id : pagina();
  }

  function initEvents() {
    doc.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[href]") : null;
      if (a) {
        var href = a.getAttribute("href") || "";
        var pos = posizione(a);
        if (/(^|\/)prezzi\.html/.test(href)) track("click_pacchetti", { posizione: pos, pagina: pagina() });
        else if (/(^|\/)brochure\.html/.test(href)) track("click_brochure", { posizione: pos, pagina: pagina() });
        else if (/(^|\/)storia\.html/.test(href)) track("click_storia", { posizione: pos, pagina: pagina() });
        else if (/^mailto:/i.test(href) && /demo/i.test(href)) track("click_demo", { posizione: pos, pagina: pagina() });
        else if (/^mailto:/i.test(href)) track("click_email", { posizione: pos, pagina: pagina() });
        else if (/app\.tagup\.it/.test(href)) track("click_app", { posizione: pos, pagina: pagina() });
        else if (/instagram\.com|facebook\.com|linkedin\.com/.test(href)) {
          track("click_social", { rete: (href.match(/instagram|facebook|linkedin/) || ["altro"])[0], posizione: pos });
        }
      }
      if (e.target.closest && e.target.closest("#voceB")) track("ascolta_tagup", { pagina: pagina() });
      var tab = e.target.closest ? e.target.closest("#tSoc, #tSin") : null;
      if (tab) track("scheda_pacchetti", { tipo: tab.id === "tSoc" ? "societa" : "singoli" });
    });

    // confronto tra pacchetti (pagina Pacchetti)
    ["cfA", "cfB"].forEach(function (id) {
      var sel = doc.getElementById(id);
      if (!sel) return;
      sel.addEventListener("change", function () {
        var a = doc.getElementById("cfA"), b = doc.getElementById("cfB");
        track("confronta_pacchetti", { primo: a ? a.value : "", secondo: b ? b.value : "" });
      });
    });

    // domande frequenti aperte
    doc.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (!d.open) return;
        var s = d.querySelector("summary");
        track("faq_aperta", { domanda: s ? s.textContent.trim().slice(0, 90) : "", pagina: pagina() });
      });
    });

    // richiesta della brochure: arriva dal modulo, senza dati personali
    doc.addEventListener("tagup:brochure", function (e) {
      track("generate_lead", { modulo: "brochure", newsletter: e.detail && e.detail.newsletter ? "si" : "no" });
    });

    // quanto si legge della storia
    var corpo = doc.querySelector(".sto");
    if (corpo) {
      var visti = {};
      var attesa = false;
      var controlla = function () {
        attesa = false;
        var r = corpo.getBoundingClientRect();
        var letto = (window.innerHeight - r.top) / r.height;
        [25, 50, 75, 100].forEach(function (p) {
          if (!visti[p] && letto >= p / 100) { visti[p] = true; track("lettura_storia", { percentuale: p }); }
        });
      };
      window.addEventListener("scroll", function () {
        if (!attesa) { attesa = true; window.requestAnimationFrame(controlla); }
      }, { passive: true });
    }
  }

  /* ----- Avvio --------------------------------------------- */
  function init() {
    showFooterLinks();
    initEvents();
    var choice = readChoice();
    if (choice === "granted") { loadGA(); }
    else if (choice === "denied") { stopGA(); }
    else { dopoIntro(showBanner); }
  }

  // in home il banner aspetta la fine dell'animazione d'apertura (al massimo 9 secondi)
  function dopoIntro(fn) {
    if (!doc.querySelector(".reel")) { fn(); return; }
    var inizio = Date.now();
    (function guarda() {
      var intro = doc.getElementById("tgjv");
      var t = Date.now() - inizio;
      var st = intro && intro.isConnected ? window.getComputedStyle(intro) : null;
      var attiva = st && st.display !== "none" && st.visibility !== "hidden" && parseFloat(st.opacity) > 0.05;
      if (t > 9000 || (!attiva && t > 1500)) { fn(); } else { window.setTimeout(guarda, 250); }
    })();
  }

  if (doc.readyState === "loading") { doc.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
