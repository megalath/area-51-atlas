import { filmLink, ring, sceneTarget } from '../filmRoute.ts'
import type { Key } from '../evidence.ts'
import type { Stop } from '../route.ts'

export type Origin = 'Record'|'Account'|'Archive'|'Design'
export type Field = {
  feature:string, value:string, origin:Origin, detail:string, refs:Key[], view?:string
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
        item('Account','Staff bus','Navy Blue Bird','Lazar recalled a navy school bus with painted windows, a dirt road and a single door around a corner. His account of where he sat varies. Both viewpoints in the atlas use one model with an invented view through the windshield.','T1','K21','G89','DR','DIS','B97','CR26','FC1'),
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
        item('Design','Other doors','20.96 m wide','The remaining eight faces lean 28.8° from vertical, about 61.2° from level. They have horizontal joints and a granular finish. Vendittelli says Lazar helped orient the doors and approved the hillside and lake. The film team chose the rocks and vegetation. The measurements here are our own.','FP','J26','BC26'),
        {...item('Account','Two entrances','Staff door and bay','Lazar recalled passing the hangars, turning a corner and entering a small door below a camera in a white housing. In 2019 he recalled a double door. We used the single steel door in the archive and his 2026 account. On another visit, he says, the bus stopped at an open bay.','T1','J19','D24','ENTRY','DR','CR26'),view:'s4/entry'},
      ]},
    {id:'bay',name:'Inside bay 01',stop:'hangar',
      lead:'The main bay is an exhibit set built in metres around the craft. No reliable measurements for the room, shutter, crane travel or gallery turned up in the reviewed material.',
      fields:[
        item('Design','Envelope','33.6 × 36 × 12.6 m','The first two dimensions describe the floor rectangle, the third the roof datum. Repeating the bay every 36 m suggests depth through the partitions. Only near spaces have detailed equipment.','A90','FP'),
        item('Account','Work stand','41','Andrews recorded yellow work stands and a white circle around a black 41 on one of them. JFI extends the marking to equipment. Lazar also described it at 47:38 in 1991. The wheeled platform is 1.81 m high here. Its placement is inferred.','L91','A90','FP'),
        item('Account','Overhead gantry','20,000 lb','At 47:16 Lazar gives this rating and mentions equipment with an X-ray emblem. The scene marks the bridge 10 U.S. tons, equivalent to about 9.07 metric tonnes. A hoist rating supplies no reliable mass for the craft.','L91','FP','S4TX'),
        item('Design','Gallery','4.57 m deck','Painted concrete, work lights and shop tools follow Andrews. The catwalk, grilles, cable trays, floor text, numbered partitions and equipment locations supply scale and a second line of sight.','A90','FP'),
        item('Account','First glimpse','January 1989?','In the calendar discussion Lazar tentatively dates seeing the disc to January 16. He distinguishes entering through a hangar door from the usual office entrance. His February dates remain unresolved.','CAL','T2','T1'),
        item('Account','Boundary','Red floor lines','In tape 2 Lazar recalled a line on the far side of the disc. He said he could see down the row when the internal doors opened. The widths and positions of the red markings here are inferred.','T2','A90'),
        {...item('Account','Open partitions','Before a test','Lazar recalled stepping out of the lab with the Sport Model already outside. The outer doors were closed. The open partitions revealed parts of other craft. The doorway and distances in this view are estimates.','GSP26','CR26','CR87','LV26'),view:sceneTarget('bays')},
        {...item('Account','Other silhouettes','Two clear forms','Lazar described a fluted mold and an upright disc with a pierced brim. He recalled at least three glimpses on DEBRIEFED, but said he made out only two neighbors clearly on American Alchemy. Tape 2 gives a rough distance of 200 feet.','T2','K13','B97','J19','J26','AA26','CR26'),view:'annex'},
      ]},
    {id:'arrival',name:'From the bus to the nurse',stop:'medical',
      lead:'In DEBRIEFED, Chris Ramsay asked Lazar how closely the film matched the ride, entry and visit to the infirmary. The interview lets us compare those details with earlier accounts.',
      fields:[
        {...item('Account','Sightline','Front or back?','In tapes 1 and 2 Lazar places himself at the back with Dennis. At 23:46 in 2026 he recalls a seat at the front by a rail, with Dennis across from him. The accounts may describe different trips. Try both views in Film notes.','T1','T2','B97','CR26'),view:sceneTarget('bus')},
        {...item('Account','Arrival','Around the side','He says the bus passed the hangars before he could see them, then stopped near a plain door on the hillside. A small room held a guard’s desk. The film shows an exterior perspective he could never have seen from his seat.','CR26','T1','ENTRY'),view:sceneTarget('reader')},
        {...item('Account','Checkup','A right turn','In 1997 he tentatively placed a medical office first on his visit. At 33:17 in 2026 he recalled a hallway to the right of security leading to the nurse. The atlas puts that room beyond the briefing room.','B97','CR26','GSP26','FP'),view:sceneTarget('infirmary')},
        item('Account','Return visit','A drink','At 34:10 Lazar describes returning to the nurse. He recalls the color of a translucent drink, a deep brownish yellow. Its contents are unknown. We placed a cup near the front edge of a wheeled tray.','CR26'),
        item('Account','Film review','Two rooms','Asked about the film at 38:09, Lazar specifically endorses the appearance of both the infirmary and the hangars. At 39:12 he recalls correcting a desk position and remembering a whiteboard as the rooms took shape. He leaves the room in that example unspecified.','CR26','VR26'),
        item('Design','Room layout','5.4 × 4.5 m','This room is an original period interior. The privacy screen, sink, table, eye chart and scale are our choices. At 40:59 Lazar questions whether the nurse or the briefings came first. The tour permits either order.','CR26','B97'),
      ]},
    {id:'rooms',name:'Corridor and workrooms',stop:'lab',
      lead:'Accounts distinguish workbench demonstrations, visits to the craft and information in briefings. The rooms preserve that distinction.',
      fields:[
        item('Archive','Entry sequence','Desk and reader','The JFI description places a desk, a hand reader and a long corridor in sequence. Lazar recalled a hand outline, pins on glass and a light above at 2:01:07 in 2019. A 1972 evaluation establishes the period technology. It cannot confirm this site or Lazar’s account of bone measurement.','ENTRY','J19','ID72','HG','ID80'),
        {...item('Archive','Beyond the reader','Two lab entrances','At 1:26:32 Vendittelli describes double doors and a long corridor. In his account, two doors on the left lead to the same lab. The hangar entrance follows. On the right are a passage to the nurse, then briefing, an office, a washroom and a lunchroom. We estimated all the distances.','D24','CR26','S4TX'),view:'s4/reader@0,-1,1,hall'},
        item('Account','Corridor','Two greens','Lazar compared the dim passage to an old school. The film dialogue describes cinder blocks painted two greens. We used the darker paint below, a nominal 8 in course and a corridor about 40 m long beyond the reader. Its dimensions and signs are our choices.','T1','ENTRY','AA26','S4TX'),
        {...item('Account','Badge','Two blue stripes','At 46:53 in 1991 Lazar described light and dark blue stripes, a star punch and a dark blue reverse with a vertical magnetic strip. In 2026 he recalled his badge coming out of a slot. Turn over the exhibit pass in Walk.','G89','L91','CR26','GSP26'),view:'walk/corridor@reader'},
        item('Account','Propulsion bench','Two researchers','Lazar described working with a colleague he called Barry and experiencing a force near a dome. At 1:36:52 in 2026, he distinguished this object from the one in the craft. The bench layout is our design. No such effect has been established.','J19','K89','FP','J26'),
        item('Account','Lab details','Separate tables','Tape 5 places one cylindrical unit on a rear table. Tape 3 describes a golf ball deflecting above the dome and striking a suspended ceiling tile. The golf ball on the mat refers to that story.','T5','T3','T2'),
        item('Archive','Wall art','Lab humor','Andrews described posters that joked about the visitors. Lazar mentions a poster around 16:52 in 2026. The typography and composition here are original. The tools establish period and human scale.','A90','J26'),
        {...item('Account','Briefing room','121 folders','Tapes 1 and 5 specify 121. JFI rounds this to about 120. Lazar described thin, untitled navy folders made available in stages. The exhibit shows the full set together, with a page and redactions invented for the tour.','T1','T5','FP','J19','K89','CR26'),view:sceneTarget('briefing')},
      ]},
    {id:'film',name:'Inside the S4 reconstruction',stop:'lab',
      lead:'“It’s exactly what I saw. It’s perfect.” Bob Lazar, discussing S4: The Bob Lazar Story with director Luigi Vendittelli in 2026. His comments describe how closely the film matched his memory.',
      fields:[
        {...item('Account','Review in VR','Inside the set','Lazar rated the film 9.8 out of 10 after over three years of revisions. He corrected colors and positions in VR. Vendittelli recalls two headset reviews, first with the shutter closed, then open to daylight. The atlas is our interpretation.','FC1','VR26','CR26','BC26','D24'),view:sceneTarget('hangar')},
        {...item('Archive','The second exit','Lab to hangar','In the director’s account, Lazar saw a cabinet where he recalled a direct door to the bay. Lazar also mentions that connection at 1:05:52 in DEBRIEFED. In Walk, choose To hangar door at either bench, then Enter hangar.','LV26','CR26','GSP26','VFX'),view:sceneTarget('exit')},
        {...item('Archive','Work stations','Facing desks','Vendittelli recalls facing desks, off-white walls and equipment that looked new. He says Lazar corrected the desk positions, indicated the panel on the left and accepted an approximate sink.','LV26'),view:sceneTarget('desks')},
        {...item('Archive','Moving partition','A door in a door','Vendittelli says Lazar pointed out smaller doors within the large panels. He credits hangar consultants with the X bracing. Look back across the red lines for the pedestrian door set into the sliding leaf.','LV26','FILM','T2'),view:sceneTarget('partition')},
        {...item('Archive','Work stand','Where is 41?','At 47:38 in 1991, Lazar described equipment marked 41. Andrews places it on a yellow work stand. The public preview shows it on a wall. Switch to the evening view to look through the rails at the wall. Both markings could have existed.','FILM','A90','L91'),view:sceneTarget('stairs')},
        {...item('Archive','Cabin lighting','Two low tripods','Try the two lighting setups at one exposure. Vendittelli recalls eight upward-facing halogen lamps and extra lighting for some shots. The lamp power and surface reflectivity are our choices. Screen brightness cannot establish actual lighting.','LV26','J26','CR26'),view:sceneTarget('lamps')},
        {...item('Design','Light under the door','After dark','A narrow band of light falls across the ground in the public preview. We chose a partly raised shutter, shielded ceiling lamps and a cool exterior for the evening study. The geometry of the disc stays the same.','FILM','LV26'),view:sceneTarget('shutter')},
        {...item('Archive','Find in the film','114-minute cut','Open Film times to follow along with your copy. A public index puts the reader at about 20:03, the reversed flag at 42:45, the seats at 53:43 and the cylinders at 57:52. These times come from commentary and may vary by edition.','CUES','FILM','S4TX'),view:'s4/times'},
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
      lead:'Lazar described estimating the diameter using objects of known size. The kit, archive and film all draw on his account. No independently documented physical measurement is available.',
      fields:[
        item('Account','Working diameter','52 ft · 15.8496 m','Lazar gives this diameter at 2:08:11 in the 1997 broadcast. At 35:18 in 2019 he credits comparisons with objects of known size made with John Andrews. A 13-inch kit at 1:48 gives 624 inches, or 52 feet.','B97','J19','A90'),
        item('Archive','Alternate diameter','52 ft 9 in · 16.0782 m','The JFI archive gives a more precise figure. A later reprint shares that lineage. The difference is 9 inches, 0.2286 m or about 1.44% of our chosen diameter. The figures have not been averaged.','DP','SM','COMP'),
        {...item('Account','Forbes interview','52.8 ft · 16.09344 m','Lazar gives 52.8 ft across and 16 ft tall in April 2026. This is 52 ft 9.6 in. The film transcript gives 52 ft 9 in, indexed near 47:04. The difference is 0.6 in (15.24 mm). The figures could agree after rounding. The interview gives no measuring method.','FC2','CUES','S4TX','DP','J19'),view:'model/52.8ft'},
        item('Archive','Film model','Two readings','A transcript of Vendittelli’s interview gives 52.9 ft (16.124 m) while discussing software and 52½ ft (16.002 m) when discussing lighting. Decimal 52.9 differs from 52 ft 9 in. We cannot resolve the intent from the transcripts.','LV26','LV2'),
        item('Account','1991 presentation','40 ft · 12.192 m','At 40:50 the transcript names the Sport Model and gives this width, a full 12 feet less than the 2019 estimate. A separate published reconstruction highlights the same discrepancy. This is a change in the story, well beyond rounding.','L91','NOM','J19'),
        item('Account','Earlier estimate','30 to 40 ft','Lazar recalled revising 30 ft to about 50 ft in tape 2. In December 1989 he mentioned the mid-30s to 40 ft in a discussion about several vehicles. We use the later estimate specific to this disc.','G89','T2','J19'),
        item('Account','Nominal height','16 ft · 4.8768 m','Lazar gives 16 ft in 1991, 1997 and 2026. The film dialogue also gives 16 ft without specifying the endpoints. We apply this figure to the crown and use the director’s estimate for the tip.','L91','B97','DP','FC2','S4TX','D24'),
        item('Design','Including the tip','16 ft 6 in · 5.0292 m','At 30:11 in 2024 Vendittelli gives 16½ ft including the tip. At 32:01 he estimates a 6 ft rim. Our 7.9248 m radius, 1.872 m lip and 1.82 m middle deck are modeling choices.','D24','SK','ENG','BASE'),
      ]},
    {id:'skin',name:'Hull and opening',stop:'stairs',
      lead:'Seen from the floor, the disc rests on its underside. The smooth finish, crown and little flag are clues a visitor can check from several different angles.',
      fields:[
        item('Account','Finish','Metallic gray','Comparisons include stainless steel and aluminum. At 09:05 on DEBRIEFED Lazar describes a dark pewter color. He stresses a consistent sheen and rounded surfaces. The metal reflects its surroundings in this model. Its composition is unknown.','A90','L91','DP','J19','J26','CR26'),
        {...item('Design','Crown','6 dark panels','The film calls the band an insulation ring and the patches above it planar arrays. Lazar said the craft matched his memory but was unsure about an extra bump on the ring. We made it smooth and chose the panel count and spacing.','S4TX','CR26','G89','J19','J26','BASE'),view:filmLink('crown',ring.pose,false,undefined,ring.id).slice(1)},
        {...item('Account','Flag','7 × 3¾ in · reversed','Lazar describes a sticker just over a handspan across, left of the hatch. At 1:19:34 Vendittelli estimates 7 by 3½–4 in. We use the midpoint along the sloping skin. Position and curvature are inferred.','B97','D24','S4TX','J26','CR26'),view:'walk/stairs@flag,1.78,1.8'},
        {...item('Design','Opening','About 1.38 m wide','At 27:17 Vendittelli describes Lazar sliding a patio door against his body to estimate the gap. Lazar recalls crawling in past orange cords. We estimated the width and rounded the cut over the rim. No hinge design is known.','D24','G89','L91','DP','J26','CR26','LV26'),view:sceneTarget('boarding')},
        item('Design','Resting pose','Belly on floor','The reconstruction dispenses with landing legs. During the illustrative hover the cover and flag are omitted from the open-hatch model and the shell is closed. The flight attitude is a design decision.','L91','A90','DP','K13'),
      ]},
    {id:'bridge',name:'The middle deck',stop:'cabin',
      lead:'The cabin uses low edges and filleted transitions. Three radial groups surround the central dome. The work lights in this view belong to the visiting researchers.',
      fields:[
        item('Account','Room','Pewter, rounded','The 2019 account describes a uniform dark interior with continuous, softened junctions. In 2026 he described limited spill from portable lights and recalled extension cords. The number of recesses and the wiring paths here are inferred.','J19','J26','A90','B97','CR26'),
        item('Archive','Work lighting','Two low stands','Vendittelli describes two low yellow stands, each with four halogen lamps angled up. He puts one near the third seat and one behind the center amplifier. We estimated the precise positions, brightness and spill.','D24','J26','LV26','CR26'),
        item('Design','Headroom','About 2 m at center','Lazar, about 5 ft 10 in, recalled standing near the center. JFI gives 4 ft 6 in above the seats without a clear datum. The model rises to 1.996 m centrally and narrows at the walls. It prioritizes that recollection over a uniform ceiling.','J19','A90','BD','CR26'),
        item('Archive','Seat dimensions','18 × 18 in · 24 in back','JFI lists approximately 0.457 m to the pan, 0.457 m across and 0.610 m from floor to top of back. The modeled forms follow those nominal sizes with rounded edges. In 2026 Lazar questioned their function.','BD','K21','J26'),
        item('Design','Seat positions','120° intervals','Lazar described equal spacing. The engineering sketch pairs three seats with three blocks. Here their centers are about 0.99 m and 1.91 m respectively from the axis.','ENG','J19'),
        {...item('Account','Seat direction','Parallel','In 1997 Lazar said the seats all faced one way. JFI places an arch ahead of them. We use the recess to your right as you enter. Two views clear the tube and the third faces it, as in the 2026 discussion. The exact angle is unknown.','B97','WR','J26','AA26','FC2'),view:sceneTarget('seats')},
        item('Account','Controls','No conventional panel','At 42:33 in the 1991 tape Lazar calls the low forms control consoles and describes unusually small seats. JFI uses similar language. In 2019 he recalled no visible control panels or ordinary screens. The scene leaves the forms unmarked.','L91','DP','J19'),
      ]},
    {id:'structure',name:'Dome, tube and arch',stop:'reactor',
      lead:'The bench episode and the reported location of the device in the craft are distinct claims. The same object is shown in both contexts so that scale stays consistent.',
      fields:[
        item('Account','Base plate','18 in square · 0.457 m','On December 20 Lazar corrected his earlier use of “diameter” and described a square plate. We favor that direct correction over the later 24-inch square in JFI. The 2.5-inch thickness, 63.5 mm, comes from the archive.','K89','G89','BD','T5'),
        item('Design','Hemisphere','0.256 m across','JFI gives 16 inches, or 406 mm. Lazar compared it to half a basketball in 2019. We chose a 128 mm radius, using the comparison for scale rather than treating it as a precise measurement.','J19','BD'),
        item('Archive','Central tube','3 in · 76.2 mm','In the filmmaker’s account the tube flares over a dome set into the floor. We use his nominal diameter for the straight section. The curved contact and ceiling fillet are our interpretation of the drawings.','SK','ENG','DP','B97','LV26'),
        item('Account','Transparent arch','One of six recesses','Lazar described a wall that still felt solid. At 1:23:35 in DEBRIEFED he compares the view to a shower door. He could see people but could not identify them. We softened the view of the hangar through one of six arches. The layout and haze are estimates.','B97','J19','DP','AA26','CR26'),
        item('Archive','Arch thickness','About 2 in · 51 mm','Vendittelli recalls Lazar describing a hollow structure about two inches thick. We model the visible curves. The section does not attempt to show what might have been inside the wall.','LV26','SK'),
        {...item('Archive','Visible marks','Two descriptions','The film describes half the arch turning blue, with black symbols slowly tilting. JFI describes a blue strip on the right, slanted rows and a moving highlight. Compare both in the arch study. The symbols are original and carry no message.','S4TX','CUES','AA26','WR'),view:'s4/arch'},
      ]},
    {id:'lower',name:'Above and below',stop:'lower',
      lead:'The cutaway relates all three levels. The upper volume is intentionally empty. The low camera under the floor reaches beyond Lazar’s reported line of sight.',
      fields:[
        item('Archive','Floor opening','24 in · 0.610 m','JFI gives a two-foot opening. Lazar places it on the left as he enters, as does Vendittelli. At 2:10:36 in 1997 Lazar describes pushing at a notch to fold the thin cells sideways. The 22.3 mm cell sides are our choice.','A90','BD','J19','B97','D24','S4TX'),
        item('Account','Access','Torso through hatch','Lazar said he leaned through the opening to look below. We go farther into the space to show all three assemblies. At 2:12:17 in 1997 he said one amplifier had been removed. The cutaway compares the two states.','J19','A90','B97'),
        {...item('Archive','Cut edge','One block removed','In 2026 Lazar mentioned cutting out an amplifier. Vendittelli recalls a jagged edge. The inspection view illustrates a rough cut at one upper block. Which unit was removed, the appearance of its base and the state of the equipment underneath are uncertain.','J26','LV26','B97','T5'),view:'model/cutaway@-24,32,2.53~1997~block'},
        item('Account','Three cylinders','2 × 4 ft','Lazar estimated each cylinder at 0.61 m across and 1.22 m long. JFI gives the same diameter. The three units hang from short supports beneath the blocks. Their 5° tilt is an illustration.','T2','T5','B97','COMP','BD','ENG'),
        item('Account','Support','About 12 in · 305 mm','Lazar estimated a short pipe below the floor. Vendittelli puts about a foot of tube inside the cylinder. The model uses a 3 in (76 mm) tube there, following a film index near 57:52. Its movement is uncertain.','B97','LV26','CUES'),
        {...item('Account','Emitter body','Dark, hollow','In 1997 Lazar described exterior plates on a black cylinder. In 2026 he recalled copper-colored plates inside. Vendittelli revised his solid draft to show a hollow interior. The colors suggest appearance alone. Plate count and spacing are inferred.','B97','J26','LV26','CUES'),view:'model/exploded@-32,-26,5.4~bore'},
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
  {title:'What does 52 feet mean?',body:'The 1991 presentation gives 40 ft. Lazar estimated 52 ft across and 16 ft high in 1997. In 2019 he explained how he arrived at 52 ft. JFI adds 9 inches. The 2026 Forbes interview gives 52.8 ft, just 0.6 inches wider than JFI.',refs:['L91','B97','J19','DP','FC2']},
  {title:'Were all the doors the same?',body:'Lazar said the bays were alike in tape 2. The 2026 discussion suggests a wider end bay. We gave that bay a wider mouth and labeled its dimensions as design choices.',refs:['T2','FP','J26','BASE']},
  {title:'Which plate belongs under the dome?',body:'Lazar’s December 20, 1989 correction gives an 18-inch square. The archive uses a 24-inch square. We chose 18 inches and recorded the difference.',refs:['K89','G89','BD']},
  {title:'Were all three units present?',body:'Lazar described three assemblies. At 2:12:17 in 1997 he corrected himself and said one amplifier had been removed. Seconds later he described three emitters underneath. Our inspection view lifts one upper block out. Which unit was missing, and what stayed connected, remain unclear.',refs:['B97','J19','ENG']},
  {title:'When did the sound disappear?',body:'The 1989 report puts the cutoff at 20–30 feet. In 2019 Lazar said 5–10 feet or less. In the 2026 conversation with Michels he described a silent rise with a glow. The player compares all three readings.',refs:['K13','J19','AA26']},
] satisfies {title:string,body:string,refs:Key[]}[]
