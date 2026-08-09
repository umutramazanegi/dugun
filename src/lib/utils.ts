import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWhatsAppNumber(phone: string): string {
  if (!phone) return '905435073342';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (!cleaned) return '905435073342';
  if (cleaned.startsWith('0')) {
    cleaned = '90' + cleaned.slice(1);
  } else if (cleaned.length === 10) {
    cleaned = '90' + cleaned;
  }
  return cleaned;
}

export function extractDriveId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // Pattern 1: drive.google.com/file/d/FILE_ID/...
  const fileDMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch && fileDMatch[1]) return fileDMatch[1];

  // Pattern 2: drive.google.com/open?id=FILE_ID or drive.google.com/uc?id=FILE_ID or docs.google.com/uc?id=FILE_ID
  const idMatch = trimmed.match(/(?:drive|docs)\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) return idMatch[1];

  // Pattern 3: lh3.googleusercontent.com/d/FILE_ID
  const lhMatch = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (lhMatch && lhMatch[1]) return lhMatch[1];

  return null;
}

export function formatAudioUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();

  const driveId = extractDriveId(trimmed);
  if (driveId) {
    return `/api/proxy-audio?id=${driveId}`;
  }

  return trimmed;
}


export function formatMediaUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const driveId = extractDriveId(trimmed);
  if (driveId) {
    return `/api/proxy-media?id=${driveId}`;
  }
  return trimmed;
}
