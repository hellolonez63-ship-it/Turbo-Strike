import { driveListFiles } from './googleDriveBalls';

export interface DriveAudioTrack {
  id: string;
  name: string;
  title: string;
  mimeType: string;
}

const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg|opus|flac|aac|webm)$/i;

export async function listDriveAudioTracks(accessToken: string): Promise<DriveAudioTrack[]> {
  const query =
    "(mimeType contains 'audio/' or name contains '.mp3' or name contains '.m4a' or name contains '.wav' or name contains '.ogg' or name contains '.flac' or name contains '.aac') and trashed = false";

  const res = await driveListFiles(accessToken, query, 200);
  const tracks: DriveAudioTrack[] = [];
  const seen = new Set<string>();

  for (const f of res.files) {
    if (seen.has(f.id)) continue;
    if (!f.mimeType.startsWith('audio/') && !AUDIO_EXT_RE.test(f.name)) continue;
    seen.add(f.id);
    tracks.push({
      id: f.id,
      name: f.name,
      title: f.name.replace(/\.[^.]+$/, ''),
      mimeType: f.mimeType,
    });
  }

  // Prioritize tracks with "funk" or "phonk" in the title, then alphabetical
  tracks.sort((a, b) => {
    const aFunk = /(funk|phonk)/i.test(a.title) ? 0 : 1;
    const bFunk = /(funk|phonk)/i.test(b.title) ? 0 : 1;
    if (aFunk !== bFunk) return aFunk - bFunk;
    return a.title.localeCompare(b.title);
  });

  return tracks;
}

export async function fetchDriveAudioBlobUrl(
  accessToken: string,
  fileId: string,
  mimeType?: string,
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!res.ok) {
    if (res.status === 401) throw new Error('Drive session expired — please sign in again');
    throw new Error(`Failed to stream Drive audio (${res.status})`);
  }
  const rawBlob = await res.blob();
  const blob =
    mimeType && mimeType.startsWith('audio/') && !rawBlob.type
      ? new Blob([rawBlob], { type: mimeType })
      : rawBlob;
  return URL.createObjectURL(blob);
}
