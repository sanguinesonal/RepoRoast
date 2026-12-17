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
