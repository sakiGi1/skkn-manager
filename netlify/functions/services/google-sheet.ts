/**
 * Google Sheets Service
 *
 * Fetches data from a publicly published Google Sheet via CSV export URL.
 *
 * Sheet format expected:
 *   Column 0 (or header "Mã"): Order code
 *   Column 1 (or header "Deadline"): Deadline date (DD/MM/YYYY)
 *   Column 2 (or header "Link Drive"): Google Drive URL
 */

export interface SheetRow {
  code: string;
  deadline: string; // YYYY-MM-DD
  fileUrl: string;
}

/**
 * Fetch and parse Google Sheet CSV data
 */
export async function fetchSheetRows(): Promise<SheetRow[]> {
  const sheetUrl = process.env.GOOGLE_SHEET_URL;
  if (!sheetUrl) {
    throw new Error(
      'GOOGLE_SHEET_URL is not configured. Set it to the CSV export URL of your Google Sheet.'
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(sheetUrl, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const csvText = await response.text();
    return parseSheetCSV(csvText);
  } catch (err) {
    clearTimeout(timeoutId);
    if ((err as Error).name === 'AbortError') {
      throw new Error('Timeout khi tải Google Sheet. Vui lòng kiểm tra URL và thử lại.');
    }
    throw err;
  }
}

/**
 * Parse CSV text into SheetRow array
 */
function parseSheetCSV(csvText: string): SheetRow[] {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return [];

  // Parse all lines into arrays
  const rows = lines.map(parseCSVLine);

  // Detect header row
  const firstRow = rows[0];
  const hasHeader = isHeaderRow(firstRow);

  let codeIdx = 0;
  let deadlineIdx = 1;
  let urlIdx = 2;

  if (hasHeader) {
    const headers = firstRow.map((h) => h.toLowerCase().trim());
    const ci = headers.findIndex((h) => h.includes('mã') || h.includes('code') || h.includes('id'));
    const di = headers.findIndex(
      (h) => h.includes('deadline') || h.includes('hạn') || h.includes('ngày') || h.includes('date')
    );
    const ui = headers.findIndex(
      (h) => h.includes('drive') || h.includes('link') || h.includes('url') || h.includes('file')
    );
    if (ci !== -1) codeIdx = ci;
    if (di !== -1) deadlineIdx = di;
    if (ui !== -1) urlIdx = ui;
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const results: SheetRow[] = [];

  for (const row of dataRows) {
    if (!row || row.length === 0) continue;

    const rawCode = (row[codeIdx] ?? '').trim();
    if (!rawCode) continue;

    // Smart detect deadline cell (finds dd/mm/yyyy pattern)
    let deadlineRaw = (row[deadlineIdx] ?? '').trim();
    if (!deadlineRaw.match(/\d/)) {
      const found = row.find((cell) => /\d{1,2}\/\d{1,2}/.test(cell));
      if (found) deadlineRaw = found.trim();
    }

    // Smart detect URL cell
    let fileUrl = (row[urlIdx] ?? '').trim();
    if (!fileUrl.startsWith('http')) {
      const found = row.find((cell) => cell.trim().startsWith('http'));
      if (found) fileUrl = found.trim();
    }

    results.push({
      code: rawCode,
      deadline: parseDeadlineDate(deadlineRaw),
      fileUrl,
    });
  }

  return results;
}

/**
 * Parse a CSV line respecting quoted fields
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let inQuote = false;
  let current = '';

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (ch === ',' && !inQuote) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Check if a row is a header row
 */
function isHeaderRow(row: string[]): boolean {
  if (!row || row.length === 0) return false;
  const first = row[0].toLowerCase().trim();
  return (
    first.includes('mã') ||
    first.includes('code') ||
    first.includes('id') ||
    first.includes('stt') ||
    first.includes('số')
  );
}

/**
 * Parse various date formats to YYYY-MM-DD
 * Handles: DD/MM/YYYY, DD/MM/YY, MM/DD/YYYY, YYYY-MM-DD
 */
function parseDeadlineDate(raw: string): string {
  if (!raw) return '';

  // Already in YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  // DD/MM/YYYY or DD/MM/YY
  const ddmmyyyy = raw.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (ddmmyyyy) {
    const d = ddmmyyyy[1].padStart(2, '0');
    const m = ddmmyyyy[2].padStart(2, '0');
    let y = ddmmyyyy[3] ? parseInt(ddmmyyyy[3], 10) : new Date().getFullYear();
    if (y < 100) y += 2000;
    return `${y}-${m}-${d}`;
  }

  return raw;
}
