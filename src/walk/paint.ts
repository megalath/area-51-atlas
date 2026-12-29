import type { Paint } from './codec'

// Per-material shader functions. Ordinary equipment, enamel and metal use zero.
export function treatment({name,slot}:Paint) {
  if(slot!==undefined)return 5
  if(name.startsWith('Scuffed stripe')||name==='Red floor line')return 2
  const codes:Record<string,number>={
    'Worn epoxy':1,'Workshop slab':1,'Unpolished silver':3,'Cast pewter':4,'Polished pewter':4,'Darkened pewter':4,
    'Black panels':6,'Arch · inactive':7,'Honeycomb':8,'Worn speckled linoleum':10,
    'Worn doorstep':15,'Verge gravel':14,'Shuttered concrete':15,'Stonework':9,'Tuff outcrop':9,'Shadowed outcrop':9,'Hardpan':14,'Tracks':14,'Scree':14,'Apron':15,
    'Dusty road':16,'Flatland':16,'Alkali flat':17,'Blowing sand':17,'Runway':18,'Ramp slabs':18,'Blacktop':18,
    'Pewter finish':11,'Damaged finish':11, 'Waveguide':4,'Dark ring':6,
    'Emitter plates':19,'Emitter liner':19,'Copper-colored insets':19,
    'Canton':12,'Stripe':12,'Off-white':12,'Bench top':13,'Mat':13,
  }
  return codes[name]||0
}
