import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db } from "@workspace/db";
import { projectsTable, badgesTable } from "@workspace/db";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [projects, badges] = await Promise.all([
    db.select().from(projectsTable).where(eq(projectsTable.userId, userId as string)),
    db.select().from(badgesTable).where(eq(badgesTable.userId, userId as string)),
  ]);

  const recentProjects = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.userId, userId as string))
    .orderBy(desc(projectsTable.updatedAt))
    .limit(5);

  const summary = {
    totalProjects: projects.length,
    completedProjects: projects.filter((p) => p.status === "completed").length,
    processingProjects: projects.filter((p) => p.status === "processing").length,
    draftProjects: projects.filter((p) => p.status === "draft").length,
    totalBadges: badges.length,
    recentProjects,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

export default router;
