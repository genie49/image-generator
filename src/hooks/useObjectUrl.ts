import { useEffect, useState } from 'react';

export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function useObjectUrls(blobs: Blob[] | null | undefined): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!blobs || blobs.length === 0) {
      setUrls([]);
      return;
    }
    const next = blobs.map((b) => URL.createObjectURL(b));
    setUrls(next);
    return () => {
      next.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [blobs]);
  return urls;
}
