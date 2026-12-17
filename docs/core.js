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
export async function analyze(data,mode,get=github){
 const base=report(data,mode)
 const [commits,readme]=data===sample?[
  ['fix','fix','update','add a task','fix'].map(message=>({commit:{message}})),{size:184}
 ]:await Promise.all(['commits?per_page=20','readme'].map(async path=>{
  try{return await get('repos/'+data.name+'/'+path)}catch{return null}
 }))
 const evidence=[]
 let line=base.line
 if(Number.isFinite(readme?.size)){
  evidence.push('README '+readme.size+' bytes')
  if(readme.size<300)line={
   funny:'Your '+readme.size+'-byte README is a postcard. Send installation instructions next.',
   savage:'At '+readme.size+' bytes, the README is practically a fortune cookie. Where is the quickstart?',
   pro:'The README is only '+readme.size+' bytes. Check whether a new user can run a complete example.'
  }[mode]
 }
 if(commits?.length){
  const titles=commits.map(c=>c.commit.message.split('\n')[0].trim().toLowerCase())
  const repeats=titles.length-new Set(titles).size
  const vague=titles.filter(t=>/^(fix(es)?|update(s)?|wip|changes?|test)[.!]*$/.test(t)).length
  evidence.push('Last '+titles.length+' commits: '+repeats+' repeated titles, '+vague+' generic titles')
  if(vague||repeats){
   const fact='In your last '+titles.length+' commits I counted '+(vague||repeats)+(vague?' generic':' repeated')+' title'+((vague||repeats)===1?'':'s')
   line=fact+'. '+{funny:'Give the sequel a subtitle.',savage:'Your git log has the plot development of a loading spinner.',pro:'Name the component and the change in each subject.'}[mode]
  }
 }
 return {...base,evidence,line}
}

export function promptFor({data,mode,evidence,checks}){
 const tone={funny:'playful and witty',savage:'biting but focused on the project',pro:'professional and constructive'}[mode]
 const facts={language:data.language,stars:data.stars,forks:data.forks,archived:data.archived,
  descriptionCharacters:data.descriptionLength,topics:data.topics,hasLicense:data.license,
  hasLink:data.homepage,observations:evidence,missing:checks.filter(c=>!c.ok).map(c=>c.label)}
 return 'Write a '+tone+' GitHub review in English. Cite one specific fact, preferably a commit pattern or README size, and suggest one concrete improvement. Use only the JSON facts. Unknown is not missing. Never infer code quality, README contents or personal traits. No markdown or score. Only the review, under 240 characters.\n'+JSON.stringify(facts)
}

export async function browserRoast(result,model=globalThis.LanguageModel){
 const signal=AbortSignal.timeout(45000)
 const session=await model.create({signal})
 try{
  const line=(await session.prompt(promptFor(result),{signal})).trim()
  if(!line||line.length>240)throw Error('Invalid review')
  return {...result,line,source:'Browser AI'}
 }finally{session.destroy()}
}

export async function rewrite(result,model,request=fetch){
 if(!model)return result
 try{
 const r=await request('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({model,stream:false,prompt:promptFor(result)})})
 if(r.ok){
 const line=(await r.json()).response.trim()
 if(line && line.length<=240)return {...result,line,source:'Ollama'}
 }
 }catch{}
 return {...result,source:'Rules (AI unavailable)'}
}
