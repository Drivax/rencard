const $=id=>document.getElementById(id)
let area,time
const day=new Date(2026,11,30,12)
function show(n){
 document.querySelectorAll('section:not(#about)').forEach((el,i)=>el.hidden=n!==i)
 $('about').hidden=true
 window.scrollTo(0,0)
}
const paris=()=>new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Paris'}))
const fmt=(d,options)=>d.toLocaleDateString('en-GB',options)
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
 $('hours').textContent=open?'Pick a time':'No times available.'
 $('times').replaceChildren(...Array.from({length:7},(_,i)=>{
 const m=1050+15*i,t=Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
 return choice(t,time===t,!available(t,now),()=>{time=t;calendar()})
 }))
 $('confirmDate').disabled=!time
}
setInterval(()=>{if(!$('district').closest('section').hidden)calendar()},30000)
function finish(){
 if(!available(time))return calendar()
 $('message').textContent='A drink in '+area+', '+fmt(day,{weekday:'long',day:'numeric',month:'long'})+' at '+time+'?'
 $('statusMsg').textContent=formKey?'':navigator.share?'Choose Mail in the share menu.':'Email delivery isn’t enabled yet.'
 show(3)
}
const formKey=''
const form=document.querySelector('form')
const send=$('send')
if(!formKey){
 send.textContent=navigator.share?'Share by email':'Sending unavailable'
 send.disabled=!navigator.share
 $('statusMsg').textContent=navigator.share?'Choose Mail in the share menu.':'Email delivery isn’t enabled yet.'
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(!available(time)){calendar();show(2);return}
 const name=form.querySelector('input').value.trim()
 if(!name){$('statusMsg').textContent='Enter your first name.';return}
 const message='It’s '+name+'! '+$('message').textContent
 const back=form.closest('section').querySelector('.back')
 send.disabled=back.disabled=true
 try{
 if(!formKey){
 if(navigator.share)await navigator.share({title:'Rencard',text:message})
 return
 }
 $('statusMsg').textContent='Sending…'
 const res=await fetch('https://api.web3forms.com/submit',{
 method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
 body:JSON.stringify({access_key:formKey,subject:'Rencard — nouvelle proposition',name,message,quartier:area,date:'30 décembre 2026',heure:time+' (Paris)'}),
 signal:AbortSignal.timeout(20000)})
 if(!res.ok||(await res.json()).success!==true)throw Error()
 $('receipt').textContent=$('message').textContent.slice(0,-1)+'.'
 show(4)
 }catch(err){
 if(err.name!=='AbortError')$('statusMsg').textContent='Couldn’t send. Try again shortly.'
 }finally{send.disabled=back.disabled=false}
}
