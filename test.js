const {Hand,score,label,settle,bot,deck,equity}=require('./public/engine')
const assert=require('node:assert/strict')
const test=require('node:test')
test('ordered categories, wheel, double trips and kickers',()=>{
  const samples=['A♠ K♦ 9♣ 8♠ 2♥','2♣ 2♦ 3♠ 4♥ 7♥','3♣ 3♦ 2♣ 2♦ 7♣','3♣ 3♦ 3♠ 4♥ 7♥','A♥ 2♦ 3♣ 4♠ 5♥','2♥ 3♦ 4♣ 5♠ 6♥','A♥ K♥ 9♥ 5♥ 2♥','A♥ A♦ A♣ K♠ K♥ K♣ 2♦','2♦ 2♣ 2♥ 2♠ 3♥','T♥ J♥ Q♥ K♥ A♥'].map(s=>score(s.split(' ')))
  samples.slice(1).forEach((s,i)=>assert.ok(s>samples[i]))
  assert.ok(score(['A♠','A♥','Q♣','J♥','9♣'])>score(['A♠','A♥','Q♣','J♥','8♣']))
})
test('all-in pots, folded chips and unmatched refund',()=>{
  const seats=[50,100,150,100].map((total,i)=>({total,stack:0,fold:i===3,cards:['A','K','Q','J'].map(v=>[v+'♥',v+'♠'])[i]}))
  settle(seats,['2♣','3♦','7♥','8♣','T♠'],0)
  assert.deepEqual(seats.map(p=>p.stack),[200,150,50,0])
})
test('board plays, odd chip left of button',()=>{
  const seats=[0,1,2].map(i=>({stack:0,total:5,fold:i===2,cards:deck().slice(i*2,i*2+2)}))
  settle(seats,['T♥','J♥','Q♥','K♥','A♥'],0)
  assert.deepEqual(seats.map(p=>p.stack),[7,8,0])
})
test('short all-in does not reopen raising',()=>{
  const h=new Hand([100,15,100,100])
  assert.throws(()=>h.act('raise',14))
  h.act('call');h.act('raise',15);h.act('call');h.act('call')
  assert.equal(h.options.raise,false)
  h.act('call')
  assert.equal(h.street,'Flop')
})
test('random stacks and actions conserve chips',()=>{
  for(let i=0;i<2500;i++){
    const stacks=Array.from({length:4},()=>1+Math.floor(Math.random()*300))
    const sum=a=>a.reduce((v,n)=>v+n,0)
    const h=new Hand(stacks,i%4)
    for(let step=0;!h.done;step++){
      assert.ok(step<150)
      const {raise,min,max,call}=h.options
      if(raise&&Math.random()<.28) h.act('raise',Math.random()<.5?min:max)
      else h.act(call&&Math.random()<.25?'fold':'call')
    }
    assert.ok(h.players.every(p=>p.stack>=0))
    assert.equal(sum(h.players.map(p=>p.stack)),sum(stacks))
    assert.equal(new Set([...h.players.flatMap(p=>p.cards),...h.board,...h.deck]).size,52)
  }
})
test('bot table completes and royal flush always wins',()=>{
  const h=new Hand()
  while(!h.done) bot(h)
  assert.equal(equity(['A♠','K♠'],['Q♠','J♠','T♠'],3),1)
})
