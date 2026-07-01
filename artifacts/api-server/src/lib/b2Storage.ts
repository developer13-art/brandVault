import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Readable } from "stream";
import { randomUUID } from "crypto";
import { logger } from "./logger";

function getB2Client(): S3Client {
  const keyId = process.env.B2_KEY_ID;
  const appKey = process.env.B2_APPLICATION_KEY;
  const endpoint = process.env.B2_ENDPOINT;

  if (!keyId || !appKey || !endpoint) {
    throw new Error("B2 credentials not set. Set B2_KEY_ID, B2_APPLICATION_KEY, B2_ENDPOINT.");
  }

  return new S3Client({
    endpoint: `https://${endpoint}`,
    region: "us-east-005",
    credentials: { accessKeyId: keyId, secretAccessKey: appKey },
    forcePathStyle: true,
  });
}

function getBucket(): string {
  const bucket = process.env.B2_BUCKET_NAME;
  if (!bucket) throw new Error("B2_BUCKET_NAME not set");
  return bucket;
}

// Maps internal path like /objects/uploads/abc to B2 key: uploads/abc
export function objectPathToB2Key(objectPath: string): string {
  // objectPath is like /objects/uploads/abc or /objects/processed/abc.mp4
  const stripped = objectPath.startsWith("/objects/")
    ? objectPath.slice("/objects/".length)
    : objectPath.replace(/^\/+/, "");
  return stripped;
}

// Maps B2 key back to internal objectPath
export function b2KeyToObjectPath(key: string): string {
  return `/objects/${key}`;
}

export async function b2Upload(
  key: string,
  body: Buffer | Readable,
  contentType: string
): Promise<void> {
  const client = getB2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

export async function b2UploadFile(
  localPath: string,
  key: string,
  contentType: string
): Promise<void> {
  const { createReadStream } = await import("fs");
  const stream = createReadStream(localPath);
  await b2Upload(key, stream as unknown as Readable, contentType);
}

export async function b2Download(key: string): Promise<Readable> {
  const client = getB2Client();
  const resp = await client.send(
    new GetObjectCommand({ Bucket: getBucket(), Key: key })
  );
  if (!resp.Body) throw new Error(`No body for B2 key: ${key}`);
  return resp.Body as unknown as Readable;
}

export async function b2GetMetadata(key: string): Promise<{
  contentType: string;
  contentLength: number;
} | null> {
  try {
    const client = getB2Client();
    const resp = await client.send(
      new HeadObjectCommand({ Bucket: getBucket(), Key: key })
    );
    return {
      contentType: resp.ContentType ?? "application/octet-stream",
      contentLength: resp.ContentLength ?? 0,
    };
  } catch {
    return null;
  }
}

export async function b2PresignedPutUrl(
  key: string,
  contentType: string,
  ttlSec = 900
): Promise<string> {
  const client = getB2Client();
  return getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: getBucket(), Key: key, ContentType: contentType }),
    { expiresIn: ttlSec }
  );
}

export function generateUploadKey(filename: string): string {
  const ext = filename.includes(".") ? `.${filename.split(".").pop()}` : "";
  return `uploads/${randomUUID()}${ext}`;
}
