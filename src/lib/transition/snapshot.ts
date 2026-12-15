/**
 * Build a frozen, inert picture of the current page out of cloned DOM.
 *
 * The clone sits in a viewport-sized box whose own scrollTop matches the page.
 * Sticky elements therefore resolve exactly as they did, and because the box is
 * transformed, position: fixed elements resolve against it too. No per-element
 * position fix-ups are needed.
 */
const inView = (r: DOMRect) => r.bottom > -200 && r.top < window.innerHeight + 200;

function still(source: HTMLVideoElement, clone: Element) {
  let pic: HTMLElement;
  if (source.readyState >= 2 && source.videoWidth && inView(source.getBoundingClientRect())) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(source.videoWidth, 1280);
    canvas.height = Math.round((canvas.width * source.videoHeight) / source.videoWidth);
    canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
    pic = canvas;
  } else {
    // Never clone a <video>: it would start its own download.
    const img = document.createElement("img");
    if (source.poster) img.src = source.poster;
    img.alt = "";
    pic = img;
  }
  pic.className = clone.className;
  Object.assign(pic.dataset, (clone as HTMLElement).dataset);
  pic.style.cssText = (clone as HTMLElement).style.cssText;
  clone.replaceWith(pic);
  return pic;
}

export function freeze(source: HTMLElement) {
  const clone = source.cloneNode(true) as HTMLElement;
  const a = source.querySelectorAll<HTMLElement>("*");
  const b = clone.querySelectorAll<HTMLElement>("*");
  const scrolled: [HTMLElement, number, number][] = [];
  a.forEach((node, i) => {
    const copy = b[i];
    if (!copy) return;
    if (node instanceof HTMLVideoElement) still(node, copy);
    else if (node instanceof HTMLImageElement) {
      (copy as HTMLImageElement).decoding = "sync";
      (copy as HTMLImageElement).loading = "eager";
      // Off-screen images are never seen; do not let the clone fetch them.
      if (!node.complete) copy.removeAttribute("srcset");
    } else if (node.scrollLeft || node.scrollTop) scrolled.push([copy, node.scrollLeft, node.scrollTop]);
    if (copy.id && !copy.closest("svg")) copy.removeAttribute("id");
  });
  clone.removeAttribute("id");
  return { clone, afterMount: () => scrolled.forEach(([n, l, t]) => n.scrollTo({ left: l, top: t, behavior: "instant" })) };
}

/** Viewport-sized card; `page` is omitted for the incoming page, which stays live. */
export function buildCard(stage: HTMLElement, page: HTMLElement | null, y: number) {
  const card = document.createElement("div");
  card.className = "zx-card";
  card.style.width = `${document.documentElement.clientWidth}px`;
  if (page) {
    const { clone, afterMount } = freeze(page);
    clone.removeAttribute("style");
    const port = document.createElement("div");
    port.className = "zx-card__port";
    port.append(clone);
    card.append(port);
    stage.append(card);
    port.scrollTop = y;
    afterMount();
  } else stage.append(card);
  document.querySelectorAll<HTMLElement>("[data-chrome]").forEach((el) => {
    const copy = freeze(el).clone;
    copy.removeAttribute("data-chrome");
    copy.style.opacity = "";
    card.append(copy);
  });
  return card;
}
