import {promptFor} from './core.js?v=3'
export async function nativeReady(model=globalThis.LanguageModel){
 try{return await model?.availability()==='available'}catch{return false}
}
let loading
export function loadProvider(){
 if(globalThis.puter?.ai)return Promise.resolve()
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://js.puter.com/v2/'
  script.onload=()=>globalThis.puter?.ai?resolve():reject(Error('Provider unavailable.'))
  script.onerror=()=>reject(Error('Could not load Puter. Check your connection or content blocker.'))
  document.head.append(script)
 }).catch(e=>{loading=null;throw e})
 return loading
}
export async function generate(prompt,provider=globalThis.puter){
 const reply=await provider.ai.chat(prompt,{model:'gpt-4o-mini'})
 const content=reply?.message?.content
 const text=Array.isArray(content)?content.map(p=>p.text).join(' '):content
 if(typeof text!=='string'||!text.trim())throw Error('No AI response. Check your Puter account and quota.')
 return text.trim()
}
export async function cloudRoast(result,provider){
 const text=await generate(promptFor(result),provider)
 return {...result,line:text.length>240?text.slice(0,237)+'...':text,source:'Puter AI'}
}
