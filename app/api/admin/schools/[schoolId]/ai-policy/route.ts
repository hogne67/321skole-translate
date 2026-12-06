import { handleSchoolAiPolicy, type SchoolAiPolicyContext } from "@/lib/schools/server/schoolAiPolicyRoute";

export const runtime = "nodejs";

export async function GET(req: Request, context: SchoolAiPolicyContext) {
  return handleSchoolAiPolicy(req, context, "platform");
}

export async function PATCH(req: Request, context: SchoolAiPolicyContext) {
  return handleSchoolAiPolicy(req, context, "platform");
}
