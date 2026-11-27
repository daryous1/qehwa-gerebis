import {backgammon,cardTable,animateBoard} from './tabletop.js'
import {apiFetch,hasSession} from './connection.js'
import * as voice from './voice.js'
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog'),esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const games={Trex:'4 players',Buraco:'2 or 4 players',Backgammon:'2 players',Chess:'2 players'}
const rules={Trex:'Individual kingdoms. Each king chooses five contracts. Follow suit in tricks. Diamonds cost 10 each, queens 25, the king of hearts 75 and each trick 15 in its contract. In Trex, build out from the jacks. Finishers earn 200, 150, 100 and 50. Highest total after four kingdoms wins.',Buraco:'Café single-hand rules. Two decks, no jokers. In four-player games, opposite seats are partners. Draw one stock card or take the whole discard pile. Lay suited runs of three or more; one two may substitute. Use all your cards to take your team’s reserve. Going out after making a seven-card run wins. An exhausted stock draws the hand.',Backgammon:'White moves from point 1 to 24, Black from 24 to 1. Enter from the bar first. Use both dice when possible and the higher one when only one can be used. Bear off all 15 to win. Single game with a randomly chosen starter, no doubling cube.',Chess:'White moves first. Select a piece and its destination. Castling, en passant and promotion are supported. Threefold repetition and the fifty-move rule draw automatically.'}
const btn=(label,action,v='',cl='ghost small')=>'<button class="'+cl+'" data-act="'+action+'" data-v="'+esc(v)+'">'+esc(label)+'</button>'
let state={tables:[],friends:[],pending:[]},tid=sessionStorage.getItem(location.pathname+'qg-table')||'',invite=location.hash.slice(1).replace(/^invite=/,''),sel=[],pendingFn=null,selectedGame='Trex',lastHTML='',lastVer='',fetchNo=0,notifyTimer,installEvt=null,voiceBusy=false
if(!/^[a-f0-9]{64}$/.test(invite))invite=''
function notice(s){if(dlg.open){let el=$('#feedback');if(el)el.textContent=s}else{$('#notice').textContent=s;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('#notice').textContent='',5500)}}
function modal(html){$('#modal').innerHTML=html+'<p id="feedback" role="status"></p>';if(!dlg.open)dlg.showModal()}
$('#close').onclick=()=>dlg.close()
function pickTable(id){tid=id||'';if(tid)sessionStorage.setItem(location.pathname+'qg-table',tid);else sessionStorage.removeItem(location.pathname+'qg-table');lastHTML='';sel=[]}
async function post(action,data={}){let r=await apiFetch(action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({table:tid,...data})});let j=await r.json();if(!r.ok)throw Error(j.error||'Please re-enter the café.');return j}
async function refresh(){let seq=++fetchNo,r=await apiFetch('state?table='+encodeURIComponent(tid)+'&since='+voice.since(),{cache:'no-store'}),s=await r.json();if(seq!==fetchNo)return
 if(r.status===401){state={tables:[],friends:[],pending:[]};render();return}if(!r.ok)throw Error(s.error)
 state=s;let seated=s.tables.find(t=>t.members.some(m=>m.id===s.me.id))
 if(!s.table&&seated){pickTable(seated.id);return refresh()}if(tid&&!s.table&&!s.pending.some(p=>p.id===tid))pickTable('')
 if(lastVer!==s.table?.version){sel=[];lastVer=s.table?.version}render()
 if(s.table&&voice.voiceOn())await voice.sync(s.table,notice);else if(!s.table&&voice.voiceOn())await voice.disconnect()
}
function guest(fn){if(state.me)return fn();pendingFn=fn;modal('<h2>Take a seat</h2><p>Choose the name your friends will recognize. This device remembers you.</p><form id="guestform"><label>Nickname<input name="name" required maxlength="28" autocomplete="nickname" autofocus></label><button>Enter the café</button></form>'+btn('Use a recovery key','restore'))}
function create(game){selectedGame=game;guest(()=>modal('<h2>Open a table</h2><form id="createform"><label>Table name<input name="name" required maxlength="42" value="'+esc(state.me.name+'’s table')+'"></label><label>Game<select name="game">'+Object.keys(games).map(k=>'<option '+(k===game?'selected':'')+'>'+k+'</option>').join('')+'</select></label><button>Open table</button></form>'))}
function profile(){if(!state.me){guest(()=>profile());return}modal('<h2>'+esc(state.me.name)+'</h2><p>Your guest profile is remembered on this device.</p><h3>Recovery</h3><p>Save a private recovery key to restore your friendships on a new device. Using it signs out the old device.</p><div class="actions">'+btn(state.me.recovery?'Replace recovery key':'Create recovery key','key')+btn('Delete my profile','delete','','ghost small danger')+'</div><h3 style="margin-top:18px">Friends</h3><p>'+esc(state.friends.map(f=>f.name).join(', ')||'Your approved café invitations connect you with friends.')+'</p>')}
$('#profile').onclick=()=>profile()
function lobby(){let list=state.tables.map(t=>'<div class="tablecard row"><div><h3>'+esc(t.name)+'</h3><p class="meta">'+esc(t.choice)+' · '+esc(t.members.map(m=>m.name).join(', '))+'</p></div>'+btn('Join table','join',t.id)+'</div>').join('')
 return '<section class="hero"><div class="copy"><div class="kicker">Qamichli coffeehouse</div><h1>The café</h1><p>Pull up a chair for conversation and a game with friends.</p>'+btn('＋ Open a table','create','','gold')+'</div></section>'+(invite?'<div class="panel row"><p>You have a table invitation.</p>'+btn('Request a seat','request')+'</div>':'')+'<div class="sectionhead"><h2>Your tables</h2>'+btn('Join by invite','link')+'</div>'+state.pending.map(p=>'<div class="panel">Waiting for someone at '+esc(p.name)+' to admit you.</div>').join('')+(list||'<div class="panel empty"><span class="glyph" aria-hidden="true">♧</span><div><h3>No tables open yet</h3><p class="meta">Open one for your friends, or join with an invitation.</p></div></div>')+'<div class="sectionhead"><h2>Game shelf</h2></div><div class="grid">'+Object.entries(games).map(([k,n])=>'<button class="tile" data-act="gameinfo" data-v="'+k+'"><img alt="" src="./'+k.toLowerCase()+'.svg"><div><h3>'+k+'</h3><span>'+n+'</span></div></button>').join('')+'</div><footer class="row"><span>Qehwa Gerebis · Qamichli coffeehouse</span>'+btn('Install app','install')+'</footer>'}
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],suits=['♣','♦','♥','♠'],card=c=>ranks[c%52%13]+suits[Math.floor(c%52/13)]
function gameUI(t){let g=t.game;if(!g)return '<p class="rules">'+esc(rules[t.choice])+'</p>'
 let active=g.players[g.turn]===state.me.id&&!g.result,html='<p><b>'+esc(g.result||(active?'Your turn':(t.members.find(m=>m.id===g.players[g.turn])?.name||'Player')+'’s turn'))+'</b></p>'
 if(g.type==='Chess'){const chars={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟','.':''};html+='<div class="chess">'+g.board.b.map((p,i)=>'<button aria-label="'+('abcdefgh'[i%8])+(8-(i>>3))+' '+esc(p)+'" class="'+(((i%8+(i>>3))%2)?'dark ':'')+(sel.includes(i)?' chosen':'')+'" data-act="square" data-v="'+i+'" '+(active?'':'disabled')+'>'+chars[p]+'</button>').join('')+'</div>'}
 if(g.type==='Backgammon')html+=backgammon(t,state.me.id,boardSource)
 if(g.type==='Buraco'||g.type==='Trex')html+=cardTable(t,state.me.id,sel)
 return html+'<details><summary>House rules</summary><p class="rules">'+esc(rules[g.type])+'</p></details>'
}
function room(t){let host=t.owner===state.me.id,inGame=t.game&&!t.game.result;return '<div class="sectionhead"><div><p class="meta">Coffeehouse table</p><h1 style="font-size:2.5rem">'+esc(t.name)+'</h1></div>'+btn('Leave table','leave')+'</div><div class="room"><section><div class="panel"><div class="row"><h2>'+esc(t.choice)+'</h2><span class="pill">'+games[t.choice]+'</span></div><p class="meta">Player seats · '+esc(t.players.map(id=>t.members.find(m=>m.id===id)?.name).join(', ')||'Empty')+'</p><div class="actions">'+(!inGame?btn(t.players.includes(state.me.id)?'Watch instead':'Take player seat','seat'):'')+(host?(inGame?btn('End game','end'):btn('Start game','start')+btn('Change game','choose')):'')+'</div><hr style="border:0;border-top:1px solid var(--line);margin:15px 0">'+gameUI(t)+'</div></section><aside><div class="panel"><div class="row"><h3>At the table</h3>'+btn('Invite','invite')+'</div><div class="members">'+t.members.map(m=>'<span class="pill">'+esc(m.name)+(m.id===t.owner?' · host':'')+(m.voice?' · voice':'')+'</span>').join('')+'</div><div class="actions">'+(voice.voiceOn()?btn(voice.muted()?'Unmute':'Mute','mute')+btn('Leave voice','off'):btn('Join voice','on','',''))+btn('Members','members')+'</div>'+t.wait.map(w=>'<div class="actions">'+esc(w.name)+' asks to join '+btn('I know them','approve',w.id)+btn('Decline','decline',w.id)+'</div>').join('')+'</div></aside></div>'}
let boardSource=null,previousTable=null,chatTable='',chatSignature=''
function updateChat(t){
 let dock=$('#chat-dock')
 document.body.classList.toggle('seated',!!t)
 if(!t){dock?.remove();chatTable='';chatSignature='';return}
 if(!dock||chatTable!==t.id){
  dock?.remove();dock=document.createElement('section');dock.id='chat-dock';dock.setAttribute('aria-label','Table chat')
  dock.innerHTML='<div class="dock-inner"><b>Table chat</b><div class="messages" role="log" aria-live="polite"></div><form id="chat" class="compose"><input name="text" aria-label="Message" maxlength="600" placeholder="Write a message…" required><button>Send</button></form></div>'
  document.body.append(dock);chatTable=t.id;chatSignature=''
 }
 const signature=JSON.stringify(t.messages)
 if(signature===chatSignature)return
 const messages=dock.querySelector('.messages'),atEnd=messages.scrollHeight-messages.scrollTop-messages.clientHeight<12
 messages.innerHTML=t.messages.map(m=>'<p><b>'+esc(m.name)+'</b> '+esc(m.text)+'</p>').join('')||'<p class="meta">Say hello to your table.</p>'
 if(atEnd||!chatSignature)messages.scrollTop=messages.scrollHeight
 chatSignature=signature
}
function render(){
 const t=state.table
 if(t?.version!==previousTable?.version||t?.id!==previousTable?.id)boardSource=null
 updateChat(t)
 const html=t?room(t):lobby()
 $('#profile').textContent=state.me?state.me.name:'Guest profile'
 if(html!==lastHTML){app.innerHTML=html;lastHTML=html;animateBoard(previousTable,t,app)}
 previousTable=t
}
function positionChat(){const v=window.visualViewport;if(v)document.documentElement.style.setProperty('--keyboard',Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px')}
window.visualViewport?.addEventListener('resize',positionChat)
window.visualViewport?.addEventListener('scroll',positionChat)
async function move(m){await post('move',{version:state.table.version,move:m});sel=[]}
async function run(act,v){
 const t=state.table,g=t?.game
 if(act==='create')return create(selectedGame)
 if(act==='gameinfo')return modal('<h2>'+esc(v)+'</h2><p>'+esc(rules[v])+'</p><div class="actions">'+btn('Open a '+v+' table','newgame',v,'')+'</div>')
 if(act==='newgame')return create(v)
 if(act==='restore')return modal('<h2>Recover profile</h2><form id="restoreform"><label>Private recovery key<input name="key" autocomplete="off" required></label><button>Recover</button></form>')
 if(act==='key'){if(state.me.recovery&&!confirm('Replace your previous recovery key?'))return;let r=await post('recovery');modal('<h2>Your recovery key</h2><p>Save this somewhere private. Anyone with this key can access your profile. It can be used once.</p><code>'+r.key+'</code>'+btn('Copy key','copy',r.key));return refresh()}
 if(act==='delete'){if(confirm('Permanently delete this guest profile and its friendships?')){await voice.disconnect();await post('delete');dlg.close();pickTable('');await refresh()}return}
 if(act==='link')return modal('<h2>Join a table</h2><form id="inviteform"><label>Invitation link<input name="link" required placeholder="Paste an invitation"></label><button>Request a seat</button></form>')
 if(act==='request')return guest(async()=>{let r=await post('request',{invite});pickTable(r.table);invite='';history.replaceState(null,'',location.pathname);dlg.close();await refresh()})
 if(act==='join'){await post('join',{table:v});pickTable(v)}
 else if(act==='install'){if(installEvt){await installEvt.prompt();installEvt=null;return}return modal('<h2>Install Qehwa Gerebis</h2><p>On Android, open the browser menu and choose Install app or Add to Home screen. On iPhone, open this site in Safari, tap Share, then Add to Home Screen.</p>')}
 else if(act==='invite'){let url=new URL('./',location.href).href+'#invite='+t.invite;return modal('<h2>Invite a friend</h2><p>Send this link to someone you know. A seated member approves their first visit.</p><code>'+esc(url)+'</code>'+btn('Copy invitation','copy',url))}
 else if(act==='copy'){await navigator.clipboard.writeText(v);notice('Copied.');return}
 else if(act==='members'){return modal('<h2>Table members</h2>'+t.members.map(m=>'<div class="row"><p>'+esc(m.name)+'</p>'+(m.id!==state.me.id?btn('Block & leave','block',m.id):'')+'</div>').join(''))}
 else if(act==='block'){if(!confirm('Block this guest and leave the table?'))return;await voice.disconnect();await post('block',{id:v});dlg.close();pickTable('')}
 else if(act==='leave'){if(!confirm('Leave this table? Leaving a player seat ends the current game.'))return;await voice.disconnect();await post('leave');pickTable('')}
 else if(act==='on'){if(voiceBusy||voice.voiceOn())return;voiceBusy=true;try{let table=tid;await voice.connect(state.me.id,(k,d)=>post(k,{...d,table}))}finally{voiceBusy=false}}
 else if(act==='off')await voice.disconnect()
 else if(act==='mute')voice.mute()
 else if(act==='choose')return modal('<h2>Choose a game</h2><div class="actions">'+Object.keys(games).map(k=>btn(k,'pick',k)).join('')+'</div>')
 else if(act==='pick'){await post('choose',{game:v});dlg.close()}
 else if(['start','seat','approve','decline','end'].includes(act)){if(act==='end'&&!confirm('End this game for everyone?'))return;await post(act,{id:v})}
 else if(act==='square'){if(g.players[g.turn]!==state.me.id)return;let i=+v,p=g.board.b[i];if(p!=='.'&&(p===p.toUpperCase())===(g.turn===0)){sel=[i];return render()}if(!sel.length)return;if(g.board.b[sel[0]].toLowerCase()==='p'&&(i<8||i>=56))return modal('<h2>Promote pawn</h2>'+['Queen','Rook','Bishop','Knight'].map((k,n)=>btn(k,'prom',i+','+'qrbn'[n])).join(''));await move({from:sel[0],to:i})}
 else if(act==='prom'){let [i,p]=v.split(',');await move({from:sel[0],to:+i,prom:p});dlg.close()}
 else if(act==='point'){
 const i=Number(v),moves=g.moves||[],targets=moves.filter(m=>m.f===boardSource&&m.to===i)
 if(targets.length>1)return modal('<h2>Choose a die</h2>'+targets.map(m=>btn('Use '+m.d,'diechoice',m.f+','+m.d)).join(''))
 if(targets.length){await move({f:targets[0].f,d:targets[0].d});boardSource=null}
 else{boardSource=boardSource===i?null:i;return render()}
 }
 else if(act==='diechoice'){let [f,d]=v.split(',').map(Number);await move({f,d});dlg.close();boardSource=null}
 else if(act==='roll')await move({roll:true})
 else if(act==='bg'){let [f,d]=v.split(',').map(Number);await move({f,d})}
 else if(act==='contract')await move({contract:v})
 else if(act==='pass')await move({pass:true})
 else if(act==='draw')await move({draw:v})
 else if(act==='card'){if(g.players[g.turn]!==state.me.id||g.result)return;if(g.type==='Trex')await move({card:+v});else{sel=sel.includes(+v)?sel.filter(c=>c!==+v):[...sel,+v];return render()}}
 else if(act==='meld'||act==='discard')await move({cards:sel,meld:+v,discard:act==='discard'})
 await refresh()
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b)run(b.dataset.act,b.dataset.v).catch(err=>notice(err.message))})
document.addEventListener('submit',async e=>{e.preventDefault();let form=e.target,a=Object.fromEntries(new FormData(form));try{
 if(form.id==='guestform'||form.id==='restoreform'){await post(form.id==='guestform'?'guest':'restore',a);dlg.close();await refresh();const f=pendingFn;pendingFn=null;if(f)await f()}
 if(form.id==='createform'){let r=await post('create',a);pickTable(r.table);dlg.close();await refresh()}
 if(form.id==='inviteform'){let k=a.link.trim().split('#invite=').at(-1);if(!/^[a-f0-9]{64}$/.test(k))throw Error('Paste a complete café invitation.');invite=k;await run('request')}
 if(form.id==='chat'){await post('message',a);form.reset();await refresh()}
 }catch(err){notice(err.message)}})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
render();async function poll(){try{if(hasSession()&&(!document.hidden||voice.voiceOn()))await refresh()}catch(e){notice(navigator.onLine?e.message:'Offline. Reconnect to enter a table.')}setTimeout(poll,state.table?4000:12000)}poll()
