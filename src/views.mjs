import {skills} from './data.mjs'
const e=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const join=(items,fn)=>items.map(fn).join('')
const post=(path,fields)=>`<form method="post" action="/${path}">${fields}</form>`
const button=(txt,kind='')=>`<button class="${kind}">${txt}</button>`
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${e(v)}">`
const opts=(items,sel)=>join(items,v=>`<option ${sel===v?'selected':''}>${e(v)}</option>`)
const select=(k,values,sel,title)=>`<label>${title}<select name="${k}">${opts(values,sel)}</select></label>`
const chips=values=>join(values,v=>`<span class="chip">${e(v)}</span>`)||'None yet'
const date=s=>new Date(+new Date(s)+18000000).toISOString().slice(0,16)
const time=s=>date(s).replace('T',' · ')
const avatar=p=>`<b class="avatar c${p.name.charCodeAt(0)%4}">${e(p.name.slice(0,1))}</b>`
export function page(content,me,peers=[],active=''){
 const nav=me?`<nav>${join(['Discover','Matches','Requests','Profile'],n=>`<a class="${active===n?'on':''}" href="/${n.toLowerCase()}">${n}</a>`)}</nav><div class="who">${avatar(me)}<b>${e(me.name)}</b>${post('logout',button('Sign out','sub'))}</div>`:''
 const demo=me&&me.space!=='local'?`<aside><b>Demo workspace</b> View as ${join([me,...peers],s=>s.id===me.id?`<strong>${e(s.name)}</strong>`:post('switch',hidden('id',s.id)+button(e(s.name),'plain')))}</aside>`:''
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(active||'Student')} · Skill Exchange</title><link rel="stylesheet" href="/style.css"></head><body>
 <header><div class="bar"><a class="logo" href="/"><span>⇄</span>Skill Exchange</a>${nav}</div></header>
 <main>${demo}${content}</main><footer>Astana IT University &nbsp; / &nbsp; Student Skill Exchange &nbsp; / &nbsp; Local prototype</footer></body></html>`
}
export function welcome(reg){
 return page(`<div class="intro"><section><small>Peer learning at AITU</small>
 <h1>Trade a skill.<br><em>Learn together.</em></h1><p>Find someone who wants to learn what you know. Agree on a topic and plan a session together.</p>
 ${post('demo',button('Try the live demo &nbsp; →'))}
 <p class="muted">Four sample students. Each new demo starts fresh.</p>
 <div class="example"><span>Alex teaches <b>React</b></span><i>⇄</i><span>Aida teaches <b>Python</b></span></div>
 </section><article><small>Local accounts</small><h2>${reg?'Create your profile':'Welcome back'}</h2>
 ${post(reg?'register':'login',`${reg?'<label>Display name<input required name="name" minlength="2" maxlength="45" autocomplete="nickname"></label>':''}
 <label>Email<input type="email" name="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="${reg?'new':'current'}-password" placeholder="At least 10 characters"></label>
 ${button(reg?'Create account':'Sign in')}`)}
 <p><a href="${reg?'/':'/register'}">${reg?'Sign in instead':'Create an account'}</a></p><div class="muted">Use test details only. Registered accounts share a separate directory.</div></article></div>`)
}
export function edit(me){
 return `<small>My profile</small><h1>What would you like to share?</h1><article>${post('profile',`<label>Display name<input name="name" required value="${e(me.name)}" minlength="2" maxlength="45"></label>
 <label>Short introduction<textarea name="bio" maxlength="200">${e(me.bio)}</textarea></label>${join(['offers','wants'],k=>`<fieldset><legend>${k==='offers'?'I can teach':'I want to learn'}</legend>
 ${join(Object.keys(skills),s=>`<label class="choice"><input type="checkbox" name="${k}" value="${s}" ${me[k].includes(s)?'checked':''}>${s}</label>`)}</fieldset>`)}
 ${button('Save profile')}`)}</article>`
}
export function explore(d,matchOnly,q,cat){
 const {found,peers,result}=d
 const people=matchOnly?peers.filter(p=>result.matches.some(m=>m.id===p.id)):found
 const filters=`<form class="filter" action="/discover"><label>Offered skill<select name="skill"><option value="">All skills</option>${opts(Object.keys(skills),q)}</select></label>
 <label>Category<select name="category"><option value="">All categories</option>${opts([...new Set(Object.values(skills))],cat)}</select></label>
 ${button('Search')}<a href="/discover">Clear filters</a></form>`
 const none=matchOnly?(result.missing.length?`<h2>Complete your profile</h2>Add your ${result.missing.join(' and ')}. <a href="/profile">Edit skills</a>`:'<h2>No reciprocal matches yet</h2><a href="/discover">Browse all offers</a>'):'<h2>No students found</h2>Try a different skill. <a href="/discover">Clear filters</a>'
 return `<small>${matchOnly?'Two-way learning':'Student directory'}</small><h1>${matchOnly?'Your matches':'Find a learning partner'}</h1>
 <p>${matchOnly?'Each suggestion shows what you can teach each other.':'Search by what a peer can teach. Look for a mutual match to propose an exchange.'}</p>
 ${matchOnly?'':filters}<h3>${people.length} ${people.length===1?'student':'students'}</h3>
 <div class="grid">${join(people,p=>{
 const m=result.matches.find(x=>x.id===p.id)
 return `<article class="student"><div class="row">${avatar(p)}<h2>${e(p.name)}</h2>${m?'<small class="badge">Mutual match</small>':''}</div>
 <p>${e(p.bio)}</p><div class="line">Teaches <div>${chips(p.offers)}</div></div><div class="line wanted">Wants <div>${chips(p.wants)}</div></div>
 ${m?`<div class="reason">You teach <b>${m.give.join(', ')}</b> &nbsp; ⇄ &nbsp; You learn <b>${m.receive.join(', ')}</b></div>
 <details><summary>Propose an exchange &nbsp; →</summary>
 ${post('send',hidden('peer',p.id)+select('give',m.give,null,'I can teach')+select('receive',m.receive,null,'I want to learn')+'<label>Note (optional)<textarea name="note" maxlength="280"></textarea></label>'+button('Send request'))}</details>`:'<p class="muted">No two-way overlap. <a href="/profile">Review your skills</a></p>'}</article>`
 })||`<article>${none}</article>`}</div>`
}
function agreement(r){
 const p=r.plan
 return `<section class="plan"><h3>Shared plan</h3>${p?`<h2>${e(p.topic)}</h2><p>${time(p.instant)} Astana &nbsp; / &nbsp; ${e(p.mode)}</p>
 ${p.mode==='Online'?`<a rel="noreferrer" target="_blank" href="${e(p.place)}">Open meeting</a>`:e(p.place)}
 <p class="muted">Updated by ${e(p.name)} at ${time(p.updated)} Astana</p>`:'<p>Agree on a time together and record it here.</p>'}
 <details ${p?'':'open'}><summary>${p?'Edit details':'Record agreed details'}</summary>
 ${post('plan',`${hidden('id',r.id)}
 <label>Topic<input name="topic" required minlength="2" maxlength="90" value="${e(p?.topic)}"></label>
 <label>Astana time (UTC+5)<input type="datetime-local" required name="time" value="${p?date(p.instant):date(Date.now()+86400000)}"></label>
 ${select('mode',['In person','Online'],p?.mode,'Format')}<label>Venue or HTTPS meeting link<input name="place" required maxlength="200" value="${e(p?.place)}"></label>${button('Save details')}`)}</details></section>`
}
export function requests(rows){
 return `<small>My exchanges</small><h1>Requests</h1><p>Refresh this page to see your partner’s latest decision. All times use Astana time.</p>
 ${join(rows,r=>`<article class="request"><div class="row">${avatar(r.peer)}<h2>${e(r.peer.name)}</h2><small class="badge">${r.out?'Outgoing':'Incoming'} / ${r.status}</small></div>
 <p>You teach <b>${r.out?r.give:r.receive}</b> &nbsp; ⇄ &nbsp; You learn <b>${r.out?r.receive:r.give}</b></p>
 ${r.note?`<p>${e(r.note)}</p>`:''}
 ${r.status==='Pending'?post('decide',hidden('id',r.id)+(r.out?'<button name="status" value="Cancelled" class="sub">Cancel request</button>':'<button name="status" value="Accepted">Accept request</button> <button class="sub" name="status" value="Declined">Decline</button>')):''}
 ${r.status==='Accepted'?agreement(r):''}
 <div class="history">${join(r.events,x=>`<div>${time(x.at)} &nbsp; ${e(x.name)} · ${x.status}</div>`)}</div></article>`)||'<article>No exchanges yet. <a href="/matches">See your matches</a></article>'}`
}
export function problem(message,back){
 return page(`<article role="alert"><h2>${e(message)}</h2><a href="${e(back)}">Return and try again</a></article>`)
}
