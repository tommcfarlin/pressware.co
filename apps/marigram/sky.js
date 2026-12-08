/**
 * Makes the weather chips switch the sky shown inside the phone.
 * Every shot is already in the page, so a tap only changes which one is visible.
 */
const root = document.querySelector(".sky-band");
if (root) {
  const shots = [...root.querySelectorAll(".sky-shot")];
  const chips = [...root.querySelectorAll(".chip")];

  const show = (name) => {
    for (const shot of shots) {
      const on = shot.dataset.sky === name;
      shot.classList.toggle("is-on", on);
      if (on) shot.removeAttribute("aria-hidden");
      else shot.setAttribute("aria-hidden", "true");
    }
    for (const chip of chips) chip.setAttribute("aria-pressed", String(chip.dataset.sky === name));
  };

  for (const chip of chips) chip.addEventListener("click", () => show(chip.dataset.sky));
}
