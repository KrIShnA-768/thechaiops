/* ChaiOps: drawings. All pictures are made here, so nothing is downloaded. */
DQ.art = (function () {
  'use strict';
  const glass = '<path d="M18 31h28l-4 25H22z" class="a-glass"/><path d="M20 38h24l-2.400 15H22.400z" class="a-chai"/>';
  const loop = 'M32 17c-4-7-8-9-12-9a8 8 0 0 0 0 17c5 0 9-4 12-8s7-9 12-9a8 8 0 0 1 0 17c-4 0-8-2-12-8z';
  const logo = '<svg viewBox="6 3 52 56" class="mark" aria-hidden="true"><path d="' + loop + '" class="a-loop" pathLength="1"/>' + glass + '</svg>';
  const cup = '<svg viewBox="14 0 36 60" class="cup" aria-hidden="true"><path class="puff p1" d="M26 25c-4-6 4-8 0-15"/><path class="puff p2" d="M37 25c-4-6 4-8 0-15"/>' + glass + '</svg>';

  const wheel = (x, y, r) => '<g class="wheel" style="transform-origin:' + x + 'px ' + y + 'px"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="a-tyre"/><path d="M' + (x - r) + ' ' + y + 'h' + r * 2 + 'M' + x + ' ' + (y - r) + 'v' + r * 2 + 'M' + (x - r * .7) + ' ' + (y - r * .7) + 'l' + r * 1.4 + ' ' + r * 1.4 + 'M' + (x + r * .7) + ' ' + (y - r * .7) + 'l-' + r * 1.4 + ' ' + r * 1.4 + '" class="a-spoke"/><circle cx="' + x + '" cy="' + y + '" r="5" class="a-hub"/></g>';
  const stripes = [0, 1, 2, 3, 4, 5, 6].map(i => '<path class="' + (i % 2 ? 'a-white' : 'a-red') + '" d="M' + (96 + i * 34) + ' 74h34v26a17 17 0 0 1-34 0z"/>').join('');
  const cart = '<svg viewBox="40 20 360 300" class="cart" aria-hidden="true">' +
    '<path class="a-ground" d="M44 304h352"/><g class="cart-body">' +
    '<path class="a-pole" d="M112 90v116M318 90v116"/>' +
    // kettle
    '<g><path class="puff p1" d="M176 142c-10-14 10-18 0-34"/><path class="puff p2" d="M192 142c-10-14 10-18 0-34"/><path class="a-steel" d="M152 206l8-42h48l8 42z"/><path class="a-steel-line" d="M160 164c4-22 44-22 48 0M214 178l22-14"/><circle cx="184" cy="150" r="5" class="a-hub"/></g>' +
    // laptop with a healthy status
    '<path class="a-dark" d="M244 160h58v38h-58z"/><path class="a-steel" d="M236 198h74v8h-74z"/><text x="273" y="185" text-anchor="middle" class="a-code">200 OK</text>' +
    '<g transform="translate(108 172) scale(.62)">' + glass + '</g>' +
    '<path class="a-awning" d="M110 46h210l16 28H94z"/>' + stripes +
    '<path class="a-wood" d="M92 206h246v62H92z"/><path class="a-plank" d="M92 226h246"/><text x="215" y="248" text-anchor="middle" class="a-sign">ChaiCart</text><path class="a-handle" d="M338 216l42-14"/></g>' +
    wheel(140, 276, 28) + wheel(290, 276, 28) + '</svg>';

  const P = {
    0: 'M4 5h16v10H4zM9 19h6M12 15v4', 1: 'M3 5h18v14H3zM7 9l3 3-3 3M12 15h5', 2: 'M12 4v6M6 18v-5h12v5M9 4h6M3 19h6M15 19h6',
    3: 'M7 6v12M7 15c8 0 10-2 10-8M5 5h4M5 19h4M15 6h4', 4: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13 5l-2 14', 5: 'M3 9h18v10H3zM8 9v10M12 9v10M16 9v10M7 5h10v4',
    6: 'M7 8c-5 0-5 8 0 8 4 0 6-8 10-8 5 0 5 8 0 8-4 0-6-8-10-8z', 7: 'M7 18h10a4 4 0 0 0 1-8 6 6 0 0 0-11-1 4.500 4.500 0 0 0 0 9z', 8: 'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7zM4 13h7v7H4z',
    9: 'M12 4a8 8 0 1 0 .01 0zM12 2v20M2 12h20M5 5l14 14M19 5L5 19', 10: 'M4 4v16h16M7 15l4-5 3 3 5-7', 11: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
    12: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', 13: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18', 14: 'M13 3L5 14h6l-1 7 8-11h-6z', 15: 'M4 19c5 0 5-6 8-6s3-7 8-7M4 5v14h16M12 13v.01M8 17v.01M17 7v.01',
    book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6M9 11h4',
    cheats: 'M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 15h7', terminal: 'M3 5h18v14H3zM7 9l3 3-3 3M12 15h5', glossary: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14',
    tick: 'M5 12l5 5 9-10', wrench: 'M15 4a5 5 0 0 0-5 6l-6 6 4 4 6-6a5 5 0 0 0 6-6l-3 3-3-1-1-3z', star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z', flame: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z', cards: 'M4 7h11v13H4zM8 7V4h12v13h-5',
    resume: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7M9 8h2', interview: 'M4 5h16v11h-8l-4 4v-4H4zM8 9h8M8 12h5',
    undo: 'M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3', week: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', badges: 'M12 3a6 6 0 1 0 .01 0zM8.500 14L7 21l5-3 5 3-1.500-7', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'
  };
  const icon = n => '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="' + P[n] + '"/></svg>';
  return { logo, cup, cart, icon };
})();
