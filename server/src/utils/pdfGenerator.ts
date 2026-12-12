import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates a valid single-page PDF exam sheet using standard Helvetica PDF text operators
 * so the PDF Split-Screen Exam mode renders a real viewable PDF file immediately.
 */
export function ensureSamplePhysicsPdf(uploadsDir: string): string {
  const filename = 'sample-physics-exam.pdf';
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) return `/uploads/${filename}`;

  const lines = [
    'SO GD&DT HA NOI - DE KIEM TRA VAT LY 12',
    'Chu de: Dao dong co & Song co (Thoi gian: 30 phut)',
    'Ma de: LY12PD - Hay dien dap an vao phieu tra loi ben phai',
    '----------------------------------------------------------------',
    'Cau 1: Mot vat dao dong dieu hoa voi phuong trinh x = 4cos(2pi*t) cm.',
    '   Bien do dao dong cua vat la:',
    '   A. 2 cm       B. 4 cm       C. 8 cm       D. 2pi cm',
    'Cau 2: Tan so goc cua con lac lo xo gom lo xo do cung k va vat m la:',
    '   A. sqrt(k/m)  B. sqrt(m/k)  C. 2pi*sqrt(m/k)  D. k/m',
    'Cau 3: Chu ky dao dong cua con lac don dai l tai noi co gia toc g la:',
    '   A. 2pi*sqrt(g/l)   B. 2pi*sqrt(l/g)   C. sqrt(l/g)   D. 1/(2pi)*sqrt(g/l)',
    'Cau 4: Trong dao dong dieu hoa, gia toc bien thien nhu the nao so voi li do?',
    '   A. Cung pha   B. Vuong pha   C. Nguoc pha   D. Lech pha pi/4',
    'Cau 5: Co nang cua mot vat dao dong dieu hoa ti le voi:',
    '   A. Bien do A  B. Binh phuong bien do A^2  C. Tan so f  D. Chu ky T',
    'Cau 6: Hien tuong cong huong co xay ra khi:',
    '   A. f_ngoai_luc = f_rieng   B. f_ngoai_luc > f_rieng',
    '   C. Bien do giam dan        D. Vat dung yen',
    'Cau 7: Song co truyen duoc trong moi truong nao sau day?',
    '   A. Chan khong  B. Ran, long, khi  C. Chi chat khi  D. Chi chat ran',
    'Cau 8: Buoc song lambda la quang duong song truyen di trong:',
    '   A. 1 giay      B. Nua chu ky      C. 1 chu ky      D. 2 chu ky',
    'Cau 9: Giao thoa hai song ket hop cung pha, cuc dai giao thoa tai diem co:',
    '   A. d2 - d1 = k*lambda          B. d2 - d1 = (k + 0.5)*lambda',
    '   C. d2 - d1 = (2k + 1)*lambda/4 D. d2 + d1 = k*lambda',
    'Cau 10: Khoang cach giua hai nut song dung lien tiep la:',
    '   A. lambda      B. lambda/2         C. lambda/4      D. 2*lambda',
  ];

  const streamOps: string[] = ['BT', '/F1 11 Tf', '50 780 Td', '16 TL'];
  lines.forEach((line, i) => {
    const escaped = line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    if (i === 0) {
      streamOps.push(`/F1 14 Tf (${escaped}) Tj /F1 11 Tf`);
    } else {
      streamOps.push(`T* (${escaped}) Tj`);
    }
  });
  streamOps.push('ET');
  const streamContent = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  fs.writeFileSync(fullPath, pdf, 'utf8');
  return `/uploads/${filename}`;
}
