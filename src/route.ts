import cameras from '../tools/studio/stops.json' with {type:'json'}
import type { Key } from './evidence.ts'
import { delta, type Pose } from './space.ts'

export const order = ['angel','oxcart','groom','ramp','coach','rider','driver','entry','papoose','court','threshold','hangar','rim','annex','bays','gallery','corridor','passage','medical','lab','cylinder','briefing','stairs','hatch','cabin','seat','reactor','lower'] as const
export type Stop = typeof order[number]
export type Track = 'deck' | 'hangar' | 'playa'
export type Action = Stop | 'board' | 'arch' | 'flight' | 'model' | 'map' | 'notes' | 'fold'
export type Provenance = 'Record' | 'Testimony' | 'Interpretation'
export type Pin = {
  yaw:number, pitch:number, to:Action, text?:string, mode:'step'|'label'|'tag'|'note'
}
type Location = {
  title: string, region:string, era:string, source:Provenance,
  audio:Track, pins:Pin[], next:Stop, back:Stop,
  note:string, interpretation:string, refs:Key[], zoom?:number,
}

const step = (to:Stop,yaw:number,pitch:number,text?:string):Pin => ({yaw,pitch,to,text,mode:'step'})
const label = (to:Action,yaw:number,pitch:number,text:string):Pin => ({yaw,pitch,to,text,mode:'label'})
const tag = (to:Action,yaw:number,pitch:number,text:string):Pin => ({yaw,pitch,to,text,mode:'tag'})
const note = (yaw:number,pitch:number,text:string):Pin => ({yaw,pitch,to:'notes',text,mode:'note'})

export const sites:Record<Stop,Location> = {
  angel:{
    title:'The First Strip',region:'Groom Lake, Nevada',era:'August 1955',source:'Record',audio:'playa',
    note:'On August 1, 1955, test pilot Tony LeVier took the U-2 onto the dry lake for a fast taxi run. At roughly 70 knots he found himself airborne. The unmarked surface made judging height on the way down especially difficult.',
    interpretation:'This early airfield scene imagines a quiet moment before testing. The long wings, bicycle gear and temporary wing supports express the U-2’s unusual proportions. The aircraft here is a study of that period.',
    refs:['C2','U341','U2','U2A','U2B','U2P','CIA'],next:'oxcart',back:'oxcart',
    pins:[note(-5,2,'Lockheed U-2'),label('oxcart',26,-8,'Next decade'),step('groom',-83,-9,'To the flight line')],
  },
  oxcart: {
    title:'OXCART Hangar',region:'Groom Lake, Nevada',era:'Mid-1960s',source:'Record',audio:'hangar',
    note:'Before Lazar’s story, a single-seat reconnaissance jet called the A-12 flew at Groom Lake. Its slender fuselage, twin engine inlets and canted fins distinguish the aircraft on the floor.',
    interpretation:'This is an earlier chapter of the tour. The CIA history documents the aircraft and surplus Navy hangars. The bay arrangement and this particular encounter are imagined.',
    refs:['C6','OX','NASA','A12M','A12','A12B','A12D','A12P'], next:'groom',back:'angel',
    pins:[note(-4,4,'A-12 OXCART'),step('groom',23,-14,'To the flight line'),step('angel',-68,-13,'Back to 1955')],
  },
  groom: {
    title:'Groom Lake',region:'Area 51, Nevada',era:'Late 1980s',source:'Record',audio:'playa',
    note:'The Groom Lake test site had an air shuttle. Lazar says he arrived from Las Vegas on a Janet flight and spent his first day reading paperwork. The documented history of the base does not establish that he worked there.',
    interpretation:'Lazar compared the plane to a 727. We chose a red-striped 737-200 from the operator history. The apron, parked aircraft and skyline are a composite. The route to Papoose Lake is a narrative jump.',
    refs:['C2','CIA','JAN','B73','J19','T1','CAL'],next:'ramp',back:'oxcart',
    pins:[note(9,6,'The air shuttle'),step('oxcart',-35,-5,'1960s hangar'),label('ramp',-14.35,-3.5,'Climb the stairs'),step('coach',-101,-8,'Staff bus')],
  },
  ramp:{
    title:'Air Stairs',region:'Groom Lake, Nevada',era:'Late 1980s',source:'Interpretation',audio:'playa',
    note:'The archive describes how the base grew. In 1960 the runway was rebuilt with long, staggered slabs, and three surplus Navy hangars were brought in. By the 1980s, observers report Boeing jets in the employee shuttle fleet.',
    interpretation:'The aircraft, stairs and vehicles are modeled at a common scale. The view across the ramp combines details from different dates. It does not locate any particular gate or terminal.',
    refs:['C6','NS','B73','JAN'],next:'coach',back:'groom',
    pins:[step('groom',-23,-19,'Down the steps'),label('coach',6,-7,'Board staff bus'),note(16,12,'The changing base')],
  },
  coach:{
    title:'Staff Bus',region:'En route to Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'In two early interviews Lazar described sitting at the back of a dark navy Blue Bird school bus. The side windows were painted over. He said he could just see a dirt road through the front.',
    interpretation:'This view looks up the aisle from the rear half of the bus. In 2026 he recalled a front seat. Try the Front Row for that sightline. The upholstery, lighting and road are original scenery.',
    refs:['T1','T2','K21','G89','DR','DIS','CR26'],next:'rider',back:'ramp',
    pins:[step('rider',1,-12,'Walk up the aisle'),step('driver',-19,-4,'Driver’s seat'),label('entry',17,1,'Staff entrance'),note(-36,2,'Screened windows'),step('ramp',174,-17,'Return to Groom Lake')],
  },
  rider:{
    title:'Front Row',region:'En route to Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'In 2026 Lazar recalled sitting at the front by a large rail. He said Dennis sat across from him and the painted windows kept him from seeing the hangars as the bus passed them.',
    interpretation:'The early interviews place both men in the back. It is unclear whether the accounts describe the same ride. This passenger seat, the rail height and the distance to the windshield are our estimates.',
    refs:['CR26','CR87','T1','T2','B97','AA26'],next:'driver',back:'coach',
    pins:[step('driver',-11,-13,'Driver’s seat'),step('coach',-164,-14,'Return to the aisle'),label('entry',24,-5,'Staff entrance'),note(5,4,'Front row or back?')],
  },
  driver:{
    title:'Driver’s Seat',region:'En route to Papoose Lake',era:'Exhibit view',source:'Interpretation',audio:'hangar',
    note:'Lazar says he sometimes looked at the back of the driver’s head. With the side windows covered, the windshield offered a glimpse of the road. He also recalled a guard standing in the aisle.',
    interpretation:'This seat is a way to explore that sightline. Lazar described riding as a passenger. The instruments and terrain are original scenery. The road has no mapped relationship to either site.',
    refs:['T1','G89','DR','CR26','CR87'],next:'entry',back:'rider',
    pins:[label('entry',11,-3,'Staff entrance'),step('papoose',-44,-5,'Lake view'),step('rider',136,-11,'Front row'),step('coach',165,-19,'Passenger seats'),note(-26,-26,'Sightline')],
  },
  entry:{
    title:'Staff Entrance',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'playa',
    note:'Lazar recalled a turn past the hangars and an ordinary door cut into the hillside. In a preview shown during Vendittelli’s interview, he described a camera in a little white housing angled down at the visitors. A desk came before the hand reader.',
    interpretation:'The JFI archive calls it a small steel door. In another interview Lazar described a double door. We chose the single leaf he recalled in 2026. This cut, its hardware and the position of the bus are original design choices.',
    refs:['D24','CR26','DR','ENTRY','T1','J19'],next:'papoose',back:'driver',
    pins:[label('corridor',1,-5,'Go to check-in'),note(2,14,'White camera housing'),step('papoose',-42,-9,'Lake view'),step('coach',157,-9,'Board bus')],
  },
  papoose: {
    title:'Papoose Lake',region:'Lincoln County, Nevada',era:'1988–89 account',source:'Testimony',audio:'playa',
    note:'Lazar described a bus ride to a dry lake southwest of Groom, where the hillside disguised a row of hangars. In the 1989 interview with George Knapp he estimated a separation of ten to fifteen miles.',
    interpretation:'Vendittelli says Lazar reviewed the base, hill and lake for S4. Our distant terrain uses USGS elevation samples. The near hillside, doors and bus are our own interpretation. Public topography cannot establish a hidden facility.',
    refs:['K89','G89','DR','BASE','DEM','BC26'],next:'court',back:'entry',
    pins:[note(6,9,'The hillside'),step('court',-5,-8),step('groom',-141,-12),step('entry',-47,-7),label('flight',-23,1.72,'Test flight')],
  },
  court:{
    title:'Hangar Apron',region:'Papoose Lake, Nevada',era:'1988–89 account',source:'Testimony',audio:'playa',
    note:'In Lazar’s exterior drawing a single open bay sits at the end of a line of closed hillside doors. Another version describes using a smaller entrance around the corner. The open bay in this view leads to the disc.',
    interpretation:'A 1991 transcript gives an angle of about 60 degrees. We interpreted that as an angle from level. The width, mechanism and markings are inferred. The test flight player places a closed version of the same craft over this apron.',
    refs:['BASE','T1','L91','FP','DR','ENTRY','J19','CR26'],next:'threshold',back:'papoose',
    pins:[note(4,15,'Raised door'),step('threshold',-1,-12,'Approach the opening'),label('flight',162,3,'Test flight'),step('papoose',140,-9),step('coach',-103,-8)],
  },
  threshold:{
    title:'Hangar Doors',region:'Papoose Lake, Nevada',era:'1988–89 account',source:'Testimony',audio:'playa',
    note:'Reviewing his calendar with Gene Huff, Lazar tentatively dated his first glimpse of the disc to January 16, 1989. He said the hangar door was open that day and that he ran his hand along the disc as he passed.',
    interpretation:'Andrews describes camouflage and a roll-up door. The clear opening here is about 23 metres wide. The terrain mesh, apron and structure follow an original layout.',
    refs:['CAL','G89','A90','J19','T2','CR26'],next:'hangar',back:'court',
    pins:[step('hangar',-18,-14,'Into the hangar'),step('stairs',16,-8),note(-7,6,'First sight of the disc'),step('court',161,-11),label('flight',-156,2,'Flight demonstration')],
  },
  hangar:{
    title:'S-4 Hangar',region:'Papoose Lake, Nevada',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'A disc rested on its belly among yellow work stands on a painted concrete floor. John Andrews recorded those details after interviewing Lazar in 1990, down to a black 41 on a white circle.',
    interpretation:'Lazar’s S-4 remains unverified. The JFI project describes a gantry. The bay dimensions of 33.6 by 36 metres, the gallery and the placement of the 41 stand are design choices. Look behind you for a glimpse into the adjoining bays.',
    refs:['A90','T2','L91','FP','J19','J26','LV26','FILM','CR26','FC1','CIA'],next:'stairs',back:'threshold',
    pins:[
      tag('model',-19.9,-.32,'Sport Model'),label('board',28.5,2.37,'Enter craft'),
      step('stairs',0,-17.8,'Move closer'),step('rim',-36.8,-13,'Along the rim'),step('threshold',-55,-10,'Hangar doors'),
      step('lab',63,-6.7,'To the lab'),step('corridor',84,-7.5),step('gallery',51.7,9),step('annex',178,-13),
      note(121,12,'Bay structure'),step('court',-84,-6),
    ],
  },
  rim:{
    title:'Disc Rim',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar described running his hand along a smooth, cool edge. He remembered the craft as metallic, with no obvious rivets, welds or fasteners. The familiar saucer shape gave this one its nickname.',
    interpretation:'The curve and the way the metal scatters light are original. Looking like a metal does not establish what something is made of.',
    refs:['J19','DP','L91','SK'],next:'annex',back:'hangar',
    pins:[tag('model',-8,6,'Hull profile'),step('hangar',68,-11),step('threshold',-159,-11),step('annex',103,-9),label('stairs',28,-6,'Work Stand 41')],
  },
  annex:{
    title:'Adjoining Bays',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar claimed there were nine craft. He compared one to a fluted gelatin mold and remembered another thin disc on its edge with a hole through it. In 2026 he stressed just how brief the view had been.',
    interpretation:'Red floor lines recall the limit Lazar described. Only two silhouettes are suggested. The flutes, finish, scale, hole diameter and bay order are invented. Their interiors remain out of view.',
    refs:['K13','T2','J19','J26','AA26','CR26','GSP26'],next:'bays',back:'rim',
    pins:[note(-13,5,'Fluted silhouette'),note(16,8,'Pierced rim'),step('gallery',39,-12),label('bays',1,-15,'View from the lab'),step('hangar',-163,-18)],
  },
  bays:{
    title:'Before the Test',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Interpretation',audio:'hangar',zoom:1.33,
    note:'Lazar recalled stepping out of the lab before a test. The Sport Model was already outside. The outer doors were closed, but the partitions were open. From here you can just see past the first partition.',
    interpretation:'The lab door opens on the same axis as in the main tour. For this moment we cleared the central floor and opened the inner partitions. The door position, lighting and distances are estimates.',
    refs:['GSP26','CR26','CR87','AA26','T2','J19','LV26'],next:'gallery',back:'annex',
    pins:[label('annex',-.5,-8,'Closer look'),note(-.5,4,'Open partitions'),step('gallery',-45,9),step('lab',174,-17,'Back to the lab'),step('hangar',44,-13,'With the Sport Model')],
  },
  gallery:{
    title:'Service Gallery',region:'S-4, Papoose Lake',era:'Exhibit view',source:'Interpretation',audio:'hangar',
    note:'The raised view lets you compare the disc with the maintenance stairs and see its profile against the lake. Lazar put square dark patches near the crown. He was unsure what they did.',
    interpretation:'The gallery is a viewing platform added here. The number and spacing of the patches are design decisions. Lazar did not report seeing through them.',
    refs:['G89','J19','SK','B97','DP','FC2'],next:'corridor',back:'bays',
    pins:[tag('model',-3,0,'Sport Model'),step('stairs',-30,-23),step('corridor',31,-27,'To the corridor'),step('hangar',-64,-16),step('annex',-42,-10)],
  },
  corridor:{
    title:'Reader Station',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar compared the corridor to an old school. He described two shades of green on concrete walls, metal doors and a white badge with two diagonal blue stripes. JFI puts a hand reader near the entrance.',
    interpretation:'The rooms are compressed into a walkable exhibit. A 1972 evaluation documents hand-geometry technology. The reader and badge here are props. Distances, signage and the connections here are guesses. The reported facility remains unverified.',
    refs:['ENTRY','T1','L91','G89','J19','FP','ID72','HG','ID80','CR26','GSP26'],next:'passage',back:'entry',
    pins:[step('passage',2,-13,'Through the doors'),label('lab',-8,2,'Propulsion lab'),step('briefing',90,-14),note(-24,-11,'Hand reader'),step('entry',178,-12,'Back outside'),step('hangar',142,-12,'Hangar 01')],
  },
  passage:{
    title:'Main Corridor',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'On a visit through the open bay, Lazar says he walked past the disc to a door at the back. In a different interview he described using a much smaller entrance near the offices.',
    interpretation:'Vendittelli describes two entrances to the lab on the left. A side passage on the right leads to the nurse. Further down, the corridor has its own hangar door. The spacing of all these rooms is our estimate.',
    refs:['T1','T2','ENTRY','FP','J19','LV26','CR26','D24'],next:'medical',back:'corridor',
    pins:[step('medical',30,-6,'Infirmary'),step('briefing',8,-12,'Briefing room'),label('lab',-15,-4,'Enter lab'),step('hangar',-9,-13),step('corridor',161,-13),note(0,2,'The corridor')],
  },
  medical:{
    title:'Infirmary',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar mentioned a medical office on the radio in 1997. In 2026 he described taking a hallway to the right of security for a checkup. One detail he recalled was the deep brownish yellow of a drink.',
    interpretation:'Asked about the infirmary in S4, Lazar said, “The infirmary was just like that.” He was unsure whether the checkup came before the briefings. We chose the floor plan, furnishings and position of the cup on the tray.',
    refs:['CR26','B97','FP','FILM','GSP26','CR87'],next:'lab',back:'passage',
    pins:[note(4,-14,'The checkup'),step('briefing',-34,-15,'Briefing room'),label('lab',28,-9,'Go to lab'),step('passage',-149,-11,'Out to the corridor')],
  },
  lab:{
    title:'Propulsion Lab',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar described a colleague he called Barry demonstrating a small dome on a plate. He said he felt resistance when he reached toward it. The ball on the mat refers to his story of a golf ball rebounding above the dome and striking a ceiling tile.',
    interpretation:'Director Luigi Vendittelli says Lazar corrected the location of two facing desks and pointed out a door to the hangar. Turn left to find it beside the panel. The instruments and desk positions are our choices. No stable moscovium fuel or gravity effect has been established.',
    refs:['T3','T5','K89','G89','J19','J26','LV26','CR26','GSP26','A90','RC','RSC'],next:'cylinder',back:'passage',
    pins:[note(1.5,-14,'Bench demonstration'),step('passage',-23,-11),label('hangar',-48,-4,'Direct to hangar'),step('bays',-48,-15,'Before the test'),step('briefing',-128,-9),step('stairs',85,-18,'Return to the craft'),label('cylinder',145,-2,'Inspect cylinder'),step('cylinder',28,-18,'Rear bench')],
  },
  cylinder:{
    title:'Rear Workbench',region:'Propulsion lab, S-4',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'On tape 5 Lazar described an amplifier lying on a table at the back of a large lab. He gave an approximate diameter of two feet and a length of four. He used different names for parts of the assembly in later interviews.',
    interpretation:'The emitter on the steel cradle matches the three units under the main deck. In 1997 Lazar described a dark, hollow cylinder with plates on the outside. Their count and the shape of the opening are our interpretation.',
    refs:['T2','T5','B97','BD','J19','COMP','LV26'],next:'briefing',back:'lab',
    pins:[tag('model',8,-8,'Compare in 3D'),note(-18,-6,'Cylinder dimensions'),step('lab',159,-12,'Reactor bench'),label('briefing',26,-17,'Briefing room'),step('passage',112,-10)],
  },
  briefing:{
    title:'Briefing Room',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'In two interviews Lazar counted 121 briefings. He described untitled navy folders containing a few pages each, made available in stages. He later questioned whether some of the material could have been misleading.',
    interpretation:'The exhibit gathers all 121 folders on one table. The open page is an original illustration. We found no authenticated copy of a briefing.',
    refs:['T1','T5','K89','J19','J26','FP','CR26'],next:'stairs',back:'cylinder',
    pins:[note(5,-32,'The briefing papers'),step('lab',-27,-13),step('passage',-79,-14),step('medical',-123,-7,'Infirmary'),step('cylinder',-163,-16),label('stairs',25,-8,'To the hangar')],
  },
  stairs:{
    title:'Work Stand 41',region:'S-4, Papoose Lake',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'Lazar said a small flag beside the open hatch led him to think he was looking at an American aircraft. Director Luigi Vendittelli recalls checking the angle in VR. Try his 5′10″ setting, then crouch near the rim.',
    interpretation:'Andrews puts 41 on a yellow work stand. The S4 preview shows a circled 41 on a wall and dark metal stairs. Change the light to compare those readings. The placement and size of the flag are our estimates.',
    refs:['L91','T2','A90','B97','J19','J26','CR26','LV26','FILM'],next:'hatch',back:'hangar',
    pins:[note(-28.3,13.4,'The reversed flag'),label('hatch',12,5,'Climb the steps'),step('hangar',-147,-16),step('lab',72,-9),step('gallery',36,19)],
  },
  hatch:{
    title:'Entry Hatch',region:'Sport Model',era:'1988–89 account',source:'Testimony',audio:'hangar',
    note:'In December 1989 Lazar said the hatch itself had been removed. He recalled an opening in the side and no clear view of the seal. A later description places the lip of the opening over the disc’s widest edge.',
    interpretation:'The width, the curved passage and the route of the extension cords are inferred. The camera drops to a crouch here. A separate folding hatch sits in the floor of the middle deck.',
    refs:['G89','DP','L91','J26','CR26'],next:'cabin',back:'stairs',
    pins:[label('cabin',0,-9,'Enter craft'),note(-31,-3,'Hull finish'),step('stairs',173,-32,'Down the steps'),step('hangar',-98,-19)],
  },
  cabin:{
    title:'Main Deck',region:'Inside the Sport Model',era:'1988–89 account',source:'Testimony',audio:'deck',
    note:'Lazar recalled a dim pewter interior with smoothly rounded junctions. There were three small seat-like forms and no conventional controls. He also said one arch could become transparent while remaining solid.',
    interpretation:'The yellow work lamps and extension cords belong to the researchers. The number of arches, the viewing angle, and the marks on the activated arch are original visual interpretations.',
    refs:['J19','BD','A90','L91','J26','WR','T2','B97','LV26','AA26','CR26'],next:'seat',back:'hatch',
    pins:[label('arch',16,5.4,'Activate arch'),label('seat',14,-20,'Take a seat'),step('reactor',-13,-30,'View the reactor'),note(-40,-14,'Main deck'),step('hatch',162,-13,'Exit craft')],
  },
  seat:{
    title:'At Seat Height',region:'Inside the Sport Model',era:'Exhibit view',source:'Interpretation',audio:'deck',
    note:'Lazar said the seats looked remarkably small and that no ordinary switches or panels were visible. He later questioned whether the three sculpted forms were seats at all.',
    interpretation:'Your eyes are one metre above the deck. The archived drawing puts the seat at 18 inches and the back at 24 inches. In 1997 Lazar said all three faced the same way. In this layout the post blocks one sightline. Try the other two seats in Walk.',
    refs:['L91','T2','K21','B97','J19','J26','BD','ENG','WR','AA26','FC2'],next:'reactor',back:'cabin',
    pins:[step('reactor',0,-32,'Inspect reactor'),note(29,-14,'Seat dimensions'),step('cabin',44,-5,'Stand up'),tag('map',-16,8,'Deck plan'),step('hatch',109,-15,'Exit')],
  },
  reactor:{
    title:'Reactor',region:'Inside the Sport Model',era:'1988–89 account',source:'Testimony',audio:'deck',
    note:'At the center of the deck Lazar placed a hemispherical device beneath a tapering tube. He described three symmetrically placed blocks. In the floor, a honeycomb grid supposedly folded sideways to reveal the space below.',
    interpretation:'The apparatus is a visual reconstruction of a claim. The transparent arch and the collapsing grid can be tried in this tour. The science behind the claimed propulsion remains unsupported.',
    refs:['G89','J19','ENG','BD','RSC','LV26','B97'],next:'lower',back:'seat',
    pins:[tag('model',-22,-33,'Central assembly'),label('fold',23,-12,'Open floor hatch'),step('cabin',-38,-12),step('seat',9,-29),step('hatch',-58,-11)],
  },
  lower:{
    title:'Lower Deck',zoom:.9,region:'Inside the Sport Model',era:'Exhibit view',source:'Interpretation',audio:'deck',
    note:'Lazar said he lowered his upper body through an opening and saw three movable cylinders suspended below the main deck. In 1997 he corrected himself on air, calling the dark hanging units emitters and the blocks above them amplifiers.',
    interpretation:'The camera sits farther inside than Lazar described leaning, giving a view of all three units. We used his estimate of two feet across and four feet long. The light here is added for visibility. The upper compartment stays sealed because Lazar said he never went inside it.',
    refs:['T2','T5','B97','J19','ENG','BD','A90','COMP','LV26'],next:'cabin',back:'reactor',
    pins:[tag('model',-3.42,-10,'Emitter array'),label('reactor',-17.9,17.8,'Up to main deck'),step('cabin',-174,20),note(-66,-29,'Below the floor')],
  },
}

export function isStop(value: unknown):value is Stop {
  return typeof value==='string' && (order as readonly string[]).includes(value)
}
export const initial = (id: Stop):Pose => ({yaw:0,pitch:cameras[id].pitch,zoom:sites[id].zoom || 1})
export const bearing = (id: Stop) => cameras[id].bearing
export const two = (n:number) => String(n).padStart(2,'0')
export const numberOf = (id:Stop) => two(order.indexOf(id)+1)
export function stepIn(id: Stop, angle:number, backward=false): Stop {
  const {pins,next,back}=sites[id]
  const nearby=pins.filter(p=>isStop(p.to) && p.mode!=='note').sort((a,b)=>Math.abs(delta(a.yaw-angle))-Math.abs(delta(b.yaw-angle)))[0]
  if (nearby && Math.abs(delta(nearby.yaw-angle))<70) return nearby.to as Stop
  return backward?back:next
}
