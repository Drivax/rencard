const $=id=>document.getElementById(id)
const lang=document.documentElement.lang
const tr=(fr,en,it)=>({fr,en,it})[lang]
const api='https://rencard-reservations-ax.dimpledpepper64.chatgpt.site/slots'
let city,area,time,busy=false,days=[],ready=false
let day,age
$('ageForm').onsubmit=e=>{
 e.preventDefault()
 age=Number($('age').value)
 const allowed=age>=23&&age<=29
 $('ageForm').hidden=true
 $('gate').hidden=allowed
 $('single').hidden=!allowed
 if(allowed)$('singleTitle').focus()
 $('halt').hidden=allowed
 window.scrollTo(0,0)
}
$('editAge').onclick=()=>{
 $('halt').hidden=true
 $('ageForm').hidden=false
 $('age').select()
}
const localDate=d=>new Date(d+'T12:00:00')
const times=['17:30','17:45','18:00','18:15','18:30','18:45','19:00']
const fmt=(d,options)=>d.toLocaleDateString(tr('fr-FR','en-GB','it-IT'),options)
const error=tr('Réservation indisponible. Réessaie dans un instant.','Booking unavailable. Please try again shortly.','Prenotazione non disponibile. Riprova tra poco.')
function show(n){
 document.querySelectorAll('section:not(#about)').forEach((el,i)=>el.hidden=n!==i)
 $('about').hidden=true
 window.scrollTo(0,0)
}
function showCities(){
 $('cities').hidden=false
 $('other').hidden=$('paris').hidden=true
}
function place(index,part){
 if(index===0&&part===undefined){
 $('cities').hidden=true
 $('other').hidden=$('paris').hidden=false
 return
 }
 const district=['Saint-Michel','Châtelet'][part]
 city=index?['','Nice','Parme','Milan'][index]:'Paris · '+district
 area=$('cities').children[index].lastChild.textContent+(index?'':' · '+district)
 $('district').textContent='← '+area
 time=null
 day=null
 days=[]
 ready=false
 $('statusMsg').textContent=''
 invite(index,part)
}
function choice(label,active,disabled,click){
 const el=document.createElement('button')
 el.textContent=label
 el.disabled=disabled
 el.setAttribute('aria-pressed',active)
 el.onclick=click
 return el
}
function enabled(d){
 if(city==="Nice"||(city==="Parme"&&localDate(d.date).getDay()<2))return false
 return d.paris===city.startsWith('Paris')&&d.times.length>0
}
function available(t){
 return ready&&days.some(d=>d.date===day&&enabled(d)&&d.times.includes(t))
}
function calendar(){
 if(!days.some(d=>enabled(d)&&d.date===day)){
 day=days.find(enabled)?.date
 time=null
 }
 const open=!!day
 if(!available(time))time=null
 const label=d=>fmt(localDate(d.date),{day:'numeric',month:'short',year:'numeric'})
 $('month').textContent=days.length?label(days[0])+' – '+label(days.at(-1)):''
 $('days').replaceChildren(...days.map(d=>{
 const date=localDate(d.date)
 const el=choice(fmt(date,{weekday:'short'})+'\n'+date.getDate(),day===d.date,!enabled(d)||busy,()=>{
 day=d.date
 time=null
 $('statusMsg').textContent=''
 calendar()
 })
 el.setAttribute('aria-label',fmt(date,{dateStyle:'full'}))
 return el
 }))
 $('hours').textContent=!ready?'…':open?tr('À quelle heure ?','Pick a time','Scegli un orario'):tr('Aucun créneau disponible.','No times available.','Nessun orario disponibile.')
 $('times').replaceChildren(...times.map(t=>choice(t,time===t,busy||!available(t),()=>{time=t;$('statusMsg').textContent='';calendar()})))
 $('confirmDate').disabled=busy||!time
 $('firstName').disabled=busy
 $('district').disabled=busy
}
async function refresh(){
 if(busy)return
 try{
 const r=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error()
 const {days:list}=await r.json()
 if(!Array.isArray(list))throw Error()
 if(busy)return
 days=list
 if(!ready)$('statusMsg').textContent=''
 ready=true
 }catch{if(!ready)$('statusMsg').textContent=error}
 if(!busy)calendar()
}
setInterval(()=>{if(!$('district').closest('section').hidden)refresh()},20000)
async function finish(){
 if(busy||!available(time))return calendar()
 const input=$('firstName')
 const name=input.value.trim().normalize('NFC')
 if(!/^\p{L}[\p{L}\p{M} ’'ʼ‐‑-]{0,39}$/u.test(name)){
 input.setCustomValidity(tr('Indique ton prénom.','Enter your first name.','Inserisci il tuo nome.'))
 input.reportValidity()
 return
 }
 const slot=time
 busy=true
 calendar()
 $('statusMsg').textContent=tr('Réservation en cours…','Booking…','Prenotazione in corso…')
 try{
 const key='rdv-'+city+day+slot
 const id=sessionStorage.getItem(key)||crypto.randomUUID()
 sessionStorage.setItem(key,id)
 const r=await fetch(api,{method:'POST',body:new URLSearchParams({city,time:slot,id,name,age,date:day}),signal:AbortSignal.timeout(20000)})
 if(r.status===409){
 const selected=days.find(d=>d.date===day)
 selected.times=selected.times.filter(t=>t!==slot)
 $('statusMsg').textContent=tr('Créneau déjà pris.','This time is already booked.','Orario già prenotato.')
 return
 }
 if(!r.ok||!(await r.json()).ok)throw Error()
 $('receipt').textContent=area+' · '+fmt(localDate(day),{weekday:'long',day:'numeric',month:'long'})+' · '+slot
 show(3)
 }catch{$('statusMsg').textContent=error}
 finally{busy=false;calendar()}
}

$('yes').onclick=()=>{
 $('single').hidden=true
 $('about').hidden=false
 window.scrollTo(0,0)
}
let jump=0
$('no').onclick=e=>{
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 if(reduced||e.detail===0){location.assign('./index.html');return}
 const btn=$('no'),track=$('track')
 const w=track.clientWidth-btn.offsetWidth-6,h=track.clientHeight-btn.offsetHeight-6
 const [u,v]=[[.04,.87],[.96,.14],[.08,.04],[.9,.94],[.62,.02]][jump++%5]
 const x=w*u,y=h*v
 const dx=x-btn.offsetLeft,dy=y-btn.offsetTop
 const distance=Math.hypot(dx,dy)
 const angle=Math.atan2(dy,dx)
 const trail=document.createElement('div')
 trail.className='dashTrail'
 trail.style.cssText='left:'+(btn.offsetLeft+btn.offsetWidth/2)+'px;top:'+(btn.offsetTop+btn.offsetHeight/2)+'px;width:'+distance+'px;transform:rotate('+angle+'rad)'
 for(const [i,length] of [52,82,100,66,40].entries()){
 const line=document.createElement('span')
 line.style.width=length+'%'
 line.style.top=(i-2)*7+'px'
 trail.append(line)
 }
 track.append(trail)
 setTimeout(()=>trail.remove(),480)
 btn.style.left=x+'px'
 btn.style.top=y+'px'
 btn.animate([
 {transform:'translate('+(-dx)+'px,'+(-dy)+'px)'},
 {transform:'translate('+(-dx*.45)+'px,'+(-dy*.45)+'px) rotate('+angle+'rad) scale(1.25,.78) rotate('+(-angle)+'rad)',offset:.32},
 {transform:'translate('+dx*.015+'px,'+dy*.015+'px) rotate(-5deg)',offset:.8},
 {transform:'none'}
 ],{duration:380,easing:'ease-out'})
 $('decline').hidden=jump<3
}

const venues=[
 ["O’Jason Irish Pub","12 rue de la Huchette, 75005 Paris"],
 ["Au Diable des Lombards","64 rue des Lombards, 75001 Paris"],
 ["La Part des Anges","17 rue Gubernatis, 06000 Nice"],
 ["Enoteca Fontana","Strada Farini 24/A, Parma"],
 ["Cesarino","Piazza Duomo 20, Milano"]
]
const slow=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const tossLabel=tr('Lancer la pièce','Flip the coin','Lancia la moneta')
let opening,tossAnimation,scratches
function updateWax(){
 const hint=$('scratchHint')
 hint.hidden=scratches===4
 hint.textContent=hint.dataset.label+' · '+scratches+'/4'
 $('seal').dataset.stage=scratches
 $('seal').setAttribute('aria-label',hint.textContent)
}
function chipWax(){
 if(slow())return
 const seal=$('seal')
 const wax=seal.firstElementChild
 wax.animate([{transform:'rotate(-7deg) scale(.91)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:210})
 for(let i=0;i<9;i++){
 const chip=document.createElement('span')
 chip.className='waxChip'
 seal.parentElement.append(chip)
 const a=Math.random()*Math.PI*2,r=35+Math.random()*45
 const x=Math.cos(a)*r,y=Math.sin(a)*r
 chip.animate([{transform:'translate(0,0)'},{transform:'translate('+x+'px,'+y+'px) rotate(190deg)',offset:.55},{transform:'translate('+x*1.25+'px,'+(y+45)+'px) rotate(360deg)',opacity:0}],{duration:380+Math.random()*180,easing:'ease-out'}).onfinish=()=>chip.remove()
 }
}
function invite(index,part){
 clearTimeout(opening)
 tossAnimation?.cancel()
 const [title,address]=venues[index===0?part:index+1]
 $('backCity').textContent='← '+area
 $('mystery').textContent=tr('Le lieu secret','The secret spot','Il posto segreto')
 scratches=0
 updateWax()
 $('seal').setAttribute('aria-expanded','false')
 $('seal').disabled=false
 $('post').classList.remove('opened')
 $('venue').textContent=title
 $('address').textContent=address
 $('map').textContent=tr('Voir sur la carte','View on map','Vedi sulla mappa')
 $('map').href=$('finalMap').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(title+' '+address)
 $('finalMap').textContent=title+' · '+address
 $('toGame').hidden=true
 $('noDates').hidden=true
 $('backVenue').textContent='← '+title
 $('toGame').textContent=index===1?tr('Changer de ville','Change city','Cambia città'):tr('Pile ou face','Heads or tails','Testa o croce')
 $('toGame').onclick=()=>{
 if(index===1){showCities();show(1);return}
 show(5)
 }
 $('tossTitle').textContent=tr('Qui offre le premier verre ?','Who’s buying the first round?','Chi offre il primo giro?')
 $('toss').setAttribute('aria-label',tossLabel)
 $('toss').disabled=false
 $('result').textContent=tossLabel
 $('next').hidden=true
 $('next').textContent=tr('Choisir un créneau','Pick a time','Scegli un orario')
 $('next').onclick=()=>{
 show(2);calendar();refresh()
 }
 show(4)
}
$('seal').onclick=()=>{
 if(scratches>=4)return
 scratches++
 updateWax()
 chipWax()
 if(scratches<4)return
 $('seal').disabled=true
 $('seal').setAttribute('aria-expanded','true')
 $('post').classList.add('opened')
 $('mystery').textContent=area
 opening=setTimeout(()=>{
 $('toGame').hidden=false
 $('noDates').hidden=city!=='Nice'
 $('noDates').textContent=tr('Pas de créneau à Nice pour le moment.','No dates in Nice yet.','Nessuna disponibilità a Nizza per ora.')
 if(!$('invite').hidden){
 $('map').focus({preventScroll:true})
 $('toGame').scrollIntoView({block:'nearest',behavior:slow()?'instant':'smooth'})
 }
 },slow()?0:950)
}
$('toss').onclick=()=>{
 const face=Math.random()<.5
 const turn=face?1800:1980
 $('toss').disabled=true
 $('result').textContent='…'
 const frames=Array.from({length:61},(_,i)=>{
 const t=i/60
 return {transform:'translateY('+(-460*t*(1-t))+'px) rotateX('+turn*t+'deg)'}
 })
 tossAnimation=$('coin').animate(frames,{duration:slow()?0:2000,fill:'forwards'})
 tossAnimation.onfinish=()=>{
 $('result').textContent=(face?tr('Face','Heads','Testa'):tr('Pile','Tails','Croce'))+tr(' ! Alex offre le premier verre.','! The first round is on Alex.','! Il primo giro lo offre Alex.')
 $('next').hidden=false
 if(!$('game').hidden)$('next').scrollIntoView({block:'nearest',behavior:slow()?'instant':'smooth'})
 }
}
