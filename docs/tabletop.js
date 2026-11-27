const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A']
const suits = ['♣','♦','♥','♠']
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function face(id, extra = '') {
  const suit=Math.floor(id % 52 / 13), rank=ranks[id % 52 % 13]
  return `<span class="playing-card suit-${suit} ${extra}"><b>${rank}</b><i>${suits[suit]}</i></span>`
}
function person(table,seat) {
  const game=table.game, id=game.players[seat], name=table.members.find(m=>m.id===id)?.name || 'Guest'
  const initials=Array.from(name.trim().split(/\s+/u).slice(0,2).map(n=>Array.from(n)[0]).join('')).join('')
  return `<span class="player"><span aria-hidden="true" class="avatar av${seat}">${escape(initials)}</span><span><strong>${escape(name)}</strong><small>${game.counts ? game.counts[seat]+' cards' : ['Ivory','Onyx'][seat]}${!game.result&&seat===game.turn?' · To play':''}</small></span></span>`
}
function pile(label,action,count,top,enabled) {
  const picture=top!==undefined?face(top):count?'<span class="back-pattern">✥</span>':'<span class="empty-pile">—</span>'
  return `<button class="deck-pile" data-act="draw" data-v="${action}" aria-label="${label}, ${count} cards" ${enabled&&count?'':'disabled'}><span class="pile-picture">${picture}<span class="pile-count">${count}</span></span><span>${label}</span></button>`
}
export function cardTable(t,me,selected) {
  const g=t.game, my=g.players.indexOf(me),active=my===g.turn&&!g.result
  function team(n){
    const seats=g.players.map((_,i)=>i).filter(i=>i%2===n)
    const rows=g.melds[n].map((run,i)=>{
      const mayAdd=active&&my%2===n&&g.phase==='play', tag=mayAdd?'button':'div'
      return `<${tag} class="run-row" ${mayAdd?`data-act="meld" data-v="${i}" aria-label="Add selected cards to run ${i+1}"`:''}><span class="run-index">${i+1}</span>${run.map(c=>face(c)).join('')}</${tag}>`
    }).join('')
    return `<section class="team-zone"><div class="zone-head"><b>Team ${n+1}</b>${seats.map(i=>person(t,i)).join('')}</div><div class="team-runs">${rows||'<small>No runs yet</small>'}</div></section>`
  }
  let body=''
  if(g.type==='Buraco'){
    const near=my<0?0:my%2, draw=active&&g.phase==='draw'
    body=team(1-near)+'<div class="pile-area">'+pile('Stock','stock',g.stockCount,undefined,draw)+pile('Discard','waste',g.waste.length,g.waste.at(-1),draw)+'</div>'+team(near)
    if(active&&g.phase==='play')body+='<div class="turn-tools"><button data-act="meld" data-v="-1">Lay new run</button><button data-act="discard">Discard selected card</button></div>'
  }else{
    body='<div class="trex-seats">'+g.players.map((_,i)=>`<div>${person(t,i)}<small>${g.scores[i]} points</small></div>`).join('')+'</div>'
    if(!g.contract&&active)body+='<div class="turn-tools">'+['King of Hearts','Diamonds','Queens','Tricks','Trex'].filter(x=>!g.used.includes(x)).map(x=>`<button data-act="contract" data-v="${x}">${x}</button>`).join('')+'</div>'
    if(g.contract)body+='<h3 class="contract-title">'+escape(g.contract)+'</h3>'
    if(g.contract==='Trex'){
      body+=g.runs.map((run,s)=>'<div class="run-row"><span class="run-index">'+suits[s]+'</span>'+run.map(r=>face(13*s+r)).join('')+'</div>').join('')
      if(active)body+='<button data-act="pass">Pass</button>'
    }else if(g.contract){body+='<div class="trick-area">'+(g.trick.map(k=>'<div>'+face(k.card)+'<small>'+escape(t.members.find(m=>m.id===g.players[k.p])?.name||'Guest')+'</small></div>').join('')||'New trick')+'</div>'}
    if(g.note)body+='<small>'+escape(g.note)+'</small>'
  }
  if(g.hand.length){body+='<div class="hand-title">Your hand</div><div class="hand-cards">'+g.hand.map(c=>`<button data-act="card" data-v="${c}" aria-pressed="${selected.includes(c)}" class="${selected.includes(c)?'raised':''}">${face(c)}</button>`).join('')+'</div>'}
  return '<div class="card-felt">'+body+'</div>'
}
const pipPositions=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
function die(n,spent){return `<span role="img" aria-label="Die ${n}${spent?', used':''}" class="die ${spent?'spent':''}">${Array.from({length:9},(_,i)=>'<i class="'+(pipPositions[n].includes(i)?'pip':'')+'"></i>').join('')}</span>`}
function chips(n){return Array.from({length:Math.min(5,Math.abs(n))},(_,j)=>`<i class="checker ${n>0?'ivory':'onyx'}">${j===4&&Math.abs(n)>5?Math.abs(n):''}</i>`).join('')}
export function backgammon(t,me,source){
  const g=t.game,active=!g.result&&g.players[g.turn]===me, moves=active?g.moves||[]:[],targets=moves.filter(m=>m.f===source)
  function point(i,upper){
    const start=moves.some(m=>m.f===i),end=targets.some(m=>m.to===i)
    return `<button class="triangle ${upper?'upper':'lower'} shade${i%2} ${start?'origin':''} ${end?'target':''} ${source===i?'picked':''}" data-act="point" data-v="${i}" data-spot="${i}" aria-label="Point ${i+1}, ${Math.abs(g.b[i])} ${g.b[i]<0?'black':'white'} checkers" ${start||end?'':'disabled'}><span class="number">${i+1}</span><span class="tower">${chips(g.b[i])}</span></button>`
  }
  const upper=Array.from({length:12},(_,j)=>12+j),lower=Array.from({length:12},(_,j)=>11-j)
  const row=(indices,up)=>indices.map((i,j)=>(j===6?'<span class="hinge"></span>':'')+point(i,up)).join('')
  let dice=g.note?.match(/^Rolled ([1-6]) and ([1-6])/);let rolled=dice?dice.slice(1).map(Number):[]
  const remaining=[...g.dice];if(rolled.length&&rolled[0]===rolled[1])rolled=[...rolled,...rolled]
  const faces=rolled.map(n=>{let i=remaining.indexOf(n);if(i>=0)remaining.splice(i,1);return die(n,i<0)}).join('')
  const special=(i,label,enabled)=>`<button data-spot="${i}" data-act="point" data-v="${i}" class="board-tray ${source===i?'picked':''}" ${enabled?'':'disabled'}>${label}</button>`
  return `<div class="bg-players">${g.players.map((_,i)=>person(t,i)).join('')}</div><div class="wood-board"><div class="board-row">${row(upper,true)}</div><div class="board-mid"><div class="dice">${faces||'<span>Opening roll</span>'}</div>${active&&!g.dice.length?'<button data-act="roll">Roll dice</button>':''}</div><div class="board-row">${row(lower,false)}</div></div><div class="board-trays">${special(-1,'Bar · '+g.bar.join(' / '),moves.some(m=>m.f===-1))}${special(24,'Bear off · '+g.off.join(' / '),targets.some(m=>m.to===24))}</div>${active&&g.dice.length?'<p class="meta">'+(source===null?'Tap a highlighted stack.':'Tap a highlighted destination.')+'</p>':''}`
}
export function animateBoard(previous,current,root){
 if(!previous||!current||previous.id!==current.id||current.version!==previous.version+1||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const a=previous.game,b=current.game;if(a?.type!=='Backgammon'||b?.type!=='Backgammon')return
 if(!a.dice.length){for(const d of root.querySelectorAll('.die'))d.animate([{transform:'translateY(-15px) rotate(-100deg)'},{transform:'translateY(2px) rotate(15deg)',offset:.72},{transform:'none'}],{duration:420});return}
 const owner=a.turn,sign=owner?-1:1,count=(g,i)=>Math.max(0,g.b[i]*sign)
 const from=a.bar[owner]>b.bar[owner]?-1:a.b.findIndex((_,i)=>count(a,i)>count(b,i))
 const to=b.off[owner]>a.off[owner]?24:b.b.findIndex((_,i)=>count(a,i)<count(b,i))
 const start=root.querySelector('[data-spot="'+from+'"]'),target=root.querySelector('[data-spot="'+to+'"]')
 if(!start||!target||to===-1)return
 const pos=(el,first)=>{const items=el.querySelectorAll('.checker');return (items[items.length-1]||el.querySelector('.number')||el).getBoundingClientRect()}
 const p=pos(start),q=pos(target);const dst=target.querySelector('.checker:last-child');let ghost=document.createElement('i');ghost.className='checker flying '+(owner?'onyx':'ivory');let size=dst?.offsetWidth||Math.min(32,start.clientWidth);Object.assign(ghost.style,{width:size+'px',height:size+'px',left:q.left+(q.width-size)/2+'px',top:q.top+(q.height-size)/2+'px'});document.body.append(ghost)
 if(dst)dst.style.visibility='hidden'
 const animation=ghost.animate([{transform:`translate(${p.left+p.width/2-q.left-q.width/2}px,${p.top+p.height/2-q.top-q.height/2}px)`},{transform:'translate(0,0)'}],{duration:390,easing:'ease-out'})
 animation.onfinish=animation.oncancel=()=>{ghost.remove();if(dst)dst.style.visibility=''}
}
