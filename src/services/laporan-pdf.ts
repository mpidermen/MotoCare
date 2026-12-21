import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Motor, RiwayatServis } from '@/data/motocare';
import { formatKm, formatTanggal, urutkanRiwayat } from '@/data/motocare';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function buatHtml(motor: Motor, riwayat: RiwayatServis[], periode: string): string {
  const daftar = urutkanRiwayat(riwayat);
  const jenisUnik = new Set(daftar.map((item) => item.jenis)).size;
  const tanggalCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  const baris = daftar.length ? daftar.map((item, index) => `
    <tr><td class="center">${index + 1}</td><td>${escapeHtml(formatTanggal(item.tanggal))}</td>
    <td>${escapeHtml(item.jenis)}</td><td class="right">${escapeHtml(formatKm(item.kilometer))} km</td>
    <td>${escapeHtml(item.catatan || '-')}</td></tr>`).join('') :
    '<tr><td colspan="5" class="empty">Belum ada riwayat servis.</td></tr>';

  return `<!doctype html><html lang="id"><head><meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Laporan Servis MotoCare</title><style>
    @page{size:A4;margin:18mm 14mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#0f172a;font-size:11px}
    .header{border-bottom:3px solid #2563eb;padding-bottom:14px;margin-bottom:18px}h1{margin:0 0 5px;color:#0b1b33;font-size:23px}
    .muted{color:#64748b}.motor{background:#f3f5f9;border-radius:8px;padding:12px;line-height:1.8}
    .summary{display:flex;gap:10px;margin:14px 0}.metric{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:10px}
    .metric small{display:block;color:#64748b;margin-bottom:5px}.metric b{font-size:17px;color:#0b1b33}
    h2{font-size:14px;color:#0b1b33;margin:18px 0 8px}table{width:100%;border-collapse:collapse}
    th{background:#0b1b33;color:#fff;text-align:left;padding:9px 7px;font-size:9px}
    td{border-bottom:1px solid #e2e8f0;padding:8px 7px;vertical-align:top}tbody tr:nth-child(even){background:#f8fafc}
    .center{text-align:center}.right{text-align:right;white-space:nowrap}.empty{text-align:center;padding:22px;color:#64748b}
    .footer{margin-top:22px;border-top:1px solid #e2e8f0;padding-top:9px;text-align:center;color:#64748b;font-size:9px}
    </style></head><body>
    <div class="header"><h1>MotoCare</h1><div class="muted">Laporan Riwayat Perawatan Kendaraan</div></div>
    <h2>Informasi Kendaraan</h2><div class="motor"><b>Nama:</b> ${escapeHtml(motor.nama)}<br/>
    <b>Merek:</b> ${escapeHtml(motor.merek)}<br/><b>Model:</b> ${escapeHtml(motor.model || '-')}<br/>
    <b>Kilometer saat ini:</b> ${escapeHtml(formatKm(motor.kilometerSaatIni))} km</div>
    <div class="summary"><div class="metric"><small>TOTAL SERVIS</small><b>${daftar.length}</b></div>
    <div class="metric"><small>JENIS SERVIS</small><b>${jenisUnik}</b></div>
    <div class="metric"><small>TANGGAL CETAK</small><b style="font-size:11px">${escapeHtml(tanggalCetak)}</b></div></div>
    <h2>Periode Laporan: ${escapeHtml(periode)}</h2><table><thead><tr><th>No.</th><th>Tanggal</th><th>Jenis Servis</th><th>Kilometer</th><th>Catatan</th></tr></thead>
    <tbody>${baris}</tbody></table><div class="footer">Dibuat otomatis oleh MotoCare berdasarkan data riwayat servis yang tersimpan.</div>
    </body></html>`;
}

export async function eksporLaporanServisPdf(motor: Motor, riwayat: RiwayatServis[], periode = 'Semua Periode'): Promise<void> {
  const html = buatHtml(motor, riwayat, periode);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur berbagi file tidak tersedia di perangkat ini.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Bagikan Laporan MotoCare' });
}
