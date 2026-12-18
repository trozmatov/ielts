import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';

let s3Client: S3Client | null = null;

export function isS3Configured(): boolean {
  return Boolean(
    env.S3_ENDPOINT &&
      env.S3_ACCESS_KEY_ID &&
      env.S3_SECRET_ACCESS_KEY &&
      env.S3_BUCKET
  );
}

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID!,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    });
  }
  return s3Client;
}

export async function getSignedAudioUrl(
  key: string,
  expiresInSec = 3600
): Promise<string> {
  if (isS3Configured()) {
    return getSignedUrl(
      getS3Client(),
      new GetObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      }),
      { expiresIn: expiresInSec }
    );
  }

  return `/api/content/local-audio/${key}`;
}

export async function uploadAudioBuffer(
  key: string,
  buffer: Buffer,
  contentType = 'audio/webm'
): Promise<string> {
  if (isS3Configured()) {
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return key;
  }

  const targetPath = path.resolve(env.LOCAL_STORAGE_DIR, key);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, buffer);
  return key;
}

export function resolveLocalAudioPath(folder: string, file: string): string | null {
  const safeFolder = path.basename(folder);
  const safeFile = path.basename(file);
  if (!['listening', 'vocab', 'speaking'].includes(safeFolder)) return null;
  if (!safeFile.endsWith('.wav') && !safeFile.endsWith('.webm') && !safeFile.endsWith('.mp3')) {
    return null;
  }
  return path.resolve(env.LOCAL_STORAGE_DIR, safeFolder, safeFile);
}
