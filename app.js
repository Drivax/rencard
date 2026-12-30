const $=id=>document.getElementById(id)
let area,time
const day=new Date(2026,11,30,12)
function show(n){
 document.querySelectorAll('section:not(#about)').forEach((el,i)=>el.hidden=n!==i)
 $('about').hidden=true
 window.scrollTo(0,0)
}
const paris=()=>new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Paris'}))
const fmt=(d,options)=>d.toLocaleDateString('fr-FR',options)
function place(value){
 area=value
 $('district').textContent='← '+area
 calendar()
 show(2)
}
function choice(label,active,disabled,click){
 const el=document.createElement('button')
 el.textContent=label
 el.disabled=disabled
 el.setAttribute('aria-pressed',active)
 el.onclick=click
 return el
}
function available(t,now=paris()){
 return !!t && now.toDateString()===day.toDateString() && new Date(day).setHours(...t.split(':').map(Number))>now
}
function calendar(){
 const now=paris()
 const open=available('19:00',now)
 if(!available(time,now))time=null
 $('days').replaceChildren(...Array.from({length:14},(_,i)=>{
 const d=new Date(2026,11,30+i,12)
 const enabled=i===0&&open
 const el=choice(fmt(d,{weekday:'short'})+'\n'+d.getDate(),enabled,!enabled,()=>calendar())
 el.setAttribute('aria-label',fmt(d,{dateStyle:'full'}))
 return el
 }))
 $('hours').textContent=open?'À quelle heure ?':'Aucun créneau disponible.'
 $('times').replaceChildren(...Array.from({length:7},(_,i)=>{
 const m=1050+15*i,t=Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
 return choice(t,time===t,!available(t,now),()=>{time=t;calendar()})
 }))
 $('confirmDate').disabled=!time
}
setInterval(()=>{if(!$('district').closest('section').hidden)calendar()},30000)
function finish(){
 if(!available(time))return calendar()
 $('message').textContent='Un verre à '+area+', '+fmt(day,{weekday:'long',day:'numeric',month:'long'})+' à '+time.replace(':',' h ')+' ?'
 $('statusMsg').textContent=formKey?'':navigator.share?'Choisis Mail dans le menu de partage.':'L’envoi par e-mail n’est pas encore activé.'
 show(3)
}
const formKey=''
const form=document.querySelector('form')
const send=$('send')
if(!formKey){
 send.textContent=navigator.share?'Partager par e-mail':'Envoi indisponible'
 send.disabled=!navigator.share
 $('statusMsg').textContent=navigator.share?'Choisis Mail dans le menu de partage.':'L’envoi par e-mail n’est pas encore activé.'
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(!available(time)){calendar();show(2);return}
 const name=form.querySelector('input').value.trim()
 if(!name){$('statusMsg').textContent='Il manque ton prénom.';return}
 const message='C’est '+name+' ! '+$('message').textContent
 const back=form.closest('section').querySelector('.back')
 send.disabled=back.disabled=true
 try{
 if(!formKey){
 if(navigator.share)await navigator.share({title:'Rencard',text:message})
 return
 }
 $('statusMsg').textContent='Envoi en cours…'
 const res=await fetch('https://api.web3forms.com/submit',{
 method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
 body:JSON.stringify({access_key:formKey,subject:'Rencard — nouvelle proposition',name,message,quartier:area,date:'30 décembre 2026',heure:time+' (Paris)'}),
 signal:AbortSignal.timeout(20000)})
 if(!res.ok||(await res.json()).success!==true)throw Error()
 $('receipt').textContent=$('message').textContent.slice(0,-2)+'.'
 show(4)
 }catch(err){
 if(err.name!=='AbortError')$('statusMsg').textContent='Envoi impossible. Réessaie dans un instant.'
 }finally{send.disabled=back.disabled=false}
}
