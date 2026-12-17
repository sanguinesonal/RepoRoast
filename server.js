import http from 'node:http'
import {readFileSync} from 'node:fs'
import {lookup,analyze,rewrite,sample} from './docs/core.js'
const files=new Map(['index.html','app.js','core.js','review.js','ai.js','style.css'].map(f=>['/'+f,readFileSync(new URL('./docs/'+f,import.meta.url))]))
const port=Number(process.env.PORT||4173)
http.createServer(async(req,res)=>{
 const send=(code,body,type='application/json')=>{
 res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
 res.end(body)}
 if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return send(403,'{}')
 try{
 const {pathname,searchParams:q}=new URL(req.url,'http://localhost')
 const path=pathname==='/'?'/index.html':pathname
 if(files.has(path))return send(200,files.get(path),path.endsWith('js')?'text/javascript':path.endsWith('css')?'text/css':'text/html')
 if(path!=='/api' || req.headers['x-roast']!=='1')return send(404,'{}')
 const mode=q.get('mode')
 if(!['funny','savage','pro'].includes(mode))throw Error('Choose a tone.')
 const demo=q.get('demo')==='1'
 const data=demo?sample:await lookup(q.get('repo')||'')
 const result=await rewrite(await analyze(data,mode),process.env.OLLAMA_MODEL)
 send(200,JSON.stringify({...result,demo}))
 }catch(e){send(400,JSON.stringify({error:e.message==='fetch failed'?'Cannot reach GitHub. Try the demo.':e.message}))}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
