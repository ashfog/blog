import { angleFromPoint, project, shadowText } from "./light.mjs";

export function initShadow(desk: HTMLElement) {
  const zh = desk.dataset.locale === "zh";
  const find = <T extends Element = HTMLElement>(selector: string) => desk.querySelector<T>(selector)!;
  const svg = find<SVGSVGElement>("svg");
  const lamp = find<SVGGElement>("[data-lamp]");
  const glow = find("[data-glow]");
  const [angle, elevation] = Array.from(desk.querySelectorAll("input"));
  const presets = desk.querySelectorAll<HTMLButtonElement>("[data-angle]");
  const hint = find("[data-instruction]");
  const initialHint = hint.textContent;
  const traces = find<SVGGElement>("[data-traces]");
  const mark = find<HTMLButtonElement>("[data-mark]");
  const saved = new Set<string>();
  const position = () => angle.value + "/" + elevation.value;
  const label = (el: HTMLInputElement) => el.value + "°";

  function draw() {
    const m = project(angle.valueAsNumber, elevation.valueAsNumber);
    lamp.setAttribute("transform", `translate(${360 + m.lampX} ${250 + m.lampY})`);
    glow.setAttribute("cx", String(m.lampX));
    glow.setAttribute("cy", String(m.lampY));
    find("[data-body]").setAttribute("transform", m.body);
    find("[data-rim]").setAttribute("transform", m.rim);
    find("[data-handle]").setAttribute("transform", m.handle);
    find("[data-shine]").setAttribute("offset", m.shine);
    for (const input of [angle, elevation]) {
      input.nextElementSibling!.textContent = label(input);
      input.setAttribute("aria-valuetext", label(input));
    }
    find("[data-result]").textContent = shadowText(m, zh);
    for (const btn of presets) {
      const active = btn.dataset.angle === angle.value && btn.dataset.height === elevation.value;
      btn.setAttribute("aria-pressed", String(active));
    }
    mark.disabled = saved.size >= 3 || saved.has(position());
    find("[data-mark] span").textContent = `${saved.size} / 3`;
  }

  for (const btn of presets) btn.addEventListener("click", () => {
    angle.value = btn.dataset.angle!;
    elevation.value = btn.dataset.height!;
    draw();
  });
  angle.addEventListener("input", draw);
  elevation.addEventListener("input", draw);

  function move(event: PointerEvent) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const x = point.x - 360, y = point.y - 250;
    if (Math.hypot(x, y) < 36) return;
    angle.value = String(angleFromPoint(x, y));
    draw();
  }

  // Only the lamp captures touch drags. Readers can scroll over the rest of the artwork.
  svg.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType === "touch" && !lamp.contains(event.target as Node)) return;
    svg.setPointerCapture(event.pointerId);
    move(event);
  });
  svg.addEventListener("pointermove", event => {
    if (svg.hasPointerCapture(event.pointerId) && event.buttons) move(event);
  });

  mark.addEventListener("click", () => {
    if (saved.size >= 3 || saved.has(position())) return;
    saved.add(position());
    const { dx, dy } = project(angle.valueAsNumber, elevation.valueAsNumber);
    const length = Math.hypot(dx, dy);
    const line = document.createElementNS(svg.namespaceURI, "path");
    // Each tracing follows the outer footprint of the cylinder, excluding its handle.
    line.setAttribute("d", `M0 -56H${length}a56 56 0 0 1 0 112H0`);
    line.setAttribute("transform", `rotate(${angle.valueAsNumber + 90})`);
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", ["#fffbda", "#dbff67", "#a9fafe"][saved.size - 1]);
    line.setAttribute("stroke-width", "4.5");
    line.setAttribute("stroke-dasharray", "9 6");
    traces.append(line);
    const dot = document.createElementNS(svg.namespaceURI, "text");
    dot.setAttribute("transform", `translate(${dx} ${dy}) scale(1 1.82)`);
    dot.setAttribute("text-anchor", "middle");
    dot.setAttribute("dominant-baseline", "central");
    dot.setAttribute("fill", "white");
    dot.setAttribute("stroke", "#401e45");
    dot.setAttribute("stroke-width", "6");
    dot.setAttribute("paint-order", "stroke");
    dot.setAttribute("font-size", "26");
    dot.setAttribute("font-weight", "bold");
    dot.textContent = String(saved.size);
    traces.append(dot);
    hint.textContent = saved.size === 3
      ? (zh ? "三道杯身轮廓都留下了。再挪挪灯，看看它们各自伸向哪里。" : "Three outlines on the paper. Move the light away and compare the three tracings.")
      : (zh ? `第 ${saved.size} 道轮廓已留下。挪动灯，再描一次。` : `Tracing ${saved.size} saved. Move the light and trace again.`);
    draw();
  });

  find("[data-reset]").addEventListener("click", () => {
    saved.clear();
    traces.replaceChildren();
    hint.textContent = initialHint;
    angle.value = angle.defaultValue;
    elevation.value = elevation.defaultValue;
    draw();
  });
  draw();
  desk.dataset.ready = "";
  find(".controls").hidden = false;
}
