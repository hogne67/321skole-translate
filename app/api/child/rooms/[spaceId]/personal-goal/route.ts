import type { NextRequest } from "next/server";
import { familyError, familyJson } from "@/lib/familyDevice.server";
import { changeChildPersonalGoal, readChildPersonalGoal } from "@/lib/familyPersonalGoal.server";

type Context = { params: Promise<{ spaceId: string }> };

export async function GET(req: NextRequest, { params }: Context) {
    try {
        return familyJson(await readChildPersonalGoal(req, (await params).spaceId));
    } catch (error) {
        return familyError(error);
    }
}

export async function POST(req: NextRequest, { params }: Context) {
    try {
        const result = await changeChildPersonalGoal(req, (await params).spaceId);
        return familyJson(result, result.error ? 409 : 200);
    } catch (error) {
        return familyError(error);
    }
}
