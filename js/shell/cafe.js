// cafe.js
// The room you look into from your table. Stars bring things into it, and the
// date decides the weather. The pictures are painted; only the weather, the
// steam and the string of lights are drawn here. Places are in the painting's
// own measure, 2352 by 1568.

import { calm, draw, h, watchSize } from './dom.js';
import { randomFrom } from './rng.js';
import { T } from '../text.js';

// How many stars bring what. Looks and sounds only, never anything to play with.
export const ARRIVALS = [
  { at: 3, id: 'lamp' },
  { at: 8, id: 'plant' },
  { at: 15, id: 'gramophone' },
  { at: 23, id: 'cat' },
  { at: 32, id: 'clocks' },
  { at: 42, id: 'lights' },
  { at: 54, id: 'cloth' },
  { at: 72, id: 'machine' },
];
export const hasArrived = (id, stars) => stars >= ARRIVALS.find((thing) => thing.id === id).at;
export const arrivedBetween = (before, now) => ARRIVALS.filter(({ at }) => at > before && at <= now).map(({ id }) => id);
export const nextArrival = (stars) => ARRIVALS.find(({ at }) => at > stars) || null;

/** The same weather all day. Snow only comes in winter. */
export function weatherOn(day) {
  const month = Number(day.slice(5, 7));
  const chance = randomFrom(`weather ${day}`)();
  if ([12, 1, 2].includes(month) && chance < 0.45) return 'snow';
  if (chance < 0.3) return 'rain';
  return chance < 0.6 ? 'clouds' : 'sun';
}

const WIDTH = 2352;
const HEIGHT = 1568;
// The glass between the bars, curtains and lamp, so that weather stays outside.
const PANES = 'M835 299L835 299L875 279L915 261L956 245L956 299zM835 311L956 311L956 413L835 413zM969 299L969 240L1009 227L1048 216L1088 207L1088 299zM969 311L1088 311L1088 413L969 413zM1135 299L1135 201L1163 198L1191 196L1218 195L1218 299zM1135 311L1218 311L1218 413L1135 413zM1231 299L1231 195L1270 197L1309 200L1348 204L1348 299zM1231 311L1348 311L1348 413L1231 413zM1396 299L1396 213L1433 221L1471 231L1509 242L1509 299zM1396 311L1509 311L1509 413L1396 413zM1522 299L1522 247L1561 263L1600 281L1640 299L1640 299zM1522 311L1640 311L1640 413L1522 413zM835 445L956 445L956 669L835 669zM969 445L1088 445L1072 492L1088 495L1088 669L969 669zM1101 495L1218 495L1218 669L1101 669zM1231 445L1348 445L1348 669L1231 669zM931 692L956 692L956 815L886 820L909 763zM969 692L1088 692L1088 918L1027 918L1027 867L969 843zM1101 692L1218 692L1218 918L1101 918zM1231 692L1259 692L1282 763L1324 829L1319 876L1282 886L1270 918L1231 918zM1421 478L1510 478L1510 578L1421 578zM1524 478L1610 478L1610 578L1524 578zM1421 588L1510 588L1510 691L1421 691zM1524 588L1610 588L1610 691L1524 691zM1421 701L1510 701L1510 801L1421 801zM1524 701L1610 701L1610 801L1524 801zM1421 811L1510 811L1510 914L1421 914zM1524 811L1610 811L1610 914L1524 914z';

const TINTS = { rain: '#4a5f7038', clouds: '#7d8b9529' };

// What falls outside is painted on one canvas behind the furniture. As separate
// elements, every flake would be a layer of its own, and opening a menu over
// them made phones flicker.
function falling(kind) {
  const random = randomFrom('weather');
  const drops = Array.from({ length: { rain: 60, snow: 80 }[kind] || 0 }, () => ({
    x: 830 + random() * 830, y: 120 + random() * 50, size: 3 + random() * 5, late: random(), ms: kind === 'rain' ? 750 + random() * 400 : 9000 + random() * 7000, aside: random() * 90 - 45,
  }));
  const canvas = h('canvas', { 'aria-hidden': 'true' });
  const glass = new Path2D(PANES);
  let view = null; // the part of the painting that shows: { x, y, k }
  let frame = 0;
  function paint(now) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.k, 0, 0, view.k, -view.x * view.k, -view.y * view.k);
    ctx.save();
    ctx.clip(glass);
    ctx.fillStyle = 'rgb(255 255 255 / .92)';
    ctx.strokeStyle = 'rgb(227 238 244 / .7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const { x, y, size, late, ms, aside } of drops) {
      const part = (now / ms + late) % 1;
      if (kind === 'rain') { const [px, py] = [x - 215 * part, y + 860 * part]; ctx.moveTo(px, py); ctx.lineTo(px - 14, py + 52); } else {
        const [px, py] = [x + aside * (1 - Math.abs(1 - 2 * part)), y + 840 * part];
        ctx.moveTo(px + size, py);
        ctx.arc(px, py, size, 0, 7);
      }
    }
    if (kind === 'rain') ctx.stroke(); else ctx.fill();
    ctx.restore();
  }
  function loop(now) {
    frame = 0;
    if (!canvas.isConnected) return;
    if (!canvas.closest('[inert]')) paint(now); // it holds still behind a menu
    frame = requestAnimationFrame(loop);
  }
  return {
    canvas,
    show(x, y, k, width, height) {
      if (!drops.length) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      view = { x, y, k: k * dpr };
      paint(performance.now());
      if (!frame && !calm()) frame = requestAnimationFrame(loop);
    },
  };
}

const picture = (name, x, y, width, height, more = '') => `<image href="images/${name}.webp" x="${x}" y="${y}" width="${width}" height="${height}" ${more}/>`;
const shade = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="shade"/>`;

const BULBS = [[806, 322], [842, 296], [884, 268], [932, 246], [984, 228], [1040, 217], [1098, 214], [1156, 216], [1214, 214], [1272, 217], [1330, 214], [1388, 220], [1444, 230], [1498, 246], [1550, 268], [1600, 296], [1644, 322]];
const THINGS = {
  clocks: () => `<g transform="translate(286 470) skewY(4)">${picture('clocks', 0, 0, 322, 172)}</g>`,
  machine: () => `${shade(462, 958, 190, 30)}${picture('machine', 296, 542, 332, 419)}`,
  plant: () => `${shade(1110, 948, 70, 11)}${picture('plant', 1002, 746, 216, 209)}`,
  gramophone: () => `${shade(1888, 900, 150, 24)}${picture('gramophone', 1762, 560, 212, 340)}`,
  lights: () => `<path d="M790 326C880 210 1010 200 1100 208s60 6 120 0 330 0 440 118" fill="none" stroke="#2c1a0e" stroke-width="5"/>${[0, 1].map((n) => `<g class="bulb" style="--d:-${n * 2.5}s">${BULBS.filter((_, i) => i % 2 === n).map(([x, y]) => `<circle cx="${x}" cy="${y + 13}" r="34" fill="url(#halo)"/>`).join('')}</g>`).join('')}${BULBS.map(([x, y], i) => `<path d="M${x - 5} ${y - 4}h10v9h-10z" fill="#5a3e1c"/><ellipse cx="${x}" cy="${y + 15}" rx="8.500" ry="11" fill="${['#ffe9a6', '#ffc58f', '#fff3cf'][i % 3]}" stroke="#7a4d1a" stroke-width="2"/>`).join('')}`,
  lamp: () => `<ellipse cx="846" cy="1240" rx="520" ry="420" fill="url(#halo)" class="shine"/>${shade(846, 1500, 120, 20)}${picture('lamp', 706, 1050, 280, 457)}`,
};

/** onCat() when it's stroked. `fresh` lists things to bring in with a little flourish. */
export function cafe({ stars, day, evening = false, fresh = [], onCat = () => {} }) {
  const has = (id) => hasArrived(id, stars);
  const thing = (id) => (has(id) ? `<g class="thing ${id}${fresh.includes(id) ? ' fresh' : ''}">${THINGS[id]()}</g>` : '');
  const scene = draw(`<svg class="scene${evening ? ' evening' : ''}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img">
    <defs><radialGradient id="halo"><stop offset="0" stop-color="#ffd98c" stop-opacity=".85"/><stop offset=".35" stop-color="#ffc766" stop-opacity=".32"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
    ${thing('lights')}${thing('clocks')}${thing('machine')}${thing('gramophone')}${thing('plant')}${thing('lamp')}
    ${has('cat') ? `<g class="cat thing${fresh.includes('cat') ? ' fresh' : ''}" role="button" tabindex="0">${shade(1218, 1500, 190, 22)}<g class="body">${picture('cat', 1012, 1310, 404, 209)}</g><g class="hearts" fill="#c4473a"><path d="M1052 1290c-18-22-46 2 0 34 46-32 18-56 0-34z"/><path d="M1104 1262c-12-15-31 1 0 23 31-22 12-38 0-23z"/></g></g>` : ''}
    <g class="mug">${shade(1512, 1522, 82, 13)}${picture('cup', 1432, 1410, 160, 116)}<g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="7" class="vapour"><path d="M1484 1408c-18-22 18-34 0-62"/><path d="M1520 1404c-18-22 18-34 0-62"/></g></g>
  </svg>`);
  scene.setAttribute('aria-label', T.cafe.label);
  const kind = weatherOn(day);
  const wall = draw(`<svg class="wall" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${picture(evening ? 'cafe-evening' : 'cafe-day', 0, 0, WIDTH, HEIGHT, 'preserveAspectRatio="none"')}${TINTS[kind] ? `<path d="${PANES}" fill="${TINTS[kind]}"/>` : ''}</svg>`);
  const outside = falling(kind);

  // Show the part that matters at any shape: the window, the counters and the table.
  watchSize(scene, (width, height) => {
    if (!width || !height) return;
    const shape = width / height;
    let w = Math.min(WIDTH, Math.max(1500, 760 * shape));
    let hh = w / shape;
    if (hh > HEIGHT) { hh = HEIGHT; w = hh * shape; }
    const x = Math.max(0, Math.min(WIDTH - w, 1176 - w / 2));
    const y = Math.max(0, HEIGHT - 14 - hh);
    for (const el of [wall, scene]) el.setAttribute('viewBox', `${x} ${y} ${w} ${hh}`);
    outside.show(x, y, width / w, width, height);
  });

  const cat = scene.querySelector('.cat');
  if (cat) {
    // With the cat in it, the picture holds a button, so it can't be a plain image.
    scene.setAttribute('role', 'group');
    cat.setAttribute('aria-label', T.cafe.cat);
    const stroke = () => { cat.classList.remove('purr'); cat.getBoundingClientRect(); cat.classList.add('purr'); onCat(); };
    cat.addEventListener('pointerdown', (e) => e.preventDefault()); // no focus frame around it after a tap
    cat.addEventListener('click', stroke);
    cat.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stroke(); } });
  }
  return h('div', { class: 'room' }, wall, outside.canvas, scene);
}
