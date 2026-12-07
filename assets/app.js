/* M.A.R.S. — αναζήτηση, περιεχόμενα σελίδας, cookies/analytics */
(function () {
  var P = (window.MARS && window.MARS.prefix) || "";
  var EN = window.MARS && window.MARS.lang === "en";
  function T(el, en) { return EN ? en : el; }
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

  // Κουμπί φακού στην πάνω μπάρα → μεγάλο παράθυρο αναζήτησης στο πάνω μέρος της οθόνης
  var input = document.getElementById("q"), box = document.getElementById("results"), sel = -1;
  var modal = document.getElementById("search-modal"), opener = null;
  function show(q) {
    var res = search(q);
    sel = -1;
    if (!q.trim()) {
      box.innerHTML = '<div class="hint">' + T("Γράψτε μια λέξη και εμφανίζονται τα άρθρα που ταιριάζουν.",
        "Type a word and the matching articles appear.") + "</div>";
      return;
    }
    box.innerHTML = res.length ? res.map(function (r) {
      return '<a href="' + P + r.d.u + '" role="option"><div class="r-sec">' + esc(r.d.s) + '</div><div class="r-title">' +
        mark(r.d.t, r.words) + '</div><div class="r-desc">' + mark(r.d.d, r.words) + "</div></a>";
    }).join("") : '<div class="empty">' + T("Δεν βρέθηκε άρθρο για «" + esc(q) + "». Δοκιμάστε άλλη λέξη.",
      "No article found for “" + esc(q) + "”. Try another word.") + "</div>";
  }
  function openSearch() {
    if (!modal.hidden) { input.focus(); input.select(); return; }
    opener = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("search-open");
    show(input.value);
    input.focus(); input.select();
  }
  function closeSearch() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("search-open");
    if (opener && opener.focus) opener.focus();
  }
  if (input && modal) {
    input.addEventListener("input", function () { show(input.value); });
    input.addEventListener("keydown", function (e) {
      var items = box.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!items.length) return;
        sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
        items[sel].scrollIntoView({block: "nearest"});
      } else if (e.key === "Enter" && items.length) {
        e.preventDefault();
        location.href = items[Math.max(sel, 0)].getAttribute("href");
      }
    });
    document.querySelectorAll("[data-search-open]").forEach(function (b) { b.addEventListener("click", openSearch); });
    modal.querySelector("[data-search-close]").addEventListener("click", closeSearch);
    // κλικ στο σκούρο φόντο γύρω από το παράθυρο το κλείνει
    modal.addEventListener("mousedown", function (e) { if (e.target === modal) closeSearch(); });
    // άνοιγμα αποτελέσματος που είναι στην ίδια σελίδα (#άγκυρα): κλείνει και το παράθυρο
    box.addEventListener("click", function (e) { if (e.target.closest("a")) closeSearch(); });
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
      else if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) { e.preventDefault(); openSearch(); }
      else if (e.key === "Escape" && !modal.hidden) { e.preventDefault(); closeSearch(); }
      else if (e.key === "Tab" && !modal.hidden) {
        // η εστίαση μένει μέσα στο παράθυρο
        var f = Array.prototype.slice.call(modal.querySelectorAll("input,button,a[href]"));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  // ---------- «Σε αυτή τη σελίδα» ----------
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  var wiki = Array.prototype.slice.call(document.querySelectorAll("main article[data-url]"));
  if (!wiki.length && tocLinks.length && "IntersectionObserver" in window) {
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

  // ---------- Wiki: το αριστερό μενού ακολουθεί την ανάγνωση ----------
  if (wiki.length) {
    var side = document.querySelector(".sidebar"), now = null;
    var follow = function () {
      // τρέχον είναι το τελευταίο άρθρο που έφτασε στην κορυφή· στο τέλος της σελίδας, το τελευταίο
      var art = wiki[0];
      wiki.forEach(function (a) { if (a.getBoundingClientRect().top <= 120) art = a; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) art = wiki[wiki.length - 1];
      if (art === now) return;
      now = art;
      var link = null;
      side.querySelectorAll("a.side-art").forEach(function (l) {
        var on = l.getAttribute("href") === "#" + art.id;
        l.classList.toggle("current", on);
        if (on) { link = l; l.setAttribute("aria-current", "true"); } else l.removeAttribute("aria-current");
      });
      side.querySelectorAll("details").forEach(function (d) { d.open = !!link && d.contains(link); });
      tocLinks.forEach(function (l) { l.classList.toggle("on", l.getAttribute("href") === "#" + art.id); });
      [[side, link], [document.querySelector(".toc"), document.querySelector(".toc a.on")]].forEach(function (p) {
        if (!p[0] || !p[1]) return;  // κυλάει μόνο το μενού, όχι η σελίδα
        var box = p[0].getBoundingClientRect(), el = p[1].getBoundingClientRect();
        if (el.top < box.top + 40 || el.bottom > box.bottom - 40) p[0].scrollTop += el.top - box.top - box.height / 3;
      });
    };
    window.addEventListener("scroll", follow, {passive: true});
    window.addEventListener("resize", follow);
    window.addEventListener("load", follow);
    follow();
  }

  // ---------- Οθόνες: το αριστερό μενού ακολουθεί την κύλιση ----------
  var shots = Array.prototype.slice.call(document.querySelectorAll(".gallery figure[id]"));
  if (shots.length) {
    var menu = document.querySelector(".sidebar"), cur = null, picked = null;
    var mark_shot = function () {
      // τρέχουσα: η πρώτη εικόνα που φαίνεται· όποια διαλέξατε από το μενού μένει ώσπου να κυλήσετε
      var fig = picked || shots.filter(function (f) { return f.getBoundingClientRect().bottom > 200; })[0];
      if (!picked && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) fig = shots[shots.length - 1];
      if (!fig || fig === cur) return;
      cur = fig;
      var link = null;
      menu.querySelectorAll("a.side-art").forEach(function (l) {
        var on = l.getAttribute("href") === "#" + fig.id;
        l.classList.toggle("current", on);
        if (on) { link = l; l.setAttribute("aria-current", "true"); } else l.removeAttribute("aria-current");
      });
      if (!link) return;
      menu.querySelectorAll("details").forEach(function (d) { d.open = d.contains(link); });
      var area = menu.getBoundingClientRect(), el = link.getBoundingClientRect();  // κυλάει μόνο το μενού
      if (el.top < area.top + 40 || el.bottom > area.bottom - 40) menu.scrollTop += el.top - area.top - area.height / 3;
    };
    var pick = function () {
      picked = shots.filter(function (f) { return "#" + f.id === location.hash; })[0] || null;
      mark_shot();
    };
    ["wheel", "touchmove", "keydown", "mousedown"].forEach(function (n) {  // κύλιση από τον αναγνώστη
      window.addEventListener(n, function (e) {
        if (picked && !(e.target.closest && e.target.closest(".sidebar"))) { picked = null; mark_shot(); }
      }, {passive: true});
    });
    menu.querySelectorAll("details").forEach(function (d) {  // κλικ σε ενότητα: πάει στην πρώτη της εικόνα και κλείνει η άλλη
      var sum = d.querySelector("summary"), first = d.querySelector("a.side-art");
      if (!sum || !first) return;
      sum.addEventListener("click", function (e) {
        e.preventDefault();
        menu.querySelectorAll("details").forEach(function (o) { o.open = o === d; });
        first.click();
      });
    });
    menu.querySelectorAll("a.side-art").forEach(function (l) {  // ξανά κλικ στην ίδια διεύθυνση: χωρίς hashchange
      l.addEventListener("click", function () { setTimeout(pick, 0); });
    });
    window.addEventListener("hashchange", pick);
    window.addEventListener("scroll", mark_shot, {passive: true});
    window.addEventListener("resize", mark_shot);
    window.addEventListener("load", pick);
    pick();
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
      wrap.textContent = T("Ευχαριστούμε για την απάντηση!", "Thank you for your feedback!");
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

/* Κλικ σε εικόνα: η εικόνα σε όλο το ύψος του παραθύρου και από κάτω το άρθρο ή τα άρθρα της.
   Αριστερή μπάρα: έξοδος στο άρθρο, προηγούμενη, −. Δεξιά: ✕, επόμενη, +. Κάτω, βελάκια που κυλούν αργά στο άρθρο.
   Τα ‹ › μένουν και στην ανάγνωση. Το ✕ αφήνει τη σελίδα εκεί που ήταν· το πάνω αριστερά κουμπί πάει
   στο πρώτο άρθρο της εικόνας που βλέπετε. */
(function () {
  var imgs = Array.prototype.slice.call(document.querySelectorAll("figure.shot img"));
  if (!imgs.length) return;
  var P = (window.MARS && window.MARS.prefix) || "";
  var R = (window.MARS && window.MARS.root) || P;  // κοινές εικόνες στη ρίζα (στα αγγλικά ένα επίπεδο πάνω)
  var EN = window.MARS && window.MARS.lang === "en";
  function T(el, en) { return EN ? en : el; }
  var SHOTS = window.MARS_SHOTS || [];  // [{s: κωδικός, c: λεζάντα, a: [{t: τίτλος άρθρου, u: διεύθυνση}]}]
  var ZOOM_MIN = 0.7, ZOOM_MAX = 2, ZOOM_STEP = 0.1;

  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", T("Εικόνα και άρθρα", "Image and articles"));
  box.tabIndex = -1;  // για κύλιση με το πληκτρολόγιο
  function icon(d) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  var down = '<button class="lb-down %" aria-label="' + T("Κύλιση στο άρθρο", "Scroll to the article") + '" title="' + T("Κύλιση στο άρθρο", "Scroll to the article") + '">' +
    icon("M6 5l6 6 6-6M6 13l6 6 6-6") + '</button>';
  box.innerHTML = '<a class="lb-toart" aria-label="' + T("Στο άρθρο της εικόνας", "Go to the image's article") + '" title="' + T("Στο άρθρο της εικόνας", "Go to the image's article") + '">' +
    icon("M9 3v6H3M15 3v6h6M21 15h-6v6M3 15h6v6") + '</a>' +
    '<button class="lb-close" aria-label="' + T("Κλείσιμο", "Close") + '" title="' + T("Κλείσιμο", "Close") + '">✕</button>' +
    '<button class="lb-nav lb-prev" aria-label="' + T("Προηγούμενη εικόνα", "Previous image") + '">‹</button>' +
    '<button class="lb-nav lb-next" aria-label="' + T("Επόμενη εικόνα", "Next image") + '">›</button>' +
    '<div class="lb-stage"><div class="lb-pan"><img alt="" draggable="false"></div>' +
    '<button class="lb-zoom lb-out" aria-label="' + T("Σμίκρυνση", "Zoom out") + '" title="' + T("Σμίκρυνση", "Zoom out") + '">−</button>' +
    '<button class="lb-zoom lb-in" aria-label="' + T("Μεγέθυνση", "Zoom in") + '" title="' + T("Μεγέθυνση", "Zoom in") + '">+</button>' +
    '<span class="lb-pct" aria-live="polite"></span>' +
    down.replace("%", "lb-down-l") + down.replace("%", "lb-down-r") + '</div>' +
    '<div class="lb-read"></div>';
  document.body.appendChild(box);
  var pan = box.querySelector(".lb-pan"), big = pan.querySelector("img"), read = box.querySelector(".lb-read");
  var toArt = box.querySelector(".lb-toart"), gliding = 0;
  var zoomIn = box.querySelector(".lb-in"), zoomOut = box.querySelector(".lb-out");
  var list = [], current = 0, back = null, asked = 0, pages = {}, zoom = 1, shown = [];

  function sidOf(src) { var m = (src || "").match(/\/(S\d+)\.png/); return m ? m[1] : null; }
  function bare(url) { return new URL(url, location.href).pathname.replace(/\.html$/, ""); }
  function find(sid) {
    for (var i = 0; i < SHOTS.length; i++) if (SHOTS[i].s === sid) return i;
    return -1;
  }

  // Wiki: ο σύνδεσμος προς άρθρο μένει στην ίδια σελίδα, στην εικόνα του άρθρου αν την έχει
  function inWiki(href, i) {
    var m = href.match(/\/kb\/([a-z0-9-]+)(\.html)?(#.*)?$/);
    var art = m && document.querySelector('main article[data-url="kb/' + m[1] + '.html"]');
    if (!art) return null;
    var img = /#shot-/.test(m[3] || "") && list[i].s && art.querySelector('img[src$="/' + list[i].s + '.png"]');
    return {art: art, el: img ? img.parentNode : art};
  }

  // ---------- μεγέθυνση ----------
  function setZoom(z) {  // 1 = η εικόνα χωρά ολόκληρη· πάνω από 1 σύρεται μέσα στο πλαίσιο
    z = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 10) / 10;  // χωρίς υπόλοιπα δεκαδικών
    if (z !== 1 && !big.naturalWidth) return;  // δεν έχει φορτώσει ακόμη
    // το σημείο που ήταν στο κέντρο μένει στο κέντρο
    var cx = (pan.scrollLeft + pan.clientWidth / 2) / pan.scrollWidth;
    var cy = (pan.scrollTop + pan.clientHeight / 2) / pan.scrollHeight;
    zoom = z;
    pan.classList.toggle("sized", z !== 1);
    pan.classList.toggle("zoomed", z > 1);
    if (z !== 1) {
      var fit = Math.min(pan.offsetWidth, pan.offsetHeight * big.naturalWidth / big.naturalHeight);
      big.style.width = Math.round(fit * z) + "px";
      pan.scrollLeft = cx * pan.scrollWidth - pan.clientWidth / 2;
      pan.scrollTop = cy * pan.scrollHeight - pan.clientHeight / 2;
    } else {
      big.style.width = "";
      pan.scrollLeft = pan.scrollTop = 0;
    }
    box.querySelector(".lb-pct").textContent = Math.round(z * 100) + "%";
    zoomOut.disabled = z <= ZOOM_MIN;
    zoomIn.disabled = z >= ZOOM_MAX;
    if (document.activeElement === document.body || (document.activeElement || {}).disabled) box.focus({preventScroll: true});
  }
  zoomIn.addEventListener("click", function () { setZoom(zoom + ZOOM_STEP); });
  zoomOut.addEventListener("click", function () { setZoom(zoom - ZOOM_STEP); });
  window.addEventListener("resize", function () { if (box.classList.contains("open") && zoom !== 1) setZoom(zoom); });
  var drag = null;  // σύρσιμο με το ποντίκι· στην αφή κυλάει μόνο του
  pan.addEventListener("pointerdown", function (e) {
    if (zoom <= 1 || e.pointerType !== "mouse" || e.button !== 0) return;
    drag = {x: e.clientX + pan.scrollLeft, y: e.clientY + pan.scrollTop};
    pan.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  pan.addEventListener("pointermove", function (e) {
    if (!drag) return;
    pan.scrollLeft = drag.x - e.clientX;
    pan.scrollTop = drag.y - e.clientY;
  });
  ["pointerup", "pointercancel"].forEach(function (n) { pan.addEventListener(n, function () { drag = null; }); });

  // ---------- τα άρθρα κάτω από την εικόνα ----------
  function getPage(url) {  // το άρθρο της ανοιχτής σελίδας υπάρχει ήδη, τα άλλα φορτώνονται μία φορά
    if (bare(url) === bare(location.href) && document.querySelector("main article.doc")) return Promise.resolve(document);
    if (!pages[url]) {
      pages[url] = fetch(url).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (t) { return new DOMParser().parseFromString(t, "text/html"); });
      pages[url].catch(function () { delete pages[url]; });
    }
    return pages[url];
  }
  function fillRead(sid, arts) {
    var turn = ++asked;
    read.innerHTML = "";
    arts.forEach(function (a, n) {
      var url = new URL(P + a.u, location.href).href;
      var part = document.createElement("section");
      part.className = "lb-part";
      part.setAttribute("data-url", a.u);
      if (arts.length > 1) {
        var count = document.createElement("p");
        count.className = "lb-count";
        count.textContent = T("Άρθρο ", "Article ") + (n + 1) + T(" από ", " of ") + arts.length;
        part.appendChild(count);
      }
      read.appendChild(part);
      getPage(url).then(function (doc) {
        if (turn !== asked) return;  // στο μεταξύ άλλαξε η εικόνα
        var art = document.createElement("article");
        art.className = "doc";
        Array.prototype.forEach.call(doc.querySelector("main article.doc").children, function (k) {
          if (!k.matches(".meta, .related, .helpful, .prevnext")) art.appendChild(document.importNode(k, true));
        });
        art.querySelectorAll(".anchor, figure#shot-" + sid).forEach(function (el) { el.remove(); });
        art.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
        // σύνδεσμοι και εικόνες: ως προς τη διεύθυνση του άρθρου
        art.querySelectorAll("a[href]").forEach(function (l) { l.href = new URL(l.getAttribute("href"), url).href; });
        art.querySelectorAll("img[src]").forEach(function (m) { m.src = new URL(m.getAttribute("src"), url).href; });
        var end = document.createElement("a");
        end.className = "btn btn-primary";
        end.href = url + "#shot-" + sid;
        end.textContent = T("Πήγαινε στο άρθρο →", "Go to the article →");
        art.appendChild(end);
        part.appendChild(art);
      }).catch(function () {  // χωρίς δίκτυο (ή από αρχείο): μένει ο σύνδεσμος
        if (turn !== asked) return;
        var fail = document.createElement("p");
        fail.className = "lb-fail";
        var l = document.createElement("a");
        l.href = url + "#shot-" + sid;
        l.textContent = a.t + " →";
        fail.append(T("Το άρθρο δεν φορτώθηκε εδώ. Ανοίξτε το: ", "The article could not be loaded here. Open it: "), l);
        part.appendChild(fail);
      });
    });
  }
  // ---------- αργή κύλιση προς το άρθρο ----------
  function stopGlide() { cancelAnimationFrame(gliding); gliding = 0; }
  function glide() {
    stopGlide();
    var from = box.scrollTop, to = Math.min(read.offsetTop, box.scrollHeight - box.clientHeight), start = null;
    function step(now) {
      if (start === null) start = now;
      var k = Math.min(1, (now - start) / 1600);
      box.scrollTop = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
      gliding = k < 1 ? requestAnimationFrame(step) : 0;
    }
    gliding = requestAnimationFrame(step);
  }
  ["wheel", "touchstart", "pointerdown"].forEach(function (n) {  // ο αναγνώστης παίρνει τον έλεγχο
    box.addEventListener(n, stopGlide, {passive: true});
  });
  function show(i, url) {  // μετά την τελευταία ξαναρχίζει από την πρώτη, και αντίστροφα
    current = (i + list.length) % list.length;
    var item = list[current];
    // πρώτο το άρθρο από το οποίο ήρθατε, μετά τα υπόλοιπα
    var from = bare(url || location.href);
    shown = item.a.slice().sort(function (x, y) { return (bare(P + y.u) === from) - (bare(P + x.u) === from); });
    stopGlide();
    setZoom(1);
    big.src = item.src;
    big.alt = item.c;
    toArt.hidden = !shown.length;
    box.querySelectorAll(".lb-down").forEach(function (b) { b.hidden = !shown.length; });
    if (shown.length) toArt.href = P + shown[0].u + "#shot-" + item.s;
    box.scrollTop = 0;  // νέα εικόνα: ξεκινάμε από αυτήν
    fillRead(item.s, shown);
  }
  function open(img) {
    var i = find(sidOf(img.src));
    var own = img.parentNode.querySelector(".gallery-links a");  // Οθόνες: το πρώτο άρθρο της εικόνας
    if (i >= 0) {
      list = SHOTS.map(function (d) { return {s: d.s, c: d.c, a: d.a, src: R + "media/shots/" + d.s + ".png"}; });
    } else {  // εικόνα που δεν ανήκει στη σειρά: φαίνεται μόνη της
      list = [{src: img.src, c: img.alt, a: []}];
      i = 0;
    }
    back = {x: window.scrollX, y: window.scrollY};
    box.querySelectorAll(".lb-nav").forEach(function (b) { b.hidden = list.length < 2; });
    box.classList.add("open");
    document.body.style.overflow = "hidden";
    var art = img.closest("article[data-url]");  // Wiki: το άρθρο μέσα στο οποίο είναι η εικόνα
    show(i, own ? own.href : art ? P + art.getAttribute("data-url") : location.href);
    box.focus({preventScroll: true});
  }

  // ---------- κλείσιμο και μετακίνηση ----------
  function close(stay) {
    if (!box.classList.contains("open")) return;
    stopGlide();
    setZoom(1);
    box.classList.remove("open");
    document.body.style.overflow = "";
    // πάμε σε άρθρο (stay false): δεν γυρίζουμε στην παλιά θέση
    if (stay && back) window.scrollTo({left: back.x, top: back.y, behavior: "instant"});
  }
  box.querySelector(".lb-close").addEventListener("click", function () { close(true); });
  box.addEventListener("click", function (e) {
    if (e.target.closest(".lb-down")) { glide(); return; }
    var a = e.target.closest("a");
    if (a) {  // σύνδεσμος: κλείνουν όλα και ανοίγει το άρθρο (σε νέα καρτέλα η προβολή μένει)
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
        close(false);
        var spot = inWiki(a.href, current);
        if (spot) { e.preventDefault(); history.pushState(null, "", "#" + spot.art.id); spot.el.scrollIntoView(); }
      }
      return;
    }
    var img = e.target.closest(".lb-read figure.shot img");  // άλλη εικόνα μέσα στο άρθρο
    if (img) {
      var i = find(sidOf(img.src));
      if (i >= 0) show(i, P + img.closest(".lb-part").getAttribute("data-url"));
    }
  });
  box.querySelectorAll(".lb-nav").forEach(function (b) {
    b.addEventListener("click", function () { show(current + (b.classList.contains("lb-next") ? 1 : -1)); });
  });
  document.addEventListener("keydown", function (e) {
    if (!box.classList.contains("open") || e.metaKey || e.ctrlKey || e.altKey) return;
    stopGlide();
    if (e.key === "Escape") close(true);
    else if (e.key === "+" || e.key === "=") setZoom(zoom + ZOOM_STEP);
    else if (e.key === "-") setZoom(zoom - ZOOM_STEP);
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      show(current + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  imgs.forEach(function (img) {
    img.setAttribute("title", T("Πατήστε για την εικόνα μαζί με το άρθρο", "Click to see the image together with its article"));
    img.addEventListener("click", function () { open(img); });
  });
})();

/* Κουμπί PDF: φορτώνει όλες τις εικόνες, ανοίγει τα κλειστά κομμάτια και μετά ανοίγει την εκτύπωση του browser,
   όπου ο επισκέπτης διαλέγει «Αποθήκευση ως PDF». Με Ctrl/⌘+P γίνεται η ίδια προετοιμασία, χωρίς αναμονή. */
(function () {
  "use strict";
  var opened = [];
  var title = null;
  var one = null;  // το άρθρο που βγαίνει μόνο του, από το σηματάκι δίπλα στον τίτλο
  // Το όνομα του αρχείου PDF το παίρνει ο browser από τον τίτλο της σελίδας: π.χ. «MARS Wiki», «MARS Τι είναι το MARS»,
  // και για ένα άρθρο «MARS Wiki 1 Ξεκινώντας με το MARS»
  var pdfName = function () {
    var icon = one || document.querySelector("article.doc:not([data-url]) [data-pdf]");
    if (icon) return icon.getAttribute("data-pdf").replace(/[\\\/:*?"<>|.]+/g, " ").replace(/\s+/g, " ").trim();
    var tab = document.querySelector(".tab.active");
    return "MARS" + (tab ? " " + tab.textContent.trim() : "");
  };
  var prep = function () {
    if (title === null) { title = document.title; document.title = pdfName(); }
    document.querySelectorAll('main img[loading="lazy"]').forEach(function (img) { img.loading = "eager"; });
    document.querySelectorAll("main details:not([open])").forEach(function (d) { d.open = true; opened.push(d); });
    document.querySelectorAll(".pres .rv").forEach(function (el) { el.classList.add("in"); });
  };
  var loaded = function (root) {
    var waits = Array.prototype.map.call((root || document).querySelectorAll(root ? "img" : "main img"), function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (ok) { img.addEventListener("load", ok); img.addEventListener("error", ok); });
    });
    var limit = new Promise(function (ok) { setTimeout(ok, 30000); });  // αργή σύνδεση: δεν περιμένουμε για πάντα
    return Promise.race([Promise.all(waits), limit]);
  };
  window.addEventListener("beforeprint", prep);
  window.addEventListener("afterprint", function () {
    opened.forEach(function (d) { d.open = false; });
    opened = [];
    if (title !== null) { document.title = title; title = null; }
    if (one) { one.closest("article").classList.remove("print-me"); one = null; }
    document.body.classList.remove("print-one");
  });
  var run = function (b, root) {
    b.disabled = true;
    prep();
    return loaded(root).then(function () {
      b.disabled = false;
      if (window.gtag) window.gtag("event", "print_pdf", {page: location.pathname});
      window.print();
    });
  };
  document.querySelectorAll("[data-pdf]").forEach(function (b) {
    b.addEventListener("click", function () {
      var art = b.closest("article");
      one = b;
      art.classList.add("print-me");
      document.body.classList.add("print-one");
      run(b, art);
    });
  });
  document.querySelectorAll("[data-print-all]").forEach(function (b) {
    b.addEventListener("click", function () { location.href = b.getAttribute("data-print-all") + "?print=all"; });
  });
  document.querySelectorAll("[data-print]").forEach(function (b) {
    var label = b.innerHTML;
    b.addEventListener("click", function () {
      b.textContent = document.documentElement.lang === "en" ? "Preparing…" : "Ετοιμάζεται…";
      run(b).then(function () { b.innerHTML = label; });
    });
  });
  // ήρθαμε από το πάνω κουμπί μιας σελίδας άρθρου: βγαίνει ολόκληρο το Wiki
  if (/[?&]print=all\b/.test(location.search)) {
    history.replaceState(null, "", location.pathname + location.hash);
    var all = document.querySelector("[data-print]");
    if (all) all.click();
  }
})();

/* Κουμπί ΕΛ / EN: η ίδια σελίδα στην άλλη γλώσσα, στο ίδιο σημείο (#…). */
(function () {
  document.querySelectorAll("a.lang-switch").forEach(function (a) {
    a.addEventListener("click", function () {
      if (location.hash) a.href = a.href.split("#")[0] + location.hash;
    });
  });
})();
