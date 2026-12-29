import type { Stop } from '../route.ts'

type Angle=[at:number,yaw:number,pitch:number,zoom:number,panMs?:number]
export type Chapter={
  id:Stop
  duration:number
  angles:Angle[]
  cues:[start:number,end:number,line:string][]
}

// Cue times are measured from the start of the chapter in the mastered track.
// The alternate views show only the change that is currently being described.
export const chapters:Chapter[]=[
  {
    id:'papoose', duration:20.5,
    angles:[[0,2,5,1],[11,-11,-0.3,1.38,3100]],
    cues:[
      [0.49,3.3,'The aircraft tested at Groom Lake'],
      [3.35,6.79,'left a trail of flight records and photographs.'],
      [7.17,10.22,'This part of our tour follows an unverified story'],
      [10.24,13.63,'that Bob Lazar told in 1989.'],
      [13.98,17.43,'He described a row of hangars hidden in a hillside,'],
      [17.46,19.83,'at a place he called S-4.'],
    ],
  },
  {
    id:'hangar', duration:18.9,
    angles:[[0,4,-6,0.95],[2,30,-5,1.63,2900],[14.7,18,-4,1.19,3000]],
    cues:[
      [1.68,3.9,'Look at the yellow stairs on the right.'],
      [4.24,8.66,'See the black number 41, inside a white circle?'],
      [9.1,11.53,'A model designer named John Andrews'],
      [11.56,15.08,'made a note of that detail after interviewing Lazar.'],
      [15.22,18.36,'Even the color of the stairs is in his notes.'],
    ],
  },
  {
    id:'rim', duration:20.6,
    angles:[[0,-12,7,1],[6.8,9,3,1.09,4500]],
    cues:[
      [0.62,4.38,'How wide was the disc? The estimates changed.'],
      [4.79,9.61,'In a 1991 presentation, Lazar said 40 feet.'],
      [9.95,12.67,'Later, he described comparing the hull'],
      [12.69,15.93,'with objects he remembered standing nearby.'],
      [16.26,20.08,'That gave him 52 feet, the width we’ve used here.'],
    ],
  },
  {
    id:'stairs', duration:17.9,
    angles:[[0,-5,8,1],[1.55,-21,8,1.91,2800],[11.4,-24,3,1.35,4500]],
    cues:[
      [1.04,3.49,'Just beyond the top of the steps,'],
      [3.5,5.78,'look for the little American flag.'],
      [6.18,8.64,'Lazar said that when he spotted it,'],
      [8.91,11.72,'he thought he was looking at an American aircraft.'],
      [11.91,14.48,'He remembered running his hand along the rim.'],
      [14.55,17.35,'The surface felt smooth, and cool.'],
    ],
  },
  {
    id:'hatch', duration:18.2,
    angles:[[0,0,-12,1],[8.3,0,-9,1.34,3800]],
    cues:[
      [1.14,2.65,'You’ll need to duck here.'],
      [2.83,4.98,'Lazar recalled the opening,'],
      [5,7.25,'but the hatch itself was missing.'],
      [7.56,11.87,'He couldn’t tell how the door sealed against the hull.'],
      [12.27,15.48,'The slope of this passage, and the curve of the lip,'],
      [15.6,17.75,'are our interpretation.'],
    ],
  },
  {
    id:'cabin', duration:19.3,
    angles:[[0,-13,-19,1],[6.5,22,-4,1.76,3010]],
    cues:[
      [0.4,2.34,'Follow the curve of the floor'],
      [2.36,5.04,'as it sweeps up into the walls.'],
      [5.19,7.66,'Lazar compared the finish to pewter.'],
      [8.02,10.3,'Now watch the arch ahead.'],
      [10.93,13.11,'He said he could see right through it,'],
      [13.23,16.06,'yet it still felt solid to the touch.'],
      [16.34,18.88,'We’ve simulated that change here.'],
    ],
  },
  {
    id:'seat', duration:16.9,
    angles:[[0,24,-15,1],[6.2,-24,-19,1.14,5920]],
    cues:[
      [0.46,2.01,'From this low seat,'],
      [2.14,5.44,'try to find a switch, or a dial.'],
      [5.66,8.41,'Lazar said he couldn’t see any of the controls'],
      [8.42,10.54,'he’d expect in a cockpit.'],
      [10.73,12.82,'He even came to question whether'],
      [12.86,16.41,'these three small forms were seats at all.'],
    ],
  },
  {
    id:'reactor', duration:18.3,
    angles:[[0,-21,-27,1.25],[9.03,26,-23,1.67,2930]],
    cues:[
      [0.4,2.21,'At the center of the deck,'],
      [2.38,5.62,'the slender tube ends in a small dome.'],
      [5.86,9.23,'Lazar called the device beneath it a reactor.'],
      [9.45,13.76,'Now look down, at the honeycomb pattern in the floor.'],
      [13.92,17.95,'He said the grid folded aside to reveal a lower level.'],
    ],
  },
  {
    id:'lower', duration:21.2,
    angles:[[0,4,-4,0.81],[6.55,-8,-3,0.97,4100]],
    cues:[
      [1.69,4.25,'Three cylinders hang beneath the main deck.'],
      [4.51,7.95,'Lazar said he leaned through the opening to see them.'],
      [8.21,10.32,'We’ve brought you all the way down.'],
      [10.49,12.9,'Their shape comes from his account.'],
      [12.94,15.96,'Their exact dimensions remain unknown.'],
      [16.21,18.01,'You can explore the cutaway,'],
      [18.02,20.75,'or compare the different accounts in Research.'],
    ],
  },
]
let sum=0
export const starts=chapters.map(ch=>{
  const t=sum
  sum=Math.round((sum+ch.duration)*100)/100
  return t
})
export const duration=sum
export const chapterAt=(seconds:number)=>starts.reduce((index,start,i)=>start<=seconds?i:index,0)
export function captionAt(index:number,time:number){
  return chapters[index].cues.find(([start,end])=>start<=time&&end>time)?.[2]??''
}

export function clock(seconds:number){
  return Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2,'0')
}
