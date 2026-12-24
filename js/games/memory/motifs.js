// The pictures on the cards. Each is told apart by its shape alone.

const DRAWINGS = {
  cup: '<path d="M14 26h30v12a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13z" fill="#fffaf0"/><path d="M44 30h5a6 6 0 0 1 0 12h-6" fill="none"/><path d="M10 54h38" /><path d="M24 20c-3-4 3-6 0-10M34 20c-3-4 3-6 0-10" fill="none" stroke="#a88b6d"/><path d="M15 30h28" stroke="#7a4a2b" stroke-width="4"/>',
  croissant: '<path d="M8 42c0-16 12-27 25-27 12 0 22 9 23 25-5 5-10 3-12-2-3-5-6-7-11-7s-9 3-12 9c-3 5-9 6-13 2z" fill="#d9953f"/><path d="M20 21l5 13M33 15v16M46 21l-5 12" fill="none"/>',
  watch: '<circle cx="32" cy="37" r="19" fill="#d8b04f"/><circle cx="32" cy="37" r="14" fill="#fffaf0"/><path d="M32 28v9l6 4" fill="none"/><path d="M29 18v-5h6v5" fill="#d8b04f"/><circle cx="32" cy="9" r="4" fill="none"/>',
  paper: '<path d="M11 14h34v36H16a5 5 0 0 1-5-5z" fill="#fffaf0"/><path d="M45 22h8v23a5 5 0 0 1-10 0" fill="#e6dcc7"/><path d="M17 21h22" stroke-width="4"/><path d="M17 30h9v9h-9z" fill="#8aa79a"/><path d="M31 31h8M31 38h8M17 45h22" />',
  violin: '<path d="M32 26c7-2 11 2 9 8-1 3 0 4 2 7 5 8-2 16-11 16s-16-8-11-16c2-3 3-4 2-7-2-6 2-10 9-8z" fill="#b8622b"/><path d="M29 6h6v32h-6z" fill="#4a2f20"/><path d="M27 8h10M27 13h10" /><path d="M26 41c-2 3 2 4 0 8M38 41c2 3-2 4 0 8" fill="none"/>',
  key: '<circle cx="20" cy="22" r="11" fill="#d8b04f"/><circle cx="20" cy="22" r="4.5" fill="#fffaf0"/><path d="M27 30l23 23M43 46l6-6M36 39l5-5" fill="none" stroke-width="5"/><path d="M27 30l23 23M43 46l6-6M36 39l5-5" fill="none" stroke="#d8b04f" stroke-width="2"/>',
  umbrella: '<path d="M7 34C9 18 20 10 32 10s23 8 25 24c-5-5-11-5-13 0-4-5-20-5-24 0-3-5-9-5-13 0z" fill="#a8382c"/><path d="M20 34c1-12 6-20 12-24 6 4 11 12 12 24" fill="none"/><path d="M32 31v19a5 5 0 0 0 10 0M32 10V6" fill="none"/>',
  hat: '<path d="M20 40c-2-18 0-26 4-26 3 0 5 3 8 3s5-3 8-3c4 0 6 8 4 26z" fill="#5d7466"/><path d="M19 33c8 4 18 4 26 0v8H19z" fill="#2e211a"/><ellipse cx="32" cy="43" rx="26" ry="6" fill="#5d7466"/>',
  teapot: '<path d="M18 30c-9-4-12 2-9 9 2 5 5 7 10 9" fill="none"/><path d="M46 38l10-14-6-1-8 7" fill="#7fa3a8"/><path d="M17 27h28c6 14 2 25-6 27H23c-8-2-12-13-6-27z" fill="#7fa3a8"/><path d="M20 27c2-9 20-9 22 0z" fill="#fffaf0"/><circle cx="31" cy="16" r="3" fill="#d8b04f"/>',
  cake: '<path d="M7 34l36-16c8 2 13 7 14 14z" fill="#fffaf0"/><path d="M7 34h50v18H7z" fill="#e9b7a5"/><path d="M7 43h50" stroke="#a8382c" stroke-width="4"/><circle cx="38" cy="16" r="5" fill="#a8382c"/>',
  glasses: '<circle cx="19" cy="37" r="11" fill="#cfe0de"/><circle cx="45" cy="37" r="11" fill="#cfe0de"/><path d="M30 35c1-3 3-3 4 0M9 32l5-15 5-1M55 32l-5-15-5-1" fill="none" stroke-width="3"/>',
  bell: '<path d="M10 46c0-14 9-23 22-23s22 9 22 23z" fill="#d8b04f"/><path d="M6 46h52v7H6z" fill="#4a2f20"/><path d="M32 23v-5" /><circle cx="32" cy="15" r="4" fill="#d8b04f"/><path d="M18 40c1-6 5-10 10-11" fill="none" stroke="#fffaf0" stroke-width="3"/>',
  candle: '<path d="M25 27h14v24H25z" fill="#fffaf0"/><path d="M32 27v-5" /><path d="M32 6c7 8 6 15 0 15s-7-7 0-15z" fill="#e79a35"/><path d="M12 49h40c-2 6-7 8-20 8s-18-2-20-8z" fill="#5d7466"/><path d="M36 27v9c0 4 3 3 3 0" fill="#fffaf0"/>',
  letter: '<path d="M8 17h48v32H8z" fill="#fffaf0"/><path d="M8 17l24 19 24-19M8 49l18-18M56 49L38 31" fill="none"/><circle cx="32" cy="37" r="6" fill="#a8382c"/>',
  rose: '<path d="M32 34v24M32 50c-6 0-11-3-12-9 7 0 11 3 12 9zM32 46c5 0 10-3 11-8-6 0-10 2-11 8z" fill="#5d7466"/><path d="M17 17c4-1 7 0 9-7 5 2 8 2 12 0 2 6 5 6 9 7-1 13-7 19-15 19s-14-6-15-19z" fill="#c4574a"/><path d="M25 19c4-4 11-3 12 2 0 5-8 6-9 1M22 25c4 7 16 7 20 0" fill="none"/>',
};

export const motif = (name) => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#3a281f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${DRAWINGS[name]}</svg>`;
export const DRAWN = Object.keys(DRAWINGS);
