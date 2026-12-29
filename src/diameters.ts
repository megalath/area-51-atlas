/** Widths are alternative claims, never measurements of an actual device.
 * Only the exterior comparison stretches in plan. All cutaways use the tour scale.
 */
export const widths = [
  {feet:40, source:'1991 tape', short:'1991'},
  {feet:52, source:'2019 interview', short:'2019'},
  {feet:52.75, source:'JFI archive', short:'JFI'},
  {feet:52.8, source:'2026 Forbes', short:'2026'},
] as const
export const baseline=1
export const ratio=(index:number)=>widths[index].feet/widths[baseline].feet
export const length=(feet:number, metric:boolean)=>metric
  ? (feet*.3048).toFixed(2)+' m'
  : Number.isInteger(feet)||!Number.isInteger(feet*12)
    ? feet+' ft'
    : Math.floor(feet)+' ft '+(feet%1)*12+' in'
export const diameter=(index:number,metric:boolean)=>length(widths[index].feet,metric)
