import type { Casualty, StatusTag, TimelineEntry, TimelineVitals } from '@/types/casualty';

const MINUTE_HEADER_RE = /(-?\d+)\s*min/i;
const NUMBER_RE = /-?\d+(\.\d+)?(?!\s*min)/gi;
const BP_RE = /-?\d+\s*\/\s*-?\d+/;
const CASUALTY_SHEET_RE = /^casualty\s*(\d+)/i;
const PLAIN_VALUE_RE = /^-?\d+(\.\d+)?\s*(%|\/\s*-?\d+(\.\d+)?)?$/;

const CRITICAL_KEYWORDS = [
  'unresponsive',
  'cardiac arrest',
  'gcs 3',
  'gcs 4',
  'apnoea',
  'apnea',
  'no pulse',
  'pulseless',
  'hemorrhagic shock',
  'haemorrhagic shock',
];

const VITAL_FIELD_BY_LABEL: Record<string, { field: keyof TimelineVitals; label: string }> = {
  'heart rate hr': { field: 'hr', label: 'Heart Rate' },
  'blood pressure bp': { field: 'bp', label: 'Blood Pressure' },
  'respiratory rate rr': { field: 'rr', label: 'Respiratory Rate' },
  'spo2 %': { field: 'spo2', label: 'SpO2' },
  temperature: { field: 'temp', label: 'Temperature' },
  glucose: { field: 'glucose', label: 'Glucose' },
};

const GCS_RE = /gcs\s*(\d+)/i;

const CLINICAL_LABEL_PREFIXES: Array<[prefix: string, label: string]> = [
  ['airway', 'Airway'],
  ['breathing', 'Breathing'],
  ['circulation', 'Circulation'],
  ['disability', 'Disability'],
  ['musculoskeletal', 'Musculoskeletal'],
];

type FillTone = 'GOOD' | 'BAD' | null;

interface CellText {
  text: string;
  fill: FillTone;
}

// Every physical row under a category (a parameter row plus any unlabeled continuation rows
// beneath it) is carried forward independently, then combined at render time. This preserves
// BOTH branches of a decision point (e.g. "if inadequately treated" vs "if adequately treated")
// instead of collapsing them into a single winner, and preserves parallel facts that share a
// category (e.g. three separate musculoskeletal injuries listed as three rows).
type RowSeries = Record<number, CellText>;
type Series = Record<string, RowSeries[]>;

interface CellStyleAware {
  v?: string | number | boolean | null;
  w?: string;
  s?: { patternType?: string; fgColor?: { rgb?: string } };
}

interface SheetLike {
  [address: string]: CellStyleAware | string | undefined;
}

interface XlsxModule {
  read: (data: ArrayBuffer, opts: Record<string, unknown>) => { SheetNames: string[]; Sheets: Record<string, SheetLike> };
  utils: {
    encode_cell: (cell: { r: number; c: number }) => string;
    decode_range: (ref: string) => { s: { r: number; c: number }; e: { r: number; c: number } };
  };
}

function classifyFill(rgb: string | undefined): FillTone {
  if (!rgb) return null;
  const hex = rgb.length === 8 ? rgb.slice(2) : rgb;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  if (g - r > 15 && g - b > 15) return 'GOOD';
  if (r > 200 && g < 230 && (r - g > 10 || r - b > 10)) return 'BAD';
  return null;
}

// Prefer the formatted display text (`.w`) over the raw value (`.v`): percentage-formatted
// SpO2 cells store 0.88 internally but display "88%", and the number extraction below expects
// the displayed figure.
function readCell(xlsx: XlsxModule, sheet: SheetLike, r: number, c: number): CellText {
  const cell = sheet[xlsx.utils.encode_cell({ r, c })] as CellStyleAware | undefined;
  if (!cell) return { text: '', fill: null };
  const raw = cell.w ?? (cell.v !== undefined && cell.v !== null ? String(cell.v) : '');
  const fill = cell.s?.patternType === 'solid' ? classifyFill(cell.s.fgColor?.rgb) : null;
  return { text: raw.trim(), fill };
}

// The target figure isn't always the first token in the cell (e.g. "Borderline 88% without
// supplemental oxygen", "Worsening tachypnea, RR 30, if..."). Take the first number in the
// text that isn't itself a "Xmin" checkpoint reference.
function extractNumber(text: string): number | undefined {
  const matches = Array.from(text.matchAll(NUMBER_RE));
  if (matches.length === 0) return undefined;
  return Number(matches[0][0]);
}

function extractBloodPressure(text: string): string | undefined {
  const match = text.match(BP_RE);
  return match ? match[0].replace(/\s+/g, '') : undefined;
}

// GCS isn't its own row — it's embedded in the Disability narrative (e.g. "Alert. GCS 15",
// "GCS 4 : E1V1M2..."), so pull it out of that clinical text instead.
function extractGCS(text: string): number | undefined {
  const match = text.match(GCS_RE);
  return match ? Number(match[1]) : undefined;
}

// Pick the value to drive the headline vitals/status when a parameter has more than one
// currently-carried row (e.g. a primary row and a branch row). Row order is NOT a reliable
// signal here: across casualties, sometimes the primary row holds the "if treated" branch and
// sometimes the "if untreated" one. Fill color is reliable (pink/orange = deterioration, green
// = improvement), so `prefer` picks which branch wins when both are present at once — 'BAD' for
// the default no-intervention flow, 'GOOD' for the adequately-treated flow — falling back to the
// other tone, then to whichever candidate has text at all.
function pickHeadline(candidates: CellText[], prefer: 'BAD' | 'GOOD'): CellText | null {
  const present = candidates.filter((c) => c.text);
  if (present.length === 0) return null;
  const other = prefer === 'BAD' ? 'GOOD' : 'BAD';
  return present.find((c) => c.fill === prefer) ?? present.find((c) => c.fill === other) ?? present[0];
}

function classifyRowKey(label: string, currentSection: string): string | null {
  const norm = label.toLowerCase();
  if (VITAL_FIELD_BY_LABEL[norm]) return `vital:${VITAL_FIELD_BY_LABEL[norm].field}`;
  // "Glucometer's Random Capillary Glucose level (mmol/L)" — match loosely since the exact
  // wording of this label isn't consistent enough to key off directly.
  if (norm.includes('glucose')) return 'vital:glucose';
  if (norm.startsWith('expected treatment')) return 'treatment';
  if (norm.startsWith('probable outcome')) return 'outcome';
  if (norm.startsWith('investigation results')) return 'investigation';
  if (norm.startsWith('body weight')) return 'meta:bodyWeight';
  if (norm.startsWith('weight-adjusted dosage') || norm.startsWith('weight adjusted dosage')) return 'meta:weightAdjustedDosage';
  if (currentSection.startsWith('details of injury progress')) {
    const match = CLINICAL_LABEL_PREFIXES.find(([prefix]) => norm.startsWith(prefix));
    if (match) return `clinical:${match[1]}`;
  }
  return null;
}

// The workbook lays out each parameter as a row of per-minute cells (not one row per minute).
// A labeled row is optionally followed by one or more unlabeled continuation rows belonging to
// the same category, running until the next labeled row. Blank cells mean "carry forward the
// last known value" for that minute.
function buildSeriesForSheet(xlsx: XlsxModule, sheet: SheetLike): { series: Series; minutes: number[] } {
  const ref = xlsx.utils.decode_range((sheet['!ref'] as unknown as string) ?? 'A1:A1');
  const maxRow = ref.e.r;
  const maxCol = ref.e.c;

  const minuteCols: Array<{ col: number; minute: number }> = [];
  for (let c = 1; c <= maxCol; c++) {
    const { text } = readCell(xlsx, sheet, 0, c);
    const match = text.match(MINUTE_HEADER_RE);
    if (match) minuteCols.push({ col: c, minute: Number(match[1]) });
  }

  const rowToSeries = (row: number): RowSeries => {
    const out: RowSeries = {};
    for (const { col, minute } of minuteCols) {
      const cell = readCell(xlsx, sheet, row, col);
      if (cell.text) out[minute] = cell;
    }
    return out;
  };

  const series: Series = {};
  let currentSection = '';
  let r = 1;
  while (r <= maxRow) {
    const label = readCell(xlsx, sheet, r, 0).text;
    const rowHasData = minuteCols.some(({ col }) => readCell(xlsx, sheet, r, col).text !== '');

    if (label && !rowHasData) {
      currentSection = label.toLowerCase();
      r++;
      continue;
    }

    if (!label) {
      r++;
      continue;
    }

    const key = classifyRowKey(label, currentSection);
    let next = r + 1;
    const rows: RowSeries[] = [];
    if (key) rows.push(rowToSeries(r));
    while (key && next <= maxRow) {
      const nextLabel = readCell(xlsx, sheet, next, 0).text;
      if (nextLabel) break;
      const nextHasData = minuteCols.some(({ col }) => readCell(xlsx, sheet, next, col).text !== '');
      if (nextHasData) rows.push(rowToSeries(next));
      next++;
    }

    if (key) {
      (series[key] ??= []).push(...rows);
      r = next;
      continue;
    }

    r++;
  }

  return { series, minutes: minuteCols.map((m) => m.minute).sort((a, b) => a - b) };
}

function splitIntoActions(text: string): string[] {
  return text
    .split(/\.\s+|\n+|;\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part.endsWith('.') ? part : `${part}.`));
}

function isPlainValue(text: string): boolean {
  return PLAIN_VALUE_RE.test(text.trim());
}

function toneMarker(fill: FillTone): string {
  if (fill === 'BAD') return '⚠ ';
  if (fill === 'GOOD') return '✓ ';
  return '';
}

interface RowGroupState {
  rows: RowSeries[];
  carry: CellText[]; // one carried CellText per row, updated independently
}

function buildTimeline(series: Series, minutes: number[], preference: 'BAD' | 'GOOD'): TimelineEntry[] {
  const groups: Record<string, RowGroupState> = {};
  for (const key of Object.keys(series)) {
    groups[key] = { rows: series[key], carry: series[key].map(() => ({ text: '', fill: null })) };
  }

  const rank: Record<StatusTag, number> = { GOOD: 0, BAD: 1, CRITICAL: 2 };
  let lastStatus: StatusTag = 'GOOD';
  let lastGcs: number | undefined;

  return minutes.map((minute) => {
    for (const key of Object.keys(groups)) {
      const group = groups[key];
      group.rows.forEach((row, index) => {
        const cell = row[minute];
        if (cell) group.carry[index] = cell;
      });
    }

    // Only vitals and clinical findings describe the casualty's *current* state;
    // treatment/outcome/investigation text often describes hypothetical futures. Status is
    // derived from the SAME branch this flow's headline picks, so the "adequately treated"
    // flow doesn't get flagged CRITICAL by the deterioration branch it isn't following.
    let status: StatusTag | null = null;
    for (const key of Object.keys(groups)) {
      if (!(key.startsWith('vital:') || key.startsWith('clinical:'))) continue;
      const rawCandidates = groups[key].rows.map((row) => row[minute]).filter((cell): cell is CellText => Boolean(cell));
      if (rawCandidates.length === 0) continue;
      const winner = pickHeadline(rawCandidates, preference);
      if (!winner) continue;
      const text = winner.text.toLowerCase();
      let candidate: StatusTag | null = null;
      if (CRITICAL_KEYWORDS.some((kw) => text.includes(kw))) candidate = 'CRITICAL';
      else if (winner.fill === 'BAD') candidate = 'BAD';
      else if (winner.fill === 'GOOD') candidate = 'GOOD';
      if (candidate && (status === null || rank[candidate] > rank[status])) status = candidate;
    }
    if (status) lastStatus = status;

    const headlineFor = (key: string) => (groups[key] ? pickHeadline(groups[key].carry, preference) : null);

    // GCS isn't restated in every Disability narrative line — e.g. "Increasingly confused and
    // drowsy, if not intubated..." carries no number even though the score hasn't changed since
    // the last minute it WAS stated. Hold the last known reading instead of blanking it out.
    const extractedGcs = extractGCS(headlineFor('clinical:Disability')?.text ?? '');
    if (extractedGcs !== undefined) lastGcs = extractedGcs;

    const vitals: TimelineVitals = {
      hr: extractNumber(headlineFor('vital:hr')?.text ?? ''),
      bp: extractBloodPressure(headlineFor('vital:bp')?.text ?? ''),
      rr: extractNumber(headlineFor('vital:rr')?.text ?? ''),
      spo2: extractNumber(headlineFor('vital:spo2')?.text ?? ''),
      temp: extractNumber(headlineFor('vital:temp')?.text ?? ''),
      glucose: extractNumber(headlineFor('vital:glucose')?.text ?? ''),
      gcs: lastGcs,
    };

    // Vitals lines: only surface the narrative when there's more going on than a bare
    // reading (e.g. skip "95", but show "140, if left femur fracture is inadequately
    // treated by 5min.") so the expected-vs-deteriorating branches are visible together.
    const vitalsNotes = Object.entries(VITAL_FIELD_BY_LABEL)
      .map(([, { field, label }]) => {
        const group = groups[`vital:${field}`];
        if (!group) return null;
        const texts = group.carry.filter((c) => c.text && !isPlainValue(c.text));
        if (texts.length === 0) return null;
        return `${label}: ${texts.map((c) => `${toneMarker(c.fill)}${c.text}`).join(' | ')}`;
      })
      .filter((line): line is string => Boolean(line));

    const clinicalNotes = [
      ...vitalsNotes,
      ...CLINICAL_LABEL_PREFIXES.map(([, label]) => {
        const group = groups[`clinical:${label}`];
        if (!group) return null;
        const texts = group.carry.filter((c) => c.text);
        if (texts.length === 0) return null;
        const unique = Array.from(new Set(texts.map((c) => `${toneMarker(c.fill)}${c.text}`)));
        return `${label}: ${unique.join(' | ')}`;
      }),
    ]
      .filter((line): line is string => Boolean(line))
      .join('\n');

    const treatmentGroup = groups.treatment;
    const treatmentText = treatmentGroup
      ? Array.from(new Set(treatmentGroup.carry.filter((c) => c.text).map((c) => c.text))).join(' ')
      : '';
    const treatmentActions = treatmentText ? splitIntoActions(treatmentText) : [];

    const outcomeGroup = groups.outcome;
    const outcomeNotes = outcomeGroup
      ? Array.from(new Set(outcomeGroup.carry.filter((c) => c.text).map((c) => c.text))).join(' ')
      : '';

    const investigationGroup = groups.investigation;
    const investigationNotes = investigationGroup
      ? Array.from(new Set(investigationGroup.carry.filter((c) => c.text).map((c) => c.text))).join(' ')
      : '';

    return {
      minute,
      statusTag: lastStatus,
      vitals,
      clinicalNotes,
      treatmentActions,
      outcomeNotes,
      investigationNotes,
    };
  });
}

// Body weight and weight-adjusted dosage are recorded once per casualty (not per minute), so
// pull the first non-empty value out of the raw series rather than running it through the
// per-minute carry-forward machinery built for genuinely time-varying parameters.
function firstSeriesText(series: Series, minutes: number[], key: string): string | undefined {
  const group = series[key];
  if (!group) return undefined;
  for (const row of group) {
    for (const minute of minutes) {
      if (row[minute]?.text) return row[minute].text;
    }
  }
  return undefined;
}

interface CompiledListInfo {
  injurySummary?: string;
}

function readCompiledList(xlsx: XlsxModule, sheet: SheetLike | undefined): Map<number, CompiledListInfo> {
  const info = new Map<number, CompiledListInfo>();
  if (!sheet) return info;

  const ref = xlsx.utils.decode_range((sheet['!ref'] as unknown as string) ?? 'A1:A1');
  for (let r = 1; r <= ref.e.r; r++) {
    const label = readCell(xlsx, sheet, r, 1).text;
    const match = label.match(CASUALTY_SHEET_RE);
    if (!match) continue;
    const injurySummary = readCell(xlsx, sheet, r, 5).text;
    info.set(Number(match[1]), { injurySummary: injurySummary || undefined });
  }

  return info;
}

export async function parseExcelFile(file: File): Promise<Casualty[]> {
  const xlsx = (await import('xlsx')) as unknown as XlsxModule;
  const data = await file.arrayBuffer();
  const workbook = xlsx.read(data, { type: 'array', cellStyles: true });

  const compiledListSheetName = workbook.SheetNames.find((name) => /compiled list/i.test(name));
  const compiledInfo = readCompiledList(xlsx, compiledListSheetName ? workbook.Sheets[compiledListSheetName] : undefined);

  const casualties: Casualty[] = [];

  for (const sheetName of workbook.SheetNames) {
    const match = sheetName.match(CASUALTY_SHEET_RE);
    if (!match) continue;

    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const { series, minutes } = buildSeriesForSheet(xlsx, sheet);
    if (minutes.length === 0) continue;

    // Two parallel timelines: the default "if inadequately/not treated" deterioration flow, and
    // the "if adequately treated" flow. Casualties without any real decision points end up with
    // two identical timelines, which is harmless — the UI only offers the toggle when they differ.
    const timeline = buildTimeline(series, minutes, 'BAD');
    const timelineTreated = buildTimeline(series, minutes, 'GOOD');
    const casualtyNumber = Number(match[1]);
    const statusRank: Record<StatusTag, number> = { GOOD: 0, BAD: 1, CRITICAL: 2 };
    const worstStatus = timeline.reduce<StatusTag>(
      (worst, entry) => (statusRank[entry.statusTag] > statusRank[worst] ? entry.statusTag : worst),
      'GOOD'
    );
    const severityLabel = worstStatus === 'CRITICAL' ? 'Critical' : worstStatus === 'BAD' ? 'Bad' : 'Stable';

    const bodyWeightText = firstSeriesText(series, minutes, 'meta:bodyWeight');
    const bodyWeightKg = bodyWeightText ? extractNumber(bodyWeightText) : undefined;
    const weightAdjustedDosageNotes = firstSeriesText(series, minutes, 'meta:weightAdjustedDosage');

    const now = new Date().toISOString();
    casualties.push({
      id: `${sheetName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${casualtyNumber}`,
      title: sheetName,
      scenarioType: 'Imported',
      severityTags: ['Imported', severityLabel],
      injurySummary: compiledInfo.get(casualtyNumber)?.injurySummary ?? 'Imported casualty scenario from workbook',
      bodyWeightKg,
      weightAdjustedDosageNotes,
      timeline,
      timelineTreated,
      createdAt: now,
      updatedAt: now,
    });
  }

  return casualties.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
}
