export const detectVariables=(text:string)=>[...new Set(Array.from(text.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g),x=>x[1]))];
export function fillVariables(text:string,values:Record<string,string>){return text.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(_,key:string)=>values[key]?.trim()||`{${key}}`);}
export function downloadText(filename:string,text:string,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function makeId(){return typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID():`custom-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
