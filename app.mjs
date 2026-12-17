import {analyze} from './engine.mjs';
const $=id=>document.getElementById(id);
let category='message',current=null,available=false,epoch=0;
const samples={
 job:'Congratulations! You have been selected for a remote job. Pay a $150 registration fee to receive your offer letter. Act now.',
 message:'Final notice: your account will be suspended. Verify your one-time code immediately. Contact us via WhatsApp.',
 link:'Act now: visit http://bit.ly/example-offer to claim your reward.',
 claim:"Forward to everyone! They don't want you to know. A viral post claims a new rule begins tomorrow."
};
function setCategory(value){category=value;for(const button of document.querySelectorAll('[data-category]'))button.setAttribute('aria-pressed',String(button.dataset.category===value));}
function change(){epoch++;current=null;$('report').hidden=true;$('empty').hidden=false;$('copy').hidden=true;$('count').textContent=$('message').value.length+' / 6000';$('feedback').textContent='';$('ai-result').textContent='';$('consent').checked=false;updateAI();}
function updateAI(){$('explain').disabled=!available||!current||!$('consent').checked;}
function list(id,items){$(id).replaceChildren(...items.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));}
function render(result){current=result;$('empty').hidden=true;$('report').hidden=false;$('copy').hidden=false;$('level').textContent=result.level+' · '+result.points+' indicator points';$('level').className='level '+(result.points>=6?'high':result.points>=2?'review':'');$('disclaimer').textContent=result.disclaimer;
const nodes=result.signals.map(s=>{const li=document.createElement('li');const title=document.createElement('strong');title.textContent=s.title;const desc=document.createElement('span');desc.textContent=s.action;li.append(title,desc);return li;});if(!nodes.length){const li=document.createElement('li');li.textContent='No configured indicators matched. New scams and deceptive messages can still evade this screening.';nodes.push(li);}
$('signals').replaceChildren(...nodes);$('links').hidden=!result.urls.length;list('url-list',result.urls.map(u=>u.host+' — '+(u.flags.join('; ')||'No structural flags; not verified')));list('checks',result.checks);$('ai-result').textContent='';$('consent').checked=false;updateAI();}
for(const button of document.querySelectorAll('[data-category]'))button.addEventListener('click',()=>{setCategory(button.dataset.category);change();});
for(const button of document.querySelectorAll('[data-example]'))button.addEventListener('click',()=>{const type=button.dataset.example;setCategory(type);$('message').value=samples[type];change();$('input-form').requestSubmit();});
$('message').addEventListener('input',change);
$('clear').addEventListener('click',()=>{$('message').value='';change();$('message').focus();});
$('input-form').addEventListener('submit',event=>{event.preventDefault();try{epoch++;render(analyze($('message').value,category));$('feedback').textContent='';}catch(e){$('feedback').textContent=e.message;}});
$('copy').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText([current.level,...current.signals.map(s=>s.title+': '+s.action),...current.checks,current.disclaimer].join('\n'));$('feedback').textContent='Report copied (original message excluded).';}catch{$('feedback').textContent='Clipboard unavailable.';}});
$('consent').addEventListener('change',updateAI);
$('language').addEventListener('change',()=>{epoch++;$('ai-result').textContent='';updateAI();});
$('explain').addEventListener('click',async()=>{if(!current||!available||!$('consent').checked)return;const id=++epoch;$('explain').disabled=true;$('ai-result').textContent='Generating explanation…';try{const response=await fetch('./api/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,category:current.category,signalIds:current.signals.map(s=>s.id),language:$('language').value})});const data=await response.json();if(id!==epoch)return;$('ai-result').textContent=response.ok?data.explanation+'\n\nAI-generated; not independently verified.':data.error;}catch{if(id===epoch)$('ai-result').textContent='AI unavailable; your local report is unchanged.';}finally{if(id===epoch)updateAI();}});
try{const r=await fetch('./api/status');available=r.ok&&(await r.json()).aiAvailable===true;}catch{available=false;}
$('ai-status').textContent=available?'AI is available. Only indicator labels are shared after consent.':'AI provider not configured. Local analysis works without an account or API key.';updateAI();
