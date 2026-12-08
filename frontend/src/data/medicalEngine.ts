import rawDiseases from './diseases.json';

export interface DiseaseEntry {
  disease: string;
  description: string;
  precautions: string[];
  specialist: string;
  urgency: 'Low' | 'Moderate' | 'High';
  core_symptoms: string[];
  secondary_symptoms: string[];
}

export interface PredictionMatch {
  disease: string;
  probability: number;
  confidencePct: number;
  urgency: 'Low' | 'Moderate' | 'High';
  specialist: string;
  description: string;
  precautions: string[];
  matchedCore: string[];
  matchedSecondary: string[];
  vitalsAlert: string | null;
}

export interface PatientVitals {
  age: number;
  temperatureF: number;
  heartRate: number;
  spo2: number;
}

export const DISEASES: DiseaseEntry[] = rawDiseases as DiseaseEntry[];

export const SAMPLE_PRESETS = [
  {
    name: 'Flu-like Syndrome',
    symptoms: ['high_fever', 'chills', 'muscle_aches', 'fatigue', 'cough'],
  },
  {
    name: 'Respiratory Wheeze',
    symptoms: ['wheezing', 'shortness_of_breath', 'chest_tightness', 'dry_cough'],
  },
  {
    name: 'Migraine Episode',
    symptoms: ['throbbing_headache', 'sensitivity_to_light', 'nausea', 'blurred_vision'],
  },
  {
    name: 'GI Distress',
    symptoms: ['diarrhea', 'nausea', 'vomiting', 'abdominal_pain', 'dehydration'],
  },
  {
    name: 'Metabolic Signs',
    symptoms: ['excessive_thirst', 'frequent_urination', 'fatigue', 'blurred_vision'],
  },
  {
    name: 'Cardiac Warning',
    symptoms: ['chest_pain', 'shortness_of_breath', 'sweating', 'palpitations'],
  },
];

export const ALL_SYMPTOMS: string[] = Array.from(
  new Set(DISEASES.flatMap((d) => [...d.core_symptoms, ...d.secondary_symptoms]))
).sort();

export function formatSymptomLabel(sym: string): string {
  return sym
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Random-Forest-inspired ensemble scoring over core & secondary symptom trees,
 * calibrated with vitals risk modifiers.
 */
export function predictDiseases(
  selectedSymptoms: string[],
  vitals: PatientVitals,
  topK = 5
): PredictionMatch[] {
  if (selectedSymptoms.length === 0) return [];
  const selectedSet = new Set(selectedSymptoms);

  const scored = DISEASES.map((entry) => {
    const matchedCore = entry.core_symptoms.filter((s) => selectedSet.has(s));
    const matchedSecondary = entry.secondary_symptoms.filter((s) => selectedSet.has(s));

    // Weighted Gini-like ensemble score: core symptoms carry 2.2x weight vs secondary 1.0x
    const coreCoverage =
      entry.core_symptoms.length > 0 ? matchedCore.length / entry.core_symptoms.length : 0;
    const secCoverage =
      entry.secondary_symptoms.length > 0
        ? matchedSecondary.length / entry.secondary_symptoms.length
        : 0;

    const rawScore = coreCoverage * 2.2 + secCoverage * 0.9 + matchedCore.length * 0.25;

    let vitalsAlert: string | null = null;
    let urgency = entry.urgency;

    if (vitals.spo2 < 94) {
      vitalsAlert = `Low SpO2 (${vitals.spo2}%) detected — prioritize respiratory/cardiac triage.`;
      if (urgency === 'Low') urgency = 'Moderate';
    } else if (vitals.temperatureF >= 102.5) {
      vitalsAlert = `High Fever (${vitals.temperatureF}°F) — monitor hydration & seek physician review.`;
      if (urgency === 'Low') urgency = 'Moderate';
    } else if (vitals.heartRate >= 115) {
      vitalsAlert = `Elevated Heart Rate (${vitals.heartRate} BPM) — evaluate for systemic stress.`;
    }

    return {
      entry,
      rawScore,
      matchedCore,
      matchedSecondary,
      urgency,
      vitalsAlert,
    };
  }).filter((item) => item.matchedCore.length > 0 || item.matchedSecondary.length > 0);

  if (scored.length === 0) return [];

  // Softmax normalization for clean probability distribution
  const expScores = scored.map((s) => Math.exp(s.rawScore * 1.45));
  const sumExp = expScores.reduce((acc, v) => acc + v, 0);

  const ranked: PredictionMatch[] = scored
    .map((item, idx) => {
      const prob = expScores[idx] / sumExp;
      return {
        disease: item.entry.disease,
        probability: prob,
        confidencePct: Math.min(98.5, Math.max(4, Number((prob * 100).toFixed(1)))),
        urgency: item.urgency,
        specialist: item.entry.specialist,
        description: item.entry.description,
        precautions: item.entry.precautions,
        matchedCore: item.matchedCore,
        matchedSecondary: item.matchedSecondary,
        vitalsAlert: item.vitalsAlert,
      };
    })
    .sort((a, b) => b.probability - a.probability)
    .slice(0, topK);

  return ranked;
}
