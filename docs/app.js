import {nativeReady,cloudRoast,loadProvider} from './ai.js?v=1'
import {setupReview} from './review.js?v=2'
import {lookup,analyze,sample,browserRoast} from './core.js?v=3'
async function getResult(q){
 if(['localhost','127.0.0.1'].includes(location.hostname)){
  return (await fetch('/api?'+q,{headers:{'X-Roast':'1'}})).json()
 }
 const data=q.get('demo')==='1'?sample:await lookup(q.get('repo'))
 return analyze(data,q.get('mode'))
}
﻿const $=s=>document.querySelector(s)
const form=$('form'),card=$('article')
async function roast(demo){
 card.hidden=true
 $('#status').textContent='Preparing your roast…'
 $('#submit').disabled=$('#demo').disabled=true
 try{
 const q=new URLSearchParams({mode:form.elements.tone.value,repo:demo?'':$('input').value,demo:Number(demo)})
 let result=await getResult(q)
 if(result.error)throw Error(result.error)
 const {data:d,score,checks}=result
 function showReview({line,source,mode}){
 $('#source').textContent=(demo?'SAMPLE · ':'')+mode.toUpperCase()+' · '+source
 $('blockquote').textContent=line
 $('#save').onclick=()=>download(d.name,line,score,demo)
 }
 showReview(result)
 $('#score').textContent=score+'/100'
 $('h2').textContent=d.name
 $('#meta').textContent=[d.language,d.stars+' stars',d.forks+' forks',d.archived?'Archived':''].filter(Boolean).join(' · ')
 $('#list').replaceChildren(...checks.map(({label,ok,tip,points,max})=>{
 const el=document.createElement('div')
 const title=document.createElement('strong')
 title.textContent=label
 const tally=document.createElement('b')
 tally.textContent=points+'/'+max
 const meter=document.createElement('progress')
 meter.max=max
 meter.value=points
 meter.title=label
 el.append(title,tally,meter)
 if(points<max){
  const hint=document.createElement('small')
  hint.textContent=tip
  el.append(hint)
 }
 return el}))
 $('#facts').textContent=result.evidence?.join(' / ')||'Extra GitHub details unavailable.'
 const ai=$('#ai'),notice=$('#notice')
 const state=await nativeReady()?'available':'cloud'
 setupReview(d.name,demo,result.mode,state)
 ai.hidden=false
 ai.textContent=state==='available'?'Generate AI roast':globalThis.puter?.ai?'Generate roast with Puter':'Enable Puter AI'
 notice.textContent=state==='available'?'Uses built-in AI.':'Optional cloud AI uses your Puter account and may cost credits. Sends public repository statistics and checklist results. No code or commit text in the prompt.'
 ai.onclick=async()=>{
  ai.disabled=$('#submit').disabled=$('#demo').disabled=true
  notice.textContent='Preparing AI...'
  try{
   if(state==='cloud'&&!globalThis.puter?.ai){
    await loadProvider()
    ai.textContent='Generate roast with Puter'
    notice.textContent='Allow the Puter sign-in popup. This sends repository statistics to Puter and may use paid credits.'
    return
   }
   showReview(state==='available'?await browserRoast(result):await cloudRoast(result))
   notice.textContent='AI can make mistakes.'+(state==='cloud'?' Each Puter request may use paid credits.':'')
   ai.textContent='Try another AI roast'
  }catch(e){notice.textContent='AI could not finish. '+(e?.message||'Allow popups and check your AI credits.')+' Your previous review is still here.'}
  finally{ai.disabled=$('#submit').disabled=$('#demo').disabled=false}
 }
 $('#status').textContent=''
 card.hidden=false
 card.scrollIntoView({behavior:'auto',block:'start'})
 }catch(e){$('#status').textContent=e.message}
 finally{$('#submit').disabled=$('#demo').disabled=false}
}
form.onsubmit=e=>{e.preventDefault();roast(false)}
$('#demo').onclick=()=>roast(true)
function download(name,line,score,demo){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=1200;canvas.height=630
 c.fillStyle='#ff673e';c.fillRect(0,0,1200,630)
 c.fillStyle='#fff7e8';c.fillRect(24,24,1152,582)
 c.fillStyle='#201b19';c.font='bold 36px Arial'
 c.fillText('✳ RepoRoast'+(demo?'  /  SAMPLE':''),70,100)
 c.fillText('About score  '+score+'/100',760,100)
 c.font='bold 50px Arial';c.fillText(name,70,200,1050)
 for(let size=54;size>=12;size-=2){
 c.font='bold '+size+'px Georgia'
 const rows=['']
 for(const word of line.split(/\s+/)){
 if(c.measureText(rows.at(-1)+' '+word).width>1050 && rows.at(-1))rows.push('')
 rows[rows.length-1]+=' '+word
 }
 if(rows.length*(size+10)>320)continue
 rows.forEach((row,i)=>c.fillText(row.trim(),70,295+i*(size+10),1050));break
 }
 const a=document.createElement('a');a.download='reporoast.png';a.href=canvas.toDataURL();a.click()
}
