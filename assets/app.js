/* M.A.R.S. Wiki — αναζήτηση, περιεχόμενα σελίδας, cookies/analytics */
(function () {
  var P = (window.MARS && window.MARS.prefix) || "";
  var DATA = window.MARS_SEARCH || [];

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ς/g, "σ");
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
  function mark(text, words) {
    var out = esc(text);
    words.forEach(function (w) {
      if (w.length < 2) return;
      var n = norm(text), i = n.indexOf(w);
      if (i >= 0) out = esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + w.length)) + "</mark>" + esc(text.slice(i + w.length));
    });
    return out;
  }

  // ---------- Αναζήτηση ----------
  function search(q) {
    var words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return DATA.map(function (d) {
      var t = norm(d.t), score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (d.x.indexOf(w) < 0) return null;
        score += (t.indexOf(w) >= 0 ? 10 : 0) + (norm(d.d).indexOf(w) >= 0 ? 3 : 0) + 1;
      }
      var phrase = words.join(" ");
      if (words.length > 1 && d.x.indexOf(phrase) >= 0) score += 25;  // όλη η φράση μαζί
      return {d: d, score: score, words: words};
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
  }

  var input = document.getElementById("q"), box = document.getElementById("results"), sel = -1;
  function show(q) {
    var res = search(q);
    sel = -1;
    if (!q.trim()) { box.classList.remove("show"); return; }
    box.innerHTML = res.length ? res.map(function (r) {
      return '<a href="' + P + r.d.u + '"><div class="r-sec">' + esc(r.d.s) + '</div><div class="r-title">' +
        mark(r.d.t, r.words) + '</div><div class="r-desc">' + mark(r.d.d, r.words) + "</div></a>";
    }).join("") : '<div class="empty">Δεν βρέθηκε άρθρο για «' + esc(q) + '». Δοκιμάστε άλλη λέξη.</div>';
    box.classList.add("show");
  }
  if (input) {
    input.addEventListener("input", function () { show(input.value); });
    input.addEventListener("keydown", function (e) {
      var items = box.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(items.length, 1);
        items.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
      } else if (e.key === "Enter" && items.length) {
        location.href = items[Math.max(sel, 0)].getAttribute("href");
      } else if (e.key === "Escape") { box.classList.remove("show"); input.blur(); }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) box.classList.remove("show"); });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.focus(); input.select(); }
      if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); input.focus(); }
    });
  }

  // ---------- «Σε αυτή τη σελίδα» ----------
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var heads = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); });
        }
      });
    }, {rootMargin: "-64px 0px -70% 0px"});
    heads.forEach(function (h) { if (h) io.observe(h); });
  }

  // Κλείσιμο μενού στο κινητό μετά από επιλογή
  document.querySelectorAll(".sidebar a").forEach(function (a) {
    a.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
  });

  // ---------- «Σας βοήθησε;» ----------
  document.querySelectorAll(".helpful .btn").forEach(function (b) {
    b.addEventListener("click", function () {
      var wrap = b.parentNode;
      wrap.classList.add("done");
      wrap.textContent = "Ευχαριστούμε για την απάντηση!";
      if (window.gtag) window.gtag("event", "article_feedback", {helpful: b.getAttribute("data-h"), page_path: location.pathname});
    });
  });

  // ---------- Cookies και Google Analytics 4 (φορτώνει μόνο με συγκατάθεση) ----------
  var GA = (window.MARS && window.MARS.ga) || "";
  var KEY = "mars-consent";
  var YEAR = 365 * 24 * 3600 * 1000;
  function readChoice() {  // «yes», «no» ή null (δεν ρωτήθηκε ή πέρασαν 12 μήνες)
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return v && Date.now() - v.at < YEAR ? v.choice : null;
    } catch (e) { return null; }
  }
  function saveChoice(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({choice: choice, at: Date.now()})); } catch (e) {}
  }
  function loadGA() {
    if (!GA) return;
    window["ga-disable-" + GA] = false;
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted"});
    window.gtag("js", new Date());
    // cookies μόνο για αυτό το site (όχι για όλο το domain της εταιρείας), έως 13 μήνες
    window.gtag("config", GA, {cookie_domain: location.hostname, cookie_expires: 395 * 24 * 3600});
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA);
    document.head.appendChild(s);
  }
  function stopGA() {
    if (!GA) return;
    window["ga-disable-" + GA] = true;
    var own = ["_ga", "_ga_" + GA.replace(/^G-/, "")];
    own.forEach(function (name) {
      ["", "; domain=" + location.hostname, "; domain=." + location.hostname].forEach(function (d) {
        document.cookie = name + "=; max-age=0; path=/" + d;
      });
    });
  }
  var banner = document.getElementById("consent");
  window.MARSConsent = {
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      stopGA();
      if (banner && GA) banner.hidden = false;
    }
  };
  if (GA && banner) {
    var c = readChoice();
    if (c === "yes") loadGA();
    else if (c !== "no") banner.hidden = false;
    var more = banner.querySelector("[data-more]"), panel = banner.querySelector(".consent-more");
    more.addEventListener("click", function () {
      panel.hidden = !panel.hidden;
      more.setAttribute("aria-expanded", String(!panel.hidden));
    });
    banner.querySelectorAll("[data-c]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-c");
        saveChoice(v);
        banner.hidden = true;
        if (v === "yes") loadGA(); else stopGA();
      });
    });
  }
})();

/* Μεγέθυνση εικόνων με κλικ, με βελάκια για την προηγούμενη και την επόμενη */
(function () {
  var imgs = Array.prototype.slice.call(document.querySelectorAll("figure.shot img"));
  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Μεγέθυνση εικόνας");
  box.innerHTML = '<button class="lb-close" aria-label="Κλείσιμο">✕</button>' +
    '<button class="lb-full" aria-pressed="false"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4"/></svg><span></span></button>' +
    '<button class="lb-nav lb-prev" aria-label="Προηγούμενη εικόνα">‹</button>' +
    '<img alt=""><div class="lb-cap"></div><div class="lb-links"></div>' +
    '<button class="lb-nav lb-next" aria-label="Επόμενη εικόνα">›</button>';
  document.body.appendChild(box);
  var current = 0, opened = 0;
  var links = box.querySelector(".lb-links");
  links.addEventListener("click", function (e) {
    e.stopPropagation();  // το κλικ εδώ δεν κλείνει τη μεγέθυνση
    if (e.target.closest("a")) close();  // σύνδεσμος άρθρου: κλείνουν όλα και ανοίγει το άρθρο
  });

  // ---------- πλήρης οθόνη ----------
  var fullBtn = box.querySelector(".lb-full");
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function setFull(on) {
    box.classList.toggle("full", on);
    fullBtn.setAttribute("aria-pressed", String(on));
    fullBtn.querySelector("span").textContent = on ? "Έξοδος από πλήρη οθόνη" : "Πλήρης οθόνη";
    // όπου ο browser δεν δίνει πλήρη οθόνη (π.χ. iPhone), η εικόνα απλώς γεμίζει το παράθυρο
    var req = box.requestFullscreen || box.webkitRequestFullscreen;
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    var p = null;
    if (on && req && !fsElement()) p = req.call(box);
    else if (!on && exit && fsElement() === box) p = exit.call(document);
    if (p && p.catch) p.catch(function () {});
  }
  setFull(false);
  fullBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    setFull(!box.classList.contains("full"));
  });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (name) {
    document.addEventListener(name, function () {  // έξοδος με Esc: γυρίζει στην απλή μεγέθυνση
      if (!fsElement() && box.classList.contains("full")) setFull(false);
    });
  });
  function show(i) {  // μετά την τελευταία ξαναρχίζει από την πρώτη, και αντίστροφα
    current = (i + imgs.length) % imgs.length;
    var img = imgs[current], big = box.querySelector("img");
    big.src = img.src;
    big.alt = img.alt;
    var cap = img.parentNode.querySelector("figcaption");
    box.querySelector(".lb-cap").textContent = cap ? cap.textContent : "";
    // στις Φωτογραφίες: οι ίδιοι σύνδεσμοι άρθρου που έχει η εικόνα από κάτω
    var own = img.parentNode.querySelector(".gallery-links");
    links.innerHTML = own ? own.innerHTML : "";
  }
  function close() {
    if (!box.classList.contains("open")) return;
    setFull(false);
    box.classList.remove("open");
    document.body.style.overflow = "";
    // αν αλλάξατε εικόνα, η σελίδα πηγαίνει σε αυτήν που βλέπατε τελευταία
    if (current !== opened) imgs[current].parentNode.scrollIntoView({block: "center"});
  }
  box.addEventListener("click", function () {
    if (!box.classList.contains("full")) close();  // σε πλήρη οθόνη ένα τυχαίο κλικ δεν κλείνει
  });
  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelectorAll(".lb-nav").forEach(function (b) {
    b.hidden = imgs.length < 2;
    b.addEventListener("click", function (e) {
      e.stopPropagation();  // το κλικ στο βελάκι δεν κλείνει τη μεγέθυνση
      show(current + (b.classList.contains("lb-next") ? 1 : -1));
    });
  });
  document.addEventListener("keydown", function (e) {
    if (!box.classList.contains("open")) return;
    if (e.key === "Escape") { if (box.classList.contains("full")) setFull(false); else close(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      show(current + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  imgs.forEach(function (img, i) {
    img.setAttribute("title", "Πατήστε για μεγέθυνση");
    img.addEventListener("click", function () {
      opened = i;
      show(i);
      box.classList.add("open");
      document.body.style.overflow = "hidden";
    });
  });
})();
