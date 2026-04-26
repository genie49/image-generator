import { useEffect, useRef, useState } from 'react';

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
  const cache = useRef<Map<Blob, string>>(new Map());
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    const incoming = new Set(blobs ?? []);
    // Revoke URLs for blobs no longer present
    for (const [blob, url] of cache.current) {
      if (!incoming.has(blob)) {
        URL.revokeObjectURL(url);
        cache.current.delete(blob);
      }
    }
    // Create URLs for new blobs
    const next = (blobs ?? []).map((blob) => {
      let url = cache.current.get(blob);
      if (!url) {
        url = URL.createObjectURL(blob);
        cache.current.set(blob, url);
      }
      return url;
    });
    setUrls(next);
  }, [blobs]);

  // Revoke everything on unmount
  useEffect(() => {
    const map = cache.current;
    return () => {
      for (const url of map.values()) {
        URL.revokeObjectURL(url);
      }
      map.clear();
    };
  }, []);

  return urls;
}
