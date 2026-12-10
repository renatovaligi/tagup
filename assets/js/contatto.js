/* =============================================================
   contatto.js - tagup.it
   I link "mailto:" (Chiedi una demo, Chiedi del pacchetto, email)
   funzionano solo se sul dispositivo c'e' un'app di posta configurata.
   Qui il clic apre una finestra con tre strade che funzionano sempre:
   app di posta, Gmail nel browser, copia dell'indirizzo.
   Nessun servizio esterno caricato: tutto e' nel sito.
   ============================================================= */
(function () {
  "use strict";
  var doc = document;
  var dlg = null;

  function parse(href) {
    var m = href.replace(/^mailto:/i, "").split("?");
    var to = decodeURIComponent(m[0] || "");
    var subject = "";
    if (m[1]) {
      m[1].split("&").forEach(function (kv) {
        var p = kv.split("=");
        if ((p[0] || "").toLowerCase() === "subject") { subject = decodeURIComponent((p[1] || "").replace(/\+/g, " ")); }
      });
    }
    return { to: to, subject: subject };
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function build() {
    dlg = doc.createElement("dialog");
    dlg.className = "tgmail";
    dlg.setAttribute("aria-labelledby", "tgmailT");
    doc.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) { dlg.close(); }               // clic fuori dalla finestra
      var c = e.target.closest ? e.target.closest("[data-chiudi]") : null;
      if (c) { dlg.close(); }
      var cp = e.target.closest ? e.target.closest("[data-copia]") : null;
      if (cp) { copia(cp.getAttribute("data-copia"), cp); }
    });
  }

  function copia(testo, btn) {
    var fatto = function () { btn.textContent = "Indirizzo copiato"; };
    var ripiego = function () {
      var el = dlg.querySelector(".tgmail__addr");
      if (!el) return;
      var r = doc.createRange(); r.selectNodeContents(el);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      btn.textContent = "Selezionato: premi Copia";
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(testo).then(fatto, ripiego);
      } else { ripiego(); }
    } catch (e) { ripiego(); }
  }

  function apri(href) {
    if (!dlg) build();
    var d = parse(href);
    var demo = /demo/i.test(d.subject);
    var titolo = demo ? "Chiedi una demo" : "Scrivici";
    var testo = demo
      ? "Scrivici due righe sulla tua squadra: ti mostriamo TagUp su una partita vera."
      : "Scegli come vuoi scriverci.";
    var gmail = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(d.to) +
      (d.subject ? "&su=" + encodeURIComponent(d.subject) : "");
    dlg.innerHTML =
      '<button type="button" class="tgmail__x" data-chiudi aria-label="Chiudi">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<h2 class="tgmail__t" id="tgmailT">' + esc(titolo) + "</h2>" +
      '<p class="tgmail__p">' + esc(testo) + "</p>" +
      '<p class="tgmail__addr">' + esc(d.to) + "</p>" +
      (d.subject ? '<p class="tgmail__sub">Oggetto: ' + esc(d.subject) + "</p>" : "") +
      '<div class="tgmail__b">' +
      '<a class="tgmail__btn tgmail__btn--p" href="' + esc(href) + '">Apri l\'app di posta</a>' +
      '<a class="tgmail__btn" href="' + esc(gmail) + '" target="_blank" rel="noopener">Scrivi con Gmail</a>' +
      '<button type="button" class="tgmail__btn" data-copia="' + esc(d.to) + '">Copia l\'indirizzo</button>' +
      "</div>";
    if (typeof dlg.showModal === "function") { dlg.showModal(); } else { window.location.href = href; }
  }

  doc.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="mailto:"]') : null;
    if (!a || a.closest(".tgmail")) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    apri(a.getAttribute("href"));
  });
})();
