export const detectVariables=(text:string)=>[...new Set(Array.from(text.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g),x=>x[1]))];
const defaults: Record<string,string> = { customer: 'حضرتك', issue: 'المشكلة' };
export function fillVariables(text:string,values:Record<string,string>){
  const missing = detectVariables(text).filter(key => !values[key]?.trim() && !defaults[key]);
  let result = text;
  for (const key of missing) {
    const token = `\\{${key}\\}`;
    // Drop the small clause containing an absent optional field instead of leaving
    // a blank number, unmatched punctuation, or a dangling placeholder in Arabic.
    result = result.replace(new RegExp(`(^|[،,؛.!؟\\n])[^،,؛.!؟\\n]{0,40}${token}[^،,؛.!؟\\n]{0,30}`, 'g'), '$1');
  }
  result = result.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(_,key:string)=>values[key]?.trim()||defaults[key]||'');
  return result.replace(/[ \t]{2,}/g,' ').replace(/\s+([،,؛.!؟])/g,'$1').replace(/([.!؟])\s*[،,؛]+/g,'$1 ').replace(/[،,؛]\s*([.!؟])/g,'$1').replace(/([،,؛])\s*[،,؛]+/g,'$1').replace(/ {2,}/g,' ').replace(/^[،,؛\s]+|[،,؛\s]+$/g,'').trim();
}
export function downloadText(filename:string,text:string,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function makeId(){return typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID():`custom-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
