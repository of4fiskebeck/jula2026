export const zeroCategories=()=>[0,0,0,0,0,0];
const valid=a=>Array.isArray(a)&&a.length===6&&a.every(x=>Number.isInteger(x)&&x>=0);
export function categoryCounts(p){return valid(p?.categoryRight)&&valid(p?.categoryWrong)?{right:[...p.categoryRight],wrong:[...p.categoryWrong]}:null}
export function countCategory(p,c,ok){const a=categoryCounts(p);if(!a)return {};a[ok?'right':'wrong'][c]++;return {categoryRight:a.right,categoryWrong:a.wrong}}
