/* =========================================================
   OUR PEOPLE CAROUSEL (About page)
   After Cleo's "features" carousel: the cards stand on the inside of a ring around you.
   - Drag, swipe, or two-finger swipe on a trackpad to spin it; let go and it glides, then settles with a card in the middle.
   - Arrows, the arrow keys, or a click on a side card turn it one step.
   - The middle card (or the name under it) opens the same bio pop-up as the homepage.
   Uses GSAP and the `lenis` / `reduceMotion` globals from site.js.
   ========================================================= */

const crewStage = document.querySelector(".crew__stage");

if (crewStage) {
  const ring = crewStage.querySelector(".crew__ring");
  const caption = document.querySelector(".crew__caption");

  /* ---------- Fill the ring: repeat the partners once, so twice as many cards go all the way round ---------- */
  const originals = [...ring.children];
  originals.forEach((card) => {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    ring.appendChild(copy);
  });
  const cards = [...ring.children];
  const count = cards.length;
  const step = 360 / count; // 30° between neighbours with six partners

  /* ---------- Ring size: neighbours sit one card width + a gap apart ---------- */
  let radius = 0;
  let pxPerDegree = 0;

  function measure() {
    const cardWidth = originals[0].offsetWidth;
    // a wider gap than before, so the enlarged middle card doesn't overlap its neighbours
    const gap = cardWidth * 0.26;
    // the chord between two neighbours equals card + gap
    radius = (cardWidth + gap) / (2 * Math.sin((step * Math.PI) / 360));
    // dragging one card width turns the ring one step
    pxPerDegree = (cardWidth + gap) / step;
  }

  /* ---------- Draw: place every card for the current turn ---------- */
  const state = { turn: 0 }; // degrees; 0 = first card in the middle
  let centerIndex = -1;

  function wrap(angle) {
    // keep an angle between -180 and 180
    return ((((angle + 180) % 360) + 360) % 360) - 180;
  }

  function render() {
    cards.forEach((card, i) => {
      const angle = wrap(i * step + state.turn);
      const rad = (angle * Math.PI) / 180;
      const hidden = Math.abs(angle) > 80;
      // on the ring's inner wall: sideways by sin, toward you by (1 - cos), turned to face the center
      const x = radius * Math.sin(rad);
      const z = radius * (1 - Math.cos(rad));
      // focus: 1 for the card in the middle, falling to 0 one step away (so it changes smoothly while turning)
      const focus = Math.max(0, 1 - Math.abs(angle) / step);
      // the middle card grows; the rest blur and darken so it's clear who you're looking at
      const scale = 1 + 0.22 * focus;
      card.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${-angle}deg) scale(${scale})`;
      card.style.visibility = hidden ? "hidden" : "visible";
      card.style.filter = focus > 0.99 ? "none" : `blur(${(1 - focus) * 7}px)`;
      card.style.setProperty("--shade", (1 - focus) * 0.3 + Math.min(Math.abs(angle) / 72, 1) * 0.15);
      card.style.zIndex = String(100 - Math.round(Math.abs(angle)));
    });

    // which card is closest to the middle?
    const index = ((Math.round(-state.turn / step) % count) + count) % count;
    if (index !== centerIndex) {
      centerIndex = index;
      cards.forEach((card, i) => card.classList.toggle("is-center", i === index));
      showCaption(cards[index]);
    }
  }

  /* ---------- Caption: the middle card's name and title, with a quick fade ---------- */
  const captionName = caption.querySelector(".crew__name");
  const captionRole = caption.querySelector(".crew__role");
  const captionMore = caption.querySelector(".crew__more");
  let captionTimer = null;

  function showCaption(card) {
    caption.classList.add("is-swapping");
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => {
      captionName.textContent = card.dataset.name;
      captionRole.textContent = card.dataset.title;
      // partners without a bio yet say so instead of "Read bio"
      const hasBio = Boolean(card.querySelector(".crew__bio"));
      captionMore.innerHTML = hasBio ? 'Read bio <span aria-hidden="true">+</span>' : "Photo and bio (tbd)";
      caption.classList.toggle("is-soon", !hasBio);
      caption.classList.remove("is-swapping");
    }, 150);
  }

  /* ---------- Turning: glide to a turn, or snap to the nearest card ---------- */
  let tween = null;

  function goTo(turn, duration = 0.8) {
    if (tween) {
      tween.kill();
    }
    tween = gsap.to(state, {
      turn,
      duration: reduceMotion ? 0 : duration,
      ease: "power3.out",
      onUpdate: render,
    });
  }

  function snapTurn(turn) {
    return Math.round(turn / step) * step;
  }

  function stepBy(direction) {
    // from where it is heading (not where it is mid-glide), so quick clicks add up
    const target = tween && tween.isActive() ? tween.vars.turn : state.turn;
    goTo(snapTurn(target) - direction * step);
  }

  /* ---------- Drag / swipe with momentum ---------- */
  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0; // px per ms

  crewStage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    dragging = true;
    moved = 0;
    lastX = event.clientX;
    lastTime = performance.now();
    velocity = 0;
    if (tween) {
      tween.kill();
    }
    crewStage.setPointerCapture(event.pointerId);
  });

  crewStage.addEventListener("pointermove", (event) => {
    if (!dragging) {
      return;
    }
    const now = performance.now();
    const dx = event.clientX - lastX;
    moved += Math.abs(dx);
    if (moved > 4) {
      crewStage.classList.add("is-dragging");
    }
    state.turn += dx / pxPerDegree;
    // smooth the speed a little so the throw feels natural
    velocity = 0.8 * (dx / Math.max(now - lastTime, 1)) + 0.2 * velocity;
    lastX = event.clientX;
    lastTime = now;
    render();
  });

  function endDrag(event) {
    if (!dragging) {
      return;
    }
    dragging = false;
    crewStage.classList.remove("is-dragging");

    // a tap, not a drag: the middle card opens its bio, a side card comes to the middle
    if (moved <= 4) {
      const card = document.elementFromPoint(event.clientX, event.clientY)?.closest(".crew__card");
      if (card) {
        const i = cards.indexOf(card);
        if (i === centerIndex) {
          openCrewBio(card);
        } else {
          const offset = wrap(i * step + state.turn);
          goTo(snapTurn(state.turn - offset));
        }
      }
      return;
    }

    // throw: keep going for a moment in the drag's direction, then settle on a card
    const throwDegrees = (velocity * 280) / pxPerDegree;
    goTo(snapTurn(state.turn + throwDegrees), 1.1);
  }

  crewStage.addEventListener("pointerup", endDrag);
  crewStage.addEventListener("pointercancel", endDrag);

  /* ---------- Trackpad: a two-finger swipe sideways spins the ring ----------
     Only sideways swipes are taken; up/down still scrolls the page.
     When the fingers stop, it settles on the nearest card. */
  let wheelTimer = null;

  crewStage.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return; // mostly vertical: leave it to the page
      }
      event.preventDefault(); // stop the browser's back/forward swipe
      event.stopPropagation(); // and keep Lenis from scrolling the page with the small up/down part
      if (tween) {
        tween.kill();
      }
      state.turn -= event.deltaX / pxPerDegree;
      render();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => goTo(snapTurn(state.turn), 0.6), 140);
    },
    { passive: false }
  );

  /* ---------- Arrows, keys and the caption ---------- */
  document.querySelector(".crew__arrow--prev").addEventListener("click", () => stepBy(-1));
  document.querySelector(".crew__arrow--next").addEventListener("click", () => stepBy(1));
  caption.addEventListener("click", () => openCrewBio(cards[centerIndex]));

  crewStage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepBy(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCrewBio(cards[centerIndex]);
    }
  });

  /* ---------- Bio pop-up: the homepage's layer, filled from the card ---------- */
  const pop = document.querySelector(".team-pop");
  const popBg = pop.querySelector(".team-pop__bg");
  const popPhoto = pop.querySelector(".team-pop__photo");
  const popImg = pop.querySelector(".team-pop__img");
  const popPanel = pop.querySelector(".team-pop__panel");
  const popInner = pop.querySelector(".team-pop__inner");
  const popClose = pop.querySelector(".team-pop__close");
  const isDesktop = () => window.matchMedia("(min-width: 992px)").matches;
  let popTimeline = null;
  let lastFocus = null;

  function openCrewBio(card) {
    if (!card.querySelector(".crew__bio")) {
      return; // no bio yet
    }
    popImg.src = card.dataset.photo;
    popImg.alt = card.dataset.name;
    pop.querySelector(".team-pop__name").textContent = card.dataset.name;
    pop.querySelector(".team-pop__title").textContent = card.dataset.title;
    pop.querySelector(".team-pop__bio").innerHTML = card.querySelector(".crew__bio").innerHTML;

    lastFocus = document.activeElement;
    pop.dataset.mode = "open";
    lenis.stop();
    if (popTimeline) {
      popTimeline.kill();
    }
    popTimeline = gsap.timeline({ defaults: { ease: "power3.out", duration: reduceMotion ? 0 : 0.6 } });

    if (isDesktop()) {
      // the white panel grows out of the photo's right side (same as the homepage)
      const panelWidth = window.innerWidth * 0.65 - popPhoto.offsetWidth;
      popTimeline.fromTo(popPanel, { width: 0 }, { width: panelWidth });
      popTimeline.fromTo(popBg, { opacity: 0 }, { opacity: 1 }, "<");
      popTimeline.fromTo(
        popPhoto,
        { borderTopRightRadius: 5, borderBottomRightRadius: 5 },
        { borderTopRightRadius: 0, borderBottomRightRadius: 0, duration: 0.3 },
        "<"
      );
      popTimeline.fromTo(popInner, { opacity: 0 }, { opacity: 1 });
    } else {
      gsap.set(popBg, { opacity: 1 });
      popTimeline.fromTo(popInner, { opacity: 0 }, { opacity: 1, ease: "linear" });
    }
    popClose.focus({ preventScroll: true });
  }

  function closeCrewBio() {
    if (pop.dataset.mode !== "open") {
      return;
    }
    const finish = () => {
      gsap.set([popPanel, popBg, popPhoto, popInner], { clearProps: "all" });
      pop.dataset.mode = "hidden";
      lenis.start();
      if (lastFocus) {
        lastFocus.focus({ preventScroll: true });
      }
    };
    if (isDesktop() && !reduceMotion) {
      popTimeline.eventCallback("onReverseComplete", finish);
      popTimeline.timeScale(1.5).reverse();
    } else {
      popTimeline.kill();
      finish();
    }
  }

  popClose.addEventListener("click", closeCrewBio);
  popBg.addEventListener("click", closeCrewBio);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeCrewBio();
    }
  });

  /* ---------- Start, and re-measure when the window changes size ---------- */
  measure();
  render();
  window.addEventListener("resize", () => {
    measure();
    render();
  });
}
