import { b2Upload, b2Download, b2UploadFile, objectPathToB2Key, b2KeyToObjectPath } from "./b2Storage";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { projectsTable, badgesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { setProgress, clearProgress } from "./firebase";

async function downloadB2ToFile(objectPath: string, destPath: string): Promise<void> {
  const key = objectPathToB2Key(objectPath);
  const stream = await b2Download(key);
  await new Promise<void>((resolve, reject) => {
    const writer = fs.createWriteStream(destPath);
    stream.pipe(writer);
    writer.on("finish", resolve);
    writer.on("error", reject);
    stream.on("error", reject);
  });
}

function getOverlayXY(position: string): { x: string; y: string } {
  const m = "0.03";
  switch (position) {
    case "top-left":    return { x: `W*${m}`, y: `H*${m}` };
    case "top-right":   return { x: `W*(1-${m})-overlay_w`, y: `H*${m}` };
    case "bottom-left": return { x: `W*${m}`, y: `H*(1-${m})-overlay_h` };
    case "center":      return { x: `(W-overlay_w)/2`, y: `(H-overlay_h)/2` };
    case "bottom-right":
    default:            return { x: `W*(1-${m})-overlay_w`, y: `H*(1-${m})-overlay_h` };
  }
}

async function getVideoWidth(videoPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) return reject(err);
      const vs = metadata.streams.find((s) => s.codec_type === "video");
      if (!vs || !vs.width) return reject(new Error("No video stream found"));
      resolve(vs.width);
    });
  });
}

async function runFfmpeg(
  inputVideo: string,
  inputBadge: string,
  output: string,
  badgeWidthPx: number,
  opacity: number,
  position: string,
  projectId: number
): Promise<void> {
  const { x, y } = getOverlayXY(position);
  const filterComplex = [
    `[1:v]scale=${badgeWidthPx}:-1,format=rgba,colorchannelmixer=aa=${opacity}[badge]`,
    `[0:v][badge]overlay=${x}:${y}`,
  ].join(";");

  await setProgress(projectId, 0, "encoding");

  return new Promise((resolve, reject) => {
    ffmpeg(inputVideo)
      .input(inputBadge)
      .complexFilter(filterComplex)
      .outputOptions(["-c:v libx264", "-preset fast", "-crf 23", "-c:a copy", "-movflags +faststart"])
      .output(output)
      .on("progress", (info) => {
        const percent = Math.min(99, Math.round(info.percent ?? 0));
        setProgress(projectId, percent, "encoding");
      })
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .run();
  });
}

export async function processVideoWithBadge(projectId: number): Promise<void> {
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) throw new Error(`Project ${projectId} not found`);

  const tmpDir = path.join("/tmp", `brandvault-${randomUUID()}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  const inputVideoPath = path.join(tmpDir, "input_video");
  const inputBadgePath = path.join(tmpDir, "badge.png");
  const outputVideoPath = path.join(tmpDir, "output.mp4");

  try {
    if (!project.videoPath) throw new Error("Project has no video uploaded");

    await setProgress(projectId, 0, "downloading");

    let badgeObjectPath = project.badgePath;
    if (!badgeObjectPath && project.badgeId) {
      const [badge] = await db.select().from(badgesTable).where(eq(badgesTable.id, project.badgeId));
      if (badge) badgeObjectPath = badge.imagePath;
    }
    if (!badgeObjectPath) throw new Error("Project has no badge configured");

    await downloadB2ToFile(project.videoPath, inputVideoPath);
    await downloadB2ToFile(badgeObjectPath, inputBadgePath);

    await setProgress(projectId, 5, "encoding");

    const videoWidth = await getVideoWidth(inputVideoPath);
    const badgeWidthPx = Math.round(videoWidth * (project.overlaySize / 100));
    const opacity = Math.min(1, Math.max(0, project.overlayOpacity));

    await runFfmpeg(inputVideoPath, inputBadgePath, outputVideoPath, badgeWidthPx, opacity, project.overlayPosition, projectId);

    await setProgress(projectId, 99, "uploading");

    const outputKey = `processed/${projectId}-${randomUUID()}.mp4`;
    await b2UploadFile(outputVideoPath, outputKey, "video/mp4");
    const normalizedOutputPath = b2KeyToObjectPath(outputKey);

    await db.update(projectsTable)
      .set({ status: "completed", outputPath: normalizedOutputPath })
      .where(eq(projectsTable.id, projectId));

    await setProgress(projectId, 100, "done");
    setTimeout(() => clearProgress(projectId), 5000);
  } catch (err) {
    await db.update(projectsTable).set({ status: "failed" }).where(eq(projectsTable.id, projectId));
    await clearProgress(projectId);
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
