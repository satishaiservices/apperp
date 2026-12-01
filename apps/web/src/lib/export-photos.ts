import { refreshAccessToken, submissionPhotoUrl } from '@/lib/api-client';

export interface FetchedPhoto {
  bytes: ArrayBuffer;
  mime: string;
}

/** Max photo columns embedded per row in the Excel sheet (the ZIP always has all of them). */
export const XLSX_MAX_PHOTOS = 5;
/** Max photos per submission drawn in the PDF annex. */
export const PDF_MAX_PHOTOS = 8;

async function authedFetch(url: string): Promise<Response> {
  const build = (t: string | null): RequestInit => ({
    credentials: 'include',
    headers: t ? { Authorization: `Bearer ${t}` } : {},
  });
  let token = localStorage.getItem('vyhir_token');
  let res = await fetch(url, build(token));
  if (res.status === 401) {
    token = await refreshAccessToken();
    if (token) res = await fetch(url, build(token));
  }
  return res;
}

export async function fetchPhoto(submissionId: string, photoId: string): Promise<FetchedPhoto | null> {
  try {
    const res = await authedFetch(submissionPhotoUrl(submissionId, photoId));
    if (!res.ok) return null;
    return { bytes: await res.arrayBuffer(), mime: res.headers.get('content-type') || 'image/jpeg' };
  } catch {
    return null;
  }
}

/** Run async tasks with limited concurrency, preserving order. */
export async function pool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, i: number) => Promise<R>,
  onProgress?: (done: number, total: number) => void,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
      onProgress?.(++done, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** Downscale to a JPEG (keeps exports small). Returns bytes + pixel size. */
export async function toThumbnail(
  photo: FetchedPhoto,
  maxDim = 640,
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    const bmp = await createImageBitmap(new Blob([photo.bytes], { type: photo.mime }));
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
    if (!blob) return null;
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width: w, height: h };
  } catch {
    return null;
  }
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const refId = (s: any, idx: number) =>
  s.id ? `REP-${s.id.slice(0, 8).toUpperCase()}` : `REP-${88400 + idx}`;

export type Progress = (msg: string) => void;
