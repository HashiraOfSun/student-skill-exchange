import {discover} from './match.ts'
export const student = (id:string,offers:string[],wants:string[]) => ({id,active:true,offers,wants})
export const a = student('A',['python'],['english'])
export const b = student('B',['english'],['python'])
export const c = student('C',['english'],['statistics'])
if (import.meta.main) {
  for (const peers of [[a,b,c],[a,c]]) console.log(JSON.stringify(discover(a,peers,'english'),null,2))
}
