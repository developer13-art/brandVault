import { pgTable, text, serial, timestamp, integer, real, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const projectStatusEnum = pgEnum("project_status", ["draft", "processing", "completed", "failed"]);
export const overlayPositionEnum = pgEnum("overlay_position", ["top-left", "top-right", "bottom-left", "bottom-right", "center"]);

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  status: projectStatusEnum("status").notNull().default("draft"),
  videoPath: text("video_path"),
  badgePath: text("badge_path"),
  outputPath: text("output_path"),
  overlayPosition: overlayPositionEnum("overlay_position").notNull().default("bottom-right"),
  overlaySize: integer("overlay_size").notNull().default(20),
  overlayOpacity: real("overlay_opacity").notNull().default(1.0),
  badgeId: integer("badge_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
