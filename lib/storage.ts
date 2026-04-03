import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  type ObjectCannedACL,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { pipeline } from 'stream/promises'
import { createWriteStream } from 'fs'
import { Readable } from 'stream'

interface UploadOptions {
  buffer: Buffer
  key: string
  contentType: string
  acl?: ObjectCannedACL
}

interface ObjectUploadOptions {
  body: Buffer | Readable
  key: string
  contentType: string
  acl?: ObjectCannedACL
}

export interface StorageUploadResult {
  provider: 'r2' | 's3'
  bucket: string
  key: string
  url: string
  uri: string
}

interface StorageClientConfig {
  provider: 'r2' | 's3'
  bucket: string
  client: S3Client
  publicBaseUrl?: string
}

function getStorageClientConfig(): StorageClientConfig {
  const r2AccountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID
  const r2AccessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const r2SecretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const r2BucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME
  const r2PublicDomain = process.env.CLOUDFLARE_R2_PUBLIC_URL

  if (r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2BucketName) {
    return {
      provider: 'r2',
      bucket: r2BucketName,
      publicBaseUrl: r2PublicDomain,
      client: new S3Client({
        region: 'auto',
        endpoint: `https://${r2AccountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: r2AccessKeyId,
          secretAccessKey: r2SecretAccessKey,
        },
      }),
    }
  }

  const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
  const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION

  if (bucket && region) {
    return {
      provider: 's3',
      bucket,
      publicBaseUrl: process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX,
      client: new S3Client({ region }),
    }
  }

  throw new Error('Storage configuration missing. Please configure R2 or S3.')
}

function normalizeStorageKey(key: string): string {
  return key.replace(/^\/+/, '')
}

function buildPublicUrl(baseUrl: string | undefined, provider: 'r2' | 's3', bucket: string, key: string): string {
  const normalizedKey = normalizeStorageKey(key)
  if (baseUrl) {
    return `${baseUrl.replace(/\/+$/, '')}/${normalizedKey}`
  }

  if (provider === 'r2') {
    const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID
    if (!accountId) {
      throw new Error('Cloudflare R2 account id is missing')
    }
    return `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${normalizedKey}`
  }

  const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
  if (!region) {
    throw new Error('AWS region is missing')
  }

  return `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(normalizedKey)}`
}

export function buildStorageUri(provider: 'r2' | 's3', bucket: string, key: string): string {
  return `${provider}://${bucket}/${normalizeStorageKey(key)}`
}

export async function uploadObject({ body, key, contentType, acl }: ObjectUploadOptions): Promise<StorageUploadResult> {
  const config = getStorageClientConfig()
  const normalizedKey = normalizeStorageKey(key)

  await config.client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: normalizedKey,
    Body: body,
    ContentType: contentType,
    ACL: config.provider === 's3' ? acl : undefined,
  }))

  return {
    provider: config.provider,
    bucket: config.bucket,
    key: normalizedKey,
    url: buildPublicUrl(config.publicBaseUrl, config.provider, config.bucket, normalizedKey),
    uri: buildStorageUri(config.provider, config.bucket, normalizedKey),
  }
}

/**
 * Uploads a file to the configured storage provider (Cloudflare R2 or AWS S3).
 * Prioritizes Cloudflare R2 if configured.
 */
export async function uploadFile({ buffer, key, contentType, acl }: UploadOptions): Promise<string> {
  const result = await uploadObject({ body: buffer, key, contentType, acl })
  return result.url
}

export async function deleteObject(key: string): Promise<void> {
  const config = getStorageClientConfig()
  await config.client.send(new DeleteObjectCommand({
    Bucket: config.bucket,
    Key: normalizeStorageKey(key),
  }))
}

export async function headObject(key: string): Promise<{ size: bigint; contentType?: string | undefined }> {
  const config = getStorageClientConfig()
  const result = await config.client.send(new HeadObjectCommand({
    Bucket: config.bucket,
    Key: normalizeStorageKey(key),
  }))

  return {
    size: BigInt(result.ContentLength ?? 0),
    contentType: result.ContentType,
  }
}

export async function downloadObjectToFile(key: string, filePath: string): Promise<void> {
  const config = getStorageClientConfig()
  const result = await config.client.send(new GetObjectCommand({
    Bucket: config.bucket,
    Key: normalizeStorageKey(key),
  }))

  if (!result.Body) {
    throw new Error('Storage object has no body')
  }

  const body = result.Body as Readable
  await pipeline(body, createWriteStream(filePath))
}

export async function getObjectDownloadUrl(
  key: string,
  options: { expiresIn?: number; fileName?: string } = {}
): Promise<string> {
  const config = getStorageClientConfig()
  const normalizedKey = normalizeStorageKey(key)
  const { expiresIn = 900, fileName } = options

  const command = new GetObjectCommand({
    Bucket: config.bucket,
    Key: normalizedKey,
    ResponseContentDisposition: fileName ? `attachment; filename="${fileName}"` : undefined,
  })

  return getSignedUrl(config.client as any, command as any, { expiresIn })
}
