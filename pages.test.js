import test from 'node:test'
import assert from 'node:assert/strict'

test('Pages renders the sample and initializes Architect review for each tone',async t=>{
 const element=()=>({replaceChildren(){},scrollIntoView(){},append(){}})
 const nodes=new Map()
 function select(key){
  if(!nodes.has(key))nodes.set(key,element())
  return nodes.get(key)
 }
 globalThis.document={querySelector:select,createElement:element}
 globalThis.location={hostname:'sanguinesonal.github.io'}
 t.after(()=>{delete globalThis.document;delete globalThis.location})
 await import('./docs/app.js')
 for(const value of ['funny','savage','pro']){
  select('form').elements={tone:{value}}
  await select('#demo').onclick()
  assert.equal(select('#status').textContent,'')
  assert.equal(select('article').hidden,false)
  assert.ok(select('#source').textContent.includes(value.toUpperCase()))
  assert.equal(typeof select('#architect').onclick,'function')
 }
})
