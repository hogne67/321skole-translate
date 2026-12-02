import type { NextRequest } from "next/server";
import { familyError, familyJson } from "@/lib/familyDevice.server";
import { readParentPersonalGoal } from "@/lib/familyPersonalGoal.server";

type Context = { params: Promise<{ spaceId: string }> };

export async function GET(req: NextRequest, { params }: Context) {
    try {
        return familyJson(await readParentPersonalGoal(req, (await params).spaceId));
    } catch (error) {
        return familyError(error);
    }
}
