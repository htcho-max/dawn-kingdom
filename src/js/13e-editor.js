'use strict';
// ---------- 지도 만들기: paint land, water, forest, gold, berries and starting points, then play on it ----------
// Maps live in this browser (dawn.maps). A map: {name,size,mtype,w (water RLE),t (trees RLE),m [[x,y]] mines,b [[x,y]] berries,s [[x,y]] starts}.
const ED_TOOLS=[['land','땅','#6f9a46'],['water','물','#3c7f9c'],['tree','숲','#2f5a2a'],['mine','금광','#e3b23c'],['berry','열매','#c8465c'],['start','시작 위치','#f4ecd4'],['erase','지우개','#8a7a62']];
const rleEnc=a=>{let out='',v=a[0],n=0;for(let i=0;i<=a.length;i++){if(i<a.length&&a[i]===v){n++;continue}out+=(out?',':'')+v+'x'+n;v=a[i];n=1}return out};
const rleDec=(s,n)=>{const a=new Uint8Array(n);let i=0;for(const p of (s||'').split(',')){if(!p)continue;const [v,c]=p.split('x').map(Number);a.fill(v,i,i+c);i+=c}return a};
function edMaps(){try{return JSON.parse(localStorage.getItem('dawn.maps')||'[]')||[]}catch(e){return[]}}
function edSaveMaps(l){try{localStorage.setItem('dawn.maps',JSON.stringify(l));return true}catch(e){toast('저장 공간이 부족합니다',true);return false}}
let ED=null;
function edNew(size){const n=size*size;ED={name:'내 지도',size,mtype:'grass',water:new Uint8Array(n),tree:new Uint8Array(n),mines:[],berries:[],starts:[[8,8],[size-9,size-9]],tool:'land',brush:3,dirty:false}}
function edLoad(m){const n=m.size*m.size;ED={name:m.name,size:m.size,mtype:m.mtype||'grass',water:rleDec(m.w,n),tree:rleDec(m.t,n),mines:m.m||[],berries:m.b||[],starts:m.s||[],tool:'land',brush:3,dirty:false}}
function edPack(){return{name:ED.name,size:ED.size,mtype:ED.mtype,w:rleEnc(ED.water),t:rleEnc(ED.tree),m:ED.mines,b:ED.berries,s:ED.starts}}
let ED_FROM='free'; // which start tab opened the editor (back button, which play button leads)
function editorOpen(from){
  if(from)ED_FROM=from;
  if(!ED)edNew(64);
  const maps=edMaps();overlay.hidden=false;started=false;
  overlay.innerHTML=`<div class="card editor"><h1>지도 만들기</h1>
    <div class="edbar">${ED_TOOLS.map(([k,l,c])=>`<button class="ghost sm edt${ED.tool===k?' on':''}" data-tool="${k}"><i style="background:${c}"></i>${l}</button>`).join('')}</div>
    <div class="edbar"><span>붓 크기</span>${[1,3,5,9].map(b=>`<button class="ghost sm edb${ED.brush===b?' on':''}" data-brush="${b}">${b}</button>`).join('')}
      <label class="field inl">지형 색<select id="ed-mt">${['grass','forest','desert'].map(k=>`<option value="${k}" ${ED.mtype===k?'selected':''}>${MTYPES[k].name}</option>`).join('')}</select></label></div>
    <div class="edwrap"><canvas id="ed-cv" width="576" height="576" aria-label="지도 그리기 판"></canvas></div>
    <p class="note" id="ed-info"></p>
    <div class="setrow"><label class="field">이름<input id="ed-name" maxlength="20" value="${ED.name.replace(/"/g,'')}"></label>
      <label class="field">새 지도 크기<select id="ed-size">${[64,96,128].map(s=>`<option value="${s}" ${ED.size===s?'selected':''}>${MAPS[s].name} ${s}×${s}</option>`).join('')}</select></label>
      <label class="field">저장한 지도<select id="ed-list"><option value="">— 고르기 —</option>${maps.map((m,i)=>`<option value="${i}">${m.name} (${m.size}, ${m.s.length}부족)</option>`).join('')}</select></label></div>
    <div class="row">${BETA&&ED_FROM==='civ'?'<button class="go" id="ed-civ">문명의 시대로 대전</button><button class="ghost" id="ed-play">클래식으로 대전</button>':`<button class="go" id="ed-play">이 지도로 대전</button>${BETA?'<button class="ghost" id="ed-civ">문명의 시대로 대전</button>':''}`}<button class="ghost" id="ed-save">저장</button><button class="ghost" id="ed-new">새로 만들기</button><button class="ghost" id="ed-del">지우기</button><button class="ghost" id="ed-back">돌아가기</button></div></div>`;
  const cv=$('#ed-cv'),g=cv.getContext('2d');
  const draw=()=>{const S=ED.size,c=cv.width/S;g.fillStyle=ED.mtype==='desert'?'#c9a86a':ED.mtype==='forest'?'#4f7a34':'#6f9a46';g.fillRect(0,0,cv.width,cv.height);
    for(let i=0;i<S*S;i++){const x=i%S,y=(i/S)|0;if(ED.water[i]){g.fillStyle='#3c7f9c';g.fillRect(x*c,y*c,c+0.5,c+0.5)}else if(ED.tree[i]){g.fillStyle='#2f5a2a';g.fillRect(x*c,y*c,c+0.5,c+0.5)}}
    for(const [x,y] of ED.berries){g.fillStyle='#c8465c';g.fillRect(x*c,y*c,c,c)}
    for(const [x,y] of ED.mines){g.fillStyle='#e3b23c';g.fillRect(x*c,y*c,c*2,c*2);g.strokeStyle='#5a4214';g.strokeRect(x*c+.5,y*c+.5,c*2-1,c*2-1)}
    ED.starts.forEach(([x,y],k)=>{g.fillStyle=OWN[k].c;g.beginPath();g.arc((x+.5)*c,(y+.5)*c,Math.max(7,c*2),0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.fillStyle='#fff';g.font=`700 ${Math.max(10,c*2)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(k+1,(x+.5)*c,(y+.5)*c+1)});
    $('#ed-info').textContent=`${ED.size}×${ED.size} · 시작 위치 ${ED.starts.length}개(2~8) · 금광 ${ED.mines.length} · 열매 ${ED.berries.length} — 시작 위치는 눌러서 놓고, 다시 누르면 지웁니다. 마을 둘레는 게임이 비워 두고, 마을마다 열매·금광 2개·나무가 없으면 알아서 놓아 줍니다.${ED.dirty?' · 저장 안 됨':''}`};
  const at=e=>{const r=cv.getBoundingClientRect(),S=ED.size;return{x:Math.floor((e.clientX-r.left)/r.width*S),y:Math.floor((e.clientY-r.top)/r.height*S)}};
  const paint=(p,first)=>{const S=ED.size,t=ED.tool;if(p.x<0||p.y<0||p.x>=S||p.y>=S)return;ED.dirty=true;
    if(t==='start'){if(!first)return;const k=ED.starts.findIndex(([x,y])=>Math.hypot(x-p.x,y-p.y)<3);if(k>=0)ED.starts.splice(k,1);else if(ED.starts.length<8)ED.starts.push([p.x,p.y]);else toast('시작 위치는 8개까지입니다',true);return}
    if(t==='mine'){if(!first)return;const k=ED.mines.findIndex(([x,y])=>p.x>=x-1&&p.x<=x+1&&p.y>=y-1&&p.y<=y+1);if(k>=0)ED.mines.splice(k,1);else ED.mines.push([Math.min(S-2,p.x),Math.min(S-2,p.y)]);return}
    const r=(ED.brush-1)/2;
    for(let y=Math.ceil(p.y-r);y<=p.y+r;y++)for(let x=Math.ceil(p.x-r);x<=p.x+r;x++){if(x<0||y<0||x>=S||y>=S||Math.hypot(x-p.x,y-p.y)>r+0.3)continue;const i=y*S+x;
      if(t==='berry'){if(!ED.berries.some(([a,b])=>a===x&&b===y))ED.berries.push([x,y]);ED.water[i]=0;ED.tree[i]=0;continue}
      ED.water[i]=t==='water'?1:0;ED.tree[i]=t==='tree'?1:0;
      if(t==='erase'||t==='water'||t==='land'){ED.berries=ED.berries.filter(([a,b])=>a!==x||b!==y);if(t!=='land')ED.mines=ED.mines.filter(([a,b])=>!(x>=a&&x<=a+1&&y>=b&&y<=b+1))}}};
  let down=false;
  cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);paint(at(e),true);draw()};
  cv.onpointermove=e=>{if(!down)return;paint(at(e),false);draw()};
  cv.onpointerup=cv.onpointercancel=()=>{down=false};
  overlay.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{ED.tool=b.dataset.tool;overlay.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('on',x===b))});
  overlay.querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>{ED.brush=+b.dataset.brush;overlay.querySelectorAll('[data-brush]').forEach(x=>x.classList.toggle('on',x===b))});
  $('#ed-mt').onchange=e=>{ED.mtype=e.target.value;ED.dirty=true;draw()};
  $('#ed-name').oninput=e=>{ED.name=e.target.value.trim()||'내 지도'};
  $('#ed-new').onclick=()=>{if(ED.dirty&&!confirmArm('ed-new','그리던 지도를 버리려면 한 번 더 누르세요'))return;edNew(+$('#ed-size').value);editorOpen()};
  $('#ed-list').onchange=e=>{const m=edMaps()[+e.target.value];if(m){edLoad(m);editorOpen()}};
  $('#ed-save').onclick=()=>{const l=edMaps(),k=l.findIndex(m=>m.name===ED.name),p=edPack();if(k>=0)l[k]=p;else l.push(p);if(edSaveMaps(l)){ED.dirty=false;toast(`「${ED.name}」을(를) 저장했습니다`);editorOpen()}};
  $('#ed-del').onclick=()=>{const l=edMaps(),k=l.findIndex(m=>m.name===ED.name);if(k<0){toast('저장한 지도가 아닙니다',true);return}if(!confirmArm('ed-del',`「${ED.name}」을(를) 지우려면 한 번 더 누르세요`))return;l.splice(k,1);edSaveMaps(l);edNew(ED.size);editorOpen()};
  $('#ed-back').onclick=()=>showStart(ED_FROM==='civ'&&BETA?'civ':'free');
  const play=rules=>{if(ED.starts.length<2){toast('시작 위치를 2개 이상 놓으세요',true);return}
    const bad=edUnreachable();if(bad&&!confirmArm('ed-play-'+rules,'걸어서 서로 닿지 않는 시작 위치가 있습니다. 그래도 시작하려면 한 번 더 누르세요'))return;
    let pref={};try{pref=JSON.parse(localStorage.getItem(rules==='civ'?'dawn.civsetup':'dawn.setup')||'{}')}catch(e){}
    const np=ED.starts.length,diff=pref.diff||'normal',opt={rules,custom:edPack(),size:ED.size,np,mtype:ED.mtype,diff,night:pref.night!==false,layout:'ring',teams:'ffa',
      teamList:Array.from({length:np},()=>'solo'),diffs:Array.from({length:np},()=>diff),civs:Array.from({length:np},(_,i)=>rules==='civ'&&i===0&&pref.civ?pref.civ:'random'),dip:rules==='civ'?(pref.dip||'on'):undefined,wonderWin:pref.wonderWin!==false,relicWin:rules==='civ'&&!!pref.relicWin};
    audioInit();overlay.hidden=true;started=true;newGame(opt);resize();toast(`「${ED.name}」에서 시작합니다`)};
  $('#ed-play').onclick=()=>play('classic');{const c=$('#ed-civ');if(c)c.onclick=()=>play('civ')}
  draw();
}
let edArm={k:'',t:0};
function confirmArm(k,msg){if(edArm.k===k&&performance.now()-edArm.t<4000){edArm.k='';return true}edArm={k,t:performance.now()};toast(msg,true);return false}
// can every starting point walk to the first one? (water and forest block)
function edUnreachable(){
  const S=ED.size,seen=new Uint8Array(S*S),[sx,sy]=ED.starts[0],q=[sy*S+sx];seen[q[0]]=1;
  const open=(x,y)=>{const i=y*S+x;if(ED.water[i]||ED.tree[i])return Math.min(...ED.starts.map(([a,b])=>Math.hypot(a-x,b-y)))<4;return true};
  while(q.length){const c=q.pop(),x=c%S,y=(c/S)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=S||Y>=S)continue;const i=Y*S+X;if(!seen[i]&&open(X,Y)){seen[i]=1;q.push(i)}}}
  return ED.starts.some(([x,y])=>!seen[y*S+x]);
}
// newGame with opt.custom: the drawn map instead of a generated one
function genCustom(c){
  const S=c.size,M=MW;G.water=rleDec(c.w,N);const tree=rleDec(c.t,N);G.road=new Uint8Array(N);
  G.starts=c.s.slice(0,G.np).map(([x,y])=>({x:Math.max(4,Math.min(M-5,x))+0.5,y:Math.max(4,Math.min(M-5,y))+0.5}));
  for(const s0 of G.starts)for(let y=0;y<M;y++)for(let x=0;x<M;x++)if((x+.5-s0.x)**2+(y+.5-s0.y)**2<=16){tree[idx(x,y)]=0;G.water[idx(x,y)]=0}
  for(let i=0;i<N;i++)if(G.water[i]){tree[i]=0;G.block[i]=WATER;G.place[i]=WATER}
  for(const [x,y] of c.m||[])placeRes('mine',x,y,800);
  for(const [x,y] of c.b||[])placeRes('berry',x,y,125);
  for(let i=0;i<N;i++)if(tree[i])placeRes('tree',i%M,(i/M)|0,100);
  // every town gets the usual start (berries, two gold mines, a little wood) unless the drawing already put them close by
  const near=(sub,x,y,amt)=>{for(let r=0;r<7;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(placeRes(sub,Math.round(x+dx),Math.round(y+dy),amt))return true}return false};
  const cx=M/2,cy=M/2;
  for(const s0 of G.starts){const has=(sub,d)=>G.res.filter(r=>r.sub===sub&&Math.hypot(r.tx-s0.x,r.ty-s0.y)<d).length,away=Math.atan2(s0.y-cy,s0.x-cx),at=(a,d)=>({x:s0.x+Math.cos(a)*d,y:s0.y+Math.sin(a)*d});
    if(has('berry',9)<3){const b=at(away+1.35,6.5);for(const [dx,dy] of [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]])placeRes('berry',Math.round(b.x)+dx-1,Math.round(b.y)+dy-1,125)}
    for(let k=has('mine',11);k<2;k++){const g=at(away+(k?Math.PI*0.88:-1.45),7.5);near('mine',g.x-1,g.y-1,800)}
    if(has('tree',13)<12)for(let a=-0.7;a<=0.7;a+=0.1)for(let d=9.5;d<=11.5;d+=1){const q=at(away+a,d);placeRes('tree',Math.round(q.x),Math.round(q.y),100)}}
}
