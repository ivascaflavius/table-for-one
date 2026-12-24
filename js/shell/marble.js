// marble.js
// The table top: soft veins that wander across the stone. Drawn once.

import { draw } from './dom.js';
import { randomFrom } from './rng.js';

export function marble(seed = 'table') {
  const random = randomFrom(seed);
  const veins = [];
  const clouds = []; // broad, blurred shadows beside the stronger veins
  function vein(x, y, angle, width, length) {
    let path = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let i = 0; i < length; i++) {
      angle += (random() - 0.5) * 0.9;
      const step = 40 + random() * 70;
      const mid = angle + (random() - 0.5) * 1.2;
      const [cx, cy] = [x + Math.cos(mid) * step * 0.6, y + Math.sin(mid) * step * 0.6];
      x += Math.cos(angle) * step;
      y += Math.sin(angle) * step;
      path += `Q${cx.toFixed(0)} ${cy.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`;
      if (width > 1 && random() < 0.35) vein(x, y, angle + (random() < 0.5 ? 0.8 : -0.8), width * 0.45, Math.ceil(length / 3));
    }
    veins.push(`<path d="${path}" stroke-width="${width.toFixed(1)}" opacity="${(0.1 + random() * 0.22).toFixed(2)}"/>`);
    if (width > 1.6) clouds.push(`<path d="${path}" stroke-width="${(width * 11).toFixed(0)}"/>`);
  }
  for (let i = 0; i < 13; i++) vein(-60 + random() * 900, -40 + random() * 1300, 0.7 + random() * 0.7, 0.8 + random() * 2, 14);
  return draw(`<svg class="marble" viewBox="0 0 1000 1400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="var(--vein)" stroke-linecap="round" stroke-linejoin="round"><g class="clouds">${clouds.join('')}</g>${veins.join('')}</svg>`);
}
