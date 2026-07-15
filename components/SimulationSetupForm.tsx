'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { HeadsetParticipant, SimulationData, WaveSelection } from '@/types/project';
import { validateSimulationData } from '@/lib/validation';
import { loadDraft, saveDraft, addHistoryEntry, setActiveSummaryId } from '@/lib/storage';
import SimulationEditor from './SimulationEditor';

const defaultParticipants: HeadsetParticipant[] = Array.from({ length: 8 }, () => ({
  id: '',
  firstName: '',
  lastName: '',
  role: ''
}));

const defaultWaves: WaveSelection[] = [
  { wave: 'Wave 1', selectedIds: [] },
  { wave: 'Wave 2', selectedIds: [] },
  { wave: 'Wave 3', selectedIds: [] },
  { wave: 'Wave 4', selectedIds: [] }
];

const initialState: SimulationData = {
  dateOfSimulation: '',
  exerciseName: '',
  venue: '',
  instructorId: '',
  instructorLastName: '',
  instructorFirstName: '',
  appVersion: '',
  participants: defaultParticipants,
  waves: defaultWaves
};

export default function SimulationSetupForm() {
  const router = useRouter();
  const [simulationData, setSimulationData] = useState<SimulationData>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setSimulationData(draft);
    }
  }, []);

  useEffect(() => {
    saveDraft(simulationData);
  }, [simulationData]);

  const handleSubmit = async () => {
    const validationErrors = validateSimulationData(simulationData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      setSubmitError('');
      try {
        const entry = await addHistoryEntry(simulationData);
        setActiveSummaryId(entry.id);
        router.push(`/summary/${entry.id}`);
      } catch {
        setSubmitError('Could not save this setup. Check your connection and try again.');
      }
    }
  };

  return (
    <SimulationEditor
      data={simulationData}
      onChange={setSimulationData}
      errors={errors}
      onSubmit={handleSubmit}
      submitLabel="Review setup"
      footerNote={submitError || 'Drafts are saved locally automatically.'}
    />
  );
}
