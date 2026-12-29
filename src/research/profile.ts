import {baseline, ratio, diameter, length} from '../diameters.ts'
import curves from '../profile.json' with {type:'json'}
import type { Mode } from "../studio/index.ts"

/** Alongside the 3D view, an orthographic projection uses the same profile. */
export function profile(mode:Mode,metric=false,plain=false,selection:number=baseline){
  const spread=mode==='Exploded'?1:0
  const filled=mode==='Exterior'
  const factor=ratio(filled?selection:baseline)
  const rim=792.48*factor
  const hue=plain?'#16262c':'#eff6ff'
  const dim=plain?'#a54314':'#ff935e'
  const side=(arr:number[][],k=1)=>arr.map(([x,y])=>[+(k*x*100).toFixed(2),-(y*100).toFixed(2)])
  const top=[...side(curves.top,-1).reverse(),...side(curves.top)]
  const base=[...side(curves.belly).reverse(),...side(curves.belly,-1)]
  const line=(p:number[][])=>p.map(([x,y])=>x+' '+y).join('L')
  const steel=plain?'#becbd0':'url(#steel)'
  const ink=plain?'#1f333d':'#9cb9c9'
  return `<svg viewBox="-936 ${-608-spread*265} 1872 ${732+spread*463}" role="img" aria-label="Sport Model, ${mode.toLowerCase()} view">
    <defs><linearGradient id="steel" x1="0%" y1="0%" x2="100%" y2="14%">
      <stop stop-color="#2f404a"/><stop offset=".16" stop-color="#bbced7"/><stop offset=".36" stop-color="#5b707c"/><stop offset=".64" stop-color="#adbfc5"/><stop offset=".91" stop-color="#4a5861"/><stop offset="1" stop-color="#163443"/>
    </linearGradient></defs>
    <g fill="none" stroke="${ink}" stroke-width="2">
      <path d="M-825 -187H825 M0 -570V33" stroke-opacity=".54" stroke-dasharray="11 8"/>
      <g transform="translate(0 ${-247*spread}) scale(${factor} 1)">
        <path d="M${line(top)}${filled?'L'+line(base)+'Z':''}" stroke="${hue}" stroke-width="4" fill="${filled?steel:'none'}"/>
        <path d="M-8 -487L-2 -526H2L8 -487M-277 -400H277" stroke-width="7"/>
        ${[-176,-33,176].map((x,i)=>`<path d="M${x-24} -458h48l${(i-1)*12} 38h-48z" stroke-width="4" fill="#132229"/>`).join('')}
      </g>
      ${!filled?`
        <path d="M${line(base)}" stroke="${hue}" stroke-width="4" transform="translate(0 ${spread*172})"/>
        <g fill="${steel}" stroke-width="3">
          <path d="M-368 -182V-260Q-368 -343 -296 -346Q0 -418 296 -346Q368 -343 368 -260V-182Q375 -335 289 -339Q0 -411 -289 -339Q-375 -335 -368 -182Z" transform="translate(0 ${-spread*170})"/>
          <path d="M-351 -182H351V-171H-351Z"/>
          <g transform="translate(0 ${-spread*52})">
            <path d="M-22.86 -182H22.86V-188H13A13 13 0 0 0 -13 -188H-22.86Z M-11 -197Q-3.81 -201 -3.81 -217V-342Q-4 -379 -20 -382H20Q4 -379 3.81 -342V-217Q4 -201 11 -197Z" stroke="${dim}"/>
            ${[-85.5,85.5].map(x=>`<path transform="translate(${x})" d="M-20 -182Q-9 -192 -17 -211Q-27 -242 -21 -243Q-15 -243 -13 -230Q-11 -227 17 -228Q23 -225 15 -215Q6 -193 20 -182Z"/>`).join('')}
            ${[-165.4,165.4].map(x=>`<rect x="${x-26}" y="-209" width="52" height="27" rx="7"/>`).join('')}
          </g>
          ${[-165.4,165.4].map((x,i)=>`<g transform="translate(${x} ${spread*87})">
            <path d="M-16 -171Q-6 -168 -6 -148H6Q6 -168 16 -171Z"/>
            <g transform="rotate(${i?-4.3:4.3} 0 -148)">
              <rect x="-30.48" y="-148" width="60.96" height="121.92" rx="5" fill="#252f34"/>
              <path d="M-27 -140H27M-27 -30H27M-15 -140V-30M0 -140V-30M15 -140V-30" fill="none" stroke="#74818b" stroke-width="1.8"/>
            </g></g>`).join('')}
        </g>
      `:''}
      ${!spread?`<path d="M-${rim} -169V67M${rim} -169V67M-${rim} 53H${rim}M0 -488H872M0 0H872M852 -488V0" stroke="${dim}" stroke-width="2.5"/>
      <g fill="${dim}" stroke="none" font-family="IBM,monospace" font-size="35" text-anchor="middle">
        <text x="0" y="101">${diameter(filled?selection:baseline,metric)}</text><text transform="translate(905 -244) rotate(-90)">${length(16,metric)}</text>
      </g>`:''}
    </g>
  </svg>`
}
