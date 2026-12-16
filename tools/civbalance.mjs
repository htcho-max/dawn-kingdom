// 문명의 시대 balance: AI vs AI 1v1 round robin (player 0 is also played by the AI).
// Usage: npm run build; node tools/civbalance.mjs [worker] [workers] [reps] [minutes] [diff]
import { openGame } from '../tests/helpers.mjs';
const [W = 0, NW = 1, REPS = 2, MIN = 40, DIFF = 'hard'] = process.argv.slice(2).map((v, i) => i < 4 ? +v : v);
const civs = ['korea', 'mongol', 'china', 'japan', 'egypt', 'greece', 'israel'];
const games = [];
for (let i = 0; i < civs.length; i++) for (let j = i + 1; j < civs.length; j++) for (let r = 0; r < REPS; r++) games.push(r % 2 ? [civs[j], civs[i]] : [civs[i], civs[j]]);
const mine = games.filter((_, k) => k % NW === W);
const g = await openGame();
for (const pair of mine) {
  const r = await g.ev(({ pair, MIN, DIFF }) => {
    const R = __rts; R.newGame({ rules: 'civ', np: 2, size: 64, civs: pair, diff: DIFF, dip: 'off', wonderWin: false });
    const G = R.G; G.ais[0] = { waveAt: G.ais[1].waveAt, wave: G.ais[1].wave, flip: false, waves: 0 }; G.aiDiff[0] = DIFF;
    let t = 0; for (; t < MIN * 60 && !G.players.some((P) => P.out); t += 30) R.step(30);
    const sc = (o) => G.units.filter((u) => u.owner === o).reduce((s, u) => s + Object.values(R.ud[u.type].cost).reduce((a, b) => a + b, 0), 0) + G.blds.filter((b) => b.owner === o).length * 150;
    const out = G.players.map((P) => P.out);
    const win = out[0] && !out[1] ? 1 : out[1] && !out[0] ? 0 : (sc(0) > sc(1) * 1.25 ? 0 : sc(1) > sc(0) * 1.25 ? 1 : -1);
    return { pair, win, t: Math.round(t / 60), ko: out.some(Boolean), age: G.players.map((P) => P.age), sc: [sc(0), sc(1)] };
  }, { pair, MIN, DIFF });
  console.log(JSON.stringify(r));
}
await g.close();
