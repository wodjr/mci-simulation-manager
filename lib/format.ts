import type { CasualtyProfile, HeadsetParticipant, SimulationData } from '@/types/project';

export function formatParticipantName(participant: HeadsetParticipant) {
  return [participant.firstName, participant.lastName].filter(Boolean).join(' ');
}

export function formatSavedAt(savedAt: string) {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) {
    return savedAt;
  }
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

export function buildSummaryText(data: SimulationData, casualties: CasualtyProfile[]) {
  const registeredParticipants = data.participants.filter(
    (participant) => participant.firstName || participant.lastName || participant.id
  );

  const lines: string[] = [];
  lines.push(`Simulation: ${data.exerciseName || '—'}`);
  lines.push(`Date: ${data.dateOfSimulation || '—'}`);
  lines.push(`Venue: ${data.venue || '—'}`);
  lines.push(`Instructor: ${[data.instructorFirstName, data.instructorLastName].filter(Boolean).join(' ') || '—'}`);
  lines.push(`Instructor ID: ${data.instructorId || '—'}`);
  lines.push(`App version: ${data.appVersion || '—'}`);
  lines.push('');
  lines.push('Participants:');
  if (registeredParticipants.length > 0) {
    registeredParticipants.forEach((participant) => {
      lines.push(`- ${formatParticipantName(participant) || 'Unknown participant'} (ID: ${participant.id || '—'}, Role: ${participant.role || '—'})`);
    });
  } else {
    lines.push('- None registered');
  }
  lines.push('');
  lines.push('Wave assignments:');
  data.waves.forEach((wave) => {
    const codes = wave.selectedIds.map((id) => casualties.find((item) => item.id === id)?.code || id);
    lines.push(`- ${wave.wave}: ${codes.length > 0 ? codes.join(', ') : 'No avatars selected'}`);
  });

  return lines.join('\n');
}
