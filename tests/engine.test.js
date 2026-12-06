import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,ROUNDS,hand,outcome,dealerAction,settlement,initial,cards,transition,replay,resumeGuide} from '../public/dealer/assets/engine.js';
const hands=[
 [['A♠','6♥'],17,true,false], [['A♠','6♥','10♣'],17,false,false],
 [['A♠','A♥','9♣'],21,true,false], [['A♠','A♥','9♣','K♦'],21,false,false],
 [['A♠','K♥'],21,true,true], [['7♠','7♥','7♣'],21,false,false],
 [['K♠','Q♥','2♣'],22,false,false], [['J♠','Q♥'],20,false,false],
];
for(const [cs,total,soft,natural] of hands)test(`hand ${cs.join(' ')}`,()=>assert.deepEqual(hand(cs),{total,soft,natural,bust:total>21}));
for(const [p,d,winner] of [
 [['A♠','K♥'],['7♠','7♥','7♣'],'player'],
 [['7♠','7♥','7♣'],['A♠','K♥'],'dealer'],
 [['A♠','K♥'],['A♥','Q♠'],'push'],
 [['10♠','8♣'],['10♥','8♦'],'push'],
 [['10♠','8♣'],['10♥','9♦'],'dealer'],
 [['10♠','9♣'],['10♥','8♦'],'player'],
 [['10♠','8♣'],['10♥','8♦','5♣'],'player'],
 [['10♠','8♣','5♥'],['10♥','8♦','5♣'],'dealer'],
])test(`winner ${p}/${d}`,()=>assert.equal(outcome(p,d),winner));
test('S17 and natural exceptions',()=>{
 assert.equal(dealerAction(['10♠','8♣'],['A♥','6♦']),'settle');
 assert.equal(dealerAction(['10♠','8♣'],['10♥','6♦']),'draw');
 assert.equal(dealerAction(['A♠','K♣'],['10♥','6♦']),'settle');
 assert.equal(dealerAction(['10♠','8♣','6♥'],['10♥','6♦']),'settle');
});
test('payments keep stake and additional profit separate',()=>{
 assert.deepEqual(settlement(['A♠','K♣'],['10♥','9♦']),{winner:'player',stake:20,profit:30,stakeReturned:20,collected:0});
 assert.equal(settlement(['10♠','9♣'],['10♥','8♦']).profit,20);
 assert.deepEqual(settlement(['10♠','8♣'],['10♥','8♦']),{winner:'push',stake:20,profit:0,stakeReturned:20,collected:0});
 assert.equal(settlement(['10♠','8♣'],['10♥','9♦']).collected,20);
 assert.throws(()=>settlement(['A♠','K♣'],['10♥','9♦'],25));
});
function session(onRound=()=>{}){
 let s=initial();const events=[];
 const act=(type,value)=>{const e={type,value,revision:s.revision};const next=transition(s,e);assert.notEqual(s,next,`valid action ${type} in ${s.phase}`);s=next;events.push(e);};
 for(let r=0;r<4;r++){
  for(let i=0;i<4;i++)act('deal');act('reveal');onRound({r,act,get:()=>s});
  while(s.phase==='procedure'){const c=cards(s);act('procedure',dealerAction(c.player,c.dealer));if(s.feedback)act('dismiss');}
  const c=cards(s);act('outcome',outcome(c.player,c.dealer));
  const amount=settlement(c.player,c.dealer).profit||20;
  // Alternate chip combinations are accepted by total, including 25+5.
  if(amount===30){act('chip',25);act('chip',5);}else{act('chip',10);act('chip',10);}
  act('confirm');act('next');
 }
 return {s,e:{version:VERSION,id:'test',started:Date.now(),events}};
}
test('complete tutorial plus three exercises: nine independent skills',()=>{
 const {s,e}=session();assert.equal(s.phase,'done');assert.equal(s.records.length,9);assert.ok(s.records.every(x=>x.independent));assert.deepEqual(replay(e),s);
});
test('one mistake and one hint affect only their corresponding skill',()=>{
 const {s}=session(({r,act})=>{if(r===1){act('procedure','settle');act('dismiss');}if(r===2){act('hint');act('dismiss');}});
 assert.equal(s.records.filter(x=>!x.independent).length,2);
 assert.ok(s.records.filter(x=>x.skill!=='procedure').every(x=>x.independent));
});
test('stale event and out-of-phase action cannot mutate a session',()=>{
 const before=initial();assert.equal(transition(before,{type:'next',revision:0}),before);
 const e={type:'deal',revision:0},after=transition(before,e);assert.equal(transition(after,e),after);assert.equal(before.dealt,0);
});
test('replay rejects expired, future, malformed and incompatible saves',()=>{
 const valid={version:VERSION,id:'test',started:100,events:[]};
 assert.ok(replay(valid,101));assert.equal(replay(valid,86400101),null);
 assert.equal(replay(valid,99),null);assert.equal(replay({...valid,version:'old'},101),null);
 assert.equal(replay({...valid,events:[null]},101),null);
 assert.equal(replay({...valid,events:[{type:'confirm',revision:0}]},101),null);
});
test('wrong settlement keeps chips for manual editing; hint cannot advance',()=>{
 let s={...initial(),round:1,phase:'chips',dealt:4,draws:1};
 const act=(type,value)=>s=transition(s,{type,value,revision:s.revision});
 act('chip',25);act('confirm');assert.equal(s.phase,'chips');assert.equal(s.feedback.kind,'wrong');
 const revision=s.revision;act('chip',5);assert.equal(s.revision,revision);
 act('dismiss');act('undo');act('chip',10);act('chip',10);act('confirm');
 assert.equal(s.phase,'summary');assert.equal(s.records[0].independent,false);
});
test('resume guide shows current round and remaining practices',()=>{
 assert.equal(resumeGuide({round:0}),'お手本から再開・練習は残り3回');
 assert.equal(resumeGuide({round:1}),'練習 1から再開・現在の練習を含めて残り3回');
 assert.equal(resumeGuide({round:3}),'練習 3から再開・現在の練習を含めて残り1回');
 assert.equal(resumeGuide(null),null);assert.equal(resumeGuide({round:9}),null);
});
test('each scripted round has unique physical cards',()=>{for(const r of ROUNDS){const cs=[...r.player,...r.dealer,...r.extra];assert.equal(new Set(cs).size,cs.length);}});
