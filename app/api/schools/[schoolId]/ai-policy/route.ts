import { handleSchoolAiPolicy, type SchoolAiPolicyContext } from "@/lib/schools/server/schoolAiPolicyRoute";

export const runtime = "nodejs";

export async function GET(req: Request, context: SchoolAiPolicyContext) {
  return handleSchoolAiPolicy(req, context, "school");
}

export async function PATCH(req: Request, context: SchoolAiPolicyContext) {
  return handleSchoolAiPolicy(req, context, "school");
}
