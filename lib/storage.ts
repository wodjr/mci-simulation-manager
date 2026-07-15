import type { CasualtyProfile, SimulationData, SimulationHistoryEntry } from '@/types/project';

const DRAFT_KEY = 'mci-simulation-draft';
const HISTORY_KEY = 'mci-simulation-history';
const HEADSET_ID_LIST_KEY = 'mci-headset-id-list';
const CASUALTY_OVERRIDES_KEY = 'mci-casualty-overrides';
const ACTIVE_SUMMARY_ID_KEY = 'mci-active-summary-id';

function readKey(key: string): SimulationData | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as SimulationData;
  } catch {
    return null;
  }
}

function writeKey(key: string, data: SimulationData) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(key, JSON.stringify(data));
}

function removeKey(key: string) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(key);
}

export function saveDraft(data: SimulationData) {
  writeKey(DRAFT_KEY, data);
}

export function loadDraft(): SimulationData | null {
  return readKey(DRAFT_KEY);
}

export function clearDraft() {
  removeKey(DRAFT_KEY);
}

// Tracks which history entry the bare /summary route should show - set when a
// setup is submitted via "Review setup", cleared by "Start a new simulation" -
// so /summary reflects this browser's current setup, not just whatever was
// last saved to the shared database.
export function setActiveSummaryId(id: string) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(ACTIVE_SUMMARY_ID_KEY, id);
}

export function getActiveSummaryId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(ACTIVE_SUMMARY_ID_KEY);
}

export function clearActiveSummaryId() {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.removeItem(ACTIVE_SUMMARY_ID_KEY);
}

export async function addHistoryEntry(data: SimulationData): Promise<SimulationHistoryEntry> {
  const response = await fetch('/api/simulations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data })
  });
  if (!response.ok) {
    throw new Error('Failed to save simulation.');
  }
  return response.json();
}

export async function getHistory(): Promise<SimulationHistoryEntry[]> {
  const response = await fetch('/api/simulations');
  if (!response.ok) {
    throw new Error('Failed to load history.');
  }
  return response.json();
}

export async function getHistoryEntry(id: string): Promise<SimulationHistoryEntry | null> {
  const response = await fetch(`/api/simulations/${id}`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error('Failed to load simulation.');
  }
  return response.json();
}

export async function updateHistoryEntry(id: string, data: SimulationData): Promise<SimulationHistoryEntry | null> {
  const response = await fetch(`/api/simulations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data })
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error('Failed to update simulation.');
  }
  return response.json();
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  const response = await fetch(`/api/simulations/${id}`, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error('Failed to delete simulation.');
  }
}

export async function clearHistory(): Promise<void> {
  const response = await fetch('/api/simulations', { method: 'DELETE' });
  if (!response.ok) {
    throw new Error('Failed to clear history.');
  }
}

const MIGRATION_FLAG_KEY = 'mci-migrated-to-server';

export function readLegacyLocalHistory(): SimulationHistoryEntry[] {
  if (typeof window === 'undefined') {
    return [];
  }
  const raw = window.localStorage.getItem(HISTORY_KEY);
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw) as SimulationHistoryEntry[];
  } catch {
    return [];
  }
}

export function readLegacyLocalCasualtyOverrides(): Record<string, CasualtyProfile> {
  return loadCasualtyOverrides();
}

export function hasMigratedToServer(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  return window.localStorage.getItem(MIGRATION_FLAG_KEY) === 'true';
}

export function markMigratedToServer() {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
}

export function saveHeadsetIdList(ids: string[]) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(HEADSET_ID_LIST_KEY, JSON.stringify(ids));
}

export function loadHeadsetIdList(): string[] | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(HEADSET_ID_LIST_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as string[];
  } catch {
    return null;
  }
}

export function loadCasualtyOverrides(): Record<string, CasualtyProfile> {
  if (typeof window === 'undefined') {
    return {};
  }

  const raw = window.localStorage.getItem(CASUALTY_OVERRIDES_KEY);
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw) as Record<string, CasualtyProfile>;
  } catch {
    return {};
  }
}

export function saveCasualtyOverride(profile: CasualtyProfile) {
  if (typeof window === 'undefined') {
    return;
  }
  const overrides = { ...loadCasualtyOverrides(), [profile.id]: profile };
  window.localStorage.setItem(CASUALTY_OVERRIDES_KEY, JSON.stringify(overrides));
}

export function clearCasualtyOverride(id: string) {
  if (typeof window === 'undefined') {
    return;
  }
  const overrides = loadCasualtyOverrides();
  delete overrides[id];
  window.localStorage.setItem(CASUALTY_OVERRIDES_KEY, JSON.stringify(overrides));
}
