import {generate,loadProvider} from './ai.js?v=1'
import {github} from './core.js?v=3'

const rules={
 silent:['Reliability','Silent exception','The error handler is a shredder with a return address.',
 'An empty handler can make a failed operation look successful. A caller may continue with stale state.',
 'Check whether failure is expected. Catch only the expected case and return an explicit fallback. Propagate unexpected errors with context.',
 'Force both an expected failure and an unexpected one. Assert the caller can distinguish them.'],
 mixed:['Design','UI and networking in one file','Your view also runs the shipping department.',
 'Direct requests beside DOM updates can couple rendering to transport details. Small components can justify this, so check whether the same function owns both.',
 'If they change independently, move request and response mapping behind a function that returns plain data. Pass it into the UI.',
 'Render success, timeout and empty states with a fake client, without making a network request.'],
 copy:['Maintenance','Repeated block','Copy and paste just became your release manager.',
 'Two copies of the same policy can drift when a bug fix reaches only one. Identical syntax alone does not prove shared intent.',
 'Compare the callers. If both implement the same rule, extract one named function and keep variation in parameters.',
 'Run the same boundary cases through both callers before and after extraction.'],
 branch:['Complexity','Dense control flow','This stretch of code needs a traffic controller.',
 'Many decisions close together can hide edge cases. The count covers a window of lines and can span functions.',
 'Trace one business operation. Use guard clauses for invalid input and isolate independent decisions in named functions.',
 'Build a decision table and test each outcome, including a boundary value and a failure path.'],
 size:['Design','Large module','This file could use a table of contents.',
 'Large files can make ownership unclear when unrelated changes land together. Length alone is a weak signal.',
 'Map the public entry points and group helpers by reason to change. Split only groups with a clear interface.',
 'Keep existing callers unchanged and run contract tests against the exported interface.']
}
export function inspect(files){
 const hits=[],blocks=new Map()
 for(const {path,text} of files){
  const rows=text.trimEnd().split(/\r?\n/)
  const code=rows.map((s,i)=>({s:s.trim(),n:i+1})).filter(({s})=>s&&!/^(\/\/|#|\/\*|\*)/.test(s))
  function add(id,row,detail){
   const [area,title,joke,why,fix,test]=rules[id]
   hits.push({id,area,title,joke,why,fix,test,path,n:row.n,snippet:row.s.slice(0,150),detail})
  }
  const empty=code.find((r,i)=>/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(r.s)||
   (/\bcatch\s*(?:\([^)]*\))?\s*\{\s*$/.test(r.s)&&code[i+1]?.s.startsWith('}'))||
   (/^except\b.*:\s*$/.test(r.s)&&code[i+1]?.s==='pass'))
  if(empty)add('silent',empty,'The handler appears to discard an exception.')
  const ui=code.find(r=>/\bdocument\.(querySelector|getElementById|createElement)/.test(r.s))
  const net=code.find(r=>/\bfetch\s*\(/.test(r.s))
  if(ui&&net)add('mixed',net,'A fetch call appears here and DOM access appears on line '+ui.n+'.')
  const decisions=code.filter(r=>/^(?:}\s*)?(?:else\s+)?(?:if|elif|for|while|case|catch|except)\b/.test(r.s))
  const cluster=decisions.find((r,i)=>decisions[i+6]?.n-r.n<30)
  if(cluster)add('branch',cluster,'At least 7 control statements start within 30 lines.')
  if(rows.length>400)add('size',code[0]||{n:1,s:''},rows.length+' lines including comments and blanks.')
  for(let i=0;i+6<=code.length;i++){
   const key=code.slice(i,i+6).map(r=>r.s).join('\n')
   if(key.length<130)continue
   const prev=blocks.get(key)
   if(!prev)blocks.set(key,{path,n:code[i].n})
   else if(prev.path!==path||code[i].n-prev.n>=6){
    add('copy',code[i],'Six trimmed lines also appear at '+prev.path+':'+prev.n+'.')
    break
   }
  }
 }
 return hits.sort((a,b)=>Object.keys(rules).indexOf(a.id)-Object.keys(rules).indexOf(b.id))
}

export async function scan(name,demo,get=github){
 if(demo){
  const files=[{path:'src/tasks.js',text:"async function loadTasks(){\n const list = document.querySelector('ul')\n try {\n  const res = await fetch('/tasks')\n  list.textContent = await res.text()\n } catch (err) {}\n}"}]
  return {files,eligible:1,hits:inspect(files)}
 }
 const root='repos/'+name+'/git/'
 const tree=await get(root+'trees/HEAD?recursive=1')
 const eligible=tree.tree.filter(f=>f.type==='blob'&&f.mode!=='120000'&&f.size>0&&f.size<=80000&&
  /\.(?:[cm]?[jt]sx?|py|java|kt|cs|go|rs|cpp|php|rb|swift)$/i.test(f.path)&&
  !/(^|\/)(vendor|dist|build|node_modules|generated|coverage|tests?|__tests__|fixtures|target|\.venv)\/|\.(min|test|spec|generated|d)\./i.test(f.path))
 eligible.sort((a,b)=>b.size-a.size)
 const results=await Promise.allSettled(eligible.slice(0,8).map(async f=>{
  const blob=await get(root+'blobs/'+f.sha)
  const text=new TextDecoder().decode(Uint8Array.from(atob(blob.content),c=>c.charCodeAt(0)))
  return {path:f.path,text}
 }))
 const files=results.filter(r=>r.status==='fulfilled').map(r=>r.value)
 if(!files.length&&results.length)throw results[0].reason
 return {files,eligible:eligible.length,truncated:tree.truncated,hits:inspect(files)}
}
function node(tag,text,parent){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}

export function setupReview(name,demo,mode,state){
 const start=document.querySelector('#architect'),panel=document.querySelector('#review')
 panel.replaceChildren()
 start.textContent='Architect review'
 start.disabled=false
 start.onclick=async()=>{
  start.disabled=true
  panel.textContent='Reading public source files...'
  try{
   const {files,eligible,truncated,hits}=await scan(name,demo)
   if(!panel.isConnected||start.onclick!==handler)return
   panel.replaceChildren()
   node('h3','Principal architect review',panel)
   node('small',(demo?'Illustrative sample. ':'')+files.length+' of '+eligible+' eligible files read. '+(truncated?'GitHub returned a partial tree. ':'')+'Pattern checks only. No code was run. The About score stays separate.',panel)
   if(!files.length){
    node('p','No supported source files found under 80 KB after exclusions.',panel)
    return
   }
   const scope=node('details','',panel)
   node('summary','Files reviewed',scope)
   for(const file of files)node('small',file.path,scope)
   if(!hits.length){
    node('p','No matches in this sample. Check module boundaries, failure paths and test coverage manually before drawing conclusions.',panel)
    return
   }
   node('h4',hits.length+' potential issues. Start with '+hits[0].title.toLowerCase()+'.',panel)
   const filter=node('select','',panel)
   filter.setAttribute('aria-label','Filter review by area')
   for(const area of new Set(['All findings',...hits.map(h=>h.area)]))node('option',area,filter)
   const list=node('div','',panel)
   filter.onchange=()=>{
    list.replaceChildren()
    hits.filter(h=>filter.selectedIndex===0||h.area===filter.value).forEach((h,i)=>{
     const box=node('details','',list)
     box.open=i===0
     node('summary',h.area+' / '+h.title,box)
     const loc=node(demo?'small':'a',h.path+':'+h.n,box)
     if(!demo){
      loc.href='https://github.com/'+name+'/blob/HEAD/'+h.path.split('/').map(encodeURIComponent).join('/')+'#L'+h.n
      loc.target='_blank'
      loc.rel='noopener noreferrer'
     }
     node('pre',h.snippet,box)
     node('p',h.detail,box)
     if(mode!=='pro')node('em',mode==='savage'?h.joke:'Review note: '+h.joke,box)
     for(const [title,body] of [['Why it matters',h.why],['Suggested change',h.fix],['How to verify',h.test]]){
      node('h4',title,box)
      node('p',body,box)
     }
     if(state){
      if(state==='cloud')node('small','Optional Puter AI receives the issue type, suggested fix and language. Sign-in and paid credits may be required.',box)
      const btn=node('button',state==='available'?'Ask AI for a refactoring example':'Ask Puter AI for an example',box)
      const output=node('pre','',box)
      btn.onclick=async()=>{
       btn.disabled=true
       output.textContent='Preparing on-device example...'
       let session
       try{
        if(state==='cloud'&&!globalThis.puter?.ai){
         await loadProvider()
         output.textContent='Puter ready. Click again to generate and allow the sign-in popup.'
         return
        }
        const signal=AbortSignal.timeout(60000)
        if(state==='available')session=await globalThis.LanguageModel.create({signal})
        const lang=h.path.split('.').pop().toLowerCase()
        const prompt='As a principal software architect, give an illustrative before and after refactoring in '+lang+' for this possible issue. Explain one trade-off and a regression test. Use plain text under 180 words. You have no original code. Do not claim the example is from the repository. '+h.title+'. '+h.fix
        output.textContent='AI example (illustrative only)\n'+(session?await session.prompt(prompt,{signal}):await generate(prompt))
       }catch(e){output.textContent='AI could not finish. '+e.message}
       finally{session?.destroy();btn.disabled=false}
      }
     }
    })
   }
   filter.onchange()
  }catch(e){if(start.onclick===handler)panel.textContent='Review unavailable. '+e.message}
  finally{if(start.onclick===handler){start.disabled=false;start.textContent='Run review again';panel.scrollIntoView({block:'start'})}}
 }
 const handler=start.onclick
}
