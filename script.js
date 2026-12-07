/* =========================================================
   Keel Capital: page behavior
   (the 3D hero film lives in film.js)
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

/* ---------- Card: open over the hero, folded once the hero's first screen is gone ---------- */
let pastHero = false;
const card = document.querySelector(".card");
const hero = document.querySelector(".hero");

ScrollTrigger.create({
  trigger: hero,
  start: "top top",
  // fold when the bottom of the first screen (the headline) has scrolled past the top
  end: () => "+=" + window.innerHeight,
  onLeave: () => {
    pastHero = true;
    card.dataset.state = "folded";
  },
  onEnterBack: () => {
    pastHero = false;
    card.dataset.state = "open";
  },
});

/* ---------- Card: hovering the folded card opens it again (desktop) ---------- */
card.addEventListener("mouseenter", () => {
  card.dataset.state = "open";
});

card.addEventListener("mouseleave", () => {
  if (pastHero) {
    card.dataset.state = "folded";
  }
});

/* ---------- Nav color: the logo turns black while a white section is under it ---------- */
const nav = document.querySelector(".nav");

document.querySelectorAll('[data-nav="dark"]').forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: "bottom top",
    toggleClass: { targets: nav, className: "is-dark" },
  });
});

/* ---------- Logo: hides when you scroll down, comes back when you scroll up ---------- */
const logo = document.querySelector(".nav__logo");
const logoHide = gsap.timeline({ paused: true });

gsap.matchMedia().add(
  {
    desktop: "(min-width: 992px)",
    phone: "(max-width: 991px)",
  },
  (context) => {
    logoHide.clear();
    gsap.set(logo, { clearProps: "transform,opacity,pointerEvents" });

    if (context.conditions.desktop) {
      // slides up out of view (2.5× its own height)
      logoHide.to(logo, { yPercent: -250, duration: 0.4, ease: "sine.inOut" });
    } else {
      // fades out, and can't be clicked while hidden
      logoHide.to(logo, { opacity: 0, pointerEvents: "none", duration: 0.4, ease: "sine.inOut" });
    }

    logoHide.progress(0).pause();
  }
);

lenis.on("scroll", ({ direction }) => {
  if (direction === 1) {
    logoHide.play();
  } else if (direction === -1) {
    logoHide.reverse();
  }
});

/* ---------- Hero arrow: fades out as the headline rises past the middle of the screen ---------- */
const heroTitle = document.querySelector(".hero__title");
const heroArrow = document.querySelector(".hero__arrow");
const FADE_DISTANCE = 100;

function fadeArrow() {
  const box = heroTitle.getBoundingClientRect();
  const titleCenter = box.top + box.height / 2;
  // how far the headline's center still is below the screen's center: 100px or more → fully visible, 0 → gone
  const distance = titleCenter - window.innerHeight / 2;
  heroArrow.style.opacity = gsap.utils.clamp(0, 1, distance / FADE_DISTANCE);
}

lenis.on("scroll", fadeArrow);
fadeArrow();

/* ---------- Core Stats: the cards rise and fade in, one after another (desktop only) ---------- */
gsap.matchMedia().add("(min-width: 992px)", () => {
  // reduce motion: they only fade, without rising
  gsap.set(".stat", { opacity: 0, y: reduceMotion ? 0 : 100 });

  gsap.to(".stat", {
    opacity: 1,
    y: 0,
    duration: 0.8,
    stagger: 0.2,
    ease: "power2.out",
    scrollTrigger: {
      trigger: ".stats__bg",
      start: "top center",
      // plays once; scrolling back up doesn't hide them again
      toggleActions: "play none none none",
    },
  });
});

/* ---------- Our People: the active row lights up and shows its photo in the center ---------- */
const team = document.querySelector(".team");
const people = [...document.querySelectorAll(".person")];
const pop = document.querySelector(".team-pop");
const popBg = pop.querySelector(".team-pop__bg");
const popPhoto = pop.querySelector(".team-pop__photo");
const popImg = pop.querySelector(".team-pop__img");
const popPanel = pop.querySelector(".team-pop__panel");
const popInner = pop.querySelector(".team-pop__inner");
const popClose = pop.querySelector(".team-pop__close");
const isDesktop = () => window.matchMedia("(min-width: 992px)").matches;

let popTimeline = null;

// put a photo, name, small title and text into the shared pop-up.
// Two kinds of items use it: a person (Our People) and a criterion (What We Look For).
function fillPop(item) {
  const isPerson = item.classList.contains("person");
  const name = item.querySelector(isPerson ? ".person__name" : ".criterion__name").textContent;
  popImg.src = isPerson ? item.querySelector(".person__row").dataset.photo : item.dataset.photo;
  popImg.alt = isPerson ? name : "";
  pop.querySelector(".team-pop__name").textContent = name;
  pop.querySelector(".team-pop__title").textContent = item.querySelector(isPerson ? ".person__title" : ".criterion__label").textContent;
  pop.querySelector(".team-pop__bio").innerHTML = item.querySelector(isPerson ? ".person__bio" : ".criterion__detail").innerHTML;
}

// one active row at a time; on desktop its photo "peeks" in the center
function setActive(person) {
  if (pop.dataset.mode === "open") {
    return;
  }
  people.forEach((p) => p.classList.toggle("is-active", p === person));
  if (person && isDesktop()) {
    fillPop(person);
    pop.dataset.mode = "peek";
  } else {
    pop.dataset.mode = "hidden";
  }
}

function clearActive(person) {
  if (pop.dataset.mode === "open" || !person.classList.contains("is-active")) {
    return;
  }
  setActive(null);
}

gsap.matchMedia().add("(min-width: 992px)", () => {
  // the row under the mouse is active
  const onMove = (event) => setActive(event.currentTarget);
  people.forEach((person) => person.addEventListener("mousemove", onMove));

  // leaving the whole list clears it
  const onLeaveList = () => setActive(null);
  team.addEventListener("mouseleave", onLeaveList);

  // while scrolling, the row crossing the middle of the screen is active
  const triggers = people.map((person) =>
    ScrollTrigger.create({
      trigger: person,
      start: "top center",
      end: "bottom center",
      onEnter: () => setActive(person),
      onEnterBack: () => setActive(person),
      onLeave: () => clearActive(person),
      onLeaveBack: () => clearActive(person),
    })
  );

  return () => {
    people.forEach((person) => person.removeEventListener("mousemove", onMove));
    team.removeEventListener("mouseleave", onLeaveList);
    triggers.forEach((t) => t.kill());
    setActive(null);
  };
});

/* ---------- Our People: click a row → bio pop-up ---------- */
function openBio(person) {
  fillPop(person);
  people.forEach((p) => p.classList.toggle("is-active", p === person));
  pop.dataset.mode = "open";
  lenis.stop();

  if (popTimeline) {
    popTimeline.kill();
  }

  popTimeline = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.6 } });

  if (isDesktop()) {
    // the white panel grows out of the photo's right side until photo + panel are 65% of the screen;
    // the pair stays centered, so the photo slides left as the panel grows
    const panelWidth = window.innerWidth * 0.65 - popPhoto.offsetWidth;
    popTimeline.fromTo(popPanel, { width: 0 }, { width: panelWidth });
    popTimeline.fromTo(popBg, { opacity: 0 }, { opacity: 1 }, "<");
    // the photo's right corners go square where it meets the panel
    popTimeline.fromTo(
      popPhoto,
      { borderTopRightRadius: 5, borderBottomRightRadius: 5 },
      { borderTopRightRadius: 0, borderBottomRightRadius: 0, duration: 0.3 },
      "<"
    );
    popTimeline.fromTo(popInner, { opacity: 0 }, { opacity: 1 });
  } else {
    // phones: the card is there at once, the text fades in
    gsap.set(popBg, { opacity: 1 });
    popTimeline.fromTo(popInner, { opacity: 0 }, { opacity: 1, ease: "linear" });
  }

  popClose.focus({ preventScroll: true });
}

function closeBio() {
  if (pop.dataset.mode !== "open") {
    return;
  }
  const finish = () => {
    gsap.set([popPanel, popBg, popPhoto, popInner], { clearProps: "all" });
    pop.dataset.mode = "hidden";
    people.forEach((p) => p.classList.remove("is-active"));
    lenis.start();
  };
  if (isDesktop()) {
    // play the opening backwards, 1.5× faster
    popTimeline.eventCallback("onReverseComplete", finish);
    popTimeline.timeScale(1.5).reverse();
  } else {
    popTimeline.kill();
    finish();
  }
}

people.forEach((person) => {
  person.querySelector(".person__row").addEventListener("click", () => openBio(person));
});

// What We Look For: each card opens its explanation in the same pop-up
document.querySelectorAll(".criterion").forEach((criterion) => {
  criterion.querySelector(".criterion__card").addEventListener("click", () => openBio(criterion));
});

popClose.addEventListener("click", closeBio);
popBg.addEventListener("click", closeBio);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeBio();
  }
});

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

/* ---------- Media break: the New York loop plays only while it's on screen ---------- */
// Not with "reduce motion" on: then the still poster frame stays.
const cityVideo = document.querySelector(".city__video");

if (cityVideo) {
  // phones show the poster cropped from the tall phone version, matching the phone video
  if (window.matchMedia("(max-width: 767px)").matches) {
    cityVideo.poster = "assets/media/nyc-poster-phone.webp";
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

/* ---------- Who We Partner With: the cards pile up into a deck (desktop only) ---------- */
// CSS makes each card sticky. Here, as each new card slides up to its spot, every card underneath
// shrinks a little (4% per card on top of it) and darkens, so it reads as pushed back into the deck.
// (with reduce motion on, the cards still stack, they just don't shrink or darken)
gsap.matchMedia().add("(min-width: 992px) and (prefers-reduced-motion: no-preference)", () => {
  const cards = gsap.utils.toArray(".partner-card");
  // how far each card (from the second on) has travelled to its docked spot: 0 = just entering, 1 = docked
  const arrived = cards.map(() => 0);

  const paint = () => {
    cards.forEach((card, i) => {
      // add up the progress of every card that comes after this one
      let covered = 0;
      for (let j = i + 1; j < cards.length; j++) {
        covered += arrived[j];
      }
      gsap.set(card, { scale: 1 - 0.04 * covered });
      gsap.set(card.querySelector(".partner-card__veil"), { opacity: 0.22 * covered });
    });
  };

  const triggers = cards.slice(1).map((card, k) =>
    ScrollTrigger.create({
      trigger: card,
      // from the card's top entering the bottom of the screen to it reaching its sticky top
      start: "top bottom",
      end: () => `top ${parseFloat(getComputedStyle(card).top)}px`,
      onUpdate: (self) => {
        arrived[k + 1] = self.progress;
        paint();
      },
    })
  );

  // leaving desktop width: put the cards back to normal
  return () => {
    triggers.forEach((trigger) => trigger.kill());
    gsap.set(cards, { clearProps: "scale" });
    gsap.set(".partner-card__veil", { clearProps: "opacity" });
  };
});

/* ---------- Key Differentiators: the four points fade up one after another, once ---------- */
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
const openButton = document.querySelector(".card__top");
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

  // The panel grows out of the card: start at the card's size, in the card's corner
  const cardBox = card.getBoundingClientRect();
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

  // clip-path reveals the panel: full height at once, growing leftward from the card's left edge
  const fromLeft = cardBox.left - panelBox.left;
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
   QUESTIONS: click a question to open its answer; one open at a time
   ========================================================= */
const questions = document.querySelectorAll(".article");

questions.forEach((question) => {
  const toggle = question.querySelector(".article__toggle");
  const answer = question.querySelector(".article__answer");

  toggle.addEventListener("click", () => {
    const opening = !question.classList.contains("is-open");

    // close every other question first
    questions.forEach((other) => {
      other.classList.remove("is-open");
      other.querySelector(".article__toggle").setAttribute("aria-expanded", "false");
    });

    question.classList.toggle("is-open", opening);
    toggle.setAttribute("aria-expanded", String(opening));
  });

  // the page got taller or shorter: tell ScrollTrigger to re-measure the scenes below
  answer.addEventListener("transitionend", (event) => {
    if (event.propertyName === "grid-template-rows") {
      ScrollTrigger.refresh();
    }
  });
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
