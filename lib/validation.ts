import type { SimulationData } from '@/types/project';

export function validateSimulationData(data: SimulationData) {
  const errors: Record<string, string> = {};

  if (!data.dateOfSimulation) {
    errors.dateOfSimulation = 'Simulation date is required.';
  }

  if (!data.exerciseName) {
    errors.exerciseName = 'Exercise name is required.';
  }

  if (!data.venue) {
    errors.venue = 'Venue is required.';
  }

  if (!data.instructorId) {
    errors.instructorId = 'Instructor ID is required.';
  }

  if (!data.instructorFirstName) {
    errors.instructorFirstName = 'Instructor first name is required.';
  }

  if (!data.instructorLastName) {
    errors.instructorLastName = 'Instructor last name is required.';
  }

  if (!data.appVersion) {
    errors.appVersion = 'App version is required.';
  }

  const selectedParticipantCount = data.participants.filter(
    (participant) => participant.firstName || participant.lastName || participant.id || participant.role
  ).length;

  if (selectedParticipantCount < 2) {
    errors.participants = 'At least two participants must be entered.';
  }

  const assignedHeadsetIds = data.participants.map((participant) => participant.id).filter(Boolean);
  const hasDuplicateHeadsetId = new Set(assignedHeadsetIds).size !== assignedHeadsetIds.length;

  if (hasDuplicateHeadsetId) {
    errors.participants = 'Each headset ID can only be assigned to one participant.';
  }

  const selectedAvatarCount = data.waves.reduce((count, wave) => count + wave.selectedIds.length, 0);

  if (selectedAvatarCount === 0) {
    errors.waves = 'Select at least one casualty avatar for the waves.';
  }

  if (selectedAvatarCount > 6) {
    errors.waves = 'No more than 6 avatars may be selected across all waves.';
  }

  const allSelectedAvatarIds = data.waves.flatMap((wave) => wave.selectedIds);
  const hasDuplicateAvatar = new Set(allSelectedAvatarIds).size !== allSelectedAvatarIds.length;

  if (hasDuplicateAvatar) {
    errors.waves = 'Each casualty avatar can only be assigned to one wave.';
  }

  return errors;
}
