import { STORAGE_KEY } from "../constants";
import type { AppData } from "../types";
import { createInitialData, normalizeAppData } from "./domain";

function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
}

async function chromeGetRaw(): Promise<unknown> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      const runtime_error = chrome.runtime?.lastError;
      if (runtime_error) {
        reject(runtime_error);
        return;
      }
      resolve(result?.[STORAGE_KEY]);
    });
  });
}

async function chromeSetRaw(value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [STORAGE_KEY]: value }, () => {
      const runtime_error = chrome.runtime?.lastError;
      if (runtime_error) {
        reject(runtime_error);
        return;
      }
      resolve();
    });
  });
}

function localStorageGetRaw(): unknown {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function localStorageSetRaw(value: unknown): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export async function loadAppData(): Promise<AppData> {
  const raw = hasChromeStorage() ? await chromeGetRaw() : localStorageGetRaw();
  const normalized_data = normalizeAppData(raw);
  return normalized_data;
}

export async function saveAppData(data: AppData): Promise<void> {
  if (hasChromeStorage()) {
    await chromeSetRaw(data);
    return;
  }
  localStorageSetRaw(data);
}

export async function bootstrapAppData(): Promise<AppData> {
  const data = await loadAppData();
  if (!data.plans.length) {
    const fallback = createInitialData();
    await saveAppData(fallback);
    return fallback;
  }
  return data;
}
