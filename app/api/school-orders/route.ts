import {sendEmail} from "@/lib/email/resend";
import {handleSchoolEnquiry} from "@/lib/schoolEnquiryHandler";
export async function POST(request:Request){
 const to=process.env.SCHOOL_ORDER_TO||process.env.CONTACT_EMAIL||"post@321skole.no";
 return handleSchoolEnquiry(request,sendEmail,to);
}
