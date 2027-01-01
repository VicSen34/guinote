// Pruebas de las reglas de cuenta (101, 30 de cartas, últimas, vueltas)
const G=require('../engine.js');const assert=require('assert');
function mk(pts,cante,last,scores=[0,0],cards=[0,0],vueltas=false){const M=G.newMatch(4,{rand:()=>0});M.scores=scores;M.cards=cards;M.vueltas=vueltas;
  M.H={pts,cante,last,phase:'end',n:4};return M;}
// 1) primera mano: llega uno solo
let M=mk([80,50],[40,0],1);G.finishHand(M);assert.equal(M.winner,0);assert.equal(M.reason,'llega');
// 2) ambas pasan de 100: gana la de últimas
M=mk([70,60],[40,60],1);G.finishHand(M);assert.equal(M.winner,1);assert.equal(M.reason,'ambas');
// 3) cantes pasan de 101 pero sin 30 de cartas: no gana -> vueltas
M=mk([25,105],[80,0],1);G.finishHand(M);assert.equal(M.winner,1);// el 1 llega con 105
M=mk([25,85],[80,20],1);G.finishHand(M);assert.equal(M.winner,1);// 0 tiene 105 pero 25 cartas; 1 tiene 105 y 85 cartas
M=mk([28,102],[100,0],0);G.finishHand(M);assert.equal(M.winner,1);
M=mk([28,72],[80,0],0);G.finishHand(M);assert.equal(M.winner,-1);assert.equal(M.reason,'sin30');assert.ok(M.vueltas);assert.deepEqual(M.scores,[108,72]);
// 4) nadie llega -> vueltas acumulando
M=mk([60,70],[20,0],1);G.finishHand(M);assert.equal(M.winner,-1);assert.ok(M.vueltas);assert.deepEqual(M.scores,[80,70]);assert.equal(M.dealer,1);
// 5) de vueltas: el primero que llega y lo declara
M=mk([15,10],[0,0],-1,[80,70],[60,70],true);M.H.phase='play';
assert.equal(G.checkReach(M,()=>false),-1);assert.equal(M.reached,-1);
M.H.pts[0]=21;assert.equal(G.checkReach(M,t=>t===1),-1);assert.equal(M.reached,0);// la pareja 0 llega pero no lo declara
M.H.pts[1]=31;assert.equal(G.checkReach(M,t=>t===1),1);assert.equal(M.winner,1);assert.equal(M.reason,'declara');// la 1 llega después y lo declara: gana
// 6) declarar sin tenerlas pierde
M=mk([5,0],[0,0],-1,[80,70],[60,70],true);M.H.phase='play';G.declare(M,0);assert.equal(M.winner,1);assert.equal(M.reason,'falsa');
// 7) reparto: 6 cartas, pinta al fondo, mano a la derecha del que da
const H=G.newHand(4,2,[...Array(40).keys()]);assert.equal(H.lead,3);assert.deepEqual(H.hands[3],[0,1,2,12,13,14]);assert.equal(G.pinta(H),24);assert.equal(H.trump,2);
// 8) arrastre: asistir y montar; con el compañero ganando solo asistir
const A={n:4,trump:0,stock:[],trick:[[0,G.cid(1,4)]],hands:[[],[G.cid(1,2),G.cid(1,1),G.cid(2,1)],[],[]]};
assert.deepEqual(G.legal(A,1),[G.cid(1,1)]);
A.trick=[[3,G.cid(1,4)],[0,G.cid(1,5)]];assert.deepEqual(G.legal(A,1),[G.cid(1,1)]);// gana el rival (0) con el 5: hay que montar con el As
A.trick=[[3,G.cid(1,5)],[0,G.cid(1,4)]];assert.deepEqual(G.legal(A,1).sort(),[G.cid(1,2),G.cid(1,1)].sort());// gana el compañero (3): solo asistir
A.trick=[[3,G.cid(1,5)]];A.hands[1]=[G.cid(1,2),G.cid(1,1)];// 3 es rival de 1? 3%2=1 -> compañero de 1
assert.deepEqual(G.legal(A,1).sort(),[G.cid(1,2),G.cid(1,1)].sort());
// 9) cante tras robar y cambio del 7
const H2=G.newHand(2,1,[...Array(40).keys()]);H2.phase='window';H2.win={team:0,canted:false};H2.hands[0]=[G.cid(H2.trump,12),G.cid(H2.trump,10),G.cid(H2.trump,7)];
assert.deepEqual(G.canteOpts(H2,0),[{s:H2.trump,v:40}]);const old=G.pinta(H2);assert.equal(G.doCambio(H2,0),old);assert.equal(G.pinta(H2),G.cid(H2.trump,7));
assert.equal(G.doCante(H2,0,H2.trump),40);assert.deepEqual(G.canteOpts(H2,0),[]);
console.log('Todas las pruebas de reglas pasan');
