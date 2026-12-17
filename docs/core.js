export function parse(input){
 const m=input.trim().match(/^(?:(?:https?:\/\/)?github\.com\/)?([a-z0-9-]{1,39})(?:\/([\w.-]{1,100}))?\/?$/i)
 if(!m || ['.','..'].includes(m[2])) throw Error('Enter a GitHub username or owner/repo.')
 return m[2] ? m[1]+'/'+m[2].replace(/\.git$/i,'') : m[1]
}
export async function github(path){
 const r=await fetch('https://api.github.com/'+path,{signal:AbortSignal.timeout(10000)})
 if(!r.ok) throw Error(r.status===404?'No public match. Check the spelling.': [403,429].includes(r.status)?'GitHub limit reached. Try again later.':'GitHub is unavailable. Try again.')
 return r.json()
}
export async function lookup(input,get=github){
 let name=parse(input)
 if(!name.includes('/')){
  const repos=await get('users/'+name+'/repos?sort=pushed&per_page=100')
  name=repos.find(r=>!r.fork)?.full_name
  if(!name) throw Error('No original repo among the latest 100. Enter owner/repo directly.')
 }
 const r=await get('repos/'+name)
 return {name:r.full_name,stars:r.stargazers_count,forks:r.forks_count,language:r.language,descriptionLength:Array.from((r.description||'').trim().replace(/\s+/g,' ')).length,topics:r.topics.length,license:!!r.license,homepage:!!r.homepage?.trim(),archived:r.archived}
}
export const sample={name:'demo/another-todo-app',stars:42,forks:3,language:'TypeScript',descriptionLength:54,topics:0,license:true,homepage:false,archived:false}
export function report(data,mode){
 const points=[Math.round(Math.min(data.descriptionLength,72)/2),Math.min(data.topics,4)*6,data.homepage?20:0,data.license?20:0]
 const limits=[36,24,20,20]
 const checks=[
 ['Description',data.descriptionLength>0,'Describe who it helps and what it does.','The description is playing hide and seek.','Even the elevator pitch took the stairs and left.'],
 ['Topics',data.topics>0,'Add topics for the stack and use case.','Zero topics. A little mystery for the search bar.','Witness protection called. They want your discoverability strategy.'],
 ['Project link',data.homepage,'Link a demo or documentation in About.','The demo is apparently touring localhosts.','Your homepage is so exclusive even the URL couldn’t get in.'],
 ['License',data.license,'Check the license file and GitHub detection.','GitHub is still looking for the fine print.','GitHub found more questions than permissions.']]
 const missing=checks.filter(c=>!c[1])
 const line=missing.length?missing.slice(0,2).map(c=>mode==='pro'?c[0]+' missing or undetected.':c[mode==='savage'?4:3]).join(' '):
 ({pro:'All four About signals are present.',funny:'Four out of four. Even the sidebar did its homework.',savage:'A spotless sidebar. Now the code has nowhere to hide.'})[mode]
 return {data,mode,line,score:points.reduce((a,b)=>a+b,0),
 checks:checks.map(([label,ok,tip],i)=>({label,ok,tip,points:points[i],max:limits[i]})),source:'Rules'}
}
export async function rewrite(result,model,request=fetch){
 if(!model)return result
 try{
 const r=await request('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({model,stream:false,prompt:'Write one short '+({funny:'playful joke',savage:'sharp roast',pro:'professional assessment'})[result.mode]+' about this GitHub About section. Use only these facts. No personal attacks, markdown or code quality claims. Return only the sentence. '+JSON.stringify(result.checks.map(c=>[c.label,c.ok]))})})
 if(r.ok){
 const line=(await r.json()).response.trim()
 if(line && line.length<=240)return {...result,line,source:'Ollama'}
 }
 }catch{}
 return {...result,source:'Rules (AI unavailable)'}
}
