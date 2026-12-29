import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4,Vector3 } from 'three'
import { Tracking,sticks,circuit,step } from '../src/walk/tracking.ts'
import { Walker } from '../src/walk/walker.ts'
import { Plan,footing,range } from '../src/walk/navigation.ts'
import { order,places } from '../src/walk/places.ts'
import { delta,rad } from '../src/space.ts'

const buf=readFileSync(new URL('../public/walk/bay-nav.bin',import.meta.url))
const plan=new Plan(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' should be '+b)
const idle=sticks([])

test('Each walking location can be reached and reversed with the triggers',()=>{
  assert.deepEqual([...circuit].sort(),[...order].sort())
  assert.equal(step('driver',1),'entry')
  assert.equal(step('entry',1),'papoose')
  for(const stop of circuit)assert.equal(step(step(stop,-1),1),stop)
  assert.deepEqual(circuit.slice(5,11),['stairs','hatch','cabin','seat','reactor','lower'])
})

test('The headset is a rigid transformation with true height, roll, yaw and eye separation',()=>{
  const person=new Walker('hangar',plan)
  const tracking=new Tracking()
  const h=new Matrix4().makeRotationY(-.43).multiply(new Matrix4().makeRotationZ(.12)).setPosition(2.81,1.813,-.35)
  const state=tracking.update(person,h.elements,idle,.016,true)
  const head=tracking.body.clone().multiply(h)
  const center=new Vector3().setFromMatrixPosition(head)
  close(center.x,person.point.x)
  close(center.y,person.point.y)
  const {floor}=footing(person.level,person.point)
  close(center.z-floor,1.813)
  close(state.pos[2]-floor,1.813)
  close(head.determinant(),1)
  const left=new Vector3(-.032,0,0).applyMatrix4(head)
  const right=new Vector3(.032,0,0).applyMatrix4(head)
  close(left.distanceTo(right),.064)
  assert.ok(left.z<right.z,'roll follows the head')
  const forward=new Vector3(0,0,-1).transformDirection(head)
  close(forward.x,Math.sin(rad*person.yaw))
  close(forward.y,Math.cos(rad*person.yaw))
  close(forward.z,0)
  h.multiply(new Matrix4().makeRotationX(.36))
  tracking.update(person,h.elements,idle,.016,true)
  assert.ok(person.pitch>19)
  close(new Vector3(0,0,-1).transformDirection(tracking.body.clone().multiply(h)).z,Math.sin(person.pitch*rad))
})

test('Snap turns latch while a stick is held and re-center around the actual head position',()=>{
  const person=new Walker('hangar',plan),track=new Tracking()
  const h=new Matrix4().makeTranslation(-1.23,1.66,2.15)
  const turn=sticks([{handedness:'right',gamepad:{axes:[0,0,.84,-.1]}}])
  const at={...person.point},yaw=person.yaw
  for(let i=0;i<40;i++)track.update(person,h.elements,turn,.015,true)
  close(delta(person.yaw-yaw),30)
  track.update(person,h.elements,idle,.014,true)
  track.update(person,h.elements,turn,.016,true)
  close(delta(person.yaw-yaw),60)
  close(range(at,person.point),0)
  h.elements[12]+=.2
  track.update(person,h.elements,idle,.015,true)
  close(range(at,person.point),.2)
  const moved={...person.point}
  h.elements[14]+=5
  track.reset()
  track.update(person,h.elements,idle,.02,true)
  close(range(moved,person.point),0)
  assert.deepEqual(sticks([{handedness:'left',gamepad:{axes:[0,0,.16,-.09]}}]),idle)
})

test('Tracking uses walking collision, deck clearance and a stable seat anchor',()=>{
  const person=new Walker('cabin',plan),track=new Tracking()
  const h=new Matrix4().makeTranslation(0,1.97,0)
  const state=track.update(person,h.elements,idle,.015,true)
  const {floor,height}=footing(person.level,person.point)
  close(state.pos[2],floor+height)
  const go=sticks([{handedness:'left',gamepad:{axes:[0,0,0,-1]}}])
  for(let i=0;i<150;i++){
    h.elements[12]+=.023
    track.update(person,h.elements,go,.04,true)
    assert.ok(plan.free(person.point.x,person.point.y))
  }
  person.jump('seat',plan)
  const mark={...person.point}
  track.reset()
  const start=track.update(person,h.elements,idle,.02,true)
  h.elements[12]+=.15
  h.elements[13]-=.08
  const lean=track.update(person,h.elements,idle,.02,true)
  close(range(mark,person.point),0)
  close(start.pos[2]-lean.pos[2],.08)
  close(Math.hypot(lean.pos[0]-mark.x,lean.pos[1]-mark.y),.15)
  assert.equal(person.seat,places.seat.sit)
  assert.equal(person.bookmark('seat').split(',').at(-1),'3')
})
