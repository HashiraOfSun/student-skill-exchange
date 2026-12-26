import test from 'node:test'
import assert from 'node:assert/strict'
import {a,b,c,student} from './demo.ts'
import {discover} from './match.ts'
test('AT-FR-MAT-01 excludes self and disabled peers',()=>{
  const d = student('D',['a'],['a'])
  assert.deepEqual(discover(d,[d,{...d,id:'E',active:false}],'a').matches,[])
})
test('AT-FR-MAT-02 states both directions and removes duplicate links',()=>{
  assert.deepEqual(discover({...a,offers:['python','python']},[c,b],'english').matches,
    [{id:'B',give:['python'],receive:['english']}])
})
test('AT-FR-MAT-03 manual fallback when B leaves',()=>{
  assert.deepEqual(discover(a,[a,c],'english'),{status:'no-match',missing:[],matches:[],manual:['C']})
})
test('AT-FR-MAT-03 identifies missing fields',()=>{
  for(const k of ['offers','wants']){
    const result = discover({...a,[k]:[]},[b],'english')
    assert.equal(result.status,'complete-profile')
    assert.deepEqual(result.missing,[k])
  }
})
test('manual search includes one-way offers and filters inactive profiles',()=>{
  assert.deepEqual(discover(a,[c,b,{...b,id:'D',active:false}],'english').manual,['B','C'])
})
test('reject inactive requester',()=>assert.throws(()=>discover({...a,active:false},[b],'english'),/Inactive/))
test('all 256 two-skill combinations agree with a pairwise oracle',()=>{
  const sets = [[],['x'],['y'],['x','y']]
  for(const give of sets) for(const want of sets) for(const offer of sets) for(const need of sets){
    const pairs = give.flatMap(x=>want.filter(y=>need.includes(x)&&offer.includes(y)))
    const actual = discover(student('a',give,want),[student('b',offer,need)],'x')
    assert.equal(actual.matches.length,Number(pairs.length>0))
  }
})
