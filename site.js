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

/* ---------- Media break: the frame curves in as it scrolls up (the Spread photo-break move) ---------- */
// The frame starts edge to edge and pulls in to the page margins with rounded corners while its top travels
// from 80% to 20% down the screen. CSS does the maths from one number, --k (0 → 1).
const cityFrame = document.querySelector(".city__frame");

if (cityFrame && !reduceMotion) {
  gsap.fromTo(cityFrame, { "--k": 0 }, {
    "--k": 1,
    ease: "none",
    scrollTrigger: { trigger: cityFrame, start: "top 80%", end: "top 20%", scrub: true },
  });
  // (no zoom/drift on the video itself: the film has its own captions, which a zoom would crop)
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
