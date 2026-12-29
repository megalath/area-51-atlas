/** Motion cost is dominated by shaded pixels on software graphics. A ladder
 * avoids resizing the canvas on every turn. Fast devices can spend spare
 * time on more detail, including small portrait viewports. */
const steps=[72,90,111,136,166,204,249,304] as const

export class MotionBudget{
  private slot=3
  private costs:number[]=[]
  private last=0
  private headroom=0
  get pixels(){return steps[this.slot]*1000}
  sample(now:number,cost:number){
    // Ignore wakeups, background tab pauses and the first frame after
    // changing rooms. Track sustained load instead of occasional GC.
    if(now-this.last>230)this.reset()
    this.last=now
    if(!(cost>0&&cost<=230))return
    this.costs.push(cost)
    if(this.costs.length<6)return
    const sorted=this.costs.sort((a,b)=>a-b)
    this.costs=[]
    const typical=(sorted[2]+sorted[3])*.5
    if(typical>29){
      this.slot=Math.max(0,this.slot-(typical>45?2:1))
      this.headroom=0
    }else if(typical<17.8){
      if(++this.headroom>=2){
        this.slot=Math.min(steps.length-1,this.slot+1)
        this.headroom=0
      }
    }else this.headroom=0
  }
  reset(){this.costs=[];this.headroom=0}
  size(width:number,height:number,pixelRatio:number,still:boolean,arrival=false){
    const cap=still?1_450_000:arrival?212_000:this.pixels
    const scale=Math.min(still?Math.min(2,pixelRatio):1,Math.sqrt(cap/Math.max(1,width*height)))
    return {w:Math.max(16,Math.round(width*scale)),h:Math.max(16,Math.round(height*scale))}
  }
}
