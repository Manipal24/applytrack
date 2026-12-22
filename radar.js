import {match} from './match.js'
const $=id=>document.getElementById(id),form=$('filters')
const api='https://applytrack-resume-tools.springyreed512.chatgpt.site/radar/'
const read=(k,d)=>JSON.parse(localStorage.getItem('atjobs-'+k)||'null')??d
const save=(k,v)=>localStorage.setItem('atjobs-'+k,JSON.stringify(v))
const E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const fmt=n=>n.toLocaleString()
let feed,mode=location.hash==='#new'?'new':'all',limit=20,profile=read('ratings',{}),after=read('last',0),active=read('active',null),toast,reg,key,fetching=false
function tell(s){clearTimeout(toast);let o=document.querySelector('output');o.hidden=false;o.textContent=s;toast=setTimeout(()=>o.hidden=true,4800)}
function filters(){return {...Object.fromEntries(new FormData(form)),strict:form.elements.strict.checked}}
function fields(j){return [...new Set([...j.role.toLowerCase().match(/[a-z+#]{3,}/g)||[],...j.skills,'org:'+j.company])]}
function model(){
 const weights=new Map()
 for(let i=0;i<5;i++)for(let {features,y} of Object.values(profile)){
  const p=1/(1+Math.exp(-features.reduce((s,k)=>s+(weights.get(k)||0),0)))
  const delta=.8*(y-p)/Math.sqrt(features.length)
  features.forEach(k=>weights.set(k,(weights.get(k)||0)*.995+delta))
 }
 return j=>fields(j).reduce((s,k)=>s+(weights.get(k)||0),0)
}
function level(j){
 if(j.years.length){
 const [a,b]=j.years
 return b===99?a+'+ years':a===0&&b<=1?'Entry / Intern':a+'–'+b+' years'
 }
 return ['AI · Entry','AI · 1–4 yrs','AI · Senior'][j.estimate]||'Experience unspecified'
}
function render(){
 if(!feed)return
 const f=filters(),rank=model()
 let list=feed.jobs.filter(j=>{
 const y=profile[j.id]?.y
 if(mode==='saved'||mode==='hidden')return y===(mode==='saved'?1:0)
 if(mode==='new'&&(j.seen<=after||feed.errors.includes(j.source)))return false
 return y!==0&&match(j,f)
 })
 const learn=$('sort').value==='best'&&Object.keys(profile).length
 if(learn)list=list.map(j=>({...j,score:rank(j)})).sort((a,b)=>b.score-a.score||b.seen-a.seen)
 $('total').textContent=fmt(list.length)+' roles'
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===mode))
 $('feed').innerHTML=list.slice(0,limit).map(j=>{
 const y=profile[j.id]?.y
 const report=j.source.startsWith('reports:')
 let tags=[level(j),...j.skills.slice(0,5)]
 if(report)tags.unshift('Unverified · '+new URL(j.url).hostname)
 if(j.score>.6)tags.push('Similar to your saves')
 if(feed.errors.includes(j.source))tags.push('Last known listing')
 return '<article><div class="job"><div class="logo">'+E(j.company.slice(0,2).toUpperCase())+'</div><div><h2>'+E(j.role)+'</h2><p>'+E(j.company)+' · '+E(j.location||'Check location')+'</p></div></div><div class="tags">'+tags.map(t=>'<span>'+E(t)+'</span>').join('')+'</div><div class="actions"><a class="apply" target="_blank" rel="noopener noreferrer" href="'+E(j.url)+'">'+(report?'Read report':'View job')+' ↗</a><button class="light" data-save="'+j.id+'">'+(y===1?'Unsave':'Save')+'</button><button class="plain" data-hide="'+j.id+'">'+(y===0?'Restore':'Hide')+'</button><small>'+E(j.date?'Posted '+j.date:'First seen '+new Date(j.seen*1000).toLocaleDateString())+'</small></div></article>'
 }).join('')||'<article><h2>'+(mode==='new'?'No new matches since your last visit':mode==='saved'?'Save a role to revisit it here':mode==='hidden'?'Nothing hidden':'No matching roles')+'</h2><p>Try a broader location or experience level. Saved and hidden roles only appear while in the feed.</p></article>'
 $('more').hidden=list.length<=limit
}
function alerts(){
 $('disable').hidden=!active
 $('enable').textContent=active?'Update alerts':'Enable notifications'
 $('status').textContent=active?'On · '+[active.kind==='drive'?'Drives':active.kind==='reports'?'India reports':'',active.company,active.query,active.location,active.level==='all'?'All levels':active.level+' yrs'].filter(Boolean).join(' · ')+'. Update to apply changed filters.':'Only new matches after you subscribe.'
}
async function load(){
 if(fetching)return
 fetching=true;$('refresh').disabled=true
 try{
 let response=await fetch(location.hostname.endsWith('chatgpt.site')?api+'feed':'https://raw.githubusercontent.com/Manipal24/applytrack/main/jobs.json?t='+Math.floor(Date.now()/120000))
 if(!response.ok)throw Error()
 let data=await response.json()
 if(feed&&data.time<=feed.time)return
 data.jobs=data.jobs.filter(j=>/^https:\/\//.test(j.url)&&/^[a-f0-9]+$/.test(j.id))
 const companies=[...new Set([...['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini'],...data.jobs.map(j=>j.company)])].sort()
 const chosen=feed?filters():read('prefs',{})
 feed=data
 if(!after)after=feed.time
 save('last',feed.time)
 form.elements.company.innerHTML='<option value="">All companies</option>'+companies.map(c=>'<option>'+E(c)+'</option>').join('')
 for(const [k,v] of Object.entries(chosen)){const el=form.elements.namedItem(k);if(el){if(k==='strict')el.checked=v;else el.value=v}}
 $('stamp').textContent=(Date.now()/1000-feed.time>3600?'Delayed · ':'')+'Last check · '+new Date(feed.time*1000).toLocaleString()
 $('counts').textContent=fmt(data.jobs.length)+' listings · '+new Set(data.jobs.map(j=>j.company)).size+' companies · '+data.ok.length+' sources checked'+(data.errors.length?' · '+data.errors.length+' unavailable':'')
 $('training').textContent='A Naive Bayes model learns level estimates from '+fmt(data.training.reduce((a,b)=>a+b,0))+' jobs with experience signals. These estimates can be wrong.'
 $('enable').disabled=false;render()
 }catch{$('stamp').textContent='Could not refresh. Try again shortly.'}finally{fetching=false;$('refresh').disabled=false}
}
form.oninput=()=>{save('prefs',filters());limit=20;render()}
form.onsubmit=e=>e.preventDefault()
form.onreset=()=>setTimeout(()=>form.oninput(),0)
$('feed').onclick=e=>{
 const id=e.target.dataset.save||e.target.dataset.hide
 if(!id)return
 const j=feed.jobs.find(j=>j.id===id),y=e.target.dataset.save?1:0
 if(profile[id]?.y===y)delete profile[id]
 else profile[id]={features:fields(j),y}
 save('ratings',profile);render()
}
$('resetAI').onclick=()=>{if(confirm('Clear saved and hidden roles and reset ranking?')){profile={};save('ratings',{});render()}}
$('more').onclick=()=>{limit+=20;render()}
$('sort').onchange=render
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;limit=20;render()})
$('refresh').onclick=load
async function post(path,data){
 let r=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.ok)throw Error('Could not update alerts. Retry shortly.')
}
async function prepare(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window))return
 try{
 await navigator.serviceWorker.register('./sw.js')
 reg=await navigator.serviceWorker.ready
 const r=await fetch(api+'key')
 key=(await r.json()).key
 if(active&&!await reg.pushManager.getSubscription()){active=null;save('active',null);alerts()}
 }catch{tell('Push service unavailable. You can still browse jobs.')}
}
$('enable').onclick=async()=>{
 if(!reg||!key)return tell('Push is not ready. Use a supported browser or install on your Home Screen and try again.')
 try{
 if(await Notification.requestPermission()!=='granted')return tell('Allow notifications in your browser settings to receive alerts.')
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 const secret=read('secret',crypto.randomUUID());save('secret',secret)
 const f=filters()
 await post('subscribe',{secret,sub,filters:f})
 active=f;save('active',f);alerts();tell('Alerts enabled for new matches.')
 }catch(e){tell(e.message)}
}
$('disable').onclick=async()=>{
 try{await post('remove',{secret:read('secret','')});active=null;save('active',null);alerts();const sub=await reg?.pushManager.getSubscription();await sub?.unsubscribe();tell('Alerts stopped.')}catch(e){tell(e.message)}
}
alerts();load();prepare();setInterval(()=>{if(!document.hidden)load()},180000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
