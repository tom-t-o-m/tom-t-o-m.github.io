// The "Food eaten" box drawn as a WW2-style ration book page.
// The title printing, card texture and printed lines are all lifted from a photo of a
// real 1950 ration book (images in the assets folder).
const RationBook = (() => {
  function html(d) {
    return `<div style="filter: drop-shadow(0 2px 1px rgba(0,0,0,0.5)) drop-shadow(0 18px 28px rgba(0,0,0,0.6))">
<section class="rb-page" aria-labelledby="rb-h" style="position: relative; isolation: isolate; color: #3A2E18; padding: 34px 38px 38px; display: flex; flex-direction: column; gap: 22px; text-shadow: 0 0 0.7px rgba(40,28,10,0.55); font-family: 'Special Elite Offline', 'Special Elite', 'Courier New', monospace">
<div aria-hidden="true" style="position: absolute; inset: 0; z-index: -1; pointer-events: none">
<div class="rb-edge-frame" style="position: absolute; inset: 0; z-index: 5"></div>
<div class="rb-card rb-shape" style="position: absolute; inset: 0; background-color: #B48F63">
<div class="rb-spine"></div>
<div aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none; z-index: 3; mix-blend-mode: multiply">
</div>

<div class="rb-fold" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none; z-index: 4; opacity: 1; background: linear-gradient(90deg, rgba(70,50,20,0.16) 0%, rgba(70,50,20,0.04) 6%, rgba(255,248,225,0.10) 20%, rgba(255,248,225,0.14) 30%, rgba(70,50,20,0) 38%, rgba(70,50,20,0.05) 43%, rgba(70,50,20,0.16) 47%, rgba(55,38,14,0.34) 49.3%, rgba(40,27,10,0.5) 49.8%, rgba(255,250,232,0.45) 50.15%, rgba(255,250,232,0.12) 50.8%, rgba(70,50,20,0.10) 52%, rgba(70,50,20,0.04) 56%, rgba(255,248,225,0.12) 68%, rgba(255,248,225,0.08) 80%, rgba(70,50,20,0.05) 94%, rgba(70,50,20,0.18) 100%)"></div>
<div class="rb-fold" aria-hidden="true" style="position: absolute; top: 4px; bottom: 4px; left: calc(50% - 3px); width: 6px; pointer-events: none; z-index: 4; opacity: 1; background: radial-gradient(ellipse 1.6px 2.6px at 50% 50%, rgba(30,20,8,0.75) 0 70%, transparent 100%) 0 24px / 6px 58px repeat-y"></div>
<div class="rb-fold" aria-hidden="true" style="position: absolute; top: 4px; bottom: 4px; left: calc(50% - 1px); width: 2px; pointer-events: none; z-index: 4; opacity: 1; background: linear-gradient(180deg, transparent 0 30px, rgba(150,140,120,0.55) 30px 52px, transparent 52px) 0 0 / 2px 58px repeat-y"></div>
</div>
</div>
<svg aria-hidden="true" width="0" height="0" style="position: absolute">
<defs>
<filter id="rb-ink" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="warp"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="warp" scale="3" xChannelSelector="R" yChannelSelector="G" result="wobbly"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="8" result="speck"></feTurbulence><feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.9" result="patchy"></feColorMatrix><feComposite in="wobbly" in2="patchy" operator="in"></feComposite></filter>
<filter id="rb-tex" x="-2%" y="-5%" width="104%" height="110%"><feGaussianBlur in="SourceGraphic" stdDeviation="0.3" result="ink"></feGaussianBlur><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.80  0 0 0 0 0.66  0 0 0 0 0.50  0 0 0 3.2 -2.2" result="fib"></feColorMatrix><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="7" result="m"></feTurbulence><feColorMatrix in="m" type="matrix" values="0 0 0 0 0.75  0 0 0 0 0.62  0 0 0 0 0.48  0 0 0 0.22 -0.09" result="mot"></feColorMatrix><feMerge result="light"><feMergeNode in="mot"></feMergeNode><feMergeNode in="fib"></feMergeNode></feMerge><feComposite in="light" in2="ink" operator="in" result="lightIn"></feComposite><feMerge><feMergeNode in="ink"></feMergeNode><feMergeNode in="lightIn"></feMergeNode></feMerge></filter>
<filter id="rb-edge" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="31" result="w1"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="w1" scale="2.5" xChannelSelector="R" yChannelSelector="G" result="d1"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="44" result="w2"></feTurbulence><feDisplacementMap in="d1" in2="w2" scale="0.9" xChannelSelector="R" yChannelSelector="G" result="d2"></feDisplacementMap><feGaussianBlur in="d2" stdDeviation="0.3"></feGaussianBlur></filter>
<filter id="rb-press-title" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="bleed"></feGaussianBlur><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="21" result="rough"></feTurbulence><feDisplacementMap in="bleed" in2="rough" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="edges"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="2" result="mt"></feTurbulence><feColorMatrix in="mt" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.36 0.71" result="mottle"></feColorMatrix><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="5" result="sp"></feTurbulence><feColorMatrix in="sp" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -20 16" result="specks"></feColorMatrix><feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="2" seed="9" result="ch"></feTurbulence><feColorMatrix in="ch" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -20 16.4" result="chips"></feColorMatrix><feComposite in="specks" in2="chips" operator="in" result="holes"></feComposite><feComposite in="mottle" in2="holes" operator="in" result="mask"></feComposite><feComposite in="edges" in2="mask" operator="in"></feComposite></filter>
<filter id="rb-press" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="bleed"></feGaussianBlur><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="21" result="rough"></feTurbulence><feDisplacementMap in="bleed" in2="rough" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="edges"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves="3" seed="5" result="wear"></feTurbulence><feColorMatrix in="wear" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.65" result="worn"></feColorMatrix><feComposite in="edges" in2="worn" operator="in"></feComposite></filter>
</defs>
</svg>


<div class="rb-head" style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px 32px; position: relative; padding-bottom: 23px">
<div aria-hidden="true" class="rule-dbl-a" style="position: absolute; left: 0; right: 0; bottom: 0; height: 14px"></div>
<div class="rb-titles" style="display: flex; flex-direction: column; gap: 4px">
<div class="rb-title-imgs" style="display: flex; flex-direction: column; align-items: center; gap: 0">
<img src="assets/print-ministry.png" alt="Ministry of Food" width="403" height="71" style="display: block; height: 58px; width: auto">
<h2 id="rb-h" style="margin: -8px 0 0; line-height: 0"><span class="sr-only">Food eaten</span><img src="assets/print-ration-book.png" alt="Ration Book" width="607" height="111" style="display: block; height: 90px; width: auto"></h2>
</div>
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 24px; font-family: 'Cabin Offline', Cabin, 'Gill Sans', sans-serif; font-weight: 700; color: #2B2620; filter: url(#rb-press-title)"><span style="font-size: 17px; letter-spacing: 0.04em">(FOOD EATEN)</span><span style="font-size: 18px; letter-spacing: 0.02em">${d.year}</span></div>
</div>
<div class="rb-fields" style="display: grid; grid-template-columns: auto auto; gap: 6px 14px; font-size: 14px; align-items: baseline">
<span style="font-family: 'Cabin Offline', Cabin, 'Gill Sans', sans-serif; font-style: italic; font-size: 16px; color: #2B2620; filter: url(#rb-press)">Date</span><span style="border-bottom: 1.5px dotted rgba(43,38,32,0.7); min-width: 190px">${d.dateText}</span>
<span style="font-family: 'Cabin Offline', Cabin, 'Gill Sans', sans-serif; font-style: italic; font-size: 16px; color: #2B2620; filter: url(#rb-press)">Serial No.</span><span style="border-bottom: 1.5px dotted rgba(43,38,32,0.7)">${d.serial}</span>
<span style="font-family: 'Cabin Offline', Cabin, 'Gill Sans', sans-serif; font-style: italic; font-size: 16px; color: #2B2620; filter: url(#rb-press)">Allowance <span style="font-size: 12px">(per day)</span></span><span style="border-bottom: 1.5px dotted rgba(43,38,32,0.7)">${d.allowance} kcal</span>
</div>
${d.over ? `<div class="rb-bigstamp ${d.stampNew ? 'rb-stamp-in' : ''}" aria-label="${d.total} kcal used today, over the allowance" role="img" style="--tilt: -12deg; width: 132px; height: 132px; border-radius: 50%; border: 5px double #A3282B; color: #A3282B; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: rotate(var(--tilt)); opacity: 0.95; filter: url(#rb-ink)">
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 11px; font-weight: 600; letter-spacing: 0.16em">ALLOWANCE</span>
<span style="position: relative; font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 34px; font-weight: 600; line-height: 1.1">${d.total}<span aria-hidden="true" style="position: absolute; left: -10px; right: -10px; top: 50%; height: 3px; background: #A3282B; transform: rotate(-10deg)"></span></span>
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 11px; font-weight: 600; letter-spacing: 0.16em">EXCEEDED</span>
</div>` : `<div class="rb-bigstamp ${d.stampNew ? 'rb-stamp-in' : ''}" aria-label="${d.total} kcal used today" role="img" style="--tilt: -12deg; width: 128px; height: 128px; border-radius: 50%; border: 3px solid #A3282B; color: #A3282B; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: rotate(var(--tilt)); opacity: 0.9; filter: url(#rb-ink); outline: 1px solid #A3282B; outline-offset: -8px">
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 11px; letter-spacing: 0.2em">USED TODAY</span>
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 34px; font-weight: 600; line-height: 1.1">${d.total}</span>
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 11px; letter-spacing: 0.2em">KCAL</span>
</div>`}
</div>

<div class="rb-body" style="display: flex; gap: 22px; align-items: stretch">
<div class="rb-meals rule-r" style="--o: -1430px; flex: 0 0 160px; display: flex; flex-direction: column; gap: 26px; padding: 10px 22px 0 0">
${d.meals.map((m) => `
<div class="rb-meal" style="display: flex; flex-direction: column; gap: 8px">
<span style="font-family: 'Oswald Offline', 'Oswald', sans-serif; font-size: 22px; font-weight: 600; letter-spacing: 0.14em; color: ${m.stampColour}; border: 2px solid ${m.stampColour}; padding: 2px 10px; align-self: flex-start; transform: rotate(${m.tilt}); opacity: 0.88; filter: url(#rb-ink)">${m.name}</span>
<span style="font-family: 'Rock Salt Offline', 'Rock Salt', cursive; text-transform: uppercase; letter-spacing: 0.04em; font-size: 12px; line-height: 1.45; color: #26304A; text-shadow: 0 0 0.6px rgba(30,38,70,0.6); transform: rotate(-1deg); transform-origin: left center">${m.total}</span>
</div>
`).join('')}
</div>
<div class="rb-coupons" style="flex: 1 1 auto; min-width: 0; height: 560px; overflow-y: auto; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0; padding: 2px">
${d.coupons.map((c) => `
<div class="rb-coupon${c.isNew ? ' rb-stamp-in' : ''}${c.editing ? ' editing' : ''}" ${c.editing ? '' : `data-act="edit-entry" data-id="${c.id}" title="Click to change the weight or meal"`} style="--tilt: ${c.tilt}; position: relative; width: 210px; box-sizing: border-box; padding: 10px 12px 12px; border: 2px dotted rgba(43,34,20,0.78); margin: 0 -2px -2px 0; display: flex; flex-direction: column; gap: 6px; background: transparent; transform: rotate(var(--tilt))">
<div style="display: flex; justify-content: space-between; align-items: center; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 10px; letter-spacing: 0.1em; white-space: nowrap">
<span>COUPON ${c.no} · <span style="color: ${c.mealColour}">${c.meal}</span></span>
<button type="button" data-act="remove" data-id="${c.id}" aria-label="Remove ${c.name}" style="width: 32px; height: 28px; margin: -6px -8px -6px 0; border: none; background: none; color: #3A2E18; font-family: 'Special Elite Offline', 'Special Elite', monospace; font-size: 16px; cursor: pointer">×</button>
</div>
<span style="font-family: 'Rock Salt Offline', 'Rock Salt', cursive; text-transform: uppercase; letter-spacing: 0.04em; font-size: 12px; line-height: 1.45; min-height: 44px; color: #26304A; text-shadow: 0 0 0.6px rgba(30,38,70,0.6); transform: rotate(-1deg); transform-origin: left center">${c.name}</span>${c.editing ? `
<div class="rb-editor">
<label class="rb-ed-row">Weight <input type="text" inputmode="decimal" id="rb-ed-grams" value="${c.rawGrams}" data-id="${c.id}" aria-label="Weight in grams for ${c.name}"> g</label>
<label class="rb-ed-row">Meal <select id="rb-ed-meal" aria-label="Meal for ${c.name}">${c.mealOptions}</select></label>
<div class="rb-ed-actions"><button type="button" data-act="save-entry" data-id="${c.id}">Save</button><button type="button" data-act="cancel-entry">Cancel</button></div>
</div>
` : `
<div style="display: flex; align-items: baseline; gap: 8px; border-top: 1px solid rgba(58,46,24,0.3); padding-top: 6px">
<span style="font-family: 'Stardos Stencil Offline', 'Stardos Stencil', 'Oswald Offline', 'Oswald Offline', 'Oswald', sans-serif; font-size: 32px; font-weight: 700; line-height: 1; letter-spacing: 0.02em; color: #15100A; text-shadow: 0 0 0.8px rgba(15,10,5,0.7); filter: url(#rb-press-title)">${c.kcal}</span><span style="font-size: 12px">kcal</span>
<span style="margin-left: auto; font-size: 13px">${c.grams}</span>
</div>
<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; font-size: 12px; text-align: center">
<span style="border: 1px solid rgba(58,46,24,0.4); padding: 3px 0; outline: ${c.pMark}; outline-offset: 1px">P ${c.p}</span>
<span style="border: 1px solid rgba(58,46,24,0.4); padding: 3px 0; outline: ${c.cMark}; outline-offset: 1px">C ${c.c}</span>
<span style="border: 1px solid rgba(58,46,24,0.4); padding: 3px 0; outline: ${c.fMark}; outline-offset: 1px">F ${c.f}</span>
</div>
`}</div>
`).join('')}
</div>
</div>

<div class="rb-foot" style="display: flex; flex-wrap: wrap; gap: 16px 28px; align-items: flex-end; justify-content: space-between; position: relative; padding-top: 23px">
<div aria-hidden="true" class="rule-dbl-b" style="position: absolute; left: 0; right: 0; top: 0; height: 14px"></div>
<div style="position: relative">
<div class="rb-ledger" style="display: grid; grid-template-columns: repeat(4, minmax(110px, auto)); border: 1.5px solid transparent">
<span style="padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">KCAL</span>
<span style="padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">PROTEIN</span>
<span style="padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">CARBS</span>
<span style="padding: 6px 12px; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">FAT</span>
<span style="padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.kcal}</span>
<span style="padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.protein}</span>
<span style="padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.carbs}</span>
<span style="padding: 8px 12px; font-size: 16px">${d.l.fat}</span>
</div>
<div aria-hidden="true" class="rb-ledger rule-box" style="position: absolute; inset: 0; color: transparent; text-shadow: none; display: grid; grid-template-columns: repeat(4, minmax(110px, auto)); border: 1.5px solid transparent">
<span class="rule-rb" style="--o: -40px; --p: -817px; padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">KCAL</span>
<span class="rule-rb" style="--o: -410px; --p: -1187px; padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">PROTEIN</span>
<span class="rule-rb" style="--o: -820px; --p: -1597px; padding: 6px 12px; border-right: 1px solid transparent; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">CARBS</span>
<span class="rule-b" style="--o: -1230px; --p: -2007px; padding: 6px 12px; border-bottom: 1px solid transparent; font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.18em">FAT</span>
<span class="rule-r" style="--o: -1640px; --p: -2417px; padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.kcal}</span>
<span class="rule-r" style="--o: -2050px; --p: -2827px; padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.protein}</span>
<span class="rule-r" style="--o: -260px; --p: -1037px; padding: 8px 12px; border-right: 1px solid transparent; font-size: 16px">${d.l.carbs}</span>
<span style="padding: 8px 12px; font-size: 16px">${d.l.fat}</span>
</div>
</div>
<div class="rb-foot-notes" style="display: flex; flex-direction: column; align-items: flex-end; gap: 14px">
<div style="display: flex; flex-direction: column; gap: 6px; font-size: 12px">
<span><span aria-hidden="true" style="display: inline-block; width: 22px; height: 12px; outline: 2px solid #2F6B3A; outline-offset: 1px; margin-right: 8px; vertical-align: middle"></span>Most protein today</span>
<span><span aria-hidden="true" style="display: inline-block; width: 22px; height: 12px; outline: 2px solid #A3282B; outline-offset: 1px; margin-right: 8px; vertical-align: middle"></span>Most carbs / fat today</span>
</div>
<span style="font-family: 'Old Standard TT Offline', 'Old Standard TT', serif; font-size: 11px; letter-spacing: 0.22em; opacity: 0.75">DO NOT DESTROY THIS PAGE · KEEP IT SAFE</span>
</div>
</div>

</section>
</div>`;
  }
  // Turn the page when moving to another day: a sheet of the card lifts off one half of the
  // book and sweeps over the spine, revealing the new day underneath.
  function turnPage(box, dir) {
    const book = box && box.querySelector('section');
    if (!book || (window.matchMedia && (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 700px)').matches))) return;
    const sheet = document.createElement('div');
    sheet.className = 'rb-turn rb-turn-' + dir + ' rb-card';
    sheet.setAttribute('aria-hidden', 'true');
    book.appendChild(sheet);
    sheet.addEventListener('animationend', () => sheet.remove());
    setTimeout(() => sheet.remove(), 1200);
  }

  return { html, turnPage };
})();
