(() => {
  "use strict";
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
    menuButton.textContent = open ? "Close menu" : "Menu";
  }
  menuButton.addEventListener("click", () =>
    setMenu(!nav.classList.contains("open")),
  );
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
  window
    .matchMedia("(max-width: 1000px)")
    .addEventListener("change", () => setMenu(false));

  const allItems = Array.from(document.querySelectorAll(".gallery-item"));
  let items = allItems.slice();
  const dialog = document.getElementById("lightbox");
  const image = document.getElementById("lightbox-image");
  const caption = document.getElementById("lightbox-caption");
  let current = 0;
  let opener;
  function show(index) {
    current = (index + items.length) % items.length;
    const source = items[current].querySelector("img");
    image.src = source.currentSrc || source.src;
    image.alt = source.alt;
    caption.textContent = items[current].querySelector("span").textContent;
  }
  allItems.forEach((item) =>
    item.addEventListener("click", () => {
      opener = item;
      show(items.indexOf(item));
      dialog.showModal();
      dialog.querySelector(".lightbox-close").focus();
    }),
  );
  dialog
    .querySelector(".lightbox-close")
    .addEventListener("click", () => dialog.close());
  dialog
    .querySelector(".lightbox-prev")
    .addEventListener("click", () => show(current - 1));
  dialog
    .querySelector(".lightbox-next")
    .addEventListener("click", () => show(current + 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(current - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(current + 1);
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("close", () => opener?.focus());

  // Progressive enhancements: slideshow, photo filters and scroll feedback.
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const slides = [...document.querySelectorAll(".hero-slide")];
  const controls = document.querySelector(".hero-controls");
  const pause = document.getElementById("hero-pause");
  const visual = document.querySelector(".hero");
  const heroCopy = document.querySelector(".hero-copy");
  function animateHero(intro = false) {
    heroCopy.classList.remove("is-animating", "is-intro");
    if (motion.matches || heroCopy.contains(document.activeElement)) return;
    // Restart the CSS timeline after a slide change without cloning content.
    void heroCopy.offsetWidth;
    heroCopy.classList.add("is-animating");
    if (intro) heroCopy.classList.add("is-intro");
  }
  let slide = 0,
    playing = !motion.matches,
    timer = null,
    inView = true,
    hovered = false,
    focused = false;
  function displaySlide(index) {
    slide = (index + slides.length) % slides.length;
    slides.forEach((el, i) => {
      el.classList.toggle("is-active", i === slide);
      el.setAttribute("aria-hidden", String(i !== slide));
    });
    animateHero();
  }
  function schedule() {
    clearInterval(timer);
    pause.title = playing ? "Pause slideshow" : "Play slideshow";
    pause.setAttribute("aria-pressed", String(playing));
    if (playing && inView && !hovered && !focused && !document.hidden)
      timer = setInterval(() => displaySlide(slide + 1), 3000);
  }
  function choose(index) {
    playing = false;
    displaySlide(index);
    schedule();
  }
  controls.hidden = false;
  document
    .getElementById("hero-prev")
    .addEventListener("click", () => choose(slide - 1));
  document
    .getElementById("hero-next")
    .addEventListener("click", () => choose(slide + 1));
  pause.addEventListener("click", () => {
    playing = !playing;
    schedule();
  });
  controls.addEventListener("mouseenter", () => {
    hovered = true;
    schedule();
  });
  controls.addEventListener("mouseleave", () => {
    hovered = false;
    schedule();
  });
  controls.addEventListener("focusin", () => {
    focused = true;
    schedule();
  });
  controls.addEventListener("focusout", (e) => {
    if (!controls.contains(e.relatedTarget)) {
      focused = false;
      schedule();
    }
  });
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", (e) => {
    if (e.matches) playing = false;
    schedule();
  });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        schedule();
      },
      { threshold: 0.25 },
    ).observe(visual);
  schedule();
  animateHero(true);

  // The archive uses native horizontal scrolling, so touch swipes, trackpads,
  // and keyboard focus work without a drag library. Optional autoplay is opt-in.
  const track = document.getElementById("archive-track");
  const archiveControls = document.querySelector(".archive-controls");
  const prev = document.getElementById("archive-prev");
  const next = document.getElementById("archive-next");
  const archivePlay = document.getElementById("archive-play");
  let archivePlaying = false,
    archiveTimer = null,
    archiveInView = false;
  let archiveHovered = false,
    archiveFocused = false;
  function archiveState() {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max - 2;
    archivePlay.disabled = max <= 2 || motion.matches;
  }
  function moveArchive(direction, wrap = false) {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    if (max <= 2 || !items.length) return;
    const position = track.scrollLeft;
    const origin = track.getBoundingClientRect().left;
    const stops = [
      ...new Set(
        items.map((el) =>
          Math.min(
            max,
            Math.max(
              0,
              Math.round(el.getBoundingClientRect().left - origin + position),
            ),
          ),
        ),
      ),
    ];
    let target =
      direction > 0
        ? stops.find((x) => x > position + 3)
        : [...stops].reverse().find((x) => x < position - 3);
    if (target === undefined && wrap) target = direction > 0 ? 0 : max;
    if (target !== undefined)
      track.scrollTo({
        left: target,
        behavior: motion.matches ? "instant" : "smooth",
      });
  }
  function scheduleArchive() {
    clearInterval(archiveTimer);
    archivePlay.title = archivePlaying ? "Pause slideshow" : "Play slideshow";
    archivePlay.setAttribute("aria-pressed", String(archivePlaying));
    if (
      archivePlaying &&
      archiveInView &&
      !archiveHovered &&
      !archiveFocused &&
      !document.hidden &&
      !dialog.open &&
      !motion.matches
    ) {
      archiveTimer = setInterval(() => moveArchive(1, true), 4200);
    }
  }
  function stopArchive() {
    archivePlaying = false;
    scheduleArchive();
  }
  archiveControls.hidden = false;
  prev.addEventListener("click", () => {
    stopArchive();
    moveArchive(-1);
  });
  next.addEventListener("click", () => {
    stopArchive();
    moveArchive(1);
  });
  archivePlay.addEventListener("click", () => {
    archivePlaying = !archivePlaying;
    scheduleArchive();
  });
  track.addEventListener("scroll", archiveState, { passive: true });
  track.addEventListener("pointerdown", stopArchive, { passive: true });
  track.addEventListener("wheel", stopArchive, { passive: true });
  track.addEventListener("mouseenter", () => {
    archiveHovered = true;
    scheduleArchive();
  });
  track.addEventListener("mouseleave", () => {
    archiveHovered = false;
    scheduleArchive();
  });
  track.addEventListener("focusin", () => {
    archiveFocused = true;
    scheduleArchive();
  });
  track.addEventListener("focusout", (e) => {
    if (!track.contains(e.relatedTarget)) {
      archiveFocused = false;
      scheduleArchive();
    }
  });
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      stopArchive();
      moveArchive(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  document.addEventListener("visibilitychange", scheduleArchive);
  dialog.addEventListener("close", scheduleArchive);
  motion.addEventListener("change", () => {
    if (motion.matches) stopArchive();
    archiveState();
  });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(
      (entries) => {
        archiveInView = entries[0].isIntersecting;
        scheduleArchive();
      },
      { threshold: 0.2 },
    ).observe(track);
  if ("ResizeObserver" in window)
    new ResizeObserver(archiveState).observe(track);
  else window.addEventListener("resize", archiveState);
  archiveState();

  const filters = document.querySelector(".gallery-filters");
  filters.hidden = false;
  filters.addEventListener("click", (e) => {
    const button = e.target.closest("[data-filter]");
    if (!button) return;
    filters
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    items = allItems.filter((item) => {
      const visible =
        button.dataset.filter === "all" ||
        item.dataset.category === button.dataset.filter;
      item.hidden = !visible;
      return visible;
    });
    stopArchive();
    track.scrollTo({ left: 0, behavior: "instant" });
    requestAnimationFrame(archiveState);
  });
  document.querySelectorAll("[data-service]").forEach((link) =>
    link.addEventListener("click", () => {
      document.querySelector('#booking-form select[name="service"]').value =
        link.dataset.service;
    }),
  );
  const header = document.querySelector(".site-header");
  const sectionLinks = [...nav.querySelectorAll('a[href^="#"]:not(.button)')];
  const sections = sectionLinks.map((link) =>
    document.querySelector(link.getAttribute("href")),
  );
  let queued = false;
  function updateScroll() {
    queued = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 12);
    let active = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= header.offsetHeight + 100)
        active = i;
    });
    if (
      document.getElementById("booking").getBoundingClientRect().top <=
        header.offsetHeight + 100 &&
      document.getElementById("contact").getBoundingClientRect().top >
        header.offsetHeight + 100
    )
      active = -1;
    sectionLinks.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function queueScroll() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(updateScroll);
    }
  }
  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll);
  queueScroll();
  if ("IntersectionObserver" in window && !motion.matches) {
    const revealObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px 20px 0px" },
    );
    document.documentElement.classList.add("motion-ready");
    document
      .querySelectorAll(".services-grid article,.approach-list article")
      .forEach((el, i) =>
        el.style.setProperty("--reveal-delay", `${(i % 2) * 90}ms`),
      );
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top > innerHeight) {
        el.classList.add("will-reveal");
        revealObserver.observe(el);
      }
    });
  }

  // No enquiry endpoint exists in this project. Prepare an email rather than claiming delivery.
  const email = "info@gigantictours.com"; // Existing site address; owner should verify before launch.
  const forms = [
    [
      "booking-form",
      "School trip enquiry",
      {
        school: "School / organisation",
        contactPerson: "Contact person",
        email: "Email",
        phone: "Phone",
        date: "Preferred date",
        service: "Service",
        students: "Pupils",
        adults: "Adults",
        destination: "Destination",
        details: "Additional information",
      },
    ],
    [
      "contact-form",
      "Gigantic Tours enquiry",
      { name: "Name", email: "Email", phone: "Phone", message: "Message" },
    ],
  ];
  const dateInput = document.querySelector('[name="date"]');
  const now = new Date();
  dateInput.min = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  forms.forEach(([id, subject, labels]) => {
    const form = document.getElementById(id);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const body = Object.entries(labels)
        .map(
          ([name, label]) => `${label}: ${String(data.get(name) || "").trim()}`,
        )
        .join("\n");
      form.querySelector(".form-status").textContent =
        "Review and send the draft in your email application. If it does not open, email " +
        email +
        " directly. Your details have not been sent or stored by this website.";
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  });
  document.getElementById("year").textContent = String(now.getFullYear());
})();
