import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,lookup,report,sample,rewrite} from './docs/core.js'
test('GitHub inputs',()=>{
 assert.equal(parse('https://github.com/foo/bar.git'),'foo/bar')
 for(const bad of ['foo/..','https://example.org/foo/bar','foo/bar/issues',''])assert.throws(()=>parse(bad))
})
test('skip forks',async()=>{
 const data=await lookup('foo',async path=>path.startsWith('users/')?[{fork:true},{full_name:'foo/bar'}]:{topics:[],full_name:path.slice(6)})
 assert.equal(data.name,'foo/bar')
})
test('score independent of tone',()=>{
 const all=['pro','savage','funny'].map(m=>report(sample,m))
 assert.equal(new Set(all.map(x=>x.line)).size,3)
 assert.ok(all.every(x=>x.score===47))
 assert.equal(report({...sample,descriptionLength:72,topics:4,homepage:true},'pro').score,100)
})
test('model success and fallback',async()=>{
 const r=report(sample,'funny')
 assert.equal((await rewrite(r,'model',async()=>Response.json({response:'OK'}))).line,'OK')
 assert.equal((await rewrite(r,'model',async()=>{throw Error()})).line,r.line)
})
test('all 101 scores are reachable and match the breakdown',()=>{
 const scores=new Set()
 for(let descriptionLength=0;descriptionLength<=80;descriptionLength++){
  for(let topics=0;topics<=6;topics++){
   for(const license of [false,true])for(const homepage of [false,true]){
    const data={...sample,descriptionLength,topics,license,homepage}
    const r=report(data,'pro')
    assert.equal(r.score,r.checks.reduce((sum,c)=>sum+c.points,0))
    assert.equal(r.score,report(data,'funny').score)
    scores.add(r.score)
   }
  }
 }
 assert.equal(scores.size,101)
 assert.equal(Math.min(...scores),0)
 assert.equal(Math.max(...scores),100)
})
test('lookup normalizes whitespace before scoring',async()=>{
 const d=await lookup('a/b',async()=>({topics:['demo'],description:'  a    b  '}))
 assert.equal(report(d,'pro').score,8)
})
import {analyze,browserRoast,promptFor} from './docs/core.js'
test('summarizes evidence without passing raw content to a model',async()=>{
 const r=await analyze({...sample},'savage',async p=>p.endsWith('readme')?{size:133,content:'untrusted'}:['fix','fix','untrusted'].map(message=>({commit:{message}})))
 assert.match(promptFor(r),/1 repeated titles, 2 generic titles/)
 assert.doesNotMatch(promptFor(r),/untrusted/)
 assert.match(promptFor(r),/133 bytes/)
 let closed=false
 const ai=await browserRoast(r,{create:async()=>({prompt:async()=> 'Two fixes. Give them names.',destroy(){closed=true}})})
 assert.equal(ai.score,r.score)
 assert.equal(ai.source,'Browser AI')
 assert.ok(closed)
})
test('optional API errors leave the base review intact',async()=>{
 const r=await analyze({...sample},'funny',async()=>{throw Error()})
 assert.deepEqual(r.evidence,[])
 assert.equal(r.line,report(sample,'funny').line)
})
import {inspect,scan} from './docs/review.js'
test('architect demo locates silent errors and UI coupling',async()=>{
 const r=await scan('demo',true)
 assert.deepEqual(r.hits.map(h=>[h.id,h.n]),[['silent',6],['mixed',4]])
})
test('distinguish repeated blocks and dense decisions',()=>{
 const text=Array.from({length:7},(_,i)=>'if (ready'+i+') runScheduledJob()').join('\n')
 const hits=inspect([{path:'a.js',text},{path:'b.js',text}])
 assert.deepEqual(hits.map(h=>h.id),['copy','branch','branch'])
 assert.equal(inspect([{path:'a.js',text:'// catch(e) {}\ntry{} catch(e){throw e}'}]).length,0)
})
test('limits scan, excludes test files and tolerates missing blobs',async()=>{
 const tree=Array.from({length:12},(_,i)=>({path:i===0?'a.test.js':i+'.js',type:'blob',sha:String(i),size:100-i}))
 let reads=0
 const r=await scan('a/b',false,async path=>{
  if(path.includes('/trees/'))return {tree}
  reads++
  if(path.endsWith('/2'))throw Error()
  return {content:btoa('const a=1')}
 })
 assert.equal(reads,8)
 assert.equal(r.eligible,11)
 assert.equal(r.files.length,7)
})
