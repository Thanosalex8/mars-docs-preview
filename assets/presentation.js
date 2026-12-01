/* Σελίδα «Παρουσίαση»: εμφάνιση στην κύλιση, καρτέλες ρόλων, φόρμα επίδειξης. */
(function () {
  "use strict";

  // ---------- εμφάνιση στην κύλιση ----------
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("js-rv");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, {rootMargin: "0px 0px -8% 0px"});
    document.querySelectorAll(".pres .rv").forEach(function (el) { io.observe(el); });
  }

  // ---------- καρτέλες ρόλων (με βελάκια πληκτρολογίου) ----------
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".aud-tabs [role=tab]"));
  var select = function (t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false");
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  };
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var n = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
      if (!n) return;
      e.preventDefault();
      select(tabs[(i + n + tabs.length) % tabs.length], true);
    });
  });

  // ---------- φόρμα επίδειξης ----------
  var form = document.getElementById("demo-form");
  if (!form) return;
  var msg = form.querySelector(".f-msg"), btn = form.querySelector("button[type=submit]");
  var say = function (text, cls) { msg.textContent = text; msg.className = "f-msg " + (cls || ""); };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = null;
    form.querySelectorAll("[required]").forEach(function (f) {
      var ok = f.type === "checkbox" ? f.checked : f.value.trim() && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !bad) bad = f;
    });
    if (bad) {
      say(bad.type === "checkbox" ? "Χρειάζεται η συναίνεσή σας για να σας απαντήσουμε." :
          bad.type === "email" ? "Ελέγξτε το email σας." : "Συμπληρώστε τα πεδία με αστερίσκο.", "err");
      bad.focus();
      return;
    }
    var v = function (n) { return form.elements[n].value.trim(); };
    var data = {
      "Ονοματεπώνυμο": v("name"), "Εταιρεία": v("company"), "Email": v("email"), "Τηλέφωνο": v("phone"),
      "Ερωτήσεις για την επίδειξη": v("questions"),
      _subject: "MARS: αίτημα επίδειξης από " + v("company"), _replyto: v("email"), _template: "table",
      _captcha: "false", _honey: form.elements._honey.value
    };
    btn.disabled = true;
    say("Αποστολή…");
    fetch(form.getAttribute("data-endpoint"), {
      method: "POST", headers: {"Content-Type": "application/json", "Accept": "application/json"}, body: JSON.stringify(data)
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && String(j.success) !== "false"; }); })
      .then(function (ok) {
        if (!ok) throw new Error();
        form.reset();
        say("Ευχαριστούμε! Λάβαμε το αίτημά σας και θα επικοινωνήσουμε σύντομα μαζί σας.", "ok");
        if (window.gtag) window.gtag("event", "generate_lead", {form: "demo"});
      })
      .catch(function () {
        say("Δεν στάλθηκε. Δοκιμάστε ξανά σε λίγο ή γράψτε μας στο support@datalink.com.gr.", "err");
      })
      .then(function () { btn.disabled = false; });
  });
})();
