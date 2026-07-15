import { Casualty } from '@/types/casualty';

const LIBRARY_KEY = 'mci-casualty-library';

export function loadCasualtyLibrary(): Casualty[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const raw = window.localStorage.getItem(LIBRARY_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as Casualty[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCasualtyLibrary(casualties: Casualty[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(casualties));
}

export function addCasualty(casualty: Casualty) {
  const existing = loadCasualtyLibrary();
  saveCasualtyLibrary([...existing, casualty]);
}

export function getCasualtyById(id: string): Casualty | undefined {
  return loadCasualtyLibrary().find((item) => item.id === id);
}

export function updateCasualty(updated: Casualty) {
  const existing = loadCasualtyLibrary();
  saveCasualtyLibrary(existing.map((item) => (item.id === updated.id ? updated : item)));
}

export function clearCasualtyLibrary() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(LIBRARY_KEY);
}
