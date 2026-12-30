const $=id=>document.getElementById(id)
const lang=document.documentElement.lang
const tr=(fr,en,it)=>({fr,en,it})[lang]
const api='https://rencard-reservations-ax.dimpledpepper64.chatgpt.site/slots'
let city,area,time,busy=false,taken=new Set(),ready=false
const day=new Date(2026,11,30,12)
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
function available(t){
 return ready&&times.includes(t)&&!taken.has(t)&&Date.now()>=Date.parse('2026-12-30T00:00+01:00')&&Date.now()<Date.parse('2026-12-30T'+t+':00+01:00')
}
function calendar(){
 const open=times.some(available)
 if(!available(time))time=null
 $('days').replaceChildren(...Array.from({length:14},(_,i)=>{
 const d=new Date(2026,11,30+i,12)
 const enabled=i===0&&open
 const el=choice(fmt(d,{weekday:'short'})+'\n'+d.getDate(),enabled,!enabled||busy,()=>calendar())
 el.setAttribute('aria-label',fmt(d,{dateStyle:'full'}))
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
 const list=await r.json()
 if(!Array.isArray(list))throw Error()
 if(busy)return
 for(const t of list)taken.add(t)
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
 const key='rdv-'+city+slot
 const id=sessionStorage.getItem(key)||crypto.randomUUID()
 sessionStorage.setItem(key,id)
 const r=await fetch(api,{method:'POST',body:new URLSearchParams({city,time:slot,id,name}),signal:AbortSignal.timeout(20000)})
 if(r.status===409){
 taken.add(slot)
 $('statusMsg').textContent=tr('Créneau déjà pris.','This time is already booked.','Orario già prenotato.')
 return
 }
 if(!r.ok||!(await r.json()).ok)throw Error()
 $('receipt').textContent=area+' · '+fmt(day,{weekday:'long',day:'numeric',month:'long'})+' · '+slot
 show(3)
 }catch{$('statusMsg').textContent=error}
 finally{busy=false;calendar()}
}
