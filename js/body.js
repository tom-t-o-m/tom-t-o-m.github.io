// ---------- The body model (front and back views) ----------
// Each muscle shape is tagged with data-m="<muscle key>" so the Workouts page can light it up.
// Everything is drawn for the left side of the picture, then mirrored for the right side.
const BodyModel = (() => {
  const MIRROR = 'translate(300,0) scale(-1,1)';

  // Stance: the legs angle out a little from the hips, so the feet sit further apart.
  const FEET_APART = 9;   // extra distance (per foot) at floor level
  const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  // Fine-tuning of the drawn shapes:
  const CALVES = 0.9;      // calf width (1 = as drawn)
  const FOREARMS = 1.16;   // forearm width (1 = as drawn)
  const smoothstep = (a, b, v) => { const t = ramp(a, b, v); return t * t * (3 - 2 * t); };
  function adjust(x, y) {
    if (x < 100 && y > 222 && y < 334) {
      // Forearms: push out from the line running down the middle of the forearm.
      const t = (y - 232) / (330 - 232);
      const axisX = 68 + (57 - 68) * t;
      const k = 1 + (FOREARMS - 1) * smoothstep(222, 246, y) * (1 - smoothstep(312, 334, y));
      x = axisX + (x - axisX) * k;
    } else if (x > 98 && y > 446 && y < 556) {
      // Calves: pull in towards the middle of the lower leg.
      const k = 1 + (CALVES - 1) * smoothstep(446, 470, y) * (1 - smoothstep(528, 556, y));
      x = 125 + (x - 125) * k;
    }
    if (x > 90) x -= FEET_APART * ramp(330, 585, y);     // stance
    return x;
  }
  const stance = (d) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => {
    const nx = adjust(Number(x), Number(y));
    return `${Math.round(nx * 10) / 10},${y}`;
  });

  // ----- Outline of the body -----
  const HEAD = 'M150,14 C135,14 125,25 125,43 C125,57 129,68 137,75 C141,79 146,81 150,81 C154,81 159,79 163,75 C171,68 175,57 175,43 C175,25 165,14 150,14 Z';
  const TORSO_LEG = 'M150,72 L140,72 C139,84 138,93 135,99 C123,104 104,106 90,110 C80,116 78,130 84,146 C88,156 93,162 97,167 ' +
    'C100,190 104,214 112,236 C116,248 118,258 116,268 C112,280 108,294 106,306 C100,330 98,360 100,392 C102,416 108,430 110,442 ' +
    'C106,456 102,474 104,494 C106,518 117,534 123,550 C121,562 114,574 115,582 C118,588 138,588 144,584 C145,576 141,566 139,554 ' +
    'C140,536 146,512 146,492 C146,478 144,462 142,450 C144,426 148,392 149,360 L150,334 Z';
  const ARM_RELAXED = 'M90,110 C72,112 62,124 60,142 C58,164 58,190 60,212 C61,220 61,226 60,232 C56,250 54,270 54,290 C54,306 52,318 50,328 ' +
    'C46,336 44,348 45,360 C46,370 47,380 50,388 C52,392 56,392 58,388 C60,382 60,374 60,368 C62,371 65,372 66,369 C68,362 67,350 64,340 C64,336 64,334 64,332 C68,312 74,290 78,266 C80,252 82,242 82,236 ' +
    'C84,214 90,196 94,178 C96,172 97,168 97,166 C96,140 95,120 90,110 Z';


  // ----- Arms, one set per pose: outline, muscles (front and back) and detail lines -----
  const POSES = {
    relaxed: {
      outline: ARM_RELAXED,
      front: [
      ['delts', 'M90,111 C74,112 62,124 60,142 C59,156 61,168 66,176 C70,162 78,150 88,142 C96,136 100,126 98,118 C96,113 93,111 90,111 Z'],
      ['biceps', 'M92,150 C82,158 70,176 66,198 C64,214 66,226 70,234 C76,236 80,232 82,226 C86,206 92,186 96,170 C97,162 96,154 92,150 Z'],
      ['biceps', 'M66,202 C62,214 61,226 62,234 L66,235 C65,222 65,212 68,202 Z'],
      ['forearms', 'M60,232 C56,248 54,268 54,288 C56,292 60,292 62,288 C64,270 68,254 74,240 C70,232 64,228 60,232 Z'],
      ['forearms', 'M74,240 C68,258 62,282 58,306 C57,316 56,322 56,328 C60,328 62,322 64,314 C70,292 76,268 80,248 C80,242 78,238 74,240 Z']
      ],
      back: [
      ['delts', 'M90,111 C74,112 62,124 60,142 C59,156 61,168 66,176 C70,162 78,150 88,142 C96,136 100,126 98,118 C96,113 93,111 90,111 Z'],
      ['triceps', 'M92,150 C84,160 76,178 72,200 C70,212 70,222 72,232 C78,232 82,226 84,218 C88,200 94,182 96,168 C97,160 96,154 92,150 Z'],
      ['triceps', 'M76,146 C68,160 64,178 62,196 C64,200 70,198 72,192 C74,178 78,164 82,152 Z'],
      ['forearms', 'M60,232 C56,248 54,268 54,288 C56,292 60,292 62,288 C64,270 68,254 74,240 C70,232 64,228 60,232 Z'],
      ['forearms', 'M74,240 C68,258 62,282 58,306 C57,316 56,322 56,328 C60,328 62,322 64,314 C70,292 76,268 80,248 C80,242 78,238 74,240 Z']
      ],
      frontLines: 'M94,118 C84,128 76,142 72,158 M98,128 C90,138 84,150 80,162 M88,160 C80,180 74,202 72,224 M66,244 C62,262 58,282 57,300 ' +
        'M49,364 C50,372 51,380 52,386 M53,363 C54,372 55,380 55,388 M57,362 C58,370 58,378 58,385 M46,360 C50,363 56,363 61,360 M61,348 C63,355 64,362 63,368',
      backLines: 'M94,118 C84,128 76,142 72,158 M98,128 C90,138 84,150 80,162 M88,162 C82,182 78,204 76,224 M66,244 C62,262 58,282 57,300 ' +
        'M49,364 C50,372 51,380 52,386 M53,363 C54,372 55,380 55,388 M57,362 C58,370 58,378 58,385 M46,358 C50,361 56,361 61,358'
    }
  };

  // ----- Muscles: [muscle key, path]. A key of null is a plain (non-clickable) shape. -----
  const FRONT = [
    ['traps', 'M139,84 C137,94 130,100 118,104 C108,107 98,109 90,111 C104,112 122,110 140,106 C144,100 144,92 142,86 Z'],
    [null, 'M140,80 C142,90 146,98 149,104 L146,105 C141,98 139,90 139,80 Z'],
    ['chest', 'M148,112 L148,186 C138,192 122,192 110,184 C100,176 94,164 94,150 C94,138 98,128 104,122 C116,114 132,112 148,112 Z'],
    ['obliques', 'M100,170 C106,172 112,176 117,182 C112,185 106,182 101,178 Z'],
    ['obliques', 'M102,182 C108,185 114,189 119,195 C114,198 108,195 103,191 Z'],
    ['obliques', 'M104,194 C110,197 116,201 121,207 C116,210 110,207 105,203 Z'],
    ['obliques', 'M126,202 C124,232 124,260 128,284 C130,300 134,316 140,330 C130,326 120,314 114,298 C110,284 112,266 112,250 C110,234 108,218 108,210 C114,209 120,206 126,202 Z'],
    ['abs', 'M148,196 L148,219 C140,221 134,220 130,217 C129,209 129,202 131,197 C137,195 143,195 148,196 Z'],
    ['abs', 'M148,223 L148,246 C140,248 134,247 130,244 C129,237 129,230 130,225 C136,223 142,222 148,223 Z'],
    ['abs', 'M148,250 L148,273 C140,275 134,274 131,271 C130,265 130,258 130,252 C136,250 142,249 148,250 Z'],
    ['abs', 'M148,277 L148,328 C142,324 136,314 133,302 C131,292 131,284 131,279 C137,277 143,276 148,277 Z'],
    ['quads', 'M106,336 C100,360 100,392 104,416 C106,428 110,436 116,440 C116,414 116,386 118,360 C114,350 110,342 106,336 Z'],
    ['quads', 'M124,330 C116,354 114,384 116,412 C118,426 122,436 128,440 C136,432 138,414 138,394 C138,372 134,350 128,334 Z'],
    ['quads', 'M144,384 C136,398 132,414 132,428 C134,440 140,444 146,440 C148,426 148,408 146,392 Z'],
    [null, 'M148,340 C140,352 136,366 136,380 C140,376 144,364 148,352 Z'],
    ['calves', 'M108,462 C104,480 104,500 110,518 C116,512 118,496 118,480 C118,470 114,464 108,462 Z'],
    ['calves', 'M120,462 C118,488 120,516 126,542 C128,536 130,514 130,494 C130,478 126,466 120,462 Z'],
    ['calves', 'M144,458 C150,474 150,494 144,512 C140,502 138,488 138,476 C138,466 140,460 144,458 Z']
  ];
  const FRONT_LINES =
    'M148,130 C134,129 116,130 102,130 M146,146 C130,148 112,150 96,150 M146,162 C132,165 116,166 100,162 M146,178 C134,181 120,180 106,172 ' +
    'M108,212 C112,232 116,252 118,272 M128,198 C127,240 128,290 132,320 M112,298 C124,316 136,330 146,340 ' +
    'M126,350 C122,380 122,410 126,436 M108,330 C122,364 136,402 146,440 ' +
    'M126,452 C128,460 130,466 132,472 M124,470 C126,500 128,526 130,548';

  const BACK = [
    ['traps', 'M150,86 C146,90 140,98 134,102 C120,106 104,108 90,111 C104,118 120,130 132,146 C140,160 146,182 150,210 Z'],
    ['delts', 'M100,128 C110,132 122,138 132,150 C126,160 114,160 102,156 C98,148 98,138 100,128 Z'],
    ['lats', 'M98,148 C106,150 116,154 124,160 C116,166 106,164 98,158 Z'],
    ['lats', 'M98,162 C100,188 108,216 120,242 C126,256 134,268 142,274 L146,262 C140,240 136,214 134,190 C132,176 126,166 118,163 C110,160 103,160 98,162 Z'],
    ['lowerback', 'M143,212 C141,240 140,268 141,296 L150,298 L150,212 Z'],
    ['lowerback', 'M138,226 C134,248 132,272 134,294 L139,296 C138,270 139,244 141,222 Z'],
    ['glutes', 'M118,290 C110,296 106,306 106,316 C112,308 122,302 134,298 C128,292 122,290 118,290 Z'],
    ['glutes', 'M150,300 C136,296 118,300 110,314 C104,328 106,346 114,358 C124,368 140,368 150,362 Z'],
    ['hamstrings', 'M108,368 C104,392 106,418 112,442 C116,444 122,440 124,432 C124,410 122,388 120,370 C116,366 112,366 108,368 Z'],
    ['hamstrings', 'M126,370 C126,392 128,416 132,440 C138,442 144,436 146,428 C148,408 148,388 146,370 C140,366 132,366 126,370 Z'],
    ['calves', 'M110,458 C104,476 104,498 110,518 C118,522 124,516 126,504 C128,488 126,470 120,460 C116,456 112,456 110,458 Z'],
    ['calves', 'M128,458 C128,476 130,496 134,516 C142,518 148,510 148,498 C150,482 148,466 140,458 C136,454 130,454 128,458 Z'],
    ['calves', 'M114,520 C116,532 120,544 124,552 L130,552 C128,540 124,528 118,518 Z']
  ];
  const BACK_LINES =
    'M146,108 C134,116 118,120 100,118 M146,128 C136,134 124,138 114,138 M146,160 C142,150 136,140 128,132 ' +
    'M104,140 C112,144 120,148 126,154 ' +
    'M108,176 C114,200 122,226 132,250 M116,168 C122,190 128,214 138,240 M146,226 L146,292 ' +
    'M118,316 C126,330 134,344 142,356 M112,330 C120,342 128,352 136,360 ' +
    'M124,372 L124,432 M118,520 L128,548 M138,516 L134,548 ' +
    'M102,128 C114,124 130,126 138,132 C136,148 130,160 120,166 C110,160 104,146 102,128 Z ' +
    'M112,360 C124,366 138,368 150,364 M114,450 C126,454 138,454 146,450 M132,556 C132,566 130,576 128,584';

  // Each muscle: the coloured shape, then a see-through shading layer on top that makes it look rounded
  // (lighter towards the top, darker at the edges). The shading ignores the mouse so clicks reach the muscle.
  let currentView = 'front';
  const shape = ([key, d]) => key
    ? `<path data-m="${key}" d="${stance(d)}" fill="#13263A" stroke="#2E4A63" stroke-width="0.7"></path>` +
      `<path class="shade" d="${stance(d)}" fill="url(#shade-${currentView})"></path>`
    : `<path d="${stance(d)}" fill="#10202F"></path>`;
  // ----- Muscle fibre lines -----
  // Each muscle gets fine lines running the way its fibres run, clipped to the muscle's shape.
  // A number is the fibre direction in degrees (0 = across, 90 = up and down);
  // [x, y] means the fibres fan out from that point (like the chest towards the armpit).
  const FIBRES = {
    front: { traps: 160, chest: [72, 160], delts: [60, 205], biceps: 106, forearms: 103, obliques: 50,
             abs: 90, quads: 96, calves: 92 },
    back: { traps: 172, delts: [60, 205], lats: 68, triceps: 106, forearms: 103, lowerback: 90,
            glutes: 35, hamstrings: 94, calves: 92 }
  };
  const FIBRE_GAP = 3.2;

  function bbox(d) {
    const nums = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }

  function fibreLines(d, dir) {
    const b = bbox(d);
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    const reach = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) + 4;
    const r1 = (v) => Math.round(v * 10) / 10;
    const out = [];
    if (Array.isArray(dir)) {
      // Fan out from a point
      const [fx, fy] = dir;
      const corners = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]];
      const angs = corners.map(([x, y]) => Math.atan2(y - fy, x - fx));
      let lo = Math.min(...angs), hi = Math.max(...angs);
      if (hi - lo > Math.PI) { const a2 = angs.map((a) => (a < 0 ? a + 2 * Math.PI : a)); lo = Math.min(...a2); hi = Math.max(...a2); }
      const dist = Math.hypot(cx - fx, cy - fy) || 1;
      const step = FIBRE_GAP / dist;
      const far = dist + reach;
      for (let a = lo; a <= hi; a += step) out.push(`M${r1(fx)},${r1(fy)} L${r1(fx + far * Math.cos(a))},${r1(fy + far * Math.sin(a))}`);
    } else {
      const t = (dir * Math.PI) / 180;
      const ux = Math.cos(t), uy = Math.sin(t), nx = -uy, ny = ux;
      const half = reach / 2;
      for (let o = -half; o <= half; o += FIBRE_GAP) {
        const px = cx + nx * o, py = cy + ny * o;
        out.push(`M${r1(px - ux * half)},${r1(py - uy * half)} L${r1(px + ux * half)},${r1(py + uy * half)}`);
      }
    }
    return out.join(' ');
  }

  const both = (inner) => `<g>${inner}</g><g transform="${MIRROR}">${inner}</g>`;

  function svg(view, poseName) {
    currentView = view;
    let clips = '';
    const isFront = view === 'front';
    const pose = POSES[poseName] || POSES.relaxed;
    const grad = isFront ? 'bodyF' : 'bodyB';
    const list = (isFront ? FRONT : BACK).concat(isFront ? pose.front : pose.back);
    const dirs = FIBRES[isFront ? 'front' : 'back'];
    const muscles = list.map((entry, i) => {
      const [key, d] = entry;
      const dir = key && dirs[key];
      if (dir === undefined || dir === false) return shape(entry);
      const id = `clip-${view}-${i}`;
      const shaped = stance(d);
      clips += `<clipPath id="${id}"><path d="${shaped}"></path></clipPath>`;
      return shape(entry) + `<path class="fibres" d="${fibreLines(shaped, dir)}" clip-path="url(#${id})"></path>`;
    }).join('');
    const lines = (isFront ? FRONT_LINES : BACK_LINES) + ' ' + (isFront ? pose.frontLines : pose.backLines);
    const extras = isFront
      ? `<path d="M150,196 L150,328" stroke="rgba(3,8,14,0.8)" stroke-width="1.6"></path>
         <path d="M131,221 L169,221 M130,248 L170,248 M130,275 L170,275" stroke="rgba(3,8,14,0.7)" stroke-width="1.2"></path>`
      : `<path d="M150,88 L150,300" stroke="rgba(3,8,14,0.8)" stroke-width="1.6"></path>
         <path d="M150,300 L150,334" stroke="rgba(3,8,14,0.8)" stroke-width="1.2"></path>`;
    const outlines = isFront
      ? `<path d="M148,108 C132,108 112,108 92,112 M152,108 C168,108 188,108 208,112"></path>
         <path d="M144,104 C146,108 154,108 156,104"></path>
         <circle cx="150" cy="262" r="2"></circle>`
      : `<circle cx="140" cy="296" r="2"></circle><circle cx="160" cy="296" r="2"></circle>`;

    return `<svg class="body-svg" role="img" aria-label="Body model, ${view} view" viewBox="0 0 300 600">
      <defs>${clips}
        <radialGradient id="shade-${view}" cx="0.42" cy="0.3" r="0.78">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.26"></stop>
          <stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.04"></stop>
          <stop offset="0.75" stop-color="#000000" stop-opacity="0.12"></stop>
          <stop offset="1" stop-color="#000000" stop-opacity="0.42"></stop>
        </radialGradient>
        <radialGradient id="${grad}" cx="${isFront ? 0.45 : 0.55}" cy="0.32" r="0.75">
        <stop offset="0" stop-color="#1B3349"></stop><stop offset="1" stop-color="#070F18"></stop></radialGradient></defs>
      <ellipse cx="150" cy="590" rx="80" ry="9" fill="none" stroke="#2A4258" stroke-width="1.2"></ellipse>
      <ellipse cx="150" cy="590" rx="60" ry="6" fill="none" stroke="#1C2B3A" stroke-width="1"></ellipse>
      <g class="body-base" fill="url(#${grad})" stroke="#3E6A8A" stroke-width="1.1" stroke-linejoin="round">
        ${both(`<path d="${stance(pose.outline)}"></path><path d="${stance(TORSO_LEG)}"></path>`)}
        <path d="${HEAD}"></path>
      </g>
      <g stroke-linejoin="round">${both(muscles)}</g>
      <g fill="none" stroke="rgba(3,8,14,0.55)" stroke-width="0.7" stroke-linecap="round" pointer-events="none">
        ${both(`<path d="${stance(lines)}"></path>`)}
        ${extras}
      </g>
      <g fill="none" stroke="#2F4C66" stroke-width="0.9" pointer-events="none">${outlines}</g>
    </svg>`;
  }


  // ----- Front figure (an image, with each muscle traced on top) -----
  // Traced on assets/model/figure-front-2.jpg. Coordinates are in the original 756x1344 image's pixels.
  const PHOTO_FRONT = [["traps","M348,243 C352.2,249.7 356.3,283.8 353,293 C349.7,302.2 338.8,298.0 328,298 C317.2,298.0 298.8,294.3 288,293 C277.2,291.7 262.2,293.8 263,290 C263.8,286.2 282.2,276.2 293,270 C303.8,263.8 318.8,257.5 328,253 C337.2,248.5 343.8,236.3 348,243 Z"],
    ["traps","M410,243 C405.8,249.7 401.7,283.8 405,293 C408.3,302.2 419.2,298.0 430,298 C440.8,298.0 459.2,294.3 470,293 C480.8,291.7 495.8,293.8 495,290 C494.2,286.2 475.8,276.2 465,270 C454.2,263.8 439.2,257.5 430,253 C420.8,248.5 414.2,236.3 410,243 Z"],
    ["delts","M225,295 C235.8,291.3 250.5,292.2 260,293 C269.5,293.8 279.5,293.8 282,300 C284.5,306.2 277.8,320.0 275,330 C272.2,340.0 268.3,350.8 265,360 C261.7,369.2 259.2,376.7 255,385 C250.8,393.3 246.7,404.2 240,410 C233.3,415.8 222.5,420.0 215,420 C207.5,420.0 199.8,415.8 195,410 C190.2,404.2 187.7,395.0 186,385 C184.3,375.0 183.5,361.7 185,350 C186.5,338.3 188.3,324.2 195,315 C201.7,305.8 214.2,298.7 225,295 Z"],
    ["delts","M533,295 C522.2,291.3 507.5,292.2 498,293 C488.5,293.8 478.5,293.8 476,300 C473.5,306.2 480.2,320.0 483,330 C485.8,340.0 489.7,350.8 493,360 C496.3,369.2 498.8,376.7 503,385 C507.2,393.3 511.3,404.2 518,410 C524.7,415.8 535.5,420.0 543,420 C550.5,420.0 558.2,415.8 563,410 C567.8,404.2 570.3,395.0 572,385 C573.7,375.0 574.5,361.7 573,350 C571.5,338.3 569.7,324.2 563,315 C556.3,305.8 543.8,298.7 533,295 Z"],
    ["chest","M285,300 C295.3,297.8 314.7,300.3 330,302 C345.3,303.7 368.8,302.0 377,310 C385.2,318.0 379.0,335.0 379,350 C379.0,365.0 378.2,387.0 377,400 C375.8,413.0 378.2,423.0 372,428 C365.8,433.0 350.3,430.3 340,430 C329.7,429.7 319.2,428.5 310,426 C300.8,423.5 292.5,419.3 285,415 C277.5,410.7 270.0,406.7 265,400 C260.0,393.3 256.2,385.0 255,375 C253.8,365.0 255.8,350.0 258,340 C260.2,330.0 263.5,321.7 268,315 C272.5,308.3 274.7,302.2 285,300 Z"],
    ["chest","M473,300 C462.7,297.8 443.3,300.3 428,302 C412.7,303.7 389.2,302.0 381,310 C372.8,318.0 379.0,335.0 379,350 C379.0,365.0 379.8,387.0 381,400 C382.2,413.0 379.8,423.0 386,428 C392.2,433.0 407.7,430.3 418,430 C428.3,429.7 438.8,428.5 448,426 C457.2,423.5 465.5,419.3 473,415 C480.5,410.7 488.0,406.7 493,400 C498.0,393.3 501.8,385.0 503,375 C504.2,365.0 502.2,350.0 500,340 C497.8,330.0 494.5,321.7 490,315 C485.5,308.3 483.3,302.2 473,300 Z"],
    ["obliques","M258,415 C263.3,412.5 279.0,417.5 288,420 C297.0,422.5 305.0,426.7 312,430 C319.0,433.3 329.0,433.3 330,440 C331.0,446.7 320.7,458.3 318,470 C315.3,481.7 315.0,497.0 314,510 C313.0,523.0 311.3,534.7 312,548 C312.7,561.3 314.3,576.7 318,590 C321.7,603.3 334.0,621.7 334,628 C334.0,634.3 323.7,630.2 318,628 C312.3,625.8 305.0,620.5 300,615 C295.0,609.5 291.0,603.3 288,595 C285.0,586.7 284.0,575.8 282,565 C280.0,554.2 278.3,541.7 276,530 C273.7,518.3 270.3,506.7 268,495 C265.7,483.3 264.0,470.0 262,460 C260.0,450.0 256.7,442.5 256,435 C255.3,427.5 252.7,417.5 258,415 Z"],
    ["obliques","M500,415 C494.7,412.5 479.0,417.5 470,420 C461.0,422.5 453.0,426.7 446,430 C439.0,433.3 429.0,433.3 428,440 C427.0,446.7 437.3,458.3 440,470 C442.7,481.7 443.0,497.0 444,510 C445.0,523.0 446.7,534.7 446,548 C445.3,561.3 443.7,576.7 440,590 C436.3,603.3 424.0,621.7 424,628 C424.0,634.3 434.3,630.2 440,628 C445.7,625.8 453.0,620.5 458,615 C463.0,609.5 467.0,603.3 470,595 C473.0,586.7 474.0,575.8 476,565 C478.0,554.2 479.7,541.7 482,530 C484.3,518.3 487.7,506.7 490,495 C492.3,483.3 494.0,470.0 496,460 C498.0,450.0 501.3,442.5 502,435 C502.7,427.5 505.3,417.5 500,415 Z"],
    ["biceps","M205,422 C209.8,417.8 220.5,415.3 228,415 C235.5,414.7 245.2,415.8 250,420 C254.8,424.2 256.2,431.7 257,440 C257.8,448.3 256.7,460.8 255,470 C253.3,479.2 250.8,488.0 247,495 C243.2,502.0 237.8,508.7 232,512 C226.2,515.3 217.3,517.8 212,515 C206.7,512.2 202.5,503.3 200,495 C197.5,486.7 197.2,474.2 197,465 C196.8,455.8 197.7,447.2 199,440 C200.3,432.8 200.2,426.2 205,422 Z"],
    ["biceps","M553,422 C548.2,417.8 537.5,415.3 530,415 C522.5,414.7 512.8,415.8 508,420 C503.2,424.2 501.8,431.7 501,440 C500.2,448.3 501.3,460.8 503,470 C504.7,479.2 507.2,488.0 511,495 C514.8,502.0 520.2,508.7 526,512 C531.8,515.3 540.7,517.8 546,515 C551.3,512.2 555.5,503.3 558,495 C560.5,486.7 560.8,474.2 561,465 C561.2,455.8 560.3,447.2 559,440 C557.7,432.8 557.8,426.2 553,422 Z"],
    ["triceps","M178,430 C181.8,428.0 192.8,422.2 196,428 C199.2,433.8 196.5,453.0 197,465 C197.5,477.0 199.8,490.8 199,500 C198.2,509.2 195.5,515.8 192,520 C188.5,524.2 181.7,528.3 178,525 C174.3,521.7 171.3,510.0 170,500 C168.7,490.0 169.5,475.0 170,465 C170.5,455.0 171.7,445.8 173,440 C174.3,434.2 174.2,432.0 178,430 Z"],
    ["triceps","M580,430 C576.2,428.0 565.2,422.2 562,428 C558.8,433.8 561.5,453.0 561,465 C560.5,477.0 558.2,490.8 559,500 C559.8,509.2 562.5,515.8 566,520 C569.5,524.2 576.3,528.3 580,525 C583.7,521.7 586.7,510.0 588,500 C589.3,490.0 588.5,475.0 588,465 C587.5,455.0 586.3,445.8 585,440 C583.7,434.2 583.8,432.0 580,430 Z"],
    ["forearms","M165,520 C171.0,517.2 183.3,515.3 190,515 C196.7,514.7 202.5,512.2 205,518 C207.5,523.8 205.3,539.7 205,550 C204.7,560.3 204.7,569.2 203,580 C201.3,590.8 198.0,604.2 195,615 C192.0,625.8 187.8,637.5 185,645 C182.2,652.5 185.5,657.5 178,660 C170.5,662.5 146.8,665.0 140,660 C133.2,655.0 137.0,640.8 137,630 C137.0,619.2 138.3,606.7 140,595 C141.7,583.3 144.7,570.5 147,560 C149.3,549.5 151.0,538.7 154,532 C157.0,525.3 159.0,522.8 165,520 Z"],
    ["forearms","M593,520 C587.0,517.2 574.7,515.3 568,515 C561.3,514.7 555.5,512.2 553,518 C550.5,523.8 552.7,539.7 553,550 C553.3,560.3 553.3,569.2 555,580 C556.7,590.8 560.0,604.2 563,615 C566.0,625.8 570.2,637.5 573,645 C575.8,652.5 572.5,657.5 580,660 C587.5,662.5 611.2,665.0 618,660 C624.8,655.0 621.0,640.8 621,630 C621.0,619.2 619.7,606.7 618,595 C616.3,583.3 613.3,570.5 611,560 C608.7,549.5 607.0,538.7 604,532 C601.0,525.3 599.0,522.8 593,520 Z"],
    ["quads","M262,690 C268.3,676.7 281.2,665.8 290,660 C298.8,654.2 307.5,653.3 315,655 C322.5,656.7 328.8,662.5 335,670 C341.2,677.5 347.8,688.3 352,700 C356.2,711.7 357.8,725.0 360,740 C362.2,755.0 364.7,773.3 365,790 C365.3,806.7 364.2,825.0 362,840 C359.8,855.0 356.0,869.2 352,880 C348.0,890.8 345.0,899.7 338,905 C331.0,910.3 318.8,912.0 310,912 C301.2,912.0 292.5,909.5 285,905 C277.5,900.5 270.0,895.0 265,885 C260.0,875.0 257.3,860.8 255,845 C252.7,829.2 251.5,807.5 251,790 C250.5,772.5 250.2,756.7 252,740 C253.8,723.3 255.7,703.3 262,690 Z"],
    ["quads","M496,690 C489.7,676.7 476.8,665.8 468,660 C459.2,654.2 450.5,653.3 443,655 C435.5,656.7 429.2,662.5 423,670 C416.8,677.5 410.2,688.3 406,700 C401.8,711.7 400.2,725.0 398,740 C395.8,755.0 393.3,773.3 393,790 C392.7,806.7 393.8,825.0 396,840 C398.2,855.0 402.0,869.2 406,880 C410.0,890.8 413.0,899.7 420,905 C427.0,910.3 439.2,912.0 448,912 C456.8,912.0 465.5,909.5 473,905 C480.5,900.5 488.0,895.0 493,885 C498.0,875.0 500.7,860.8 503,845 C505.3,829.2 506.5,807.5 507,790 C507.5,772.5 507.8,756.7 506,740 C504.2,723.3 502.3,703.3 496,690 Z"],
    ["abs","M330,438 C340.2,431.8 362.7,433.0 379,433 C395.3,433.0 417.8,431.8 428,438 C438.2,444.2 437.3,458.0 440,470 C442.7,482.0 443.0,497.0 444,510 C445.0,523.0 446.7,534.7 446,548 C445.3,561.3 443.7,576.7 440,590 C436.3,603.3 430.7,619.3 424,628 C417.3,636.7 407.5,639.3 400,642 C392.5,644.7 386.0,644.0 379,644 C372.0,644.0 365.5,644.7 358,642 C350.5,639.3 340.7,636.7 334,628 C327.3,619.3 321.7,603.3 318,590 C314.3,576.7 312.7,561.3 312,548 C311.3,534.7 313.0,523.0 314,510 C315.0,497.0 315.3,482.0 318,470 C320.7,458.0 319.8,444.2 330,438 Z"],
    ["calves","M252,960 C255.3,960.8 263.0,966.7 266,975 C269.0,983.3 269.7,997.5 270,1010 C270.3,1022.5 269.3,1037.5 268,1050 C266.7,1062.5 264.7,1076.7 262,1085 C259.3,1093.3 255.0,1101.7 252,1100 C249.0,1098.3 245.8,1085.8 244,1075 C242.2,1064.2 241.3,1048.3 241,1035 C240.7,1021.7 241.2,1005.8 242,995 C242.8,984.2 244.3,975.8 246,970 C247.7,964.2 248.7,959.2 252,960 Z"],
    ["calves","M305,955 C309.0,955.0 317.8,958.3 322,965 C326.2,971.7 329.0,983.3 330,995 C331.0,1006.7 330.0,1022.5 328,1035 C326.0,1047.5 321.8,1060.8 318,1070 C314.2,1079.2 308.7,1091.7 305,1090 C301.3,1088.3 298.0,1071.7 296,1060 C294.0,1048.3 293.3,1032.5 293,1020 C292.7,1007.5 293.2,994.2 294,985 C294.8,975.8 296.2,970.0 298,965 C299.8,960.0 301.0,955.0 305,955 Z"],
    ["calves","M506,960 C502.7,960.8 495.0,966.7 492,975 C489.0,983.3 488.3,997.5 488,1010 C487.7,1022.5 488.7,1037.5 490,1050 C491.3,1062.5 493.3,1076.7 496,1085 C498.7,1093.3 503.0,1101.7 506,1100 C509.0,1098.3 512.2,1085.8 514,1075 C515.8,1064.2 516.7,1048.3 517,1035 C517.3,1021.7 516.8,1005.8 516,995 C515.2,984.2 513.7,975.8 512,970 C510.3,964.2 509.3,959.2 506,960 Z"],
    ["calves","M453,955 C449.0,955.0 440.2,958.3 436,965 C431.8,971.7 429.0,983.3 428,995 C427.0,1006.7 428.0,1022.5 430,1035 C432.0,1047.5 436.2,1060.8 440,1070 C443.8,1079.2 449.3,1091.7 453,1090 C456.7,1088.3 460.0,1071.7 462,1060 C464.0,1048.3 464.7,1032.5 465,1020 C465.3,1007.5 464.8,994.2 464,985 C463.2,975.8 461.8,970.0 460,965 C458.2,960.0 457.0,955.0 453,955 Z"]];

  // Pose clips (short videos that start and end on the standing pose). They play once, then fade back to the still image.
  // WebM (VP9) for Android/Chrome, MP4 as a fallback for browsers that can't play WebM.
  const POSE_CLIPS = { biceps: 'assets/model/pose-biceps', chest: 'assets/model/pose-chest' };
  const IMG_W = 756, IMG_H = 1344;
  const VIEW = '60 60 640 1284';   // the part of the image shown (the figure and its floor ring)

  function photoFront() {
    const muscles = PHOTO_FRONT.map(([key, d]) => `<path class="pm" data-m="${key}" d="${d}" fill="#13263A" stroke="#2E4A63" stroke-width="0.7"></path>`).join('');
    // The picture's dark background fades out at the edges and blends into the page.
    return `<svg class="body-svg photo" role="img" aria-label="Body model, front view" viewBox="${VIEW}">
      <defs>
        <linearGradient id="pf-fade-x" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000"></stop><stop offset="0.16" stop-color="#fff"></stop><stop offset="0.84" stop-color="#fff"></stop><stop offset="1" stop-color="#000"></stop></linearGradient>
        <linearGradient id="pf-fade-y" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000"></stop><stop offset="0.06" stop-color="#fff"></stop><stop offset="0.95" stop-color="#fff"></stop><stop offset="1" stop-color="#000"></stop></linearGradient>
        <mask id="pf-mask-x" maskUnits="userSpaceOnUse" x="60" y="60" width="640" height="1284"><rect x="60" y="60" width="640" height="1284" fill="url(#pf-fade-x)"></rect></mask>
        <mask id="pf-mask-y" maskUnits="userSpaceOnUse" x="60" y="60" width="640" height="1284"><rect x="60" y="60" width="640" height="1284" fill="url(#pf-fade-y)"></rect></mask>
      </defs>
      <g mask="url(#pf-mask-y)"><g mask="url(#pf-mask-x)">
        <image class="pf-img" href="assets/model/figure-front-2.jpg" x="0" y="0" width="${IMG_W}" height="${IMG_H}" preserveAspectRatio="none"></image>
        <foreignObject class="pf-fo" x="0" y="0" width="${IMG_W}" height="${IMG_H}"><video xmlns="http://www.w3.org/1999/xhtml" class="pf-vid" muted="" playsinline="" preload="none" disablepictureinpicture=""></video></foreignObject>
      </g></g>
      <g class="pm-layer">${muscles}</g>
    </svg>`;
  }

  // Play a pose clip on the front figure. `pose` is 'biceps', 'chest' or null; `key` says what's being shown,
  // so the same selection doesn't replay every time the page redraws.
  let poseKey = null, poseTimer = null;
  function pose(name, key) {
    const k = name ? name + '|' + key : null;
    if (k === poseKey) return;
    poseKey = k;
    clearTimeout(poseTimer);
    if (!name || !POSE_CLIPS[name]) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Wait a moment so quickly moving the mouse over a list doesn't start a clip for every row.
    poseTimer = setTimeout(() => playClip(name), 250);
  }
  function playClip(name) {
    const svg = document.querySelector('#wo-fig-front .body-svg.photo');
    const vid = svg && svg.querySelector('.pf-vid');
    if (!vid || document.visibilityState !== 'visible') return;
    const src = POSE_CLIPS[name] + (vid.canPlayType('video/webm; codecs="vp9"') ? '.webm' : '.mp4');
    if (vid.dataset.clip !== name) { vid.dataset.clip = name; vid.src = src; }
    const done = () => { svg.classList.remove('posing'); };
    vid.onended = done;
    vid.onerror = done;
    vid.onplaying = () => svg.classList.add('posing');
    try { vid.currentTime = 0; } catch (e) { /* not loaded yet */ }
    const p = vid.play();
    if (p && p.catch) p.catch(done);
  }

  return { svg, photoFront, pose, poses: Object.keys(POSES) };
})();
