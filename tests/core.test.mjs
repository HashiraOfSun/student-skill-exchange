import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build} from '../server.mjs'

async function setup(t,disk=':memory:'){
 const {server,store}=build(disk)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const origin='http://127.0.0.1:'+server.address().port
 async function close(){
   if(server.listening){server.close();await once(server,'close')}
 }
 t.after(close)
 function browser(){
   let cookie=''
   async function call(path,data,expected,source=origin){
     const body=data===null?null:new URLSearchParams()
     if(data)for(const [k,v] of Object.entries(data))for(const item of [v].flat())body.append(k,item)
     const r=await fetch(origin+path,{method:body?'POST':'GET',body,redirect:'manual',headers:{cookie,origin:source}})
     const html=await r.text()
     if(expected===0)return r.status
     assert.equal(r.status,expected,path+' '+html.slice(-340))
     if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
     return html
   }
   return {get:(p,n=200)=>call(p,null,n),post:(p,d={},n=303,source)=>call(p,d,n,source),
    token:()=>cookie.slice(4),use:key=>cookie='sid='+key}
 }
 return {browser,store,close}
}
async function demo(t){
 const env=await setup(t), b=env.browser()
 await b.post('/demo')
 const me=env.store.current(b.token()), peers=env.store.directory(me).peers
 const id=name=>peers.find(p=>p.name===name).id
 const aid=id('Aida'), dana=id('Dana')
 const proposal={peer:aid,give:'React',receive:'Python',note:'Practice lists'}
 return {...env,b,me,aid,dana,proposal}
}
const future=()=>new Date(Date.now()+172800000).toISOString().slice(0,16)
const meeting=()=>({id:1,mode:'In person',topic:'Python lists',place:'Study room 2',time:future()})
const pw=()=>randomUUID()
test('M01 | Registration, duplicate email, invalid email, login and sign-out replay',async t=>{
 const {browser,store}=await setup(t),b=browser()
 const user={name:'Student',email:'sample@example.test',password:pw()}
 await b.post('/register',{...user,email:'invalid'},400)
 await b.post('/register',user)
 const old=b.token()
 await b.get('/profile')
 await b.post('/logout')
 b.use(old);await b.get('/matches',401)
 await b.post('/register',user,409)
 const {email,password}=user
 await b.post('/login',{email,password:pw()},401)
 await b.post('/login',{email,password})
 assert.match(await b.get('/profile'),/Student/)
 assert.equal(store.db.prepare('SELECT length(digest) AS n FROM student').get().n,64)
})
test('M02 | Two registered students complete a full exchange that survives reopening SQLite',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'sse-')),file=join(dir,'test.db')
 try{
 const env=await setup(t,file),a=env.browser(),b=env.browser()
 await a.post('/register',{name:'Al',email:'a@example.test',password:pw()})
 await b.post('/register',{name:'Bo',email:'b@example.test',password:pw()})
 await a.post('/profile',{name:'Al',offers:'React',wants:'Python'})
 await b.post('/profile',{name:'Bo',offers:'Python',wants:'React'})
 const page=await a.get('/matches')
 assert.match(page,/You teach <b>React<\/b>.*You learn <b>Python/)
 const peer=page.match(/name="peer" value="([^"]+)"/)[1]
 await a.post('/send',{peer,give:'React',receive:'Python'})
 assert.match(await b.get('/requests'),/Incoming \/ Pending/)
 await b.post('/decide',{id:1,status:'Accepted'})
 await a.post('/plan',meeting())
 assert.match(await b.get('/requests'),/Study room 2/)
 const token=a.token()
 await env.close()
 const reopened=await setup(t,file),restored=reopened.browser()
 restored.use(token)
 assert.match(await restored.get('/requests'),/Study room 2/)
 await reopened.close()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('M03 | Skill deduplication, independent goals, incomplete profile and validation rollback',async t=>{
 const {b}=await demo(t)
 await b.post('/profile',{name:'Alex',offers:['SQL','SQL'],wants:'English'})
 assert.equal((await b.get('/profile')).match(/value="SQL" checked/g).length,1)
 await b.post('/profile',{name:'Alex',wants:'English'})
 assert.match(await b.get('/matches'),/Complete your profile/)
 await b.post('/profile',{name:'Alex',offers:'Unknown'},400)
 assert.match(await b.get('/profile'),/value="English" checked/)
 await b.post('/profile',{name:'Alex',offers:'SQL'})
 assert.match(await b.get('/matches'),/Add your wants/)
})
test('M04 | Search by skill and category, clear empty results, no self or peer email',async t=>{
 const {b}=await demo(t)
 const page=await b.get('/discover?skill=Python&category=Programming')
 assert.match(page,/2 students/);assert.doesNotMatch(page,/<h2>Alex|@example/)
 assert.match(await b.get('/discover?skill=Python&category=Languages'),/No students found.*Clear filters/s)
 assert.match(await b.get('/discover'),/3 students/)
})
test('M05 | Match loses one direction but manual search still works',async t=>{
 const {b}=await demo(t)
 assert.match(await b.get('/matches'),/You teach <b>React.*You learn <b>Python/)
 await b.post('/profile',{name:'Alex',offers:'SQL',wants:'Python'})
 assert.match(await b.get('/matches'),/No reciprocal matches/)
 assert.match(await b.get('/discover?skill=Python'),/2 students/)
})
test('M06 | Reject self, incompatible skills and duplicate pending requests',async t=>{
 const {b,me,dana,proposal}=await demo(t)
 await b.post('/send',{...proposal,peer:me.id},403)
 await b.post('/send',{...proposal,peer:dana},409)
 await b.post('/send',proposal);await b.post('/send',proposal,409)
 assert.match(await b.get('/requests'),/Outgoing \/ Pending/)
})
test('M07 | Only recipient decides, terminal transitions stay closed and history persists',async t=>{
 const {b,aid,proposal,store,me}=await demo(t)
 await b.post('/send',proposal)
 await b.post('/decide',{id:1,status:'Accepted'},403)
 await b.post('/switch',{id:aid})
 await b.post('/decide',{id:1,status:'Cancelled'},403)
 await b.post('/decide',{id:1,status:'Declined'})
 await b.post('/decide',{id:1,status:'Accepted'},409)
 await b.post('/profile',{name:'Aida'})
 assert.deepEqual(store.get(me,1).events.map(e=>e.status),['Pending','Declined'])
})
test('M08 | Sender cancels once and a new proposal is possible',async t=>{
 const {b,proposal}=await demo(t)
 await b.post('/send',proposal);await b.post('/decide',{id:1,status:'Cancelled'})
 await b.post('/decide',{id:1,status:'Cancelled'},409)
 await b.post('/send',proposal)
 assert.match(await b.get('/requests'),/Cancelled/)
})
test('M09 | No private history or agreement access for a third student',async t=>{
 const {b,dana,proposal,aid}=await demo(t)
 await b.post('/send',proposal);await b.post('/plan',meeting(),409)
 await b.post('/switch',{id:aid});await b.post('/decide',{id:1,status:'Accepted'})
 await b.post('/plan',meeting());await b.post('/switch',{id:dana})
 assert.doesNotMatch(await b.get('/requests'),/Study room 2|Practice lists/)
 await b.post('/plan',meeting(),404);await b.post('/decide',{id:1,status:'Accepted'},404)
})
test('M10 | Meeting time, format, shared edits and editor attribution',async t=>{
 const {b,aid,me,proposal}=await demo(t)
 await b.post('/send',proposal);await b.post('/switch',{id:aid})
 await b.post('/decide',{id:1,status:'Accepted'})
 await b.post('/plan',{...meeting(),time:'2001-01-01T18:00'},400)
 await b.post('/plan',{...meeting(),mode:'Online'},400)
 await b.post('/plan',meeting());await b.post('/switch',{id:me.id})
 assert.match(await b.get('/requests'),/Updated by Aida/)
 await b.post('/plan',{...meeting(),mode:'Online',place:'https://example.test/class'})
 await b.post('/switch',{id:aid})
 assert.match(await b.get('/requests'),/Open meeting.*Updated by Alex/s)
})
test('M11 | Event insertion failure rolls back the decision',async t=>{
 const {b,aid,proposal,store,me}=await demo(t)
 await b.post('/send',proposal);await b.post('/switch',{id:aid})
 store.db.exec("CREATE TRIGGER simulate_failure BEFORE INSERT ON event BEGIN SELECT RAISE(ABORT,'simulated event error'); END")
 await b.post('/decide',{id:1,status:'Accepted'},500)
 assert.equal(store.get(me,1).status,'Pending');assert.equal(store.get(me,1).events.length,1)
})
test('M12 | Competing accept and cancel produce one durable decision',async t=>{
 const {b,aid,proposal,store,browser,me}=await demo(t)
 await b.post('/send',proposal)
 const other=browser();other.use(store.session('',aid))
 const results=await Promise.all([b.post('/decide',{id:1,status:'Cancelled'},0),other.post('/decide',{id:1,status:'Accepted'},0)])
 assert.deepEqual(results.sort(),[303,409])
 assert.equal(store.get(me,1).events.length,2)
})
test('M13 | Separate demo spaces, origin checks and own-profile scope',async t=>{
 const {b,aid,browser}=await demo(t),c=browser()
 await c.post('/demo');await c.post('/switch',{id:aid},403)
 await b.post('/profile',{name:'No',id:aid},400)
 await b.post('/profile',{name:'No'},403,'https://example.test')
 await b.post('/profile',{name:'Alex',bio:'<b>literal</b>'})
 assert.match(await b.get('/profile'),/&lt;b&gt;literal/)
})
test('M14 | Start screen, style sheet and session requirement for protected forms',async t=>{
 const {browser}=await setup(t),b=browser()
 assert.match(await b.get('/'),/Try the live demo/);assert.match(await b.get('/style.css'),/@media/)
 for(const k of ['send','decide','plan','profile','switch'])await b.post('/'+k,{},401)
})
test('M15 | Walk the demo using the hidden values in the rendered HTML forms',async t=>{
 const {browser}=await setup(t),b=browser()
 const screen=await b.get('/')
 assert.match(screen,/action="\/demo"/)
 await b.post('/demo')
 const html=await b.get('/discover')
 const peer=html.match(/name="peer" value="([^"]+)"/)[1]
 const actor=html.match(/name="id" value="([^"]+)"><button class="plain">Aida/)[1]
 assert.equal(peer,actor)
 await b.post('/send',{peer,give:'React',receive:'Python'})
 await b.post('/switch',{id:actor})
 const inbox=await b.get('/requests')
 const id=inbox.match(/action="\/decide"><input type="hidden" name="id" value="(\d+)"/)[1]
 assert.match(inbox,/Incoming \/ Pending/)
 await b.post('/decide',{id,status:'Accepted'})
 const accepted=await b.get('/requests')
 const alex=accepted.match(/name="id" value="([^"]+)"><button class="plain">Alex/)[1]
 await b.post('/switch',{id:alex})
 const time=(await b.get('/requests')).match(/name="time" value="([^"]+)"/)[1]
 await b.post('/plan',{...meeting(),id,time})
 await b.post('/switch',{id:actor})
 assert.match(await b.get('/requests'),/Study room 2.*Updated by Alex/s)
})
