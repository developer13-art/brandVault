import { initializeApp, getApps, cert, type ServiceAccount } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { logger } from "./logger";

let dbInstance: ReturnType<typeof getDatabase> | null = null;

function getFirebaseDb() {
  if (dbInstance) return dbInstance;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const databaseURL = process.env.FIREBASE_DATABASE_URL;

  if (!projectId || !clientEmail || !privateKey || !databaseURL) {
    logger.warn("Firebase env vars not set — progress updates disabled");
    return null;
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey } as ServiceAccount),
      databaseURL,
    });
  }

  dbInstance = getDatabase();
  return dbInstance;
}

export async function setProgress(projectId: number, percent: number, stage: string) {
  try {
    const db = getFirebaseDb();
    if (!db) return;
    await db.ref(`progress/${projectId}`).set({ percent, stage, updatedAt: Date.now() });
  } catch (err) {
    logger.warn({ err }, "Firebase setProgress failed");
  }
}

export async function clearProgress(projectId: number) {
  try {
    const db = getFirebaseDb();
    if (!db) return;
    await db.ref(`progress/${projectId}`).remove();
  } catch (err) {
    logger.warn({ err }, "Firebase clearProgress failed");
  }
}
