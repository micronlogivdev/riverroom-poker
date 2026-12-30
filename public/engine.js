'use strict'
const faces = '23456789TJQKA', suits = '♠♥♦♣'
const ranks = ['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush']
const deck = () => Array.from({length:52}, (_,i)=>faces[i%13]+suits[Math.floor(i/13)])
const descending = (a,b)=>b-a

// Sorted rank groups supply the kickers. A low ace is used only in straights.
function straight(values) {
  const unique = new Set(values)
  if(unique.has(14)) unique.add(1)
  let run=0
  for(let i=14;i;i--) {
    run=unique.has(i)?run+1:0
    if(run===5) return i+4
  }
  return 0
}
function score(cards) {
  const value=c=>faces.indexOf(c[0])+2
  const values=cards.map(value).sort(descending)
  const groups=[...new Set(values)]
  const ofSize=n=>groups.filter(v=>values.filter(x=>x===v).length>=n)
  const flush=[...suits].map(s=>cards.filter(c=>c[1]===s).map(value).sort(descending)).find(a=>a.length>=5)
  const [quad]=ofSize(4), [trip]=ofSize(3), pairs=ofSize(2)
  const other=pairs.find(x=>x!==trip)
  // Fixed width numeric comparison, including all relevant kickers.
  function pack(category,...rest) {
    let result=category
    for(let i=0;i<5;i++) result=result*16+(rest[i]||0)
    return result
  }
  if(flush && straight(flush)) return pack(8,straight(flush))
  if(quad) return pack(7,quad,groups.find(x=>x!==quad))
  if(trip && other) return pack(6,trip,other)
  if(flush) return pack(5,...flush)
  if(straight(groups)) return pack(4,straight(groups))
  if(trip) return pack(3,trip,...groups.filter(x=>x!==trip).slice(0,2))
  if(pairs.length>=2) return pack(2,pairs[0],pairs[1],groups.find(x=>!pairs.slice(0,2).includes(x)))
  if(pairs.length) return pack(1,pairs[0],...groups.filter(x=>x!==pairs[0]).slice(0,3))
  return pack(0,...groups)
}
const label=cards=>ranks[score(cards)>>20]
function shuffle(a, count=a.length) {
  for(let i=0;i<count;i++){
    const j=i+Math.floor(Math.random()*(a.length-i))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}

// Each contribution threshold defines a pot with its own eligible seats.
function settle(players, board, button) {
  const order=players.slice(button+1).concat(players.slice(0,button+1))
  const levels=[...new Set(players.map(p=>p.total))].sort((a,b)=>a-b)
  let last=0
  for(const level of levels){
    const paid=order.filter(p=>p.total>=level)
    const amount=(level-last)*paid.length
    last=level
    if(!amount) continue
    if(paid.length===1){
      paid[0].stack+=amount
      paid[0].refund=amount
      continue
    }
    const live=paid.filter(p=>!p.fold)
    const best=Math.max(...live.map(p=>score([...p.cards,...board])))
    const winners=live.filter(p=>score([...p.cards,...board])===best)
    winners.forEach((p,i)=>{
      const share=Math.floor(amount/winners.length)+Number(i<amount%winners.length)
      p.stack+=share
      p.won=(p.won||0)+share
    })
  }
}
class Hand {
  constructor(stacks=[1000,1000,1000,1000],button=1){
    this.button=button
    this.deck=shuffle(deck())
    this.board=[]
    this.log=[]
    this.players=stacks.map((stack,i)=>({
      name:['You','Juno','Miles','Ivy'][i],cards:this.deck.splice(0,2),
      stack,bet:0,total:0,seen:null,action:'',fold:false,won:0
    }))
    this.price=this.step=10
    for(const [offset,n] of [[1,5],[2,10]]){
      const p=this.players[(button+offset)%4]
      this.pay(p,Math.min(n,p.stack))
      p.action=(offset===1?'SB ':'BB ')+p.bet
      this.log.push(p.name+' · '+p.action)
    }
    this.advance((button+2)%4)
  }
  get pot(){return this.players.reduce((a,p)=>a+p.total,0)}
  get street(){return ['Preflop','','','Flop','Turn','River'][this.board.length]}
  pay(p,n){p.stack-=n;p.bet+=n;p.total+=n}
  get options(){
    const p=this.players[this.turn]
    const max=p.bet+p.stack
    const call=Math.min(p.stack,this.price-p.bet)
    const min=Math.min(max,this.price+this.step)
    const raise=max>this.price && (p.seen===null||this.price-p.seen>=this.step)
      && this.players.some(q=>q!==p&&!q.fold&&q.stack+q.bet>this.price)
    return {min,max,call,raise}
  }
  act(move,n){
    if(this.done) throw Error('Hand complete')
    const p=this.players[this.turn], {min,max,call,raise}=this.options
    if(move==='fold') {p.fold=true;p.action='Fold'}
    else if(move==='call'){
      this.pay(p,call)
      p.action=call?'Call '+call:'Check'
    } else if(move==='raise' && raise && Number.isInteger(n) && n>=min && n<=max){
      this.pay(p,n-p.bet)
      p.action=(this.price?'Raise to ':'Bet ')+n
      this.step=Math.max(this.step,n-this.price)
      this.price=n
    } else throw Error('Illegal action')
    p.seen=this.price
    if(!p.stack) p.action='All in '+p.bet
    this.log.push(p.name+' · '+p.action)
    this.advance(this.turn)
  }
  advance(after){
    const live=this.players.filter(p=>!p.fold)
    const active=live.filter(p=>p.stack)
    if(live.length>1){
      if(active.length===1) this.price=Math.max(...live.map(p=>p.bet))
      for(let i=1;i<=4;i++){
        const index=(after+i)%4,p=this.players[index]
        if(!p.fold && p.stack && (p.bet<this.price || (active.length>1 && p.seen===null))){
          this.turn=index
          return
        }
      }
      if(this.board.length<5){
        this.board.push(...this.deck.splice(0,this.board.length?1:3))
        this.log.push(this.street+' · '+this.board.join(' '))
        this.price=0
        this.step=10
        for(const p of this.players){
          p.bet=0;p.seen=null
          if(!p.fold&&p.stack) p.action=''
        }
        return this.advance(this.button)
      }
    }
    this.done=true
    this.turn=-1
    this.show=live.length>1
    settle(this.players,this.board,this.button)
    if(this.show) for(const p of live) this.log.push(p.name+' · '+p.cards.join(' ')+' · '+label([...p.cards,...this.board]))
    for(const p of live) if(p.refund) this.log.push(p.name+' · Returned '+p.refund)
    this.result=live.filter(p=>p.won).map(p=>p.name+' +'+p.won).join(' / ')
    this.log.push(this.result)
  }
}

// Sample unknown boards and opponents. Never inspect the actual deck or rivals' cards.
function equity(cards,board,rivals,trials=100){
  const pool=deck().filter(c=>![...cards,...board].includes(c))
  let wins=0
  for(let i=0;i<trials;i++){
    let k=5-board.length
    shuffle(pool,k+2*rivals)
    const run=[...board,...pool.slice(0,k)]
    const mine=score([...cards,...run])
    let ties=1
    for(let j=0;j<rivals;j++){
      const theirs=score([pool[k++],pool[k++],...run])
      if(theirs>mine){ties=0;break}
      if(theirs===mine) ties++
    }
    if(ties) wins+=1/ties
  }
  return wins/trials
}
function bot(h){
  const {min,max,call,raise}=h.options
  const rivals=h.players.filter(p=>!p.fold).length-1
  const chance=equity(h.players[h.turn].cards,h.board,rivals)
  const bias=[0,-.05,.07,.015][h.turn]
  const edge=chance+bias+Math.random()*.09
  if(raise && (edge>1/(1+rivals)+.19 || Math.random()<.035) && Math.random()<.58){
    return h.act('raise',Math.min(max,Math.max(min,h.price+Math.round((h.pot+call)*.6))))
  }
  h.act(call && edge<call/(h.pot+call)+.18*call/h.players[h.turn].stack?'fold':'call')
}
if(typeof module!=='undefined') module.exports={Hand,score,label,settle,bot,equity,deck}
