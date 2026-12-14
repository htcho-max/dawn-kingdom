'use strict';
// ---------- rule sets ----------
// The engine runs one rule set at a time. 'classic' is the original game, kept exactly
// as it was; 'civ' (문명의 시대) swaps in its own units, buildings, research and nations.
// Rule tables are shared objects that other code reads directly, so switching replaces
// their contents in place.
let RULES='classic',LINES=null;
const RULESETS={};
const snapRules=()=>({UD:{...UD},BD:{...BD},TD:{...TD},CIV:{...CIV},AGE_N:AGE_N.slice(),BUILD_PAGES:BUILD_PAGES.map(p=>p.slice()),LINES:null});
RULESETS.classic=snapRules();
const setObj=(o,n)=>{for(const k of Object.keys(o))delete o[k];Object.assign(o,n)};
const setArr=(a,n)=>{a.splice(0,a.length,...n)};
function applyRules(key){
  const R=RULESETS[key]||RULESETS.classic;
  setObj(UD,R.UD);setObj(BD,R.BD);setObj(TD,R.TD);setObj(CIV,R.CIV);
  setArr(AGE_N,R.AGE_N);setArr(BUILD_PAGES,R.BUILD_PAGES.map(p=>p.slice()));setArr(CIV_KEYS,Object.keys(R.CIV));
  LINES=R.LINES;RULES=RULESETS[key]?key:'classic';
}
// the base unit of an upgrade line (spearman for pikeman, …), for AI weights and the like
function lineBase(t){if(!LINES)return t;for(const k in LINES)if(LINES[k].includes(t))return k;return t}
const isHero=t=>!!(UD[t]&&UD[t].hero);
