export function drawToolModel(g, tool, r, active = false, time = 0, preview = false) {
    if(preview&&tool==='product'){
      // The HUD shows the chemical canister itself, centred; the held sprayer stays unchanged.
      g.fillStyle(0x05080a,.32).fillRoundedRect(-14,-23,31,44,6);
      g.fillGradientStyle(0x4d2578,0x733ba0,0x542a80,0x3a1e64,1).fillRoundedRect(-16,-26,32,44,5);
      g.lineStyle(1,0xd1a9f2,.8).strokeRoundedRect(-16,-26,32,44,5);
      g.fillStyle(0xd9c0f0).fillRoundedRect(-9,-33,18,8,2);
      g.fillStyle(0x242032).fillRoundedRect(-7,-37,14,5,1);
      g.fillStyle(0xe5d8ec).fillRoundedRect(-12,-12,24,18,2);
      g.fillStyle(0x8b52ae).fillCircle(0,-3,5);
      g.fillStyle(0x413047,.75).fillRect(-9,10,18,2);
      g.fillStyle(0xd9b7ef,.75).fillCircle(-17,-34,2);
      g.fillStyle(0xf1dffd,.65).fillCircle(19,-29,1.5);
      // Used: torn label corner, a dried drip, scuffs, crust on the cap.
      g.fillStyle(0x6a3a92).fillTriangle(12,-12,12,-5,5,-12);
      g.fillStyle(0xc9b9d4,.8).fillTriangle(12,-5,5,-12,9,-6);
      g.fillStyle(0x3a1d52,.7).fillRect(-14,-24,2,30);g.fillCircle(-13,6,1.6);
      scuffs(g,[[-12,12,-4,14],[2,-20,9,-22],[-15,-6,-11,-1]],0xd1a9f2,.35);
      g.fillStyle(0xeee6d6,.85).fillCircle(-4,-33,1.2).fillCircle(3,-32,1).fillCircle(6,-34,.8);
      return;
    }
    if(tool==='product'){
      // Applicator is close to its actual contact point, with its nozzle aimed
      // at the origin. Keep the target fixed through rotation and idle jitter.
      drawProductTarget(g,r,active);
      const y=-r*.45-30;
      g.fillStyle(0x02070a,.28).fillRoundedRect(8,y+3,31,43,7);
      g.fillGradientStyle(0x70418f,0xa17bb1,0x47265f,0x3b244e,1).fillRoundedRect(6,y,29,40,6);
      g.lineStyle(1,0xd2b6d9,.55).strokeRoundedRect(6,y,29,40,6);
      g.fillStyle(0xcfcac0).fillRoundedRect(10,y+10,21,18,2);
      g.fillStyle(0x765592).fillRect(10,y+10,21,3);
      g.fillStyle(0x674080).fillCircle(20,y+21,4);
      g.lineStyle(1,0x42424c,.6).lineBetween(14,y+26,27,y+26);
      g.fillStyle(0x2b3037).fillRoundedRect(13,y-7,14,9,3);
      g.fillGradientStyle(0x788c91,0x586871,0x2b3a45,0x34414b,1).fillRoundedRect(-2,y-11,28,8,2);
      g.fillStyle(0xa2beb6).fillRoundedRect(-4,y-8,7,6,2);
      g.fillStyle(0x172b33).fillRoundedRect(-3,y-3,5,3,1);
      g.lineStyle(3,0x3b5059).lineBetween(11,y-3,9,y+5);
      g.lineStyle(1,0xe6d9ee,.55).lineBetween(9,y+3,9,y+34);
      g.lineStyle(1,0x171324,.45).lineBetween(32,y+5,32,y+32);
      // Used: a dried product run and tape holding the nozzle head together.
      g.fillStyle(0x3a2150,.6).fillRect(28,y+12,2,22).fillCircle(29,y+34,1.5);
      tapeBand(g,-2,y-11,6,8);
      if(active){
        const start=y-2;
        g.fillStyle(0x9f73d4,.1).fillTriangle(0,start,-r*.72,0,r*.72,0);
        for(let n=0;n<14;n++){
          const phase=(time*.0025+n*.137)%1,spread=Math.sin(n*23.1)*r*.68;
          g.fillStyle(n%3?0xba90e4:0xe1c9ee,.35+Math.sin(phase*Math.PI)*.3);
          g.fillEllipse(spread*phase,start*(1-phase),1.4+phase*1.4,2+phase*2);
        }
        g.fillStyle(0xc498e9,.12).fillEllipse(0,0,r*1.65,r*.48);
      }
      return;
    }
    if (tool === 'rotary') { drawRotary(g, r, active, time, preview); return; }
    // Surface stays at the exact pointer: only the handle receives subtle vibration.
    if(active&&!preview&&(tool==='brush'||tool==='squeegee'||tool==='vacuum')){
      g.fillStyle(0x102f24,.13).fillEllipse(0,3,r*2.15,r*.9);
      if(tool==='brush'){
        g.lineStyle(1,0xece4c4,.35);
        for(let n=0;n<7;n++){
          const xx=(n/6-.5)*r*1.8,shift=Math.sin(time*.027+n)*1.2;
          g.lineBetween(xx+shift,r*.42,xx-shift,r*.67);
        }
      }
    }
    if (tool === 'squeegee') {
      g.fillStyle(0x000000, 0.25).fillRoundedRect(-r + 3, -5, r * 2, 14, 3);
      g.lineStyle(7, 0x203a34).lineBetween(0, -8, 0, -66);
      g.lineStyle(2, 0x99aaa0).lineBetween(-2, -10, -2, -64);
      g.fillStyle(0xb9c6bd).fillRoundedRect(-r, -7, r * 2, 9, 3);
      g.fillStyle(0x101d19).fillRect(-r, 1, r * 2, 4);
      g.lineStyle(1, 0xf0f2e4, 0.7).lineBetween(-r + 3, -6, r - 3, -6);
      // Used: nicked rubber, rust blooms on the channel, a taped handle.
      for (const k of [-.62, .18, .71]) g.fillStyle(0x6b6a5c, .9).fillRect(r * k, 2, 2.4, 3);
      rust(g, [[-r * .8, -4, 2.2], [r * .45, -3, 1.6], [r * .52, -5, 1.1], [-r * .1, -2, 1.3]]);
      tapeBand(g, -4, -46, 8, 9);
      scuffs(g, [[-1, -20, 1, -30]], 0xffffff, .25);
    } else if (tool === 'brush' || tool === 'vacuum') {
      g.fillStyle(0x000000, 0.25).fillRoundedRect(-r + 3, -r * 0.45 + 4, r * 2, r * 0.9, 6);
      g.fillStyle(tool === 'brush' ? 0xc1b087 : 0x9eaaa1).fillRoundedRect(-r, -r * 0.45, r * 2, r * 0.9, 6);
      g.fillStyle(tool === 'brush' ? 0x955e3c : 0x283c35).fillRoundedRect(-r + 3, -r * 0.4, r * 2 - 6, r * 0.65, 4);
      if (tool === 'brush') {
        g.lineStyle(2, 0xdbc799, 0.8);
        for (let xx = -r + 3, n = 0; xx < r; xx += 4, n++) {
          if (n % 7 === 3) continue;                                     // tuft missing
          const splay = (n % 5 - 2) * .6;
          g.lineBetween(xx, r * 0.22, xx + 1 + splay, r * (0.5 + (n % 3) * .04));
        }
        scuffs(g, [[-r * .7, -r * .35, -r * .3, -r * .38], [r * .2, -r * .3, r * .6, -r * .27]], 0x3d2414, .6);
      } else {
        g.fillStyle(0xbedad7, 0.7).fillRect(-r + 4, 0, r * 2 - 8, r * 0.3);
        g.lineStyle(2, 0x162b26).lineBetween(-r, r * 0.4, r, r * 0.4);
        // Used: chipped paint, a dent, silver tape over a crack, grime on the lip.
        for (const [cx, cy, cr] of [[-r * .82, -r * .32, 2.2], [r * .7, -r * .36, 1.6], [r * .86, r * .2, 2], [-r * .4, r * .38, 1.4]]) {
          g.fillStyle(0x4c524e, .95).fillCircle(cx, cy, cr); g.fillStyle(0xc7ccc6, .6).fillCircle(cx - .5, cy - .6, cr * .45);
        }
        g.lineStyle(1, 0x5f6a63, .7).strokeEllipse(r * .35, -r * .3, r * .5, r * .16);
        g.fillStyle(0xa9aca6, .95).fillRect(-r * .95, -r * .45, r * .42, r * .32);
        g.lineStyle(1, 0x6d706b, .9).lineBetween(-r * .95, -r * .3, -r * .53, -r * .3);
        g.lineStyle(1, 0xdfe1dc, .6).lineBetween(-r * .95, -r * .44, -r * .53, -r * .44);
        g.fillStyle(0x3b2f22, .45).fillRect(-r + 3, r * .34, r * 2 - 6, 2);
        if (active) {
          for (let n = 0; n < 9; n++) {
            const phase = (time * 0.003 + n / 9) % 1;
            g.lineStyle(1, 0xedf8f3, Math.sin(phase * Math.PI) * 0.65);
            const xx = -r * 0.8 + n / 8 * r * 1.6;
            g.lineBetween(xx, r * (0.45 - phase * 0.35), xx, r * (0.36 - phase * 0.35));
          }
        }
      }
      g.fillStyle(0x233c33).fillRoundedRect(-5, -r * 0.4 - 33, 10, 38, 4);
      tapeBand(g, -5, -r * 0.4 - 22, 10, 7);
      scuffs(g, [[-3, -r * .4 - 30, -2, -r * .4 - 24]], 0x8fa79c, .5);
    } else {
      if (active) {
        g.fillStyle(tool === 'hose' ? 0xc5e7e4 : 0xb475ee, tool === 'hose' ? 0.16 : 0.24);
        g.fillTriangle(-3, -r * 1.8, -r * 0.8, 0, r * 0.8, 0);
        for (let k = 0; k < 17; k++) {
          const phase = (time * 0.002 + k * 0.137) % 1;
          const lateral = Math.sin(k * 23.1) * r;
          g.lineStyle(tool === 'hose' ? 1.2 : 1.1, tool === 'hose' ? 0xe1f6f0 : 0xc691ff, 0.65);
          g.lineBetween(lateral * phase, -r * 1.7 * (1 - phase),
            lateral * Math.min(1, phase + 0.12), -r * 1.7 * (1 - phase - 0.12));
        }
        g.lineStyle(1, 0xd7f0e4, 0.2).strokeEllipse(0, 0, r * 1.6, r * 0.65);
      } else if (!preview) g.lineStyle(1, 0xe0e9d8, 0.3).strokeCircle(0, 0, r);
      if (tool === 'hose') {
        g.lineStyle(6, 0x26382f).lineBetween(0, -r * 1.8, 0, -r * 0.6);
        g.lineStyle(2, 0xc4ccc4).lineBetween(-1, -r * 1.8, -1, -r * 0.6);
        g.fillStyle(0xc5a56d).fillRoundedRect(-5, -r * 0.6, 10, 8, 2);
        g.fillStyle(0x33493d).fillRoundedRect(5, -r * 1.8 - 27, 14, 10, 3);
        // Used: verdigris on the brass coupling, tape on the lance, a rusty clamp.
        g.fillStyle(0x5d8a6c, .8).fillCircle(-3, -r * .6 + 5, 1.6).fillCircle(3, -r * .6 + 2, 1.1);
        tapeBand(g, -4, -r * 1.35, 8, 6);
        rust(g, [[0, -r * 1.75, 1.8], [1, -r * 1.7, 1.1]]);
      }
      g.fillStyle(0x101e19, 0.9).fillRoundedRect(-9, -r * 1.8 - 33, 18, 34, 4);
      g.fillStyle(tool === 'hose' ? 0x9ba99c : 0x9e57dc).fillRect(-7, -r * 1.8 - 7, 14, 9);
      if (tool === 'product') {
        g.fillStyle(0x7136a4).fillRoundedRect(8, -r * 1.8 - 28, 17, 27, 4);
        g.fillStyle(0xcfa8f5).fillRoundedRect(10, -r * 1.8 - 21, 13, 14, 2);
      }
      g.lineStyle(2, 0xe6ead5, 0.7).lineBetween(-5, -r * 1.8 - 29, -5, -r * 1.8 - 10);
      // Grip worn smooth and dirty where the hand goes; a chipped corner.
      g.fillStyle(0x3a4a42, .55).fillRoundedRect(-8, -r * 1.8 - 25, 16, 12, 3);
      g.fillStyle(0x6f7a72, .8).fillTriangle(9, -r * 1.8 - 33, 9, -r * 1.8 - 28, 5, -r * 1.8 - 33);
    }
}

// Rotary shampoo machine seen from above: the pad centre is the exact contact point.
function drawRotary(g, r, active, time, preview) {
  const spin = active ? time * .024 : time * .0006;
  const shake = active && !preview ? Math.sin(time * .09) * .8 : 0;
  // Contact shadow and wet halo.
  g.fillStyle(0x000000, .28).fillCircle(3, 5, r * 1.04);
  if (active) g.fillStyle(0xf4f1e6, .1).fillCircle(0, 0, r * 1.12);
  // Handle: twin tubes to a grip, toward the operator (screen bottom = rotation 0 is "up").
  g.lineStyle(7, 0x1b1310, 1).lineBetween(-r * .18 + shake, -r * .45, -r * .3 + shake, -r * 2.25);
  g.lineBetween(r * .18 + shake, -r * .45, r * .3 + shake, -r * 2.25);
  g.lineStyle(3.5, 0x9aa7ad, 1).lineBetween(-r * .18 + shake, -r * .45, -r * .3 + shake, -r * 2.25);
  g.lineBetween(r * .18 + shake, -r * .45, r * .3 + shake, -r * 2.25);
  g.fillStyle(0x1b1310).fillRoundedRect(-r * .62 + shake, -r * 2.42, r * 1.24, 12, 5);
  g.fillStyle(0xff9d2e).fillRoundedRect(-r * .58 + shake, -r * 2.4, r * 1.16, 8, 4);
  g.fillStyle(0x2a1d17).fillRoundedRect(-r * .7 + shake, -r * 2.43, 9, 13, 3);
  g.fillRoundedRect(r * .7 - 9 + shake, -r * 2.43, 9, 13, 3);
  // Grip paint worn through where the palms go; tape around one tube.
  g.fillStyle(0x8a4f1a, .8).fillRoundedRect(-r * .48 + shake, -r * 2.39, r * .22, 6, 3).fillRoundedRect(r * .24 + shake, -r * 2.39, r * .2, 6, 3);
  tapeBand(g, -r * .27 + shake - 4, -r * 1.5, 8, 7);
  // Bristle pad ring, visible around the housing and turning.
  // Open pad: only the bristle ring is drawn so the foam forming underneath stays visible.
  g.lineStyle(3, 0x1b1310, .9).strokeCircle(0, 0, r);
  const tufts = Math.max(14, Math.round(r * 1.4));
  for (let n = 0; n < tufts; n++) {
    const a = spin + n * Math.PI * 2 / tufts;
    g.fillStyle(n % 2 ? 0xe2c48f : 0xc79a5c, 1).fillCircle(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4), Math.max(1.6, r * .09));
  }
  // Housing: enamel dome with a highlight.
  g.fillStyle(0x1b1310).fillCircle(0, 0, r * .56);
  g.fillGradientStyle(0x6fd6ff, 0x3fa8d8, 0x1d6e96, 0x2b86b4, 1).fillCircle(0, 0, r * .52);
  g.fillStyle(0xffffff, .35).fillEllipse(-r * .18, -r * .22, r * .38, r * .2);
  // Used: enamel chipped to bare steel, a rust run, grime ring at the base.
  for (const [a, d, c] of [[.6, .4, .09], [2.3, .44, .07], [3.9, .38, .1], [5.1, .45, .06]]) {
    const cx = Math.cos(a) * r * d, cy = Math.sin(a) * r * d;
    g.fillStyle(0x30343a, .9).fillCircle(cx, cy, r * c); g.fillStyle(0xa7aeb3, .7).fillCircle(cx - .6, cy - .6, r * c * .5);
  }
  g.fillStyle(0x7a3d16, .55).fillRect(r * .3, r * .1, 1.6, r * .32);
  g.lineStyle(2, 0x2a2620, .45).strokeCircle(0, 0, r * .5);
  // Motor cap with a turning vent so the spin reads even when foam hides the pad.
  g.fillStyle(0x1b1310).fillCircle(0, 0, r * .34);
  g.fillStyle(0x9aa7ad).fillCircle(0, 0, r * .3);
  g.lineStyle(2, 0x1b1310, .9);
  for (let n = 0; n < 3; n++) {
    const a = spin * 1.7 + n * Math.PI * 2 / 3;
    g.lineBetween(Math.cos(a) * r * .08, Math.sin(a) * r * .08, Math.cos(a) * r * .27, Math.sin(a) * r * .27);
  }
  g.fillStyle(0xffd23f).fillCircle(0, 0, r * .07);
  if (!active || preview) return;
  // Flung droplets/foam leaving the rim tangentially.
  for (let n = 0; n < 10; n++) {
    const phase = (time * .004 + n * .1) % 1, a = spin * .6 + n * 2.39;
    const rad = r * (1 + phase * .45);
    g.fillStyle(0xf6f3ea, (1 - phase) * .7).fillCircle(Math.cos(a + phase) * rad, Math.sin(a + phase) * rad, 1.2 + (1 - phase) * 1.8);
  }
}

export function drawProductTarget(g,r,active=false){
  g.lineStyle(1,active?0xd6b3ee:0xc1bad0,active?.45:.28);
  for(let arm=0;arm<4;arm++){
    const start=arm*Math.PI/2+.22;
    g.beginPath();
    for(let n=0;n<=6;n++){
      const a=start+n/6*(Math.PI/2-.44),x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(n)g.lineTo(x,y);else g.moveTo(x,y);
    }
    g.strokePath();
  }
  g.lineStyle(1,0xe0c5ed,active?.75:.45);
  g.lineBetween(-4,0,4,0);g.lineBetween(0,-4,0,4);
}

// Wear helpers: every tool has been used for years.
function tapeBand(g, x, y, w, h) {
  g.fillStyle(0x16171a, .96).fillRect(x - 1, y, w + 2, h);
  g.lineStyle(1, 0x45474c, .8).lineBetween(x - 1, y + h * .35, x + w + 1, y + h * .3);
  g.fillStyle(0x16171a, .96).fillTriangle(x + w + 1, y + h, x + w + 4, y + h + 3, x + w + 1, y + h - 2);   // loose end
}
function rust(g, spots) {
  for (const [x, y, rr] of spots) { g.fillStyle(0x6e3414, .85).fillCircle(x, y, rr); g.fillStyle(0xa45a22, .7).fillCircle(x + rr * .3, y - rr * .2, rr * .5); }
}
function scuffs(g, lines, color, alpha) {
  g.lineStyle(1, color, alpha);
  for (const [x1, y1, x2, y2] of lines) g.lineBetween(x1, y1, x2, y2);
}
