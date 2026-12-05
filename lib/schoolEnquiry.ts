export type SchoolEnquiry={school:string;contactName:string;email:string;comment:string};
const limits={school:160,contactName:120,email:254,comment:1000} as const;
export function parseSchoolEnquiry(value:unknown):SchoolEnquiry|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const source=value as Record<string,unknown>,result={} as SchoolEnquiry;
 for(const key of Object.keys(limits) as (keyof SchoolEnquiry)[]){const raw=source[key];if(raw!==undefined&&typeof raw!=="string")return null;const text=typeof raw==="string"?raw.trim():"";if(text.length>limits[key])return null;result[key]=text;}
 if(!result.school||!result.contactName||!result.email||/[\r\n]/.test(result.email)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(result.email))return null;
 return result;
}
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
export function schoolEnquiryEmail(input:SchoolEnquiry){
 const row=(label:string,value:string)=>`<tr><th style="text-align:left;padding:6px 12px 6px 0">${label}</th><td>${escape(value)}</td></tr>`;
 return {subject:`Skolehenvendelse: ${input.school.replace(/[\r\n]/g," ")}`,html:`<div style="font-family:Arial,sans-serif;line-height:1.5"><h1>Ny henvendelse fra skole</h1><p>Uforpliktende første henvendelse.</p><table>${row("Skole / virksomhet",input.school)}${row("Kontaktperson",input.contactName)}${row("E-post",input.email)}</table><h2>Melding</h2><p style="white-space:pre-wrap">${escape(input.comment||"Ingen melding")}</p></div>`};
}
