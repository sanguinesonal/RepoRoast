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
 assert.ok(all.every(x=>x.score===50))
 assert.equal(report({...sample,topics:1,homepage:true},'pro').score,100)
})
test('model success and fallback',async()=>{
 const r=report(sample,'funny')
 assert.equal((await rewrite(r,'model',async()=>Response.json({response:'OK'}))).line,'OK')
 assert.equal((await rewrite(r,'model',async()=>{throw Error()})).line,r.line)
})
