import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {openStore,check} from './src/data.mjs'
import {page,edit,requests,explore,welcome,problem} from './src/views.mjs'

const css=readFileSync(new URL('./public/style.css',import.meta.url))
const fields={demo:[],switch:['id'],register:['name','email','password'],login:['email','password'],logout:[],
 profile:['name','bio','offers','wants'],send:['peer','give','receive','note'],decide:['id','status'],plan:['id','topic','time','mode','place']}
export function build(path=':memory:'){
 const store=openStore(path)
 const failures=new Map()
 const server=createServer(async (req,res)=>{
   const reply=(code,body,type='text/html; charset=utf-8')=>{
     res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'same-origin',
      'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"})
     res.end(body)
   }
   const redirect=target=>{res.setHeader('Location',target);reply(303,'')}
   let back='/'
   try{
     const host=req.headers.host
     check(['127.0.0.1','localhost'].includes(host?.split(':')[0]),'Local access only.',403)
     const url=new URL(req.url,'http://'+host)
     const key=(req.headers.cookie||'').match(/(?:^|; *)sid=([0-9a-f]{64})/)?.[1]||''
     const me=store.current(key)
     const route=url.pathname.slice(1)
     if(req.method==='GET'){
       if(route==='style.css')return reply(200,css,'text/css')
       if(route===''||route==='register')return me?redirect('/discover'):reply(200,welcome(route==='register'))
       check(me,'Sign in to continue.',401)
       const q=url.searchParams.get('skill')||'',cat=url.searchParams.get('category')||''
       const d=store.directory(me,q,cat)
       const view={profile:()=>edit(me),requests:()=>requests(store.list(me)),discover:()=>explore(d,false,q,cat),matches:()=>explore(d,true)}
       check(Object.hasOwn(view,route),'Page unavailable.',404)
       return reply(200,page(view[route](),me,d.peers,route[0].toUpperCase()+route.slice(1)))
     }
     check(req.method==='POST'&&Object.hasOwn(fields,route),'Unknown action.',404)
     check(req.headers.origin==='http://'+host,'Please submit from the local application.',403)
     check(req.headers['content-type']?.split(';')[0]==='application/x-www-form-urlencoded','Use the local form.',415)
     let raw=''
     req.setEncoding('utf8')
     for await(const part of req){raw+=part;check(raw.length<=12000,'Form too large.',413)}
     const params=new URLSearchParams(raw),f=Object.create(null)
     for(const k of new Set(params.keys())){
       check(fields[route].includes(k),'Unexpected field.')
       const many=['offers','wants'].includes(k)
       check(many||params.getAll(k).length===1,'Repeated field.')
       f[k]=many?params.getAll(k):params.get(k)
     }
     if(!['register','login','demo'].includes(route))check(me,'Sign in to continue.',401)
     for(const k of fields[route]){
       if(!['offers','wants','note','bio'].includes(k))check(f[k]?.trim(),'Required field missing: '+k)
     }
     if(route==='login'){
       const ip=req.socket.remoteAddress
       const now=Date.now()
       const attempts=(failures.get(ip)||[]).filter(x=>now-x<900000)
       check(attempts.length<10,'Too many failed attempts. Try again later.',429)
       failures.set(ip,attempts)
     }
     const signin=id=>{
       const token=store.session(key,id)
       res.setHeader('Set-Cookie',`sid=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${id?28800:0}`)
     }
     const target=store.txn(()=>{
       if(route==='demo'){signin(store.demo());return '/discover'}
       if(['register','login'].includes(route)){
         back=route==='login'?'/':'/register'
         try{signin(store.auth(f,route==='register'))}
         catch(error){
           if(route==='login'&&error.status===401) failures.get(req.socket.remoteAddress).push(Date.now())
           throw error
         }
         return route==='login'?'/discover':'/profile'
       }
       check(me && store.current(key)?.id===me.id,'Sign in again.',401)
       const actor=store.profile(me.id)
       if(route==='logout'){signin(null);return '/'}
       if(route==='switch'){
         check(me.space!=='local'&&store.profile(f.id).space===me.space,'Demo profiles only.',403)
         signin(f.id);return '/requests'
       }
       if(route==='profile'){back='/profile';store.save(me.id,f);return '/matches'}
       back='/requests'
       if(route==='send'){back='/matches';store.send(actor,f)}
       if(route==='decide')store.decide(actor,f)
       if(route==='plan')store.plan(actor,f)
       return '/requests'
     })
     redirect(target)
   }catch(err){
     if(!err.status)console.error(err.message)
     reply(err.status||500,problem(err.status?err.message:'The change could not be saved.',back))
   }
 })
 server.on('close',()=>store.db.close())
 return {server,store}
}
if(import.meta.main){
 const path=fileURLToPath(new URL('./data/',import.meta.url))
 mkdirSync(path,{recursive:true})
 const {server}=build(path+'demo.sqlite')
 const port=Number(process.env.PORT||4173)
 server.listen(port,'127.0.0.1',()=>console.log('Skill Exchange is running at http://127.0.0.1:'+server.address().port+'  (Ctrl+C to stop)'))
}
