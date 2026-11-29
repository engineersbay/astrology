import { api } from "./api";
import { SCREEN_CAPABILITY as WEB_SCREEN_CAP } from "./module-endpoints";

export type CapInfo = { supported: boolean; vendor: string | null; live: boolean };

let cache: { capabilities: Record<string, CapInfo>; vendors: string[] } | null = null;

export async function loadCapabilities(force = false) {
  if (cache && !force) return cache;
  try {
    const body = await api<{
      vendors: string[];
      capabilities: Record<string, CapInfo>;
    }>("/v1/astrology/capabilities");
    cache = {
      vendors: body.vendors || [],
      capabilities: body.capabilities || {},
    };
  } catch {
    cache = { vendors: [], capabilities: {} };
  }
  return cache;
}

export function screenIsLive(screenId: string, capabilities: Record<string, CapInfo>) {
  const cap = WEB_SCREEN_CAP[screenId];
  if (!cap) return false;
  return Boolean(capabilities[cap]?.live);
}

export { WEB_SCREEN_CAP as SCREEN_CAPABILITY };
