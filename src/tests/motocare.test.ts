
import { describe, it, expect } from 'vitest';

import {
  hitungPengingat,
  cariServisTerakhir,
  urutkanRiwayat,
  urutkanPengingat,
  hitungStatusKeseluruhan,
  BATAS_SEGERA_KM,
  type RiwayatServis,
  type Pengingat,
} from '../data/motocare';

const aturan = [
  {
    jenis: 'Ganti Oli Mesin',
    intervalKm: 3000,
    ikon: 'oil' as const,
  },
];

function buatRiwayat(
  kilometer: number,
  id = 1,
  tanggal = '2026-01-01',
  jenis = 'Ganti Oli Mesin',
): RiwayatServis {
  return {
    id,
    motorId: 'motor-1',
    jenis,
    tanggal,
    kilometer,
    catatan: '',
  };
}

function hitung(kmSaatIni: number, riwayat: RiwayatServis[]) {
  return hitungPengingat(kmSaatIni, riwayat, aturan)[0];
}

describe('Unit Test Algoritma Pengingat MotoCare', () => {

  it('TC01 - Riwayat kosong menghasilkan belum', () => {
    expect(hitung(5000, []).status).toBe('belum');
  });

  it('TC02 - Sisa 2000 km menghasilkan aman', () => {
    expect(hitung(4000, [buatRiwayat(3000)]).status).toBe('aman');
  });

  it('TC03 - Sisa 501 km menghasilkan aman', () => {
    expect(hitung(5499, [buatRiwayat(3000)]).status).toBe('aman');
  });

  it('TC04 - Sisa 500 km menghasilkan segera', () => {
    expect(hitung(5500, [buatRiwayat(3000)]).status).toBe('segera');
  });

  it('TC05 - Sisa 1 km menghasilkan segera', () => {
    expect(hitung(5999, [buatRiwayat(3000)]).status).toBe('segera');
  });

  it('TC06 - Tepat pada target menghasilkan perlu', () => {
    expect(hitung(6000, [buatRiwayat(3000)]).status).toBe('perlu');
  });

  it('TC07 - Melewati target menghasilkan sisa negatif', () => {
    const hasil = hitung(6750, [buatRiwayat(3000)]);
    expect(hasil.sisaKm).toBe(-750);
    expect(hasil.status).toBe('perlu');
  });

  it('TC08 - Kilometer servis tertinggi yang digunakan', () => {
    const hasil = hitung(6000, [
      buatRiwayat(2000, 1),
      buatRiwayat(4000, 2),
      buatRiwayat(3000, 3),
    ]);
    expect(hasil.servisTerakhirKm).toBe(4000);
    expect(hasil.targetKm).toBe(7000);
  });

  it('TC09 - Riwayat jenis lain tidak memengaruhi aturan', () => {
    expect(
      hitung(5000, [
        buatRiwayat(4000, 1, '2026-01-01', 'Ganti Busi'),
      ]).status,
    ).toBe('belum');
  });

  it('TC10 - Progress dibatasi maksimal 1', () => {
    expect(hitung(7000, [buatRiwayat(3000)]).progress).toBe(1);
  });

  it('TC11 - Servis terbaru dipilih berdasarkan tanggal', () => {
    const hasil = cariServisTerakhir([
      buatRiwayat(4000, 2, '2026-01-01'),
      buatRiwayat(3000, 1, '2026-02-01'),
    ]);
    expect(hasil?.kilometer).toBe(3000);
  });

  it('TC12 - Tanggal sama memilih ID terbesar', () => {
    const hasil = cariServisTerakhir([
      buatRiwayat(3000, 1, '2026-02-01'),
      buatRiwayat(4000, 2, '2026-02-01'),
    ]);
    expect(hasil?.id).toBe(2);
  });

  it('TC13 - Riwayat kosong menghasilkan null', () => {
    expect(cariServisTerakhir([])).toBeNull();
  });

  
  it('TC14 - Pengingat diurutkan berdasarkan status dan sisa kilometer', () => {
    const daftar = [
      { jenis: 'A', status: 'aman', sisaKm: 2000 },
      { jenis: 'B', status: 'perlu', sisaKm: -100 },
      { jenis: 'C', status: 'perlu', sisaKm: -500 },
      { jenis: 'D', status: 'segera', sisaKm: 300 },
      { jenis: 'E', status: 'aman', sisaKm: 1000 },
    ] as Pengingat[];

    expect(urutkanPengingat(daftar).map(x => x.jenis))
      .toEqual(['C', 'B', 'D', 'E', 'A']);
  });


  it('TC15 - Pengurutan tidak mengubah array asli', () => {
    const daftar = [
      { jenis: 'A', status: 'aman', sisaKm: 1000 },
      { jenis: 'B', status: 'perlu', sisaKm: -100 },
    ] as Pengingat[];

    const salinan = [...daftar];
    urutkanPengingat(daftar);

    expect(daftar).toEqual(salinan);
  });

  it('TC16 - Status keseluruhan perlu jika ada perlu', () => {
    expect(hitungStatusKeseluruhan([
      { status: 'aman' },
      { status: 'perlu' },
    ] as Pengingat[])).toBe('perlu');
  });

  it('TC17 - Status segera jika tidak ada perlu', () => {
    expect(hitungStatusKeseluruhan([
      { status: 'aman' },
      { status: 'segera' },
    ] as Pengingat[])).toBe('segera');
  });

  it('TC18 - Status aman mengalahkan belum', () => {
    expect(hitungStatusKeseluruhan([
      { status: 'aman' },
      { status: 'belum' },
    ] as Pengingat[])).toBe('aman');
  });

  it('TC19 - Daftar kosong menghasilkan belum', () => {
    expect(hitungStatusKeseluruhan([])).toBe('belum');
  });
  it('TC20 - Progress dibatasi minimum 0', () => {
    const hasil = hitung(2000, [buatRiwayat(3000)]);
    expect(hasil.progress).toBe(0);
    });
});