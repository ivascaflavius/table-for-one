// cafe.js
// The room you look into from your table. Stars bring things into it, and the
// date decides the weather. Drawn in a frame of 800 by 360.

import { draw, calm } from './dom.js';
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
  { at: 54, id: 'marble' },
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

const HOUSES = [[215, 96, 58], [270, 78, 50], [318, 104, 62], [470, 92, 52], [520, 74, 66]];

function street(weather) {
  const random = randomFrom('street');
  const houses = HOUSES.map(([x, y, w], i) => {
    const windows = [];
    for (let wy = y + 26; wy < 186; wy += 24) for (let wx = x + 9; wx < x + w - 12; wx += 16) windows.push(`<rect x="${wx}" y="${wy}" width="8" height="13" rx="1" class="${random() < 0.55 ? 'lit' : 'unlit'}"/>`);
    return `<path d="M${x} 236V${y + 16}l${w / 2}-${18 + (i % 2) * 10} ${w / 2} ${18 + (i % 2) * 10}V236z" class="house h${i % 3}"/><path d="M${x - 3} ${y + 18}l${w / 2 + 3}-${20 + (i % 2) * 10} ${w / 2 + 3} ${20 + (i % 2) * 10}" class="roof"/>${windows.join('')}`;
  }).join('');
  const drops = weather === 'rain' ? Array.from({ length: 34 }, (_, i) => `<path d="M${215 + random() * 380} ${-20 + random() * 60}l-5 18" class="drop" style="--d:${(random() * 1.1).toFixed(2)}s;--s:${(0.7 + random() * 0.4).toFixed(2)}s"/>`).join('') : '';
  const flakes = weather === 'snow' ? Array.from({ length: 34 }, () => `<circle cx="${215 + random() * 370}" cy="${-10 + random() * 30}" r="${(1.4 + random() * 1.9).toFixed(1)}" class="flake" style="--d:-${(random() * 9).toFixed(1)}s;--s:${(6 + random() * 5).toFixed(1)}s;--x:${(random() * 30 - 15).toFixed(0)}px"/>`).join('') : '';
  const cloud = (x, y, k) => `<path d="M0 22a11 11 0 0 1 3-21 16 16 0 0 1 30-3 13 13 0 0 1 12 24z" class="cloud" transform="translate(${x} ${y}) scale(${k})"/>`;
  return `<rect x="212" y="10" width="376" height="230" class="sky"/>
    ${weather === 'sun' ? '<circle cx="424" cy="66" r="17" class="sun"/>' : ''}
    <circle cx="418" cy="56" r="13" class="moon"/>
    ${weather === 'sun' ? cloud(300, 44, 0.8) : cloud(300, 40, 1.3) + cloud(400, 30, 1.6) + cloud(500, 46, 1.1)}
    ${houses}<rect x="212" y="206" width="376" height="34" class="road"/>
    ${weather === 'snow' ? '<path d="M212 208c60-6 120 3 190-2s120 4 186-2v36H212z" fill="#f4f6f7" opacity=".9"/>' : ''}
    <path d="M396 212v-96" class="post"/><path d="M388 116h16l-3-16h-10z" class="lantern"/><circle cx="396" cy="107" r="26" class="glow"/>
    ${drops}${flakes}`;
}

const THINGS = {
  lights: () => `<g class="thing lights"><path d="M214 60q46 26 93 6t93 4 93-2 93-6" fill="none" stroke="#3a281f" stroke-width="1.500"/>${[[232, 69], [262, 75], [292, 71], [322, 63], [352, 64], [382, 69], [412, 72], [442, 72], [472, 69], [502, 66], [532, 70], [562, 68]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 5}" r="4.500" class="bulb b${i % 3}"/>`).join('')}</g>`,
  clocks: () => `<g transform="translate(29 18) scale(.85)"><g class="thing"><path d="M58 132h140" stroke="#4a2f20" stroke-width="8"/><path d="M76 136v14M180 136v14" stroke="#b48a3c" stroke-width="4"/>
    <path d="M66 128V92a18 18 0 0 1 36 0v36z" fill="#8a4b2a"/><circle cx="84" cy="94" r="12" fill="#fffaf0"/><path d="M84 87v7l5 3" fill="none"/><g class="pendulum" style="transform-origin:84px 106px"><path d="M84 106v12" stroke="#d8b04f"/><circle cx="84" cy="120" r="3.500" fill="#d8b04f"/></g>
    <circle cx="129" cy="112" r="16" fill="#d8b04f"/><circle cx="129" cy="112" r="11" fill="#fffaf0"/><path d="M129 105v7h5M121 92l4 5M137 92l-4 5" fill="none"/>
    <path d="M156 128l6-42h26l6 42z" fill="#5d7466"/><circle cx="175" cy="102" r="10" fill="#fffaf0"/><path d="M175 96v6l-4 3" fill="none"/><path d="M165 82h20l-10-9z" fill="#5d7466"/></g></g>`,
  machine: () => `<g class="thing"><path d="M84 286h100v-9H84zM94 277v-52h80v52z" fill="#d8b04f"/><path d="M88 225h92l-8-16H96z" fill="#ecd083"/><path d="M118 209c0-24 32-24 32 0" fill="#ecd083"/><path d="M134 191v-10" /><path d="M126 181l8-9 8 9z" fill="#a8382c"/><circle cx="134" cy="238" r="9" fill="#fffaf0"/><path d="M134 238l4-5" /><path d="M106 246h16v8h-16zM146 246h16v8h-16z" fill="#4a2f20"/><path d="M104 268h14v8h-14zM150 268h14v8h-14z" fill="#fffaf0"/><path d="M174 236h12v20" fill="none"/><path d="M102 221h30" stroke="#fff6d6"/></g>`,
  gramophone: () => `<g class="thing"><path d="M630 286h64v-22h-64z" fill="#7b4a2a"/><path d="M637 280h50" stroke="#d8b04f"/><ellipse cx="662" cy="262" rx="27" ry="5" fill="#2e211a"/><path d="M684 262c6-14 4-22-6-30" fill="none" stroke="#8c6a26" stroke-width="7"/><path d="M682 240c-20-4-34-18-44-44 18-12 40-12 62 2-6 14-10 24-18 42z" fill="#d8b04f"/><path d="M638 196c14 8 44 10 62 2" fill="none"/><path d="M652 194l22 40M668 189l10 44M686 192l-6 42" stroke="#8c6a26" fill="none"/></g>`,
  plant: () => `<g class="thing"><path d="M541 206c-18-4-27-18-25-34 14 4 23 14 25 34zM543 206c-4-22 2-38 17-46 6 18 0 34-17 46zM545 208c8-16 20-22 34-19-4 14-16 21-34 19z" fill="#4f7d55"/><path d="M526 206h34l-5 27h-24z" fill="#b9663f"/><path d="M523 205h40v7h-40z" fill="#c97a50"/></g>`,
  lamp: () => `<g class="thing lamp"><ellipse cx="262" cy="262" rx="150" ry="110" class="shine"/><path d="M262 314v-56" stroke="#8c6a26" stroke-width="7"/><path d="M262 314v-56" stroke="#d8b04f" stroke-width="3"/><path d="M240 318c0-9 44-9 44 0z" fill="#b48a3c"/><path d="M220 260c4-30 20-42 42-42s38 12 42 42z" class="shade"/><path d="M262 218v42M242 224c-6 10-8 22-9 36M282 224c6 10 8 22 9 36M224 244h76" fill="none" stroke-width="1.600"/><path d="M220 260c7 6 14 6 21 0 7 6 14 6 21 0 7 6 14 6 21 0 7 6 14 6 21 0" fill="#a8382c"/><circle cx="262" cy="214" r="4" fill="#d8b04f"/></g>`,
};

const CAT = `<g class="cat" role="button" tabindex="0"><g class="body"><path d="M452 304c8 2 22 0 24-8" fill="none" stroke="#d9803a" stroke-width="9" class="tail"/><path d="M366 308c-4-26 12-40 44-40s50 14 50 40z" fill="#d9803a"/><path d="M414 269c2 7 2 12-1 18M430 271c3 7 3 13 0 19M445 278c2 6 2 11 0 16" fill="none" stroke="#a8561f" stroke-width="3.500"/></g>
  <g class="head"><path d="M358 268l3-22 15 10h12l15-10 3 22c3 16-8 25-24 25s-27-9-24-25z" fill="#e08d45"/><path d="M364 252l1 9M400 252l-1 9" stroke="#f4c9a0" stroke-width="3"/><path d="M379 256v9M386 256v9" stroke="#a8561f"/><ellipse cx="377" cy="283" rx="6.500" ry="4.500" fill="#fbeedd" stroke="none"/><ellipse cx="387" cy="283" rx="6.500" ry="4.500" fill="#fbeedd" stroke="none"/><path d="M379 278h6l-3 3.500z" fill="#a8382c" stroke-width="1"/><path d="M382 282v2c-1 2.500-4 2.500-5 1M382 284c1 2.500 4 2.500 5 1" fill="none" stroke-width="1.300"/><path d="M354 278l12 2M355 286l11-1M410 278l-12 2M409 286l-11-1" stroke-width="1.200"/>
  <g class="asleep"><path d="M367 272c3 3 6 3 9 0M388 272c3 3 6 3 9 0" fill="none"/></g><g class="awake"><ellipse cx="371.500" cy="271" rx="4.500" ry="5" fill="#d9e08a"/><ellipse cx="392.500" cy="271" rx="4.500" ry="5" fill="#d9e08a"/><g class="eyes"><ellipse cx="371.500" cy="271" rx="1.700" ry="4" fill="#2e211a" stroke="none"/><ellipse cx="392.500" cy="271" rx="1.700" ry="4" fill="#2e211a" stroke="none"/></g></g></g></g>`;

/** onCat() when it's stroked. `fresh` lists things to bring in with a little flourish. */
export function cafe({ stars, day, fresh = [], onCat = () => {} }) {
  const has = (id) => hasArrived(id, stars);
  const thing = (id) => (has(id) ? THINGS[id]() : '');
  const scene = draw(`<svg class="scene" viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" role="img" fill="none" stroke="#2e211a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <defs><clipPath id="pane"><rect x="215" y="13" width="370" height="223"/></clipPath><radialGradient id="light"><stop offset="0" stop-color="#ffe3a0"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient></defs>
    <g stroke="none" clip-path="url(#pane)" class="street ${weatherOn(day)}">${street(weatherOn(day))}</g>
    <g clip-path="url(#pane)">${thing('lights')}</g>
    <path d="M225 236V60L330 236z" class="shimmer" stroke="none"/>
    <text x="400" y="150" class="sign">Table for One</text>
    <path d="M290 168q55-9 97 0M510 168q-55-9-97 0" class="flourish"/><circle cx="400" cy="168" r="3" class="flourish"/>
    <path d="M215 196h370v40H215z" class="lace"/><path d="M215 236${Array.from({ length: 18 }, () => 'q10.300-13 20.560 0').join('')}" class="lace-edge"/><path d="M208 195h384" stroke="#8c6a26" stroke-width="6"/><path d="M208 194h384" stroke="#e3c06a" stroke-width="2"/>
    <path d="M206 4h388v242H206zM217 15v220h366V15z" class="frame" fill-rule="evenodd"/><path d="M196 238h408v13H196z" class="frame"/>
    <g class="counter"><path d="M46 287h164v31H46zM606 287h148v31H606z"/><path d="M38 280h180v9H38zM598 280h164v9H598z"/><path d="M64 318v-16h56v16M136 318v-16h56v16M624 318v-16h48v16M688 318v-16h48v16" fill="none"/></g>
    ${has('machine') ? '' : '<g class="cups"><path d="M92 280v-14h24v14zM124 280v-14h24v14zM108 266v-14h24v14z" fill="#fffaf0"/></g>'}
    ${has('gramophone') ? '' : '<g><path d="M640 280v-22h34v22z" fill="#5d7466"/><path d="M645 258v-9h24v9z" fill="#a8382c"/><path d="M690 280c-8-20 0-30 6-44 6 14 14 24 6 44z" fill="#7fa3a8"/></g>'}
    ${thing('clocks')}${thing('machine')}${thing('gramophone')}${thing('plant')}
    <path d="M352 318c-8-50 6-66 48-66s56 16 48 66" class="chair" fill="none" stroke-width="7"/>
    ${has('cat') ? CAT : ''}
    <path d="M-600 316h2000v9H-600z" class="rim"/>
    ${thing('lamp')}
    <g class="mug"><ellipse cx="548" cy="346" rx="34" ry="8" fill="#f3ebdc"/><path d="M526 318h42v10c0 10-8 16-18 16h-6c-10 0-18-6-18-16z" fill="#fffaf0"/><ellipse cx="547" cy="318" rx="21" ry="5" fill="#6b4128"/><path d="M568 322c12-2 12 13-2 13" fill="none"/><path d="M540 306c-5-7 5-10 0-18M554 306c-5-7 5-10 0-18" class="vapour"/></g>
  </svg>`);
  scene.setAttribute('aria-label', T.cafe.label);
  scene.querySelectorAll('.thing').forEach((el) => el.setAttribute('data-thing', ''));
  if (fresh.length) scene.classList.add('fresh');

  const cat = scene.querySelector('.cat');
  if (cat) {
    // With the cat in it, the picture holds a button, so it can't be a plain image.
    scene.setAttribute('role', 'group');
    cat.setAttribute('aria-label', T.cafe.cat);
    let nap = null;
    const wake = (ms) => { cat.classList.add('up'); clearTimeout(nap); nap = setTimeout(() => cat.classList.remove('up'), ms); };
    const stroke = () => { wake(5000); cat.classList.remove('purr'); cat.getBoundingClientRect(); cat.classList.add('purr'); onCat(); };
    cat.addEventListener('pointerdown', (e) => e.preventDefault()); // no focus frame around it after a tap
    cat.addEventListener('click', stroke);
    cat.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stroke(); } });
    // Its eyes follow the pointer while it's awake.
    scene.addEventListener('pointermove', (e) => {
      if (calm() || !cat.classList.contains('up')) return;
      const box = cat.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width * 0.25) / 160));
      const y = Math.max(-1, Math.min(1, (e.clientY - box.top - box.height * 0.4) / 120));
      cat.querySelector('.eyes').setAttribute('transform', `translate(${(x * 2).toFixed(1)} ${(y * 1.5).toFixed(1)})`);
    });
  }
  return scene;
}
