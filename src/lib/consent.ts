import { useEffect, useState } from "react";

/**
 * Consentimiento de cookies compartido por todo el sitio.
 * El banner (CookieConsent) lo guarda; el contenido de terceros (vídeos de
 * YouTube) lo lee antes de cargarse, como promete la política de cookies.
 */
export const CONSENT_STORAGE_KEY = "dc-cookie-consent";
export const CONSENT_CHANGED_EVENT = "dc:consent-changed";

export type ConsentPrefs = { necessary: true; analytics: boolean; embeds: boolean };

export const DEFAULT_CONSENT: ConsentPrefs = { necessary: true, analytics: false, embeds: false };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Lee la elección guardada. Ante datos ausentes o corruptos devuelve la opción más restrictiva. */
export function readConsent(): ConsentPrefs | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return null;
    return {
      necessary: true,
      analytics: parsed["analytics"] === true,
      embeds: parsed["embeds"] === true,
    };
  } catch {
    return null;
  }
}

export function saveConsent(prefs: ConsentPrefs) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* almacenamiento no disponible: la elección vale solo para esta visita */
  }
  window.dispatchEvent(new CustomEvent<ConsentPrefs>(CONSENT_CHANGED_EVENT, { detail: prefs }));
}

/**
 * Consentimiento actual (o el restrictivo por defecto). En servidor y antes de
 * hidratar devuelve el restrictivo, así ningún contenido de terceros entra en el HTML inicial.
 */
export function useConsent(): ConsentPrefs {
  const [prefs, setPrefs] = useState<ConsentPrefs>(DEFAULT_CONSENT);

  useEffect(() => {
    setPrefs(readConsent() ?? DEFAULT_CONSENT);
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<ConsentPrefs>).detail;
      setPrefs(detail ?? readConsent() ?? DEFAULT_CONSENT);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_STORAGE_KEY) setPrefs(readConsent() ?? DEFAULT_CONSENT);
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return prefs;
}
