/* Σελίδα «Παρουσίαση»: εμφάνιση στην κύλιση, καρτέλες ρόλων, φόρμα επίδειξης (ανοίγει έτοιμο email). */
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

  // ---------- «MARS & AI»: άνοιγμα / κλείσιμο όλων των οφελών ----------
  var all = document.querySelector(".ai-all");
  var bens = document.querySelectorAll(".ai-ben");
  var sync = function () {
    if (!all) return;
    var open = Array.prototype.every.call(bens, function (d) { return d.open; });
    all.textContent = open ? "Κλείσιμο όλων" : "Άνοιγμα όλων";
    all.setAttribute("data-open", open ? "1" : "0");
  };
  if (all) {
    all.addEventListener("click", function () {
      var open = all.getAttribute("data-open") !== "1";
      bens.forEach(function (d) { d.open = open; });
      sync();
    });
    bens.forEach(function (d) { d.addEventListener("toggle", sync); });
  }
  // στο χαρτί φαίνονται όλα τα σημεία
  window.addEventListener("beforeprint", function () { bens.forEach(function (d) { d.open = true; }); sync(); });

  // ---------- φόρμα επίδειξης ----------
  var form = document.getElementById("demo-form");
  if (!form) return;
  var msg = form.querySelector(".f-msg");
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
    var to = form.getAttribute("data-email");
    var subject = "MARS: αίτημα επίδειξης από " + v("company");
    var body = [
      "Καλησπέρα σας,", "",
      "Θα ήθελα μια επίδειξη του MARS.", "",
      "Ονοματεπώνυμο: " + v("name"),
      "Εταιρεία: " + v("company"),
      "Email: " + v("email"),
      "Τηλέφωνο: " + (v("phone") || "-"), "",
      "Ερωτήσεις που θέλω να δω στην επίδειξη:",
      v("questions") || "-", "",
      "(Από τη σελίδα Παρουσίαση του M.A.R.S.)"
    ].join("\r\n");
    var href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    window.location.href = href;  // ανοίγει το πρόγραμμα email του επισκέπτη, που στέλνει το μήνυμα ο ίδιος
    msg.className = "f-msg ok";
    msg.innerHTML = "";
    msg.appendChild(document.createTextNode("Άνοιξε το πρόγραμμα email σας με έτοιμο μήνυμα. Πατήστε «Αποστολή» εκεί για να φτάσει το αίτημα. Αν δεν άνοιξε, "));
    var a = document.createElement("a");
    a.href = href;
    a.textContent = "πατήστε εδώ";
    msg.appendChild(a);
    msg.appendChild(document.createTextNode(" ή γράψτε μας στο " + to + "."));
    if (window.gtag) window.gtag("event", "generate_lead", {form: "demo", method: "mailto"});
  });
})();
