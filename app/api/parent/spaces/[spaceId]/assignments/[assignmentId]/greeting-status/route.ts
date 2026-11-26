import type { NextRequest } from "next/server";
import { familyError, familyJson } from "@/lib/familyDevice.server";
import { readParentGreetingStatus } from "@/lib/familyWork.server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ spaceId: string; assignmentId: string }> }) {
    try {
        const { spaceId, assignmentId } = await params;
        return familyJson(await readParentGreetingStatus(req, spaceId, assignmentId));
    } catch (error) {
        return familyError(error);
    }
}
