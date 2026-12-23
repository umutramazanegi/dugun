import nodemailer from 'nodemailer';
import { getSiteSettings } from './db';
import { decryptSecret } from './security';

export interface MailResult {
  success: boolean;
  detail: string;
}

function transport() {
  const s = getSiteSettings();
  if (s.smtp_host && s.smtp_user) {
    return nodemailer.createTransport({
      host: s.smtp_host,
      port: Number(s.smtp_port || 587),
      secure: s.smtp_secure === 'true',
      auth: { user: s.smtp_user, pass: decryptSecret(s.smtp_pass) },
      connectionTimeout: 12000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === '465',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 12000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return null;
}

export interface SendMailOptions {
  replyTo?: string;
}

export async function sendMail(
  to: string,
  subject: string,
  text: string,
  html?: string,
  options?: SendMailOptions,
): Promise<MailResult> {
  const tx = transport();
  if (!tx) return { success: false, detail: 'SMTP yapılandırılmadı' };
  const s = getSiteSettings();
  try {
    await tx.sendMail({
      from: s.smtp_from || process.env.SMTP_FROM || s.smtp_user || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
      ...(options?.replyTo ? { replyTo: options.replyTo } : {}),
    });
    return { success: true, detail: 'gönderildi' };
  } catch (error) {
    return { success: false, detail: error instanceof Error ? error.message : String(error) };
  }
}

/** Shared e-mail shell so every message carries the same quiet branding. */
export function mailShell(title: string, body: string, unsubscribeUrl?: string): string {
  const footer = unsubscribeUrl
    ? `<br><a href="${unsubscribeUrl}" style="color:#8a6f4e;text-decoration:underline">Pazarlama e-postalarından çıkın</a>`
    : '';
  return `<div style="font-family:Georgia,'Times New Roman',serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#2f2620">
  <p style="font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#a08d78;margin:0 0 24px">Polimersoft</p>
  <h1 style="font-size:22px;margin:0 0 16px;font-weight:600">${title}</h1>
  <div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.65;color:#4a3f36">${body}</div>
  <p style="margin-top:32px;padding-top:16px;border-top:1px solid #eee3d6;font-family:system-ui,sans-serif;font-size:12px;color:#a89a8b">
    Bu e-posta Polimersoft dijital davetiye platformu tarafından gönderildi.<br>
    Polimersoft · Gaziosmanpaşa, İstanbul · +90 543 507 33 42 · info@polimersoft.com${footer}<br>
    E-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol etmeyi unutmayın. Gönderen adresini (info@polimersoft.com) güvenli listeye ekleyebilirsiniz.
  </p>
</div>`;
}
