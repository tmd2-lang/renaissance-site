/* =========================================================
   CONTACT PAGE (contact.html)
   The site has no server yet, so Send checks the form, then opens
   the visitor's own email app with a message to contact@ filled in.
   (Later this can post to a form service instead.)
   ========================================================= */

const form = document.querySelector(".reach__form");
const error = form.querySelector(".reach__error");
const ADDRESS = "contact@renaissancecapitalmanagement.com";

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const who = data.get("who");
  const name = data.get("name").trim();
  const email = data.get("email").trim();
  const company = data.get("company").trim();
  const message = data.get("message").trim();

  /* ---------- Check: name, a real-looking email and a message ---------- */
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!name || !emailOk || !message) {
    error.hidden = false;
    return;
  }
  error.hidden = true;

  /* ---------- Build the email ---------- */
  const subject = `${who}: ${name}` + (company ? ` (${company})` : "");
  // the message, a blank line, then who sent it
  const signature = [name, company, email, `(${who})`].filter(Boolean);
  const body = [message, "", "—", ...signature].join("\n");

  window.location.href =
    `mailto:${ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
