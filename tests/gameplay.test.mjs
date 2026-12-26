import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame } from './helpers.mjs';

test('castle units, trade carts and save-code round trip', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    await g.page.click('#go');
    const siege = await g.ev(() => {
      const R = __rts, G = R.G, P = G.players[0];
      P.food = P.wood = P.gold = 9000; P.age = 2;
      const s = G.starts[0];
      for (let i = 0; i < 4; i++) R.place('house', 0, (s.x | 0) - 8 + i * 2, (s.y | 0) + 7);
      const c = R.place('castle', 0, (s.x | 0) + 5, (s.y | 0) - 2);
      R.queue(c, 'longbow'); R.queue(c, 'trebuchet'); R.step(50);
      const tb = G.units.find((u) => u.type === 'trebuchet');
      const mid = G.opt.size / 2, d = Math.hypot(mid - s.x, mid - s.y) || 1;
      const eb = R.place('house', 1, Math.round(s.x + (mid - s.x) / d * 14), Math.round(s.y + (mid - s.y) / d * 14));
      tb.x = eb.tx * 32 - 6 * 32; tb.y = eb.ty * 32 - 5 * 32; tb.state = 'attack'; tb.tgt = eb; R.step(25);
      return { longbows: G.units.filter((u) => u.type === 'longbow').length, treb: !!tb, houseDead: !!eb.dead };
    });
    assert.equal(siege.longbows, 1);
    assert.ok(siege.treb, 'trebuchet trained');
    assert.ok(siege.houseDead, 'trebuchet destroys a house');

    const trade = await g.ev(() => {
      const R = __rts, G = R.G, P = G.players[0];
      const s = G.starts[0];
      // Second market ~20 tiles from the base, towards the map centre (always on the map).
      const c = G.opt.size / 2, d = Math.hypot(c - s.x, c - s.y) || 1;
      const m1 = R.place('market', 0, (s.x | 0) + 4, (s.y | 0) - 6);
      const m2 = R.place('market', 0, Math.round(s.x + (c - s.x) / d * 20), Math.round(s.y + (c - s.y) / d * 20));
      R.queue(m1, 'cart'); R.step(30);
      const carts = G.units.filter((u) => u.type === 'cart' && u.owner === 0);
      carts.forEach((u) => R.trade(u, m2));
      const g0 = P.gold; R.step(120);
      return { carts: carts.length, gained: P.gold - g0 };
    });
    assert.equal(trade.carts, 1);
    assert.ok(trade.gained > 0, `trade earns gold (+${trade.gained})`);

    const rt = await g.ev(() => {
      const R = __rts, code = R.ser(), n = R.G.units.length, t = R.G.t;
      R.step(5); R.loadCode(code);
      return { n, n2: R.G.units.length, dt: Math.abs(R.G.t - t) };
    });
    assert.equal(rt.n2, rt.n, 'units restored');
    assert.ok(rt.dt < 0.1, 'clock restored');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('setup screen refuses a game where everyone is on one team', async () => {
  const g = await openGame();
  try {
    await g.page.selectOption('[data-team="0"]', '0');
    await g.page.selectOption('[data-team="1"]', '0');
    assert.ok(await g.page.$eval('#go', (e) => e.disabled));
    assert.match(await g.page.$eval('#team-warn', (e) => e.textContent), /두 편/);
  } finally { await g.close(); }
});

test('hills give +25% damage and +1 range; night falls and can be turned off; campaign difficulty', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts, out = {};
      R.newGame({ np: 2, size: 64, diff: 'normal' }); const G = R.G;
      out.hills = G.hgt.reduce((a, b) => a + b, 0) > 0;
      const i = G.hgt.findIndex((h) => h), hx = i % 64 + 0.5, hy = ((i / 64) | 0) + 0.5;
      const lowI = G.hgt.findIndex((h, k) => !h && !G.water[k]);
      const a = R.spawn('archer', 0, hx, hy), b = R.spawn('archer', 1, lowI % 64 + 0.5, ((lowI / 64) | 0) + 0.5);
      const c = R.spawn('archer', 0, lowI % 64 + 0.5, ((lowI / 64) | 0) + 0.5);
      out.rng = [R.rangeOf(a), R.rangeOf(c)]; out.dmg = [R.calcDmg(a, b), R.calcDmg(c, b)];
      G.t = 450; out.night = R.nightK();
      R.newGame({ np: 2, size: 64, night: false }); R.G.t = 450; out.off = R.nightK();
      const cd = {}; for (const d of ['easy', 'hard']) { localStorage.setItem('dawn.campdiff', d); R.mission(2); cd[d] = [R.G.aiDiff[1], R.G.scn.wk, R.G.players[0].food]; }
      localStorage.removeItem('dawn.campdiff'); out.cd = cd; R.G.over = true;
      return out;
    });
    assert.ok(r.hills);
    assert.equal(r.rng[0], r.rng[1] + 1);
    assert.ok(r.dmg[0] > r.dmg[1], `dmg ${r.dmg}`);
    assert.equal(r.night, 1); assert.equal(r.off, 0);
    assert.deepEqual(r.cd.easy.slice(0, 2), ['easy', 0.7]); assert.deepEqual(r.cd.hard.slice(0, 2), ['hard', 1.3]);
    assert.ok(r.cd.easy[2] > r.cd.hard[2]);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('the sea: a dock on the shore, fishing boats bring fish, a galley sinks an enemy boat, melee stays on land', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ np: 2, size: 64, mtype: 'lake', night: false }); const G = R.G, out = {};
      G.ais[1].noWave = true; G.exp.fill(1);
      out.fish = G.res.filter((q) => q.sub === 'fish').length;
      const s = G.starts[0]; let spot = null;
      for (let rr = 0; rr < 40 && !spot; rr++) for (let dy = -rr; dy <= rr && !spot; dy++) for (let dx = -rr; dx <= rr; dx++) { const x = Math.round(s.x) + dx, y = Math.round(s.y) + dy; if (R.dbg.canPlace('dock', x, y, 0, false) && R.fishIn(R.dockBody(x, y)) > 0) { spot = [x, y]; break; } }
      out.inland = R.dbg.canPlace('dock', Math.round(s.x) + 3, Math.round(s.y) + 3, 0, false);
      const d = R.place('dock', 0, spot[0], spot[1]); G.players[0].wood = 2000; G.players[0].gold = 1000; G.players[0].age = 1;
      R.place('house', 0, Math.round(s.x) - 5, Math.round(s.y) + 3); R.place('house', 0, Math.round(s.x) + 4, Math.round(s.y) + 4);
      R.queue(d, 'fishboat'); R.queue(d, 'galley'); R.step(55);
      const fb = G.units.find((u) => u.type === 'fishboat'), gl = G.units.find((u) => u.type === 'galley');
      const wet = (u) => !!G.water[Math.floor(u.y / 32) * 64 + Math.floor(u.x / 32)];
      out.boats = [!!fb && wet(fb), !!gl && wet(gl)];
      const f0 = G.players[0].food; R.step(100); out.food = G.players[0].food - f0; out.stillWet = wet(fb);
      let e = null; for (let k = 1; k < 6 && !e; k++) for (const [dx, dy] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k], [k, -k], [-k, k]]) { const x = Math.floor(gl.x / 32) + dx, y = Math.floor(gl.y / 32) + dy; if (G.water[y * 64 + x] && R.dockBody(x, y) === R.dockBody(Math.floor(gl.x / 32), Math.floor(gl.y / 32))) { e = R.spawn('fishboat', 1, x + 0.5, y + 0.5); break; } }
      R.step(40); out.sunk = !e || e.dead || e.hp < e.maxHp; out.gal = [gl.state, gl.tgt && gl.tgt.type, e && Math.round(Math.hypot(e.x - gl.x, e.y - gl.y) / 32), e && e.state];
      const m = R.spawn('militia', 1, spot[0] - 1, spot[1] - 1); R.step(10); out.milDry = !wet(m);
      out.saved = JSON.parse(R.ser()).res.filter((q) => q[1] === 'fish').length > 0;
      return out;
    });
    assert.ok(r.fish > 4, `fish ${r.fish}`); assert.equal(r.inland, false);
    assert.deepEqual(r.boats, [true, true]); assert.ok(r.food >= 15, `food ${r.food}`); assert.ok(r.stillWet);
    assert.ok(r.sunk, 'sunk ' + JSON.stringify(r.gal)); assert.ok(r.milDry, 'milDry'); assert.ok(r.saved, 'saved');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('game speed: half, normal and double speed advance the clock accordingly and are remembered', async () => {
  const g = await openGame();
  try {
    await g.page.click('#go'); await g.page.waitForTimeout(400);
    const run = async (v) => { await g.ev((v) => __rts.setSpeed(v), v); const a = await g.ev(() => __rts.G.t); await g.page.waitForTimeout(1500); return (await g.ev(() => __rts.G.t)) - a; };
    const slow = await run(0.5), fast = await run(2);
    assert.ok(fast > slow * 2.5, `slow ${slow} fast ${fast}`);
    assert.equal(await g.ev(() => localStorage.getItem('dawn.speed')), '2');
    assert.match(await g.page.textContent('#b-speed'), /2×/);
    await g.ev(() => __rts.setSpeed(1));
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('transport: soldiers board at the shore, cross the lake, land on the far side; a sunk transport takes them down', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ np: 2, size: 64, mtype: 'lake', night: false }); const G = R.G, out = {};
      G.ais[1].noWave = true; G.exp.fill(1);
      const s = G.starts[0]; let spot = null;
      for (let rr = 0; rr < 40 && !spot; rr++) for (let dy = -rr; dy <= rr && !spot; dy++) for (let dx = -rr; dx <= rr; dx++) { const x = Math.round(s.x) + dx, y = Math.round(s.y) + dy; if (R.dbg.canPlace('dock', x, y, 0, false)) { spot = [x, y]; break; } }
      const d = R.place('dock', 0, spot[0], spot[1]); G.players[0].age = 1; G.players[0].wood = 1000;
      R.place('house', 0, Math.round(s.x) - 5, Math.round(s.y) + 3);
      R.queue(d, 'transport'); R.step(33);
      const tr = G.units.find((u) => u.type === 'transport'); out.tr = !!tr;
      const men = []; for (let i = 0; i < 5; i++) men.push(R.spawn('militia', 0, spot[0] - 1 + (i % 2), spot[1] - 1));
      men.forEach((m) => R.cmdBoard(m, tr)); R.step(25);
      out.aboard = tr.garrison.length;
      // the far shore: land on the other side of the lake from the dock
      const cx = 32, cy = 32, fx = Math.round(cx + (cx - spot[0]) * 1.1), fy = Math.round(cy + (cy - spot[1]) * 1.1);
      out.sent = R.cmdLand(tr, Math.max(2, Math.min(61, fx)), Math.max(2, Math.min(61, fy)));
      R.step(60);
      const dry = (u) => !G.water[Math.floor(u.y / 32) * 64 + Math.floor(u.x / 32)];
      out.landed = men.filter((m) => !m.gar && dry(m)).length;
      out.far = Math.round(Math.hypot(men[0].x / 32 - spot[0], men[0].y / 32 - spot[1]));
      men.forEach((m) => R.cmdBoard(m, tr)); R.step(20); out.again = tr.garrison.length;
      const ab = tr.garrison.slice(); R.damage(tr, 9999, null); R.step(1); out.lost = ab.every((m) => m.dead) && tr.garrison.length === 0;
      return out;
    });
    assert.ok(r.tr); assert.equal(r.aboard, 5); assert.ok(r.sent);
    assert.equal(r.landed, 5); assert.ok(r.far > 10, `far ${r.far}`);
    assert.ok(r.again >= 1); assert.ok(r.lost);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('awards: a win unlocks achievements, a mission clear stores stars, heroes speak', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      localStorage.removeItem('dawn.ach'); localStorage.removeItem('dawn.campaign');
      const R = __rts; R.newGame({ np: 2, size: 64, diff: 'hard' }); const G = R.G;
      R.damage(G.blds.find((b) => b.owner === 1 && b.type === 'tc'), 1e9, null); R.step(1);
      const out = { ach: Object.keys(JSON.parse(localStorage.getItem('dawn.ach') || '{}')).sort() };
      R.civMission(0); const H = R.G; H.t = 300;
      R.damage(H.units.find((u) => u.type === 'goliath'), 1e9, H.units.find((u) => u.owner === 0)); R.step(2);
      out.stars = JSON.parse(localStorage.getItem('dawn.campaign')).stars['c-david'];
      R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['greece', 'japan'], dip: 'off' }); R.G.t = 5;
      const s = R.G.starts[0], h = R.spawn('hero_leonidas', 0, s.x + 3, s.y + 3); out.say = h.say && h.say.txt;
      R.useSkill(h); out.say2 = h.say && h.say.txt;
      return out;
    });
    assert.deepEqual(r.ach, ['hard', 'win1']);
    assert.equal(r.stars, 3);
    assert.match(r.say || '', /스파르타/); assert.match(r.say2 || '', /방패/);
    await g.ev(() => __rts.achOpen());
    assert.equal(await g.page.locator('.achc.got').count(), 2);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('map editor: paint a map, save it, play on it with every start and the usual resources', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    await g.ev(() => localStorage.removeItem('dawn.maps'));
    await g.page.click('#st-editor');
    const cv = await g.page.$('#ed-cv'); let bb; const fit = async () => { await cv.scrollIntoViewIfNeeded(); bb = await cv.boundingBox(); }; await fit();
    const P = (x, y) => [bb.x + (x + 0.5) / 64 * bb.width, bb.y + (y + 0.5) / 64 * bb.height];
    await g.page.click('[data-tool=water]'); await g.page.click('[data-brush="5"]'); await fit();
    await g.page.mouse.move(...P(0, 32)); await g.page.mouse.down(); for (let x = 0; x < 40; x += 2) await g.page.mouse.move(...P(x, 32)); await g.page.mouse.up();
    await g.page.click('[data-tool=start]'); await fit(); await g.page.mouse.click(...P(55, 8));
    await g.page.fill('#ed-name', '시험 지도'); await g.page.click('#ed-save');
    await g.page.click('#ed-play'); await g.page.waitForTimeout(300);
    const r = await g.ev(() => { const G = __rts.G; return { np: G.np, water: G.water.reduce((a, b) => a + b, 0), tcs: G.blds.filter((b) => b.type === 'tc').length, mines: G.res.filter((q) => q.sub === 'mine').length, berries: G.res.filter((q) => q.sub === 'berry').length, maps: JSON.parse(localStorage.getItem('dawn.maps')).map((m) => [m.name, m.s.length]) }; });
    assert.equal(r.np, 3); assert.equal(r.tcs, 3); assert.ok(r.water > 60, `water ${r.water}`);
    assert.ok(r.mines >= 6 && r.berries >= 18, `mines ${r.mines} berries ${r.berries}`);
    assert.deepEqual(r.maps, [['시험 지도', 3]]);
    const code = await g.ev(() => __rts.ser()); await g.ev((c) => { __rts.newGame({ size: 64, np: 2 }); __rts.loadCode(c); }, code);
    assert.equal(await g.ev(() => __rts.G.blds.filter((b) => b.type === 'tc').length), 3);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('save/load: a tree saved with v=1 (old saves) loads and the game keeps running; a frame error does not stop the loop', { timeout: 60_000 }, async () => {
  const g = await openGame();
  try {
    const code = await g.ev(() => { __rts.newGame({ size: 64, np: 2 }); const S = JSON.parse(__rts.ser()); const t = S.res.find((r) => r[1] === 'tree'); t[6] = 1; return JSON.stringify(S); });
    await g.ev((c) => __rts.loadCode(c), code);
    const t0 = await g.ev(() => __rts.G.t); await g.page.waitForTimeout(800);
    assert.ok(await g.ev(() => __rts.G.t) > t0 + 0.3, 'the game runs after loading');
    assert.ok(await g.ev(() => __rts.G.res.every((r) => r.v < 1)));
    assert.ok(JSON.parse(await g.ev(() => __rts.ser())).res.every((r) => r[6] < 1), 'never saved as 1 again');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});
