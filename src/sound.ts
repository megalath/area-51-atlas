import { asset } from './assets'
import type { Track } from './route'
import {toast} from './ui'

/** Each room has an original, seamless field of sound. Nothing loads until opt-in. */
export class Sound {
  enabled=false
  private narrating=false
  duck(on:boolean) {
    this.narrating=on
    if(this.enabled)void this.mix()
  }
  track:Track='hangar'
  room?:AudioContext
  channels=new Map<Track,{ level:GainNode, audio:AudioBufferSourceNode }>()
  pending=new Map<Track,Promise<void>>()
  effect?:GainNode
  constructor(){
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.room?.suspend()
      else if(this.enabled)this.room?.resume()
    })
  }
  async unlock(){
    if(!this.room)this.room=new AudioContext()
    await this.room.resume()
  }
  async toggle(){
    this.enabled=!this.enabled
    if(this.enabled){
      try{await this.unlock()}catch{this.enabled=false;toast('Sound is unavailable in this browser.')}
    }
    await this.mix()
  }
  async load(id:Track){
    const context=this.room!
    const result=await fetch(asset('./media/'+id+'.mp3'))
    const loop=await context.decodeAudioData(await result.arrayBuffer())
    const audio=context.createBufferSource(),level=context.createGain()
    audio.buffer=loop
    audio.loop=true
    level.gain.value=0
    audio.connect(level).connect(context.destination)
    audio.start()
    this.channels.set(id,{audio,level})
  }
  async mix(id=this.track){
    this.track=id
    if(!this.room)return
    if(this.enabled && !this.channels.has(id)){
      if(!this.pending.has(id))this.pending.set(id,this.load(id))
      try{await this.pending.get(id)}
      catch{this.enabled=false;toast('Couldn’t load ambience. Try the sound button again.')}
      finally{this.pending.delete(id)}
    }
    for(const [key,{level}] of this.channels) {
      const a=level.gain,t=this.room.currentTime
      a.cancelScheduledValues(t)
      a.setTargetAtTime(this.enabled&&key===this.track ? (this.narrating?.115:.55) : 0,t,.14)
    }
    if(!this.enabled){
      this.effect?.gain.setTargetAtTime(0,this.room.currentTime,.04)
      setTimeout(()=>{if(!this.enabled)this.room?.suspend()},870)
    }
  }
  private contact?:AudioBuffer
  /** Very short heel and brush impulses, spaced by distance walked. */
  step(surface:'grate'|'sand'|'deck'|'concrete',strength:number){
    const a=this.room
    if(!a||!this.enabled||a.state!=='running')return
    if(!this.contact){
      const noise=this.contact=a.createBuffer(1,Math.ceil(a.sampleRate*.36),a.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    const now=a.currentTime
    const [pitch,high,level]=surface==='grate'?[298,2180,.078]:surface==='sand'?[92,2340,.064]:
      surface==='deck'?[138,1120,.056]:[116,1420,.077]
    const variation=.95+Math.random()*.129
    for(let k=0;k<2;k++){
      const source=a.createBufferSource(),filter=a.createBiquadFilter(),env=a.createGain()
      const t=now+(k?.059:0)
      source.buffer=this.contact;source.playbackRate.value=variation
      filter.type=k?'bandpass':'lowpass'
      filter.frequency.value=(k?high:pitch)*variation
      filter.Q.value=k?.53:4.53
      const peak=strength*level*(k?.42:1.211)
      env.gain.value=0
      env.gain.linearRampToValueAtTime(peak,t+.007)
      env.gain.exponentialRampToValueAtTime(.0001,t+(k?.168:.208))
      source.connect(filter).connect(env).connect(a.destination)
      source.start(t,Math.random()*.045,.24)
    }
  }
  /** A band of filtered noise illustrates the reported hiss during takeoff. */
  hiss(amount:number){
    const a=this.room
    if(!a||!this.enabled)return
    if(!this.effect&&amount>0){
      const noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      const n=a.createBufferSource()
      n.buffer=noise
      n.loop=true
      const filter=a.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=3780
      filter.Q.value=.48
      this.effect=a.createGain()
      this.effect.gain.value=0
      n.connect(filter).connect(this.effect).connect(a.destination)
      n.start()
    }
    this.effect?.gain.setTargetAtTime(.061*amount,a.currentTime,.06)
  }
}
