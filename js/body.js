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

  return { svg, poses: Object.keys(POSES) };
})();
