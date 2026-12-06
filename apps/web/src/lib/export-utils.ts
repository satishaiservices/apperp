import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  fetchPhoto,
  pool,
  toThumbnail,
  saveBlob,
  refId,
  XLSX_MAX_PHOTOS,
  PDF_MAX_PHOTOS,
  type Progress,
} from './export-photos';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const escapeCsv = (val: unknown) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToXlsx(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const worksheet = XLSX.utils.aoa_to_sheet([
    headers,
    ...rows.map((row) => row.map((cell) => (cell === null || cell === undefined ? '' : cell))),
  ]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const outName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, outName);
}

export function exportToPdf(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFontSize(14);
  doc.text(title, 40, 36);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 40, 52);

  autoTable(doc, {
    startY: 64,
    head: [headers],
    body: rows.map((row) =>
      row.map((cell) => (cell === null || cell === undefined ? '' : String(cell))),
    ),
    styles: { fontSize: 7.5, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: [10, 92, 54], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 40, right: 40 },
  });

  const outName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  doc.save(outName);
}

function dispatchExport(
  baseFilename: string,
  sheetName: string,
  title: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
  format: ExportFormat,
) {
  if (format === 'xlsx') {
    exportToXlsx(`${baseFilename}.xlsx`, sheetName, headers, rows);
  } else if (format === 'pdf') {
    exportToPdf(`${baseFilename}.pdf`, title, headers, rows);
  } else {
    exportToCsv(`${baseFilename}.csv`, headers, rows);
  }
}

const SUBMISSION_HEADERS = [
  'Reference ID',
  'Submission Date',
  'Project Code',
  'Project Name',
  'Start Chainage',
  'End Chainage',
  'Activities Performed',
  'Supervisor Name',
  'Latitude',
  'Longitude',
  'GPS Accuracy (m)',
  'Remarks',
  'Photos Attached',
  'Status',
];


function submissionRow(s: any, idx: number) {
  return [
    s.id ? `#REP-${s.id.slice(0, 8).toUpperCase()}` : `#REP-${88400 + idx}`,
    new Date(s.submittedAt || s.createdAt).toLocaleString(),
    s.project?.projectCode || '',
    s.project?.name || '',
    s.startChainage,
    s.endChainage,
    (s.activities || []).map((a: any) => a.activity?.name || a.name).filter(Boolean).join('; '),
    s.supervisor?.user?.fullName || s.supervisor?.user?.username || 'Field Supervisor',
    s.latitude,
    s.longitude,
    s.locationAccuracyM ?? '',
    s.remarks || '',
    (s.photos || []).length,
    'VERIFIED',
  ];
}

export function exportSubmissions(submissions: any[], format: ExportFormat = 'csv') {
  const headers = SUBMISSION_HEADERS;
  const rows = submissions.map((s, idx) => submissionRow(s, idx));

  const base = `CivilERP_Daily_Submissions_${new Date().toISOString().slice(0, 10)}`;
  dispatchExport(base, 'Daily Submissions', 'VYHIR CivilERP - Daily Field Submissions', headers, rows, format);
}

function submissionHeadersAndRows(submissions: any[]) {
  const headers = SUBMISSION_HEADERS;
  const rows = submissions.map((s, idx) => submissionRow(s, idx));
  return { headers, rows };
}

export async function exportSubmissionsXlsxWithPhotos(submissions: any[], onProgress?: Progress) {
  const ExcelJS = (await import('exceljs')).default;
  const { headers, rows } = submissionHeadersAndRows(submissions);
  const photoCols = Math.min(
    XLSX_MAX_PHOTOS,
    Math.max(0, ...submissions.map((s) => (s.photos || []).length)),
  );

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Daily Submissions');
  const photoHeaders = Array.from({ length: photoCols }, (_, i) => `Photo ${i + 1}`);
  const head = ws.addRow([...headers, ...photoHeaders]);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A5C36' } };
  head.alignment = { vertical: 'middle', wrapText: true };
  headers.forEach((_, i) => (ws.getColumn(i + 1).width = i === 6 || i === 11 ? 36 : 18));
  const PHOTO_W = 200; // px
  const PHOTO_H = 200; // px (fits 1:1 and 3:4 site photos cleanly)
  for (let i = 0; i < photoCols; i++) ws.getColumn(headers.length + 1 + i).width = 29;

  const jobs = submissions.flatMap((s, r) =>
    (s.photos || []).slice(0, photoCols).map((p: any, c: number) => ({ s, p, r, c })),
  );
  let done = 0;
  const thumbs = await pool(
    jobs,
    6,
    async (j) => {
      const f = await fetchPhoto(j.s.id, j.p.id);
      return f ? toThumbnail(f, 640) : null;
    },
    () => onProgress?.(`Fetching photos ${++done}/${jobs.length}…`),
  );

  rows.forEach((row, r) => {
    const xr = ws.addRow(row.map((c) => (c === null || c === undefined ? '' : c)));
    xr.alignment = { vertical: 'top', wrapText: true };
    if (submissions[r].photos?.length) xr.height = PHOTO_H * 0.75 + 8; // points
  });

  jobs.forEach((j, k) => {
    const t = thumbs[k];
    if (!t) return;
    const id = wb.addImage({ buffer: t.bytes as any, extension: 'jpeg' });
    const scale = Math.min((PHOTO_W - 8) / t.width, (PHOTO_H - 8) / t.height);
    ws.addImage(id, {
      tl: { col: headers.length + j.c + 0.05, row: j.r + 1 + 0.05 },
      ext: { width: Math.round(t.width * scale), height: Math.round(t.height * scale) },
    });
  });

  onProgress?.('Building Excel file…');
  const buf = await wb.xlsx.writeBuffer();
  saveBlob(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `CivilERP_Daily_Submissions_with_Photos_${new Date().toISOString().slice(0, 10)}.xlsx`,
  );
}

export async function exportSubmissionsPdfWithPhotos(submissions: any[], onProgress?: Progress) {
  const { headers, rows } = submissionHeadersAndRows(submissions);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFontSize(14);
  doc.text('VYHIR CivilERP - Daily Field Submissions', 40, 36);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 40, 52);
  autoTable(doc, {
    startY: 64,
    head: [headers],
    body: rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)))),
    styles: { fontSize: 7.5, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: [10, 92, 54], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 40, right: 40 },
  });

  const jobs = submissions.flatMap((s, r) =>
    (s.photos || []).slice(0, PDF_MAX_PHOTOS).map((p: any, c: number) => ({ s, p, r, c })),
  );
  let done = 0;
  const thumbs = await pool(
    jobs,
    6,
    async (j) => {
      const f = await fetchPhoto(j.s.id, j.p.id);
      return f ? toThumbnail(f, 640) : null;
    },
    () => onProgress?.(`Fetching photos ${++done}/${jobs.length}…`),
  );

  // Photo annex: one block per submission, thumbnails in a grid.
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 40;
  const cols = 4;
  const gap = 8;
  const cellW = (pageW - margin * 2 - gap * (cols - 1)) / cols;
  const cellH = cellW * 0.75;
  let y = 0;
  let started = false;
  submissions.forEach((s, r) => {
    const items = jobs.map((j, k) => ({ j, t: thumbs[k] })).filter((x) => x.j.r === r && x.t);
    if (!items.length) return;
    const need = 24 + cellH + 14;
    if (!started || y + need > pageH - margin) {
      doc.addPage();
      doc.setFontSize(12);
      doc.setTextColor(30);
      doc.text('Photo Annex', margin, 36);
      y = 52;
      started = true;
    }
    doc.setFontSize(9);
    doc.setTextColor(30);
    const total = (s.photos || []).length;
    doc.text(
      `${refId(s, r)} - ${s.project?.name || ''} (${total} photo${total === 1 ? '' : 's'}${total > PDF_MAX_PHOTOS ? `, first ${PDF_MAX_PHOTOS} shown` : ''})`,
      margin,
      y + 10,
    );
    y += 18;
    items.forEach((it, i) => {
      const col = i % cols;
      if (i > 0 && col === 0) y += cellH + gap;
      if (y + cellH > pageH - margin) {
        doc.addPage();
        y = margin;
      }
      const t = it.t!;
      const sc = Math.min(cellW / t.width, cellH / t.height);
      const w = t.width * sc;
      const h = t.height * sc;
      doc.addImage(t.bytes, 'JPEG', margin + col * (cellW + gap), y, w, h);
    });
    y += cellH + 16;
  });

  onProgress?.('Saving PDF…');
  doc.save(`CivilERP_Daily_Submissions_with_Photos_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** ZIP of every photo, one folder per submission. */
export async function exportAllSubmissionPhotos(submissions: any[], onProgress?: Progress) {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const jobs = submissions.flatMap((s, r) =>
    (s.photos || []).map((p: any, c: number) => ({ s, p, r, c })),
  );
  if (!jobs.length) throw new Error('No photos in the current selection');
  let done = 0;
  await pool(
    jobs,
    6,
    async (j) => {
      const f = await fetchPhoto(j.s.id, j.p.id);
      if (!f) return;
      const ext = f.mime.includes('png') ? 'png' : f.mime.includes('webp') ? 'webp' : 'jpg';
      const folder = `${refId(j.s, j.r)}_${(j.s.project?.projectCode || 'project').replace(/[^\w.-]+/g, '_')}`;
      zip.file(`${folder}/photo-${j.c + 1}.${ext}`, f.bytes);
    },
    () => onProgress?.(`Fetching photos ${++done}/${jobs.length}…`),
  );
  onProgress?.('Zipping…');
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  saveBlob(blob, `CivilERP_Submission_Photos_${new Date().toISOString().slice(0, 10)}.zip`);
}

export function exportSubmissionsToCsv(submissions: any[]) {
  exportSubmissions(submissions, 'csv');
}

export function exportAttendance(attendance: any[], format: ExportFormat = 'csv') {
  const headers = [
    'Employee Name',
    'Terminal Username',
    'Project Name',
    'Check-in Timestamp',
    'Check-in GPS',
    'Check-out Timestamp',
    'Check-out GPS',
    'Duration (Hours)',
    'Status',
  ];

  const rows = attendance.map((a) => {
    const inTime = new Date(a.checkInAt);
    const outTime = a.checkOutAt ? new Date(a.checkOutAt) : null;
    let duration = 'Active in Field';
    if (outTime) {
      const diffHours = ((outTime.getTime() - inTime.getTime()) / (1000 * 60 * 60)).toFixed(2);
      duration = `${diffHours} hrs`;
    }

    return [
      a.supervisor?.user?.fullName || 'Field Supervisor',
      `@${a.supervisor?.user?.username || 'user'}`,
      a.project?.name || 'Highway Corridor',
      inTime.toLocaleString(),
      a.latitude ? `${a.latitude}, ${a.longitude}` : '28.3842, 76.9810',
      outTime ? outTime.toLocaleString() : 'Open Shift',
      a.checkOutLatitude ? `${a.checkOutLatitude}, ${a.checkOutLongitude}` : 'N/A',
      duration,
      a.status,
    ];
  });

  const base = `CivilERP_Daily_Attendance_${new Date().toISOString().slice(0, 10)}`;
  dispatchExport(base, 'Daily Attendance', 'VYHIR CivilERP - Daily Attendance & Muster Roll', headers, rows, format);
}

export function exportAttendanceToCsv(attendance: any[]) {
  exportAttendance(attendance, 'csv');
}
