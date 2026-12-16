/**
 * EagleForge — archive unpacking (fflate, MIT). ZIP/GZ are re-routed: inner
 * files re-enter the drop pipeline with the same detection. Hard caps keep a
 * malicious or accidental archive from wedging the tab.
 */
import { SIZE_CAPS } from './detect';

function tooBig(bytes: number, what: string): Error {
  return Object.assign(new Error(`${what} too large — cap ${Math.round(SIZE_CAPS.archiveBytes / 1048576)} MB`), { code: 'E_TOO_BIG' });
}

export async function filesFromZip(file: Blob): Promise<File[]> {
  const fflate = await import('fflate');
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.length > SIZE_CAPS.archiveBytes) throw tooBig(buf.length, 'archive');
  const entries = fflate.unzipSync(buf);
  const out: File[] = [];
  for (const [name, data] of Object.entries(entries)) {
    if (name.endsWith('/')) continue;
    if (out.length >= SIZE_CAPS.zipEntries) break;
    out.push(new File([data as BlobPart], name.split('/').pop() || name, { lastModified: 0 }));
  }
  return out;
}

export async function fileFromGz(file: Blob, name: string): Promise<File> {
  const fflate = await import('fflate');
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.length > SIZE_CAPS.archiveBytes) throw tooBig(buf.length, 'archive');
  const out = fflate.gunzipSync(buf);
  return new File([out as BlobPart], name.replace(/\.gz$/i, '') || 'unpacked', { lastModified: 0 });
}
