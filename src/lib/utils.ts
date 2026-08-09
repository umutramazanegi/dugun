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
