/* =========================================================
   Renaissance homepage: page behavior
   (needs site.js first: smooth scroll, menu and nav live there; the 3D hero film lives in film.js)
   ========================================================= */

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

/* ---------- Core Stats: cards rise in one after another, numbers count, lines draw ---------- */
// Desktop: each card rises and fades in, 0.2s after the one before.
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

// Every width: the numbers count to their value and the line under each draws across as it lands.
// With "reduce motion" none of this runs, and the final numbers in the HTML simply show.
if (!reduceMotion) {
  const statCards = gsap.utils.toArray(".stat");

  statCards.forEach((card, i) => {
    const number = card.querySelector(".stat__number");
    const line = card.querySelector(".stat__line");
    const hasCount = number.dataset.count !== undefined;
    const to = Number(number.dataset.count);
    // most count up from 0; "Exit Deadlines" counts down from 10, like a clock running out
    const from = number.dataset.from !== undefined ? Number(number.dataset.from) : 0;
    const counter = { value: from };
    // optional text after the number, e.g. data-suffix="+" for "5+"
    const suffix = number.dataset.suffix || "";

    gsap.set(line, { scaleX: 0 });
    if (hasCount) {
      number.textContent = from + suffix;
    }

    const tl = gsap.timeline({
      // same 0.2s steps as the cards rising, so each number starts as its card arrives
      delay: 0.3 + i * 0.2,
      scrollTrigger: {
        trigger: ".stats__bg",
        start: "top center",
        toggleActions: "play none none none",
      },
    });

    if (hasCount) {
      tl.to(counter, {
        value: to,
        // the countdown ticks evenly, one number at a time, like a clock;
        // the count-ups ease out so they settle on their value
        duration: from > to ? 1.4 : 1,
        ease: from > to ? "none" : "power2.out",
        onUpdate: () => {
          number.textContent = Math.round(counter.value) + suffix;
        },
      });
    }

    tl.to(line, { scaleX: 1, duration: 0.8, ease: "power3.out" }, hasCount ? "-=0.4" : 0);
  });
}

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
  // people without a headshot yet (person--soon) light up, but no photo peeks in
  if (person && isDesktop() && !person.classList.contains("person--soon")) {
    fillPop(person);
    pop.dataset.mode = "peek";
  } else {
    pop.dataset.mode = "hidden";
  }
}

// Desktop hover, made calm:
// - only the mouse shows a photo (no photos popping up just from scrolling past the list)
// - a short pause before the first photo, so sweeping the mouse across the list shows nothing
// - once a photo is up, moving to another name swaps it at once
// - leaving the list fades the photo out quickly
const SHOW_DELAY = 150; // ms the mouse rests on a name before its photo appears
const FADE_OUT = 200; // ms, matches the fade in styles.css (.team-pop[data-mode="fading"])
let showTimer = null;
let hideTimer = null;
let hovered = null;

function highlight(person) {
  people.forEach((p) => p.classList.toggle("is-active", p === person));
}

function hoverPerson(person) {
  if (pop.dataset.mode === "open" || person === hovered) {
    return;
  }
  hovered = person;
  clearTimeout(showTimer);
  clearTimeout(hideTimer);
  highlight(person);
  if (pop.dataset.mode === "peek" || pop.dataset.mode === "fading") {
    // a photo is already showing (or just leaving): swap straight away
    setActive(person);
  } else {
    showTimer = setTimeout(() => setActive(person), SHOW_DELAY);
  }
}

function leaveList() {
  hovered = null;
  clearTimeout(showTimer);
  if (pop.dataset.mode === "open") {
    return;
  }
  highlight(null);
  if (pop.dataset.mode === "peek") {
    pop.dataset.mode = "fading";
    hideTimer = setTimeout(() => {
      if (pop.dataset.mode === "fading") {
        pop.dataset.mode = "hidden";
      }
    }, FADE_OUT);
  }
}

gsap.matchMedia().add("(min-width: 992px)", () => {
  const list = people[0].parentElement;
  const onMove = (event) => hoverPerson(event.currentTarget);
  people.forEach((person) => person.addEventListener("mousemove", onMove));
  list.addEventListener("mouseleave", leaveList);

  return () => {
    people.forEach((person) => person.removeEventListener("mousemove", onMove));
    list.removeEventListener("mouseleave", leaveList);
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hovered = null;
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
    hovered = null;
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

// (people without a bio yet have no pop-up)
people.filter((person) => !person.classList.contains("person--soon")).forEach((person) => {
  person.querySelector(".person__row").addEventListener("click", () => openBio(person));
});

// What We Look For: each card opens its explanation in the same pop-up

popClose.addEventListener("click", closeBio);
popBg.addEventListener("click", closeBio);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeBio();
  }
});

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



/* ---------- Opening (from v8): the logo draws itself in a silver line, then the curtain lifts ---------- */
// Once per visit: the head script adds "no-intro" for a return visit in this tab or for reduced motion.
const intro = document.querySelector(".intro");

function rememberIntro() {
  try {
    sessionStorage.setItem("rcm-intro", "1");
  } catch (error) {
    // private browsing may refuse storage; the opening just plays again next time
  }
}

function playIntro() {
  lenis.stop();
  const svg = intro.querySelector(".intro__logo");

  // the curtain lifts and the page comes up underneath
  const lift = () => {
    gsap.to(intro, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 1,
      ease: "power4.inOut",
      onComplete: () => {
        intro.remove();
        lenis.start();
        rememberIntro();
      },
    });
  };

  // borrow the logo's own shapes, so the drawing is the real mark
  fetch("assets/logo.svg")
    .then((response) => response.text())
    .then((text) => {
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      doc.querySelectorAll("path").forEach((path) => {
        const copy = document.importNode(path, true);
        copy.removeAttribute("fill");
        // pathLength 1 lets one dash cover every shape, however long it is
        copy.setAttribute("pathLength", "1");
        svg.appendChild(copy);
      });
      const paths = svg.querySelectorAll("path");
      const timeline = gsap.timeline({ onComplete: lift });
      timeline.to(paths, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.15 });
      timeline.to(paths, { fillOpacity: 1, duration: 0.5, ease: "power1.out" }, "-=0.35");
      timeline.to(paths, { strokeOpacity: 0, duration: 0.4 }, "<0.2");
    })
    .catch(lift);
}

if (intro) {
  if (document.documentElement.classList.contains("no-intro")) {
    intro.remove();
  } else {
    playIntro();
  }
}
