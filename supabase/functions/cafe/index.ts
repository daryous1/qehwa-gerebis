const start='rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'
const chess=()=>({b:[...start],side:0,rights:'KQkq',ep:-1,quiet:0,history:[]})
const owner=p=>p==='.'?-1:p===p.toUpperCase()?0:1
const inside=(x,y)=>x>=0&&x<8&&y>=0&&y<8
function reaches(g,i,j,attack=false){
 const p=g.b[i],s=owner(p),x=i%8,y=i>>3,X=j%8,Y=j>>3,dx=X-x,dy=Y-y,a=Math.abs(dx),b=Math.abs(dy),d=s?1:-1
 if(i===j||s<0)return false
 switch(p.toLowerCase()){
 case 'p':return attack?a===1&&dy===d:dx===0?(g.b[j]==='.'&&(dy===d||(dy===2*d&&y===(s?1:6)&&g.b[i+8*d]==='.'))):(a===1&&dy===d&&(owner(g.b[j])===1-s||j===g.ep))
 case 'n':return a*b===2
 case 'k':return Math.max(a,b)===1
 case 'r':if(dx&&dy)return false;break
 case 'b':if(a!==b)return false;break
 case 'q':if(dx&&dy&&a!==b)return false;break
 }
 for(let u=x+Math.sign(dx),v=y+Math.sign(dy);inside(u,v)&&(u!==X||v!==Y);u+=Math.sign(dx),v+=Math.sign(dy))if(g.b[v*8+u]!=='.')return false
 return true
}
const threatened=(g,j,s)=>g.b.some((p,i)=>owner(p)===s&&reaches(g,i,j,true))
function tryMove(g,i,j,prom){
 if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>63||j>63)return
 const p=g.b[i],s=g.side,v=g.b[j],base=s?0:56
 if(owner(p)!==s||owner(v)===s||v.toLowerCase()==='k')return
 const n={...g,b:[...g.b]},king=p.toLowerCase()==='k',pawn=p.toLowerCase()==='p'
 if(king&&i===base+4&&[base+2,base+6].includes(j)){
 const short=j>i,right=(short?'K':'Q'),r=base+(short?7:0),mid=i+(short?1:-1)
 if(!g.rights.includes(s?right.toLowerCase():right)||g.b[r]!== (s?'r':'R')||g.b[mid]!=='.'||v!=='.'||(!short&&g.b[base+1]!=='.')||threatened(g,i,1-s))return
 n.b[i]='.';n.b[mid]=p;if(threatened(n,mid,1-s))return
 n.b[mid]=g.b[r];n.b[r]='.'
 }else if(!reaches(g,i,j))return
 n.b[i]='.';n.b[j]=p
 if(pawn&&j===g.ep&&v==='.')n.b[j+(s?-8:8)]='.'
 if(pawn&&(j<8||j>=56)){if(!['q','b','n','r'].includes(prom))return;n.b[j]=s?prom:prom.toUpperCase()}
 if(threatened(n,n.b.indexOf(s?'k':'K'),1-s))return
 for(const [k,home] of [['K',63],['Q',56],['k',7],['q',0]])if(i===home||j===home||(king&&(s===0)===(k===k.toUpperCase())))n.rights=n.rights.replace(k,'')
 n.ep=pawn&&Math.abs(j-i)===16?(i+j)/2:-1;n.quiet=pawn||v!=='.'?0:g.quiet+1;n.side=1-s;return n
}
const key=g=>g.b.join('')+g.side+g.rights+':'+(g.ep>=0&&g.b.some((p,i)=>p===(g.side?'p':'P')&&tryMove(g,i,g.ep,'q'))?g.ep:-1)
function moveChess(g,a){
 const n=tryMove(g,a.from,a.to,a.prom||'q');if(!n)throw Error('That chess move is not legal.')
 n.history=[...(g.history.length?g.history:[key(g)]),key(n)]
 let legal=false;for(let i=0;i<64&&!legal;i++)if(owner(n.b[i])===n.side)for(let j=0;j<64&&!legal;j++)legal=!!tryMove(n,i,j,'q')
 if(!legal)n.result=threatened(n,n.b.indexOf(n.side?'k':'K'),1-n.side)?(g.side?'Black':'White')+' wins by checkmate.':'Draw by stalemate.'
 else if(n.quiet>=100||n.history.filter(h=>h===key(n)).length>=3)n.result='Draw by café rules (50 moves or threefold repetition).'
 else {const pieces=n.b.map((p,i)=>[p.toLowerCase(),i]).filter(([p])=>!['.','k'].includes(p));if(!pieces.length||(pieces.length===1&&['n','b'].includes(pieces[0][0]))||(pieces.every(([p])=>p==='b')&&new Set(pieces.map(([,i])=>(i%8+(i>>3))%2)).size===1))n.result='Draw by insufficient material.'}
 return n
}
const games=['Trex','Buraco','Backgammon','Chess']
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const rand=n=>{let a=new Uint32Array(1),lim=4294967296-4294967296%n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n}
const deck=()=>Array.from({length:52},(_,i)=>i)
const shuffle=d=>{for(let i=d.length-1;i>0;i--){let j=rand(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
const rank=c=>c%52%13, suit=c=>Math.floor(c%52/13)
const hand=(g)=>g.hands[g.turn]
const sort=h=>h.sort((a,b)=>suit(a)-suit(b)||rank(a)-rank(b))
const card=c=>c%54>=52?'Joker':['2','3','4','5','6','7','8','9','10','J','Q','K','A'][rank(c)]+['♣','♦','♥','♠'][suit(c)]
function begin(type,players){
 check(games.includes(type),'Choose a game.')
 const count=players.length;check(type==='Trex'?count===4:type==='Buraco'?[2,4].includes(count):count===2,'This game needs '+(type==='Trex'?'4':type==='Buraco'?'2 or 4':'2')+' players.')
 const g={type,players,turn:0,result:'',note:''}
 if(type==='Chess')g.board=chess()
 if(type==='Backgammon'){let b=Array(24).fill(0);for(const [i,k] of [[0,2],[11,5],[16,3],[18,5]]){b[i]=k;b[23-i]=-k}Object.assign(g,{b,bar:[0,0],off:[0,0],dice:[],turn:rand(2)})}
 if(type==='Trex'){Object.assign(g,{king:0,used:[],scores:[0,0,0,0]});dealTrex(g)}
 if(type==='Buraco'){let d=shuffle(Array.from({length:104},(_,i)=>i));Object.assign(g,{hands:players.map(()=>sort(d.splice(0,11))),pots:[d.splice(0,11),d.splice(0,11)],waste:[d.pop()],stock:d,melds:[[],[]],pot:[false,false],phase:'draw'})}
 return g
}
function dealTrex(g){let d=shuffle(deck());Object.assign(g,{hands:g.players.map(()=>sort(d.splice(0,13))),turn:g.king,contract:'',trick:[],runs:[[],[],[],[]],finish:[]})}
const contracts=['King of Hearts','Diamonds','Queens','Tricks','Trex']
function trex(g,a){
 if(!g.contract){check(contracts.includes(a.contract)&&!g.used.includes(a.contract),'Choose an unused contract.');g.contract=a.contract;g.used.push(a.contract);return}
 let h=hand(g),c=a.card,idx=h.indexOf(c),s=suit(c),r=rank(c)
 if(g.contract==='Trex'){
 const fits=k=>{let pile=g.runs[suit(k)],v=rank(k);return !pile.length?v===9:v===pile[0]-1||v===pile.at(-1)+1}
 if(a.pass){check(!h.some(fits),'You have a playable card.')}else{check(idx>=0&&fits(c),'Start a suit with a jack or extend either end.');h.splice(idx,1);g.runs[s].push(r);g.runs[s].sort((a,b)=>a-b);if(!h.length){g.scores[g.turn]+=[200,150,100,50][g.finish.length];g.finish.push(g.turn)}}
 if(g.finish.length<4){do{g.turn=(g.turn+1)%4}while(!hand(g).length);return}
 }else{
 check(idx>=0,'Choose a card from your hand.');let lead=g.trick.length?suit(g.trick[0].card):s
 check(s===lead||!h.some(k=>suit(k)===lead),'Follow the lead suit.');h.splice(idx,1);g.trick.push({p:g.turn,card:c});g.turn=(g.turn+1)%4
 if(g.trick.length<4)return
 let winner=g.trick.filter(k=>suit(k.card)===lead).sort((a,b)=>rank(b.card)-rank(a.card))[0].p
 let penalty=g.trick.reduce((sum,{card:k})=>sum+(g.contract==='Diamonds'&&suit(k)===1?10:g.contract==='Queens'&&rank(k)===10?25:g.contract==='King of Hearts'&&k===37?75:0),g.contract==='Tricks'?15:0)
 g.scores[winner]-=penalty;g.turn=winner;g.note='Last trick: '+g.trick.map(t=>card(t.card)).join(' ')+' · seat '+(winner+1);g.trick=[]
 if(hand(g).length)return
 }
 if(g.used.length===5){g.king++;g.used=[]}if(g.king===4){g.result='Final scores: '+g.scores.join(' / ');return}dealTrex(g)
}
function bgOptions(g){
 let sign=g.turn?-1:1, out=[]
 for(const d of new Set(g.dice))for(const f of g.bar[g.turn]?[-1]:g.b.map((_,i)=>i).filter(i=>g.b[i]*sign>0)){
 let to=f<0?(sign>0?d-1:24-d):f+sign*d
 if(to<0||to>=24){if(f<0||g.b.some((v,i)=>v*sign>0&&(sign>0?i<18:i>5)))continue
 let distance=sign>0?24-f:f+1;if(d>distance&&g.b.some((v,i)=>v*sign>0&&(sign>0?i<f:i>f)))continue;to=24
 }else if(g.b[to]*sign < -1)continue
 out.push({f,to,d})
 }return out
}
function stepBG(g,m){let s=g.turn?-1:1;if(m.f<0)g.bar[g.turn]--;else g.b[m.f]-=s;if(m.to===24)g.off[g.turn]++;else{if(g.b[m.to]===-s){g.b[m.to]=0;g.bar[1-g.turn]++}g.b[m.to]+=s}g.dice.splice(g.dice.indexOf(m.d),1)}
function paths(g){let best=0,opts=[];for(const m of bgOptions(g)){const n={...g,b:[...g.b],dice:[...g.dice],bar:[...g.bar],off:[...g.off]};stepBG(n,m);let len=1+paths(n).best;if(len>best){opts=[];best=len}if(len===best)opts.push(m)}if(best===1&&g.dice.length===2)opts=opts.filter(m=>m.d===Math.max(...opts.map(m=>m.d)));return {best,opts}}
function backgammon(g,a){
 if(!g.dice.length){check(a.roll,'Roll the dice.');let x=rand(6)+1,y=rand(6)+1;g.dice=x===y?[x,x,x,x]:[x,y];g.note='Rolled '+x+' and '+y}
 else{const m=g.moves.find(m=>m.f===a.f&&m.d===a.d);check(m,'Choose an available move.');stepBG(g,m)}
 if(g.off[g.turn]===15){g.result='Seat '+(g.turn+1)+' wins.';return}g.moves=paths(g).opts
 if(!g.moves.length){g.dice=[];g.turn=1-g.turn}
}
function validMeld(cards){
 if(cards.length<3||cards.length>13)return false
 const seq=[...cards].sort((a,b)=>rank(a)-rank(b)),twos=seq.filter(c=>rank(c)===0)
 // A same-suit two may be natural; one remaining two may substitute.
 for(const wild of [null,...twos]){
 const natural=seq.filter(c=>c!==wild),r=natural.map(rank)
 if(natural.length<2||natural.some(c=>suit(c)!==suit(natural[0]))||new Set(r).size!==r.length)continue
 for(const aceLow of [false,true]){const vals=r.map(x=>aceLow&&x===12?-1:x);if(Math.max(...vals)-Math.min(...vals)+1<=cards.length)return true}
 }return false
}
function buraco(g,a){const h=hand(g),team=g.turn%2
 if(g.phase==='draw'){check(['stock','waste'].includes(a.draw),'Draw first.');if(a.draw==='stock'){check(g.stock.length,'Stock is empty.');h.push(g.stock.pop())}else{check(g.waste.length,'Discard pile is empty.');h.push(...g.waste);g.waste=[]}sort(h);g.phase='play';return}
 const ids=a.cards||[];check(ids.length&&new Set(ids).size===ids.length&&ids.every(i=>h.includes(i)),'Select cards from your hand.')
 let target=g.melds[team][a.meld],pile=[...(target||[]),...ids]
 if(a.discard)check(ids.length===1,'Discard one card.');else check(validMeld(pile),'Use a suited run of at least three cards, with at most one wild two.')
 if(h.length===ids.length&&g.pot[team])check(g.melds[team].some(m=>m.length>=7)||(!a.discard&&pile.length>=7),'Make a seven-card buraco before going out.')
 g.hands[g.turn]=h.filter(i=>!ids.includes(i))
 if(a.discard)g.waste.push(ids[0]);else if(target)g.melds[team][a.meld]=pile;else g.melds[team].push(pile)
 if(!hand(g).length){if(!g.pot[team]){g.hands[g.turn]=sort(g.pots.shift());g.pot[team]=true}else{g.result='Team '+(team+1)+' wins the hand.';return}}
 if(a.discard){g.phase='draw';g.turn=(g.turn+1)%g.players.length;if(!g.stock.length)g.result='Stock exhausted. Hand drawn.'}
}
function play(g,id,a){check(!g.result&&g.players[g.turn]===id,'Wait for your turn.');if(g.type==='Chess'){g.board=moveChess(g.board,a);g.turn=g.board.side;g.result=g.board.result||''}else if(g.type==='Backgammon')backgammon(g,a);else if(g.type==='Trex')trex(g,a);else buraco(g,a)}
function visibleGame(g,id){if(!g)return null;const {hands,stock,pots,...safe}=g;return {...safe,hand:hands?.[g.players.indexOf(id)]||[],counts:hands?.map(h=>h.length),stockCount:stock?.length,board:g.board?{b:g.board.b,side:g.board.side}:undefined}}
const token=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
const fail=(m)=>{throw Error(m)}
const requireThat=(v,m)=>v||fail(m)
const clean=(s,max)=>String(s??'').trim().slice(0,max)
const empty=()=>({users:{},tables:{}})

const seat=(t,u)=>t.members.includes(u.id)
const tableView=(t,u,S)=>({id:t.id,name:t.name,choice:t.choice,owner:t.owner,members:t.members.map(id=>({id,name:S.users[id]?.name||'Guest',voice:(t.voice[id]||0)>Date.now()-45000})),players:t.players,created:t.created})
async function api(req,env){
 const reply=(data,status=200,c='')=>{let headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};if(c)data.session=c;return new Response(JSON.stringify(data),{status,headers})}
 try{
 const url=new URL(req.url), action=url.pathname.split('/').pop(),write=req.method==='POST'
 if(!['GET','POST'].includes(req.method)||(!write&&action!=='state'))return reply({error:'Method unavailable.'},405)
 
 let body=write?await req.text():'';if(body.length>20000)return reply({error:'Request is too large.'},413)
 let a=body?JSON.parse(body):{},now=Date.now(),secret=req.headers.get('x-cafe-session')||'',session=secret?await hash(secret):''
 for(let retry=0;retry<12;retry++){
 let row=await readState(),S=row.data,u=Object.values(S.users).find(u=>u.session===session),out={},c=''
 if(action==='guest'){
 if(u)return reply({ok:true});let name=clean(a.name,28);requireThat(name,'Enter a nickname.');let key=token(),id=crypto.randomUUID();S.users[id]={name,id,session:await hash(key),friends:[],blocks:[]};c=key
 }else if(action==='restore'){
 requireThat(/^[a-f0-9]{64}$/.test(a.key),'Invalid recovery key.');let k=await hash(a.key);u=Object.values(S.users).find(u=>u.recovery===k);requireThat(u,'Recovery key unavailable.');let key=token();u.session=await hash(key);delete u.recovery;c=key
 }else{
 if(!u)return reply({guest:true},401)
 let t=S.tables[a.table||url.searchParams.get('table')],friend=id=>u.friends.includes(id),blocked=id=>u.blocks.includes(id)||S.users[id]?.blocks.includes(u.id)
 if(action==='state'){
 const tables=Object.values(S.tables).filter(t=>seat(t,u)||t.members.some(friend)&&!t.members.some(blocked))
 out={me:{id:u.id,name:u.name,recovery:!!u.recovery},friends:u.friends.map(id=>({id,name:S.users[id]?.name})),tables:tables.map(t=>tableView(t,u,S)),pending:Object.values(S.tables).filter(t=>t.wait[u.id]).map(t=>({id:t.id,name:t.name}))}
 if(t&&seat(t,u)){out.table={...tableView(t,u,S),invite:t.invite,wait:Object.keys(t.wait).filter(id=>!blocked(id)).map(id=>({id,name:S.users[id].name})),messages:t.messages.filter(m=>!blocked(m.id)),signals:t.signals.filter(m=>m.to===u.id&&m.seq>Number(url.searchParams.get('since')||0)&&now-m.time<60000),game:visibleGame(t.game,u.id),version:t.version}}
 return reply(out)
 }else if(action==='recovery'){out.key=token();u.recovery=await hash(out.key)}
 else if(action==='create'){requireThat(!Object.values(S.tables).some(t=>seat(t,u)),'Leave your current table first.');const id=crypto.randomUUID();S.tables[id]={id,name:clean(a.name,42)||u.name+'’s table',created:now,owner:u.id,members:[u.id],wait:{},players:[u.id],messages:[],signals:[],seq:0,version:0,voice:{},invite:token(),choice:games.includes(a.game)?a.game:'Trex'};out.table=id}
 else if(action==='delete'){for(const t of Object.values(S.tables)){depart(t,u.id,S);t.messages=t.messages.filter(m=>m.id!==u.id);delete t.wait[u.id]}for(const v of Object.values(S.users)){v.friends=v.friends.filter(id=>id!==u.id);v.blocks=v.blocks.filter(id=>id!==u.id)}delete S.users[u.id];c='deleted'}
 else if(action==='join'||action==='request'){if(action==='request')t=Object.values(S.tables).find(t=>t.invite===a.invite)
 requireThat(t&&!t.members.some(blocked),'Table unavailable.');if(!seat(t,u)){requireThat(!Object.values(S.tables).some(t=>seat(t,u)),'Leave your current table first.');if(t.members.some(friend)){requireThat(t.members.length<8,'The table is full.');t.members.push(u.id)}else{requireThat(action==='request','A seated friend must invite you.');t.wait[u.id]=now}}out.table=t.id}
 else{
 requireThat(t&&seat(t,u),'You are no longer at this table.')
 if(action==='approve'||action==='decline'){requireThat(t.wait[a.id],'Request expired.');if(action==='approve'){const v=S.users[a.id];requireThat(!Object.values(S.tables).some(x=>seat(x,v))&&t.members.length<8&&!t.members.some(id=>v.blocks.includes(id)||S.users[id].blocks.includes(v.id)),'This guest cannot join.');t.members.push(v.id);if(!u.friends.includes(v.id))u.friends.push(v.id);if(!v.friends.includes(u.id))v.friends.push(u.id);for(const x of Object.values(S.tables))delete x.wait[v.id]}delete t.wait[a.id]}
 else if(action==='leave')depart(t,u.id,S)
 else if(action==='block'){requireThat(a.id!==u.id&&t.members.includes(a.id),'Choose a table member.');if(!u.blocks.includes(a.id))u.blocks.push(a.id);u.friends=u.friends.filter(id=>id!==a.id);S.users[a.id].friends=S.users[a.id].friends.filter(id=>id!==u.id);depart(t,u.id,S)}
 else if(action==='message'){let msg=clean(a.text,600);requireThat(msg,'Write a message.');requireThat(!t.messages.some(m=>m.id===u.id&&now-m.time<600),'Please slow down.');t.messages.push({id:u.id,name:u.name,text:msg,time:now});t.messages=t.messages.slice(-100)}
 else if(action==='seat'){requireThat(!t.game||t.game.result,'Finish or end the current game first.');if(t.players.includes(u.id))t.players=t.players.filter(id=>id!==u.id);else{requireThat(t.players.length<4,'All player seats are taken.');t.players.push(u.id)}}
 else if(action==='choose'||action==='start'||action==='end'){requireThat(t.owner===u.id,'Only the table host can do that.');if(action==='end'){t.game=null}else if(action==='start'){requireThat(!t.game||t.game.result,'A game is already underway.');t.game=begin(t.choice,[...t.players])}else{requireThat(!t.game||t.game.result,'End the current game first.');requireThat(games.includes(a.game),'Unknown game.');t.choice=a.game;t.game=null}t.version++}
 else if(action==='move'){requireThat(t.game&&t.version===a.version,'The game has changed. Refresh your move.');play(t.game,u.id,a.move);t.version++}
 else if(action==='voice'){let was=t.voice[u.id]||0;if(a.on){t.voice[u.id]=now;if(!was||now-was>45000)t.signals=t.signals.filter(s=>s.from!==u.id&&s.to!==u.id)}else delete t.voice[u.id];out.iceServers=[{urls:'stun:stun.l.google.com:19302'}];if(env.TURN_URL&&env.TURN_SECRET){let username=Math.floor(now/1000+3600)+':'+u.id;let k=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.TURN_SECRET),{name:'HMAC',hash:'SHA-1'},false,['sign']);let sig=await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(username));out.iceServers.push({urls:env.TURN_URL,username,credential:btoa(String.fromCharCode(...new Uint8Array(sig)))})}}
 else if(action==='signal'){requireThat(t.voice[u.id]>now-45000&&t.voice[a.to]>now-45000&&t.members.includes(a.to)&&a.to!==u.id,'Voice peer unavailable.');t.signals=t.signals.filter(s=>now-s.time<60000);t.signals.push({seq:++t.seq,time:now,from:u.id,to:a.to,data:a.data})}
 else fail('Unknown action.')
 }}
 if(await saveState(row.rev,S))return reply(out,200,c)
 }return reply({error:'The café is busy. Try again.'},409)
 }catch(e){return reply({error:e.message},400)}
}
function depart(t,id,S){delete t.wait[id];if(!t.members.includes(id))return;t.members=t.members.filter(x=>x!==id);t.players=t.players.filter(x=>x!==id);delete t.voice[id];t.signals=t.signals.filter(x=>x.to!==id&&x.from!==id);if(t.game?.players.includes(id)){t.game=null;t.version++}if(t.owner===id)t.owner=t.members[0];if(!t.members.length)delete S.tables[t.id]}
// Only this function can read the private café state through the Data API.
function databaseHeaders() {
 const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}')
 const key=keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
 if(!key)throw Error('Database service credential unavailable.')
 const headers={'apikey':key,'Content-Type':'application/json'}
 if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key
 return headers
}
const databaseUrl=()=>Deno.env.get('SUPABASE_URL')+'/rest/v1/qehwa_state'
async function readState(){
 const response=await fetch(databaseUrl()+'?id=eq.1&select=rev,data',{headers:databaseHeaders()})
 if(!response.ok)throw Error('Database unavailable. Check setup.sql and the project Data API.')
 const rows=await response.json()
 if(!rows[0])throw Error('Café database missing. Run setup.sql.')
 return rows[0]
}
async function saveState(rev,data){
 const response=await fetch(databaseUrl()+'?id=eq.1&rev=eq.'+rev+'&select=id',{method:'PATCH',headers:{...databaseHeaders(),Prefer:'return=representation'},body:JSON.stringify({data,rev:rev+1})})
 if(!response.ok)throw Error('Could not save the café state.')
 return (await response.json()).length===1
}
Deno.serve(async req=>{
 const origin=Deno.env.get('CAFE_ORIGIN')
 if(!origin||req.headers.get('origin')!==origin)return new Response('Configure CAFE_ORIGIN to match the GitHub Pages origin.',{status:403})
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type, x-cafe-session','Access-Control-Max-Age':'86400','Vary':'Origin','Cache-Control':'no-store'}
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 const res=await api(req,{TURN_URL:Deno.env.get('TURN_URL'),TURN_SECRET:Deno.env.get('TURN_SECRET')})
 return new Response(res.body,{status:res.status,headers:{...headers,'Content-Type':'application/json'}})
})
