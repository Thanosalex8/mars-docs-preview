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


  // ---------- ζωντανή επίδειξη: ερωτήσεις που αλλάζουν την οθόνη ----------
  (function () {
    var root = document.getElementById("demo-q");
    if (!root) return;
    var btns = Array.prototype.slice.call(root.querySelectorAll(".dm-qs [role=tab]"));
    var panes = Array.prototype.slice.call(root.querySelectorAll(".dm-pane"));
    var cur = 0, timer = null, stopped = false;
    document.documentElement.classList.add("js-dm");
    var show = function (i, focus) {
      cur = i;
      btns.forEach(function (b, k) { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
      panes.forEach(function (p, k) { p.hidden = k !== i; });
      if (focus) btns[i].focus();
    };
    var stop = function () { stopped = true; if (timer) { clearInterval(timer); timer = null; } };
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { stop(); show(i); });
      b.addEventListener("keydown", function (e) {
        var n = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
        if (!n) return;
        e.preventDefault(); stop(); show((i + n + btns.length) % btns.length, true);
      });
    });
    show(0);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && "IntersectionObserver" in window) {
      var vis = false;
      new IntersectionObserver(function (en) { vis = en[0].isIntersecting; }, {threshold: .35}).observe(root);
      timer = setInterval(function () { if (vis && !stopped) show((cur + 1) % btns.length); }, 6000);
      root.addEventListener("mouseenter", stop);
      root.addEventListener("focusin", stop);
    }
  })();

  // ---------- αριθμοί που μετρούν ----------
  (function () {
    var els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
    var run = function (el) {
      var to = +el.getAttribute("data-count"), pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "";
      var t0 = null, dur = 1400;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = pre + fmt(Math.round(to * e)) + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (reduce || !("IntersectionObserver" in window)) return;
    var io2 = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { run(x.target); io2.unobserve(x.target); } });
    }, {threshold: .6});
    els.forEach(function (el) { io2.observe(el); });
  })();

  // ---------- κλίση της εικόνας της κορυφής με το ποντίκι ----------
  (function () {
    var shot = document.querySelector(".p-hero-shot"), fr = document.querySelector(".frame-hero");
    if (!shot || !fr || (window.matchMedia && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover)").matches))) return;
    shot.addEventListener("mousemove", function (e) {
      var r = shot.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      fr.style.transform = "rotateY(" + (x * 10 - 3) + "deg) rotateX(" + (-y * 8 + 2) + "deg)";
    });
    shot.addEventListener("mouseleave", function () { fr.style.transform = ""; });
  })();

  // ---------- μπάρα ανάγνωσης και κολλητικό κουμπί επίδειξης ----------
  (function () {
    var bar = document.querySelector(".read-bar"), cta = document.querySelector(".sticky-cta"), demo = document.getElementById("demo");
    if (!bar || !cta) return;
    var tick = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight, y = window.scrollY;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
      var nearDemo = demo && demo.getBoundingClientRect().top < window.innerHeight * .8;
      cta.classList.toggle("on", y > 700 && !nearDemo);
    };
    window.addEventListener("scroll", tick, {passive: true});
    tick();
  })();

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

/* Οι εικόνες της Παρουσίασης ανοίγουν μεγάλες σε παράθυρο μέσα στη σελίδα (όχι σε νέα καρτέλα).
   Κλείνει με το ✕, με Esc, ή με κλικ έξω από την εικόνα. Χωρίς JavaScript μένει ο απλός σύνδεσμος. */
(function () {
  "use strict";
  var links = document.querySelectorAll(".pres .frame > a");
  if (!links.length || typeof HTMLDialogElement !== "function") return;
  var en = document.documentElement.lang === "en";
  var dlg = document.createElement("dialog");
  dlg.className = "p-zoom";
  dlg.setAttribute("aria-label", en ? "Enlarged image" : "Μεγάλη εικόνα");
  dlg.innerHTML = '<button type="button" class="p-zoom-x" aria-label="' + (en ? "Close" : "Κλείσιμο") + '">✕</button><img alt="">';
  document.body.appendChild(dlg);
  var img = dlg.querySelector("img");
  dlg.querySelector("button").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });  // κλικ στο σκούρο φόντο
  dlg.addEventListener("close", function () { document.documentElement.classList.remove("p-zoom-on"); img.removeAttribute("src"); });
  Array.prototype.forEach.call(links, function (a) {
    a.removeAttribute("target");
    a.setAttribute("title", en ? "Enlarge" : "Μεγέθυνση");
    a.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;  // Ctrl/Cmd+κλικ: νέα καρτέλα, όπως πριν
      e.preventDefault();
      var small = a.querySelector("img");
      img.src = a.href;
      img.alt = small ? small.alt : "";
      document.documentElement.classList.add("p-zoom-on");
      dlg.showModal();
    });
  });
})();
