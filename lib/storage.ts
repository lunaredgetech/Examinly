import { S3Client, PutObjectCommand, ObjectCannedACL } from '@aws-sdk/client-s3'

interface UploadOptions {
  buffer: Buffer
  key: string
  contentType: string
  acl?: ObjectCannedACL
}

/**
 * Uploads a file to the configured storage provider (Cloudflare R2 or AWS S3).
 * Prioritizes Cloudflare R2 if configured.
 */
export async function uploadFile({ buffer, key, contentType, acl }: UploadOptions): Promise<string> {
  // 1. Check for Cloudflare R2 Configuration
  const r2AccountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID
  const r2AccessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID
  const r2SecretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  const r2BucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME
  const r2PublicDomain = process.env.CLOUDFLARE_R2_PUBLIC_URL

  if (r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2BucketName) {
    const client = new S3Client({
      region: 'auto',
      endpoint: `https://${r2AccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: r2AccessKeyId,
        secretAccessKey: r2SecretAccessKey,
      },
    })

    await client.send(new PutObjectCommand({
      Bucket: r2BucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      // R2 typically handles public access via bucket settings or custom domain, 
      // so explicit ACLs are often not needed or supported in the same way.
    }))

    if (r2PublicDomain) {
      const domain = r2PublicDomain.replace(/\/$/, '')
      // Ensure key doesn't start with / to avoid double slashes
      const cleanKey = key.startsWith('/') ? key.substring(1) : key
      return `${domain}/${cleanKey}`
    }
    
    // Fallback URL construction if no public domain is provided
    return `https://${r2AccountId}.r2.cloudflarestorage.com/${r2BucketName}/${key}`
  }

  // 2. Fallback to AWS S3 (Existing Logic)
  const bucket = process.env.S3_BUCKET_NAME || process.env.NEXT_PUBLIC_S3_BUCKET_NAME
  const region = process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION
  
  if (bucket && region) {
    const client = new S3Client({ region })
    
    await client.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: acl,
    }))

    const cdn = process.env.S3_PUBLIC_PREFIX || process.env.NEXT_PUBLIC_S3_PUBLIC_PREFIX
    if (cdn) {
      return `${cdn.replace(/\/+$/, '')}/${encodeURIComponent(key)}`
    }
    return `https://${bucket}.s3.${region}.amazonaws.com/${encodeURIComponent(key)}`
  }

  throw new Error('Storage configuration missing. Please configure R2 or S3.')
}
