import {DatabaseSync} from 'node:sqlite'
import {randomBytes, randomUUID, scryptSync, timingSafeEqual} from 'node:crypto'
import {discover} from './match.ts'

export const skills={React:'Programming',Python:'Programming',SQL:'Programming',English:'Languages',Kazakh:'Languages',Figma:'Design',Illustration:'Design',Statistics:'Math',Calculus:'Math'}
const secret=()=>randomBytes(32).toString('hex')
export function check(ok,message,status=400){
  if(!ok) throw Object.assign(new Error(message),{status})
}
function clean(s,max,field,min=0){
  const value=String(s??'').trim()
  check(value.length>=min && value.length<=max,`${field} must contain ${min} to ${max} characters.`)
  return value
}
export function openStore(path){
 const db=new DatabaseSync(path)
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS student(
 id TEXT PRIMARY KEY, space TEXT NOT NULL, name TEXT NOT NULL, bio TEXT NOT NULL,
 email TEXT UNIQUE, salt TEXT, digest BLOB);
 CREATE TABLE IF NOT EXISTS skill(student TEXT REFERENCES student(id),kind TEXT,label TEXT,
 PRIMARY KEY(student,kind,label));
 CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY, actor TEXT REFERENCES student(id),expires INTEGER);
 CREATE TABLE IF NOT EXISTS request(
 id INTEGER PRIMARY KEY, sender TEXT REFERENCES student(id), recipient TEXT REFERENCES student(id),
 give TEXT, receive TEXT, note TEXT, pair TEXT, status TEXT NOT NULL DEFAULT 'Pending',
 CHECK(sender<>recipient),CHECK(status IN ('Pending','Accepted','Declined','Cancelled')));
 CREATE UNIQUE INDEX IF NOT EXISTS one_pending ON request(pair) WHERE status='Pending';
 CREATE TABLE IF NOT EXISTS event(id INTEGER PRIMARY KEY, request_id INTEGER REFERENCES request(id),
 actor TEXT REFERENCES student(id), status TEXT, at TEXT);
 CREATE TABLE IF NOT EXISTS plan(request_id INTEGER PRIMARY KEY REFERENCES request(id), topic TEXT,
 instant TEXT, mode TEXT, place TEXT, editor TEXT REFERENCES student(id), updated TEXT);`)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const all=(sql,...args)=>db.prepare(sql).all(...args)
 function txn(fn){
   db.exec('BEGIN IMMEDIATE')
   try{const result=fn();db.exec('COMMIT');return result}
   catch(error){db.exec('ROLLBACK');throw error}
 }
 function profile(id){
   const p=one('SELECT id,space,name,bio FROM student WHERE id=?',id)
   check(p,'Student unavailable.',404)
   for(const kind of ['offers','wants']) p[kind]=all('SELECT label FROM skill WHERE student=? AND kind=? ORDER BY label',id,kind).map(s=>s.label)
   return {...p,active:true}
 }
 function save(id,f){
   const name=clean(f.name,45,'Display name',2),bio=clean(f.bio,200,'Introduction')
   run('UPDATE student SET name=?,bio=? WHERE id=?',name,bio,id)
   run('DELETE FROM skill WHERE student=?',id)
   for(const k of ['offers','wants']) for(const s of new Set(f[k]||[])){
     check(Object.hasOwn(skills,s),'Choose a skill from the catalogue.')
     run('INSERT INTO skill VALUES(?,?,?)',id,k,s)
   }
 }
 function demo(){
   const group=randomUUID()
   const samples=[
     ['Alex','I build React interfaces and want to automate data clean-up.',['React','Figma'],['Python']],
     ['Aida','I use Python for coursework. I want to build my first interactive page.',['Python','SQL'],['React']],
     ['Dana','I can explain Python loops with small examples. Looking for English speaking practice.',['Python'],['English']],
     ['Samat','I can help with a short presentation. I am learning statistics.',['English','Kazakh'],['Statistics']]]
   return samples.map(([name,bio,offers,wants])=>{
     const id=randomUUID()
     run('INSERT INTO student(id,space,name,bio) VALUES(?,?,?,?)',id,group,name,bio)
     save(id,{name,bio,offers,wants})
     return id
   })[0]
 }
 function auth(f,register){
   const email=clean(f.email,180,'Email',5).toLowerCase()
   check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Enter a valid email address.')
   const pw=f.password||''
   check(pw.length>=10 && pw.length<=128,'Password must contain 10 to 128 characters.')
   const existing=one('SELECT * FROM student WHERE email=?',email)
   if(register){
     check(!existing,'Email already registered.',409)
     const id=randomUUID(),salt=secret()
     run('INSERT INTO student VALUES(?,?,?,?,?,?,?)',id,'local',clean(f.name,45,'Display name',2),'',email,salt,scryptSync(pw,salt,64))
     return id
   }
   const digest=scryptSync(pw,existing?.salt||secret(),64)
   check(existing && timingSafeEqual(existing.digest,digest),'Incorrect email or password.',401)
   return existing.id
 }
 function session(token,id){
   run('DELETE FROM session WHERE token=? OR expires<=?',token,Date.now())
   if(!id)return ''
   const key=secret()
   run('INSERT INTO session VALUES(?,?,?)',key,id,Date.now()+8*3600000)
   return key
 }
 function current(token){
   const row=one('SELECT actor FROM session WHERE token=? AND expires>?',token,Date.now())
   return row && profile(row.actor)
 }
 function directory(me,query='',category=''){
   const peers=all('SELECT id FROM student WHERE space=? AND id<>? ORDER BY name',me.space,me.id).map(row=>profile(row.id))
   const result=discover(me,peers,query)
   const found=peers.filter(p=>p.offers.some(s=>(!query||s===query)&&(!category||skills[s]===category)))
   return {peers,found,result}
 }
 function record(id,actor,status){
   run('INSERT INTO event(request_id,actor,status,at) VALUES(?,?,?,?)',id,actor,status,new Date().toISOString())
 }
 function send(me,f){
   const other=profile(f.peer)
   check(other.space===me.space && other.id!==me.id,'Choose another student in this workspace.',403)
   const m=discover(me,[other],f.receive).matches[0]
   check(m?.give.includes(f.give)&&m.receive.includes(f.receive),'The selected skills no longer match.',409)
   const pair=JSON.stringify([me.id+':'+f.give,other.id+':'+f.receive].sort())
   check(!one("SELECT 1 FROM request WHERE pair=? AND status='Pending'",pair),'This exchange is already pending.',409)
   const id=run('INSERT INTO request(sender,recipient,give,receive,note,pair) VALUES(?,?,?,?,?,?)',me.id,other.id,f.give,f.receive,clean(f.note,280,'Note'),pair).lastInsertRowid
   record(id,me.id,'Pending')
   return id
 }
 function get(me,id){
   const r=one('SELECT * FROM request WHERE id=? AND (sender=? OR recipient=?)',id,me.id,me.id)
   check(r,'Exchange unavailable.',404)
   r.events=all('SELECT e.*,s.name FROM event e JOIN student s ON e.actor=s.id WHERE request_id=? ORDER BY e.id',id)
   r.plan=one('SELECT p.*,s.name FROM plan p JOIN student s ON p.editor=s.id WHERE request_id=?',id)
   r.out=r.sender===me.id
   r.peer=profile(r.out?r.recipient:r.sender)
   return r
 }
 function list(me){
   return all('SELECT id FROM request WHERE sender=? OR recipient=? ORDER BY id DESC',me.id,me.id).map(r=>get(me,r.id))
 }
 function decide(me,f){
   const r=get(me,f.id)
   check(['Accepted','Declined','Cancelled'].includes(f.status),'Choose a valid decision.')
   check(r.out===(f.status==='Cancelled'),'Only the designated participant can do this.',403)
   const update=run("UPDATE request SET status=? WHERE id=? AND status='Pending'",f.status,r.id)
   check(update.changes===1,'Another decision has already been saved.',409)
   record(r.id,me.id,f.status)
 }
 function plan(me,f){
   const r=get(me,f.id)
   check(r.status==='Accepted','Wait for acceptance before saving details.',409)
   const topic=clean(f.topic,90,'Topic',2),place=clean(f.place,200,'Venue or link',1)
   check(['Online','In person'].includes(f.mode),'Choose a meeting format.')
   if(f.mode==='Online')check(URL.canParse(place)&&new URL(place).protocol==='https:','Use a full HTTPS meeting link.')
   else check(!place.includes('://'),'Enter a physical venue.')
   const when=new Date(f.time+'+05:00')
   check(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(f.time)&&when.getTime()>Date.now()&&new Date(+when+18000000).toISOString().slice(0,16)===f.time,'Select a valid future date and time in Astana.')
   run('INSERT OR REPLACE INTO plan VALUES(?,?,?,?,?,?,?)',r.id,topic,when.toISOString(),f.mode,place,me.id,new Date().toISOString())
 }
 return {db,txn,session,auth,current,demo,directory,get,list,profile,save,send,decide,plan}
}
