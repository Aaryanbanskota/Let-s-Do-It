import type { ShareAnalyticsSnapshot } from "@/components/workspace/ShareProfileCard";
import type { SubjectItem, UserProfile } from "@/types/app";

export const QR_P2P_PREFIX = "letsdoit-p2p:";

export const P2P_PEER_OPTIONS = {
  config: {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
      { urls: "stun:global.stun.twilio.com:3478" },
    ],
  },
};

export interface QrConnectTarget {
  peerId: string;
  token: string;
}

export type P2PMessage =
  | {
      type: "auth_request";
      token: string;
      deviceName: string;
      location: string;
    }
  | {
      type: "auth_response";
      approved: true;
      profile: UserProfile;
      snapshot: ShareAnalyticsSnapshot;
      subjects: SubjectItem[];
    }
  | {
      type: "auth_response";
      approved: false;
    }
  | {
      type: "decision";
      accepted: boolean;
    }
  | {
      type: "backup";
      json: string;
    };

export function generateSessionToken(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function encodeQrPayload(peerId: string, token: string): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/import?peer=${encodeURIComponent(peerId)}&token=${encodeURIComponent(token)}`;
  }
  return `${QR_P2P_PREFIX}${peerId}:${token}`;
}

export function parseQrPayload(raw: string): QrConnectTarget | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support full website URL: https://.../import?peer=...&token=...
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const url = new URL(trimmed);
      const peerId = url.searchParams.get("peer")?.trim() ?? "";
      const token = url.searchParams.get("token")?.trim() ?? "";
      if (peerId && token && token.length >= 16) {
        return { peerId, token };
      }
    } catch {
      // ignore invalid URL
    }
  }

  // Fallback support for letsdoit-p2p:<peerId>:<token>
  if (!trimmed.startsWith(QR_P2P_PREFIX)) return null;
  const rest = trimmed.slice(QR_P2P_PREFIX.length).trim();
  const colonIdx = rest.indexOf(":");
  if (colonIdx === -1) return null;
  const peerId = rest.slice(0, colonIdx).trim();
  const token = rest.slice(colonIdx + 1).trim();
  if (!peerId || !token || token.length < 16) return null;
  return { peerId, token };
}

export function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Unknown Device";
  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("OPR/") || ua.includes("Opera")) browser = "Opera";
  else if (ua.includes("Chrome/") && !ua.includes("Edg/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/")) browser = "Safari";

  let os = "Device";
  if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} on ${os}`;
}

export async function getApproxLocation(): Promise<string> {
  const tz =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "";
  const tzCity = tz ? tz.split("/").pop()?.replace(/_/g, " ") : "";
  const tzRegion = tz ? tz.split("/")[0]?.replace(/_/g, " ") : "";
  const tzFallback =
    tzCity && tzRegion && tzCity !== tzRegion
      ? `${tzCity}, ${tzRegion}`
      : tzCity || "Unknown Location";

  // Best-effort quick lookup with 1.2s timeout; falls back cleanly to timezone city
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1200);
    const res = await fetch("https://ipapi.co/json/", {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        country_name?: string;
      };
      if (data.city && data.country_name) {
        return `${data.city}, ${data.country_name}`;
      }
      if (data.country_name) return data.country_name;
    }
  } catch {
    // Ignore network/CORS/timeout and use timezone fallback
  }

  return tzFallback;
}
