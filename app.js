// Анимации и мелочи интерфейса. Корзина и каталог живут в cart.js и catalog.js.
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches;
  // Телефон: тяжёлые эффекты (SVG-размытие, фильтры, бегущий блик) упрощаем, чтобы не лагало
  var lite = matchMedia("(max-width: 860px), (hover: none)").matches; // то же условие, что в style.css
  var cfg = window.SHOP_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  // Контакты берём из config.js, чтобы менять в одном месте
  $$(".tg-link").forEach(function (a) { if (cfg.telegram) a.href = cfg.telegram; });
  $$(".tel-link").forEach(function (a) { if (cfg.phone) a.href = "tel:" + cfg.phone; });

  var lastY = 0;
  addEventListener("scroll", function () {
    $(".header").classList.toggle("hide", scrollY > lastY && scrollY > 300);
    lastY = scrollY;
  }, { passive: true });

  var showcase = $(".showcase");
  var picks = $(".showcase-picks");
  var photo = $(".showcase-photo");
  var name = $(".showcase-name");
  var brand = $(".showcase-brand");
  var notes = $(".showcase-notes");
  var back = $(".showcase-back");
  var scents = $$(".showcase-picks button");
  scents.forEach(function (item) {
    var image = item.querySelector("img");
    item.style.setProperty("--reflection", 'url("' + image.getAttribute("src") + '")');
  });
  var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  var active = scents[0];
  var transitioning = false;
  showcase.hidden = true;
  $(".showcase-controls").hidden = false;
  picks.hidden = false;

  function showScent(pick) {
    active = pick;
    showcase.dataset.scent = pick.dataset.scent;
    name.textContent = pick.querySelector(".pick-name").textContent;
    brand.textContent = pick.dataset.brand;
    $(".showcase-description").textContent = pick.dataset.description;
    $(".showcase-type").textContent = pick.dataset.type;
    $(".showcase-family").textContent = pick.dataset.family;
    notes.textContent = pick.dataset.notes;
    photo.src = pick.querySelector("img").src;
    photo.alt = "Флакон " + brand.textContent + " " + name.textContent;
  }

  function animateScene(element) {
    if (reducedMotion.matches || !element.animate) return;
    element.getAnimations().forEach(function (animation) { animation.cancel(); });
    element.animate([{ opacity: .45, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
      duration: 350,
      easing: "cubic-bezier(.2, .75, .2, 1)"
    });
  }

  // Двигаем сами ниши. Координаты соседей отсчитываются от выбранного флакона.
  function changeView(pick, update) {
    if (transitioning) return;
    if (reducedMotion.matches || !picks.animate) {
      update();
      return;
    }

    var opening = showcase.hidden;
    var scene = $(".showcase-scene");
    var target, bottleSize;
    if (!opening) {
      target = scene.getBoundingClientRect();
      bottleSize = { width: getComputedStyle(photo).width, height: getComputedStyle(photo).height };
      update();
    }
    var boxes = scents.map(function (item) { return item.getBoundingClientRect(); });
    var origin = boxes[scents.indexOf(pick)];
    if (!opening) picks.parentElement.style.gridTemplateRows = picks.offsetHeight + "px";
    if (opening) {
      update();
      target = scene.getBoundingClientRect();
      bottleSize = { width: getComputedStyle(photo).width, height: getComputedStyle(photo).height };
    }

    transitioning = true;
    picks.hidden = false;
    picks.inert = true;
    picks.classList.add("travelling");
    scene.style.visibility = "hidden";
    // Масштаб всей стены совпадает с кадрированием фона крупного плана.
    var style = getComputedStyle(pick);
    var slice = parseFloat(style.getPropertyValue("--slice")) / 100;
    var close = parseFloat(style.getPropertyValue("--close")) / 100;
    var width = target.width * 1.4;
    var height = target.height * 1.55;
    var leftCrop = target.width * (6 * close - 5.6 * slice);
    var topCrop = (height - target.height) * .34;
    var scaleX = width / origin.width;
    var scaleY = height / origin.height;
    var timing = {
      duration: 1150,
      easing: "cubic-bezier(.42, 0, .16, 1)",
      direction: opening ? "normal" : "reverse",
      fill: "both"
    };
    var animations = [];
    function move(element, frames) {
      animations.push(element.animate(frames, timing));
    }
    function bounds(x, y, width, height) {
      return { left: x + "px", top: y + "px", width: width + "px", height: height + "px" };
    }
    scents.forEach(function (item, index) {
      var box = boxes[index];
      var start = bounds(box.left, box.top, box.width, box.height);
      var end = bounds(target.left - leftCrop + (box.left - origin.left) * scaleX,
        target.top - topCrop + (box.top - origin.top) * scaleY,
        box.width * scaleX, box.height * scaleY);
      move(item, [start, end]);
      if (item === pick) {
        item.style.zIndex = "2";
        var rightCrop = width - target.width - leftCrop;
        var bottomCrop = height - target.height - topCrop;
        move(item, [
          { clipPath: "inset(0)", offset: .68 },
          { clipPath: "inset(" + [topCrop, rightCrop, bottomCrop, leftCrop].join("px ") + "px)" }
        ]);
        move(item.querySelector("img"), [
          { width: style.getPropertyValue("--glass"), height: "39%", left: style.getPropertyValue("--centre"), bottom: "31.8%" },
          { width: bottleSize.width, height: bottleSize.height,
            left: (leftCrop + target.width / 2) + "px", bottom: (bottomCrop + target.height * .13) + "px" }
        ]);
      } else {
        move(item.querySelector(".pick-photo"), [
          { opacity: 1, offset: .45 }, { opacity: 0, offset: .94 }
        ]);
      }
      move(item.querySelector(".pick-name"), [{ opacity: 0 }, { opacity: 0 }]);
    });
    if (opening) {
      move($(".showcase-info"), [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 0, transform: "translateY(12px)", offset: .62 },
        { opacity: 1, transform: "none" }
      ]);
    }
    Promise.allSettled(animations.map(function (animation) { return animation.finished; })).then(function () {
      animations.forEach(function (animation) { animation.cancel(); });
      pick.style.zIndex = "";
      picks.classList.remove("travelling");
      picks.parentElement.style.gridTemplateRows = "";
      picks.hidden = opening;
      picks.inert = false;
      scene.style.visibility = "";
      transitioning = false;
      if (!opening) pick.focus({ preventScroll: true });
    });
  }

  picks.addEventListener("click", function (event) {
    var pick = event.target.closest("button");
    if (!pick) return;
    changeView(pick, function () {
      showScent(pick);
      picks.hidden = true;
      showcase.hidden = false;
      back.focus({ preventScroll: true });
    });
  });

  function showGallery() {
    changeView(active, function () {
      showcase.hidden = true;
      picks.hidden = false;
      active.focus();
    });
  }
  back.addEventListener("click", showGallery);

  function stepScent(direction) {
    if (transitioning) return;
    var index = (scents.indexOf(active) + direction + scents.length) % scents.length;
    showScent(scents[index]);
    animateScene(photo);
  }
  $(".showcase-prev").addEventListener("click", function () { stepScent(-1); });
  $(".showcase-next").addEventListener("click", function () { stepScent(1); });
  showcase.addEventListener("keydown", function (event) {
    if (event.key === "Escape") showGallery();
  });

  var link = $(".showcase-link");
  link.addEventListener("click", function (event) {
    if (!window.AllSearch || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.AllSearch(brand.textContent + " " + (active.dataset.catalogName || name.textContent));
  });

  // Плавный переход по ссылкам (CSS scroll-behavior: smooth ломает ScrollTrigger)
  function go(sel) { var el = $(sel); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) { if (!e.defaultPrevented && $(a.getAttribute("href"))) { e.preventDefault(); go(a.getAttribute("href")); } });
  });

  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("gsap-on");

  function splitWords(el) {
    var esc = function (w) { return w.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w"><span>' + esc(w) + "</span></span>"; }).join(" ");
    return el.querySelectorAll(".w > span");
  }

  // Бегущая строка ускоряется от прокрутки
  var mq = gsap.to(".mq-track", { xPercent: -50, duration: 40, ease: "none", repeat: -1 });
  ScrollTrigger.create({
    onUpdate: function (self) {
      var v = Math.min(Math.abs(self.getVelocity()) / 300, 6);
      gsap.to(mq, { timeScale: 1 + v, duration: .2, overwrite: true });
      gsap.to(mq, { timeScale: 1, duration: 1.2, delay: .2 });
    },
  });

  // Заголовки появляются по словам
  $$(".split").forEach(function (h) {
    gsap.from(splitWords(h), { yPercent: 110, duration: .9, stagger: .06, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 85%" } });
  });
  gsap.from(".fmt", { y: 60, opacity: 0, stagger: .15, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".fmt-grid", start: "top 80%" } });
  gsap.from(".steps li", { y: 50, opacity: 0, stagger: .12, duration: .8, scrollTrigger: { trigger: ".steps", start: "top 80%" } });
  gsap.from(".contacts dl > div, .contacts .btns", { x: -30, opacity: 0, stagger: .1, duration: .7, scrollTrigger: { trigger: ".contacts", start: "top 70%" } });
  gsap.from(".map", { clipPath: "inset(0 0 100% 0 round 18px)", duration: 1.2, ease: "power3.inOut", scrollTrigger: { trigger: ".map", start: "top 80%" } });

  // Счётчики
  $$(".why b").forEach(function (b) {
    ScrollTrigger.create({
      trigger: b, start: "top 85%", once: true,
      onEnter: function () {
        if (!b.dataset.count) return;
        var o = { n: 0 };
        gsap.to(o, { n: +b.dataset.count, duration: 1.6, ease: "power2.out", onUpdate: function () { b.textContent = Math.round(o.n).toLocaleString("ru-RU") + (b.dataset.suffix || ""); } });
      },
    });
  });

  // Флакон наполняется слоями: база → сердце → верх, текст подсвечивается в такт
  var layers = $$(".layer");
  gsap.set(".liq", { scaleY: 0, transformOrigin: "50% 100%" });
  var wide = matchMedia("(min-width: 861px)").matches;
  var pyr = gsap.timeline({
    scrollTrigger: { trigger: ".pyramid", start: wide ? "top top" : "top 70%", end: wide ? "+=1600" : "bottom 60%", scrub: .8, pin: wide ? ".pyr-in" : false,
      onUpdate: function (st) {
        var n = Math.min(3, Math.floor(st.progress * 3.3)); // сколько слоёв уже налито
        layers.forEach(function (l) { l.classList.toggle("on", 4 - +l.dataset.l <= n); });
      } },
  });
  pyr.to(".l3", { scaleY: 1, ease: "none" }).to(".l2", { scaleY: 1, ease: "none" }).to(".l1", { scaleY: 1, ease: "none" })
    .to(".cap", { y: -10, ease: "power1.inOut" }, "-=.4");
  gsap.to(".bubbles circle", { y: -200, opacity: 0, duration: 3, stagger: { each: .5, repeat: -1 }, ease: "power1.in" });
  if (!lite) gsap.to(".bottle-glow", { scale: 1.15, opacity: .7, duration: 2.5, yoyo: true, repeat: -1, ease: "sine.inOut" });

  // Цитата: слова загораются по одному, последние – золотом
  var qt = $(".q-text");
  if (qt) {
    qt.innerHTML = qt.textContent.trim().split(/\s+/).map(function (w) { return '<span class="qw">' + w.replace(/</g, "&lt;") + "</span>"; }).join(" ");
    var qws = qt.querySelectorAll(".qw");
    ScrollTrigger.create({
      trigger: ".quote", start: "top 75%", end: "bottom 45%", scrub: true,
      onUpdate: function (st) {
        var n = Math.round(st.progress * qws.length);
        qws.forEach(function (w, i) { w.classList.toggle("lit", i < n); w.classList.toggle("gold", i < n && i >= qws.length - 3); });
      },
    });
  }

  // Наклон карточки и блик за курсором (делегирование – карточки перерисовываются)
  if (fine) {
    var grid = $(".all-grid"), tilted = null;
    grid.addEventListener("mousemove", function (e) {
      var card = e.target.closest(".card");
      if (tilted && tilted !== card) gsap.to(tilted, { rotateX: 0, rotateY: 0, duration: .5 });
      tilted = card;
      if (!card) return;
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      gsap.to(card, { rotateY: (px - .5) * 10, rotateX: (.5 - py) * 8, transformPerspective: 900, duration: .4 });
      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");
    });
    grid.addEventListener("mouseleave", function () { if (tilted) gsap.to(tilted, { rotateX: 0, rotateY: 0, duration: .5 }); tilted = null; });
  }

  // Кнопки слегка тянутся за курсором
  if (fine) $$(".magnetic").forEach(function (b) {
    b.addEventListener("mousemove", function (e) {
      var r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .3 });
    });
    b.addEventListener("mouseleave", function () { gsap.to(b, { x: 0, y: 0, duration: .5, ease: "elastic.out(1, .4)" }); });
  });

  // Эффекты на одном холсте: дымный след курсора, «пшик» при покупке
  var cv = $(".fx"), ctx = cv.getContext("2d"), dpr = lite ? 1 : Math.min(devicePixelRatio || 1, 2), W, H, dirty = true;
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener("resize", size);
  var parts = [], rnd = function (a, b) { return a + Math.random() * (b - a); };
  // kind: 0 – дым (растёт и тает), 1 – капля спрея (летит и гаснет)
  function puff(x, y, kind, vx, vy) { parts.push({ x: x, y: y, vx: vx, vy: vy, life: 0, max: kind ? rnd(35, 60) : rnd(40, 70), r: kind ? rnd(1, 2.6) : rnd(6, 12), kind: kind }); }

  if (fine) addEventListener("mousemove", function (e) { if (Math.random() < .5) puff(e.clientX, e.clientY, 0, rnd(-.3, .3), rnd(-.8, -.2)); }, { passive: true });
  document.addEventListener("fx:spray", function (e) {
    var r = e.detail.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var k = 0; k < 46; k++) { var a = rnd(-2.6, -0.5), v = rnd(2, 7); puff(x, y, 1, Math.cos(a) * v, Math.sin(a) * v); }
    for (var m = 0; m < 6; m++) puff(x + rnd(-20, 20), y - rnd(0, 20), 0, rnd(-1, 1), rnd(-1.5, -.4));
  });

  (function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    // нечего рисовать – холст не трогаем (на телефоне так почти всегда: только «пшик»)
    if (!parts.length) { if (dirty) { ctx.clearRect(0, 0, W, H); dirty = false; } return; }
    dirty = true;
    ctx.clearRect(0, 0, W, H);
    for (var j = parts.length - 1; j >= 0; j--) {
      var p = parts[j];
      p.life++; p.x += p.vx; p.y += p.vy;
      if (p.kind) { p.vx *= .95; p.vy = p.vy * .95 + .05; } else { p.r += .35; p.vx *= .98; }
      var k2 = 1 - p.life / p.max;
      if (k2 <= 0) { parts.splice(j, 1); continue; }
      if (p.kind) { ctx.globalAlpha = k2; ctx.fillStyle = "#f3d9a4"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
      else {
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, "rgba(230,191,120," + (.16 * k2) + ")"); g.addColorStop(1, "rgba(230,191,120,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  })(0);

  // Пересчёт позиций, когда страница меняет высоту (подгрузились фото, каталог) – не чаще раза в 300 мс,
  // иначе при загрузке он запускается десятки раз подряд и тормозит заставку
  var rt;
  new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { ScrollTrigger.refresh(); }, 300); }).observe(document.body);
})();
