import { exploreRoomRequest } from "@/lib/explore/room.server";

export const runtime = "nodejs";

type Context = { params: Promise<{ spaceId: string }> };

async function handle(req: Request, { params }: Context) {
  return exploreRoomRequest(req, (await params).spaceId);
}

export { handle as GET, handle as POST };
