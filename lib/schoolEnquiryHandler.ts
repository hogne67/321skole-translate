import {parseSchoolEnquiry,schoolEnquiryEmail} from "./schoolEnquiry";
type Sender=(mail:{to:string;subject:string;html:string})=>Promise<{ok:true}|{ok:false;reason:string}>;
export async function handleSchoolEnquiry(request:Request,send:Sender,to:string){
 let body:unknown;try{body=await request.json();}catch{return Response.json({ok:false,error:"invalid_json"},{status:400});}
 const input=parseSchoolEnquiry(body);if(!input)return Response.json({ok:false,error:"invalid_enquiry"},{status:400});
 try{const result=await send({to,...schoolEnquiryEmail(input)});if(!result.ok)return Response.json({ok:false,error:result.reason},{status:result.reason==="email_not_configured"?503:502});return Response.json({ok:true});}
 catch{return Response.json({ok:false,error:"send_failed"},{status:502});}
}
