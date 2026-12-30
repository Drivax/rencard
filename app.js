const $=id=>document.getElementById(id)
let area,day,time,offset=0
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
 week(0)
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
function week(delta){
 offset+=delta*7
 const now=paris()
 const dates=Array.from({length:7},(_,i)=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset+i,12))
 const valid=(d,t)=>new Date(d).setHours(...t.split(':').map(Number))>now
 if(!(day=dates.find(d=>+d===+day))||!valid(day,'19:00'))day=dates.find(d=>valid(d,'19:00'))
 if(!day){week(1);return}
 $('prev').disabled=!offset
 $('month').textContent=fmt(dates[0],{day:'numeric',month:'short'})+' – '+fmt(dates[6],{day:'numeric',month:'short',year:'numeric'})
 function draw(){
 $('days').replaceChildren(...dates.map(d=>choice(fmt(d,{weekday:'short'})+'\n'+d.getDate(),day===d,!valid(d,'19:00'),()=>{day=d;time=null;draw()})))
 if(time&&!valid(day,time))time=null
 $('times').replaceChildren(...Array.from({length:7},(_,i)=>{
 const m=1050+i*15,t=Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
 return choice(t,time===t,!valid(day,t),()=>{time=t;draw()})
 }))
 $('confirmDate').disabled=!time
 }
 draw()
}
function finish(){
 $('message').textContent='Un verre à '+area+', '+fmt(day,{weekday:'long',day:'numeric',month:'long'})+' à '+time.replace(':',' h ')+' ?'
 $('statusMsg').textContent=''
 show(3)
}

function messageText(){
 const name=document.querySelector('input').value.trim()
 return (name?'C’est '+name+' ! ':'')+$('message').textContent
}
async function copyMessage(){
 try{await navigator.clipboard.writeText(messageText());$('statusMsg').textContent='Copié ! Envoie-le-moi dans notre conversation.'}
 catch{window.prompt('Copie ce message',messageText())}
}
$('copy').onclick=copyMessage
document.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 if(!navigator.share)return copyMessage()
 try{await navigator.share({text:messageText()})}
 catch(err){if(err.name!=='AbortError')await copyMessage()}
}
if(!navigator.share)$('send').textContent='Préparer le message'
