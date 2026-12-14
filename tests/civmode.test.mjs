import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openGame, pageUrl } from './helpers.mjs';

const civGame = (ev, civs = ['korea', 'mongol'], size = 64) => ev(([civs, size]) => {
  __rts.newGame({ rules: 'civ', np: civs.length, size, diff: 'normal', civs, teamList: civs.map(() => 'solo') });
  return __rts.G.players.map((P) => P.civ);
}, [civs, size]);

test('civ mode: tiers upgrade with the age, classic rules come back afterwards', async () => {
  const g = await openGame();
  try {
    assert.deepEqual(await civGame(g.ev), ['korea', 'mongol']);
    const r = await g.ev(() => {
      const R = __rts, G = R.G, P = G.players[0], s = G.starts[0];
      P.food = P.wood = P.gold = 9000;
      const bar = R.place('barracks', 0, (s.x | 0) + 4, (s.y | 0) + 4);
      const before = R.trainOf(bar);
      const sp = R.spawn('spearman', 0, s.x + 2, s.y + 2), ar = R.spawn('archer', 0, s.x + 2, s.y + 3);
      R.applyTech(0, 'feudal');
      const mid = [R.trainOf(bar), sp.type, ar.type];
      R.applyTech(0, 'castle');
      return { before, mid, after: [R.trainOf(bar), sp.type, ar.type], prng: P.m.prng, tc: G.blds.find((b) => b.owner === 0 && b.type === 'tc').maxHp };
    });
    assert.deepEqual(r.before, ['militia', 'spearman', 'archer']);
    assert.deepEqual(r.mid, [['manatarms', 'pikeman', 'crossbow'], 'pikeman', 'crossbow']);
    assert.deepEqual(r.after, [['manatarms', 'halberdier', 'musketeer'], 'halberdier', 'musketeer']);
    assert.equal(r.prng, 1, 'korea: range +1');
    const back = await g.ev(() => { __rts.newGame({ size: 64, np: 2 }); return { longbow: !!__rts.ud.longbow, musket: !!__rts.ud.musketeer, age: __rts.ageNames() }; });
    assert.deepEqual(back, { longbow: true, musket: false, age: ['암흑 시대', '봉건 시대', '성주 시대'] });
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('heroes: called once at a time, skills work, a fallen hero waits 90 seconds', async () => {
  const g = await openGame();
  try {
    await civGame(g.ev);
    const r = await g.ev(() => {
      const R = __rts, G = R.G, P = G.players[0], s = G.starts[0], tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc');
      P.food = P.wood = P.gold = 9000; R.applyTech(0, 'feudal');
      const list = R.trainOf(tc);
      const q1 = R.queue(tc, 'hero_eulji'), q2 = R.queue(tc, 'hero_eulji'), qYi = R.queue(tc, 'hero_yi');
      R.step(30);
      const h = G.units.find((u) => u.type === 'hero_eulji');
      // aura: an archer near the hero gets +1 attack
      const ar = R.spawn('crossbow', 0, h.x / 32 + 1, h.y / 32); R.step(1);
      const auraAtk = R.atkOf(ar) - R.ud.crossbow.atk;
      // skill: enemies around are slowed and burn
      const foes = []; for (let i = 0; i < 4; i++) foes.push(R.spawn('pikeman', 1, h.x / 32 + 2, h.y / 32 + i * 0.5));
      const sp0 = R.speedOf(foes[0]); const used = R.useSkill(h); const sp1 = R.speedOf(foes[0]); const again = R.useSkill(h);
      const hp0 = foes[1].hp; R.step(2); const burned = hp0 - foes[1].hp > 0;
      // the hero falls
      h.hp = 1; R.damage(h, 5, foes[0]); R.step(1);
      const st = R.heroState(0, 'hero_eulji'); const requeue = R.queue(tc, 'hero_eulji');
      R.step(91);
      return { list, q1, q2, qYi, auraAtk, used, again, slowed: sp1 < sp0 * 0.6, burned, st, requeue, later: R.heroState(0, 'hero_eulji') };
    });
    assert.ok(r.list.includes('hero_eulji') && r.list.includes('hero_yi'));
    assert.equal(r.q1, true); assert.equal(r.q2, false, 'the same hero cannot be queued twice');
    assert.equal(r.qYi, false, 'the second hero needs the gunpowder age');
    assert.equal(r.auraAtk, 1);
    assert.equal(r.used, true); assert.equal(r.again, false, 'cooldown');
    assert.ok(r.slowed && r.burned);
    assert.equal(r.st, 'cool'); assert.equal(r.requeue, false); assert.equal(r.later, 'ok');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('hidden cavalry is not attacked, rapid fire doubles the rate', async () => {
  const g = await openGame();
  try {
    await civGame(g.ev, ['mongol', 'korea']);
    const r = await g.ev(() => {
      const R = __rts, G = R.G, s = G.starts[0];
      for (const P of G.players) { P.age = 2; }
      const sub = R.spawn('hero_subutai', 0, s.x + 4, s.y + 4), kesh = R.spawn('keshik', 0, s.x + 4.5, s.y + 4);
      R.useSkill(sub);
      const enemy = R.spawn('musketeer', 1, s.x + 6, s.y + 4);
      const seen = R.acquire(enemy);
      const yi = R.spawn('hero_yi', 1, s.x + 20, s.y + 20), mus = R.spawn('musketeer', 1, s.x + 20.5, s.y + 20);
      const r0 = R.rateOf(mus); R.useSkill(yi); const r1 = R.rateOf(mus);
      return { hidden: !!sub.eff && sub.eff.hideT > G.t, seen: seen ? seen.type : null, r0, r1 };
    });
    assert.ok(r.hidden);
    assert.notEqual(r.seen, 'keshik'); assert.notEqual(r.seen, 'hero_subutai');
    assert.equal(r.r1, r.r0 / 2);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('civ AI ages up, calls heroes and fights for 18 minutes; save/load keeps the rules', { timeout: 240_000 }, async () => {
  const g = await openGame();
  try {
    await civGame(g.ev, ['korea', 'mongol', 'korea', 'mongol'], 96);
    const r = await g.ev(() => {
      const R = __rts, G = R.G, tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc'); tc.maxHp = tc.hp = 1e9;
      R.step(1080);
      const ages = G.players.slice(1).map((P) => P.age);
      const heroes = G.units.filter((u) => u.owner > 0 && R.ud[u.type].hero).length + G.players.slice(1).reduce((s, P) => s + Object.keys(P.heroT || {}).length, 0);
      const code = R.ser(); R.newGame({ size: 64, np: 2 }); R.loadCode(code);
      return { ages, heroes, rules: R.rules(), musket: !!R.ud.musketeer, waves: G.ais.slice(1).reduce((s, a) => s + a.waves, 0) };
    });
    assert.ok(r.ages.some((a) => a >= 2) && r.ages.filter((a) => a >= 1).length >= 2, `ages ${r.ages}`);
    assert.ok(r.heroes >= 2, `heroes ${r.heroes}`);
    assert.ok(r.waves >= 3);
    assert.equal(r.rules, 'civ'); assert.ok(r.musket);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('the 문명의 시대 tab appears only after ?beta and starts a civ game', async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(); await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pageUrl()); await page.waitForFunction(() => window.__rts);
    assert.equal(await page.locator('[data-tab="civ"]').count(), 0, 'hidden without beta');
    await page.goto(pageUrl() + '?beta'); await page.waitForFunction(() => window.__rts);
    await page.click('[data-tab="civ"]');
    await page.click('.civcard:nth-child(2)');
    await page.click('#cv-go');
    const s = await page.evaluate(() => ({ rules: __rts.rules(), civ: __rts.G.players[0].civ }));
    assert.deepEqual(s, { rules: 'civ', civ: 'mongol' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
