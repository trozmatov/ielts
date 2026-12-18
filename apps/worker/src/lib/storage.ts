import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { workerEnv } from '../config/env.js';

let s3Client: S3Client | null = null;

export function isS3Configured(): boolean {
  return Boolean(
    workerEnv.S3_ENDPOINT &&
      workerEnv.S3_ACCESS_KEY_ID &&
      workerEnv.S3_SECRET_ACCESS_KEY &&
      workerEnv.S3_BUCKET
  );
}

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      endpoint: workerEnv.S3_ENDPOINT,
      region: workerEnv.S3_REGION,
      credentials: {
        accessKeyId: workerEnv.S3_ACCESS_KEY_ID!,
        secretAccessKey: workerEnv.S3_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    });
  }
  return s3Client;
}

export async function uploadAudioBuffer(
  key: string,
  buffer: Buffer,
  contentType = 'audio/wav'
): Promise<string> {
  if (isS3Configured()) {
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: workerEnv.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return key;
  }

  const targetPath = path.resolve(workerEnv.LOCAL_STORAGE_DIR, key);
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, buffer);
  return key;
}

export async function getSignedAudioUrl(
  key: string,
  expiresInSec = 3600
): Promise<string> {
  if (isS3Configured()) {
    const client = getS3Client();
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: workerEnv.S3_BUCKET,
        Key: key,
      }),
      { expiresIn: expiresInSec }
    );
  }

  return `/api/content/local-audio/${key}`;
}

export async function readAudioBuffer(key: string): Promise<Buffer> {
  if (isS3Configured()) {
    const client = getS3Client();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: workerEnv.S3_BUCKET,
        Key: key,
      })
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) throw new Error(`S3 dan audio o'qib bo'lmadi: ${key}`);
    return Buffer.from(bytes);
  }

  const targetPath = path.resolve(workerEnv.LOCAL_STORAGE_DIR, key);
  return readFile(targetPath);
}
