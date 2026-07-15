import type { CasualtyProfile } from '@/types/project';

export const defaultCasualtyProfiles: CasualtyProfile[] = [
  {
    id: '3501',
    code: 'Kevin',
    name: 'Kevin',
    age: '8 yrs',
    sex: 'M',
    imageUrl: '/images/casualty-3501.png',
    injuries: ['Closed femur fracture', 'Decreased lower limb movement'],
    vitalSigns: {
      heartRate: '110 bpm',
      respiratoryRate: '24 /min',
      bloodPressure: '95/60 mmHg',
      oxygenSaturation: '94%'
    },
    notes: 'May become unstable with movement. Pain is the primary complaint.'
  },
  {
    id: '3502',
    code: 'Unknown',
    name: 'Unknown Child',
    age: '10 yrs',
    sex: 'M',
    imageUrl: '/images/casualty-3502.png',
    injuries: ['Open head laceration', 'Confusion', 'Vomiting'],
    vitalSigns: {
      heartRate: '120 bpm',
      respiratoryRate: '26 /min',
      bloodPressure: '90/55 mmHg',
      oxygenSaturation: '91%'
    },
    notes: 'Suspected concussion. Monitor airway and level of consciousness.'
  },
  {
    id: '3603',
    code: 'Faizal',
    name: 'Faizal',
    age: '12 yrs',
    sex: 'M',
    imageUrl: '/images/casualty-3603.png',
    injuries: ['Burns to torso', 'Dehydration'],
    vitalSigns: {
      heartRate: '115 bpm',
      respiratoryRate: '28 /min',
      bloodPressure: '98/62 mmHg',
      oxygenSaturation: '93%'
    },
    notes: 'Thermal injury requires cooling and fluid resuscitation.'
  },
  {
    id: '3604',
    code: 'Lucas',
    name: 'Lucas',
    age: '11 yrs',
    sex: 'M',
    imageUrl: '/images/casualty-3604.png',
    injuries: ['Abdominal tenderness', 'Possible internal bleeding'],
    vitalSigns: {
      heartRate: '105 bpm',
      respiratoryRate: '22 /min',
      bloodPressure: '92/58 mmHg',
      oxygenSaturation: '95%'
    },
    notes: 'Rapid transport indicated if internal injury confirmed.'
  },
  {
    id: '4105',
    code: 'Mabel',
    name: 'Mabel',
    age: '8 yrs',
    sex: 'F',
    imageUrl: '/images/casualty-4105.png',
    injuries: ['Leg fracture', 'Mild shock'],
    vitalSigns: {
      heartRate: '108 bpm',
      respiratoryRate: '23 /min',
      bloodPressure: '94/59 mmHg',
      oxygenSaturation: '96%'
    },
    notes: 'Immobilise leg and monitor for deterioration.'
  },
  {
    id: '4136',
    code: 'Unknown',
    name: 'Unknown Female',
    age: '11 yrs',
    sex: 'F',
    imageUrl: '/images/casualty-4136.png',
    injuries: ['Chest pain', 'Bruising', 'Difficulty breathing'],
    vitalSigns: {
      heartRate: '130 bpm',
      respiratoryRate: '30 /min',
      bloodPressure: '88/54 mmHg',
      oxygenSaturation: '88%'
    },
    notes: 'Suspected thoracic injury. Immediate airway and breathing support.'
  },
  {
    id: '4227',
    code: 'Priya',
    name: 'Priya',
    age: '10 yrs',
    sex: 'F',
    imageUrl: '/images/casualty-4227.png',
    injuries: ['Nausea', 'Headache', 'Facial bruising'],
    vitalSigns: {
      heartRate: '100 bpm',
      respiratoryRate: '20 /min',
      bloodPressure: '102/64 mmHg',
      oxygenSaturation: '97%'
    },
    notes: 'Likely minor concussion. Reassurance and observation needed.'
  },
  {
    id: '4508',
    code: 'Jane',
    name: 'Jane',
    age: '11 yrs',
    sex: 'F',
    imageUrl: '/images/casualty-4508.png',
    injuries: ['Leg wound', 'Dehydration', 'Anxiety'],
    vitalSigns: {
      heartRate: '98 bpm',
      respiratoryRate: '21 /min',
      bloodPressure: '100/66 mmHg',
      oxygenSaturation: '96%'
    },
    notes: 'Treat bleeding, keep calm, and ensure hydration.'
  }
];
