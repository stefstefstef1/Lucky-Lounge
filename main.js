const $ = (id) => document.getElementById(id);

// State with persistence
const storeKey = 'lucky_meta_v1';
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || { balance: 500 };
  } catch {
    return { balance: 500 };
  }
}
function saveState(s) { localStorage.setItem(storeKey, JSON.stringify(s)); }

const state = loadState();

// UI refs
const balanceEl = $('balance');
const addFundsBtn = $('addFunds');
const resetFundsBtn = $('resetFunds');

const tabs = document.querySelectorAll('#tabs button');
const panels = document.querySelectorAll('main .panel');

// Coin
const coinBet = $('coinBet');
const coinPick = $('coinPick');
const coinPlay = $('coinPlay');
const coinResult = $('coinResult');

// Dice
const diceBet = $('diceBet');
const dicePick = $('dicePick');
const dicePlay = $('dicePlay');
const diceResult = $('diceResult');

// Slots
const slotsBet = $('slotsBet');
const slotsPlay = $('slotsPlay');
const r1 = $('r1');
const r2 = $('r2');
const r3 = $('r3');
const slotsResult = $('slotsResult');

const toast = $('toast');

function setBalance(v) {
  state.balance = Math.max(0, Math.floor(v));
  balanceEl.textContent = state.balance;
  saveState(state);
}
setBalance(state.balance);

addFundsBtn.addEventListener('click', () => setBalance(state.balance + 100));
resetFundsBtn.addEventListener('click', () => setBalance(500));

// Tab switching
for (const t of tabs) t.addEventListener('click', () => {
  tabs.forEach(btn => btn.classList.toggle('active', btn === t));
  panels.forEach(p => p.classList.toggle('visible', p.id === t.dataset.tab));
});

function requireBet(input) {
  const bet = Math.floor(Number(input.value || 0));
  if (bet <= 0) return { ok: false, msg: 'Enter a bet > 0' };
  if (bet > state.balance) return { ok: false, msg: 'Insufficient balance' };
  return { ok: true, bet };
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 1500);
}

// Coin Flip (payout 1.9x)
coinPlay.addEventListener('click', () => {
  const check = requireBet(coinBet);
  if (!check.ok) return showToast(check.msg);
  const bet = check.bet;
  const pick = coinPick.value; // H or T
  const outcome = Math.random() < 0.5 ? 'H' : 'T';
  const win = pick === outcome;
  setBalance(state.balance - bet);
  if (win) setBalance(state.balance + Math.floor(bet * 1.9));
  coinResult.textContent = outcome === 'H' ? 'Heads' : 'Tails';
  coinResult.style.color = win ? '#2ecc71' : '#e74c3c';
});

// Dice Hi/Lo (payout 1.9x)

dicePlay.addEventListener('click', () => {
  const check = requireBet(diceBet);
  if (!check.ok) return showToast(check.msg);
  const bet = check.bet;
  const pick = dicePick.value; // hi or lo
  const roll = 1 + Math.floor(Math.random() * 6);
  const win = (pick === 'hi' && roll >= 4) || (pick === 'lo' && roll <= 3);
  setBalance(state.balance - bet);
  if (win) setBalance(state.balance + Math.floor(bet * 1.9));
  diceResult.textContent = `🎲 ${roll}`;
  diceResult.style.color = win ? '#2ecc71' : '#e74c3c';
});

// Slots
const symbols = ['🍒','🍋','🍇','🔔','⭐','7️⃣'];
function spinReel(el) {
  return new Promise(resolve => {
    let i = 0; const total = 18 + Math.floor(Math.random()*6);
    const id = setInterval(() => {
      el.textContent = symbols[i % symbols.length];
      i++;
      if (i > total) { clearInterval(id); resolve(el.textContent); }
    }, 70);
  });
}

slotsPlay.addEventListener('click', async () => {
  const check = requireBet(slotsBet);
  if (!check.ok) return showToast(check.msg);
  const bet = check.bet;
  setBalance(state.balance - bet);

  const s1 = await spinReel(r1);
  const s2 = await spinReel(r2);
  const s3 = await spinReel(r3);

  let payout = 0;
  if (s1 === s2 && s2 === s3) payout = bet * 8;
  else if (s1 === s2 || s2 === s3 || s1 === s3) payout = bet * 2;

  if (payout > 0) {
    setBalance(state.balance + payout);
    slotsResult.textContent = `Win $${payout}`;
    slotsResult.style.color = '#2ecc71';
  } else {
    slotsResult.textContent = 'No win';
    slotsResult.style.color = '#e74c3c';
  }
});

// -------------------- Roulette --------------------
const rouBet = $('rouBet');
const rouType = $('rouType');
const rouNumberWrap = $('rouNumberWrap');
const rouNumber = $('rouNumber');
const rouSpin = $('rouSpin');
const rouCanvas = $('rouCanvas');
const rouResult = $('rouResult');
const rctx = rouCanvas.getContext('2d');

rouType?.addEventListener('change', () => {
  const single = rouType.value === 'single';
  rouNumberWrap.classList.toggle('hidden', !single);
});

const reds = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
function drawWheel(angle=0, ballAngle=null) {
  const cx = rouCanvas.width/2, cy = rouCanvas.height/2, r = Math.min(cx, cy)-10;
  rctx.clearRect(0,0,rouCanvas.width, rouCanvas.height);
  rctx.save();
  rctx.translate(cx, cy);
  const slots = 37;
  for (let i=0;i<slots;i++) {
    const a0 = angle + (i/slots)*Math.PI*2;
    const a1 = angle + ((i+1)/slots)*Math.PI*2;
    const num = i; // simple 0..36 order
    rctx.beginPath();
    rctx.moveTo(0,0);
    rctx.arc(0,0,r,a0,a1);
    rctx.closePath();
    const fill = num===0 ? '#2ecc71' : (reds.has(num)?'#e74c3c':'#2c3e50');
    rctx.fillStyle = fill; rctx.fill();
  }
  // numbers ring
  rctx.fillStyle = '#fff';
  rctx.font = '12px sans-serif';
  for (let i=0;i<37;i++) {
    const a = angle + (i/37)*Math.PI*2 + Math.PI/37;
    const rr = r*0.8;
    const x = Math.cos(a)*rr, y = Math.sin(a)*rr;
    rctx.save();
    rctx.translate(x,y);
    rctx.rotate(a+Math.PI/2);
    rctx.fillText(String(i), -6, 4);
    rctx.restore();
  }
  // ball
  if (ballAngle!=null) {
    const br = r*0.92;
    const bx = Math.cos(ballAngle)*br, by = Math.sin(ballAngle)*br;
    rctx.fillStyle = '#ecf0f1';
    rctx.beginPath(); rctx.arc(bx, by, 6, 0, Math.PI*2); rctx.fill();
  }
  rctx.restore();
}
drawWheel();

rouSpin?.addEventListener('click', async () => {
  const check = requireBet(rouBet);
  if (!check.ok) return showToast(check.msg);
  const bet = check.bet;
  setBalance(state.balance - bet);
  const type = rouType.value;
  const numberPick = Number(rouNumber.value || 0);

  // Spin animation
  let t = 0; const duration = 2200; const start = performance.now();
  const baseSpeed = 8; const ballSpeed = 16;
  let ang = 0; let ballAng = 0;
  await new Promise(resolve => {
    function step(now){
      t = Math.min(1, (now-start)/duration);
      const ease = 1 - Math.pow(1-t, 3);
      ang += baseSpeed * (1 - ease) * 0.08;
      ballAng -= ballSpeed * (1 - ease*0.8) * 0.1;
      drawWheel(ang, ballAng);
      if (t<1) requestAnimationFrame(step); else resolve();
    }
    requestAnimationFrame(step);
  });

  // Determine outcome
  const outcome = Math.floor(Math.random()*37); // 0..36
  const win = (
    (type==='red' && reds.has(outcome)) ||
    (type==='black' && outcome!==0 && !reds.has(outcome)) ||
    (type==='even' && outcome!==0 && outcome%2===0) ||
    (type==='odd' && outcome%2===1) ||
    (type==='single' && outcome===numberPick)
  );
  let payout = 0;
  if (win) {
    payout = type==='single' ? bet*35 : Math.floor(bet*1.9);
    setBalance(state.balance + payout);
  }
  rouResult.textContent = `Result: ${outcome} ${outcome===0?'(green)':(reds.has(outcome)?'(red)':'(black)')} ${win?`Win $${payout}`:'Lose'}`;
  rouResult.style.color = win ? '#2ecc71' : '#e74c3c';
  // Final draw with outcome angle align ball
  const finalAngle = (outcome/37)*Math.PI*2;
  drawWheel(finalAngle, finalAngle+0.2);
});

// -------------------- Blackjack --------------------
const bjBet = $('bjBet');
const bjDeal = $('bjDeal');
const bjHit = $('bjHit');
const bjStand = $('bjStand');
const bjDouble = $('bjDouble');
const bjDealer = $('bjDealer');
const bjPlayer = $('bjPlayer');
const bjStatus = $('bjStatus');

const deckRanks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const deckSuits = ['♠','♥','♦','♣'];
let deck = [];
let player = []; let dealer = [];
let bjActive = false; let bjBetAmt = 0; let hideDealerHole=false;

function newDeck(){
  deck = [];
  for (const s of deckSuits) for (const r of deckRanks) deck.push({r,s});
  for (let i=deck.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [deck[i],deck[j]]=[deck[j],deck[i]]; }
}
function cardValue(r){ if(r==='A') return 11; if(['K','Q','J'].includes(r)) return 10; return Number(r); }
function handValue(hand){
  let total=0, aces=0; for(const c of hand){ total+=cardValue(c.r); if(c.r==='A') aces++; }
  while(total>21 && aces>0){ total-=10; aces--; }
  return total;
}
function renderHands(){
  bjDealer.innerHTML = dealer.map((c,i)=> i===0 && hideDealerHole ? cardHTML(null) : cardHTML(c)).join('');
  bjPlayer.innerHTML = player.map(cardHTML).join('');
}
function cardHTML(c){
  if(!c) return `<div class="card back"></div>`;
  const red = (c.s==='♥'||c.s==='♦');
  return `<div class="card${red?' red':''}">${c.r}<span>${c.s}</span></div>`;
}
function endRound(msg){ bjStatus.textContent = msg; bjActive=false; hideDealerHole=false; }

bjDeal?.addEventListener('click', ()=>{
  const check = requireBet(bjBet);
  if(!check.ok) return showToast(check.msg);
  bjBetAmt = check.bet; setBalance(state.balance - bjBetAmt);
  newDeck(); player=[]; dealer=[]; bjStatus.textContent=''; bjActive=true; hideDealerHole=true;
  // Initial deal
  player.push(deck.pop()); dealer.push(deck.pop());
  player.push(deck.pop()); dealer.push(deck.pop());
  renderHands();
  const pv = handValue(player); const dv = handValue([dealer[1]]);
  if (pv===21) { // natural
    hideDealerHole=false; while(handValue(dealer)<17) dealer.push(deck.pop()); renderHands();
    const dv2 = handValue(dealer); const win = dv2!==21; const payout = win ? Math.floor(bjBetAmt*2.5) : bjBetAmt*2;
    if (win) setBalance(state.balance + payout); else setBalance(state.balance + bjBetAmt*2);
    endRound(win?`Blackjack! Win $${payout}`:'Push');
  }
});

bjHit?.addEventListener('click', ()=>{
  if(!bjActive) return; player.push(deck.pop()); renderHands();
  const v = handValue(player); if (v>21) { hideDealerHole=false; renderHands(); endRound('Bust'); }
});

bjStand?.addEventListener('click', ()=>{
  if(!bjActive) return; hideDealerHole=false; renderHands();
  while(handValue(dealer)<17) dealer.push(deck.pop()); renderHands();
  const pv = handValue(player); const dv = handValue(dealer);
  if (dv>21 || pv>dv) { setBalance(state.balance + bjBetAmt*2); endRound('You win'); }
  else if (pv<dv) { endRound('Dealer wins'); }
  else { setBalance(state.balance + bjBetAmt); endRound('Push'); }
});

bjDouble?.addEventListener('click', ()=>{
  if(!bjActive) return; if (state.balance < bjBetAmt) return showToast('Insufficient balance');
  setBalance(state.balance - bjBetAmt); bjBetAmt *= 2; player.push(deck.pop()); renderHands();
  if (handValue(player)>21) { hideDealerHole=false; renderHands(); endRound('Bust'); return; }
  bjStand.click();
});
