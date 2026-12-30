const el=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-US')
const pct=n=>Math.round(n*100)+'%'
let h, session, timer
function save(){
  try{ localStorage.setItem('riverroom.v1',JSON.stringify({session,h})) }catch{}
}
function deal(){
  clearTimeout(timer)
  const stacks=h?.players.map(p=>p.stack||1000)
  h=new Hand(stacks,h?(h.button+1)%4:1)
  session.count++
  el('history').value=''
  render()
}
function start(){
  h=null
  session={count:0,wins:0,past:[]}
  deal()
}
function card(c){
  if(!c) return '<i class="slot"></i>'
  if(c==='back') return '<i class="back">♠</i>'
  return '<i class="'+('♥♦'.includes(c[1])?'red':'')+'">'+(c[0]==='T'?'10':c[0])+'<b>'+c[1]+'</b></i>'
}
function logView(){
  const rows=el('history').value?session.past.find(item=>item.id===+el('history').value).rows:h.log
  el('log').innerHTML=rows.map(line=>'<div>'+line+'</div>').join('')
  el('log').scrollTop=el('log').scrollHeight
}
function act(move,n){
  if(h.turn!==0) return
  h.act(move,n)
  render()
}
function controls(){
  const box=el('actions')
  if(h.done){
    box.innerHTML='<strong>'+h.result+'</strong><button class="gold" id="next">'+(h.players[0].stack?'Next hand →':'Refill 1,000 & deal')+'</button>'
    el('next').onclick=deal
    return
  }
  if(h.turn!==0){
    box.innerHTML='<span>'+h.players[h.turn].name+' is thinking…</span>'
    timer=setTimeout(()=>{bot(h);render()},h.players[0].fold?180:680)
    return
  }
  const {min,max,call,raise}=h.options
  box.innerHTML=(raise?'<div class="size"><input aria-label="Bet size" type="range" min="'+min+'" max="'+max+'" value="'+min+'"><button id="half">½ pot</button><button id="pot">Pot</button><button id="all">All in</button></div>':'')+
    '<div class="moves"><button id="fold">Fold</button><button id="call">'+(call?'Call '+fmt(call):'Check')+'</button>'+(raise?'<button class="gold" id="raise"></button>':'')+'</div>'
  el('fold').onclick=()=>act('fold')
  el('call').onclick=()=>act('call')
  if(!raise) return
  const range=box.querySelector('input')
  function update(){
    el('raise').textContent=(+range.value===max?'All in ':h.price?'Raise to ':'Bet ')+fmt(+range.value)
  }
  range.oninput=update
  el('raise').onclick=()=>act('raise',+range.value)
  for(const [key,factor] of [['half',.5],['pot',1],['all',0]]){
    el(key).onclick=()=>{range.value=factor?h.price+Math.round((h.pot+call)*factor):max;update()}
  }
  update()
}
function render(){
  const hero=h.players[0]
  if(h.done&&!h.recorded){
    h.recorded=true
    if(hero.won) session.wins++
    session.past.unshift({id:session.count,rows:['You · '+hero.cards.join(' '),...h.log]})
    session.past.length=Math.min(20,session.past.length)
  }
  save()
  el('number').textContent='Hand #'+session.count
  el('stats').innerHTML='<div>Stack<strong>'+fmt(hero.stack)+'</strong></div><div>Hands won<strong>'+session.wins+'</strong></div>'
  el('felt').innerHTML='<div class="center"><small>'+ (h.done?h.show?'Showdown':'Complete':h.street)+'</small><div class="pot"><em></em> Pot '+fmt(h.pot-h.players.reduce((v,p)=>v+(p.refund||0),0))+'</div><div class="cards">'+Array.from({length:5},(_,i)=>card(h.board[i])).join('')+'</div></div>'+
  h.players.map((p,i)=>{
    const reveal=!i||h.show&&!p.fold
    const status=p.won?'Won '+fmt(p.won):p.fold?'Folded':h.show?label([...p.cards,...h.board]):h.turn===i?i?'Thinking…':'Your turn':p.action||'Waiting'
    return '<div class="seat s'+i+(p.fold?' folded':'')+'"><div class="cards">'+p.cards.map(c=>card(reveal?c:'back')).join('')+'</div><div class="plate '+(p.won||h.turn===i?'active':'')+'">'+(h.button===i?'<u>D</u>':'')+p.name+' <strong>'+fmt(p.stack)+'</strong></div><small>'+status+'</small></div>'
  }).join('')
  el('strength').textContent=h.board.length?label([...hero.cards,...h.board]):hero.cards[0][0]===hero.cards[1][0]?'Pocket pair':hero.cards[0][1]===hero.cards[1][1]?'Suited':'Offsuit'
  const info=el('analysis')
  info.textContent=h.done?h.result:hero.fold?'You folded.':h.turn?'Waiting for your turn…':''
  if(h.turn===0){
    const {call}=h.options
    info.innerHTML=(call?'To call · '+fmt(call)+' chips':'You can check for free')+'<button id="hint">Show pot odds & equity</button>'
    el('hint').onclick=()=>{
      const eligible=h.players.reduce((v,p)=>v+Math.min(p.total,hero.total+call),0)
      const eq=equity(hero.cards,h.board,h.players.filter(p=>!p.fold).length-1,1200)
      info.innerHTML='Estimated equity <strong>'+pct(eq)+'</strong><br>Break-even call <strong>'+pct(call/(eligible+call))+'</strong><p>Based on 1,200 random deals against active seats. Ignores future bets and opponent tendencies.</p>'
    }
  }
  const selected=el('history').value
  el('history').innerHTML='<option value="">Current</option>'+session.past.filter(item=>item.id!==session.count).map(item=>'<option value="'+item.id+'">#'+item.id+'</option>').join('')
  el('history').value=selected||''
  logView()
  controls()
}
el('history').onchange=logView
el('guide').onclick=()=>document.querySelector('dialog').showModal()
el('reset').onclick=()=>{if(confirm('Clear session history and restart with 1,000 chips each?')) start()}
let saved
try{saved=JSON.parse(localStorage.getItem('riverroom.v1'))}catch{}
if(saved){
  session=saved.session
  h=Object.assign(Object.create(Hand.prototype),saved.h)
  render()
}else start()
