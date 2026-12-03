(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Entrada da abertura
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("loaded")));

  // Menu
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  // Placa em modal
  const plaque = document.getElementById("placa");
  const openBtn = document.querySelector("[data-plaque-open]");
  if (plaque && openBtn && typeof plaque.showModal === "function") {
    openBtn.addEventListener("click", () => {
      plaque.showModal();
      document.body.classList.add("dialog-open");
      plaque.querySelector(".plaque").scrollTop = 0;
    });
    plaque.querySelector("[data-plaque-close]").addEventListener("click", () => plaque.close());
    plaque.addEventListener("click", (e) => { if (e.target === plaque) plaque.close(); });
    plaque.addEventListener("close", () => { document.body.classList.remove("dialog-open"); openBtn.focus(); });
  }

  // Balão "?" da capa: modal sobre o artista
  const artist = document.getElementById("artista");
  const artistBtn = document.querySelector("[data-artist-open]");
  if (artist && artistBtn && typeof artist.showModal === "function") {
    artistBtn.addEventListener("click", () => {
      artist.showModal();
      document.body.classList.add("dialog-open");
    });
    artist.querySelector("[data-artist-close]").addEventListener("click", () => artist.close());
    artist.addEventListener("click", (e) => {
      if (e.target !== artist) return;
      const r = artist.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) artist.close();
    });
    artist.addEventListener("close", () => { document.body.classList.remove("dialog-open"); artistBtn.focus(); });
  }

  // Memórias: visualizador de fotos (mesmo do site do Auditório)
  const photoDialog = document.getElementById("photo-dialog");
  const photoItems = [...document.querySelectorAll(".memories .gallery-item")];
  if (photoDialog && photoItems.length && typeof photoDialog.showModal === "function") {
    const photos = photoItems.map((item) => {
      const img = item.querySelector("img");
      return {
        src: img.dataset.full || img.getAttribute("src"),
        alt: img.alt,
        caption: item.querySelector("figcaption").firstChild.textContent.trim(),
        trigger: item.querySelector(".photo-button"),
      };
    });
    const large = photoDialog.querySelector(".lightbox-image");
    let pos = 0;
    let lastTrigger;
    const zoom = photoZoom(photoDialog.querySelector(".lightbox-stage"), large);
    const render = () => {
      const photo = photos[pos];
      zoom.reset();
      large.decoding = "async";
      large.src = photo.src;
      large.alt = photo.alt;
      photoDialog.querySelector(".lightbox-caption").textContent = photo.caption;
      photoDialog.querySelector(".lightbox-counter").textContent =
        `${String(pos + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`;
    };
    const move = (dir) => { pos = (pos + dir + photos.length) % photos.length; render(); };
    photos.forEach((photo, i) => photo.trigger.addEventListener("click", () => {
      pos = i;
      lastTrigger = photo.trigger;
      render();
      photoDialog.showModal();
      document.body.classList.add("dialog-open");
      photoDialog.querySelector(".lightbox-close").focus();
    }));
    photoDialog.querySelector(".lightbox-close").addEventListener("click", () => photoDialog.close());
    photoDialog.querySelector(".lightbox-prev").addEventListener("click", () => move(-1));
    photoDialog.querySelector(".lightbox-next").addEventListener("click", () => move(1));
    photoDialog.addEventListener("close", () => {
      zoom.reset();
      document.body.classList.remove("dialog-open");
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    });
    photoDialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowLeft" ? -1 : 1); }
    });
    photoDialog.addEventListener("click", (e) => {
      if (e.target === photoDialog || e.target.classList.contains("lightbox-stage")) photoDialog.close();
    });
    let touch;
    const stage = photoDialog.querySelector(".lightbox-stage");
    stage.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (!touch || !e.changedTouches.length) return;
      if (zoom.active()) { touch = null; return; }
      const dx = e.changedTouches[0].clientX - touch.x;
      const dy = e.changedTouches[0].clientY - touch.y;
      touch = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  // Rolagem: cabeçalho, barra de leitura e paralaxe
  const progress = document.querySelector(".reading-progress");
  const parallax = [...document.querySelectorAll("[data-parallax]")];
  let lastY = scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle("scrolled", y > 24);
    header.classList.toggle("hidden", y > lastY && y > 400 && !nav.classList.contains("open"));
    lastY = y;
    const max = root.scrollHeight - innerHeight;
    progress.style.setProperty("--progress", max > 0 ? y / max : 0);
    if (!reduce) {
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const offset = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.parallax);
        const img = el.querySelector("img");
        if (img) img.style.setProperty("--py", `${offset}px`);
      });
    }
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Item do menu ativo
  const links = [...nav.querySelectorAll("a")];
  const spy = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
    }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));

  // Revelar ao rolar
  const io = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      io.unobserve(entry.target);
    }),
    { rootMargin: "0px 0px -10% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Linha do tempo: desenha a linha e conta os anos
  const timeline = document.querySelector(".timeline");
  const countUp = (el) => {
    const end = +el.dataset.count;
    const start = end - 30;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(start + (end - start) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    timeline.classList.add("drawn");
    if (!reduce) timeline.querySelectorAll("[data-count]").forEach(countUp);
    obs.disconnect();
  }, { threshold: 0.4 }).observe(timeline);

  // Letreiro de cidades: duplica o conteúdo para girar sem emenda
  const track = document.querySelector(".marquee-track");
  track.innerHTML += track.innerHTML;
  [...track.children].slice(track.children.length / 2).forEach((s) => s.setAttribute("aria-hidden", "true"));

  // Valores acendendo um a um
  const values = [...document.querySelectorAll(".values li")];
  if (!reduce) {
    let n = 0;
    setInterval(() => {
      values.forEach((v, i) => v.classList.toggle("lit", i === n % values.length));
      n++;
    }, 1600);
  }

  // Celular: a capa se move com o giroscópio (precisa de HTTPS; no iPhone pede permissão no primeiro toque)
  const heroEl = document.querySelector(".hero");
  if (!fine && !reduce && "DeviceOrientationEvent" in window) {
    let base = null, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, visible = true;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const frame = () => {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      heroEl.style.setProperty("--px", cx.toFixed(3));
      heroEl.style.setProperty("--py", cy.toFixed(3));
      heroEl.style.setProperty("--mx", `${50 + cx * 30}%`);
      heroEl.style.setProperty("--my", `${40 + cy * 20}%`);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(frame) : 0;
    };
    const onTilt = (e) => {
      if (e.gamma == null || e.beta == null || !visible) return;
      // Em pé usa gamma (esq./dir.) e beta (frente/trás); deitado, os eixos trocam
      const angle = (screen.orientation && screen.orientation.angle) || 0;
      let x = e.gamma, y = e.beta;
      if (angle === 90) { x = e.beta; y = -e.gamma; }
      else if (angle === 270 || angle === -90) { x = -e.beta; y = e.gamma; }
      if (!base) { base = { x, y }; heroEl.classList.add("gyro"); }
      // O ponto neutro acompanha devagar a posição em que a pessoa segura o aparelho
      base.x += (x - base.x) * 0.01; base.y += (y - base.y) * 0.01;
      tx = clamp((x - base.x) / 18); ty = clamp((y - base.y) / 18);
      if (!raf) raf = requestAnimationFrame(frame);
    };
    // Android já envia os dados; o iPhone só depois da permissão, pedida no primeiro toque
    addEventListener("deviceorientation", onTilt, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(heroEl);
    addEventListener("orientationchange", () => { base = null; });
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      addEventListener("touchend", () => {
        try { Promise.resolve(DeviceOrientationEvent.requestPermission()).catch(() => {}); } catch (_) {}
      }, { once: true });
    }
  }

  if (!fine || reduce) return;

  // Abertura: brilho que segue o mouse e camadas (halo, estátua, título) com profundidade
  const hero = heroEl;
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", `${e.clientX - r.left}px`);
    hero.style.setProperty("--my", `${e.clientY - r.top}px`);
    hero.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * 2);
    hero.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * 2);
  });

  // Luz nos cartões da família
  document.querySelectorAll(".member").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--cx", `${e.clientX - r.left}px`);
      card.style.setProperty("--cy", `${e.clientY - r.top}px`);
    });
  });
})();

// Zoom nas fotos ampliadas (03/12/2026): roda do mouse ou clique no computador,
// pinça com dois dedos ou toque duplo no celular; com a foto ampliada, arrastar move a foto.
function photoZoom(stage, img) {
  const MAX = 5;
  const pts = new Map();
  let s = 1, x = 0, y = 0;
  let gesture = null;
  let multi = false;
  let dragged = false;
  let downOnImg = false;
  let lastTap = null;
  const apply = (animate) => {
    img.style.transition = animate ? "transform .25s ease" : "none";
    img.style.transform = s > 1 ? `translate(${x}px, ${y}px) scale(${s})` : "";
    stage.classList.toggle("is-zoomed", s > 1);
  };
  const clamp = () => {
    s = Math.min(MAX, Math.max(1, s));
    if (s < 1.02) { s = 1; x = 0; y = 0; return; }
    const mx = (img.offsetWidth * (s - 1)) / 2;
    const my = (img.offsetHeight * (s - 1)) / 2;
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
  };
  // Centro da foto na tela sem o deslocamento do zoom.
  const center = () => {
    const r = img.getBoundingClientRect();
    return { x: r.left + r.width / 2 - x, y: r.top + r.height / 2 - y };
  };
  const zoomAt = (next, px, py, animate) => {
    const c = center();
    const k = Math.min(MAX, Math.max(1, next)) / s;
    x = px - c.x - k * (px - c.x - x);
    y = py - c.y - k * (py - c.y - y);
    s *= k;
    clamp();
    apply(animate);
  };
  const reset = () => { s = 1; x = 0; y = 0; pts.clear(); gesture = null; apply(false); };
  const startGesture = () => {
    const list = [...pts.values()];
    if (list.length >= 2) {
      const [a, b] = list;
      gesture = {
        pinch: true, s0: s, x0: x, y0: y, c: center(),
        d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2,
      };
    } else if (list.length === 1) {
      gesture = { pinch: false, x0: x, y0: y, px: list[0].x, py: list[0].y };
    } else gesture = null;
  };

  stage.addEventListener("wheel", (e) => {
    if (e.ctrlKey && !e.deltaY) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1;
    zoomAt(s * Math.exp(-e.deltaY * unit * 0.0022), e.clientX, e.clientY, false);
  }, { passive: false });

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!pts.size) { multi = false; dragged = false; downOnImg = e.target === img; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x1: e.clientX, y1: e.clientY, onImg: e.target === img });
    if (pts.size > 1) multi = true;
    if (s > 1 || pts.size > 1) e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    startGesture();
  });
  stage.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId);
    if (!p || !gesture) return;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x1, p.y - p.y1) > 6) dragged = true;
    if (gesture.pinch) {
      const [a, b] = [...pts.values()];
      const k = Math.min(MAX, Math.max(1, gesture.s0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d0)) / gesture.s0;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, c = gesture.c;
      s = gesture.s0 * k;
      x = mx - c.x - k * (gesture.mx - c.x - gesture.x0);
      y = my - c.y - k * (gesture.my - c.y - gesture.y0);
      clamp();
      apply(false);
    } else if (s > 1) {
      x = gesture.x0 + p.x - gesture.px;
      y = gesture.y0 + p.y - gesture.py;
      clamp();
      apply(false);
    }
  });
  const end = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    pts.delete(e.pointerId);
    startGesture();
    if (e.type !== "pointerup" || multi || dragged || pts.size) return;
    if (!p.onImg) return;
    if (e.pointerType === "mouse") {
      // Clique na foto: aproxima onde clicou; clicando de novo, volta ao tamanho normal.
      if (s > 1) { s = 1; x = 0; y = 0; apply(true); } else zoomAt(2.5, e.clientX, e.clientY, true);
      return;
    }
    // Toque duplo no celular.
    if (lastTap && e.timeStamp - lastTap.t < 450 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
      lastTap = null;
      if (s > 1) { s = 1; x = 0; y = 0; apply(true); } else zoomAt(2.5, e.clientX, e.clientY, true);
    } else lastTap = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  // Clicar na foto, arrastar ou usar dois dedos não fecha o visualizador.
  stage.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (dragged || multi || downOnImg) e.stopPropagation();
    dragged = multi = downOnImg = false;
  }, true);
  img.addEventListener("dragstart", (e) => e.preventDefault());
  addEventListener("resize", () => { if (s > 1) { clamp(); apply(false); } });

  return { reset, active: () => s > 1 || multi };
}
