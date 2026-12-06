import {VERSION,ROUNDS,hand,outcome,dealerAction,settlement,initial,cards,transition,replay,resumeGuide} from './engine.js';
const BASE='/dealer/', KEY='jcs.dealer.session', RESULT='jcs.dealer.result';
const app=document.querySelector('#app');
const path=location.pathname.replace(/\/+$/,'')||'/';
const isPlay=path===BASE+'blackjack/play',isResult=path===BASE+'blackjack/result';
let memory={},storageOK=true,conflict=false,envelope=null,state=null;
function read(key){if(!storageOK)return memory[key]||null;try{return JSON.parse(localStorage.getItem(key)||'null');}catch{storageOK=false;return memory[key]||null;}}
function write(key,value){memory[key]=value;try{localStorage.setItem(key,JSON.stringify(value));}catch{storageOK=false;}}
function remove(key){delete memory[key];try{localStorage.removeItem(key);}catch{storageOK=false;}}
function loadSession(){const e=read(KEY);const s=replay(e);return s&&s.phase!=='done'?{e,s}:null;}
function start(){envelope={version:VERSION,id:crypto.randomUUID(),started:Date.now(),events:[]};state=initial();conflict=false;write(KEY,envelope);renderGame();}
const button=(text,action,cls='primary',value='')=>`<button class="${cls}" data-action="${action}" ${value!==''?`data-value="${value}"`:''}>${text}</button>`;
const link=(text,url,cls='primary')=>`<a class="${cls}" href="${url}">${text}</a>`;
const card=(value,hidden=false,angle='')=>`<span class="card ${hidden?'back':/[♥♦]/.test(value)?'red':''} ${angle}" role="img" aria-label="${hidden?'伏せたカード':value}">${hidden?'<span>JCS</span>':`<b>${value.slice(0,-1)}<small>${value.slice(-1)}</small></b><i>${value.slice(-1)}</i>`}</span>`;
const header=()=>`<header class="header"><a class="brand" href="${BASE}"><img class="school-logo" src="${BASE}assets/jcs-logo.png" width="242" height="210" alt="日本カジノスクール ディーラー体験トップ"></a><a class="text-link" href="${BASE}guide/blackjack/">遊び方</a></header>`;
const footer=()=>`<footer><p>JCS DEALER EXPERIENCE <span>｜ 学習用プロトタイプ</span></p><nav><a href="${BASE}faq/">よくある質問</a><a href="${BASE}privacy/">プライバシー</a><a href="${BASE}terms/">利用について</a></nav><small>現金・景品・換金を伴わない体験です。学校の公式監修は未実施です。</small></footer>`;
function warning(){return storageOK?'':'<p class="notice" role="status">このブラウザでは途中経過を保存できません。この画面を開いたままお楽しみください。</p>';}
function landing() {
  app.innerHTML = header() + `
    <main class="school-lp">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">ディーラー体験</p>
          <h1 class="club-title" aria-label="ブラックジャック"><span>BLACK</span><em>JACK</em></h1>
          <p class="lead">今日のディーラーは、あなた。</p>
          <div class="hero-actions">
            ${link('テーブルにつく', BASE + 'blackjack/play/')}
            <p class="micro">約3分 ／ 無料・登録不要</p>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true"><div class="table-ring"></div>
          <div class="hero-cards">${card('',true,'fan-back')}${card('A♠',false,'tilt-left')}${card('K♥',false,'tilt-right')}</div>
          <span class="art-chip chip-one">25</span><span class="art-chip chip-two">10</span>
        </div>
      </section>
      <nav class="school-links" aria-label="体験入学">
        <strong>日本カジノスクール 体験入学</strong>
        <a href="https://casinoschool.co.jp/open-school-tokyo/">東京校</a>
        <a href="https://casinoschool.co.jp/open-school-osaka/">大阪校</a>
      </nav>
    </main>` + footer();
}
function welcome(){const saved=loadSession();app.innerHTML=header()+`<main class="narrow intro"><p class="eyebrow">BLACKJACK / はじめてのディーラー</p><h1>ブラックジャック</h1><p class="lead">お手本1回と練習3回で体験します。</p><details class="instruction"><summary>基本ルールを見る</summary><ul><li>21を超えない範囲で、点数を比べます。</li><li>ディーラーは16以下で引き、17以上で止めます。</li><li>最初の2枚で21なら「ブラックジャック」です。</li></ul><p>Aは1か11、J・Q・Kは10として数えます。</p></details>${warning()}${saved?`<div class="notice"><strong>前回の続きがあります。</strong><p>${resumeGuide(saved.s)}</p>${button('続きから体験する','resume')}${button('最初からやり直す','restart','text-button')}</div>`:button('お手本からはじめる','start')}</main>`+footer();}
const names={player:'お客様の勝ち',dealer:'ディーラーの勝ち',push:'引き分け'};
function explanation(){const c=cards(state),p=hand(c.player),d=hand(c.dealer),s=settlement(c.player,c.dealer);
 if(state.phase==='procedure')return p.natural?'お客様は最初の2枚で21＝ブラックジャックです。ディーラーにブラックジャックがなければ、カードを追加せず勝敗確認へ進みます。':d.total<=16?`ディーラーは${d.total}。16以下なので、もう1枚引きます。`:`ディーラーは${d.total}${d.soft?'（Aを11で数えるソフトハンド）':''}。17以上なので、引かずに勝敗確認へ進みます。`;
 if(state.phase==='outcome')return `お客様は${p.total}${p.natural?'（ブラックジャック）':''}、ディーラーは${d.total}。${names[s.winner]}です。`;
 return s.winner==='player'?`${p.natural?'ブラックジャックの追加払いは元の20枚の1.5倍で30枚。':'通常の勝ちは、元の20枚と同じ20枚を追加で渡します。'}元の20枚はそのまま返し、合計${20+s.profit}枚をお客様へ渡します。`:s.winner==='dealer'?'ディーラーの勝ちなので、お客様の元のチップ20枚を回収します。':'引き分けなので、元のチップ20枚をそのままにします。追加で渡すチップは0枚です。';
}
function renderGame(focus=null){
 if(conflict){app.innerHTML=header()+`<main class="narrow intro"><h1>別のタブで体験が更新されました。</h1><p>進み具合をそろえてから、続きをお楽しみください。</p>${button('最新の状態を読み込む','reload')}</main>`;return;}
 if(state.phase==='done'){write(RESULT,{...envelope,completed:Date.now()});remove(KEY);if(storageOK)location.assign(BASE+'blackjack/result/');else{history.replaceState(null,'',BASE+'blackjack/result/');result();}return;}
 const c=cards(state),r=ROUNDS[state.round],revealed=!['deal','reveal'].includes(state.phase),pShown=state.dealt>=3?c.player:state.dealt>=1?[c.player[0]]:[],dShown=state.dealt>=4?c.dealer:state.dealt>=2?[c.dealer[0]]:[];
 let title='',copy='',controls='';
 if(state.phase==='deal'){const target=state.dealt%2===0?'お客様':'ディーラー';title=`${target}に、${state.dealt<2?'1':'2'}枚目を。`;copy='お客様 → ディーラーの順に、交互に配ります。';controls=button(`${target}に配る`,'deal');}
 if(state.phase==='reveal'){title='めくってみよう。';copy=hand(c.player).natural?'お客様はブラックジャック！ ディーラーの表のカードが10なので、伏せたカードを確認してから精算します。':'お客様はこの点数でストップ。伏せたカードを開いて、あなたの点数を確認しましょう。';controls=button('カードをめくる','reveal');}
 if(state.phase==='procedure'){title='もう1枚いく？';copy='ディーラーのルールに合わせて選びましょう。';controls=button('もう1枚引く','procedure','primary','draw')+button('勝敗を確認する','procedure','secondary','settle');}
 if(state.phase==='outcome'){title='勝ったのはどっち？';copy='21を超えない範囲で、お客様とディーラーの点数を比べます。';controls=Object.entries(names).map(([key,text])=>button(text,'outcome','secondary',key)).join('');}
 if(state.phase==='chips'){const s=settlement(c.player,c.dealer),sum=state.chips.reduce((a,b)=>a+b,0);title=s.winner==='player'?'追加で渡すチップは、何枚？':s.winner==='dealer'?'何枚回収する？':'そのままにする元のチップは、何枚？';copy=s.winner==='push'?'追加払いはありません。元のチップの枚数をセットしましょう。':'チップをタップして、必要な枚数をセットしましょう。';controls=`<div class="chip-workspace"><div class="chip-buttons">${[5,10,25].map(n=>button(String(n),'chip','chip c'+n,n)).join('')}</div><p class="chip-total" aria-live="polite">セットしたチップ <strong>${sum}</strong> 枚</p><div class="chip-tools">${button('1枚戻す','undo','text-button')}${button('クリア','clear','text-button')}</div></div>`+button('これで決まり！','confirm');}
 if(state.phase==='summary'){const s=settlement(c.player,c.dealer);title='ナイスディール！';copy=`${names[s.winner]}。${s.collected?'元の20枚を回収しました。':`元の20枚はお客様へ。追加払いは${s.profit}枚です。`}`;controls=button(state.round===0?'練習をはじめる':state.round===3?'体験の振り返りを見る':'次の練習へ','next');}
 if (state.round === 0 && state.phase === 'summary') {
   app.innerHTML = `<main class="deal-finale">
     <section aria-labelledby="finale-title">
       <h1 id="finale-title" lang="en" tabindex="-1"><span>NICE</span> <em>DEAL!!</em></h1>
       <p>${copy}</p>
       ${controls}
     </section>
   </main>`;
   app.querySelector('h1').focus({preventScroll:true});
   return;
 }
 const teach=state.round===0&&['procedure','outcome','chips'].includes(state.phase)?`<p class="demo-tip"><strong>お手本のガイド</strong>${explanation()}</p>`:'';
 const feedback=state.feedback?`<div class="feedback ${state.feedback.kind==='wrong'?'retry':''}" role="status"><strong>${state.feedback.kind==='wrong'?'おしい、あと一歩！':state.feedback.kind==='drawn'?'1枚引きました。':'考え方のヒント'}</strong><p>${explanation()}</p>${button(state.feedback.kind==='wrong'?'もう一度選ぶ':'続ける','dismiss')}</div>`:'';
 app.innerHTML=header()+`<main class="game"><div class="game-top"><div><h1>${state.round ? `ラウンド ${state.round} / 3` : "お手本ラウンド"}</h1></div><span class="round-progress" aria-label="練習${state.round}/3">${[0,1,2,3].map(i=>`<span class="${i<=state.round?'filled':''}"></span>`).join('')}</span></div>${warning()}<div class="game-layout"><section class="felt" aria-label="ブラックジャックのテーブル"><div class="seat"><div class="seat-title">お客様 <span>${pShown.length?`${hand(pShown).total}点`: '—'}${pShown.length===2&&hand(pShown).natural?' · BLACKJACK':''}</span></div><div class="hand">${pShown.length?pShown.map(x=>card(x)).join(''):'<span class="card-slot">PLAYER</span>'}</div></div><div class="table-center"><p><b class="stake-chip">20</b> お客様の元のチップ：20枚</p></div><div class="seat"><div class="hand">${dShown.length?dShown.map((x,i)=>card(x,i===1&&!revealed)).join(''):'<span class="card-slot">DEALER</span>'}</div><div class="seat-title">あなた（ディーラー） <span>${revealed?`${hand(c.dealer).total}点`:'？'}</span></div></div><p class="table-rule">16以下で引く · 17以上で止める</p></section><section class="control-panel" aria-label="ディーラーの操作"><h2 tabindex="-1" id="instruction">${title}</h2>${['summary','reveal'].includes(state.phase) ? `<p>${copy}</p>` : ''}${teach}${feedback||`<div class="controls">${controls}</div>${['procedure','outcome','chips'].includes(state.phase)&&state.round>0?button('ヒントを見る','hint','text-button'):''}`}</section></div><div class="game-bottom">${button('体験を中断する','pause','text-button')}</div></main>`;
 if(focus){const target=focus==='instruction'?document.querySelector('#instruction'):document.querySelector(`[data-action="${focus.action}"][data-value="${focus.value}"]`);target?.focus({preventScroll:true});}
}
function result(){const e=read(RESULT);const s=e&&Number.isFinite(e.completed)&&e.completed<=Date.now()&&Date.now()-e.completed<604800000?replay(e,Date.now(),691200000):null;
 if(!s||s.phase!=='done'){app.innerHTML=header()+`<main class="narrow intro"><h1>まだ体験結果がありません。</h1><p>3つの練習が終わると、ここで振り返りができます。</p>${link('体験をはじめる',BASE+'blackjack/play/')}</main>`+footer();return;}
 const independent=s.records.filter(x=>x.independent).length;
 app.innerHTML=header()+`<main class="narrow result">${warning()}<span class="complete-mark">♧</span><p class="eyebrow">体験、おつかれさまでした。</p><h1>はじめての<br>ディーラー体験、完了！</h1><p class="lead">カードを配る、その先の仕事。<br>少し身近に感じられましたか？</p><section class="result-card"><h2>今回できたこと</h2><div class="score"><strong>${independent}<small> / 9</small></strong><span>自分で判断できた項目</span></div><p>ヒントや再挑戦でできた項目：${9-independent} / 9</p><div class="result-skills">${[['procedure','カードを引く・止める'],['outcome','勝敗を判断する'],['settlement','チップを精算する']].map(([k,label])=>`<div><span>${label}</span><b>${s.records.filter(x=>x.skill===k&&x.independent).length} / 3</b></div>`).join('')}</div><p class="micro">最初の回答が正しく、ヒントを使わずできた項目を数えています。職業適性を判定するものではありません。</p></section><section class="result-invite"><h2>次は、本物のテーブルで。</h2><p>学校の雰囲気や体験入学の詳細を、公式サイトで見てみませんか。</p><div class="stack">${link('東京校の体験入学を見る','https://casinoschool.co.jp/open-school-tokyo/')}${link('大阪校の体験入学を見る','https://casinoschool.co.jp/open-school-osaka/','secondary')}</div></section>${link('もう一度体験する',BASE+'blackjack/play/','text-link')}<p class="micro">結果はこのブラウザに7日間保存されます。</p></main>`+footer();}
const pages={
 'guide/blackjack':{title:'ブラックジャックの遊び方',body:`<h2>あなたは「配る側」です。</h2><p>お客様のプレイを進め、ルール通りにカードを引き、勝敗に合わせてチップを精算します。</p><h2>カードの点数</h2><p>2〜10は数字のまま。J・Q・Kは10点。Aは、21を超えない範囲で11点、超える場合は1点として数えます。最初の2枚で21ならブラックジャックです。</p><h2>引く・止める</h2><p>この体験ではS17ルールを使用。ディーラーは16以下なら引き、17以上なら止めます。Aを11として数えた17（ソフト17）でも止めます。ブラックジャックが成立した場合やお客様が21を超えた場合は、通常の追加配布をせず精算に進みます。</p><h2>勝敗とチップ</h2><p>21を超えると負け。同点なら引き分けです。最初の2枚の21は、3枚以上で作る21より優先されます。元のチップ20枚に対し、通常の勝ちは追加20枚、ブラックジャックは追加30枚。引き分けは追加0枚で元の20枚を返し、負けは元の20枚を回収します。</p><h2>体験用に簡略化しています</h2><p>お客様の判断は自動です。スプリット、ダブル、保険、サレンダーはありません。実際のルールは施設ごとに異なります。</p>`},
 'faq':{title:'よくある質問',body:`<h2>ルールを知らなくても遊べますか？</h2><p>はい。最初にお手本があり、練習中もヒントを確認できます。失敗しても同じ問題をやり直せます。</p><h2>お金や登録は必要ですか？</h2><p>必要ありません。チップは体験のための数字です。購入・換金・景品への交換はできません。</p><h2>途中で閉じても続けられますか？</h2><p>同じブラウザなら、体験開始から24時間は続きから再開できます。プライベートブラウズや保存が制限された環境では再開できないことがあります。</p><h2>これは学校の正式な教材ですか？</h2><p>現在は企画検証用のプロトタイプです。学校の公式監修・採用は未実施です。</p><h2>スマートフォンでも使えますか？</h2><p>画面幅に合わせて表示が変わります。ドラッグは不要で、ボタンのタップで操作できます。音声は使いません。</p>`},
 'privacy':{title:'プライバシーと保存データ',body:`<p>この試作版は、名前・メールアドレス・パスワードを入力する機能を持ちません。解析・広告ツールも組み込んでいません。</p><h2>このブラウザに保存するもの</h2><p>途中経過（開始から24時間）と最後の体験結果（完了から7日間）をlocalStorageに保存します。有効期限を過ぎたデータは次回アクセス時に削除します。別の端末とは同期しません。</p><p>ホスティングサービスが接続に必要なアクセス情報を取り扱う場合があります。体験入学のリンク先では、各サイトのプライバシーポリシーが適用されます。</p><h2>データを削除する</h2><p>この体験で保存した途中経過と結果だけを削除します。</p>${button('体験データを削除する','delete','secondary')}<p id="deleted" role="status"></p>`},
 'terms':{title:'この体験の利用について',body:`<p>このサイトはディーラーの基本動作を紹介する、無料の学習用プロトタイプです。実際の賭博、現金の入出金、賞品の提供、チップの売買・換金は行いません。</p><h2>学習上の位置づけ</h2><p>体験結果は職業適性や技能資格を示すものではありません。ルールは体験向けに簡略化しています。正式教材としての利用には、運営主体の確定と指導者による監修が必要です。</p><h2>外部の案内</h2><p>体験入学の詳細・開催日・申込条件はリンク先の学校公式サイトをご確認ください。このサイト内では予約や申込は受け付けていません。</p>`}
};
function article(page){app.innerHTML=header()+`<main class="narrow article"><p class="eyebrow">JCS DEALER EXPERIENCE</p><h1>${page.title}</h1>${page.body}<div class="article-end">${link('ディーラー体験をはじめる',BASE+'blackjack/play/')}</div></main>`+footer();}
app.addEventListener('click',event=>{
 const el=event.target.closest('button[data-action]');if(!el)return;const action=el.dataset.action;
 if(action==='start'||action==='restart'){if(!isPlay){location.assign(BASE+'blackjack/play/');return;}start();return;}
 if(action==='resume'){const saved=loadSession();if(saved){envelope=saved.e;state=saved.s;renderGame();}else welcome();return;}
 if(action==='reload'){location.reload();return;}
 if(action==='pause'){location.assign(BASE);return;}
 if(action==='delete'){remove(KEY);remove(RESULT);document.querySelector('#deleted').textContent='この体験の保存データを削除しました。';return;}
 if(!state||conflict)return;
 const latest=read(KEY);if(storageOK&&(!latest||latest.id!==envelope.id||latest.events.length!==envelope.events.length)){conflict=true;renderGame();return;}
 const input={type:action,revision:state.revision};if(el.dataset.value)input.value=action==='chip'?Number(el.dataset.value):el.dataset.value;
 const previousPhase = state.phase;
 const previousRound = state.round;
 const previousDraws=state.draws;
 const next=transition(state,input);if(next===state)return;
 envelope.events.push(input);state=next;write(KEY,envelope);
 renderGame(action==='chip'?{action:'chip',value:el.dataset.value}:'instruction');
 if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
   if (state.round !== previousRound) {
     app.querySelector('.felt')?.classList.add('round-opening');
   } else if (state.phase !== previousPhase) {
     app.querySelector('#instruction')?.classList.add('phase-entry');
   }
   const hands = app.querySelectorAll('.hand');
   if (action === 'deal' || state.draws > previousDraws) {
     const seat = action === 'deal' && state.dealt % 2 ? 0 : 1;
     hands[seat]?.lastElementChild?.classList.add('card-arrives');
   } else if (action === 'reveal') {
     hands[1]?.children[1]?.classList.add('card-turns');
   } else if (action === 'chip') {
     const total = app.querySelector('.chip-total');
     const piece = document.createElement('span');
     piece.className = 'chip-drop c' + input.value;
     piece.textContent = input.value;
     piece.setAttribute('aria-hidden', 'true');
     total?.append(piece);
     piece.addEventListener('animationend', () => piece.remove(), {once:true});
   }
 }

});
addEventListener('storage',event=>{if(isPlay&&state&&event.key===KEY){conflict=true;renderGame();}});
// Expire stored data on the next visit without touching any other site's keys.
const oldSession=read(KEY);if(oldSession&&!replay(oldSession))remove(KEY);
const oldResult=read(RESULT);if(oldResult&&(!Number.isFinite(oldResult.completed)||Date.now()-oldResult.completed>604800000))remove(RESULT);
if(isPlay&&!loadSession())start();else if(isPlay||path===BASE+'blackjack')welcome();else if(isResult)result();else if(pages[path.slice(BASE.length)])article(pages[path.slice(BASE.length)]);else landing();
