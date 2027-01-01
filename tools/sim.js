// Pruebas del motor: invariantes de reglas y fuerza relativa de los niveles de IA.
// Uso: node tools/sim.js [partidas] [n] [nivelPareja0] [nivelPareja1]
const G=require('../engine.js');
const [N=40,n=4,l0='dificil',l1='normal']=process.argv.slice(2);
const rand=G.mulberry(12345);
let errors=0;const fail=m=>{errors++;if(errors<10)console.error('ERROR:',m);};
function playMatch(n,levels){const M=G.newMatch(n,{rand});let hands=0,vueltasHands=0;
  while(M.winner<0&&hands<20){const H=G.startHand(M,rand);hands++;if(M.vueltas)vueltasHands++;
    const all=[...H.hands.flat(),...H.stock];if(new Set(all).size!==40)fail('reparto no tiene 40 cartas distintas');
    if(H.hands.some(h=>h.length!==6))fail('mano sin 6 cartas');
    let guard=0;
    while(H.phase!=='end'&&M.winner<0&&guard++<500){
      if(H.phase==='play'){const p=H.turn;const c=G.botPlay(H,p,M,levels[p%2],rand);
        if(!G.legal(H,p).includes(c))fail('jugada ilegal');G.play(H,p,c);}
      else if(H.phase==='trick'){const r=G.resolveTrick(H);G.checkReach(M,()=>true);
        if(M.winner<0&&H.phase==='window'){for(const q of G.mates(n,r.w))G.botWindow(H,q);G.checkReach(M,()=>true);if(M.winner<0)G.closeWindow(H);}}
    }
    if(M.winner<0||H.over){ if(H.over&&M.winner<0){const tot=H.pts[0]+H.pts[1];if(tot!==130)fail('puntos de cartas '+tot+' != 130');}
      if(M.reason!=='declara')G.finishHand(M); else G.finishHand(M);}
  }
  return {M,hands,vueltasHands};}
const wins=[0,0];let vu=0,tot=0,reasons={};
const t0=Date.now();
for(let i=0;i<N;i++){const lv=i%2?[l1,l0]:[l0,l1];const {M,hands,vueltasHands}=playMatch(+n,lv);
  const wl=lv[M.winner]===l0&&lv[0]!==lv[1]?0:(lv[M.winner]===l1?1:0);wins[lv[M.winner]===l0?0:1]++;vu+=vueltasHands;tot+=hands;reasons[M.reason]=(reasons[M.reason]||0)+1;
  if(M.reason==='declara'&&!(M.scores[M.winner]>=101))fail('declara sin 101: '+M.scores);
}
console.log(`${N} partidas, ${n} jugadores: ${l0} ${wins[0]} – ${wins[1]} ${l1}. Manos por partida ${(tot/N).toFixed(2)}, de vueltas ${vu}. Motivos:`,reasons,`errores ${errors}. ${((Date.now()-t0)/1000).toFixed(1)}s`);
