import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { badgesTable } from "@workspace/db";
import {
  ListBadgesResponse,
  CreateBadgeBody,
  DeleteBadgeParams,
} from "@workspace/api-zod";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

function requireUser(req: any, res: any): string | null {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }
  return userId as string;
}

router.get("/badges", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const badges = await db
    .select()
    .from(badgesTable)
    .where(eq(badgesTable.userId, userId))
    .orderBy(desc(badgesTable.createdAt));

  res.json(ListBadgesResponse.parse(badges));
});

router.post("/badges", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const parsed = CreateBadgeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [badge] = await db
    .insert(badgesTable)
    .values({ ...parsed.data, userId })
    .returning();

  res.status(201).json(badge);
});

router.delete("/badges/:id", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const params = DeleteBadgeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(badgesTable)
    .where(and(eq(badgesTable.id, params.data.id), eq(badgesTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Badge not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
