import type { NextRequest } from "next/server";
import { familyError, familyJson } from "@/lib/familyDevice.server";
import { parentJointGoal } from "@/lib/familyJointGoal.server";

type Context = { params: Promise<{ spaceId: string }> };

async function handle(req: NextRequest, { params }: Context) {
    try {
        const result = await parentJointGoal(req, (await params).spaceId);
        return familyJson(result, "error" in result ? 409 : 200);
    } catch (error) {
        return familyError(error);
    }
}

export { handle as GET, handle as POST };
