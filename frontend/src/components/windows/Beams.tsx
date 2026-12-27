import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

type Beam = { left: number; top: number; length: number; angle: number; order: number };
const EYES = 0.42; // the skull's eyes, from the top of its picture

/** Where an element sits inside `frame`, whatever its animation does to it just now. */
function centre(el: HTMLElement, frame: HTMLElement): { x: number; y: number } {
  let [x, y] = [el.offsetWidth / 2, el.offsetHeight / 2];
  for (let at: HTMLElement | null = el; at && at !== frame; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y };
}

/** Tells each window of its parent (`of`, a selector) where the skull is, so it flies out of its eyes, and draws the light it follows. */
export function Beams({ of, count = 0 }: { of: string; count?: number }) {
  const layer = useRef<HTMLDivElement>(null);
  const [beams, setBeams] = useState<Beam[]>([]);
  useLayoutEffect(() => {
    const frame = layer.current?.parentElement;
    const core = document.querySelector('.ph-core')?.getBoundingClientRect();
    if (!frame || !core) return;
    const at = frame.getBoundingClientRect();
    const from = { x: core.left + core.width / 2 - at.left, y: core.top + core.height * EYES - at.top };
    const windows = [...frame.querySelectorAll<HTMLElement>(of)].filter((el) => el.offsetWidth);
    setBeams(windows.map((el) => {
      const to = centre(el, frame);
      const [dx, dy] = [from.x - to.x, from.y - to.y];
      el.style.setProperty('--dx', `${dx}px`);
      el.style.setProperty('--dy', `${dy}px`);
      return { left: from.x, top: from.y, length: Math.hypot(dx, dy), angle: Math.atan2(-dy, -dx), order: Number(getComputedStyle(el).getPropertyValue('--w')) || 0 };
    }));
  }, [of, count]); // more windows: measure again
  return (
    <div className="uw-beams" ref={layer} aria-hidden>
      {beams.map((b, i) => <i key={i} style={{ left: b.left, top: b.top, width: b.length, transform: `rotate(${b.angle}rad)`, '--w': b.order } as CSSProperties} />)}
    </div>
  );
}
