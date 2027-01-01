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
 show(2)
 calendar()
 refresh()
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
