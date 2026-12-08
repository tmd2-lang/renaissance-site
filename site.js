/* =========================================================
   Renaissance: behavior shared by every page
   (smooth scroll, the glass nav, the menu, the footer, in-page links).
   Each page then loads its own script: script.js for the homepage, about.js for About.
   ========================================================= */

gsap.registerPlugin(ScrollTrigger);

/* ---------- Reduce motion: true when the visitor turned on "Reduce motion" in their device settings ---------- */
// Then: no smooth scroll, no growing panels, no shrinking cards, no rising stats, a still film (film.js).
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Smooth scroll (Lenis), driven by GSAP's clock so ScrollTrigger stays in sync ---------- */
const lenis = new Lenis({
  // lerp 1 = no easing: the page moves exactly as far as the wheel says, like normal scrolling
  lerp: reduceMotion ? 1 : 0.1,
});

lenis.on("scroll", ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});

gsap.ticker.lagSmoothing(0);

/* ---------- Nav: light glass over the first screen, solid navy once you're past it ---------- */
const nav = document.querySelector(".nav");
// the first screen: the homepage hero, or the photo block at the top of an inner page
const hero = document.querySelector(".hero, .page-hero");

if (hero) {
  ScrollTrigger.create({
    trigger: hero,
    // solid as soon as the bottom of the first screen reaches the bar (about 90px from the top)
    start: "bottom 90px",
    end: "max",
    toggleClass: { targets: nav, className: "is-solid" },
  });
} else {
  // pages that start on white (Our People, Contact) have no photo to see through, so the bar is solid from the start
  nav.classList.add("is-solid");
}

/* ---------- Pieces used on more than one page (each does nothing where its elements are missing) ---------- */

/* ---------- Grow in view (Solutions, Partner CTA): the panel grows to full size as it arrives ---------- */
document.querySelectorAll(reduceMotion ? "none" : "[data-grow]").forEach((panel) => {
  gsap.fromTo(
    panel,
    { scale: 0.95, borderRadius: 6 },
    {
      scale: 1,
      borderRadius: 0,
      ease: "none",
      scrollTrigger: {
        trigger: panel,
        // its top moving from 90% to 75% down the screen drives the whole change
        start: "top 90%",
        end: "top 75%",
        scrub: true,
      },
    }
  );
});

/* ---------- Media break: the glass panel rises and fades in as it scrolls into view ---------- */
// Scrubbed to the scroll, so it moves with your hand: 60px lower and invisible when its top is
// at 90% of the screen, in place by the time its top reaches 50%.
const cityPanel = document.querySelector(".city__panel");

if (cityPanel && !reduceMotion) {
  gsap.fromTo(cityPanel, { y: 60, opacity: 0 }, {
    y: 0,
    opacity: 1,
    ease: "none",
    scrollTrigger: { trigger: cityPanel, start: "top 90%", end: "top 50%", scrub: true },
  });
}

/* ---------- Contact panel: same curve-in as the media break ---------- */
// Starts edge to edge, pulls in to the margins with rounded corners while its top rises from 80% to 20%.
const ctaPanel = document.querySelector(".cta");

if (ctaPanel && !reduceMotion) {
  gsap.fromTo(ctaPanel, { "--k": 0 }, {
    "--k": 1,
    ease: "none",
    scrollTrigger: { trigger: ctaPanel, start: "top 80%", end: "top 20%", scrub: true },
  });
}

/* ---------- Media break: the film plays only while it's on screen ---------- */
// Not with "reduce motion" on: then the still poster frame stays.
const cityVideo = document.querySelector(".city__video");

if (cityVideo) {
  // phones show the poster cropped from the tall phone version, matching the phone video
  if (window.matchMedia("(max-width: 767px)").matches) {
    cityVideo.poster = "assets/media/long-view-poster-phone.webp";
  }

  if (!reduceMotion) {
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        // play() returns a promise that rejects if the browser blocks autoplay (e.g. low-power mode): keep the poster
        cityVideo.play().catch(() => {});
      } else {
        cityVideo.pause();
      }
    }, { rootMargin: "200px 0px" }).observe(cityVideo);
  }
}

/* ---------- Media break: "Watch the film" opens the film full screen, with controls ---------- */
// Desktop and Android: our own dark stage with a glass control bar, put into the browser's full-screen mode.
// iPhone: Safari can't make a page full screen, so the card's own video goes into the iPhone player,
// which has play/pause and scrubbing built in.
const playButton = document.querySelector(".city__play");
const player = document.querySelector(".player");

if (playButton && player && cityVideo) {
  const film = player.querySelector(".player__video");
  const toggle = player.querySelector(".player__toggle");
  const restart = player.querySelector(".player__restart");
  const closeButton = player.querySelector(".player__close");
  const scrub = player.querySelector(".player__scrub");
  const now = player.querySelector(".player__now");
  const total = player.querySelector(".player__total");
  let idleTimer;
  let scrubbing = false;

  // 27.3 → "0:27"
  const clock = (seconds) => {
    const s = Math.floor(seconds || 0);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  // the scrub bar and the times follow the film
  const showTime = () => {
    const share = film.duration ? film.currentTime / film.duration : 0;
    if (!scrubbing) scrub.value = Math.round(share * 1000);
    scrub.style.setProperty("--p", scrub.value / 10 + "%");
    now.textContent = clock(film.currentTime);
  };

  // the bar hides after 2.5s without the mouse moving, and comes back on any move or tap
  const wake = () => {
    player.classList.remove("is-idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!film.paused) player.classList.add("is-idle");
    }, 2500);
  };

  const open = () => {
    // iPhone: hand the card's video to the built-in player, from the start
    if (!document.fullscreenEnabled && cityVideo.webkitEnterFullscreen) {
      cityVideo.currentTime = 0;
      cityVideo.play().catch(() => {});
      cityVideo.webkitEnterFullscreen();
      return;
    }

    // the right file for the screen: the phone cut is smaller
    const phone = window.matchMedia("(max-width: 767px)").matches;
    const src = phone ? "assets/media/long-view-phone.mp4" : "assets/media/long-view.mp4";
    if (!film.src.endsWith(src)) film.src = src;

    cityVideo.pause();
    player.hidden = false;
    lenis.stop();
    film.currentTime = 0;
    film.play().catch(() => {});
    player.requestFullscreen?.().catch(() => {});
    closeButton.focus();
    wake();
  };

  const close = () => {
    if (player.hidden) return;
    film.pause();
    player.hidden = true;
    clearTimeout(idleTimer);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    lenis.start();
    if (!reduceMotion) cityVideo.play().catch(() => {});
    playButton.focus();
  };

  const playPause = () => {
    if (film.paused) film.play().catch(() => {});
    else film.pause();
  };

  playButton.addEventListener("click", open);
  closeButton.addEventListener("click", close);
  toggle.addEventListener("click", playPause);
  restart.addEventListener("click", () => {
    film.currentTime = 0;
    film.play().catch(() => {});
  });

  // clicking the film itself pauses or plays it, like most players
  film.addEventListener("click", playPause);

  // play/pause icon and label follow the film
  film.addEventListener("play", () => {
    player.classList.remove("is-paused");
    toggle.setAttribute("aria-label", "Pause");
    wake();
  });
  film.addEventListener("pause", () => {
    player.classList.add("is-paused");
    toggle.setAttribute("aria-label", "Play");
    player.classList.remove("is-idle");
  });
  film.addEventListener("loadedmetadata", () => {
    total.textContent = clock(film.duration);
  });
  film.addEventListener("timeupdate", showTime);

  // dragging the scrub bar moves the film right away
  scrub.addEventListener("input", () => {
    scrubbing = true;
    if (film.duration) film.currentTime = (scrub.value / 1000) * film.duration;
    showTime();
  });
  scrub.addEventListener("change", () => {
    scrubbing = false;
  });

  player.addEventListener("mousemove", wake);
  player.addEventListener("touchstart", wake, { passive: true });

  // leaving full screen with the browser's own Esc closes the player too
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) close();
  });

  // keys: Esc closes, Space plays/pauses, arrows jump 5 seconds back or ahead
  document.addEventListener("keydown", (event) => {
    if (player.hidden) return;
    if (event.key === "Escape") close();
    if (event.key === " " && event.target !== toggle && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      playPause();
    }
    if (event.key === "ArrowLeft" && event.target !== scrub) film.currentTime = Math.max(0, film.currentTime - 5);
    if (event.key === "ArrowRight" && event.target !== scrub) film.currentTime = Math.min(film.duration || 0, film.currentTime + 5);
    wake();
  });
}

/* ---------- Footer: the big name rises into place as you reach the bottom (from v8) ---------- */
const footerWord = document.querySelector(".footer__word");

if (footerWord && !reduceMotion) {
  gsap.from(footerWord, {
    yPercent: 45,
    ease: "none",
    scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
  });
}

/* ---------- Our Philosophy (.edge): the four points fade up one after another, once ---------- */
gsap.set(".edge", { opacity: 0, y: reduceMotion ? 0 : 32 });

ScrollTrigger.batch(".edge", {
  start: "top 85%",
  once: true,
  // points that arrive together (side by side) come in 0.12s apart
  onEnter: (points) =>
    gsap.to(points, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: "power2.out",
    }),
});

/* ---------- Menu: open / close ---------- */
const menu = document.querySelector(".menu");
const openButton = document.querySelector(".nav__menu");
const closeButton = document.querySelector(".menu__close");
const panel = menu.querySelector(".menu__panel");
const backdrop = menu.querySelector(".menu__backdrop");
const items = menu.querySelectorAll(".menu__items li");
const fadeLast = menu.querySelectorAll(".menu__legal-col, .menu__tile");

let menuTimeline = null;
let closeTween = null;

function openMenu() {
  lenis.stop();
  menu.classList.add("is-open");
  menu.setAttribute("aria-hidden", "false");
  openButton.setAttribute("aria-expanded", "true");

  // The panel grows leftward from the Menu button
  const buttonBox = openButton.getBoundingClientRect();
  const panelBox = panel.getBoundingClientRect();

  // stop any close that is still fading out, so it can't hide the menu we're opening
  if (closeTween) {
    closeTween.kill();
    closeTween = null;
    gsap.set([panel, backdrop], { clearProps: "opacity" });
  }

  if (menuTimeline) {
    menuTimeline.kill();
  }

  menuTimeline = gsap.timeline();

  menuTimeline.fromTo(
    backdrop,
    { opacity: 0 },
    { opacity: 1, duration: 0.4, ease: "power2.out" },
    0
  );

  // clip-path reveals the panel: full height at once, growing leftward from the button's left edge
  const fromLeft = Math.max(0, buttonBox.left - panelBox.left);
  menuTimeline.fromTo(
    panel,
    { clipPath: `inset(0px 0px 0px ${fromLeft}px)` },
    { clipPath: "inset(0px 0px 0px 0px)", duration: 0.35, ease: "power3.out" },
    0
  );

  // links slide in from the right, one after another
  menuTimeline.fromTo(
    items,
    { x: 60, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.08 },
    0.15
  );

  // the small links and tiles fade in last; the divider line is already there
  menuTimeline.fromTo(
    fadeLast,
    { opacity: 0 },
    { opacity: 1, duration: 0.4, ease: "power2.out" },
    0.55
  );

  closeButton.focus({ preventScroll: true });
}

function closeMenu() {
  if (!menu.classList.contains("is-open")) {
    return;
  }

  if (menuTimeline) {
    menuTimeline.kill();
  }

  closeTween = gsap.to([panel, backdrop], {
    opacity: 0,
    duration: 0.25,
    ease: "power2.in",
    onComplete: () => {
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      gsap.set([panel, backdrop], { clearProps: "opacity" });
      closeTween = null;
      lenis.start();
    },
  });

  openButton.setAttribute("aria-expanded", "false");
  openButton.focus({ preventScroll: true });
}

openButton.addEventListener("click", openMenu);
closeButton.addEventListener("click", closeMenu);
backdrop.addEventListener("click", closeMenu);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

/* ---------- Menu: hovering a link shows its big number bottom left ---------- */
const menuLinks = menu.querySelectorAll(".menu__item");
const numbers = menu.querySelectorAll(".menu__number");

menuLinks.forEach((link, index) => {
  link.addEventListener("mouseenter", () => {
    numbers.forEach((number, i) => {
      number.classList.toggle("is-active", i === index);
    });
  });

  link.addEventListener("mouseleave", () => {
    numbers[index].classList.remove("is-active");
  });
});

/* =========================================================
   FOOTER: "Back To Top" jumps straight to the top (no smooth scroll, like Hark)
   ========================================================= */
document.querySelector(".footer__back").addEventListener("click", () => {
  lenis.scrollTo(0, { immediate: true });
});


/* =========================================================
   IN-PAGE LINKS: close the menu if it's open, then glide to the section
   ========================================================= */
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.getAttribute("href");
    const target = id.length > 1 ? document.querySelector(id) : null;
    if (!target) {
      return;
    }
    event.preventDefault();
    // reduce motion: jump straight there instead of gliding
    const glide = () => lenis.scrollTo(target, reduceMotion ? { immediate: true } : { duration: 1.4 });
    if (menu.classList.contains("is-open")) {
      // the menu fades out in 0.25s and only then restarts Lenis (which would cancel a glide
      // started earlier), so wait for it to finish closing first
      closeMenu();
      gsap.delayedCall(0.3, glide);
    } else {
      glide();
    }
  });
});
