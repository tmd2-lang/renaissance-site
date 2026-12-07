/* =========================================================
   OUR APPROACH PAGE
   Principles bento: when a tile scrolls into view it gets .is-in (photos settle, chips float up).
   ========================================================= */

const tiles = document.querySelectorAll(".tile");

/* ---------- Chips: each one waits a little longer than the last ---------- */
document.querySelectorAll(".chip").forEach((chip, i) => {
  chip.style.transitionDelay = `${0.15 + i * 0.09}s`;
});

/* ---------- Watch the tiles: act once, when a third of a tile is on screen ---------- */
const tileObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }
      entry.target.classList.add("is-in");
      tileObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.35 }
);

tiles.forEach((tile) => tileObserver.observe(tile));

