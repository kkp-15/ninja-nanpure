// ナンプレの問題を作る部分。遊ぶ画面（/）と印刷のページ（/print/）の両方がこれを読む。
// 注意: 作り方を変えると、すでに印刷した紙の「番号」から出る答えが変わってしまう。変えるときは print/ の番号の先頭の数字も変えること
// ===== 問題づくり（盤を作る→答えが1つのまま数字を抜く→解くのに要る手筋で難しさを判定） =====
const GEN_SRC = `
const ALL=0x3FE; // ビット1..9
const ROW=[],COL=[],BOX=[],PEERS=[],UNITS=[];
for(let i=0;i<81;i++){ROW[i]=(i/9)|0;COL[i]=i%9;BOX[i]=((ROW[i]/3)|0)*3+((COL[i]/3)|0);}
for(let u=0;u<9;u++){const r=[],c=[],b=[];for(let i=0;i<81;i++){if(ROW[i]===u)r.push(i);if(COL[i]===u)c.push(i);if(BOX[i]===u)b.push(i);}UNITS.push(r,c,b);}
for(let i=0;i<81;i++){const s=new Set();for(let j=0;j<81;j++)if(j!==i&&(ROW[i]===ROW[j]||COL[i]===COL[j]||BOX[i]===BOX[j]))s.add(j);PEERS[i]=[...s];}
const bits=m=>{let n=0;while(m){m&=m-1;n++;}return n;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
// 解の数を数える（limit で打ち切り）
function count(g,limit){
  const r=new Int32Array(9),c=new Int32Array(9),b=new Int32Array(9);g=g.slice();
  for(let i=0;i<81;i++)if(g[i]){const m=1<<g[i];r[ROW[i]]|=m;c[COL[i]]|=m;b[BOX[i]]|=m;}
  let n=0;
  (function go(){
    if(n>=limit)return;
    let best=-1,bm=0,bc=10;
    for(let i=0;i<81;i++)if(!g[i]){const m=ALL&~(r[ROW[i]]|c[COL[i]]|b[BOX[i]]);const k=bits(m);if(k<bc){bc=k;best=i;bm=m;if(k<2)break;}}
    if(best<0){n++;return;}
    if(!bc)return;
    for(let v=1;v<=9;v++)if(bm&(1<<v)){const m=1<<v;g[best]=v;r[ROW[best]]|=m;c[COL[best]]|=m;b[BOX[best]]|=m;go();r[ROW[best]]&=~m;c[COL[best]]&=~m;b[BOX[best]]&=~m;g[best]=0;if(n>=limit)return;}
  })();
  return n;
}
function full(){
  const g=new Array(81).fill(0);
  const r=new Int32Array(9),c=new Int32Array(9),b=new Int32Array(9);
  (function go(i){
    if(i===81)return true;
    const m=ALL&~(r[ROW[i]]|c[COL[i]]|b[BOX[i]]);
    for(const v of shuffle([1,2,3,4,5,6,7,8,9]))if(m&(1<<v)){const k=1<<v;g[i]=v;r[ROW[i]]|=k;c[COL[i]]|=k;b[BOX[i]]|=k;if(go(i+1))return true;r[ROW[i]]&=~k;c[COL[i]]&=~k;b[BOX[i]]&=~k;}
    g[i]=0;return false;
  })(0);
  return g;
}
// 人の手筋で解く。戻り値: 1=単独の数字だけ / 2=ペア・ブロックの絞り込みまで / 3=それでは解けない
function grade(p){
  const g=p.slice(),cand=new Array(81).fill(0);
  for(let i=0;i<81;i++)if(!g[i]){let m=ALL;for(const j of PEERS[i])if(g[j])m&=~(1<<g[j]);cand[i]=m;}
  const place=(i,v)=>{g[i]=v;cand[i]=0;for(const j of PEERS[i])cand[j]&=~(1<<v);};
  let level=1;
  for(;;){
    let moved=false;
    for(let i=0;i<81;i++)if(!g[i]&&bits(cand[i])===1){place(i,31-Math.clz32(cand[i]));moved=true;}
    if(moved)continue;
    for(const u of UNITS){for(let v=1;v<=9;v++){const k=1<<v;let at=-1,n=0;for(const i of u){if(g[i]===v){n=-9;break;}if(!g[i]&&(cand[i]&k)){n++;at=i;}}if(n===1){place(at,v);moved=true;}}}
    if(moved)continue;
    if(g.every(x=>x))return level;
    // 2段目: ブロック内の候補が1列/1行にそろう（ポインティング・クレーミング）、ネイキッドペア
    let el=false;
    for(let ui=0;ui<27;ui++){const u=UNITS[ui];for(let v=1;v<=9;v++){const k=1<<v;const cs=u.filter(i=>!g[i]&&(cand[i]&k));if(cs.length<2)continue;
      for(const key of [ROW,COL,BOX]){if(key===(ui%3===0?ROW:ui%3===1?COL:BOX))continue;const t=key[cs[0]];if(cs.every(i=>key[i]===t)){for(let j=0;j<81;j++)if(!g[j]&&key[j]===t&&!cs.includes(j)&&(cand[j]&k)){cand[j]&=~k;el=true;}}}}}
    for(const u of UNITS){const pr=u.filter(i=>!g[i]&&bits(cand[i])===2);for(let a=0;a<pr.length;a++)for(let b2=a+1;b2<pr.length;b2++)if(cand[pr[a]]===cand[pr[b2]]){const m=cand[pr[a]];for(const j of u)if(!g[j]&&j!==pr[a]&&j!==pr[b2]&&(cand[j]&m)){cand[j]&=~m;el=true;}}}
    if(el){level=2;continue;}
    return 3;
  }
}
const SPEC={easy:{min:36,max:40,want:1},normal:{min:28,max:32,want:1},hard:{min:22,max:27,want:2},oni:{min:17,max:26,want:3}};
function make(lv){
  const s=SPEC[lv],t0=Date.now();let fallback=null;
  for(let tries=0;tries<200;tries++){
    const sol=full(),p=sol.slice();
    const order=shuffle([...Array(41).keys()]); // 点対称に2マスずつ抜く
    const target=s.min+((Math.random()*(s.max-s.min+1))|0);
    let clues=81;
    for(const i of order){
      if(clues<=target)break;
      const j=80-i,a=p[i],b=p[j];
      p[i]=0;p[j]=0;
      const ok=count(p,2)===1&&(s.want===3||grade(p)<=s.want);
      if(ok)clues-=(i===j?1:2);else{p[i]=a;p[j]=b;}
    }
    const lvl=grade(p);
    if(lvl===s.want||(s.want===1&&lvl===1)){return {puzzle:p,solution:sol,level:lvl};}
    if(lvl>=2&&s.want===3&&!fallback)fallback={puzzle:p.slice(),solution:sol,level:lvl};
    if(Date.now()-t0>4000&&fallback)return fallback;
  }
  return fallback;
}
onmessage=e=>{const d=e.data;if(d&&d.seed){let a=d.seed>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};postMessage(make(d.lv));}else postMessage(make(d));};
`;

// 今日のミッション：日付から問題を決める（みんな同じ問題）
const TODAY_LV='normal';
function daySeed(t){let h=2166136261;for(const c of 'nanpure'+t){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0||1;}

let worker=null;
try{worker=new Worker(URL.createObjectURL(new Blob([GEN_SRC],{type:'text/javascript'})));}catch(_){}
function generate(lv,seed){
  return new Promise(res=>{
    if(worker){worker.onmessage=e=>res(e.data);worker.postMessage(seed?{lv,seed}:lv);return;}
    // Worker が使えないときは同じ処理をその場で動かす
    let out;const h=new Function('postMessage',GEN_SRC.replace(/^onmessage=/m,'const _h=')+';return _h;')(v=>{out=v;});
    setTimeout(()=>{h({data:seed?{lv,seed}:lv});res(out);},30);
  });
}
