// Pure domain rules. No DOM, timers, storage or network dependencies.
export const VERSION = 'jcs-bj-1';
export const ROUNDS = [
  {name:'お手本', player:['10♠','9♣'], dealer:['9♥','8♦'], extra:[], focus:'まずは、一緒にやってみましょう。'},
  {name:'練習 1', player:['10♠','8♣'], dealer:['9♥','7♦'], extra:['4♠'], focus:'16以下なら、もう1枚。'},
  {name:'練習 2', player:['10♠','8♣'], dealer:['10♥','8♦'], extra:[], focus:'同じ点数のときは、どうする？'},
  {name:'練習 3', player:['A♠','K♣'], dealer:['10♥','9♦'], extra:[], focus:'最初の2枚で21。特別な精算を体験。'},
];
export function hand(cards) {
  let total=0, aces=0;
  for (const card of cards) {
    const rank=card.slice(0,-1);
    if (rank==='A') { total+=11; aces++; }
    else if (['J','Q','K'].includes(rank)) total+=10;
    else if (/^(10|[2-9])$/.test(rank)) total+=Number(rank);
    else throw Error('Invalid card');
  }
  while(total>21 && aces>0) { total-=10; aces--; }
  return {total,soft:aces>0,natural:cards.length===2&&total===21,bust:total>21};
}
export function outcome(player,dealer) {
  const p=hand(player),d=hand(dealer);
  if(p.bust) return 'dealer';
  if(p.natural || d.natural) return p.natural===d.natural?'push':p.natural?'player':'dealer';
  return d.bust||p.total>d.total?'player':p.total===d.total?'push':'dealer';
}
export function dealerAction(player,dealer) {
  return hand(player).natural||hand(player).bust||hand(dealer).natural||hand(dealer).total>=17?'settle':'draw';
}
export function settlement(player,dealer,stake=20) {
  if(!Number.isInteger(stake)||stake<=0||stake%10!==0) throw Error('Unsupported stake');
  const winner=outcome(player,dealer);
  return {winner,stake,profit:winner==='player'?stake*(hand(player).natural?1.5:1):0,stakeReturned:winner==='dealer'?0:stake,collected:winner==='dealer'?stake:0};
}
export function initial() {return {round:0,phase:'deal',dealt:0,draws:0,revision:0,records:[],assisted:{},chips:[],feedback:null};}
export function cards(state) {const r=ROUNDS[state.round];return {player:r.player,dealer:[...r.dealer,...r.extra.slice(0,state.draws)]};}
export function skill(state) {return ({procedure:'procedure',outcome:'outcome',chips:'settlement'})[state.phase];}
function grade(s,key) {if(s.round>0)s.records.push({round:s.round,skill:key,independent:!s.assisted[key]});}
// Each input carries the rendered revision; a repeated click on stale UI is ignored.
export function transition(state,event) {
  if(event.revision!==state.revision||state.phase==='done')return state;
  const s=structuredClone(state), {player,dealer}=cards(s), key=skill(s);
  if(event.type==='hint'&&key&&!s.feedback) {s.assisted[key]=true;s.feedback={kind:'hint'};}
  else if(event.type==='dismiss'&&s.feedback) s.feedback=null;
  else if(s.feedback) return state;
  else if(event.type==='deal'&&s.phase==='deal') {s.dealt++;if(s.dealt===4)s.phase='reveal';}
  else if(event.type==='reveal'&&s.phase==='reveal')s.phase='procedure';
  else if(event.type==='procedure'&&s.phase==='procedure'&&['draw','settle'].includes(event.value)) {
    const correct=dealerAction(player,dealer);
    if(event.value!==correct) {s.assisted.procedure=true;s.feedback={kind:'wrong'};}
    else if(correct==='draw') {s.draws++;s.feedback={kind:'drawn'};}
    else {grade(s,'procedure');s.phase='outcome';}
  }
  else if(event.type==='outcome'&&s.phase==='outcome'&&['player','dealer','push'].includes(event.value)) {
    if(event.value!==outcome(player,dealer)) {s.assisted.outcome=true;s.feedback={kind:'wrong'};}
    else {grade(s,'outcome');s.phase='chips';}
  }
  else if(event.type==='chip'&&s.phase==='chips'&&[5,10,25].includes(event.value)&&s.chips.length<20)s.chips.push(event.value);
  else if(event.type==='undo'&&s.phase==='chips'&&s.chips.length)s.chips.pop();
  else if(event.type==='clear'&&s.phase==='chips'&&s.chips.length)s.chips=[];
  else if(event.type==='confirm'&&s.phase==='chips') {
    const payment=settlement(player,dealer),expected=payment.winner==='player'?payment.profit:20;
    if(s.chips.reduce((a,b)=>a+b,0)!==expected) {s.assisted.settlement=true;s.feedback={kind:'wrong'};}
    else {grade(s,'settlement');s.phase='summary';}
  }
  else if(event.type==='next'&&s.phase==='summary') {
    if(s.round===3)s.phase='done';
    else Object.assign(s,{round:s.round+1,phase:'deal',dealt:0,draws:0,assisted:{},chips:[],feedback:null});
  }
  else return state;
  s.revision++;return s;
}
export function resumeGuide(state) {
  if(!state||!Number.isInteger(state.round)||state.round<0||state.round>=ROUNDS.length) return null;
  if(state.round===0) return `お手本から再開・練習は残り${ROUNDS.length-1}回`;
  return `${ROUNDS[state.round].name}から再開・現在の練習を含めて残り${ROUNDS.length-state.round}回`;
}
export function replay(envelope,now=Date.now(),maxAge=86400000) {
  if(!envelope||envelope.version!==VERSION||typeof envelope.id!=='string'||!Number.isFinite(envelope.started)||envelope.started>now||now-envelope.started>maxAge||!Array.isArray(envelope.events)||envelope.events.length>1000) return null;
  let state=initial();
  try {for(const e of envelope.events){if(!e||typeof e!=='object')return null;const next=transition(state,e);if(next===state)return null;state=next;}}
  catch{return null;}
  return state;
}
