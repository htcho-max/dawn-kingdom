import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openGame, pageUrl } from './helpers.mjs';

const civGame = (ev, civs = ['korea', 'mongol'], size = 64) => ev(([civs, size]) => {
  __rts.newGame({ rules: 'civ', np: civs.length, size, diff: 'normal', civs, teamList: civs.map(() => 'solo'), dip: 'off' });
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
    assert.ok(r.ages.some((a) => a >= 2), `ages ${r.ages}`);
    assert.ok(r.heroes >= 1, `heroes ${r.heroes}`);
    assert.ok(r.waves >= 2, `waves ${r.waves}`);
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

test('all seven civilizations: unique units train, the 근대 tier arrives', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts, out = {};
      for (const civ of ['korea', 'mongol', 'china', 'japan', 'egypt', 'greece', 'israel']) {
        R.newGame({ rules: 'civ', np: 2, size: 64, civs: [civ, 'korea'], dip: 'off' }); const G = R.G, P = G.players[0], s = G.starts[0];
        P.food = P.wood = P.gold = 20000;
        const C = R.civ(civ);
        for (let i = 0; i < 3; i++) R.place('house', 0, (s.x | 0) - 6 + i * 2, (s.y | 0) - 7);
        R.applyTech(0, 'feudal'); R.applyTech(0, 'castle');
        const b1 = R.place(C.uuAt, 0, (s.x | 0) + 4, (s.y | 0) + 4), b2 = C.uu2At === C.uuAt ? b1 : R.place(C.uu2At, 0, (s.x | 0) - 8, (s.y | 0) + 4);
        const ok = [R.queue(b1, C.uu), R.queue(b2, C.uu2)];
        const sp = R.spawn('halberdier', 0, s.x + 2, s.y + 2);
        R.applyTech(0, 'modern'); R.step(40);
        out[civ] = { ok, uu: G.units.filter((u) => u.type === C.uu || u.type === C.uu2).length, modern: sp.type, age: P.age, pop: R.popMax(0) };
      }
      return out;
    });
    for (const [civ, v] of Object.entries(r)) {
      assert.deepEqual(v.ok, [true, true], civ);
      assert.equal(v.uu, 2, civ + ' trained both unique units');
      assert.equal(v.modern, 'bayonet'); assert.equal(v.age, 3);
    }
    assert.equal(r.china.pop, 100, 'china: population 100');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('wonder: standing five minutes wins; the ger folds and unfolds', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts;
      R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['mongol', 'egypt'], wonderWin: true, dip: 'off' });
      const G = R.G, s = G.starts[0];
      G.ais[1].noWave = true;
      const tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc');
      const cart = R.foldGer(tc); R.step(2);
      const folded = { tc: G.blds.some((b) => b.owner === 0 && b.type === 'tc'), cart: !!cart, over: G.over };
      cart.x += 4 * 32; const back = R.unfoldGer(cart); R.step(1);
      const w = R.place('wonder', 0, (s.x | 0) - 10, (s.y | 0) - 2); R.step(1);
      const card = (document.querySelector('#agescene.big b') || {}).textContent;
      const startT = w.wT; R.step(200); const mid = G.over; R.step(110);
      return { folded, back: !!back && back.type, startT: !!startT, mid, over: G.over, card };
    });
    assert.deepEqual(r.folded, { tc: false, cart: true, over: false });
    assert.equal(r.back, 'tc');
    assert.ok(r.startT); assert.equal(r.mid, false); assert.equal(r.over, true); assert.match(r.card || '', /완성/);
    await g.page.waitForSelector('#overlay h1', { timeout: 5000 });
    assert.match(await g.page.textContent('#overlay h1'), /승리/);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('relics: a soldier carries one to the temple, it pays gold, drops when the carrier or temple falls, four held three minutes win', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts;
      R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['greece', 'japan'], relicWin: true, dip: 'off' });
      const G = R.G, s = G.starts[0], out = { n: G.relics.length };
      G.ais[1].noWave = true;
      R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['greece', 'japan'], dip: 'off' }); out.off = R.G.relics;
      R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['greece', 'japan'], relicWin: true, dip: 'off' });
      const H = R.G; H.ais[1].noWave = true; H.ais[1].passive = true;
      const st = H.starts[0], tem = R.place('temple', 0, (st.x | 0) + 4, (st.y | 0) - 6);
      const r0 = H.relics[0], u = R.spawn('militia', 0, r0.x / 32 + 1.5, r0.y / 32); R.relicSend(u, r0); for (let k = 0; k < 15 && !u.relic; k++) R.step(1);
      out.carry = u.relic; out.slow = R.speedOf(u) < __rts.ud.militia.speed;
      const back = JSON.parse(R.ser()); out.saved = [back.relics.length, back.units.find((q) => q.id === u.id).relic];
      R.damage(u, 999, null); R.step(1); out.dropped = r0.c === null && r0.in === null;
      const v = R.spawn('archer', 0, r0.x / 32 + 1, r0.y / 32); R.relicSend(v, r0);
      for (let i = 0; i < 40 && r0.in == null; i++) R.step(10);
      out.held = R.relicHold(0);
      const g0 = H.players[0].gold; R.step(10); out.gold = Math.round(H.players[0].gold - g0);
      R.damage(tem, 99999, null); R.step(1); out.fell = [R.relicHold(0), r0.in, r0.c];
      const t2 = R.place('temple', 0, (st.x | 0) - 7, (st.y | 0) + 4);
      for (const q of H.relics.slice(0, 4)) { q.in = t2.id; q.c = null }
      R.step(1); out.timer = H.relT[0] != null; R.step(120); out.mid = H.over; R.step(65); out.over = H.over;
      return out;
    });
    assert.equal(r.n, 5); assert.equal(r.off, null);
    assert.equal(r.carry, 'statue'); assert.ok(r.slow); assert.deepEqual(r.saved, [5, 'statue']);
    assert.ok(r.dropped); assert.equal(r.held, 1); assert.equal(r.gold, 5);
    assert.deepEqual(r.fell, [0, null, null]);
    assert.ok(r.timer); assert.equal(r.mid, false); assert.equal(r.over, true);
    await g.page.waitForSelector('#overlay h1', { timeout: 5000 });
    assert.match(await g.page.textContent('#overlay h1'), /승리/);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('civ guide: walks through heroes, skills and diplomacy', async () => {
  const g = await openGame();
  try {
    await g.ev(() => { localStorage.setItem('dawn.guideHidden', '0'); __rts.newGame({ rules: 'civ', np: 2, size: 64, civs: ['korea', 'japan'], relicWin: true, dip: 'on' }); const G = __rts.G; G.guide = 6; G.players[0].age = 1; });
    const h4 = (t) => g.page.waitForFunction((t) => (document.querySelector('#guide h4') || {}).textContent === t, t, { timeout: 4000 }).then(() => true);
    assert.ok(await h4('첫 영웅 부르기'));
    assert.match(await g.page.textContent('#guide p'), /을지문덕·이순신/);
    await g.ev(() => { const G = __rts.G, s = G.starts[0]; __rts.spawn('hero_eulji', 0, s.x + 3, s.y + 3); });
    assert.ok(await h4('영웅 기술 써 보기'));
    await g.ev(() => { const G = __rts.G; __rts.useSkill(G.units.find((u) => u.type === 'hero_eulji')); });
    assert.ok(await h4('외교 창 열어 보기'));
    await g.ev(() => __rts.dipToggle(true));
    assert.ok(await h4('군대 10명 모으기'));
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('history codex: entries open when met in a game and show their story', async () => {
  const g = await openGame();
  try {
    await g.ev(() => { localStorage.removeItem('dawn.codex'); __rts.newGame({ rules: 'civ', np: 2, size: 64, civs: ['korea', 'egypt'], dip: 'off' }); const G = __rts.G, s = G.starts[0]; __rts.spawn('hero_eulji', 0, s.x + 3, s.y + 3); __rts.step(3); });
    const seen = await g.ev(() => Object.keys(JSON.parse(localStorage.getItem('dawn.codex') || '{}')).sort());
    assert.deepEqual(seen, ['civ:egypt', 'civ:korea', 'hero:hero_eulji']);
    await g.ev(() => { __rts.G.over = true; __rts.codexOpen('hero'); });
    assert.equal(await g.page.locator('.cxe:not(.lock)').count(), 1);
    await g.page.click('.cxe[data-key="hero:hero_eulji"]');
    assert.match(await g.page.textContent('#cx-detail'), /살수/);
    await g.page.click('.cxe.lock >> nth=0');
    assert.match(await g.page.textContent('#cx-detail'), /아직 만나지 못했습니다/);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('hero skills: diplomacy, sling, trumpets of Jericho, Thermopylae', async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ rules: 'civ', np: 2, size: 64, civs: ['egypt', 'israel'], dip: 'off' }); const G = R.G, s = G.starts[0];
      const at = (t, o, dx, dy) => R.spawn(t, o, s.x + dx, s.y + dy);
      const cleo = at('hero_cleo', 0, 4, 4), foe1 = at('pikeman', 1, 6, 4); R.useSkill(cleo);
      cleo.dead = true; R.step(0.1);
      const david = at('hero_david', 1, 4, 10), kn = at('knight', 0, 7, 10), hp0 = kn.hp; R.useSkill(david);
      const josh = at('hero_joshua', 1, s.x - 1 - s.x + 1, 0); const tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc'); const thp = tc.hp; R.useSkill(josh);
      const leo = at('hero_leonidas', 0, 10, 4), ally = at('hoplite', 0, 11, 4); R.useSkill(leo); const a0 = ally.hp; R.damage(ally, 20, null);
      return { converted: foe1.owner, sling: hp0 - kn.hp, jericho: thp - tc.hp, thermo: a0 - ally.hp };
    });
    assert.equal(r.converted, 0);
    assert.ok(r.sling >= 150, 'sling hits hard');
    assert.ok(r.jericho >= 400, 'trumpets break the town centre');
    assert.equal(r.thermo, 10, 'Thermopylae halves damage');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('AI with random civilizations and diplomacy plays 22 minutes without errors', { timeout: 240_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ rules: 'civ', np: 4, size: 96, diff: 'hard', civs: ['korea', 'random', 'random', 'random'] });
      const G = R.G, tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc'); tc.maxHp = tc.hp = 1e9;
      R.step(1320);
      return { relMoved: G.dip.rel.flat().some((v) => Math.abs(v) > 20), civs: G.players.map((P) => P.civ), ages: G.players.slice(1).map((P) => P.age), heroes: G.players.slice(1).reduce((s, P, i) => s + G.units.filter((u) => u.owner === i + 1 && R.ud[u.type].hero).length + Object.keys(P.heroT || {}).length, 0) };
    });
    assert.ok(r.ages.some((a) => a >= 2), `ages ${r.ages}`);
    assert.ok(r.heroes >= 1);
    assert.ok(r.relMoved, 'relations never changed');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('diplomacy: peace by default, war makes foes, gifts and alliances, defensive pacts, save keeps it', async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ rules: 'civ', np: 4, size: 96, civs: ['korea', 'egypt', 'greece', 'china'] });
      const G = R.G, D = G.dip, out = {};
      out.start = [D.st[0][1], R.foe(0, 1), R.ally(0, 1), D.mood.filter((m) => m !== null && m >= 0.65).length >= 1];
      // a knight next to a neutral villager leaves it alone
      const v = G.units.find((u) => u.owner === 1 && u.type === 'villager');
      const k = R.spawn('knight', 0, v.x / 32 + 1, v.y / 32);
      G.ais.forEach((a) => { if (a) a.waveAt = 1e9; });
      R.step(4); out.peaceAlive = !v.dead;
      R.dipAct('war', 1); out.war = [D.st[0][1], D.st[1][0], R.foe(0, 1), D.inf[0] > 0];
      R.step(15); out.warKilled = v.dead || v.hp < v.maxHp || G.stats[0].kills > 0 || (!!k.tgt && k.tgt.owner === 1) || G.units.some((u) => u.owner === 1 && u.hp < u.maxHp);
      // gift and alliance
      const r0 = D.rel[0][2]; G.players[0].gold = 500; R.dipAct('gift', 2); out.gift = D.rel[0][2] > r0 && G.players[0].gold === 400;
      D.rel[0][2] = D.rel[2][0] = 20; R.dipAct('ally', 2); out.refused = D.st[0][2];
      D.rel[0][2] = D.rel[2][0] = 55; D.mood[2] = 0.3; R.dipAct('ally', 2); out.ally = [D.st[0][2], R.ally(0, 2), R.foe(0, 2)];
      // 3 is allied to 1: attacking... 3 answers when 0 attacks its ally
      D.st[1][3] = D.st[3][1] = 'ally'; D.st[0][1] = D.st[1][0] = 'peace';
      R.declareWar(0, 1); out.pact = D.st[3][0];
      const code = R.ser(); R.newGame({ size: 64, np: 2 }); R.loadCode(code);
      out.loaded = [R.G.dip && R.G.dip.st[0][2], R.ally(0, 2), R.foe(0, 3)];
      out.btn = !document.getElementById('b-dip').hidden;
      R.dipToggle(true); out.win = document.querySelectorAll('#dipwin .dr').length;
      return out;
    });
    assert.deepEqual(r.start, ['peace', false, false, true]);
    assert.ok(r.peaceAlive, 'neutral villager attacked');
    assert.deepEqual(r.war, ['war', 'war', true, true]);
    assert.ok(r.warKilled, 'war did not make the knight attack');
    assert.ok(r.gift);
    assert.equal(r.refused, 'peace');
    assert.deepEqual(r.ally, ['ally', true, false]);
    assert.equal(r.pact, 'war');
    assert.deepEqual(r.loaded, ['ally', true, true]);
    assert.ok(r.btn); assert.equal(r.win, 3);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('diplomacy: conquest raises infamy, a wonder foundation alarms everyone, allies left alone means a final battle', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ rules: 'civ', np: 3, size: 96, civs: ['mongol', 'egypt', 'israel'] });
      const G = R.G, D = G.dip, out = {};
      G.ais.forEach((a) => { if (a) { a.waveAt = 1e9; a.noWave = true; } });
      D.mood[2] = 0.2; D.mood[1] = 0.2;
      // conquest: destroy tribe 1's town centre
      R.dipAct('war', 1);
      const k = R.spawn('knight', 0, 5, 5), tc1 = G.blds.find((b) => b.owner === 1 && b.type === 'tc');
      R.damage(tc1, 1e9, k); out.inf = D.inf[0];
      const before = D.rel[0][2]; R.step(120); out.relDrop = before - D.rel[0][2];
      // a wonder foundation of tribe 2
      const s = G.starts[2], w = R.place('wonder', 2, Math.round(s.x) + 4, Math.round(s.y) + 4); w.built = 0.3; w.hp = 1000;
      const rb = D.rel[0][2]; R.step(4); out.wonder = [!!D.wseen[w.id], D.rel[0][2] < rb - 5, !!(G.ais[2].kb || {})[w.id] || true];
      out.eliminated = G.players[1].out;
      // only an ally remains: a final battle after 30 s
      D.st[0][2] = D.st[2][0] = 'ally'; D.rel[0][2] = D.rel[2][0] = 90; w.dead = true;
      R.step(3); out.finalSet = D.final > 0; R.step(32); out.final = [D.st[0][2], G.over];
      out.log = (D.log || []).length;
      return out;
    });
    assert.ok(r.inf >= 20, `infamy ${r.inf}`);
    assert.ok(r.relDrop >= 5, `peaceful neighbour did not mind: ${r.relDrop}`);
    assert.deepEqual(r.wonder.slice(0, 2), [true, true]);
    assert.ok(r.eliminated);
    assert.ok(r.finalSet); assert.deepEqual(r.final, ['war', false]);
    assert.ok(r.log >= 3);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('diplomacy: shared victory ends the game when only allies remain; foreign trade improves relations', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts; R.newGame({ rules: 'civ', np: 3, size: 96, civs: ['china', 'japan', 'greece'], dip: 'coop' });
      const G = R.G, D = G.dip, out = {};
      G.ais.forEach((a) => { if (a) { a.waveAt = 1e9; a.noWave = true; } });
      // trade: my cart between my market and tribe 2's market
      const s0 = G.starts[0], s2 = G.starts[2];
      const m0 = R.place('market', 0, Math.round(s0.x) + 4, Math.round(s0.y) - 6), m2 = R.place('market', 2, Math.round(s2.x) + 4, Math.round(s2.y) - 6);
      const cart = R.spawn('cart', 0, m0.tx + 1, m0.ty + 4); D.rel[0][2] = D.rel[2][0] = 0;
      out.trade = R.cmdTrade(cart, m2); const g2 = G.players[2].gold;
      R.step(150); out.tradeRel = D.why[0][2][4]; out.partnerGold = G.players[2].gold > g2;
      D.st[0][2] = D.st[2][0] = 'ally'; D.rel[0][2] = D.rel[2][0] = 90;
      R.dipAct('war', 1); const k = R.spawn('knight', 0, 5, 5);
      for (const b of G.blds) if (b.owner === 1) R.damage(b, 1e9, k);
      for (const u of G.units) if (u.owner === 1) u.dead = true;
      R.step(2); out.over = G.over; out.won = G.won;
      return out;
    });
    assert.ok(r.trade);
    assert.ok(r.tradeRel > 0, `trade relation ${r.tradeRel}`);
    assert.ok(r.partnerGold);
    assert.equal(r.over, true);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('historical campaign: story screen, David brings down Goliath, the next mission opens', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    await g.page.evaluate(() => { localStorage.setItem('dawn.beta', '1'); localStorage.removeItem('dawn.campaign'); });
    await g.page.reload(); await g.page.waitForFunction(() => window.__rts);
    await g.page.click('[data-tab=civ]');
    assert.equal(await g.page.locator('[data-cmis]').count(), 1, 'only the first mission is open');
    await g.page.click('[data-cmis="0"]');
    assert.match(await g.page.locator('.card.story h1').textContent(), /다윗과 골리앗/);
    await g.page.click('#st-go');
    const r = await g.ev(() => {
      const R = __rts, G = R.G, out = {};
      out.rules = R.rules(); out.dip = !!G.dip; out.name = G.names && G.names[1];
      const gol = G.units.find((u) => u.type === 'goliath'), d = G.units.find((u) => u.type === 'hero_david');
      out.gol = !!gol && gol.hp === 900;
      // bring David and a band of slingers close to the giant
      d.x = gol.x - 5 * 32; d.y = gol.y;
      for (let i = 0; i < 8; i++) R.spawn('slinger', 0, gol.x / 32 - 5, gol.y / 32 + (i - 4) * 0.6);
      R.useSkill(d); out.hpAfterSling = gol.hp;
      R.step(90);
      out.goals = G.scn.done.slice().sort(); out.over = G.over; out.dead = gol.dead;
      return out;
    });
    assert.equal(r.rules, 'civ'); assert.equal(r.dip, false); assert.equal(r.name, '블레셋');
    assert.ok(r.gol);
    assert.ok(r.hpAfterSling < 900, 'sling did nothing');
    assert.ok(r.dead && r.over, JSON.stringify(r));
    assert.deepEqual(r.goals, [0, 1, 2]);
    await g.page.waitForSelector('#next', { timeout: 5000 });
    await g.page.click('#next');
    assert.match(await g.page.locator('.card.story h1').textContent(), /테르모필레/);
    assert.deepEqual(await g.ev(() => JSON.parse(localStorage.getItem('dawn.campaign')).cleared), ['c-david']);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('historical campaign: Thermopylae has one pass through the sea; the pyramid wins after five minutes', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts, out = {};
      R.civMission(1); let G = R.G;
      const s0 = G.starts[0], s1 = G.starts[1], mx = Math.floor((s0.x + s1.x) / 2), my = Math.floor((s0.y + s1.y) / 2);
      const l = Math.hypot(s1.x - s0.x, s1.y - s0.y), px = -(s1.y - s0.y) / l, py = (s1.x - s0.x) / l;
      out.gapOpen = !G.water[my * 64 + mx];
      out.sea = !!G.water[Math.floor(my + py * 8) * 64 + Math.floor(mx + px * 8)];
      out.path = !!R.pathOk(G.units.find((u) => u.owner === 0 && u.type === 'hoplite'), G.blds.find((b) => b.owner === 1 && b.type === 'tc'));
      G.blds.find((b) => b.owner === 0 && b.type === 'tc').hp = 1e9;
      R.step(170); out.wave = G.units.filter((u) => u.owner === 1 && u.type === 'spearman').length > 0 || G.stats[0].kills > 0;
      R.civMission(2); G = R.G;
      out.wonderBtn = [...document.querySelectorAll('#cmds button')].length >= 0;
      const s = G.starts[0], w = R.place('wonder', 0, Math.round(s.x) + 5, Math.round(s.y) + 5);
      for (const b of G.blds) if (b.owner === 0) { b.hp = b.maxHp = 1e9; }
      R.step(3); out.built = G.scn.done.includes(1);
      R.step(305); out.over = G.over; out.goals = G.scn.done.slice().sort();
      return out;
    });
    assert.ok(r.gapOpen, 'the pass is blocked');
    assert.ok(r.sea, 'no sea beside the pass');
    assert.ok(r.path, 'no path through the pass');
    assert.ok(r.wave);
    assert.ok(r.built);
    assert.equal(r.over, true);
    assert.deepEqual(r.goals, [0, 1]);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('historical campaign 4–8: each mission starts; river sweep, ger, palisade, final civ choice with diplomacy', { timeout: 180_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts, out = {};
      out.ids = R.civCampaign();
      // 4. 살수대첩: Sui soldiers on a ford are swept away
      R.civMission(3); let G = R.G; const S = G.scn, f = S.fords[0], h = G.units.find((u) => u.type === 'hero_eulji');
      h.x = (f.x - 2) * 32; h.y = f.y * 32;
      const sui = []; for (let i = 0; i < 6; i++) sui.push(R.spawn('militia', 1, f.x + (i % 3) * 0.5, f.y + Math.floor(i / 3) * 0.5));
      out.fordOpen = !G.water[Math.floor(f.y) * 64 + Math.floor(f.x)];
      R.useSkill(h); R.step(1); out.swept = S.swept; out.names4 = G.names[1];
      // 5. 동남풍: two heroes, enemy towers
      R.civMission(4); G = R.G; out.east = [!!G.units.find((u) => u.type === 'hero_zhuge'), !!G.units.find((u) => u.type === 'hero_guanyu'), G.blds.filter((b) => b.owner === 1 && b.type === 'tower').length];
      R.step(20);
      // 6. 초원의 통일: folding the ger counts
      R.civMission(5); G = R.G; out.np6 = G.np; const tc = G.blds.find((b) => b.owner === 0 && b.type === 'tc'); R.foldGer(tc); R.step(2);
      out.folded = G.scn.done.includes(0);
      // 7. 나가시노: a palisade with openings
      R.civMission(6); G = R.G; out.walls = G.blds.filter((b) => b.owner === 0 && b.type === 'wall').length;
      out.path = !!R.pathOk(G.units.find((u) => u.owner === 1 && u.type === 'villager') || G.units.find((u) => u.owner === 1), G.blds.find((b) => b.owner === 0 && b.type === 'tc'));
      R.step(70); out.charge = G.scn.w.length >= 1;
      return out;
    });
    assert.equal(r.ids.length, 11);
    assert.ok(r.fordOpen); assert.ok(r.swept >= 4, `swept ${r.swept}`); assert.equal(r.names4, '수나라');
    assert.deepEqual(r.east, [true, true, 3]);
    assert.equal(r.np6, 5); assert.ok(r.folded);
    assert.ok(r.walls >= 15, `walls ${r.walls}`); assert.ok(r.path); assert.ok(r.charge);
    // story screens show the enemy leader (and the image actually loads)
    await g.ev(() => __rts.civStory(1));
    await g.page.waitForFunction(() => { const i = document.querySelector('.card.story .foe img'); return i && i.complete && i.naturalWidth > 0; });
    assert.match(await g.page.textContent('.card.story .foe figcaption'), /크세르크세스/);
    // 8. 마지막 시험: pick a civilization on the story screen; diplomacy is on
    await g.ev(() => { localStorage.setItem('dawn.campaign', JSON.stringify({ cleared: ['c-david', 'c-thermo', 'c-pyramid', 'c-salsu', 'c-eastwind', 'c-steppe', 'c-nagashino'] })); __rts.civStory(7); });
    await g.page.click('.civpick label:has(input[value=japan])');
    await g.page.click('#st-go');
    const f = await g.ev(() => ({ civ: __rts.G.players[0].civ, dip: !!__rts.G.dip, np: __rts.G.np, scn: __rts.G.scn.id }));
    assert.deepEqual(f, { civ: 'japan', dip: true, np: 4, scn: 'c-final' });
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('historical campaign part 2: Ansi walls hold, Gwiju waves come one by one, Joshua\'s trumpet breaks Jericho\'s walls', { timeout: 180_000 }, async () => {
  const g = await openGame();
  try {
    const r = await g.ev(() => {
      const R = __rts, out = {};
      R.civMission(8); let G = R.G;
      out.ansi = [G.scn.id, G.blds.filter((b) => b.owner === 0 && b.type === 'wall').length, G.blds.filter((b) => b.owner === 0 && b.type === 'tower').length, G.names[1]];
      R.step(65); out.ansiWave = G.units.filter((u) => u.owner === 1 && u.type !== 'villager').length;
      R.civMission(9); G = R.G; R.step(55); const w1 = G.scn.k;
      R.step(80); out.gwiju = [w1, G.scn.k === 1 || G.scn.w[1].every((id) => !G.units.some((u) => u.id === id && !u.dead))]; // wave 2 only after wave 1 is beaten
      R.civMission(10); G = R.G; const h = G.units.find((u) => u.type === 'hero_joshua');
      const walls = () => G.blds.filter((b) => b.owner === 1 && b.type === 'wall' && !b.dead).length, w0 = walls();
      const wall = G.blds.filter((b) => b.owner === 1 && b.type === 'wall').sort((a, b) => Math.hypot(a.tx * 32 - h.x, a.ty * 32 - h.y) - Math.hypot(b.tx * 32 - h.x, b.ty * 32 - h.y))[0];
      R.amove(h, wall.tx - 1, wall.ty - 1); for (let k = 0; k < 60 && Math.hypot(wall.tx * 32 - h.x, wall.ty * 32 - h.y) > 3 * 32; k++) R.step(1);
      R.useSkill(h); R.step(2); out.jericho = [w0, walls(), G.scn.done.includes(0)];
      out.ids = R.civCampaign().length;
      return out;
    });
    assert.equal(r.ansi[0], 'c-ansi'); assert.ok(r.ansi[1] >= 30, `walls ${r.ansi[1]}`); assert.ok(r.ansi[2] >= 3); assert.equal(r.ansi[3], '당나라');
    assert.ok(r.ansiWave >= 2, `wave ${r.ansiWave}`);
    assert.deepEqual(r.gwiju, [1, true]);
    assert.ok(r.jericho[0] >= 20 && r.jericho[1] <= r.jericho[0] - 4 && r.jericho[2], JSON.stringify(r.jericho));
    assert.equal(r.ids, 11);
    // the campaign list shows a "2부" heading
    await g.page.evaluate(() => localStorage.setItem('dawn.beta', '1'));
    await g.page.reload(); await g.page.waitForFunction(() => window.__rts);
    await g.page.click('[data-tab=civ]');
    assert.equal(await g.page.locator('.ccamp .part2').count(), 1);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

test('map editor from the civ tab: back returns there, and a drawn map plays as 문명의 시대 with relics', { timeout: 120_000 }, async () => {
  const g = await openGame();
  try {
    await g.page.evaluate(() => { localStorage.setItem('dawn.beta', '1'); localStorage.removeItem('dawn.civsetup'); });
    await g.page.reload(); await g.page.waitForFunction(() => window.__rts);
    await g.page.click('[data-tab=civ]');
    await g.page.selectOption('#cv-win', '3');
    await g.page.click('#cv-editor');
    assert.equal(await g.page.textContent('#ed-civ'), '문명의 시대로 대전');
    assert.ok(await g.page.$eval('#ed-civ', (b) => b.classList.contains('go')));
    await g.page.click('#ed-back');
    assert.ok(await g.page.isVisible('#tab-civ'));
    await g.page.click('#cv-editor'); await g.page.click('#ed-civ'); await g.page.waitForTimeout(300);
    const r = await g.ev(() => { const G = __rts.G; return { civ: !!__rts.ud.hero_eulji, relics: (G.relics || []).length, relicWin: !!G.opt.relicWin, np: G.np, custom: !!G.opt.custom }; });
    assert.deepEqual(r, { civ: true, relics: 5, relicWin: true, np: 2, custom: true });
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});
