// Sideways card strip: auto-advances, drags with a mouse, swipes natively, with arrows and dots.
// If the track holds a second aria-hidden copy of its cards, it loops without an end.
export function carousel(root: HTMLElement, every: number) {
  const track = root.querySelector<HTMLElement>("[data-track]")!;
  const dots = root.querySelector<HTMLElement>("[data-dots]")!;
  const arrows = root.querySelectorAll<HTMLButtonElement>("[data-step]");
  const cards = [...track.children].filter((c) => !c.hasAttribute("aria-hidden")) as HTMLElement[];
  const loop = track.children.length > cards.length;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let step = 1; // card width plus gap, measured only at rest because hovering widens a card
  let pages = 1;
  let timer = 0;
  let visible = false; // no point sliding, or using battery, off screen
  let goal = -1; // card a slide is still heading for, so quick clicks add up

  const index = () => Math.round(track.scrollLeft / step);
  const jump = (left: number) => track.scrollTo({ left, behavior: "instant" });
  const rewind = () => {
    if (!loop || track.scrollLeft < step * cards.length - 1) return;
    jump(track.scrollLeft - step * cards.length);
    if (goal >= cards.length) goal -= cards.length;
  };
  const mark = () => [...dots.children].forEach((d, i) => (i === index() % pages ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
  const go = (i: number) => {
    rewind();
    if (loop && i < 0) {
      jump(track.scrollLeft + step * cards.length);
      i += cards.length;
    }
    i = loop ? Math.min(i, Math.floor((track.scrollWidth - track.clientWidth) / step)) : (i + pages) % pages;
    goal = i;
    track.scrollTo({ left: i * step, behavior: still.matches ? "instant" : "smooth" });
  };
  const move = (by: number) => {
    rewind();
    go((goal < 0 ? index() : goal) + by);
  };
  const settle = () => {
    // the jump at the loop point also reports an end while the real slide is only starting
    if (goal >= 0 && Math.abs(track.scrollLeft - goal * step) > step / 2) return;
    goal = -1;
    rewind();
  };
  const stop = () => clearInterval(timer);
  const start = () => {
    stop();
    if (visible && pages > 1 && !still.matches && !root.matches(":hover, :focus-within")) timer = window.setInterval(() => move(1), every);
  };

  const measure = () => {
    step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
    pages = loop ? cards.length : Math.max(1, cards.length - Math.round(track.clientWidth / step) + 1);
    root.toggleAttribute("data-static", pages === 1);
    dots.replaceChildren(
      ...Array.from({ length: pages }, (_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Show card ${i + 1}`);
        dot.addEventListener("click", () => go(i));
        return dot;
      }),
    );
    mark();
    start();
  };

  arrows.forEach((b) => b.addEventListener("click", () => move(Number(b.dataset.step))));
  track.addEventListener("scroll", mark, { passive: true });
  track.addEventListener("scrollend", settle);
  for (const type of ["touchstart", "wheel", "keydown"]) track.addEventListener(type, () => (goal = -1), { passive: true });

  // it holds still while someone is reading, swiping or tabbing through it
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", () => setTimeout(start));
  track.addEventListener("touchstart", stop, { passive: true });
  track.addEventListener("touchend", () => setTimeout(start), { passive: true });

  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    e.preventDefault();
    stop();
    goal = -1;
    rewind();
    const x = e.clientX;
    const from = track.scrollLeft;
    track.classList.add("dragging"); // turns snapping off so the strip follows the hand
    const pull = (m: PointerEvent) => (track.scrollLeft = from + x - m.clientX);
    const drop = () => {
      removeEventListener("pointermove", pull);
      removeEventListener("pointerup", drop);
      removeEventListener("pointercancel", drop);
      go(index());
      setTimeout(() => track.classList.remove("dragging"), 500);
      start();
    };
    addEventListener("pointermove", pull);
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
  });

  // Lazy images inside a sideways scroller only load once visible, which shows blank cards; load them all as it gets near
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    track.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
    observer.disconnect();
  }, { rootMargin: "800px" }).observe(track);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(root);

  let width = 0;
  new ResizeObserver(() => {
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    jump(0);
    measure();
  }).observe(track);
}
