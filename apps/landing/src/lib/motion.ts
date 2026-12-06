/**
 * Animacije na klijentu: meki skrol (Lenis), pojavljivanje elemenata pri skrolovanju i traka napretka.
 * Pokreće se jednom za ceo sajt iz layouts/Base.astro.
 *
 * Upotreba u stranici:
 *   <div data-reveal="up" style="--d:120ms">…</div>     (up | left | right | scale | phone)
 *   Telefoni (Phone.astro) unutar elementa sa data-reveal dobijaju i unutrašnje animacije (klase anim-*).
 *
 * Ako korisnik u sistemu uključi „smanji animacije“, sve se odmah prikazuje bez pokreta i bez mekog skrola.
 * Bez JavaScripta elementi su vidljivi (sakrivaju se samo pod klasom `.js` na <html>, vidi Base.astro).
 */
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initSmoothScroll(): Lenis | null {
  if (reducedMotion()) return null;
  return new Lenis({ autoRaf: true, lerp: 0.1, smoothWheel: true });
}

/** Pozicija elementa u dokumentu bez uticaja transform-a (animacije pojavljivanja pomeraju getBoundingClientRect). */
function docTop(el: HTMLElement): number {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

/** Prostor koji zauzima prikačeno zaglavlje + mali razmak. */
function headerSpace(): number {
  return (document.querySelector<HTMLElement>("[data-header]")?.offsetHeight ?? 0) + 16;
}

/**
 * Skrol do sidra.
 * - Obično sidro: vrh elementa odmah ispod zaglavlja, fokus na element (tastatura/čitači ekrana).
 * - Sidro sa formom (data-anchor-form, npr. #lista, #kontakt): okvir forme (data-anchor-box) se centrira na
 *   ekranu – ili sama forma, ako okvir ne staje – kursor ulazi u prvo polje i forma kratko zasvetli.
 */
export function scrollToAnchor(target: HTMLElement, lenis: Lenis | null, opts: { focusField?: boolean } = {}): void {
  const isForm = target.hasAttribute("data-anchor-form");
  const form = isForm ? target.querySelector<HTMLFormElement>("form") : null;
  const top = headerSpace();
  let y = docTop(target) - top;

  if (isForm) {
    const box = target.matches("[data-anchor-box]") ? target : (target.querySelector<HTMLElement>("[data-anchor-box]") ?? target);
    const avail = window.innerHeight - top;
    const el = form && form.offsetHeight > 0 && box.offsetHeight > avail - 16 ? form : box;
    y = docTop(el) - top - Math.max(0, (avail - el.offsetHeight) / 2);
  }
  y = Math.max(0, y);

  const flash = isForm && !reducedMotion()
    ? (target.matches("[data-anchor-flash]") ? target : target.querySelector<HTMLElement>("[data-anchor-flash]"))
    : null;
  const doFlash = () => {
    if (!flash) return;
    flash.classList.remove("anchor-flash");
    void flash.offsetWidth; // restart animacije ako se klikne više puta
    flash.classList.add("anchor-flash");
    flash.addEventListener("animationend", () => flash.classList.remove("anchor-flash"), { once: true });
  };

  if (lenis && Math.abs(window.scrollY - y) > 4) lenis.scrollTo(y, { onComplete: doFlash });
  else {
    window.scrollTo({ top: y });
    doFlash();
  }

  const field =
    form && opts.focusField !== false
      ? form.querySelector<HTMLElement>("input:not([type=hidden]):not([tabindex='-1']), textarea, select")
      : null;
  if (field && field.offsetParent !== null) {
    field.focus({ preventScroll: true });
  } else {
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }
}

/** Klik na sidro na istoj stranici + dolazak sa druge stranice sa #sidrom u adresi (npr. /#lista). */
export function initAnchors(lenis: Lenis | null): void {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target;
    const a = t instanceof Element ? t.closest<HTMLAnchorElement>("a[href*='#']") : null;
    if (!a || !a.hash || a.origin !== location.origin || a.pathname !== location.pathname) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    history.pushState(null, "", a.hash);
    scrollToAnchor(target, lenis);
  });

  if (!location.hash) return;
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target?.hasAttribute("data-anchor-form")) return; // ostala sidra browser već tačno pozicionira
  // Posle slanja forme bez JS-a (?lista=ok, ?kontakt=ok) ne vraćamo kursor u formu
  const run = () => scrollToAnchor(target, lenis, { focusField: !location.search });
  if (document.readyState === "complete") requestAnimationFrame(run);
  else window.addEventListener("load", run, { once: true });
}

/** Posle pojavljivanja skida data-reveal, da hover/tranzicije samog elementa (npr. .lift) rade normalno. */
function release(el: Element): void {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    el.removeAttribute("data-reveal");
  };
  el.addEventListener("transitionend", (ev) => ev.target === el && finish());
  setTimeout(finish, 2500);
}

export function initReveal(root: ParentNode = document): void {
  const els = root.querySelectorAll<HTMLElement>("[data-reveal]");
  if (reducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        release(e.target);
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  els.forEach((el) => io.observe(el));
}

export function initScrollProgress(): void {
  const bar = document.querySelector<HTMLElement>("[data-scroll-progress]");
  if (!bar) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${p})`;
    ticking = false;
  };
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
}

/**
 * Zaglavlje: .is-scrolled kad nismo na vrhu; na uskim ekranima .is-hidden dok se skroluje nadole.
 * Ne sklanja se dok je fokus u meniju (tastatura).
 */
export function initStickyHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  if (!header) return;
  const narrow = window.matchMedia("(max-width: 767px)");
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 8);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (!narrow.matches || y < header.offsetHeight || header.contains(document.activeElement) || header.classList.contains("menu-open")) {
      header.classList.remove("is-hidden");
    } else if (goingDown) {
      header.classList.add("is-hidden");
    } else if (goingUp) {
      header.classList.remove("is-hidden");
    }
    if (goingDown || goingUp) lastY = y;
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
  update();
}

/**
 * Korak sa više ekrana (data-scrolly): na širim ekranima (≥ 1100 px), ako kartica staje u visinu prozora,
 * kartica se prikači; telefoni se smanje prema visini prozora (60–85 %, --scrolly-zoom);
 * tekst i prvi ekran su vidljivi odmah, a sledeći ekrani (data-scrolly-item) se pojavljuju jedan po jedan
 * pored prethodnih, prema tome koliko si odskrolovao kroz blok. Ostalo: svi ekrani vidljivi odmah.
 * Unutrašnje animacije telefona (.is-in) kreću kad se ekran pojavi.
 */
export function initScrolly(): void {
  const blocks = document.querySelectorAll<HTMLElement>("[data-scrolly]");
  if (!blocks.length) return;
  const mq = window.matchMedia("(min-width: 1100px)");
  const PHONE_H = 580; // visina Phone.astro
  const CARD_PAD = 72; // p-9 gore + dole

  blocks.forEach((block) => {
    const sticky = block.querySelector<HTMLElement>("[data-scrolly-sticky]");
    const items = Array.from(block.querySelectorAll<HTMLElement>("[data-scrolly-item]"));
    const labels = Array.from(block.querySelectorAll<HTMLElement>("[data-scrolly-label]"));
    const bar = block.querySelector<HTMLElement>("[data-scrolly-bar]");
    if (!sticky || items.length < 2) return;
    let current = -1;

    const setActive = (idx: number) => {
      if (idx === current) return;
      const first = current === -1;
      current = idx;
      items.forEach((el, i) => {
        const on = i <= idx; // prethodni ekrani ostaju vidljivi
        const wasOn = !first && el.classList.contains("is-active");
        el.classList.toggle("is-active", on);
        if (!on) {
          el.classList.remove("is-in");
        } else if (!wasOn) {
          el.classList.remove("is-in");
          void el.offsetWidth; // restart animacija unutar telefona
          el.classList.add("is-in");
        }
      });
      labels.forEach((el, i) => el.classList.toggle("is-active", i <= idx));
    };

    const update = () => {
      if (!block.classList.contains("is-on")) return;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const total = block.offsetHeight - sticky.offsetHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, (top - block.getBoundingClientRect().top) / total)) : 0;
      if (bar) bar.style.transform = `scaleX(${p})`;
      setActive(Math.min(items.length - 1, Math.floor(p * items.length)));
    };

    const applyMode = () => {
      current = -1;
      let on = false;
      if (mq.matches) {
        block.classList.add("is-on"); // sticky je aktivan tek sa is-on, pa tek onda merimo
        const top = parseFloat(getComputedStyle(sticky).top) || 0;
        const zoom = Math.min(0.85, (window.innerHeight - top - CARD_PAD - 24) / PHONE_H);
        block.style.setProperty("--scrolly-zoom", String(zoom));
        on = zoom >= 0.6 && sticky.offsetHeight + top + 8 <= window.innerHeight;
      }
      block.classList.toggle("is-on", on);
      if (on) {
        update();
      } else {
        items.forEach((el) => el.classList.add("is-active", "is-in"));
        labels.forEach((el) => el.classList.add("is-active"));
      }
    };

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          update();
          ticking = false;
        });
      },
      { passive: true },
    );
    mq.addEventListener("change", applyMode);
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(applyMode, 150);
    });
    applyMode();
  });
}

export function initMotion(): void {
  initScrolly();
  initStickyHeader();
  initAnchors(initSmoothScroll());
  initReveal();
  initScrollProgress();
}
