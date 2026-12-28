/** Widths are alternative claims, never measurements of an actual device.
 * Only the exterior comparison stretches in plan. All cutaways use the tour scale.
 */
export const widths = [
  {feet:40, source:'1991 tape'},
  {feet:52, source:'2019 interview'},
  {feet:52.75, source:'JFI archive'},
] as const
export const baseline=1
export const ratio=(index:number)=>widths[index].feet/widths[baseline].feet
export const length=(feet:number, metric:boolean)=>metric
  ? (feet*.3048).toFixed(2)+' m'
  : Math.floor(feet)+' ft'+(feet%1===0?'':' '+Math.round((feet%1)*12)+' in')
export const diameter=(index:number,metric:boolean)=>length(widths[index].feet,metric)
