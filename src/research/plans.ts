import type { Stop } from '../route.ts'

/** Exhibit diagrams. Each page has its own scale and its own local frame.
 * The three epochs in the Groom Lake diagram are separate vignettes. */
export type Chapter = 'airfield' | 's4' | 'sport'
type Point = [number,number]
type Plan={name:string, caption:string, title:string, points:Partial<Record<Stop,Point>>}
export const chapters:Record<Chapter,Plan>={
  airfield:{name:'Groom Lake',title:'Flight line',caption:'Three periods shown together',
    points:{angel:[166,215],oxcart:[394,257],groom:[617,263],ramp:[567,353],coach:[473,525],rider:[502,465],driver:[523,403]}},
  s4:{name:'S-4',title:'Hangar & workrooms',caption:'Interpretive layout · distances compressed',
    points:{entry:[635,562],papoose:[64,228],court:[145,278],threshold:[239,303],hangar:[391,408],rim:[315,288],
      annex:[379,487],bays:[414,153],gallery:[515,255],corridor:[635,489],passage:[635,393],medical:[702,354],lab:[570,338],cylinder:[569,410],briefing:[699,219]}},
  sport:{name:'Sport Model',title:'Deck plan',caption:'Reconstruction · both levels shown',
    points:{stairs:[572,485],hatch:[519,404],cabin:[423,363],seat:[346,395],reactor:[338,269],lower:[273,346]}},
}
export const chapterIds=Object.keys(chapters) as Chapter[]
export const chapter=(id:Stop)=>chapterIds.find(c=>id in chapters[c].points)!

function repeat(n:number,f:(i:number)=>string){return Array.from({length:n},(_,i)=>f(i)).join('')}
function mirror(s:string){return s+'<g transform="scale(-1 1)">'+s+'</g>'}
function circle(x:number,y:number,r:number,style=''){
  return `<circle cx="${x}" cy="${y}" r="${r}" ${style}/>`
}
function label(x:number,y:number,t:string,align='middle',size=13){
  return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${align}" letter-spacing="1.4" fill="currentColor" stroke="none">${t}</text>`
}
function airfield(){
  const angel=`<g transform="translate(158 302) rotate(-24) scale(.72)">
    ${mirror(`<path d="M8 -46L163 -18L163 -8L10 -9L6 1Z M4 70L44 89V94L6 87Z"/>
      <path d="M9 -38L142 -15V-9M81 -20V-9M83 -21V-10" opacity=".6"/><ellipse cx="93" cy="-19" rx="2" ry="8"/>`)}
    <path d="M0 -108 Q8 -101 8 -73 L8 -54 L13 -51 L10 5 L5 51 L3 95 H-3 L-5 51 L-10 5 L-13 -51 L-8 -54 L-8 -73 Q-7 -103 0 -108Z"/>
    <path d="M-6 -73 Q0 -85 6 -73 L5 -62 H-5Z M0 47V106M-9 19H9M-8 -52H8" fill="currentColor" fill-opacity=".3"/>
  </g>`
  const a12=`<g transform="translate(378 201) rotate(16)">
    <path d="M0 -136 Q4 -116 10 -97 L20 -18 L66 55 L65 69 L40 69 L13 62 L4 83 H-4 L-13 62 L-40 69 L-65 69 L-66 55 L-20 -18 L-10 -97 Q-4 -116 0 -136Z"/>
    ${mirror(`<path d="M6 -94 L13 44 L5 70M15 43L54 51L65 47M19 -12L69 50L67 68"/>
      <path d="M27 -8L31 -34L36 -5Z"/>
      <path d="M23 -11 Q27 -14 39 -9 Q45 48 39 72 H25 Q18 37 23 -11Z"/>
      <path d="M21 17L44 18M22 48L42 47M23 63L40 60M25 -7L34 -5M33 15L29 66L33 77Z"/>
    `)}
    <path d="M0 -123 C-7 -93 -11 -26 -10 17 L0 92 L10 17 C11 -26 7 -93 0 -123Z"/>
    <ellipse cx="0" cy="-71" rx="4.2" ry="14" fill="currentColor" fill-opacity=".3"/>
  </g>`
  const seven=`<g transform="translate(619 359) rotate(20)">
    ${mirror(`<path d="M9 -37L104 33L104 43L10 13Z"/>
      <path d="M11 -26L99 35V41M12 0L79 34M8 73L39 92V101L8 94Z"/>
      <rect x="29" y="-22" width="10" height="41" rx="4"/>
      <path d="M28 -18H39M29 9H39"/>`)}
    <path d="M0 -112Q14 -109 14 -74V58Q12 86 2 109H-2Q-12 86 -14 58V-74Q-14 -109 0 -112Z"/>
    <path d="M-1 53L-2 91L0 108L2 91L1 53ZM-10 -91L0 -95L10 -91M-12 -72H12M-11 72H11"/>
  </g>`
  return `<g opacity=".5">
    <path d="M0 77L306 553M0 139L265 553M12 56L324 553M0 119L273 549M54 117L222 377" stroke-dasharray="8 7"/>
    <path d="M461 22L267 590M666 18L451 617M706 18L490 617" stroke-width="3"/>
    <path d="M483 22L283 590M646 18L437 617M690 18L476 617" stroke-dasharray="12 9"/>
    <g transform="rotate(16 378 201)">
      <path d="M272 312V65H483V312Z" stroke-width="3.5"/><path d="M285 311V65M471 311V65M378 11V450" stroke-dasharray="4 9"/>
      ${repeat(10,i=>`<path d="M268 ${76+24*i}h10M478 ${76+24*i}h10"/>`)}
    </g>
    <g transform="translate(522 405) rotate(20) scale(1.65)"><rect x="-11" y="-10" width="22" height="68" rx="2"/><path d="M-11 1H11M-11 50H11M-6 9V37H6V9Z"/></g>
    </g>
    <g fill="var(--plan-solid)" stroke-width="1.53">${angel}${a12}${seven}</g>
    <path d="M166 215L283 176 394 257 551 206 617 263 567 353 523 403 502 465 473 525" stroke-dasharray="5 7" opacity=".8"/>
    ${label(58,109,'1955', 'start',17)}${label(58,132,'U-2', 'start')}
    ${label(342,405,'1960s', 'start',17)}${label(342,426,'A-12','start')}
    ${label(687,133,'1980s','end',17)}${label(687,155,'737-200','end')}`
}

function contours(n:number){
  return repeat(n,i=>`<path d="M${181-i*21} -20 q${3-i*4} 55 ${-21-i*5} 104 t${-52-i*6} 74 q-40 33 -101 32 T-71 280 M${206-i*22} 631 q${7-i*6} -200 -39 -203 t-68 -31 T${-31} ${380-i*12}"/>`)
}

function hangar(){
  return `
    <g opacity=".35">${contours(13)}
      ${repeat(10,i=>`<path d="M${624+i*21} -35q${3+i*2} 132 80 152t155 154 M${579+i*17} 631q-2 -115 83 -131t170 -120"/>`)}
    </g>
    <path d="M42 280H290M66 264H290M83 296H291" opacity=".52" stroke-dasharray="12 8"/>
    <path d="M17 338H157Q190 338 196 366L215 586 M200 20L207 567" opacity=".54"/>
    <path d="M247 182H209V376H247Z M253 25H529V123H253Z M248 432H531V578H248Z" fill="url(#plan-dash)" opacity=".7"/>
    <path d="M248 432H531V578H248ZM248 29H532V126H248Z" stroke-width="2" opacity=".62"/>
    <g stroke-width="2.6">
      <path d="M613 46H658V204M658 224V344H678V313H739V397H677V364H658V539H645 M626 539H613V400M613 381V316M613 297V249M613 228V148M613 129V46"/>
      <path d="M614 287H533V438H613M658 175H737V261H658M614 439H626M645 439H658"/>
      <path d="M613 400Q594 400 594 381H613 M613 316Q594 316 594 297H613 M658 224Q678 224 678 204H658"/>
      <path d="M626 539h19v-19Q626 520 626 539 M626 439v-9m19 9v-9 M626 439Q635 439 635 430Q635 439 645 439" stroke-width="1.2"/>
      <path d="M552 359H595V372H552Z M546 302H568V320H546Z M554 425H590V434H554Z M682 244H720V235H682Z M720 328H732V383H720Z" stroke-width="1.35" opacity=".62"/>
      <path d="M636 53V275M658 70H720V166H658 M658 104H720M658 133H720" stroke-dasharray="5 7" opacity=".55"/>
    </g>
    <g fill="var(--plan-solid)">
      <path d="M249 181V126H534V432H248V376" stroke-width="5"/>
      <path d="M260 138H519V420H259V388M260 138V170" stroke-dasharray="8 6"/>
      <path d="M493 129V429M493 327H533M493 373H533M206 181H247V376H206Z" stroke-width="2"/>
      <path d="M212 180V375M219 180V375M240 180V375M388 440H434" opacity=".62"/>
      <path d="M249 433H325V431H249ZM453 433H533V431H453Z" stroke-width="7"/>
      ${repeat(7,i=>`<path d="M${260+42*i} 124v11M${260+42*i} 420v12" stroke-width="6"/>`)}
      ${repeat(10,i=>`<path d="M493 ${328+4.7*i}h39" opacity=".58"/>`)}
    </g>
    <g opacity=".62" stroke-width="1.2">
      <path d="M301 221V364H481V199H301V221Z M429 332V384H455V332Z" stroke-dasharray="6 6"/>
      ${repeat(9,i=>`<path d="M430 ${338+4*i}h24"/>`)}
      ${circle(363,522,60,'stroke-dasharray="6 6"')}
      ${circle(394,65,53,'stroke-dasharray="6 6"')}
    </g>
    <g transform="translate(391 279)" fill="var(--plan-solid)" stroke-width="2">
      ${circle(0,0,67.36)}${circle(0,0,34,'opacity=".75"')}${circle(0,0,25)}${circle(0,0,17)}
      <path d="M22 24L51 45L58 35L28 14" stroke-width="1.4"/>
      <path d="M-80 0H80M0 -79V83" stroke-dasharray="3 7" opacity=".75"/>
    </g>
    <path d="M64 228L145 278 239 303 315 288 315 350 391 408 379 487 M391 408L515 255V239H635V562 M635 390H569V306H635 M635 354H702 M635 214H699 M570 338V410" stroke-dasharray="4 6" stroke-width="2" opacity=".7"/>
    ${label(388,171,'HANGAR 01')}${label(129,330,'APRON')}${label(636,28,'WORKROOMS')}
    ${label(385,558,'ADJOINING BAY')}
    <path d="M248 116V88M533 116V88M248 99H340M442 99H533"/>
    ${label(390,103,'33.6 M')}`
}
function sport(){
  return `<g transform="translate(365 300)">
    <g opacity=".51">
      ${[61,111,123,140,222,244].map(r=>circle(0,0,r)).join('')}
      ${repeat(120,i=>`<path d="M0 -222v${i%10===0?-17:i%5===0?-11:-5}" transform="rotate(${i*3})"/>`)}
    </g>
    ${circle(0,0,204,'fill="var(--plan-solid)" stroke-width="2.75"')}${circle(0,0,200)}
    ${circle(0,0,111,'stroke-dasharray="4 7"')}${circle(0,0,94,'stroke-width="3"')}
    <path d="M-253 0H259M0 -255V250" stroke-dasharray="12 9" opacity=".46"/>
    <g transform="rotate(36)">
      ${repeat(6,i=>`<g transform="rotate(${i*60})">
        <path d="M82 47 H90L99 56L85 56Z M78 44L80 30 Q88 0 80 -30 L78 -44 Q104 0 78 44Z" fill="currentColor" fill-opacity=".14"/>
        <path d="M94 0H201M83 45L176 102" opacity=".32" stroke-dasharray="3 6"/>
      </g>`)}
      ${repeat(3,i=>`<g transform="rotate(${i*120+180})" stroke-width="1.5">
        ${circle(50,0,17,'stroke-dasharray="3 4" opacity=".63"')}
        <rect x="42" y="-7" width="16" height="14" rx="2"/>
        <path transform="rotate(${60-(i*120+180)} 28 0)" d="M23 -7V7Q26 10 34 8V-8Q26 -10 23 -7Z M31 8V-8"/>
      </g>`)}
      <path d="M86 -18H204V18H86Z" fill="var(--plan-solid)" stroke-width="2"/>
      ${repeat(9,i=>`<path d="M${117+9*i} -18V18" opacity=".51"/>`)}
      <g transform="translate(-43 34)">${circle(0,0,9,'fill="url(#plan-dash)"')}${circle(0,0,11)}</g>
      <rect x="-6" y="-6" width="12" height="12"/>
      ${circle(0,0,3.5,'fill="currentColor"')}
    </g>
    <path d="M207 185L154 104L58 31L-19 63L-27 -63L-92 14" stroke-width="2" stroke-dasharray="5 6"/>
  </g>
  <path d="M161 332V556M569 332V465M161 546H318M413 546H569M569 544V554"/>
  ${label(365,551,'52 FT')}
  <path d="M101 147H166L221 201M495 208L570 156H670 M479 349L597 349L622 317"/>
  ${label(101,133,'HULL','start')}${label(670,142,'MAIN DECK','end')}${label(664,302,'PASSAGE','end')}`
}
export function diagram(id:Chapter,print=false){
  const stroke=print?'#325464':'#a0bac6'
  const fill=print?'#eef1ef':'#1d303a'
  return `<svg viewBox="0 0 760 606" xmlns="http://www.w3.org/2000/svg" font-family="IBM,monospace" aria-label="${chapters[id].title} schematic" role="img"
    fill="none" color="${stroke}" style="--plan-solid:${fill}" stroke="${stroke}" stroke-width="1.22" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <pattern id="plan-dash" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 7L7 0M6 8L8 6" opacity=".5"/></pattern>
    </defs>
    ${id==='s4'?hangar():id==='sport'?sport():airfield()}
  </svg>`
}
