import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { loadEnv } from '../../config/env.js';

export const PRODUCT_IMAGES = 'product-images';
export const INVOICE_PDFS = 'invoice-pdfs';

// Supabase Storage through its S3 API: the API presigns, browsers upload directly, and public buckets serve the files.
@Injectable()
export class StorageService {
  private readonly env = loadEnv();
  private readonly s3 = new S3Client({
    endpoint: `${this.env.SUPABASE_URL}/storage/v1/s3`,
    region: this.env.STORAGE_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: this.env.STORAGE_ACCESS_KEY_ID, secretAccessKey: this.env.STORAGE_SECRET_ACCESS_KEY },
  });

  uploadUrl(bucket: string, key: string, contentType: string) {
    return getSignedUrl(this.s3, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }), { expiresIn: 600 });
  }

  // Private files open through a link that expires, never a public URL.
  downloadUrl(bucket: string, key: string) {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 300 });
  }

  exists(bucket: string, key: string) {
    return this.s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).then(
      () => true,
      () => false,
    );
  }

  async remove(bucket: string, key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })).catch(() => undefined);
  }

  publicUrl(bucket: string, key: string) {
    return `${this.env.SUPABASE_URL}/storage/v1/object/public/${bucket}/${key}`;
  }
}
