import { useState } from 'react';
import { Upload } from 'lucide-react';
import { signUpload } from '../../api/vendor';

export function UploadButton({
  bucket,
  onUploaded,
  label = 'Upload image',
}: {
  bucket: 'product-images' | 'store-assets' | 'vendor-documents';
  onUploaded: (publicUrl: string) => void;
  label?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Max file size 5MB');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const res = await signUpload(bucket, file.name);
      const { upload_url, public_url } = res.data;

      const put = await fetch(upload_url, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
      });

      if (!put.ok) {
        throw new Error(`Upload failed (${put.status})`);
      }

      onUploaded(public_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div>
      <label className="inline-flex items-center gap-2 text-sm border border-border px-3 py-1.5 rounded-md cursor-pointer hover:bg-muted">
        <Upload size={14} />
        {uploading ? 'Uploading...' : label}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
          disabled={uploading}
        />
      </label>
      {error && <div className="text-xs text-destructive mt-1">{error}</div>}
    </div>
  );
}