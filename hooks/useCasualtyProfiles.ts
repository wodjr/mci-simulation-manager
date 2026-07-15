'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CasualtyProfile } from '@/types/project';
import { defaultCasualtyProfiles } from '@/data/casualties';

export function useCasualtyProfiles() {
  const [casualties, setCasualties] = useState<CasualtyProfile[]>(defaultCasualtyProfiles);
  // Starts false because the initial `casualties` value above is just the
  // static defaults, not what's actually saved server-side. Consumers that
  // capture a snapshot of `casualties` (e.g. an edit form's local state)
  // must wait for this to flip true, or they'll silently capture defaults
  // and overwrite real overrides on save.
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/casualties')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Failed to load casualties.'))))
      .then((data: CasualtyProfile[]) => {
        if (!cancelled) setCasualties(data);
      })
      .catch(() => {
        // keep defaults on failure
      })
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateCasualty = useCallback(async (profile: CasualtyProfile) => {
    const response = await fetch(`/api/casualties/${profile.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
    if (!response.ok) {
      throw new Error('Failed to save casualty profile.');
    }
    setCasualties((current) => current.map((item) => (item.id === profile.id ? profile : item)));
  }, []);

  const resetCasualty = useCallback(async (id: string) => {
    const response = await fetch(`/api/casualties/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      throw new Error('Failed to reset casualty profile.');
    }
    const defaultProfile = defaultCasualtyProfiles.find((item) => item.id === id);
    if (defaultProfile) {
      setCasualties((current) => current.map((item) => (item.id === id ? defaultProfile : item)));
    }
  }, []);

  return { casualties, isLoaded, updateCasualty, resetCasualty };
}
