export type Role = 'Assessor' | 'Pri. Doctor' | 'Doctor' | 'Nurse' | 'Backup Doc';

export type HeadsetParticipant = {
  id: string;
  firstName: string;
  lastName: string;
  role: Role | '';
};

export type VitalSigns = {
  heartRate: string;
  respiratoryRate: string;
  bloodPressure: string;
  oxygenSaturation: string;
};

export type CasualtyProfile = {
  id: string;
  code: string;
  name: string;
  age: string;
  sex: string;
  imageUrl: string;
  injuries: string[];
  vitalSigns: VitalSigns;
  notes: string;
  modelFileName?: string;
  modelDataUrl?: string;
  magTagSerialNumber?: string;
  bodyWeightKg?: number;
};

export type WaveSelection = {
  wave: string;
  selectedIds: string[];
};

export type SimulationData = {
  dateOfSimulation: string;
  exerciseName: string;
  venue: string;
  instructorId: string;
  instructorLastName: string;
  instructorFirstName: string;
  appVersion: string;
  participants: HeadsetParticipant[];
  waves: WaveSelection[];
};

export type SimulationHistoryEntry = {
  id: string;
  savedAt: string;
  updatedAt?: string;
  data: SimulationData;
};
