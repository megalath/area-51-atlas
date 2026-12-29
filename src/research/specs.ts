import type { Key } from '../evidence.ts'
import type { Stop } from '../route.ts'

export type Origin = 'Record'|'Account'|'Archive'|'Design'
export type Field = {
  feature:string, value:string, origin:Origin, detail:string, refs:Key[]
}
export type Topic={
  name:string, id:string, stop:Stop, lead:string, fields:Field[],
}
export type Guide={
  number:string, slug:string, title:string, summary:string, cover:Stop,
  metrics:{name:string,value:string}[],
  topics:Topic[],
}
const item=(origin:Origin,feature:string,value:string,detail:string,...refs:Key[]):Field=>({origin,feature,value,detail,refs})
export const meanings:Record<Origin,string>={
  Record:'From a public historical, technical or scientific record.',
  Account:'An attributed observation or recollection. The event remains unverified.',
  Archive:'An earlier drawing, reconstruction or compilation. Its figures may come from the same account.',
  Design:'A choice made for this model, including proportions inferred from the accounts.',
}

export const facility:Guide={
  number:'01',slug:'facility',title:'Groom Lake & S-4',
  summary:'Two dry lakes, two different kinds of evidence. Declassified histories describe a test airfield at Groom Lake. The hillside facility near Papoose Lake is a reconstruction of Bob Lazar’s story. No authenticated plan for that facility was identified.',
  cover:'papoose',
  metrics:[{name:'First tests',value:'1955'},{name:'S-4 account',value:'1988–89'},{name:'Reported bays',value:'9'}],
  topics:[
    {id:'history',name:'The test airfield',stop:'angel',
      lead:'The tour changes decades at Groom Lake. Aircraft from the 1950s and 1960s appear in separate scenes from the later employee shuttle.',
      fields:[
        item('Record','Groom Lake','1955 · U-2','The CIA history describes a dry lake with an old strip nearby. On August 1 a fast taxi test turned into an unintended hop. The same chapter dates the first planned flight to August 4. See chapter 2, pp. 56–57 and 69–70.','C2','U341','CIA'),
        item('Design','Early U-2','24.38 m span','The model uses an 80 ft span and 49 ft 7 in length. A grouped A/C/D table adds two inches to the span. A Lockheed photo shows a metallic finish and tail number 001. Its host dates the hop to July 29. We follow the CIA chronology.','U2','C2','U2A','U2B','U2P'),
        item('Record','Runway expansion','8,500 × 150 ft','The 1960 strip measured roughly 2,591 × 45.7 m. The CIA history describes six staggered concrete strips, with the long joints running down the runway. These figures refer to the historical runway.','C6'),
        item('Record','Hangar provenance','3 Navy buildings','Three surplus hangars were moved and reassembled for the expansion. This figure applies to Groom Lake in the OXCART era. It has no bearing on the reported number of S-4 bays.','C6'),
        item('Design','A-12 silhouette','30.96 × 16.94 m','We used 101 ft 7 in length, 55 ft 7 in span and 18 ft 6 in height. Another table adds eight inches to the length. The black finish belongs to the later aircraft. CIA records separate the April 26, 1962 flight from the official one on April 30.','A12','A12B','OX','NASA','C6','A12M','A12D','A12P'),
      ]},
    {id:'transit',name:'From the flight line',stop:'groom',
      lead:'An established employee air service makes a convincing starting point for the narrative. Its existence cannot verify an individual’s movements or employment.',
      fields:[
        item('Record','Air service','Several eras','CIA records describe a Burbank shuttle and the transport of work crews. Aircraft observers report EG&G acquiring a first 737 in 1980. These are distinct periods.','CIA','C6','JAN'),
        item('Design','Janet airframe','30.53 × 28.35 m','Lazar compared the plane to a 727. We chose the red-striped 737-200 from the history of the operator. Length and span follow Boeing’s general arrangement. The exhibit assigns no specific flight or registration.','B73','JAN','T1'),
        item('Design','Air stairs','2.57 m sill','Boeing’s range for the forward entry spans 2.46–2.62 m with loading. The opening is 1.83 m high and centered 5.03 m behind the nose. A freestanding stair and a suggested galley make the scale visible.','B73'),
        item('Account','Staff bus','Navy Blue Bird','Lazar recalled sitting at the back of a school bus. The side windows were painted over, with a view only through the front. He described a dirt road and a small entrance around a corner. The upholstery and view are our design.','T1','K21','G89','DR','DIS','B97','AA26'),
        item('Account','Chronology','December 1988','Reviewing a calendar with Gene Huff, Lazar tentatively placed the Groom trip on December 6 and distinguished a second trip before Christmas. The short trip through the tour combines more than one visit.','CAL','TX','T1'),
        item('Account','Distance to S-4','10–15 miles','In the Knapp interview Lazar estimated roughly 16–24 km from Groom. The archive describes a 15-mile ride. The tour cuts between two places without prescribing a road or setting the buildings at claimed coordinates.','K89','DR','J19'),
        item('Design','Terrain','USGS 3DEP','One arc-second elevation grids inform the skyline. A scaled horizon compresses distance and exaggerates height. All foreground cuts, cliffs and buildings are authored scenery. This is a scenic model with no surveying accuracy.','DEM','BASE'),
      ]},
    {id:'hillside',name:'The hillside doors',stop:'court',
      lead:'The exterior drawing informed the silhouette. The sizes below let the disc clear the opening while leaving room for work platforms.',
      fields:[
        item('Account','Disposition','9 craft','Lazar said he handled one of nine vehicles and saw others briefly through an opening. Andrews and JFI describe a line of nine bays. Only the Sport Model receives a detailed interior.','J19','J26','A90','FP','T2'),
        item('Archive','Camouflage','Sloped, segmented','Lazar said the door was coated in dry lake dirt and unconvincing at ground level. In tape 2 he described equal bays. The 2026 discussion suggests a wider end bay. Andrews describes a roll-up mechanism.','T1','T2','BASE','A90','FP','J26'),
        item('Account','Door slope','About 60°','At 46:40 in the 1991 presentation Lazar describes nine doors at roughly 60 degrees. The transcript gives no explicit baseline. The model takes the angle from the horizontal and leans the door back toward the slope.','L91','BASE'),
        item('Design','Open portal','22.72 × 7.76 m','Clear width by approximate clear height. Centering a 15.85 m disc leaves about 3.44 m at each side. The top pin clears the lintel by about 2.49 m. The working door is shown raised.','BASE','DP'),
        item('Design','Other doors','20.96 m wide','The remaining eight faces lean 28.8° from vertical, about 61.2° from level. They have horizontal joints and a granular finish. The first opening is wider in this design. The survey-like precision describes our mesh only.','FP','J26'),
        item('Account','Two entrances','Steel door and bay','Lazar recalled usually using a double door, with a glimpse of the disc on a day the bay stood open. The archive puts the smaller entrance at the end of the row. Both episodes inform the route.','J19','ENTRY','DR'),
      ]},
    {id:'bay',name:'Inside bay 01',stop:'hangar',
      lead:'The main bay is an exhibit set built in metres around the craft. No reliable measurements for the room, shutter, crane travel or gallery turned up in the reviewed material.',
      fields:[
        item('Design','Envelope','33.6 × 36 × 12.6 m','The first two dimensions describe the floor rectangle, the third the roof datum. Repeating the bay every 36 m suggests depth through the partitions. Only near spaces have detailed equipment.','A90','FP'),
        item('Account','Work stand','41','Andrews recorded yellow portable stairs, a white circle and the black number 41. JFI extends the marking to equipment. Lazar also described it at 47:38 in 1991. The wheeled platform is 1.81 m high here. Its placement is inferred.','L91','A90','FP'),
        item('Account','Overhead gantry','20,000 lb','At 47:16 Lazar gives this rating and mentions equipment with an X-ray emblem. The scene marks the bridge 10 U.S. tons, equivalent to about 9.07 metric tonnes. A hoist rating supplies no reliable mass for the craft.','L91','FP'),
        item('Design','Gallery','4.57 m deck','Painted concrete, work lights and shop tools follow Andrews. The catwalk, grilles, cable trays, floor text, numbered partitions and equipment locations supply scale and a second line of sight.','A90','FP'),
        item('Account','First glimpse','January 1989?','In the calendar discussion Lazar tentatively dates seeing the disc to January 16. He distinguishes entering through a hangar door from the usual office entrance. His February dates remain unresolved.','CAL','T2','T1'),
        item('Account','Boundary','Red floor lines','In tape 2 Lazar recalled a line on the far side of the disc. He said he could see down the row when the internal doors opened. The widths and positions of the red markings here are inferred.','T2','A90'),
        item('Account','Other silhouettes','Two glimpses','In 1997 Lazar described a pierced, very broad rim. In 2026 he said he could make out two other forms clearly, a fluted mold and a shape like a straw hat. Their tilt, scale and placement here are speculative.','T2','K13','B97','J19','J26','AA26'),
      ]},
    {id:'rooms',name:'Corridor and workrooms',stop:'lab',
      lead:'Accounts distinguish workbench demonstrations, visits to the craft and information in briefings. The rooms preserve that distinction.',
      fields:[
        item('Archive','Entry sequence','Desk and reader','The JFI description places a desk, a hand reader and a long corridor in sequence. Lazar recalled a hand outline, pins on glass and a light above at 2:01:07 in 2019. A 1972 evaluation establishes the period technology. It cannot confirm this site or Lazar’s account of bone measurement.','ENTRY','J19','ID72','HG','ID80'),
        item('Account','Corridor','Two greens','He compared the concrete passage with an old school. A dark green lower section meets a lighter green above. He also mentioned metal doors. The room order, passage length and signs are exhibit choices.','T1','ENTRY','AA26'),
        item('Account','Badge','Two blue stripes','Lazar described a white badge with two blue diagonal stripes at upper left, a star punch and a dark blue reverse. The visitor card is an original display prop. The tour uses no identifying data.','G89','L91'),
        item('Account','Propulsion bench','Two researchers','Lazar described working with a colleague he called Barry and experiencing a force near a dome. At 1:36:52 in 2026, he distinguished this object from the one in the craft. The bench layout is our design. No such effect has been established.','J19','K89','FP','J26'),
        item('Account','Lab details','Separate tables','Tape 5 places one cylindrical unit on a rear table. Tape 3 describes a golf ball deflecting above the dome and striking a suspended ceiling tile. The golf ball on the mat refers to that story.','T5','T3','T2'),
        item('Archive','Wall art','Lab humor','Andrews described posters that joked about the visitors. Lazar mentions a poster around 16:52 in 2026. The typography and composition here are original. The tools establish period and human scale.','A90','J26'),
        item('Account','Briefing room','121 folders','Tapes 1 and 5 specify 121. JFI rounds this to about 120. Lazar described thin, untitled navy folders made available in stages. The exhibit shows the full set together, with a page and redactions invented for the tour.','T1','T5','FP','J19','K89'),
      ]},
    {id:'flight',name:'The hover account',stop:'papoose',
      lead:'Select the test flight, pause during lift and switch years. Compare the 1989 and 2019 descriptions of the hiss with the silent rise recalled in 2026. Use Walk below to see the disc from the apron. The path and timing are illustrative.',
      fields:[
        item('Account','Early cutoff','20–30 ft','In the November 13, 1989 KLAS transcript, Lazar described a bluish underside and a hiss during lift. He put the end of the hiss at roughly 6.10–9.14 m. The account describes only a few moves.','K13'),
        item('Account','Later cutoff','5–10 ft or less','At about 43 minutes in 2019 he placed the disappearance of the hiss and glow at roughly 1.52–3.05 m, possibly lower. He recalled a hover, short lateral movements and a landing.','J19'),
        item('Account','Silent lift','Glow below','In the 2026 conversation with Jesse Michels, Lazar describes the lift as silent and recalls a glow underneath. He says he could see the sky in place of the disc when standing directly beneath it. No independent observation confirms this effect.','AA26'),
        item('Account','Flight in tape 2','Twilight','He described a slow rise, a correction, a tilt during sideways motion and very little dust. He estimated a couple of minutes for the flight and could not say how the disc reached the apron.','T2'),
        item('Account','Distant sightings','March 22 and 29','The calendar discussion mentions two evenings spent watching from a distance in March 1989. Neither is the close view out of the hangar. The tour stages only the short hover described in the interviews.','CAL','T2','J19'),
        item('Design','Illustration','23 seconds','Our model rises 9.38 m and moves about 4.35 m to either side. The earlier versions fade blue light with the hiss. The silent version borrows the 2019 light timing because no duration was given. The largest tilt of 3.26° is our choice.','K13','J19','T2','AA26'),
        item('Design','Viewpoints','Three angles + walk','The three cameras share a clock. The hangar view follows the account in JFI. In Walk below, we hold the hover still. We chose a 14.5 m approach and a fade between 3.21 and 0.46 m from center. Lazar gave no distances for the change.','BASE','CAT','FP','T2','AA26'),
      ]},
  ],
}
export const craft:Guide={
  number:'02',slug:'sport-model',title:'The Sport Model',
  summary:'Lazar said he entered the craft once. He later estimated its size with model designer John Andrews. This guide separates his recollections from dimensions printed in later accounts and from measurements of the atlas model.',
  cover:'hangar',
  metrics:[{name:'Diameter',value:'52 ft'},{name:'Crown height',value:'16 ft'},{name:'Levels',value:'3'}],
  topics:[
    {id:'scale',name:'Choosing a scale',stop:'gallery',
      lead:'Width is the strongest dimensional clue. There is a named estimation method and a matching scale kit. Both derive from the same witness, and neither amounts to a physical measurement.',
      fields:[
        item('Account','Working diameter','52 ft · 15.8496 m','Lazar gives this diameter at 2:08:11 in the 1997 broadcast. At 35:18 in 2019 he credits comparisons with objects of known size made with John Andrews. A 13-inch kit at 1:48 gives 624 inches, or 52 feet.','B97','J19','A90'),
        item('Archive','Alternate diameter','52 ft 9 in · 16.0782 m','The JFI archive gives a more precise figure. A later reprint shares that lineage. The difference is 9 inches, 0.2286 m or about 1.44% of our chosen diameter. The figures have not been averaged.','DP','SM','COMP'),
        item('Archive','Film model','Two readings','A transcript of Vendittelli’s interview gives 52.9 ft (16.124 m) while discussing software and 52½ ft (16.002 m) when discussing lighting. Decimal 52.9 differs from 52 ft 9 in. We cannot resolve the intent from the transcripts.','LV26','LV2'),
        item('Account','1991 presentation','40 ft · 12.192 m','At 40:50 the transcript names the Sport Model and gives this width, a full 12 feet less than the 2019 estimate. A separate published reconstruction highlights the same discrepancy. This is a change in the story, well beyond rounding.','L91','NOM','J19'),
        item('Account','Earlier estimate','30 to 40 ft','Lazar recalled revising 30 ft to about 50 ft in tape 2. In December 1989 he mentioned the mid-30s to 40 ft in a discussion about several vehicles. We use the later estimate specific to this disc.','G89','T2','J19'),
        item('Account','Nominal height','16 ft · 4.8768 m','Lazar gives this overall height in 1991 and 1997. JFI agrees. No one identifies the endpoints precisely. The atlas applies it from the floor to the crown. A small tip projects above the crown.','L91','B97','DP','BASE','SM'),
        item('Design','Model envelope','15.85 × 5.27 m','The body has a 7.9248 m radius. Its lip is 1.872 m above the floor, and the tip reaches 5.266 m. The floor of the middle deck is at 1.82 m. These exact coordinates serve the renderer.','SK','ENG','BASE'),
      ]},
    {id:'skin',name:'Hull and opening',stop:'stairs',
      lead:'Seen from the floor, the disc rests on its underside. The smooth finish, crown and little flag are clues a visitor can check from several different angles.',
      fields:[
        item('Account','Finish','Pale metal','Accounts compare the exterior to unpolished stainless steel or aluminum. A smooth, continuous surface with few visible joints guides the shape. The choice of a slightly rough, reflective shader implies no actual material identification.','A90','L91','DP','J19','J26'),
        item('Design','Crown','6 dark panels','A black band circles a stepped shoulder. Six near-square patches are distributed evenly on the raised portion. Their count and position are interpretive. Lazar speculated about sensors and did not describe looking out through them.','G89','BASE','J19','J26'),
        item('Account','Flag','Reversed canton','Lazar recalled a small American flag when he first passed the disc. In the 2026 discussion Vendittelli described a reversed canton. It is on the viewer’s right here. We infer neither a direction of flight nor an origin from it.','J19','J26','A90'),
        item('Design','Opening','About 1.38 m wide','The side opening wraps over the lip. Lazar said the hatch had been removed. The missing cover, curvature at the sides and low crouching approach are inferred from that account. No hinge or seal design is known.','G89','L91','DP','J26'),
        item('Design','Resting pose','Belly on floor','The reconstruction dispenses with landing legs. During the illustrative hover the cover and flag are omitted from the open-hatch model and the shell is closed. The flight attitude is a design decision.','L91','A90','DP','K13'),
      ]},
    {id:'bridge',name:'The middle deck',stop:'cabin',
      lead:'The cabin uses low edges and filleted transitions. Three radial groups surround the central dome. The work lights in this view belong to the visiting researchers.',
      fields:[
        item('Account','Room','Pewter, rounded','The 2019 account describes a uniform dark interior with continuous, softened junctions. The 2026 discussion explains the need for portable lighting. The number of recesses and the wiring paths here are inferred.','J19','J26','A90','B97'),
        item('Archive','Work lighting','Two low stands','Vendittelli describes two short tripod stands with upward-facing halogen heads. The atlas places four lamps on each stand. Their positions, color and soft fill light are exhibit choices.','J26','LV26'),
        item('Design','Headroom','About 2 m at center','Lazar, about 5 ft 10 in, recalled standing near the center. JFI gives 4 ft 6 in above the seats without a clear datum. The model rises to 1.996 m centrally and narrows at the walls. It prioritizes that recollection over a uniform ceiling.','J19','A90','BD'),
        item('Archive','Seat dimensions','18 × 18 in · 24 in back','JFI lists approximately 0.457 m to the pan, 0.457 m across and 0.610 m from floor to top of back. The modeled forms follow those nominal sizes with rounded edges. In 2026 Lazar questioned their function.','BD','K21','J26'),
        item('Design','Seat positions','120° intervals','Lazar described equal spacing. The engineering sketch pairs three seats with three blocks. Here their centers are about 0.99 m and 1.91 m respectively from the axis.','ENG','J19'),
        item('Account','Seat direction','Parallel','In 1997 Lazar said the seats all faced one way. JFI places an arch ahead of them. We use the recess to your right as you enter. Two views clear the tube and the third faces it, as in the 2026 discussion. The exact angle is unknown.','B97','WR','J26','AA26'),
        item('Account','Controls','No conventional panel','At 42:33 in the 1991 tape Lazar calls the low forms control consoles and describes unusually small seats. JFI uses similar language. In 2019 he recalled no visible control panels or ordinary screens. The scene leaves the forms unmarked.','L91','DP','J19'),
      ]},
    {id:'structure',name:'Dome, tube and arch',stop:'reactor',
      lead:'The bench episode and the reported location of the device in the craft are distinct claims. The same object is shown in both contexts so that scale stays consistent.',
      fields:[
        item('Account','Base plate','18 in square · 0.457 m','On December 20 Lazar corrected his earlier use of “diameter” and described a square plate. We favor that direct correction over the later 24-inch square in JFI. The 2.5-inch thickness, 63.5 mm, comes from the archive.','K89','G89','BD','T5'),
        item('Design','Hemisphere','0.256 m across','JFI gives 16 inches, or 406 mm. Lazar compared it to half a basketball in 2019. We chose a 128 mm radius, using the comparison for scale rather than treating it as a precise measurement.','J19','BD'),
        item('Archive','Central tube','3 in · 76.2 mm','In the filmmaker’s account the tube flares over a dome set into the floor. We use his nominal diameter for the straight section. The curved contact and ceiling fillet are our interpretation of the drawings.','SK','ENG','DP','B97','LV26'),
        item('Account','Transparent arch','One of six recesses','Lazar said part of a wall became transparent and still felt solid. The view lines up with the surrounding hangar in our reconstruction. The sixfold layout and the visitor’s ability to trigger the change are design choices.','B97','J19','DP','AA26'),
        item('Archive','Arch thickness','About 2 in · 51 mm','Vendittelli recalls Lazar describing a hollow structure about two inches thick. We model the visible curves. The section does not attempt to show what might have been inside the wall.','LV26','SK'),
        item('Archive','Visible marks','Blue strip at right','JFI describes loops, dots and a moving highlight. Lazar later described symbols that seemed to have depth. The exhibit’s marks are original and encode no supposed language. Reduce motion holds the highlight still.','WR','J19','AA26'),
      ]},
    {id:'lower',name:'Above and below',stop:'lower',
      lead:'The cutaway relates all three levels. The upper volume is intentionally empty. The low camera under the floor reaches beyond Lazar’s reported line of sight.',
      fields:[
        item('Archive','Floor opening','24 in · 0.610 m','JFI gives a two-foot opening. At 2:09:36 in 1997 Lazar locates it to the left as he enters. At 2:10:36 he describes pushing at a notch to fold the thin cells sideways. Our 22.3 mm cell sides and notch shape are inferred.','A90','BD','J19','B97'),
        item('Account','Access','Torso through hatch','Lazar said he leaned through the opening to look below. We go farther into the space to show all three assemblies. At 2:12:17 in 1997 he said one amplifier had been removed. The cutaway compares the two states.','J19','A90','B97'),
        item('Account','Three cylinders','2 × 4 ft','Lazar estimated each cylinder at 0.61 m across and 1.22 m long. JFI gives the same diameter. The three units hang from short supports beneath the blocks. Their 5° tilt is an illustration.','T2','T5','B97','COMP','BD','ENG'),
        item('Account','Support','About 12 in · 305 mm','Lazar estimated a short pipe below the floor. Vendittelli describes a tube extending into the cylinder by about a foot. These descriptions refer to different parts of the mounting. Its flexibility remains a claim.','B97','LV26'),
        item('Account','Emitter body','Dark, hollow','At 1:46:11 in 1997 Lazar describes a black cylinder with plates around its exterior. The filmmaker recalls revising a solid model to show a hollow interior. The twelve dark panels, gaps and collar profile here are inferred.','B97','LV26'),
        item('Account','Terminology','Blocks and emitters','Lazar sometimes used “amplifier” for the hanging unit, then corrected himself to “emitter” at 1:46:44 in 1997. We follow the distinction he also made in 2019 between the dark cylinder and the low block above it.','B97','J19','A90','ENG'),
        item('Account','Upper volume','Unseen','Lazar said he did not enter the highest level. He offered possible navigation functions. Without an observation, the model shows the enclosing surfaces only.','L91','A90','J19'),
      ]},
    {id:'limits',name:'What remains unknown',stop:'lab',
      lead:'These claims are part of the history of the account. The walkthrough illustrates them without treating them as experimentally supported technology.',
      fields:[
        item('Account','Fuel claim','Element 115','Lazar reported a stable material in the device. The archival descriptions of its fuel and operation have no independent test record. A ball or a metal plate on a workbench cannot identify a chemical element.','J19','RC','A90'),
        item('Record','Moscovium','Mc · 115','IUPAC named the element in 2016. The Royal Society of Chemistry describes the known material as highly radioactive and produced only in tiny numbers of atoms. These results do not substantiate a stable fuel sample or claimed gravitational effects.','IUPAC','RSC'),
        item('Archive','Operating modes','Omicron and Delta','The archive associates one unit with local travel and all three with a separate mode. Its 7.46 Hz pulse claim lacks a documented measurement. The animation illustrates motion only.','OM','DEL','J19'),
        item('Account','Origin story','Uncorroborated','The archived November radio summary and the 2019 recollection even differ on the planet number in the briefing story. Lazar expressed doubts about the material he had read. No origin is assigned to the model.','K21','J19','CRIT'),
        item('Design','Reconstruction','Independent geometry','No recovered vehicle or authenticated engineering drawing is available for comparison. The archived DXF listing expressly limits use. Its response lacked a closing record and a reliable unit scale. No geometry was imported from it.','DXF','JFI','SK','BASE'),
      ]},
  ],
}
export const specs=[facility,craft]
export const conflicts=[
  {title:'What does 52 feet mean?',body:'The 1991 presentation gives 40 ft. Lazar estimated 52 ft across and 16 ft high in 1997. In 2019 he explained how he arrived at 52 ft. Andrews’s 13-inch kit at 1:48 implies that width. JFI adds 9 inches.',refs:['L91','B97','J19','A90','DP','NOM']},
  {title:'Were all the doors the same?',body:'Lazar said the bays were alike in tape 2. The 2026 discussion suggests a wider end bay. We gave that bay a wider mouth and labeled its dimensions as design choices.',refs:['T2','FP','J26','BASE']},
  {title:'Which plate belongs under the dome?',body:'Lazar’s December 20, 1989 correction gives an 18-inch square. The archive uses a 24-inch square. We chose 18 inches and recorded the difference.',refs:['K89','G89','BD']},
  {title:'Were all three units present?',body:'Lazar described three assemblies. At 2:12:17 in 1997 he corrected himself and said one amplifier had been removed. Seconds later he described three emitters underneath. Our inspection view lifts one upper block out. Which unit was missing, and what stayed connected, remain unclear.',refs:['B97','J19','ENG']},
  {title:'When did the sound disappear?',body:'The 1989 report puts the cutoff at 20–30 feet. In 2019 Lazar said 5–10 feet or less. In the 2026 conversation with Michels he described a silent rise with a glow. The player compares all three readings.',refs:['K13','J19','AA26']},
] satisfies {title:string,body:string,refs:Key[]}[]
