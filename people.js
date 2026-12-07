/* =========================================================
   OUR PEOPLE PAGE (people.html)
   A plain grid of partners. Clicking a card opens the same bio
   pop-up as the homepage: photo on the left, the white panel
   grows out of its right side (desktop) or fades in (phone).
   Needs site.js first (it sets up `lenis` and `reduceMotion`).
   ========================================================= */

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

/* ---------- Open: fill the pop-up from the card, then animate it in ---------- */
function openMemberBio(button) {
  const member = button.closest(".member");
  popImg.src = button.dataset.photo;
  popImg.alt = button.dataset.name;
  pop.querySelector(".team-pop__name").textContent = button.dataset.name;
  pop.querySelector(".team-pop__title").textContent = button.dataset.title;
  pop.querySelector(".team-pop__bio").innerHTML = member.querySelector(".member__bio").innerHTML;

  lastFocus = button;
  pop.dataset.mode = "open";
  lenis.stop();
  if (popTimeline) {
    popTimeline.kill();
  }
  popTimeline = gsap.timeline({ defaults: { ease: "power3.out", duration: reduceMotion ? 0 : 0.6 } });

  if (isDesktop()) {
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

/* ---------- Close: play it backwards, then hand focus back to the card ---------- */
function closeMemberBio() {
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

/* ---------- Wire it up ---------- */
document.querySelectorAll("button.member__card").forEach((button) => {
  button.addEventListener("click", () => openMemberBio(button));
});

popClose.addEventListener("click", closeMemberBio);
popBg.addEventListener("click", closeMemberBio);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMemberBio();
  }
});
