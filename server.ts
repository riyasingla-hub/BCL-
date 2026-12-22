import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { PDFDocument, degrees } from 'pdf-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '30mb' }));

interface OcrRequestBody {
  fileBase64?: string;
  mimeType?: string;
  fileName?: string;
}

const SUPPORTED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function normalizeMimeType(rawMime: string, fileName?: string): string {
  const lower = (rawMime || '').toLowerCase().trim();
  if (lower === 'image/jpg') return 'image/jpeg';
  if (SUPPORTED_IMAGE_MIMES.has(lower) || lower === 'application/pdf') {
    return lower;
  }
  const ext = (fileName || '').split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return lower;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 120000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function normalizeServerDesignation(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return 'SG';
  const compact = clean.toLowerCase().replace(/[^a-z]/g, '');

  // Check SSO before SO
  if (
    compact === 'sso' ||
    compact === 'srso' ||
    compact === 'seniorsecurityofficer' ||
    compact.includes('seniorsecurityofficer') ||
    compact.includes('srsecurityofficer') ||
    /^s\s*[\/.\-]?\s*s\s*[\/.\-]?\s*o$/i.test(clean)
  ) {
    return 'SSO';
  }
  // Check ASO before SO
  if (
    compact === 'aso' ||
    compact === 'asstso' ||
    compact === 'assistantsecurityofficer' ||
    compact.includes('assistantsecurityofficer') ||
    compact.includes('asstsecurityofficer') ||
    /^a\s*[\/.\-]?\s*s\s*[\/.\-]?\s*o$/i.test(clean)
  ) {
    return 'ASO';
  }
  // Check SO / S/O before S/Sup
  if (
    compact === 'so' ||
    compact === 'secofficer' ||
    compact === 'securityofficer' ||
    /^s\s*[\/.\-]?\s*o$/i.test(clean)
  ) {
    return 'SO';
  }
  if (
    compact === 'ssup' ||
    compact === 'sup' ||
    compact === 'ss' ||
    compact === 'ssupr' ||
    compact === 'ssupv' ||
    compact.includes('supervis') ||
    compact.includes('ssup') ||
    /s\s*[\/.\-]?\s*sup/i.test(clean)
  ) {
    return 'S/Sup';
  }
  if (
    compact === 'lg' ||
    compact === 'lguard' ||
    compact === 'ladyguard' ||
    compact.includes('lady') ||
    /l\s*[\/.\-]?\s*g/i.test(clean)
  ) {
    return 'LG';
  }
  if (
    compact === 'sg' ||
    compact === 'sguard' ||
    compact === 'securityguard' ||
    compact === 'guard' ||
    compact === 's6' ||
    compact === 'sgp' ||
    /s\s*[\/.\-]?\s*g/i.test(clean)
  ) {
    return 'SG';
  }
  return clean;
}

function normalizeRawMarkServer(raw: string, day: number, daysInMonth: number): string {
  const s = String(raw ?? '').trim().toUpperCase();
  if (day > daysInMonth && (!s || s === '-' || s === '--' || s === '—' || s === '–' || s === '_' || s === 'NA' || s === 'N/A')) {
    return '-';
  }
  if (!s || s === '-' || s === '--' || s === '---' || s === '—' || s === '–' || s === '_' || s === '.' || s === 'BLANK' || s === 'EMPTY') {
    return 'A';
  }
  if (s === 'PPP' || s === 'P/P/P' || s === 'P+P+P' || s === '3P' || s === '3') {
    return 'P/P/P';
  }
  if (
    s === 'PP' ||
    s === 'P/P' ||
    s === 'P+P' ||
    s === 'P,P' ||
    s === 'P P' ||
    s === '2P' ||
    s === '2' ||
    s === 'DP' ||
    s === 'DOUBLE'
  ) {
    return 'P/P';
  }
  if (s === 'P' || s === 'PR' || s === '1' || s === 'PRESENT' || s === '/' || s === '✓' || s === 'D') {
    return 'P';
  }
  if (s === 'A' || s === 'AB' || s === 'ABS' || s === 'ABSENT' || s === '0' || s === 'X' || s === '×' || s === 'NA' || s === 'N/A') {
    return 'A';
  }
  if (s === 'WO' || s === 'OFF' || s === 'W/O') return 'WO';
  if (s === 'H' || s === 'PH' || s === 'HOLIDAY') return 'H';
  if (s === 'HD' || s === 'H/D' || s === 'HALF' || s === '0.5') return 'HD';
  if (s === 'CL' || s === 'SL' || s === 'PL' || s === 'EL' || s === 'OD') return s;
  if (s === '?') return '?';
  return s;
}

function getDutyValueServer(mark: string): number {
  const s = mark.toUpperCase().trim();
  if (s === 'P/P/P' || s === 'PPP') return 3;
  if (s === 'P/P' || s === 'PP') return 2;
  if (s === 'P' || s === 'OD') return 1;
  if (s === 'HD') return 0.5;
  return 0;
}

interface ExtractedServerRow {
  srNo?: string;
  empCode: string;
  employeeName: string;
  fatherName?: string;
  designation?: string;
  rawDesignation?: string;
  pageNumber?: number;
  sourceTotalPresent: number;
  otDaysOrHours?: number;
  w1?: string[];
  w2?: string[];
  w3?: string[];
  w4?: string[];
  dailyMarks: string[];
  unclearDays?: number[];
  notes?: string;
}

interface ExtractedSummaryEntry {
  designation: string;
  headcount: number;
  totalDuty: number;
}

interface ExtractedServerPage {
  unitCode?: string;
  clientName?: string;
  siteName?: string;
  state?: string;
  reportingPeriod?: string;
  daysInMonth?: number;
  fieldOfficerName?: string;
  fieldOfficerMobile?: string;
  summaryNote?: string;
  summaryTotalDuty?: number;
  designationSummary?: ExtractedSummaryEntry[];
  rows: ExtractedServerRow[];
}

const PAGE_OCR_SCHEMA = {
  type: 'object',
  properties: {
    unitCode: { type: 'string', description: 'Unit code if printed/written on this page (leave empty if blank).' },
    clientName: { type: 'string', description: 'Establishment / client name if written on this page.' },
    siteName: { type: 'string', description: 'Site location or plot number if written.' },
    state: { type: 'string', description: 'Indian state if written or clearly inferable.' },
    reportingPeriod: { type: 'string', description: 'Month/Year if written (e.g. Nov-26).' },
    daysInMonth: { type: 'integer', description: 'Active number of calendar days in the month (28, 29, 30, or 31).' },
    fieldOfficerName: { type: 'string' },
    fieldOfficerMobile: { type: 'string' },
    summaryNote: { type: 'string', description: 'Any handwritten summary note or signature date on this page.' },
    summaryTotalDuty: {
      type: 'number',
      description: 'ONLY if this page has a bottom Summary box or circled sheet grand total. NEVER put a grand total into any individual row!',
    },
    designationSummary: {
      type: 'array',
      description: 'Entries from the Summary box on this page, if populated.',
      items: {
        type: 'object',
        properties: {
          designation: { type: 'string' },
          headcount: { type: 'number' },
          totalDuty: { type: 'number' },
        },
        required: ['designation', 'headcount', 'totalDuty'],
      },
    },
    rows: {
      type: 'array',
      description: 'EVERY populated employee row on this single upright page, in exact top-to-bottom Sr. No. order.',
      items: {
        type: 'object',
        properties: {
          srNo: { type: 'string', description: 'Printed/handwritten Sr. No.' },
          empCode: { type: 'string', description: 'Exact Emp. Id. digits.' },
          employeeName: { type: 'string', description: 'Exact full name of employee.' },
          fatherName: { type: 'string', description: 'Exact father name if present.' },
          designation: {
            type: 'string',
            description: 'Read EXACT Desig column value: SSO (Senior Security Officer/SS/O), ASO (Assistant Security Officer/AS/O), SO (Security Officer/S/O), S/Sup (S/Sup/Sup/SSup), LG (L/G/lg/LG), or SG (S/G/S/g/SG).',
          },
          sourceTotalPresent: {
            type: 'number',
            description: 'The handwritten TOTAL duty number in the far-right TOTAL column for THIS specific row only (between 0 and 62). Follow the horizontal ink line straight across! NEVER put the sheet grand total here!',
          },
          otDaysOrHours: { type: 'number' },
          w1: {
            type: 'array',
            description: 'EXACTLY 7 marks for Week 1 (Days 1,2,3,4,5,6,7). Use "P" (1 duty), "P/P" (2 duties when extra small P appears above/inside/below the box), "P/P/P" (3), "A" (dash "-", blank/empty cell, or "X"), "WO", "H", "HD".',
            items: { type: 'string' },
          },
          w2: {
            type: 'array',
            description: 'EXACTLY 7 marks for Week 2 (Days 8,9,10,11,12,13,14). Dash "-" and blank = "A". Extra small P above/below = "P/P".',
            items: { type: 'string' },
          },
          w3: {
            type: 'array',
            description: 'EXACTLY 7 marks for Week 3 (Days 15,16,17,18,19,20,21). Dash "-" and blank = "A". Extra small P above/below = "P/P".',
            items: { type: 'string' },
          },
          w4: {
            type: 'array',
            description: 'EXACTLY 10 marks for Week 4 (Days 22,23,24,25,26,27,28,29,30,31). Dash "-" and blank inside active days = "A". Extra small P above/below = "P/P". Use "-" ONLY for non-existent days beyond daysInMonth.',
            items: { type: 'string' },
          },
          unclearDays: {
            type: 'array',
            items: { type: 'integer' },
          },
          notes: { type: 'string' },
        },
        required: ['srNo', 'empCode', 'employeeName', 'designation', 'w1', 'w2', 'w3', 'w4', 'sourceTotalPresent'],
      },
    },
  },
  required: ['rows'],
};

let heliumCooldownUntil = 0;

function padWeekMarks(arr: unknown, expectedLen: number, startDay: number, daysInMonth: number): string[] {
  const src = Array.isArray(arr) ? arr : [];
  const out: string[] = [];
  for (let i = 0; i < expectedLen; i++) {
    const day = startDay + i;
    const raw = i < src.length ? String(src[i] ?? '') : day > daysInMonth ? '-' : 'A';
    out.push(raw);
  }
  return out;
}

function hydrateRowDailyMarks(row: ExtractedServerRow, daysInMonth = 31): ExtractedServerRow {
  if (Array.isArray(row.w1) || Array.isArray(row.w2) || Array.isArray(row.w3) || Array.isArray(row.w4)) {
    const marks = [
      ...padWeekMarks(row.w1, 7, 1, daysInMonth),
      ...padWeekMarks(row.w2, 7, 8, daysInMonth),
      ...padWeekMarks(row.w3, 7, 15, daysInMonth),
      ...padWeekMarks(row.w4, 10, 22, daysInMonth),
    ];
    return { ...row, dailyMarks: marks };
  }
  return { ...row, dailyMarks: Array.isArray(row.dailyMarks) ? row.dailyMarks : [] };
}

async function isPageUpright(
  ai: GoogleGenAI,
  mimeType: string,
  base64Data: string
): Promise<boolean> {
  try {
    const mediaBlock =
      mimeType === 'application/pdf'
        ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
        : ({ type: 'image', mime_type: mimeType, data: base64Data } as const);

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        mediaBlock,
        {
          type: 'text',
          text: 'Look at the main printed table header ("Master Roll", "NAME OF CLIENT", "Emp. Id.", "Date and Days"). Is this page currently UPRIGHT (normal horizontal reading, header at the top edge, NOT upside-down and NOT sideways)? Reply exactly ONE token: UPRIGHT or NOT_UPRIGHT.',
        },
      ],
      store: false,
    });
    const ans = (interaction.output_text || '').trim().toUpperCase();
    return ans === 'UPRIGHT' || (ans.includes('UPRIGHT') && !ans.includes('NOT'));
  } catch (err) {
    console.warn('[Orientation Verify Warning]:', err instanceof Error ? err.message : err);
    return false;
  }
}

async function rotateSinglePdfBytes(rawBytes: Uint8Array, extraDegrees: number): Promise<string> {
  if (extraDegrees === 0) return Buffer.from(rawBytes).toString('base64');
  const single = await PDFDocument.load(rawBytes);
  const page = single.getPage(0);
  const curAngle = page.getRotation().angle || 0;
  page.setRotation(degrees((curAngle + extraDegrees) % 360));
  const fixedBytes = await single.save();
  return Buffer.from(fixedBytes).toString('base64');
}

async function splitAndOrientPdfPages(
  ai: GoogleGenAI,
  base64Data: string
): Promise<Array<{ pageNumber: number; base64: string; mimeType: string }>> {
  const bytes = Buffer.from(base64Data, 'base64');
  const srcDoc = await PDFDocument.load(bytes);
  const pageCount = srcDoc.getPageCount();

  const rawPages: Array<{ pageNumber: number; bytes: Uint8Array }> = [];
  for (let i = 0; i < pageCount; i++) {
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(srcDoc, [i]);
    single.addPage(copied);
    rawPages.push({ pageNumber: i + 1, bytes: await single.save() });
  }

  const rotatedPages: Array<{ pageNumber: number; base64: string; mimeType: string }> = [];
  let preferredRot = 0;

  for (const p of rawPages) {
    // Try preferred rotation from previous page first (saves calls on uniform scans)
    const candidates = [preferredRot, 0, 270, 90, 180].filter(
      (v, idx, arr) => arr.indexOf(v) === idx
    );
    let chosenBase64 = Buffer.from(p.bytes).toString('base64');
    let found = false;

    for (const deg of candidates) {
      const candidateB64 = await rotateSinglePdfBytes(p.bytes, deg);
      const ok = await isPageUpright(ai, 'application/pdf', candidateB64);
      if (ok) {
        chosenBase64 = candidateB64;
        preferredRot = deg;
        found = true;
        break;
      }
    }

    if (!found && preferredRot !== 0) {
      chosenBase64 = await rotateSinglePdfBytes(p.bytes, preferredRot);
    }

    rotatedPages.push({
      pageNumber: p.pageNumber,
      base64: chosenBase64,
      mimeType: 'application/pdf',
    });
  }

  return rotatedPages;
}

const MUSTER_SYSTEM_INSTRUCTION = [
  'You are an ultra-accurate Indian HR & Security Muster Roll OCR auditor for BCL Secure Premises Pvt. Ltd.',
  'Read ONLY the single upright muster roll page provided. Do NOT skip any populated row, and do NOT invent blank rows.',
  'STRICT CELL-BY-CELL RULES (100% ACCURACY TARGET):',
  '1. WEEK-BY-WEEK ALIGNMENT: Read each employee row strictly into the 4 printed week bands:',
  '   - w1: 1st Week (Days 1 to 7) -> EXACTLY 7 strings',
  '   - w2: 2nd Week (Days 8 to 14) -> EXACTLY 7 strings',
  '   - w3: 3rd Week (Days 15 to 21) -> EXACTLY 7 strings',
  '   - w4: 4th Week (Days 22 to 31) -> EXACTLY 10 strings',
  '   NEVER shift or compress late-joining P marks to Day 1! Follow the exact vertical column line under each printed day number.',
  '2. DASH & BLANK = ABSENT: Any dash ("-"), double-dash, empty/blank box, dot, or "X" inside an active calendar day MUST be output as "A" (Absent = 0). NEVER output "P" for a dash or blank cell! Only use "-" for non-existent days after daysInMonth.',
  '3. DOUBLE DUTIES ("P/P"): Look VERY closely ABOVE, INSIDE, and BELOW each day box (especially just underneath the bottom line of the row)! Extra shifts on the same day are written as a smaller extra "P" above/below the main "P", or "P/P". Whenever 2 P marks appear for the same day column, output "P/P" (worth 2 duties)! If 3 P marks, output "P/P/P".',
  '4. HORIZONTAL ROW & TOTAL ALIGNMENT: Trace each row\'s horizontal ink line all the way from Sr. No., Emp ID, Name, Desig, through all 4 weeks to the far-right handwritten TOTAL column. Do NOT shift TOTAL up or down by one row! Compare your counted duties (P=1, P/P=2, HD=0.5, A=0) against that row\'s handwritten TOTAL — if they differ, re-check every dash and every tiny extra "P" written above/below the row before finalizing!',
  '5. DESIGNATION NORMALIZATION: Read the "Desig." column strictly on the SAME row and output EXACT standardized code:',
  '   - SSO, SS/O, sso, Senior Security Officer -> "SSO"',
  '   - ASO, AS/O, aso, Assistant Security Officer -> "ASO"',
  '   - SO, S/O, so, Security Officer -> "SO"',
  '   - S/Sup, Sup, SSup, s/sup, Security Supervisor -> "S/Sup"',
  '   - L/G, lg, LG, Lady Guard -> "LG"',
  '   - S/g, S/G, SG, Security Guard -> "SG"',
  '6. SUMMARY BOX SEPARATION: If this page shows a Summary table at the bottom or a circled grand total, put those numbers ONLY inside summaryTotalDuty and designationSummary. NEVER put the sheet grand total into any employee row\'s sourceTotalPresent!',
].join('\n');

async function callModelForPage(
  ai: GoogleGenAI,
  model: 'gemini-helium' | 'gemini-3.5-flash-lite',
  thinkingLevel: 'low' | 'medium',
  mimeType: string,
  base64Data: string,
  promptText: string
): Promise<ExtractedServerPage> {
  const mediaBlock =
    mimeType === 'application/pdf'
      ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
      : ({ type: 'image', mime_type: mimeType, data: base64Data } as const);

  const interaction = await ai.interactions.create({
    model,
    system_instruction: MUSTER_SYSTEM_INSTRUCTION,
    input: [mediaBlock, { type: 'text', text: promptText }],
    generation_config: {
      thinking_level: thinkingLevel,
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: PAGE_OCR_SCHEMA,
    },
  });

  const rawText = interaction.output_text;
  if (!rawText) {
    throw new Error(`OCR model (${model}) returned empty output.`);
  }
  const parsed = JSON.parse(stripJsonFences(rawText)) as ExtractedServerPage;
  const approxDays =
    parsed.daysInMonth && parsed.daysInMonth >= 28 && parsed.daysInMonth <= 31
      ? parsed.daysInMonth
      : 31;
  return {
    ...parsed,
    rows: (parsed.rows || []).map((r) => hydrateRowDailyMarks(r, approxDays)),
  };
}

async function extractPageWithHelium(
  ai: GoogleGenAI,
  mimeType: string,
  base64Data: string,
  pageNumber: number,
  fileName: string,
  correctionPrompt?: string
): Promise<ExtractedServerPage> {
  const promptText = correctionPrompt
    ? correctionPrompt
    : `Digitize page ${pageNumber} of "${fileName}". Extract every populated employee row strictly along its horizontal grid lines (Sr. No., Emp. Id., Name, Father's Name, exact Desig. code, week-by-week marks w1/w2/w3/w4 including double-duty "P/P" marks written slightly above or below cells, and exact handwritten far-right TOTAL), plus header metadata and any bottom Summary box.`;

  // Try gemini-helium (low thinking: fast + high accuracy) unless in Free-Tier 429 cooldown
  if (Date.now() >= heliumCooldownUntil) {
    try {
      return await callModelForPage(ai, 'gemini-helium', 'low', mimeType, base64Data, promptText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('429') || msg.includes('Rate limit') || msg.includes('RESOURCE_EXHAUSTED')) {
        // Avoid wasting retries when daily quota is reached
        heliumCooldownUntil = Date.now() + 30 * 60 * 1000;
        console.warn(`[OCR] gemini-helium quota hit on p.${pageNumber}; falling back to gemini-3.5-flash-lite.`);
      } else {
        console.warn(`[OCR] gemini-helium unavailable on p.${pageNumber} (${msg.slice(0, 120)}); falling back to gemini-3.5-flash-lite.`);
      }
    }
  }

  // Fallback high-quota model: gemini-3.5-flash-lite with medium thinking
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await callModelForPage(
        ai,
        'gemini-3.5-flash-lite',
        attempt === 0 ? 'medium' : 'low',
        mimeType,
        base64Data,
        promptText
      );
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('timeout') ||
        msg.includes('ETIMEDOUT');
      if (attempt === 0 && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function scoreRowMismatch(row: ExtractedServerRow, daysInMonth: number): {
  counted: number;
  source: number;
  diff: number;
  badTotal: boolean;
} {
  let counted = 0;
  for (let d = 1; d <= 31; d++) {
    const raw = row.dailyMarks?.[d - 1] ?? (d > daysInMonth ? '-' : '');
    const norm = normalizeRawMarkServer(raw, d, daysInMonth);
    counted += getDutyValueServer(norm);
  }
  const rawSource = Number(row.sourceTotalPresent);
  const badTotal = !Number.isFinite(rawSource) || rawSource < 0 || rawSource > 62;
  const source = badTotal ? counted : rawSource;
  return {
    counted,
    source,
    diff: Math.abs(counted - source),
    badTotal,
  };
}

function sanitizeExtractedRow(
  row: ExtractedServerRow,
  pageNumber: number,
  daysInMonth: number
): ExtractedServerRow {
  const dailyMarks: string[] = [];
  for (let d = 1; d <= 31; d++) {
    const raw = row.dailyMarks?.[d - 1] ?? (d > daysInMonth ? '-' : '');
    dailyMarks.push(normalizeRawMarkServer(raw, d, daysInMonth));
  }
  const rawSource = Number(row.sourceTotalPresent);
  const safeSource =
    Number.isFinite(rawSource) && rawSource >= 0 && rawSource <= 62
      ? rawSource
      : dailyMarks.reduce((acc, m) => acc + getDutyValueServer(m), 0);

  return {
    ...row,
    pageNumber,
    rawDesignation: String(row.designation || '').trim(),
    designation: normalizeServerDesignation(row.designation),
    dailyMarks,
    sourceTotalPresent: safeSource,
  };
}

app.post('/api/attendance/ocr', async (req, res) => {
  try {
    const body = (req.body || {}) as OcrRequestBody;
    const { fileBase64, mimeType, fileName } = body;

    if (!fileBase64 || typeof fileBase64 !== 'string') {
      res.status(400).json({ error: 'Missing fileBase64 payload for attendance OCR.' });
      return;
    }

    const cleanBase64 = fileBase64.includes(',')
      ? fileBase64.split(',').pop() || ''
      : fileBase64;

    if (!cleanBase64) {
      res.status(400).json({ error: 'Uploaded file content is empty.' });
      return;
    }

    const normalizedMime = normalizeMimeType(mimeType || '', fileName);
    if (
      !SUPPORTED_IMAGE_MIMES.has(normalizedMime) &&
      normalizedMime !== 'application/pdf'
    ) {
      res.status(400).json({
        error: `Unsupported file type "${mimeType || 'unknown'}". Please upload a PDF, JPG, PNG, or WEBP attendance sheet.`,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to enable AI attendance OCR.',
      });
      return;
    }

    const safeFileName = fileName || 'attendance_sheet';

    // Step 1: Split PDF into individual upright pages (or use single image)
    const pagesToProcess =
      normalizedMime === 'application/pdf'
        ? await splitAndOrientPdfPages(ai, cleanBase64)
        : [{ pageNumber: 1, base64: cleanBase64, mimeType: normalizedMime }];

    // Step 2: Run Pass-1 high-accuracy OCR per page with bounded concurrency (2)
    const pageResults: Array<{
      pageNumber: number;
      base64: string;
      mimeType: string;
      data: ExtractedServerPage;
    }> = [];

    for (let i = 0; i < pagesToProcess.length; i += 2) {
      const chunk = pagesToProcess.slice(i, i + 2);
      const chunkOut = await Promise.all(
        chunk.map(async (p) => {
          const data = await extractPageWithHelium(
            ai,
            p.mimeType,
            p.base64,
            p.pageNumber,
            safeFileName
          );
          return { ...p, data };
        })
      );
      pageResults.push(...chunkOut);
    }

    // Merge metadata across pages (Page 1 takes priority where populated)
    let clientName = '';
    let siteName = '';
    let state = '';
    let unitCode = '';
    let reportingPeriod = '';
    let daysInMonth = 31;
    let fieldOfficerName = '';
    let fieldOfficerMobile = '';
    let summaryNote = '';
    let summaryTotalDuty: number | undefined;
    let designationSummary: ExtractedSummaryEntry[] = [];

    for (const pr of pageResults) {
      const d = pr.data;
      if (!clientName && d.clientName?.trim()) clientName = d.clientName.trim();
      if (!siteName && d.siteName?.trim()) siteName = d.siteName.trim();
      if (!state && d.state?.trim()) state = d.state.trim();
      if (!unitCode && d.unitCode?.trim()) unitCode = d.unitCode.trim();
      if (!reportingPeriod && d.reportingPeriod?.trim()) reportingPeriod = d.reportingPeriod.trim();
      if (!fieldOfficerName && d.fieldOfficerName?.trim()) fieldOfficerName = d.fieldOfficerName.trim();
      if (!fieldOfficerMobile && d.fieldOfficerMobile?.trim()) fieldOfficerMobile = d.fieldOfficerMobile.trim();
      if (!summaryNote && d.summaryNote?.trim()) summaryNote = d.summaryNote.trim();
      if (d.summaryTotalDuty && Number(d.summaryTotalDuty) > 0 && !summaryTotalDuty) {
        summaryTotalDuty = Number(d.summaryTotalDuty);
      }
      if (Array.isArray(d.designationSummary) && d.designationSummary.length > 0 && designationSummary.length === 0) {
        designationSummary = d.designationSummary.map((entry) => ({
          designation: normalizeServerDesignation(entry.designation),
          headcount: Number(entry.headcount) || 0,
          totalDuty: Number(entry.totalDuty) || 0,
        }));
      }
    }

    // Infer daysInMonth cleanly from reportingPeriod if possible (e.g., Nov-26 -> 30, or allow 31 if sheet prints 31 active marks)
    const detectedMaxActiveDay = pageResults.reduce((maxD, pr) => {
      for (const row of pr.data.rows || []) {
        if (row.dailyMarks?.[30] && String(row.dailyMarks[30]).trim() && String(row.dailyMarks[30]).trim() !== '-') {
          return 31;
        }
      }
      return maxD;
    }, 30);
    daysInMonth = detectedMaxActiveDay;

    // Step 3: Pass-2 automatic reconciliation on any page with mismatched row totals or grand-total bleed
    const finalRows: ExtractedServerRow[] = [];
    for (const pr of pageResults) {
      let pageRows = Array.isArray(pr.data.rows) ? pr.data.rows : [];
      const mismatchedDescriptors: string[] = [];

      for (const r of pageRows) {
        const check = scoreRowMismatch(r, daysInMonth);
        if (check.badTotal || check.diff > 0.01) {
          const delta = Math.round((check.source - check.counted) * 100) / 100;
          const hint = check.badTotal
            ? 'invalid TOTAL (must be 0..62, never sheet grand total)'
            : delta > 0
              ? `MISSING +${delta} duty (look closely below/above cells for extra smaller "P" double-duty P/P marks!)`
              : `OVER by ${Math.abs(delta)} (re-check dash "-" or blank cells that MUST be "A", not "P"!)`;
          mismatchedDescriptors.push(
            `Sr ${r.srNo || '?'} | Emp ${r.empCode} (${r.employeeName}): counted=${check.counted} vs handwritten TOTAL=${r.sourceTotalPresent} -> ${hint}`
          );
        }
      }

      if (mismatchedDescriptors.length > 0) {
        try {
          const verifyPrompt = [
            `RE-VERIFICATION PASS for page ${pr.pageNumber} of "${safeFileName}".`,
            `In Pass 1, the following row(s) had a mismatch between counted daily marks and the handwritten TOTAL column:`,
            ...mismatchedDescriptors,
            `Please re-read ALL rows on this page VERY carefully:`,
            `- Check EVERY column header 1 to 31 so late starters with leading dashes ("-") are marked "A" in those leading columns and NOT shifted left.`,
            `- Look closely ABOVE, INSIDE, and BELOW each day box for a second smaller "P" indicating a double duty ("P/P", counts as 2)!`,
            `- Confirm every dash ("-") and blank cell is output as "A" (Absent = 0), NEVER "P".`,
            `- Confirm each row's exact handwritten TOTAL digit (never put a sheet grand total inside a single row!).`,
            `- Confirm exact Desig. column ("SSO", "ASO", "SO", "S/Sup", "LG", or "SG").`,
          ].join('\n');

          const pass2 = await extractPageWithHelium(
            ai,
            pr.mimeType,
            pr.base64,
            pr.pageNumber,
            safeFileName,
            verifyPrompt
          );
          const p2Rows = Array.isArray(pass2.rows) ? pass2.rows : [];

          if (p2Rows.length >= pageRows.length) {
            const p1MismatchSum = pageRows.reduce((sum, r) => {
              const sc = scoreRowMismatch(r, daysInMonth);
              return sum + (sc.badTotal ? 100 : sc.diff);
            }, 0);
            const p2MismatchSum = p2Rows.reduce((sum, r) => {
              const sc = scoreRowMismatch(r, daysInMonth);
              return sum + (sc.badTotal ? 100 : sc.diff);
            }, 0);
            if (p2MismatchSum < p1MismatchSum) {
              pageRows = p2Rows;
            } else {
              // Merge per-row improvements where Pass 2 resolved an individual row mismatch
              const p2ByCode = new Map<string, ExtractedServerRow>();
              p2Rows.forEach((r) => p2ByCode.set(String(r.empCode || '').trim(), r));
              pageRows = pageRows.map((r) => {
                const candidate = p2ByCode.get(String(r.empCode || '').trim());
                if (!candidate) return r;
                const s1 = scoreRowMismatch(r, daysInMonth);
                const s2 = scoreRowMismatch(candidate, daysInMonth);
                if (s1.badTotal && !s2.badTotal) return candidate;
                if (s2.diff < s1.diff) return candidate;
                return r;
              });
            }
          }
        } catch (reconcileErr) {
          console.warn(
            `[OCR Pass-2 Warning p.${pr.pageNumber}]:`,
            reconcileErr instanceof Error ? reconcileErr.message : reconcileErr
          );
        }
      }

      for (const r of pageRows) {
        finalRows.push(sanitizeExtractedRow(r, pr.pageNumber, daysInMonth));
      }
    }

    if (finalRows.length === 0) {
      res.status(422).json({
        error: 'Could not detect structured attendance rows in this document.',
      });
      return;
    }

    // Sort strictly by numeric Sr. No. then pageNumber
    finalRows.sort((a, b) => {
      const sa = Number(String(a.srNo || '').replace(/\D/g, ''));
      const sb = Number(String(b.srNo || '').replace(/\D/g, ''));
      if (Number.isFinite(sa) && sa > 0 && Number.isFinite(sb) && sb > 0) {
        return sa - sb;
      }
      return (a.pageNumber || 1) - (b.pageNumber || 1);
    });

    // Deduplicate identical empCode rows only if duplicate page read occurred
    const dedupedRows: ExtractedServerRow[] = [];
    const seenKeys = new Set<string>();
    for (const r of finalRows) {
      const key = `${String(r.empCode || '').trim().toUpperCase()}|${String(r.employeeName || '').trim().toUpperCase()}`;
      if (r.empCode && seenKeys.has(key)) continue;
      if (r.empCode) seenKeys.add(key);
      dedupedRows.push(r);
    }

    res.json({
      success: true,
      data: {
        unitCode: unitCode || undefined,
        clientName: clientName || 'Uploaded Client Muster',
        siteName: siteName || 'Site Deployment Unit',
        state: state || 'Uttar Pradesh',
        reportingPeriod: reportingPeriod || 'Current Period',
        daysInMonth,
        fieldOfficerName: fieldOfficerName || undefined,
        fieldOfficerMobile: fieldOfficerMobile || undefined,
        summaryNote: summaryNote || undefined,
        summaryTotalDuty,
        designationSummary,
        totalPages: pagesToProcess.length,
        rows: dedupedRows,
      },
    });
  } catch (err) {
    console.error('[Attendance OCR Error]:', err);
    const message = err instanceof Error ? err.message : 'Failed to process attendance document.';

    if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Invalid or unauthorized GEMINI_API_KEY. Please verify your key in Settings > Secrets.',
      });
      return;
    }

    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'AI OCR rate limit reached temporarily. Please wait a moment and try again.',
      });
      return;
    }

    res.status(500).json({ error: message });
  }
});

// ============================================================================
// SERVER-SIDE RBAC AUTH, MASTER ADMIN USER MANAGEMENT & PAY REGISTER WORKFLOW
// ============================================================================

type ServerUserRole =
  | 'MASTER_ADMIN'
  | 'PAYROLL_OFFICER'
  | 'ATTENDANCE_OFFICER'
  | 'COMPLIANCE_OFFICER'
  | 'VIEWER';

interface StoredUserRecord {
  id: string;
  name: string;
  email: string;
  role: ServerUserRole;
  allowedModules: string[];
  assignedUnits: string[];
  isActive: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  createdBy: string;
  lastLoginAt?: string;
}

interface StoredBatchRecord {
  id: string;
  title: string;
  salMonth: string;
  sourceFileName: string;
  createdAt: string;
  createdBy: string;
  status:
    | 'DRAFT_PAYROLL'
    | 'SENT_TO_ATTENDANCE_VERIFICATION'
    | 'RETURNED_FOR_CORRECTION'
    | 'ATTENDANCE_VERIFIED'
    | 'FINAL_PROCESSED';
  rows: Array<{ rowId: string; fields: Record<string, string> }>;
  unitVerifications: Record<
    string,
    {
      unitCode: string;
      unitName: string;
      employeeCount: number;
      payrollVerified: boolean;
      payrollVerifiedBy?: string;
      payrollVerifiedAt?: string;
      attendanceVerified: boolean;
      attendanceVerifiedBy?: string;
      attendanceVerifiedAt?: string;
      attendanceNote?: string;
    }
  >;
  sentToAttendanceAt?: string;
  sentToAttendanceBy?: string;
  attendanceVerifiedAt?: string;
  attendanceVerifiedBy?: string;
  attendanceRemarks?: string;
  finalProcessedAt?: string;
  finalProcessedBy?: string;
  history: Array<{
    id: string;
    action: string;
    actorName: string;
    actorEmail: string;
    actorRole: string;
    timestamp: string;
    note?: string;
  }>;
}

interface PersistentStore {
  users: StoredUserRecord[];
  payRegisterBatches: StoredBatchRecord[];
}

const DATA_DIR = path.join(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'bcl-auth-store.json');
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'shyamswami85@gmail.com')
  .trim()
  .toLowerCase();
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const ALL_MODULES = [
  'data-sources',
  'employees',
  'attendance',
  'attendance-ocr',
  'payroll',
  'payroll-audit',
  'reconciliation',
  'statutory-registers',
  'challans',
  'client-rates',
  'dashboard',
  'observations',
  'audit-logs',
  'admin-users',
];

const VALID_ROLES = new Set<ServerUserRole>([
  'MASTER_ADMIN',
  'PAYROLL_OFFICER',
  'ATTENDANCE_OFFICER',
  'COMPLIANCE_OFFICER',
  'VIEWER',
]);

function loadStore(): PersistentStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        payRegisterBatches: Array.isArray(parsed.payRegisterBatches)
          ? parsed.payRegisterBatches
          : [],
      };
    }
  } catch (err) {
    console.error('[Store Load Warning]:', err);
  }
  return { users: [], payRegisterBatches: [] };
}

let store: PersistentStore = loadStore();

function saveStore() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch (err) {
    console.error('[Store Save Error]:', err);
  }
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function sanitizeUser(u: StoredUserRecord) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    allowedModules: u.allowedModules,
    assignedUnits: u.assignedUnits,
    isActive: u.isActive,
    createdAt: u.createdAt,
    createdBy: u.createdBy,
    lastLoginAt: u.lastLoginAt,
  };
}

function signSessionToken(payload: {
  userId: string;
  email: string;
  role: ServerUserRole;
  authMode: 'ENV_ADMIN' | 'ACCOUNT';
}): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(token: string) {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed as {
      userId: string;
      email: string;
      role: ServerUserRole;
      authMode: 'ENV_ADMIN' | 'ACCOUNT';
      exp: number;
    };
  } catch {
    return null;
  }
}

interface AuthedUserInfo {
  id: string;
  name: string;
  email: string;
  role: ServerUserRole;
  allowedModules: string[];
  assignedUnits: string[];
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  lastLoginAt?: string;
  authMode: 'ENV_ADMIN' | 'ACCOUNT';
}

function getEnvAdminUser(): AuthedUserInfo {
  return {
    id: 'MASTER-ENV',
    name: 'Master Admin (Developer)',
    email: DEFAULT_ADMIN_EMAIL,
    role: 'MASTER_ADMIN',
    allowedModules: ALL_MODULES,
    assignedUnits: ['ALL'],
    isActive: true,
    createdAt: new Date().toISOString().slice(0, 10),
    createdBy: 'SYSTEM_ENV',
    authMode: 'ENV_ADMIN',
  };
}

function getRequestUser(req: express.Request): AuthedUserInfo | null {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const claims = verifySessionToken(token);
  if (!claims) return null;

  if (claims.authMode === 'ENV_ADMIN') {
    return getEnvAdminUser();
  }
  const found = store.users.find((u) => u.id === claims.userId && u.isActive);
  if (!found) return null;
  return { ...sanitizeUser(found), authMode: 'ACCOUNT' };
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as express.Request & { authUser: AuthedUserInfo }).authUser = user;
  next();
}

function getAuthedUser(req: express.Request): AuthedUserInfo {
  return (req as express.Request & { authUser: AuthedUserInfo }).authUser;
}

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function hasMasterAdminAccount(): boolean {
  return store.users.some((u) => u.role === 'MASTER_ADMIN' && u.isActive);
}

function getSafeModules(modules: unknown, role: ServerUserRole): string[] {
  if (role === 'MASTER_ADMIN') return ALL_MODULES;
  if (!Array.isArray(modules)) return [];
  return Array.from(
    new Set(
      modules
        .filter((m): m is string => typeof m === 'string')
        .filter((m) => ALL_MODULES.includes(m))
        .filter((m) => m !== 'admin-users')
    )
  );
}

function getSafeUnits(units: unknown): string[] {
  if (!Array.isArray(units)) return ['ALL'];
  const clean = units
    .map((u) => String(u).trim().toUpperCase())
    .filter((u) => u.length > 0);
  return clean.length > 0 ? Array.from(new Set(clean)) : ['ALL'];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(field);
      field = '';
    } else {
      field += ch;
    }
  }
  result.push(field);
  return result;
}

const REFERENCE_PR_PATH = path.join(
  __dirname,
  'public',
  'assets',
  'aistudio',
  'Pay_Register__PR__CSV_da867339.csv'
);

// Public auth status check
app.get('/api/auth/status', (_req, res) => {
  const envAdminConfigured = isEnvAdminConfigured();
  res.json({
    needsBootstrap: !envAdminConfigured && !hasMasterAdminAccount(),
    envAdminConfigured,
    defaultAdminEmail: DEFAULT_ADMIN_EMAIL,
    userCount: store.users.length,
  });
});

// One-time Master / Admin first-run setup (locks permanently once claimed or when ADMIN_PASSWORD env is set)
app.post('/api/auth/bootstrap', (req, res) => {
  if (isEnvAdminConfigured()) {
    res.status(403).json({
      error: 'Master Admin password is managed via environment secrets (ADMIN_PASSWORD).',
    });
    return;
  }
  if (hasMasterAdminAccount()) {
    res.status(409).json({
      error: 'Master Admin account is already claimed. Please sign in normally.',
    });
    return;
  }

  const { name, email, password } = (req.body || {}) as {
    name?: string;
    email?: string;
    password?: string;
  };
  const cleanEmail = String(email || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  const cleanName = String(name || 'Master Admin (Developer)').trim();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    res.status(400).json({ error: 'Valid Master Admin email is required.' });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const { salt, hash } = hashPassword(cleanPassword);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const masterUser: StoredUserRecord = {
    id: `USR-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    role: 'MASTER_ADMIN',
    allowedModules: ALL_MODULES,
    assignedUnits: ['ALL'],
    isActive: true,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: now,
    createdBy: 'FIRST_RUN_SETUP',
    lastLoginAt: now,
  };

  store.users.push(masterUser);
  saveStore();

  const token = signSessionToken({
    userId: masterUser.id,
    email: masterUser.email,
    role: masterUser.role,
    authMode: 'ACCOUNT',
  });

  res.status(201).json({
    token,
    user: sanitizeUser(masterUser),
    authMode: 'ACCOUNT',
  });
});

// Unified Login (Master Admin + Officer Accounts)
app.post('/api/auth/login', (req, res) => {
  const { email, password } = (req.body || {}) as {
    email?: string;
    password?: string;
  };
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  // Check environment ADMIN_PASSWORD first (always overrides fallback hash)
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass && cleanEmail === DEFAULT_ADMIN_EMAIL) {
    const a = Buffer.from(cleanPassword);
    const b = Buffer.from(envPass);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      const user = getEnvAdminUser();
      const token = signSessionToken({
        userId: user.id,
        email: user.email,
        role: user.role,
        authMode: 'ENV_ADMIN',
      });
      res.json({ token, user, authMode: 'ENV_ADMIN' });
      return;
    }
  }

  const found = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!found || !found.isActive) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (!verifyPassword(cleanPassword, found.passwordSalt, found.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  found.lastLoginAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  saveStore();

  const token = signSessionToken({
    userId: found.id,
    email: found.email,
    role: found.role,
    authMode: 'ACCOUNT',
  });
  res.json({ token, user: sanitizeUser(found), authMode: 'ACCOUNT' });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = getAuthedUser(req);
  res.json({ user, authMode: user.authMode });
});

// Master Admin User Management CRUD
app.get('/api/admin/users', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (actor.role !== 'MASTER_ADMIN') {
    res.status(403).json({ error: 'Only Master / Admin can view user accounts.' });
    return;
  }
  res.json({ users: store.users.map(sanitizeUser) });
});

app.post('/api/admin/users', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (actor.role !== 'MASTER_ADMIN') {
    res.status(403).json({ error: 'Only Master / Admin can create officer accounts.' });
    return;
  }

  const { name, email, password, role, allowedModules, assignedUnits } = (req.body || {}) as {
    name?: string;
    email?: string;
    password?: string;
    role?: ServerUserRole;
    allowedModules?: string[];
    assignedUnits?: string[];
  };

  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanRole: ServerUserRole =
    role && VALID_ROLES.has(role) ? role : 'VIEWER';

  if (!cleanName) {
    res.status(400).json({ error: 'Officer full name is required.' });
    return;
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    res.status(400).json({ error: 'Valid officer email is required.' });
    return;
  }
  if (cleanPassword.length < 8) {
    res.status(400).json({ error: 'Assigned password must be at least 8 characters.' });
    return;
  }
  if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { salt, hash } = hashPassword(cleanPassword);
  const created: StoredUserRecord = {
    id: `USR-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    name: cleanName,
    email: cleanEmail,
    role: cleanRole,
    allowedModules: getSafeModules(allowedModules, cleanRole),
    assignedUnits: getSafeUnits(assignedUnits),
    isActive: true,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    createdBy: actor.email,
  };

  store.users.push(created);
  saveStore();
  res.status(201).json({ user: sanitizeUser(created) });
});

app.patch('/api/admin/users/:id', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (actor.role !== 'MASTER_ADMIN') {
    res.status(403).json({ error: 'Only Master / Admin can modify officer accounts.' });
    return;
  }

  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  const { name, role, allowedModules, assignedUnits, isActive, newPassword } = (req.body || {}) as {
    name?: string;
    role?: ServerUserRole;
    allowedModules?: string[];
    assignedUnits?: string[];
    isActive?: boolean;
    newPassword?: string;
  };

  if (typeof name === 'string' && name.trim()) {
    target.name = name.trim();
  }
  if (role && VALID_ROLES.has(role)) {
    target.role = role;
  }
  if (allowedModules !== undefined) {
    target.allowedModules = getSafeModules(allowedModules, target.role);
  }
  if (assignedUnits !== undefined) {
    target.assignedUnits = getSafeUnits(assignedUnits);
  }
  if (typeof isActive === 'boolean') {
    if (target.id === actor.id && !isActive) {
      res.status(400).json({ error: 'You cannot deactivate your own active admin account.' });
      return;
    }
    target.isActive = isActive;
  }
  if (typeof newPassword === 'string' && newPassword.length > 0) {
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const hashed = hashPassword(newPassword);
    target.passwordSalt = hashed.salt;
    target.passwordHash = hashed.hash;
  }

  saveStore();
  res.json({ user: sanitizeUser(target) });
});

app.delete('/api/admin/users/:id', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (actor.role !== 'MASTER_ADMIN') {
    res.status(403).json({ error: 'Only Master / Admin can delete accounts.' });
    return;
  }
  const idx = store.users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  const target = store.users[idx];
  if (target.id === actor.id || target.role === 'MASTER_ADMIN') {
    res.status(400).json({ error: 'Cannot delete a Master / Admin account.' });
    return;
  }
  store.users.splice(idx, 1);
  saveStore();
  res.json({ success: true });
});

// Stream Reference Pay Register CSV Unit Index (avoids shipping 6.3MB raw CSV to browser)
app.get('/api/pay-register/reference-units', requireAuth, async (req, res) => {
  const actor = getAuthedUser(req);
  if (
    actor.role !== 'MASTER_ADMIN' &&
    !actor.allowedModules.includes('payroll') &&
    !actor.allowedModules.includes('attendance')
  ) {
    res.status(403).json({ error: 'You do not have access to Pay Register reference units.' });
    return;
  }
  if (!fs.existsSync(REFERENCE_PR_PATH)) {
    res.json({ units: [] });
    return;
  }

  try {
    const unitMap = new Map<
      string,
      {
        unitCode: string;
        unitName: string;
        stateName: string;
        salMonth: string;
        employeeCount: number;
        totalNetPay: number;
      }
    >();

    const rl = readline.createInterface({
      input: fs.createReadStream(REFERENCE_PR_PATH, { encoding: 'utf8' }),
      crlfDelay: Infinity,
    });

    let headers: string[] = [];
    let unitIdx = 0;
    let nameIdx = 2;
    let stateIdx = 3;
    let netIdx = 89;
    let monthIdx = 104;

    for await (const rawLine of rl) {
      if (!rawLine.trim()) continue;
      if (headers.length === 0) {
        headers = splitCsvLine(rawLine.replace(/^\uFEFF/, '')).map((h) => h.trim());
        unitIdx = headers.indexOf('UNITCODE');
        nameIdx = headers.indexOf('UNITNAME');
        stateIdx = headers.indexOf('StateName');
        netIdx = headers.indexOf('Net Pay');
        monthIdx = headers.indexOf('SalMonth');
        continue;
      }
      const cols = splitCsvLine(rawLine);
      const unitCode = (cols[unitIdx] || '').trim();
      if (!unitCode) continue;
      const existing = unitMap.get(unitCode);
      const netVal = Number(String(cols[netIdx] || '0').replace(/,/g, '')) || 0;
      if (existing) {
        existing.employeeCount += 1;
        existing.totalNetPay += netVal;
      } else {
        unitMap.set(unitCode, {
          unitCode,
          unitName: (cols[nameIdx] || '').trim() || `Unit ${unitCode}`,
          stateName: (cols[stateIdx] || '').trim(),
          salMonth: (cols[monthIdx] || '').trim() || 'Nov-26',
          employeeCount: 1,
          totalNetPay: netVal,
        });
      }
    }

    const units = Array.from(unitMap.values())
      .map((u) => ({ ...u, totalNetPay: Math.round(u.totalNetPay) }))
      .sort((a, b) => a.unitCode.localeCompare(b.unitCode, undefined, { numeric: true }));

    res.json({ units: units.slice(0, 120), totalUnits: units.length });
  } catch (err) {
    console.error('[Reference PR Scan Error]:', err);
    res.status(500).json({ error: 'Failed to read reference Pay Register CSV.' });
  }
});

// Load selected unit rows from Reference Pay Register CSV into workflow
app.post('/api/pay-register/load-reference-unit', requireAuth, async (req, res) => {
  const actor = getAuthedUser(req);
  if (actor.role !== 'MASTER_ADMIN' && actor.role !== 'PAYROLL_OFFICER') {
    res.status(403).json({ error: 'Only Payroll Officer or Master Admin can import Pay Register units.' });
    return;
  }

  const { unitCodes, title } = (req.body || {}) as {
    unitCodes?: string[];
    title?: string;
  };
  const selectedSet = new Set(
    Array.isArray(unitCodes)
      ? unitCodes.map((u) => String(u).trim()).filter(Boolean)
      : []
  );
  if (selectedSet.size === 0) {
    res.status(400).json({ error: 'Select at least one unit code to load.' });
    return;
  }
  if (!fs.existsSync(REFERENCE_PR_PATH)) {
    res.status(404).json({ error: 'Reference Pay Register CSV not found on server.' });
    return;
  }

  try {
    const rl = readline.createInterface({
      input: fs.createReadStream(REFERENCE_PR_PATH, { encoding: 'utf8' }),
      crlfDelay: Infinity,
    });

    let headers: string[] = [];
    let unitIdx = 0;
    const rows: Array<{ rowId: string; fields: Record<string, string> }> = [];
    let rowCounter = 0;

    for await (const rawLine of rl) {
      if (!rawLine.trim()) continue;
      if (headers.length === 0) {
        headers = splitCsvLine(rawLine.replace(/^\uFEFF/, '')).map((h) => h.trim());
        unitIdx = headers.indexOf('UNITCODE');
        continue;
      }
      const cols = splitCsvLine(rawLine);
      const uCode = (cols[unitIdx] || '').trim();
      if (!selectedSet.has(uCode)) continue;
      if (rows.length >= 250) break;

      const fields: Record<string, string> = {};
      headers.forEach((h, i) => {
        fields[h] = (cols[i] ?? '').trim();
      });
      rowCounter += 1;
      rows.push({
        rowId: `PR-REF-${Date.now()}-${rowCounter}`,
        fields,
      });
    }

    if (rows.length === 0) {
      res.status(404).json({ error: 'No rows found for the selected unit code(s).' });
      return;
    }

    const unitVerifications: StoredBatchRecord['unitVerifications'] = {};
    rows.forEach((r) => {
      const uc = r.fields.UNITCODE || 'DEFAULT';
      const un = r.fields.UNITNAME || `Unit ${uc}`;
      if (!unitVerifications[uc]) {
        unitVerifications[uc] = {
          unitCode: uc,
          unitName: un,
          employeeCount: 0,
          payrollVerified: false,
          attendanceVerified: false,
        };
      }
      unitVerifications[uc].employeeCount += 1;
    });

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const salMonth = rows[0].fields.SalMonth || 'Nov-26';
    const batch: StoredBatchRecord = {
      id: `PRB-${Date.now()}`,
      title:
        (title || '').trim() ||
        `Pay Register (${Array.from(selectedSet).slice(0, 3).join(', ')}) - ${salMonth}`,
      salMonth,
      sourceFileName: 'Pay_Register_PR_CSV (Reference)',
      createdAt: now,
      createdBy: actor.email,
      status: 'DRAFT_PAYROLL',
      rows,
      unitVerifications,
      history: [
        {
          id: `WF-${Date.now()}`,
          action: 'IMPORTED_REFERENCE_UNITS',
          actorName: actor.name,
          actorEmail: actor.email,
          actorRole: actor.role,
          timestamp: now,
          note: `Loaded ${rows.length} row(s) across ${Object.keys(unitVerifications).length} unit(s).`,
        },
      ],
    };

    store.payRegisterBatches.unshift(batch);
    saveStore();
    res.status(201).json({ batch });
  } catch (err) {
    console.error('[Reference PR Load Error]:', err);
    res.status(500).json({ error: 'Failed to load selected unit rows from CSV.' });
  }
});

// List Pay Register batches
app.get('/api/pay-register/batches', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (
    actor.role !== 'MASTER_ADMIN' &&
    !actor.allowedModules.includes('payroll') &&
    !actor.allowedModules.includes('attendance') &&
    !actor.allowedModules.includes('audit-logs')
  ) {
    res.json({ batches: [] });
    return;
  }

  const allUnits = actor.assignedUnits.includes('ALL');
  const allowedUnitSet = new Set(actor.assignedUnits.map((u) => u.toUpperCase()));
  const filtered = allUnits
    ? store.payRegisterBatches
    : store.payRegisterBatches.filter((b) =>
        Object.keys(b.unitVerifications).some((uc) =>
          allowedUnitSet.has(uc.toUpperCase())
        )
      );

  res.json({ batches: filtered });
});

// Create Pay Register batch (from OCR handoff or CSV upload)
app.post('/api/pay-register/batches', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  if (
    actor.role !== 'MASTER_ADMIN' &&
    actor.role !== 'PAYROLL_OFFICER' &&
    actor.role !== 'ATTENDANCE_OFFICER'
  ) {
    res.status(403).json({ error: 'Insufficient role permissions to create Pay Register batches.' });
    return;
  }

  const body = (req.body || {}) as Partial<StoredBatchRecord>;
  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    res.status(400).json({ error: 'At least one Pay Register row is required.' });
    return;
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const unitVerifications: StoredBatchRecord['unitVerifications'] = {};
  body.rows.forEach((r) => {
    const uc = (r.fields?.UNITCODE || 'DEFAULT').trim();
    const un = (r.fields?.UNITNAME || `Unit ${uc}`).trim();
    if (!unitVerifications[uc]) {
      unitVerifications[uc] = {
        unitCode: uc,
        unitName: un,
        employeeCount: 0,
        payrollVerified: false,
        attendanceVerified: false,
      };
    }
    unitVerifications[uc].employeeCount += 1;
  });

  const batch: StoredBatchRecord = {
    id: `PRB-${Date.now()}`,
    title: String(body.title || 'Pay Register Batch').trim(),
    salMonth: String(body.salMonth || 'Nov-26').trim(),
    sourceFileName: String(body.sourceFileName || 'Generated_Pay_Register.csv').trim(),
    createdAt: now,
    createdBy: actor.email,
    status: 'DRAFT_PAYROLL',
    rows: body.rows.slice(0, 500),
    unitVerifications,
    history: [
      {
        id: `WF-${Date.now()}`,
        action: 'BATCH_CREATED',
        actorName: actor.name,
        actorEmail: actor.email,
        actorRole: actor.role,
        timestamp: now,
        note: `Created Pay Register with ${body.rows.length} row(s) across ${Object.keys(unitVerifications).length} unit(s).`,
      },
    ],
  };

  store.payRegisterBatches.unshift(batch);
  saveStore();
  res.status(201).json({ batch });
});

// Role-Gated Pay Register Workflow Updates
app.put('/api/pay-register/batches/:id', requireAuth, (req, res) => {
  const actor = getAuthedUser(req);
  const batch = store.payRegisterBatches.find((b) => b.id === req.params.id);
  if (!batch) {
    res.status(404).json({ error: 'Pay Register batch not found.' });
    return;
  }

  const { action, rows, unitCode, verified, note } = (req.body || {}) as {
    action?:
      | 'UPDATE_ROWS'
      | 'TOGGLE_PAYROLL_UNIT_VERIFY'
      | 'SEND_TO_ATTENDANCE'
      | 'TOGGLE_ATTENDANCE_UNIT_VERIFY'
      | 'ATTENDANCE_APPROVE'
      | 'ATTENDANCE_RETURN'
      | 'FINAL_PROCESS';
    rows?: StoredBatchRecord['rows'];
    unitCode?: string;
    verified?: boolean;
    note?: string;
  };

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const isMaster = actor.role === 'MASTER_ADMIN';
  const isPayroll = actor.role === 'PAYROLL_OFFICER' || isMaster;
  const isAttendance = actor.role === 'ATTENDANCE_OFFICER' || isMaster;

  if (action === 'UPDATE_ROWS') {
    if (!isPayroll) {
      res.status(403).json({ error: 'Only Payroll Officer or Master Admin can edit pay register components.' });
      return;
    }
    if (batch.status === 'FINAL_PROCESSED') {
      res.status(400).json({ error: 'Final processed Pay Register cannot be edited.' });
      return;
    }
    if (Array.isArray(rows)) {
      batch.rows = rows.slice(0, 500);
      // Reset unit verifications if edited so officers must re-verify changed numbers
      Object.values(batch.unitVerifications).forEach((u) => {
        u.payrollVerified = false;
        u.attendanceVerified = false;
      });
      if (batch.status === 'ATTENDANCE_VERIFIED' || batch.status === 'SENT_TO_ATTENDANCE_VERIFICATION') {
        batch.status = 'DRAFT_PAYROLL';
      }
      batch.history.unshift({
        id: `WF-${Date.now()}`,
        action: 'COMPONENTS_EDITED',
        actorName: actor.name,
        actorEmail: actor.email,
        actorRole: actor.role,
        timestamp: now,
        note: note || 'Pay register components updated; verification reset.',
      });
    }
  } else if (action === 'TOGGLE_PAYROLL_UNIT_VERIFY') {
    if (!isPayroll) {
      res.status(403).json({ error: 'Only Payroll Officer or Master Admin can verify unit wage components.' });
      return;
    }
    if (!unitCode || !batch.unitVerifications[unitCode]) {
      res.status(400).json({ error: 'Valid unitCode is required.' });
      return;
    }
    const u = batch.unitVerifications[unitCode];
    u.payrollVerified = Boolean(verified);
    u.payrollVerifiedBy = verified ? actor.name : undefined;
    u.payrollVerifiedAt = verified ? now : undefined;
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: verified ? 'PAYROLL_UNIT_VERIFIED' : 'PAYROLL_UNIT_UNVERIFIED',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: `Unit ${unitCode} (${u.unitName}) components ${verified ? 'verified' : 're-opened'}.`,
    });
  } else if (action === 'SEND_TO_ATTENDANCE') {
    if (!isPayroll) {
      res.status(403).json({ error: 'Only Payroll Officer or Master Admin can send Pay Register for Attendance verification.' });
      return;
    }
    const units = Object.values(batch.unitVerifications);
    const allPayrollVerified = units.length > 0 && units.every((u) => u.payrollVerified);
    if (!allPayrollVerified) {
      res.status(400).json({
        error: 'Verify all components for every unit before sending back to Attendance Punching Officer.',
      });
      return;
    }
    batch.status = 'SENT_TO_ATTENDANCE_VERIFICATION';
    batch.sentToAttendanceAt = now;
    batch.sentToAttendanceBy = actor.name;
    units.forEach((u) => {
      u.attendanceVerified = false;
      u.attendanceVerifiedAt = undefined;
      u.attendanceVerifiedBy = undefined;
    });
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: 'SENT_TO_ATTENDANCE_VERIFICATION',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: note || `Sent all ${units.length} unit(s) back to Attendance Punching Officer for verification.`,
    });
  } else if (action === 'TOGGLE_ATTENDANCE_UNIT_VERIFY') {
    if (!isAttendance) {
      res.status(403).json({ error: 'Only Attendance Punching Officer or Master Admin can verify the wage register.' });
      return;
    }
    if (!unitCode || !batch.unitVerifications[unitCode]) {
      res.status(400).json({ error: 'Valid unitCode is required.' });
      return;
    }
    const u = batch.unitVerifications[unitCode];
    u.attendanceVerified = Boolean(verified);
    u.attendanceVerifiedBy = verified ? actor.name : undefined;
    u.attendanceVerifiedAt = verified ? now : undefined;
    if (typeof note === 'string') u.attendanceNote = note;
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: verified ? 'ATTENDANCE_UNIT_VERIFIED' : 'ATTENDANCE_UNIT_UNVERIFIED',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: `Unit ${unitCode} attendance, wages & deductions ${verified ? 'verified' : 're-opened'}.`,
    });
  } else if (action === 'ATTENDANCE_APPROVE') {
    if (!isAttendance) {
      res.status(403).json({ error: 'Only Attendance Punching Officer or Master Admin can approve the wage register.' });
      return;
    }
    if (batch.status !== 'SENT_TO_ATTENDANCE_VERIFICATION') {
      res.status(400).json({ error: 'This Pay Register is not currently awaiting Attendance Officer verification.' });
      return;
    }
    const units = Object.values(batch.unitVerifications);
    units.forEach((u) => {
      u.attendanceVerified = true;
      u.attendanceVerifiedBy = u.attendanceVerifiedBy || actor.name;
      u.attendanceVerifiedAt = u.attendanceVerifiedAt || now;
    });
    batch.status = 'ATTENDANCE_VERIFIED';
    batch.attendanceVerifiedAt = now;
    batch.attendanceVerifiedBy = actor.name;
    batch.attendanceRemarks = (note || '').trim() || 'Verified against muster attendance, wages & deductions.';
    batch.rows.forEach((r) => {
      r.fields.SalaryStatus = 'ATTENDANCE_VERIFIED';
    });
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: 'ATTENDANCE_VERIFIED',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: batch.attendanceRemarks,
    });
  } else if (action === 'ATTENDANCE_RETURN') {
    if (!isAttendance) {
      res.status(403).json({ error: 'Only Attendance Punching Officer or Master Admin can return the wage register.' });
      return;
    }
    batch.status = 'RETURNED_FOR_CORRECTION';
    batch.attendanceRemarks = (note || '').trim() || 'Returned by Attendance Officer for correction.';
    Object.values(batch.unitVerifications).forEach((u) => {
      u.payrollVerified = false;
      u.attendanceVerified = false;
    });
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: 'RETURNED_FOR_CORRECTION',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: batch.attendanceRemarks,
    });
  } else if (action === 'FINAL_PROCESS') {
    if (!isPayroll) {
      res.status(403).json({ error: 'Only Payroll Officer or Master Admin can finalize and process payroll.' });
      return;
    }
    if (batch.status !== 'ATTENDANCE_VERIFIED') {
      res.status(400).json({
        error: 'Pay Register must be verified by the Attendance Punching Officer before final processing.',
      });
      return;
    }
    batch.status = 'FINAL_PROCESSED';
    batch.finalProcessedAt = now;
    batch.finalProcessedBy = actor.name;
    batch.rows.forEach((r) => {
      r.fields.SalaryStatus = 'FINAL_PROCESSED';
    });
    batch.history.unshift({
      id: `WF-${Date.now()}`,
      action: 'FINAL_PROCESSED',
      actorName: actor.name,
      actorEmail: actor.email,
      actorRole: actor.role,
      timestamp: now,
      note: note || 'Final Pay Register approved & processed for Bank Transfer (BT) export.',
    });
  } else {
    res.status(400).json({ error: 'Unsupported workflow action.' });
    return;
  }

  saveStore();
  res.json({ batch });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(path.join(__dirname, 'dist'), {
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );

    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BCL HRMS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
