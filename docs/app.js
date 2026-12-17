import {lookup,report,sample} from './core.js?v=2'
async function getResult(q){
 if(['localhost','127.0.0.1'].includes(location.hostname)){
  return (await fetch('/api?'+q,{headers:{'X-Roast':'1'}})).json()
 }
 const data=q.get('demo')==='1'?sample:await lookup(q.get('repo'))
 return report(data,q.get('mode'))
}
﻿const $=s=>document.querySelector(s)
const form=$('form'),card=$('article')
async function roast(demo){
 card.hidden=true
 $('#status').textContent='Preparing your roast…'
 $('#submit').disabled=$('#demo').disabled=true
 try{
 const q=new URLSearchParams({mode:form.elements.tone.value,repo:demo?'':$('input').value,demo:Number(demo)})
 const result=await getResult(q)
 if(result.error)throw Error(result.error)
 const {data:d,score,line,checks,source,mode}=result
 $('#source').textContent=(demo?'SAMPLE · ':'')+mode.toUpperCase()+' · '+source
 $('#score').textContent=score+'/100'
 $('h2').textContent=d.name
 $('#meta').textContent=[d.language,d.stars+' stars',d.forks+' forks',d.archived?'Archived':''].filter(Boolean).join(' · ')
 $('blockquote').textContent=line
 $('#list').replaceChildren(...checks.map(({label,ok,tip,points,max})=>{
 const el=document.createElement('div')
 el.textContent=(points===max?'✓ ':ok?'◐ ':'○ ')+label+' '+points+'/'+max+(points<max?' — '+tip:'')
 return el}))
 $('#save').onclick=()=>download(d.name,line,score,demo)
 $('#status').textContent=''
 card.hidden=false
 card.scrollIntoView({behavior:'smooth',block:'nearest'})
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
