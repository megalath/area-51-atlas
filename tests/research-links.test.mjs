import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readResearch,citedIn,sectionLink,sourceLink} from '../src/research/links.ts'
import {sharedPanel} from '../src/links.ts'
import {keys} from '../src/evidence.ts'
import {specs} from '../src/research/specs.ts'

test('Each specification and section has a stable address independent of its page number',()=>{
  for(const [tab,book] of specs.entries()){
    assert.deepEqual(readResearch(sectionLink(book)),{tab,page:0})
    for(const [i,topic] of book.topics.entries()){
      const link=sectionLink(book,topic)
      assert.equal(sharedPanel(link),'research')
      assert.deepEqual(readResearch(link),{tab,page:i+1})
    }
  }
  assert.deepEqual(readResearch('#research/method'),{tab:2,page:0,method:true})
})

test('Source links only open existing notes and each back reference matches the stated claim',()=>{
  for(const source of keys){
    const link=sourceLink(source)
    assert.deepEqual(readResearch(link),{tab:2,page:0,source})
    const uses=citedIn(source)
    for(const [tab,book] of specs.entries())for(const [n,topic] of book.topics.entries()){
      const count=uses.filter(u=>u.tab===tab&&u.book===book&&u.topic===topic&&u.page===n+1).length
      assert.equal(count,topic.fields.some(f=>f.refs.includes(source))?1:0)
    }
  }
  for(const id of ['constructor','toString','__proto__','<script>','J19%2F','J19 ','j19','J19/all']){
    assert.equal(readResearch('#research/sources/'+id).source,undefined)
  }
  assert.equal(readResearch('#research/facility/missing').page,0)
})
