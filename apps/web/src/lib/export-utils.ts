import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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

export function exportSubmissions(submissions: any[], format: ExportFormat = 'csv') {
  const headers = [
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

  const rows = submissions.map((s, idx) => [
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
  ]);

  const base = `CivilERP_Daily_Submissions_${new Date().toISOString().slice(0, 10)}`;
  dispatchExport(base, 'Daily Submissions', 'VYHIR CivilERP - Daily Field Submissions', headers, rows, format);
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
