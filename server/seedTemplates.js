const DEFAULT_STYLE = {
  fontFamily: 'Times New Roman',
  fontSize: 12,
  lineHeight: 1.5,
  marginTop: 30,
  marginRight: 30,
  marginBottom: 30,
  marginLeft: 40,
  textAlign: 'justify',
  showKop: true,
  logoPosition: 'left',
  signatureAlign: 'right'
};

const KADES_OPENING = `<p>Yang bertanda tangan di bawah ini:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 6px 0 12px 20px;">
  <tr><td style="width:190px; padding:2px 0; vertical-align:top;">Nama</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama_kepala_desa}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Jabatan</td><td style="vertical-align:top;">:</td><td>{{jabatan_kepala_desa}} Kec. {{kecamatan}} Kab. {{kabupaten}}</td></tr>
</table>
<p>Menerangkan dengan sebenarnya bahwa:</p>`;

const { repairCitizenDataPlacement } = require('./utils/templateLayout');
const DEFAULT_SKBM_KETERANGAN =
  'Berdasarkan data kependudukan dan pengakuan yang bersangkutan serta keterangan Ketua RT/RW setempat, orang tersebut di atas sampai dengan dikeluarkannya surat ini berstatus BELUM PERNAH MENIKAH.';

const CITIZEN_TABLE_BLOCK = `
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 8px 0 14px 20px;">
  <tr><td style="width:190px; padding:3px 0; vertical-align:top;">Nama Lengkap</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Tempat / Tanggal Lahir</td><td style="vertical-align:top;">:</td><td>{{tempat_lahir}}, {{tanggal_lahir}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Jenis Kelamin</td><td style="vertical-align:top;">:</td><td>{{jenis_kelamin}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">NIK</td><td style="vertical-align:top;">:</td><td>{{nik}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">No. KK</td><td style="vertical-align:top;">:</td><td>{{nomor_kk}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Agama</td><td style="vertical-align:top;">:</td><td>{{agama}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Status Perkawinan</td><td style="vertical-align:top;">:</td><td>{{status_perkawinan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Pekerjaan</td><td style="vertical-align:top;">:</td><td>{{pekerjaan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Alamat</td><td style="vertical-align:top;">:</td><td>Desa {{desa}} RT/RW {{rt_rw}} Kec. {{kecamatan}} Kab. {{kabupaten}} ({{alamat}})</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Kewarganegaraan</td><td style="vertical-align:top;">:</td><td>{{kewarganegaraan}}</td></tr>
  {{optional_rows}}
</table>`;

const TEMPLATES = [
  // ================= A. KEPENDUDUKAN (8) =================
  {
    code: 'SKD',
    category: 'Kependudukan',
    name: 'Surat Keterangan Domisili',
    klasifikasi_kode: '470',
    description: 'Menerangkan bahwa pemohon benar berdomisili di wilayah Desa Ngimbang.',
    title: 'SURAT KETERANGAN DOMISILI',
    extra_fields: [
      { name: 'alamat_domisili', label: 'Alamat Domisili Saat Ini', type: 'text', required: true, placeholder: 'Contoh: Dusun Krajan RT 002 RW 001 Desa Ngimbang' },
      { name: 'lama_tinggal', label: 'Lama Tinggal', type: 'text', required: true, placeholder: 'Contoh: 5 Tahun / Sejak Tahun 2021' },
      { name: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true, placeholder: 'Contoh: Persyaratan Administrasi Bank / Pekerjaan' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, dengan ini menerangkan dengan sebenarnya bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan catatan kependudukan dan keterangan Ketua RT/RW setempat, orang tersebut di atas benar-benar berdomisili dan bertempat tinggal di <strong>{{alamat_domisili}}</strong> sejak <strong>{{lama_tinggal}}</strong> hingga saat surat keterangan ini diterbitkan.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan domisili ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKWD',
    category: 'Kependudukan',
    name: 'Surat Keterangan Warga Desa',
    klasifikasi_kode: '470',
    description: 'Menerangkan status pemohon sebagai warga resmi Desa Ngimbang.',
    title: 'SURAT KETERANGAN WARGA DESA',
    extra_fields: [
      { name: 'dusun', label: 'Nama Dusun / Lingkungan', type: 'text', required: true, placeholder: 'Contoh: Dusun Ngimbang Tengah' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pendaftaran Sekolah / Administrasi Lembaga' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Adalah benar-benar warga penduduk Desa Ngimbang yang tercatat bertempat tinggal di wilayah <strong>{{dusun}}</strong>, Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, serta berkelakuan baik dalam kehidupan bermasyarakat.</p>
<p>Surat keterangan ini diberikan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan seperlunya.</p>`
  },
  {
    code: 'SKP',
    category: 'Kependudukan',
    name: 'Surat Keterangan Penduduk',
    klasifikasi_kode: '470',
    description: 'Surat keterangan identitas kependudukan sementara/resmi Desa Ngimbang.',
    title: 'SURAT KETERANGAN PENDUDUK',
    extra_fields: [
      { name: 'keperluan', label: 'Keperluan Pembuatan Surat', type: 'text', required: true, placeholder: 'Contoh: Pengurusan Dokumen Kependudukan / Perbankan' },
      { name: 'masa_berlaku', label: 'Masa Berlaku', type: 'text', required: false, placeholder: 'Contoh: 30 Hari sejak tanggal diterbitkan' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan dengan sesungguhnya bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Nama tersebut di atas adalah benar penduduk Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban yang tercatat dalam buku register kependudukan desa.</p>
<p>Surat keterangan ini diterbitkan untuk keperluan: <strong>{{keperluan}}</strong> dan berlaku selama <strong>{{masa_berlaku}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKPIN',
    category: 'Kependudukan',
    name: 'Surat Keterangan Pindah',
    klasifikasi_kode: '475',
    description: 'Pengantar pindah domisili penduduk dari Desa Ngimbang ke daerah tujuan.',
    title: 'SURAT KETERANGAN PINDAH',
    extra_fields: [
      { name: 'alamat_tujuan', label: 'Alamat Tujuan Pindah', type: 'textarea', required: true, placeholder: 'Contoh: Jl. Diponegoro No. 15, Kel. Sidorejo, Kec. Tuban, Kab. Tuban' },
      { name: 'alasan_pindah', label: 'Alasan Pindah', type: 'text', required: true, placeholder: 'Contoh: Pekerjaan / Ikut Suami / Pendidikan' },
      { name: 'jumlah_pengikut', label: 'Jumlah Pengikut (Orang)', type: 'number', required: true, placeholder: '0' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa penduduk di bawah ini:</p>
${CITIZEN_TABLE_BLOCK}
<p>Bermaksud mengajukan permohonan pindah tempat tinggal dengan rincian sebagai berikut:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0; vertical-align:top;">Alamat Tujuan Pindah</td><td style="width:16px;">:</td><td>{{alamat_tujuan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Alasan Pindah</td><td>:</td><td>{{alasan_pindah}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Jumlah Pengikut</td><td>:</td><td>{{jumlah_pengikut}} Orang</td></tr>
</table>
<p>Demikian surat keterangan pindah ini dibuat sebagai pengantar proses administrasi kependudukan pada instansi terkait.</p>`
  },
  {
    code: 'SKBM',
    category: 'Kependudukan',
    name: 'Surat Keterangan Belum Menikah',
    klasifikasi_kode: '474.2',
    description: 'Menerangkan bahwa pemohon berstatus belum pernah menikah.',
    title: 'SURAT KETERANGAN BELUM MENIKAH',
    extra_fields: [
      { name: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true, placeholder: 'Contoh: Persyaratan Pernikahan / Melamar Pekerjaan / Beasiswa' },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea', required: false, default_value: DEFAULT_SKBM_KETERANGAN }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, dengan ini menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan data kependudukan dan pengakuan yang bersangkutan serta keterangan Ketua RT/RW setempat, orang tersebut di atas sampai dengan dikeluarkannya surat ini berstatus <strong>BELUM PERNAH MENIKAH</strong>.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenar-benarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKJD',
    category: 'Kependudukan',
    name: 'Surat Keterangan Janda/Duda',
    klasifikasi_kode: '474.2',
    description: 'Menerangkan status pemohon sebagai janda atau duda.',
    title: 'SURAT KETERANGAN JANDA / DUDA',
    extra_fields: [
      { name: 'status_jd', label: 'Status Saat Ini', type: 'select', required: true, options: ['Janda (Cerai Mati)', 'Janda (Cerai Hidup)', 'Duda (Cerai Mati)', 'Duda (Cerai Hidup)'] },
      { name: 'nama_pasangan_dulu', label: 'Nama Mantan Pasangan / Almarhum(ah)', type: 'text', required: true, placeholder: 'Nama lengkap pasangan sebelumnya' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Administrasi Pernikahan / Pensiun / BPJS' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan catatan administrasi desa, yang bersangkutan saat ini berstatus <strong>{{status_jd}}</strong> dari pasangan sebelumnya bernama <strong>{{nama_pasangan_dulu}}</strong> dan sampai saat ini belum menikah lagi.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan seperlunya.</p>`
  },
  {
    code: 'SKL',
    category: 'Kependudukan',
    name: 'Surat Keterangan Kelahiran',
    klasifikasi_kode: '474.1',
    description: 'Menerangkan peristiwa kelahiran anak dari warga Desa Ngimbang.',
    title: 'SURAT KETERANGAN KELAHIRAN',
    extra_fields: [
      { name: 'nama_bayi', label: 'Nama Lengkap Bayi / Anak', type: 'text', required: true, placeholder: 'Contoh: Ahmad Pratama' },
      { name: 'jk_bayi', label: 'Jenis Kelamin Anak', type: 'select', required: true, options: ['Laki-laki', 'Perempuan'] },
      { name: 'tgl_lahir_bayi', label: 'Hari / Tanggal Lahir Anak', type: 'text', required: true, placeholder: 'Contoh: Senin, 12 Oktober 2026' },
      { name: 'tempat_lahir_bayi', label: 'Tempat Lahir Anak', type: 'text', required: true, placeholder: 'Contoh: RSUD dr. R. Koesma Tuban' },
      { name: 'nama_ayah', label: 'Nama Ayah Kandung', type: 'text', required: true, placeholder: 'Nama ayah' },
      { name: 'nama_ibu', label: 'Nama Ibu Kandung', type: 'text', required: true, placeholder: 'Nama ibu' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa berdasarkan laporan pemohon:</p>
${CITIZEN_TABLE_BLOCK}
<p>Telah lahir seorang anak dengan keterangan sebagai berikut:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Nama Anak</td><td style="width:16px;">:</td><td><strong>{{nama_bayi}}</strong></td></tr>
  <tr><td style="padding:3px 0;">Jenis Kelamin</td><td>:</td><td>{{jk_bayi}}</td></tr>
  <tr><td style="padding:3px 0;">Hari / Tanggal Lahir</td><td>:</td><td>{{tgl_lahir_bayi}}</td></tr>
  <tr><td style="padding:3px 0;">Tempat Lahir</td><td>:</td><td>{{tempat_lahir_bayi}}</td></tr>
  <tr><td style="padding:3px 0;">Nama Ayah</td><td>:</td><td>{{nama_ayah}}</td></tr>
  <tr><td style="padding:3px 0;">Nama Ibu</td><td>:</td><td>{{nama_ibu}}</td></tr>
</table>
<p>Demikian surat keterangan kelahiran ini dibuat untuk keperluan pengurusan Akta Kelahiran dan Kartu Keluarga.</p>`
  },
  {
    code: 'SKK',
    category: 'Kependudukan',
    name: 'Surat Keterangan Kematian',
    klasifikasi_kode: '474.3',
    description: 'Menerangkan peristiwa kematian warga Desa Ngimbang.',
    title: 'SURAT KETERANGAN KEMATIAN',
    extra_fields: [
      { name: 'tanggal_meninggal', label: 'Hari / Tanggal Meninggal', type: 'text', required: true, placeholder: 'Contoh: Jumat, 20 November 2026' },
      { name: 'waktu_meninggal', label: 'Pukul / Jam', type: 'text', required: false, placeholder: 'Contoh: 14.30 WIB' },
      { name: 'tempat_meninggal', label: 'Tempat Meninggal', type: 'text', required: true, placeholder: 'Contoh: Rumah Duka Desa Ngimbang / RSUD Tuban' },
      { name: 'sebab_meninggal', label: 'Penyebab Kematian', type: 'text', required: true, placeholder: 'Contoh: Sakit / Usia Lanjut' },
      { name: 'nama_pelapor', label: 'Nama Pelapor & Hubungan', type: 'text', required: true, placeholder: 'Contoh: Budi Santoso (Anak Kandung)' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Orang tersebut di atas benar-benar telah meninggal dunia pada:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Hari / Tanggal</td><td style="width:16px;">:</td><td><strong>{{tanggal_meninggal}}</strong></td></tr>
  <tr><td style="padding:3px 0;">Pukul</td><td>:</td><td>{{waktu_meninggal}}</td></tr>
  <tr><td style="padding:3px 0;">Tempat Meninggal</td><td>:</td><td>{{tempat_meninggal}}</td></tr>
  <tr><td style="padding:3px 0;">Sebab Kematian</td><td>:</td><td>{{sebab_meninggal}}</td></tr>
  <tr><td style="padding:3px 0;">Pelapor</td><td>:</td><td>{{nama_pelapor}}</td></tr>
</table>
<p>Demikian surat keterangan kematian ini dibuat dengan sebenarnya untuk dipergunakan dalam pengurusan Akta Kematian dan administrasi lainnya.</p>`
  },

  // ================= B. SOSIAL DAN EKONOMI (5) =================
  {
    code: 'SKTM',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Tidak Mampu (SKTM)',
    klasifikasi_kode: '401',
    description: 'Menerangkan kondisi ekonomi keluarga kurang mampu untuk keperluan pendidikan, kesehatan, atau sosial.',
    title: 'SURAT KETERANGAN TIDAK MAMPU',
    extra_fields: [
      { name: 'tujuan_surat', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Untuk persyaratan pengusulan Kartu Indonesia Pintar (KIP)' },
      { name: 'keterangan', label: 'Keterangan Tambahan', type: 'textarea', required: false, placeholder: 'Contoh: Nama tersebut diatas adalah benar-benar Penduduk Desa Ngimbang Kec. Palang Kab. Tuban dan benar-benar berasal dari keluarga tidak mampu.', default_value: 'Nama tersebut di atas adalah benar-benar penduduk Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban dan berasal dari keluarga tidak mampu.' }
    ],
    body_html: `${KADES_OPENING}
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 8px 0 14px 20px;">
  <tr><td style="width:190px; padding:3px 0; vertical-align:top;">Nama</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Tempat tgl. Lahir/Umur</td><td style="vertical-align:top;">:</td><td>{{tempat_lahir}}, {{tanggal_lahir}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Jenis kelamin</td><td style="vertical-align:top;">:</td><td>{{jenis_kelamin}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">NIK</td><td style="vertical-align:top;">:</td><td>{{nik}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">No. KK</td><td style="vertical-align:top;">:</td><td>{{nomor_kk}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Status Perkawinan</td><td style="vertical-align:top;">:</td><td>{{status_perkawinan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Pekerjaan</td><td style="vertical-align:top;">:</td><td>{{pekerjaan}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Alamat</td><td style="vertical-align:top;">:</td><td>Desa {{desa}} RT/RW {{rt_rw}} Kec. {{kecamatan}} Kab. {{kabupaten}}</td></tr>
  {{optional_rows}}
  <tr><td style="padding:3px 0; vertical-align:top;">Keperluan</td><td style="vertical-align:top;">:</td><td>{{tujuan_surat}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Keterangan</td><td style="vertical-align:top;">:</td><td>{{keterangan}}</td></tr>
</table>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk diketahui dan dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKPENG',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Penghasilan',
    klasifikasi_kode: '400',
    description: 'Menerangkan rata-rata penghasilan pemohon per bulan.',
    title: 'SURAT KETERANGAN PENGHASILAN',
    extra_fields: [
      { name: 'sumber_penghasilan', label: 'Sumber Penghasilan / Usaha', type: 'text', required: true, placeholder: 'Contoh: Petani / Pedagang / Buruh Harian Lepas' },
      { name: 'nominal_penghasilan', label: 'Jumlah Penghasilan per Bulan', type: 'text', required: true, placeholder: 'Contoh: Rp 2.500.000,- (Dua Juta Lima Ratus Ribu Rupiah)' },
      { name: 'tanggungan', label: 'Jumlah Tanggungan Keluarga', type: 'number', required: true, placeholder: '3' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Persyaratan Pendaftaran Sekolah / Kredit Bank' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Orang tersebut di atas memiliki mata pencaharian sebagai <strong>{{sumber_penghasilan}}</strong> dengan rata-rata penghasilan per bulan sebesar <strong>{{nominal_penghasilan}}</strong> dan menanggung beban keluarga sebanyak <strong>{{tanggungan}}</strong> orang.</p>
<p>Surat keterangan ini diberikan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKU',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Usaha',
    klasifikasi_kode: '503',
    description: 'Menerangkan bahwa pemohon memiliki dan menjalankan usaha di Desa Ngimbang.',
    title: 'SURAT KETERANGAN USAHA',
    extra_fields: [
      { name: 'nama_usaha', label: 'Nama Usaha', type: 'text', required: true, placeholder: 'Contoh: Toko Sembako Berkah Jaya' },
      { name: 'jenis_usaha', label: 'Jenis / Bidang Usaha', type: 'text', required: true, placeholder: 'Contoh: Perdagangan Eceran / Kuliner / Pertanian' },
      { name: 'alamat_usaha', label: 'Alamat Lokasi Usaha', type: 'text', required: true, placeholder: 'Contoh: Jl. Raya Ngimbang RT 003 RW 001 Desa Ngimbang' },
      { name: 'tahun_mulai', label: 'Berdiri Sejak Tahun', type: 'text', required: true, placeholder: 'Contoh: 2022' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengajuan KUR BRI / NIB OSS' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, dengan ini menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan keterangan yang bersangkutan dan pemantauan di wilayah Desa Ngimbang, orang tersebut di atas benar-benar memiliki dan menjalankan usaha sebagai berikut:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Nama Usaha</td><td style="width:16px;">:</td><td><strong>{{nama_usaha}}</strong></td></tr>
  <tr><td style="padding:3px 0;">Jenis Usaha</td><td>:</td><td>{{jenis_usaha}}</td></tr>
  <tr><td style="padding:3px 0;">Lokasi Usaha</td><td>:</td><td>{{alamat_usaha}}</td></tr>
  <tr><td style="padding:3px 0;">Mulai Beroperasi</td><td>:</td><td>Sejak Tahun {{tahun_mulai}}</td></tr>
</table>
<p>Surat keterangan usaha ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKKE',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Kondisi Ekonomi',
    klasifikasi_kode: '400',
    description: 'Menerangkan kondisi sosial ekonomi rumah tangga pemohon.',
    title: 'SURAT KETERANGAN KONDISI EKONOMI',
    extra_fields: [
      { name: 'kondisi_ekonomi', label: 'Kategori Kondisi Ekonomi', type: 'select', required: true, options: ['Pra-Sejahtera / Kurang Mampu', 'Ekonomi Menengah ke Bawah', 'Ekonomi Menengah'] },
      { name: 'uraian_kondisi', label: 'Uraian Kondisi Rumah Tangga', type: 'textarea', required: true, placeholder: 'Jelaskan kondisi tempat tinggal dan tanggungan keluarga' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengajuan Bantuan Sosial / Beasiswa' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan verifikasi perangkat desa bersama Ketua RT/RW, kondisi ekonomi keluarga yang bersangkutan saat ini tergolong <strong>{{kondisi_ekonomi}}</strong>. Adapun gambaran kondisi rumah tangga: {{uraian_kondisi}}.</p>
<p>Surat keterangan ini diterbitkan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan seperlunya.</p>`
  },
  {
    code: 'SPBS',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Pengantar Bantuan Sosial',
    klasifikasi_kode: '460',
    description: 'Surat pengantar pengajuan/verifikasi penerima program bantuan sosial.',
    title: 'SURAT PENGANTAR BANTUAN SOSIAL',
    extra_fields: [
      { name: 'program_bansos', label: 'Nama Program Bantuan Sosial', type: 'text', required: true, placeholder: 'Contoh: PKH / BPNT / BLT / Bantuan RTLH' },
      { name: 'tujuan_instansi', label: 'Ditujukan Kepada Instansi', type: 'text', required: true, placeholder: 'Contoh: Dinas Sosial Kabupaten Tuban' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, memberikan pengantar kepada:</p>
${CITIZEN_TABLE_BLOCK}
<p>Untuk mengajukan / memverifikasi kepesertaan program bantuan sosial: <strong>{{program_bansos}}</strong> yang ditujukan kepada <strong>{{tujuan_instansi}}</strong>.</p>
<p>Yang bersangkutan adalah warga Desa Ngimbang yang layak untuk dipertimbangkan sesuai ketentuan dan kriteria yang berlaku.</p>
<p>Demikian surat pengantar ini dibuat untuk dapat ditindaklanjuti sebagaimana mestinya.</p>`
  },

  // ================= C. PERTANAHAN (4) =================
  {
    code: 'SKT',
    category: 'Pertanahan',
    name: 'Surat Keterangan Tanah',
    klasifikasi_kode: '590',
    description: 'Menerangkan data lokasi, luas, dan batas-batas bidang tanah di Desa Ngimbang.',
    title: 'SURAT KETERANGAN TANAH',
    extra_fields: [
      { name: 'nomor_persil', label: 'Nomor Persil / C Desa / SPPT PBB', type: 'text', required: true, placeholder: 'Contoh: Persil 14 / NOP 35.23.xxx' },
      { name: 'luas_tanah', label: 'Luas Tanah (m²)', type: 'text', required: true, placeholder: 'Contoh: 450 m²' },
      { name: 'lokasi_tanah', label: 'Lokasi Bidang Tanah', type: 'text', required: true, placeholder: 'Contoh: Blok Krajan Desa Ngimbang' },
      { name: 'batas_utara', label: 'Batas Sebelah Utara', type: 'text', required: true, placeholder: 'Contoh: Tanah milik Sdr. Ahmad' },
      { name: 'batas_timur', label: 'Batas Sebelah Timur', type: 'text', required: true, placeholder: 'Contoh: Jalan Desa' },
      { name: 'batas_selatan', label: 'Batas Sebelah Selatan', type: 'text', required: true, placeholder: 'Contoh: Saluran Irigasi' },
      { name: 'batas_barat', label: 'Batas Sebelah Barat', type: 'text', required: true, placeholder: 'Contoh: Tanah milik Sdr. Slamet' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan buku register tanah desa (Letter C / SPPT PBB) dan keterangan saksi batas, yang bersangkutan menguasai/memiliki sebidang tanah di wilayah Desa Ngimbang dengan rincian:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Nomor Persil / SPPT</td><td style="width:16px;">:</td><td>{{nomor_persil}}</td></tr>
  <tr><td style="padding:3px 0;">Luas Tanah</td><td>:</td><td><strong>{{luas_tanah}}</strong></td></tr>
  <tr><td style="padding:3px 0;">Lokasi</td><td>:</td><td>{{lokasi_tanah}}</td></tr>
  <tr><td style="padding:3px 0;">Batas Utara</td><td>:</td><td>{{batas_utara}}</td></tr>
  <tr><td style="padding:3px 0;">Batas Timur</td><td>:</td><td>{{batas_timur}}</td></tr>
  <tr><td style="padding:3px 0;">Batas Selatan</td><td>:</td><td>{{batas_selatan}}</td></tr>
  <tr><td style="padding:3px 0;">Batas Barat</td><td>:</td><td>{{batas_barat}}</td></tr>
</table>
<p>Demikian surat keterangan tanah ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKRT',
    category: 'Pertanahan',
    name: 'Surat Keterangan Riwayat Tanah',
    klasifikasi_kode: '590',
    description: 'Menerangkan asal-usul dan riwayat peralihan hak atas bidang tanah.',
    title: 'SURAT KETERANGAN RIWAYAT TANAH',
    extra_fields: [
      { name: 'nomor_c', label: 'Nomor Letter C / Kohir', type: 'text', required: true, placeholder: 'Contoh: Kohir No. 124 Persil 09' },
      { name: 'luas_tanah', label: 'Luas Tanah', type: 'text', required: true, placeholder: 'Contoh: 1.200 m²' },
      { name: 'riwayat_perolehan', label: 'Uraian Riwayat Tanah', type: 'textarea', required: true, placeholder: 'Contoh: Tanah berasal dari warisan orang tua pada tahun 1998 kemudian dikuasai pemohon.' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa sebidang tanah yang tercatat atas nama pemohon:</p>
${CITIZEN_TABLE_BLOCK}
<p>Dengan identitas objek tanah <strong>{{nomor_c}}</strong> seluas <strong>{{luas_tanah}}</strong> yang terletak di Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, memiliki riwayat penguasaan sebagai berikut:</p>
<p style="margin-left:20px;">{{riwayat_perolehan}}</p>
<p>Demikian surat keterangan riwayat tanah ini dibuat berdasarkan catatan administrasi pertanahan desa untuk keperluan pensertifikatan / administrasi pertanahan.</p>`
  },
  {
    code: 'SKTS',
    category: 'Pertanahan',
    name: 'Surat Keterangan Tidak Sengketa',
    klasifikasi_kode: '590',
    description: 'Menerangkan bahwa bidang tanah tidak sedang dalam sengketa atau sita jaminan.',
    title: 'SURAT KETERANGAN TIDAK SENGKETA',
    extra_fields: [
      { name: 'identitas_tanah', label: 'Identitas Bidang Tanah (SHM / Letter C / SPPT)', type: 'text', required: true, placeholder: 'Contoh: SHM No. 00412 / SPPT NOP 35.23.xxx' },
      { name: 'luas_tanah', label: 'Luas Tanah', type: 'text', required: true, placeholder: 'Contoh: 350 m²' },
      { name: 'lokasi_tanah', label: 'Lokasi Tanah', type: 'text', required: true, placeholder: 'Contoh: RT 002 RW 001 Desa Ngimbang' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Proses Balik Nama Sertifikat / Jual Beli / Agunan Bank' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Adalah benar menguasai/memiliki sebidang tanah dengan identitas <strong>{{identitas_tanah}}</strong> seluas <strong>{{luas_tanah}}</strong> yang berlokasi di <strong>{{lokasi_tanah}}</strong>.</p>
<p>Sepanjang pengetahuan dan catatan Pemerintah Desa Ngimbang hingga surat ini diterbitkan, bidang tanah tersebut <strong>TIDAK DALAM KEADAAN SENGKETA</strong>, tidak menjadi objek perkara pengadilan, dan tidak dalam sengketa batas dengan pihak manapun.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>`
  },
  {
    code: 'SPPFT',
    category: 'Pertanahan',
    name: 'Surat Pernyataan Penguasaan Fisik Tanah',
    klasifikasi_kode: '593',
    description: 'Surat pernyataan penguasaan fisik bidang tanah (Sporadik) yang diketahui Kepala Desa.',
    title: 'SURAT PERNYATAAN PENGUASAAN FISIK BIDANG TANAH',
    extra_fields: [
      { name: 'lokasi_tanah', label: 'Letak Tanah (Dusun / RT / RW)', type: 'text', required: true, placeholder: 'Contoh: Dusun Krajan RT 001 RW 002 Desa Ngimbang' },
      { name: 'luas_tanah', label: 'Luas Tanah', type: 'text', required: true, placeholder: 'Contoh: 500 m²' },
      { name: 'tahun_kuasa', label: 'Dikuasai Secara Terus-Menerus Sejak Tahun', type: 'text', required: true, placeholder: 'Contoh: 2005' },
      { name: 'peruntukan', label: 'Penggunaan Tanah Saat Ini', type: 'text', required: true, placeholder: 'Contoh: Pekarangan / Rumah Tinggal / Pertanian' }
    ],
    body_html: `<p>Saya yang bertanda tangan di bawah ini:</p>
${CITIZEN_TABLE_BLOCK}
<p>Dengan ini menyatakan dengan sebenarnya bahwa saya dengan itikad baik telah menguasai secara fisik sebidang tanah yang terletak di <strong>{{lokasi_tanah}}</strong> seluas <strong>{{luas_tanah}}</strong> sejak tahun <strong>{{tahun_kuasa}}</strong> secara terus-menerus dan saat ini dipergunakan untuk <strong>{{peruntukan}}</strong>.</p>
<p>Bidang tanah tersebut bukan merupakan aset negara/desa dan tidak dalam sengketa dengan pihak lain. Apabila di kemudian hari pernyataan ini tidak benar, saya bersedia dituntut sesuai hukum yang berlaku.</p>
<p>Demikian surat pernyataan ini dibuat dengan penuh tanggung jawab dan diketahui oleh Pemerintah Desa Ngimbang.</p>`
  },

  // ================= D. PENGANTAR (6) =================
  {
    code: 'SPSKCK',
    category: 'Pengantar',
    name: 'Surat Pengantar SKCK',
    klasifikasi_kode: '300',
    description: 'Pengantar penerbitan Surat Keterangan Catatan Kepolisian di Polsek/Polres.',
    title: 'SURAT PENGANTAR PEMBUATAN SKCK',
    extra_fields: [
      { name: 'keperluan', label: 'Keperluan Pembuatan SKCK', type: 'text', required: true, placeholder: 'Contoh: Melamar Pekerjaan / Pendaftaran CPNS / PPPK' },
      { name: 'tujuan_polsek', label: 'Ditujukan Kepada', type: 'text', required: true, placeholder: 'Contoh: Kepala Kepolisian Sektor Palang / Polres Tuban' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan catatan ketertiban masyarakat dan keterangan Ketua RT/RW setempat, yang bersangkutan adalah benar warga Desa Ngimbang yang berkelakuan baik, tidak pernah tersangkut perkara kriminal, dan tidak terlibat organisasi terlarang.</p>
<p>Surat pengantar ini ditujukan kepada <strong>{{tujuan_polsek}}</strong> guna penerbitan SKCK untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat pengantar ini dibuat agar mendapat pelayanan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPN',
    category: 'Pengantar',
    name: 'Surat Pengantar Nikah',
    klasifikasi_kode: '474.2',
    description: 'Surat pengantar administrasi pernikahan ke KUA Kecamatan Palang.',
    title: 'SURAT PENGANTAR NIKAH',
    extra_fields: [
      { name: 'status_perkawinan_nikah', label: 'Status Perkawinan Calon', type: 'select', required: true, options: ['Jejaka', 'Perawan', 'Duda', 'Janda'] },
      { name: 'nama_calon_pasangan', label: 'Nama Calon Pasangan', type: 'text', required: true, placeholder: 'Nama lengkap calon suami/istri' },
      { name: 'rencana_tanggal', label: 'Rencana Tanggal Pernikahan', type: 'text', required: false, placeholder: 'Contoh: 15 Desember 2026' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Adalah benar warga Desa Ngimbang dengan status <strong>{{status_perkawinan_nikah}}</strong> yang bermaksud melangsungkan pernikahan dengan <strong>{{nama_calon_pasangan}}</strong> (rencana pelaksanaan: {{rencana_tanggal}}).</p>
<p>Demikian surat pengantar nikah ini dibuat untuk melengkapi berkas administrasi ke Kantor Urusan Agama (KUA) Kecamatan Palang.</p>`
  },
  {
    code: 'SPKTP',
    category: 'Pengantar',
    name: 'Surat Pengantar KTP',
    klasifikasi_kode: '474.4',
    description: 'Pengantar perekaman atau pencetakan ulang e-KTP di Kecamatan / Disdukcapil.',
    title: 'SURAT PENGANTAR PEMBUATAN KTP',
    extra_fields: [
      { name: 'jenis_permohonan', label: 'Jenis Permohonan KTP', type: 'select', required: true, options: ['Permohonan Baru (Pemula)', 'Penggantian Rusak', 'Penggantian Hilang', 'Perubahan Data'] },
      { name: 'keterangan_tambahan', label: 'Keterangan Tambahan', type: 'text', required: false, placeholder: 'Opsional' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Adalah benar warga Desa Ngimbang yang bermaksud mengajukan permohonan penerbitan Kartu Tanda Penduduk Elektronik (e-KTP) dengan jenis permohonan: <strong>{{jenis_permohonan}}</strong>.</p>
<p>Keterangan tambahan: {{keterangan_tambahan}}.</p>
<p>Demikian surat pengantar ini dibuat untuk dapat diproses pada Kantor Kecamatan Palang / Dinas Kependudukan dan Pencatatan Sipil Kabupaten Tuban.</p>`
  },
  {
    code: 'SPKK',
    category: 'Pengantar',
    name: 'Surat Pengantar KK',
    klasifikasi_kode: '474.1',
    description: 'Pengantar pembuatan atau perubahan data Kartu Keluarga (KK).',
    title: 'SURAT PENGANTAR KARTU KELUARGA',
    extra_fields: [
      { name: 'jenis_permohonan_kk', label: 'Jenis Permohonan KK', type: 'select', required: true, options: ['Pembuatan KK Baru', 'Penambahan Anggota Keluarga', 'Pengurangan Anggota Keluarga', 'Perubahan Elemen Data'] },
      { name: 'alasan', label: 'Keterangan / Alasan Perubahan', type: 'text', required: true, placeholder: 'Contoh: Penambahan anak baru lahir / Pisah KK' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Bermaksud mengajukan permohonan Kartu Keluarga (KK) dengan kategori: <strong>{{jenis_permohonan_kk}}</strong> dengan keterangan: <strong>{{alasan}}</strong>.</p>
<p>Demikian surat pengantar ini dibuat agar dapat dipergunakan sebagai syarat pengurusan di Kecamatan Palang / Disdukcapil Kabupaten Tuban.</p>`
  },
  {
    code: 'SKHIL',
    category: 'Pengantar',
    name: 'Surat Keterangan Kehilangan',
    klasifikasi_kode: '300',
    description: 'Surat pengantar laporan kehilangan barang atau dokumen penting ke Kepolisian.',
    title: 'SURAT KETERANGAN KEHILANGAN',
    extra_fields: [
      { name: 'barang_hilang', label: 'Barang / Dokumen yang Hilang', type: 'textarea', required: true, placeholder: 'Contoh: 1 (satu) buah Kartu Tanda Penduduk (KTP) dan STNK Motor' },
      { name: 'lokasi_hilang', label: 'Perkiraan Lokasi Hilang', type: 'text', required: true, placeholder: 'Contoh: Di sekitar Pasar Palang / Jalan Raya Ngimbang' },
      { name: 'waktu_hilang', label: 'Perkiraan Waktu Kehilangan', type: 'text', required: true, placeholder: 'Contoh: Senin, 25 November 2026 sekitar pukul 10.00 WIB' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa menurut laporan dari warga kami:</p>
${CITIZEN_TABLE_BLOCK}
<p>Yang bersangkutan melaporkan telah kehilangan barang/dokumen berharga berupa: <strong>{{barang_hilang}}</strong>.</p>
<p>Peristiwa kehilangan diperkirakan terjadi pada <strong>{{waktu_hilang}}</strong> di sekitar <strong>{{lokasi_hilang}}</strong>.</p>
<p>Surat keterangan ini dibuat sebagai pengantar untuk pembuatan Surat Tanda Penerimaan Laporan Kehilangan (STPLK) di Kantor Kepolisian terdekat.</p>`
  },
  {
    code: 'SPAW',
    category: 'Pengantar',
    name: 'Surat Pernyataan Ahli Waris',
    klasifikasi_kode: '474.3',
    description: 'Surat pernyataan daftar ahli waris yang sah diketahui Kepala Desa.',
    title: 'SURAT PERNYATAAN AHLI WARIS',
    extra_fields: [
      { name: 'nama_pewaris', label: 'Nama Almarhum / Pewaris', type: 'text', required: true, placeholder: 'Nama lengkap almarhum/almarhumah' },
      { name: 'tgl_wafat_pewaris', label: 'Tanggal Meninggal Pewaris', type: 'text', required: true, placeholder: 'Contoh: 10 Mei 2025' },
      { name: 'daftar_ahli_waris', label: 'Daftar Ahli Waris Sah', type: 'textarea', required: true, placeholder: '1. Nama (Istri) \n2. Nama (Anak Kandung)' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pencairan Tabungan Bank / Balik Nama Sertifikat' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini selaku perwakilan keluarga / ahli waris:</p>
${CITIZEN_TABLE_BLOCK}
<p>Menyatakan dengan sebenarnya bahwa Almarhum/Almarhumah <strong>{{nama_pewaris}}</strong> yang telah meninggal dunia pada tanggal <strong>{{tgl_wafat_pewaris}}</strong> meninggalkan ahli waris yang sah sebagai berikut:</p>
<p style="margin-left:20px; white-space:pre-line;">{{daftar_ahli_waris}}</p>
<p>Surat pernyataan ahli waris ini dibuat untuk keperluan: <strong>{{keperluan}}</strong> dan diketahui oleh Pemerintah Desa Ngimbang.</p>`
  },

  // ================= E. PEMERINTAHAN (7) =================
  {
    code: 'SUND',
    category: 'Pemerintahan',
    name: 'Surat Undangan',
    klasifikasi_kode: '005',
    description: 'Surat undangan resmi rapat atau kegiatan Pemerintah Desa Ngimbang.',
    title: 'SURAT UNDANGAN',
    extra_fields: [
      { name: 'perihal', label: 'Perihal Undangan', type: 'text', required: true, placeholder: 'Contoh: Undangan Musyawarah Desa (Musdes)' },
      { name: 'hari_tanggal', label: 'Hari / Tanggal Acara', type: 'text', required: true, placeholder: 'Contoh: Rabu, 2 Desember 2026' },
      { name: 'waktu_acara', label: 'Waktu / Pukul', type: 'text', required: true, placeholder: 'Contoh: 09.00 WIB s.d. Selesai' },
      { name: 'tempat_acara', label: 'Tempat Acara', type: 'text', required: true, placeholder: 'Contoh: Balai Desa Ngimbang' },
      { name: 'agenda', label: 'Agenda / Acara', type: 'textarea', required: true, placeholder: 'Pembahasan RKPDes Tahun Anggaran 2027' }
    ],
    body_html: `<p>Kepada Yth.<br/>Bapak/Ibu/Sdr/i <strong>{{nama}}</strong><br/>Di {{alamat}}, Desa {{desa}}</p>
<p>Dengan hormat,<br/>Mengharap kehadiran Bapak/Ibu/Saudara/i pada acara <strong>{{perihal}}</strong> yang diselenggarakan oleh Pemerintah Desa Ngimbang, pada:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:160px; padding:3px 0;">Hari / Tanggal</td><td style="width:16px;">:</td><td><strong>{{hari_tanggal}}</strong></td></tr>
  <tr><td style="padding:3px 0;">Pukul</td><td>:</td><td>{{waktu_acara}}</td></tr>
  <tr><td style="padding:3px 0;">Tempat</td><td>:</td><td>{{tempat_acara}}</td></tr>
  <tr><td style="padding:3px 0; vertical-align:top;">Agenda</td><td style="vertical-align:top;">:</td><td>{{agenda}}</td></tr>
</table>
<p>Mengingat pentingnya acara tersebut, dimohon kehadirannya tepat pada waktunya. Atas perhatian dan kehadirannya kami ucapkan terima kasih.</p>`
  },
  {
    code: 'STUG',
    category: 'Pemerintahan',
    name: 'Surat Tugas',
    klasifikasi_kode: '094',
    description: 'Surat perintah tugas resmi dari Kepala Desa kepada perangkat atau warga.',
    title: 'SURAT TUGAS',
    extra_fields: [
      { name: 'jabatan_ditugaskan', label: 'Jabatan / Kedudukan', type: 'text', required: true, placeholder: 'Contoh: Sekretaris Desa / Kaur Keuangan' },
      { name: 'uraian_tugas', label: 'Uraian Tugas yang Diberikan', type: 'textarea', required: true, placeholder: 'Contoh: Mengikuti Rapat Koordinasi Pengelolaan Keuangan Desa di Pendopo Kecamatan Palang' },
      { name: 'tanggal_tugas', label: 'Tanggal Pelaksanaan Tugas', type: 'text', required: true, placeholder: 'Contoh: 30 November 2026' },
      { name: 'tempat_tugas', label: 'Lokasi Tugas', type: 'text', required: true, placeholder: 'Contoh: Kantor Kecamatan Palang' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, dengan ini menugaskan kepada:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Nama</td><td style="width:16px;">:</td><td><strong>{{nama}}</strong></td></tr>
  <tr><td style="padding:3px 0;">NIK</td><td>:</td><td>{{nik}}</td></tr>
  <tr><td style="padding:3px 0;">Jabatan</td><td>:</td><td>{{jabatan_ditugaskan}}</td></tr>
  <tr><td style="padding:3px 0;">Alamat</td><td>:</td><td>{{alamat}}, Desa {{desa}}</td></tr>
</table>
<p>Untuk melaksanakan tugas: <strong>{{uraian_tugas}}</strong> pada tanggal <strong>{{tanggal_tugas}}</strong> bertempat di <strong>{{tempat_tugas}}</strong>.</p>
<p>Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh rasa tanggung jawab dan melaporkan hasilnya setelah selesai bertugas.</p>`
  },
  {
    code: 'SREK',
    category: 'Pemerintahan',
    name: 'Surat Rekomendasi',
    klasifikasi_kode: '400',
    description: 'Surat rekomendasi resmi Pemerintah Desa Ngimbang untuk kegiatan atau perizinan.',
    title: 'SURAT REKOMENDASI',
    extra_fields: [
      { name: 'perihal_rekomendasi', label: 'Perihal Rekomendasi', type: 'text', required: true, placeholder: 'Contoh: Rekomendasi Izin Keramaian / Kegiatan Karang Taruna' },
      { name: 'isi_rekomendasi', label: 'Uraian / Pertimbangan Rekomendasi', type: 'textarea', required: true, placeholder: 'Jelaskan kegiatan/permohonan yang direkomendasikan' },
      { name: 'ditujukan_kepada', label: 'Ditujukan Kepada', type: 'text', required: true, placeholder: 'Contoh: Camat Palang / Kapolsek Palang' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, memberikan rekomendasi kepada:</p>
${CITIZEN_TABLE_BLOCK}
<p>Sehubungan dengan permohonan yang bersangkutan perihal <strong>{{perihal_rekomendasi}}</strong> yang ditujukan kepada <strong>{{ditujukan_kepada}}</strong>, dengan uraian: {{isi_rekomendasi}}.</p>
<p>Pada prinsipnya Pemerintah Desa Ngimbang tidak keberatan dan mendukung sepanjang memenuhi peraturan perundang-undangan yang berlaku.</p>
<p>Demikian surat rekomendasi ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKUA',
    category: 'Pemerintahan',
    name: 'Surat Kuasa',
    klasifikasi_kode: '470',
    description: 'Surat kuasa pemberian wewenang pengurusan administrasi antar warga.',
    title: 'SURAT KUASA',
    extra_fields: [
      { name: 'nama_penerima_kuasa', label: 'Nama Penerima Kuasa', type: 'text', required: true, placeholder: 'Nama lengkap penerima kuasa' },
      { name: 'nik_penerima_kuasa', label: 'NIK Penerima Kuasa', type: 'text', required: true, placeholder: '16 digit NIK' },
      { name: 'alamat_penerima_kuasa', label: 'Alamat Penerima Kuasa', type: 'text', required: true, placeholder: 'Alamat lengkap' },
      { name: 'objek_kuasa', label: 'Keperluan / Wewenang yang Dikuasakan', type: 'textarea', required: true, placeholder: 'Contoh: Mengurus pengambilan dokumen kependudukan di Disdukcapil Tuban' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini selaku <strong>PEMBERI KUASA</strong>:</p>
${CITIZEN_TABLE_BLOCK}
<p>Dengan ini memberikan kuasa penuh kepada <strong>PENERIMA KUASA</strong>:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Nama Lengkap</td><td style="width:16px;">:</td><td><strong>{{nama_penerima_kuasa}}</strong></td></tr>
  <tr><td style="padding:3px 0;">NIK</td><td>:</td><td>{{nik_penerima_kuasa}}</td></tr>
  <tr><td style="padding:3px 0;">Alamat</td><td>:</td><td>{{alamat_penerima_kuasa}}</td></tr>
</table>
<p>Khusus untuk melakukan pengurusan: <strong>{{objek_kuasa}}</strong>.</p>
<p>Demikian surat kuasa ini dibuat dalam keadaan sadar dan tanpa paksaan untuk dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPEM',
    category: 'Pemerintahan',
    name: 'Surat Pemberitahuan',
    klasifikasi_kode: '005',
    description: 'Surat pemberitahuan resmi Pemerintah Desa Ngimbang kepada warga atau lembaga.',
    title: 'SURAT PEMBERITAHUAN',
    extra_fields: [
      { name: 'perihal_pemberitahuan', label: 'Perihal Pemberitahuan', type: 'text', required: true, placeholder: 'Contoh: Pelaksanaan Kerja Bakti Bersih Desa' },
      { name: 'isi_pemberitahuan', label: 'Isi Pemberitahuan', type: 'textarea', required: true, placeholder: 'Tuliskan rincian pemberitahuan secara lengkap' },
      { name: 'waktu_berlaku', label: 'Waktu / Jadwal Pelaksanaan', type: 'text', required: false, placeholder: 'Contoh: Minggu, 6 Desember 2026 pukul 07.00 WIB' }
    ],
    body_html: `<p>Kepada Yth.<br/><strong>{{nama}}</strong><br/>Di {{alamat}}, Desa {{desa}}, Kec. {{kecamatan}}</p>
<p>Dengan hormat,<br/>Bersama ini Pemerintah Desa Ngimbang menyampaikan pemberitahuan perihal <strong>{{perihal_pemberitahuan}}</strong>.</p>
<p>{{isi_pemberitahuan}}</p>
<p>Waktu pelaksanaan / ketentuan berlaku: <strong>{{waktu_berlaku}}</strong>.</p>
<p>Demikian surat pemberitahuan ini disampaikan untuk menjadi perhatian dan dilaksanakan bersama.</p>`
  },
  {
    code: 'SKPEN',
    category: 'Pemerintahan',
    name: 'Surat Keterangan Penelitian',
    klasifikasi_kode: '070',
    description: 'Izin / keterangan pelaksanaan kegiatan penelitian, KKN, atau observasi di Desa Ngimbang.',
    title: 'SURAT KETERANGAN PENELITIAN',
    extra_fields: [
      { name: 'instansi_asal', label: 'Asal Perguruan Tinggi / Instansi', type: 'text', required: true, placeholder: 'Contoh: Universitas Ronggolawe Tuban' },
      { name: 'judul_penelitian', label: 'Judul / Topik Penelitian', type: 'textarea', required: true, placeholder: 'Contoh: Analisis Pelayanan Publik Berbasis Digital di Desa Ngimbang' },
      { name: 'periode_penelitian', label: 'Periode Pelaksanaan', type: 'text', required: true, placeholder: 'Contoh: 1 Desember 2026 s.d. 31 Januari 2027' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Mahasiswa / Peneliti dari <strong>{{instansi_asal}}</strong> telah diberikan izin dan benar melaksanakan kegiatan penelitian/observasi di lingkungan Pemerintah Desa Ngimbang dengan judul:</p>
<p style="margin-left:20px; font-style:italic;">"{{judul_penelitian}}"</p>
<p>Kegiatan dilaksanakan pada periode <strong>{{periode_penelitian}}</strong>.</p>
<p>Demikian surat keterangan penelitian ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKBI',
    category: 'Pemerintahan',
    name: 'Surat Keterangan Beda Identitas',
    klasifikasi_kode: '470',
    description: 'Menerangkan perbedaan penulisan nama/tanggal lahir pada dua dokumen kependudukan milik satu orang yang sama.',
    title: 'SURAT KETERANGAN BEDA IDENTITAS',
    extra_fields: [
      { name: 'dokumen_satu', label: 'Identitas pada Dokumen 1 (misal: KTP/KK)', type: 'text', required: true, placeholder: 'Contoh: Pada KTP tertulis Ahmad Fauzi' },
      { name: 'dokumen_dua', label: 'Identitas pada Dokumen 2 (misal: Ijazah/Buku Nikah)', type: 'text', required: true, placeholder: 'Contoh: Pada Ijazah tertulis Achmad Fauzi' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Persyaratan Perbankan / BPJS / Paspor' }
    ],
    body_html: `<p>Yang bertanda tangan di bawah ini {{jabatan_kepala_desa}} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban, menerangkan bahwa:</p>
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan pemeriksaan dokumen yang diajukan oleh pemohon, terdapat perbedaan penulisan identitas antara lain:</p>
<table style="width:100%; border-collapse:collapse; margin: 8px 0 12px 20px;">
  <tr><td style="width:190px; padding:3px 0;">Dokumen Pertama</td><td style="width:16px;">:</td><td>{{dokumen_satu}}</td></tr>
  <tr><td style="padding:3px 0;">Dokumen Kedua</td><td>:</td><td>{{dokumen_dua}}</td></tr>
</table>
<p>Dengan ini diterangkan bahwa kedua identitas tersebut merujuk pada <strong>SATU ORANG YANG SAMA</strong>. Surat ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>`
  },
  {
    code: 'DTSEN',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Pembaruan Data Sosial Ekonomi Keluarga (DTSEN)',
    klasifikasi_kode: '460',
    description: 'Surat keterangan dan pernyataan pembaruan Data Tunggal Sosial Ekonomi Nasional (DTSEN) tanpa kop surat.',
    title: 'SURAT KETERANGAN',
    style_config: {
      ...DEFAULT_STYLE,
      showKop: false,
      hideLetterNumber: true,
      dualSignature: true
    },
    extra_fields: [
      { name: 'provinsi', label: 'Provinsi', type: 'text', required: true },
      { name: 'kabupaten', label: 'Kabupaten/Kota', type: 'text', required: true },
      { name: 'kecamatan', label: 'Kecamatan', type: 'text', required: true },
      { name: 'desa', label: 'Desa/Kelurahan', type: 'text', required: true },
      { name: 'dusun', label: 'Dusun / RT / RW', type: 'text', required: true, placeholder: 'Contoh: Dusun Krajan / RT 001 / RW 001' },
      { name: 'nama_kepala_keluarga', label: 'Nama Kepala Keluarga', type: 'text', required: true, placeholder: 'Sesuai Kartu Keluarga' },
      { name: 'jumlah_anggota_keluarga', label: 'Jumlah Anggota Keluarga', type: 'text', required: true, placeholder: 'Contoh: 4 Orang' },
      { name: 'tanggal_pemutakhiran', label: 'Tanggal Pemutakhiran', type: 'date', required: true },
      { name: 'keterangan', label: 'Keterangan (Opsional)', type: 'textarea', required: false, placeholder: 'Tambahkan keterangan bila perlu' }
    ],
    body_html: `<div style="text-align:center; font-weight:bold; text-transform:uppercase; margin:0 0 12px; line-height:1.35;">
  PEMBARUAN DATA SOSIAL EKONOMI KELUARGA<br/>
  DATA TUNGGAL SOSIAL EKONOMI NASIONAL (DTSEN)
</div>
<p>Saya yang bertanda tangan di bawah ini:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 4px 0 10px 16px;">
  <tr><td style="width:205px; padding:2px 0; vertical-align:top;">Nama</td><td style="width:16px; vertical-align:top;">:</td><td style="font-weight:bold;">{{nama}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">NIK</td><td style="vertical-align:top;">:</td><td>{{nik}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Tempat, tanggal lahir</td><td style="vertical-align:top;">:</td><td>{{tempat_lahir}}, {{tanggal_lahir}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Alamat Domisili</td><td style="vertical-align:top;">:</td><td></td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Provinsi</td><td style="vertical-align:top;">:</td><td>{{provinsi}}</td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Kabupaten/Kota</td><td style="vertical-align:top;">:</td><td>{{kabupaten}}</td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Kecamatan</td><td style="vertical-align:top;">:</td><td>{{kecamatan}}</td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Desa/Kelurahan*</td><td style="vertical-align:top;">:</td><td>{{desa}}</td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Dusun/RT/RW*</td><td style="vertical-align:top;">:</td><td>{{dusun}}</td></tr>
  <tr><td style="padding:2px 0 2px 18px; vertical-align:top;">&bull;&nbsp; Alamat lengkap</td><td style="vertical-align:top;">:</td><td>{{alamat}}</td></tr>
</table>
<p>Telah melakukan pembaruan data sosial ekonomi keluarga dalam rangka penyusunan Data Tunggal Sosial Ekonomi Nasional (DTSEN) melalui laman Cek DTSEN dengan informasi keluarga sebagai berikut:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 4px 0 12px 16px;">
  <tr><td style="width:205px; padding:2px 0; vertical-align:top;">Nomor Kartu Keluarga</td><td style="width:16px; vertical-align:top;">:</td><td>{{nomor_kk}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Nama Kepala Keluarga</td><td style="vertical-align:top;">:</td><td style="font-weight:bold;">{{nama_kepala_keluarga}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Jumlah Anggota Keluarga</td><td style="vertical-align:top;">:</td><td>{{jumlah_anggota_keluarga}}</td></tr>
  <tr><td style="padding:2px 0; vertical-align:top;">Tanggal pemutakhiran</td><td style="vertical-align:top;">:</td><td>{{tanggal_pemutakhiran}}</td></tr>
</table>
<p style="margin-bottom:6px;">Menyatakan beberapa hal sebagai berikut:</p>
<table style="width:100%; border-collapse:collapse; font-size:10.5pt; margin-bottom:10px;">
  <tr>
    <td style="border:1px dashed #222; padding:6px 8px; vertical-align:top;">&bull;&nbsp; Saya menyatakan bahwa seluruh data dan informasi yang saya sampaikan dalam dokumen ini adalah benar, lengkap, dan dapat dipertanggungjawabkan.</td>
    <td style="border:1px dashed #222; width:56px; text-align:center; vertical-align:middle; font-size:9pt;"><em>cek</em><br/><span style="font-size:15pt;">&#9744;</span></td>
  </tr>
  <tr>
    <td style="border:1px dashed #222; padding:6px 8px; vertical-align:top;">&bull;&nbsp; Apabila di kemudian hari ditemukan ketidaksesuaian atau ketidakbenaran atas data yang saya berikan, maka saya bersedia bertanggung jawab sesuai ketentuan yang berlaku.</td>
    <td style="border:1px dashed #222; text-align:center; vertical-align:middle;"><span style="font-size:15pt;">&#9744;</span></td>
  </tr>
  <tr>
    <td style="border:1px dashed #222; padding:6px 8px; vertical-align:top;">&bull;&nbsp; Surat pernyataan ini dibuat dengan sebenar-benarnya tanpa adanya paksaan dari pihak mana pun.</td>
    <td style="border:1px dashed #222; text-align:center; vertical-align:middle;"><span style="font-size:15pt;">&#9744;</span></td>
  </tr>
  <tr>
    <td style="border:1px dashed #222; padding:6px 8px; vertical-align:top;">&bull;&nbsp; Data dan keterangan yang tercantum dalam dokumen ini telah sesuai dengan kondisi sebenarnya di lapangan.</td>
    <td style="border:1px dashed #222; text-align:center; vertical-align:middle;"><span style="font-size:15pt;">&#9744;</span></td>
  </tr>
  <tr>
    <td style="border:1px dashed #222; padding:6px 8px; vertical-align:top;">&bull;&nbsp; Saya menjamin bahwa seluruh informasi yang diberikan merupakan fakta yang benar dan bukan hasil rekayasa.</td>
    <td style="border:1px dashed #222; text-align:center; vertical-align:middle;"><span style="font-size:15pt;">&#9744;</span></td>
  </tr>
</table>
<p>Demikian surat pernyataan ini dibuat untuk digunakan sebagaimana mestinya.</p>`
  },
  // ================= F. TAMBAHAN SURAT LAYANAN DESA (22) =================
  {
    code: 'SKKTPS',
    category: 'Kependudukan',
    name: 'Surat Keterangan KTP Dalam Proses',
    klasifikasi_kode: '470',
    description: 'Menerangkan bahwa pemohon sedang dalam proses pengurusan/perekaman KTP-el.',
    title: 'SURAT KETERANGAN KTP DALAM PROSES',
    extra_fields: [
      { name: 'tanggal_perekaman', label: 'Tanggal Perekaman / Pengajuan', type: 'text', required: true, placeholder: 'Contoh: 10 Desember 2026' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengurusan Perbankan / Pekerjaan' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan catatan administrasi kependudukan desa, orang tersebut di atas adalah benar warga Desa {{desa}} yang saat ini sedang dalam proses pengurusan/penerbitan KTP Elektronik (KTP-el) sejak tanggal <strong>{{tanggal_perekaman}}</strong>.</p>
<p>Surat keterangan ini diterbitkan sebagai pengganti identitas sementara untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKBN',
    category: 'Kependudukan',
    name: 'Surat Keterangan Beda Nama / Tanggal Lahir',
    klasifikasi_kode: '470',
    description: 'Menjelaskan perbedaan penulisan nama atau tanggal lahir pada dokumen resmi.',
    title: 'SURAT KETERANGAN BEDA NAMA / TANGGAL LAHIR',
    extra_fields: [
      { name: 'dokumen_a', label: 'Dokumen Pertama & Isinya', type: 'text', required: true, placeholder: 'Contoh: KTP/KK tertulis Ahmad Wahid (01-01-1998)' },
      { name: 'dokumen_b', label: 'Dokumen Kedua & Isinya', type: 'text', required: true, placeholder: 'Contoh: Ijazah tertulis Achmad Wahid (02-01-1998)' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pemberkasan CPNS / Perbankan' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa terdapat perbedaan penulisan data identitas pada dokumen milik yang bersangkutan, yaitu pada <strong>{{dokumen_a}}</strong> dan pada <strong>{{dokumen_b}}</strong>, yang sesungguhnya merujuk pada <strong>satu orang yang sama</strong>.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKIK',
    category: 'Kependudukan',
    name: 'Surat Keterangan Izin Keramaian / Hajatan',
    klasifikasi_kode: '300',
    description: 'Keterangan pengantar izin keramaian atau acara hajatan warga di wilayah desa.',
    title: 'SURAT KETERANGAN IZIN KERAMAIAN',
    extra_fields: [
      { name: 'nama_acara', label: 'Nama / Jenis Acara', type: 'text', required: true, placeholder: 'Contoh: Resepsi Pernikahan / Pengajian Umum' },
      { name: 'hari_tanggal_acara', label: 'Hari & Tanggal Pelaksanaan', type: 'text', required: true, placeholder: 'Contoh: Minggu, 20 Desember 2026' },
      { name: 'waktu_acara', label: 'Waktu Pelaksanaan', type: 'text', required: true, placeholder: 'Contoh: 08.00 WIB s/d Selesai' },
      { name: 'lokasi_acara', label: 'Lokasi Acara', type: 'text', required: true, placeholder: 'Contoh: Halaman Rumah Pemohon RT 002 RW 001' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Yang bersangkutan bermaksud menyelenggarakan kegiatan/keramaian berupa <strong>{{nama_acara}}</strong> yang akan dilaksanakan pada:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 6px 0 12px 20px;">
  <tr><td style="width:190px; padding:2px 0;">Hari / Tanggal</td><td style="width:16px;">:</td><td>{{hari_tanggal_acara}}</td></tr>
  <tr><td style="padding:2px 0;">Waktu</td><td>:</td><td>{{waktu_acara}}</td></tr>
  <tr><td style="padding:2px 0;">Tempat</td><td>:</td><td>{{lokasi_acara}}</td></tr>
</table>
<p>Pada prinsipnya Pemerintah Desa tidak berkeberatan atas kegiatan tersebut sepanjang tetap menjaga ketertiban, keamanan, dan ketenteraman lingkungan sekitar.</p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagai pengantar izin keramaian ke pihak berwenang.</p>`
  },
  {
    code: 'SKBR',
    category: 'Kependudukan',
    name: 'Surat Keterangan Kelakuan Baik',
    klasifikasi_kode: '300',
    description: 'Menerangkan bahwa warga berkelakuan baik dan tidak pernah terlibat pelanggaran hukum.',
    title: 'SURAT KETERANGAN KELAKUAN BAIK',
    extra_fields: [
      { name: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true, placeholder: 'Contoh: Melamar Pekerjaan / Pendaftaran Pendidikan' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan pengamatan serta catatan Pemerintah Desa {{desa}} dan laporan Ketua RT/RW setempat, orang tersebut di atas benar-benar berkelakuan baik, taat terhadap norma masyarakat, dan tidak pernah terlibat tindak pidana atau pelanggaran hukum.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKKDK',
    category: 'Kependudukan',
    name: 'Surat Keterangan Kebenaran Data Kependudukan',
    klasifikasi_kode: '470',
    description: 'Menegaskan kebenaran data penduduk sesuai register desa dan kartu keluarga.',
    title: 'SURAT KETERANGAN KEBENARAN DATA KEPENDUDUKAN',
    extra_fields: [
      { name: 'uraian_kebenaran', label: 'Data yang Ditegaskan', type: 'textarea', required: true, placeholder: 'Contoh: Nama, NIK, dan alamat domisili benar sesuai register kependudukan desa.' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Verifikasi Data Perbankan / BPJS' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa data kependudukan yang bersangkutan telah sesuai dengan buku induk kependudukan desa dengan keterangan: <strong>{{uraian_kebenaran}}</strong>.</p>
<p>Surat keterangan ini diterbitkan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan seperlunya.</p>`
  },
  {
    code: 'SKDTKS',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Terdaftar DTKS',
    klasifikasi_kode: '460',
    description: 'Menerangkan status warga dalam Data Terpadu Kesejahteraan Sosial (DTKS).',
    title: 'SURAT KETERANGAN TERDAFTAR DTKS',
    extra_fields: [
      { name: 'id_dtks', label: 'ID / Desil DTKS (jika ada)', type: 'text', required: false, placeholder: 'Contoh: Desil 1 / Terdaftar DTKS Kemensos' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengajuan KIP Kuliah / Bantuan Sosial' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan data kesejahteraan sosial di Pemerintah Desa {{desa}}, orang tersebut di atas tercatat sebagai warga kurang mampu / terdaftar dalam Data Terpadu Kesejahteraan Sosial (DTKS) dengan keterangan: <strong>{{id_dtks}}</strong>.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKUMKM',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Pendukung IUMK / NIB',
    klasifikasi_kode: '510',
    description: 'Surat keterangan usaha mikro/kecil sebagai syarat pengurusan IUMK atau NIB.',
    title: 'SURAT KETERANGAN USAHA MIKRO DAN KECIL',
    extra_fields: [
      { name: 'nama_usaha', label: 'Nama Usaha', type: 'text', required: true, placeholder: 'Contoh: Toko Sembako Berkah' },
      { name: 'jenis_usaha', label: 'Bidang / Jenis Usaha', type: 'text', required: true, placeholder: 'Contoh: Perdagangan Eceran / Kuliner' },
      { name: 'alamat_usaha', label: 'Alamat Tempat Usaha', type: 'text', required: true, placeholder: 'Contoh: Jl. Raya Ngimbang RT 001 RW 001' },
      { name: 'lama_usaha', label: 'Lama Berdiri', type: 'text', required: true, placeholder: 'Contoh: 3 Tahun' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar memiliki dan menjalankan usaha mikro/kecil dengan rincian:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 6px 0 12px 20px;">
  <tr><td style="width:190px; padding:2px 0;">Nama Usaha</td><td style="width:16px;">:</td><td><strong>{{nama_usaha}}</strong></td></tr>
  <tr><td style="padding:2px 0;">Bidang Usaha</td><td>:</td><td>{{jenis_usaha}}</td></tr>
  <tr><td style="padding:2px 0;">Alamat Usaha</td><td>:</td><td>{{alamat_usaha}}</td></tr>
  <tr><td style="padding:2px 0;">Lama Usaha</td><td>:</td><td>{{lama_usaha}}</td></tr>
</table>
<p>Surat keterangan ini dibuat sebagai persyaratan pengurusan IUMK / NIB dan permodalan usaha.</p>
<p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKBPJS',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Pengajuan BPJS PBI / KIS',
    klasifikasi_kode: '440',
    description: 'Pengantar pengajuan kepesertaan BPJS Kesehatan Penerima Bantuan Iuran (PBI).',
    title: 'SURAT KETERANGAN PENGAJUAN BPJS PBI / KIS',
    extra_fields: [
      { name: 'fasilitas_kesehatan', label: 'Faskes Tingkat I Pilihan', type: 'text', required: false, placeholder: 'Contoh: Puskesmas Palang' },
      { name: 'keterangan', label: 'Keterangan Tambahan', type: 'textarea', required: false, placeholder: 'Contoh: Keluarga tidak mampu dan belum memiliki jaminan kesehatan aktif.' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar-benar warga Desa {{desa}} dari keluarga kurang mampu yang membutuhkan jaminan kesehatan BPJS PBI / KIS dengan pilihan Faskes Tingkat I: <strong>{{fasilitas_kesehatan}}</strong>.</p>
<p>Keterangan tambahan: {{keterangan}}</p>
<p>Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagai kelengkapan pengajuan ke Dinas Sosial / BPJS Kesehatan.</p>`
  },
  {
    code: 'SKBEA',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Tidak Mampu untuk Beasiswa',
    klasifikasi_kode: '420',
    description: 'SKTM khusus pengajuan beasiswa sekolah, kuliah, atau KIP Kuliah.',
    title: 'SURAT KETERANGAN TIDAK MAMPU (BEASISWA)',
    extra_fields: [
      { name: 'nama_instansi_pendidikan', label: 'Nama Sekolah / Perguruan Tinggi', type: 'text', required: true, placeholder: 'Contoh: Universitas Airlangga / SMAN 1 Tuban' },
      { name: 'nama_orang_tua', label: 'Nama Orang Tua / Wali', type: 'text', required: true, placeholder: 'Contoh: Bapak Suparman' },
      { name: 'penghasilan_ortu', label: 'Penghasilan Orang Tua / Bulan', type: 'text', required: true, placeholder: 'Contoh: Rp 1.200.000 / bulan' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan merupakan anak dari <strong>{{nama_orang_tua}}</strong> dengan penghasilan rata-rata orang tua sebesar <strong>{{penghasilan_ortu}}</strong> dan termasuk dalam kategori keluarga kurang mampu di Desa {{desa}}.</p>
<p>Surat keterangan ini diterbitkan untuk keperluan pengajuan beasiswa pada <strong>{{nama_instansi_pendidikan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKPKH',
    category: 'Sosial dan Ekonomi',
    name: 'Surat Keterangan Penerima Bantuan Sosial',
    klasifikasi_kode: '460',
    description: 'Menerangkan status penerima bantuan sosial seperti PKH, BPNT, atau BLT Desa.',
    title: 'SURAT KETERANGAN PENERIMA BANTUAN SOSIAL',
    extra_fields: [
      { name: 'jenis_bantuan', label: 'Jenis Bantuan Sosial', type: 'text', required: true, placeholder: 'Contoh: Program Keluarga Harapan (PKH) / BPNT' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Validasi Data Penerima Manfaat' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan daftar Keluarga Penerima Manfaat (KPM) Desa {{desa}}, orang tersebut di atas benar tercatat sebagai penerima bantuan sosial berupa <strong>{{jenis_bantuan}}</strong>.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan seperlunya.</p>`
  },
  {
    code: 'SKJB',
    category: 'Pertanahan',
    name: 'Surat Keterangan Jual Beli Tanah',
    klasifikasi_kode: '590',
    description: 'Keterangan pengantar transaksi jual beli bidang tanah di wilayah desa.',
    title: 'SURAT KETERANGAN JUAL BELI TANAH',
    extra_fields: [
      { name: 'nama_pembeli', label: 'Nama Pembeli / Pihak Kedua', type: 'text', required: true, placeholder: 'Contoh: Sdr. Budi Santoso' },
      { name: 'luas_tanah', label: 'Luas Tanah (m²)', type: 'text', required: true, placeholder: 'Contoh: 250 m²' },
      { name: 'lokasi_tanah', label: 'Lokasi / Persil / SPPT Tanah', type: 'text', required: true, placeholder: 'Contoh: Blok 004 Dusun Krajan Desa Ngimbang' },
      { name: 'nilai_transaksi', label: 'Nilai Transaksi (Opsional)', type: 'text', required: false, placeholder: 'Contoh: Rp 75.000.000' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan selaku pihak penjual telah sepakat melakukan transaksi jual beli sebidang tanah seluas <strong>{{luas_tanah}}</strong> yang terletak di <strong>{{lokasi_tanah}}</strong> kepada <strong>{{nama_pembeli}}</strong> dengan nilai transaksi <strong>{{nilai_transaksi}}</strong>.</p>
<p>Berdasarkan catatan register pertanahan desa, bidang tanah tersebut tidak dalam sengketa pihak manapun.</p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagai kelengkapan administrasi pertanahan/PPAT.</p>`
  },
  {
    code: 'SKLT',
    category: 'Pertanahan',
    name: 'Surat Keterangan Lokasi & Batas Tanah',
    klasifikasi_kode: '590',
    description: 'Menerangkan letak geografis dan batas-batas bidang tanah warga.',
    title: 'SURAT KETERANGAN LOKASI DAN BATAS TANAH',
    extra_fields: [
      { name: 'luas_tanah', label: 'Luas Tanah', type: 'text', required: true, placeholder: 'Contoh: 400 m²' },
      { name: 'lokasi_tanah', label: 'Letak / Dusun Tanah', type: 'text', required: true, placeholder: 'Contoh: Dusun Ngimbang Utara' },
      { name: 'batas_utara', label: 'Batas Sebelah Utara', type: 'text', required: true, placeholder: 'Contoh: Tanah Sdr. Karman' },
      { name: 'batas_selatan', label: 'Batas Sebelah Selatan', type: 'text', required: true, placeholder: 'Contoh: Jalan Desa' },
      { name: 'batas_timur', label: 'Batas Sebelah Timur', type: 'text', required: true, placeholder: 'Contoh: Tanah Sdr. Slamet' },
      { name: 'batas_barat', label: 'Batas Sebelah Barat', type: 'text', required: true, placeholder: 'Contoh: Saluran Irigasi' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa bidang tanah milik yang bersangkutan seluas <strong>{{luas_tanah}}</strong> yang terletak di <strong>{{lokasi_tanah}}</strong> memiliki batas-batas wilayah sebagai berikut:</p>
<table class="identitas-table" style="width:100%; border-collapse:collapse; margin: 6px 0 12px 20px;">
  <tr><td style="width:190px; padding:2px 0;">Sebelah Utara</td><td style="width:16px;">:</td><td>{{batas_utara}}</td></tr>
  <tr><td style="padding:2px 0;">Sebelah Selatan</td><td>:</td><td>{{batas_selatan}}</td></tr>
  <tr><td style="padding:2px 0;">Sebelah Timur</td><td>:</td><td>{{batas_timur}}</td></tr>
  <tr><td style="padding:2px 0;">Sebelah Barat</td><td>:</td><td>{{batas_barat}}</td></tr>
</table>
<p>Demikian surat keterangan lokasi dan batas tanah ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SKPT',
    category: 'Pertanahan',
    name: 'Surat Keterangan Penggarapan Tanah',
    klasifikasi_kode: '590',
    description: 'Menerangkan warga yang menggarap lahan pertanian/perkebunan di wilayah desa.',
    title: 'SURAT KETERANGAN PENGGARAPAN TANAH',
    extra_fields: [
      { name: 'lokasi_lahan', label: 'Lokasi Lahan Garapan', type: 'text', required: true, placeholder: 'Contoh: Blok Sawah Timur Desa Ngimbang' },
      { name: 'luas_lahan', label: 'Luas Lahan Garapan', type: 'text', required: true, placeholder: 'Contoh: 0,5 Hektar' },
      { name: 'komoditas', label: 'Jenis Tanaman / Komoditas', type: 'text', required: true, placeholder: 'Contoh: Padi / Jagung' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengajuan Pupuk Bersubsidi / Kelompok Tani' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar aktif menggarap lahan pertanian di <strong>{{lokasi_lahan}}</strong> seluas <strong>{{luas_lahan}}</strong> dengan komoditas utama <strong>{{komoditas}}</strong>.</p>
<p>Surat keterangan ini dibuat untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPPT',
    category: 'Pertanahan',
    name: 'Surat Pengantar Balik Nama SPPT PBB',
    klasifikasi_kode: '590',
    description: 'Pengantar pengurusan mutasi/balik nama objek pajak SPPT PBB-P2.',
    title: 'SURAT PENGANTAR BALIK NAMA SPPT PBB',
    extra_fields: [
      { name: 'nop_pbb', label: 'NOP SPPT PBB', type: 'text', required: true, placeholder: 'Contoh: 35.23.180.007.001-0123.0' },
      { name: 'nama_lama', label: 'Atas Nama Sebelumnya', type: 'text', required: true, placeholder: 'Contoh: Alm. H. Abdul Ghofur' },
      { name: 'luas_objek', label: 'Luas Tanah / Bangunan', type: 'text', required: true, placeholder: 'Contoh: Tanah 300 m² / Bangunan 90 m²' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan mengajukan permohonan mutasi/balik nama SPPT PBB-P2 dengan rincian NOP <strong>{{nop_pbb}}</strong> atas nama sebelumnya <strong>{{nama_lama}}</strong> dengan luas objek <strong>{{luas_objek}}</strong> menjadi atas nama pemohon sesuai peralihan hak yang sah.</p>
<p>Demikian surat pengantar ini dibuat untuk dapat diproses lebih lanjut pada instansi pajak daerah terkait.</p>`
  },
  {
    code: 'SPNPWP',
    category: 'Pengantar',
    name: 'Surat Pengantar Pembuatan NPWP',
    klasifikasi_kode: '970',
    description: 'Surat pengantar domisili/usaha untuk pendaftaran NPWP di Kantor Pelayanan Pajak.',
    title: 'SURAT PENGANTAR PEMBUATAN NPWP',
    extra_fields: [
      { name: 'status_wajib_pajak', label: 'Jenis Wajib Pajak', type: 'text', required: true, placeholder: 'Contoh: Wajib Pajak Orang Pribadi / Usahawan' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pendaftaran NPWP di KPP Pratama Tuban' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar berdomisili di Desa {{desa}} dan berstatus sebagai <strong>{{status_wajib_pajak}}</strong>.</p>
<p>Surat pengantar ini diberikan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat pengantar ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPPAS',
    category: 'Pengantar',
    name: 'Surat Pengantar Pembuatan Paspor / PMI',
    klasifikasi_kode: '560',
    description: 'Pengantar kependudukan desa untuk permohonan paspor atau calon pekerja migran.',
    title: 'SURAT PENGANTAR PEMBUATAN PASPOR',
    extra_fields: [
      { name: 'tujuan_negara', label: 'Tujuan Keberangkatan / Negara', type: 'text', required: true, placeholder: 'Contoh: Umroh (Arab Saudi) / Pekerja Migran (Malaysia)' },
      { name: 'keperluan', label: 'Keterangan Tambahan', type: 'text', required: false, placeholder: 'Contoh: Pengajuan Paspor Baru di Kantor Imigrasi' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar-benar warga penduduk Desa {{desa}} yang bermaksud mengurus penerbitan paspor dengan tujuan <strong>{{tujuan_negara}}</strong> ({{keperluan}}).</p>
<p>Demikian surat pengantar ini dibuat untuk dapat dipergunakan sebagai kelengkapan persyaratan pada Kantor Imigrasi / Disnaker terkait.</p>`
  },
  {
    code: 'SPIK',
    category: 'Pengantar',
    name: 'Surat Pengantar Melamar Pekerjaan',
    klasifikasi_kode: '560',
    description: 'Surat pengantar resmi desa untuk melamar pekerjaan di perusahaan atau instansi.',
    title: 'SURAT PENGANTAR MELAMAR PEKERJAAN',
    extra_fields: [
      { name: 'nama_perusahaan', label: 'Perusahaan / Instansi Tujuan', type: 'text', required: true, placeholder: 'Contoh: PT Semen Indonesia (Persero) Tbk' },
      { name: 'posisi_dilamar', label: 'Posisi yang Dilamar', type: 'text', required: true, placeholder: 'Contoh: Operator Produksi / Staf Administrasi' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan adalah benar warga Desa {{desa}} yang berkelakuan baik dan bermaksud melamar pekerjaan pada <strong>{{nama_perusahaan}}</strong> untuk posisi <strong>{{posisi_dilamar}}</strong>.</p>
<p>Demikian surat pengantar ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPBN',
    category: 'Pengantar',
    name: 'Surat Pengantar Pembukaan Rekening / KUR',
    klasifikasi_kode: '580',
    description: 'Surat pengantar domisili/usaha untuk membuka rekening bank atau pengajuan KUR.',
    title: 'SURAT PENGANTAR PERBANKAN / KUR',
    extra_fields: [
      { name: 'nama_bank', label: 'Nama Bank Tujuan', type: 'text', required: true, placeholder: 'Contoh: Bank BRI Unit Palang / Bank Jatim' },
      { name: 'jenis_layanan', label: 'Jenis Layanan Perbankan', type: 'text', required: true, placeholder: 'Contoh: Pembukaan Rekening Tabungan / Pengajuan KUR Mikro' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Menerangkan bahwa yang bersangkutan benar berdomisili di Desa {{desa}} dan saat ini membutuhkan surat pengantar guna keperluan <strong>{{jenis_layanan}}</strong> pada <strong>{{nama_bank}}</strong>.</p>
<p>Demikian surat pengantar ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'SPBD',
    category: 'Pemerintahan',
    name: 'Surat Permohonan Bantuan / Proposal Desa',
    klasifikasi_kode: '400',
    description: 'Surat pengantar permohonan bantuan atau penyampaian proposal kegiatan kepada instansi.',
    title: 'SURAT PERMOHONAN BANTUAN',
    extra_fields: [
      { name: 'kepada_instansi', label: 'Kepada Yth. Instansi', type: 'text', required: true, placeholder: 'Contoh: Bupati Tuban c.q. Kepala Dinas PMD' },
      { name: 'perihal_bantuan', label: 'Perihal / Jenis Bantuan', type: 'text', required: true, placeholder: 'Contoh: Bantuan Sarana Prasarana Jalan Lingkungan Dusun' },
      { name: 'uraian_permohonan', label: 'Uraian Singkat Permohonan', type: 'textarea', required: true, placeholder: 'Contoh: Guna mendukung kelancaran mobilitas hasil pertanian warga Desa Ngimbang.' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Dengan ini menyampaikan permohonan bantuan kepada <strong>{{kepada_instansi}}</strong> terkait <strong>{{perihal_bantuan}}</strong>.</p>
<p>Adapun alasan dan uraian singkat permohonan adalah sebagai berikut: {{uraian_permohonan}}</p>
<p>Demikian surat permohonan ini kami sampaikan, atas perhatian dan perkenannya kami ucapkan terima kasih.</p>`
  },
  {
    code: 'SKRD',
    category: 'Pemerintahan',
    name: 'Surat Keterangan Penugasan Panitia Desa',
    klasifikasi_kode: '140',
    description: 'Surat keterangan penugasan/mandat warga atau perangkat sebagai panitia kegiatan desa.',
    title: 'SURAT KETERANGAN PENUGASAN PANITIA DESA',
    extra_fields: [
      { name: 'nama_kegiatan', label: 'Nama Kegiatan / Kepanitiaan', type: 'text', required: true, placeholder: 'Contoh: Panitia Peringatan HUT RI Ke-81 Desa Ngimbang' },
      { name: 'jabatan_panitia', label: 'Jabatan dalam Panitia', type: 'text', required: true, placeholder: 'Contoh: Ketua / Sekretaris / Koordinator Lapangan' },
      { name: 'masa_tugas', label: 'Masa Tugas', type: 'text', required: true, placeholder: 'Contoh: 1 Agustus 2026 s/d 31 Agustus 2026' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Dengan ini menerangkan dan menugaskan yang bersangkutan sebagai <strong>{{jabatan_panitia}}</strong> dalam kegiatan <strong>{{nama_kegiatan}}</strong> dengan masa tugas <strong>{{masa_tugas}}</strong>.</p>
<p>Demikian surat keterangan penugasan ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>`
  },
  {
    code: 'SKKL',
    category: 'Pemerintahan',
    name: 'Surat Keterangan Rumah Tidak Layak Huni (RTLH)',
    klasifikasi_kode: '640',
    description: 'Menerangkan kondisi rumah tinggal warga untuk program bantuan bedah rumah/RTLH.',
    title: 'SURAT KETERANGAN KONDISI RUMAH (RTLH)',
    extra_fields: [
      { name: 'kondisi_bangunan', label: 'Deskripsi Kondisi Bangunan', type: 'textarea', required: true, placeholder: 'Contoh: Dinding masih gedek/bambu, atap bocor, dan lantai masih tanah.' },
      { name: 'keperluan', label: 'Keperluan', type: 'text', required: true, placeholder: 'Contoh: Pengajuan Program Bantuan Stimulan Perumahan Swadaya (BSPS)' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Berdasarkan hasil peninjauan langsung di lapangan oleh Pemerintah Desa {{desa}}, kondisi rumah tempat tinggal yang bersangkutan dinilai tidak layak huni dengan rincian: <strong>{{kondisi_bangunan}}</strong>.</p>
<p>Surat keterangan ini diterbitkan untuk keperluan: <strong>{{keperluan}}</strong>.</p>
<p>Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>`
  },
  {
    code: 'BAST',
    category: 'Pemerintahan',
    name: 'Berita Acara Serah Terima Administrasi Desa',
    klasifikasi_kode: '020',
    description: 'Berita acara serah terima dokumen, berkas, atau bantuan di tingkat desa.',
    title: 'BERITA ACARA SERAH TERIMA',
    extra_fields: [
      { name: 'pihak_penerima', label: 'Nama / Jabatan Penerima', type: 'text', required: true, placeholder: 'Contoh: Sdr. Ahmad Fauzi (Ketua RT 003)' },
      { name: 'uraian_barang_berkas', label: 'Uraian Berkas / Barang yang Diserahkan', type: 'textarea', required: true, placeholder: 'Contoh: 1 (satu) bundel berkas usulan pembangunan jalan dusun.' }
    ],
    body_html: `${KADES_OPENING}
${CITIZEN_TABLE_BLOCK}
<p>Pada hari ini telah dilakukan serah terima berkas/barang administrasi desa kepada <strong>{{pihak_penerima}}</strong> dengan rincian: <strong>{{uraian_barang_berkas}}</strong> dalam keadaan lengkap dan baik.</p>
<p>Demikian berita acara serah terima ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>`
  }
];

function seedTemplates(db) {
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM letter_templates').get().cnt;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO letter_templates (
        code, category, name, klasifikasi_kode, description, title,
        body_html, default_body_html, extra_fields_json, style_config_json, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    db.exec('BEGIN IMMEDIATE');
    try {
      for (const tpl of TEMPLATES) {
        insert.run(
          tpl.code,
          tpl.category,
          tpl.name,
          tpl.klasifikasi_kode,
          tpl.description,
          tpl.title,
          tpl.body_html.trim(),
          tpl.body_html.trim(),
          JSON.stringify(tpl.extra_fields),
          JSON.stringify(DEFAULT_STYLE)
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return;
  }

  const insertMissing = db.prepare(`
    INSERT OR IGNORE INTO letter_templates (
      code, category, name, klasifikasi_kode, description, title,
      body_html, default_body_html, extra_fields_json, style_config_json, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const tpl of TEMPLATES) {
    insertMissing.run(
      tpl.code,
      tpl.category,
      tpl.name,
      tpl.klasifikasi_kode,
      tpl.description,
      tpl.title,
      tpl.body_html.trim(),
      tpl.body_html.trim(),
      JSON.stringify(tpl.extra_fields),
      JSON.stringify(tpl.style_config || DEFAULT_STYLE)
    );
  }

  const dtsenTpl = TEMPLATES.find((t) => t.code === 'DTSEN');
  if (dtsenTpl) {
    db.prepare(`
      UPDATE letter_templates
      SET description = ?, body_html = ?, default_body_html = ?, extra_fields_json = ?, style_config_json = ?
      WHERE code = 'DTSEN'
    `).run(
      dtsenTpl.description,
      dtsenTpl.body_html.trim(),
      dtsenTpl.body_html.trim(),
      JSON.stringify(dtsenTpl.extra_fields),
      JSON.stringify(dtsenTpl.style_config || DEFAULT_STYLE)
    );
  }

  // Upgrade existing templates cleanly if they still contain the old double-Desa opening
  const sktm = TEMPLATES.find((t) => t.code === 'SKTM');
  const existingSktm = db.prepare("SELECT id, body_html FROM letter_templates WHERE code = 'SKTM'").get();
  if (sktm && existingSktm && existingSktm.body_html.includes('{{jabatan_kepala_desa}} Desa Ngimbang')) {
    db.prepare('UPDATE letter_templates SET body_html = ?, default_body_html = ?, extra_fields_json = ? WHERE id = ?').run(
      sktm.body_html.trim(),
      sktm.body_html.trim(),
      JSON.stringify(sktm.extra_fields),
      existingSktm.id
    );
  }

  const allRows = db.prepare('SELECT id, code, body_html, default_body_html FROM letter_templates').all();
  const upd = db.prepare('UPDATE letter_templates SET body_html = ?, default_body_html = ? WHERE id = ?');
  for (const row of allRows) {
    // Perbaiki template resmi saja; template kustom pengguna tidak disentuh.
    if (!TEMPLATES.some((template) => template.code === row.code)) continue;
    const fix = (h) =>
      repairCitizenDataPlacement(
        String(h || '')
          .replace(
            /<p>Yang bertanda tangan di bawah ini \{\{jabatan_kepala_desa\}\} Desa Ngimbang, Kecamatan Palang, Kabupaten Tuban,[^<]*<\/p>/g,
            KADES_OPENING
          )
          .replace(/\{\{jabatan_kepala_desa\}\} Desa Ngimbang/g, '{{jabatan_kepala_desa}}')
      );
    const bodyHtml = fix(row.body_html);
    const defaultBodyHtml = fix(row.default_body_html || row.body_html);
    if (bodyHtml !== row.body_html || defaultBodyHtml !== row.default_body_html) {
      upd.run(bodyHtml, defaultBodyHtml, row.id);
    }
  }

  const templateByCode = new Map(TEMPLATES.map((template) => [template.code, template]));
  const storedTemplateFields = db.prepare('SELECT id, code, extra_fields_json FROM letter_templates').all();
  const updateFields = db.prepare('UPDATE letter_templates SET extra_fields_json = ? WHERE id = ?');
  for (const row of storedTemplateFields) {
    const template = templateByCode.get(row.code);
    if (!template) continue;

    const configuredNotes = template.extra_fields.filter(
      (field) => ['keterangan', 'keterangan_tambahan'].includes(field.name) && field.default_value
    );
    if (!configuredNotes.length) continue;

    const fields = JSON.parse(row.extra_fields_json || '[]');
    let changed = false;
    for (const configuredNote of configuredNotes) {
      const currentNote = fields.find((field) => field.name === configuredNote.name);
      if (currentNote) {
        if (!currentNote.default_value) {
          currentNote.default_value = configuredNote.default_value;
          changed = true;
        }
      } else {
        fields.push(configuredNote);
        changed = true;
      }
    }
    if (changed) updateFields.run(JSON.stringify(fields), row.id);
  }

  const officialCodes = new Set(TEMPLATES.map((template) => template.code));
  const templateStyles = db.prepare('SELECT id, code, style_config_json FROM letter_templates').all();
  const updateStyle = db.prepare('UPDATE letter_templates SET style_config_json = ? WHERE id = ?');
  for (const row of templateStyles) {
    if (!officialCodes.has(row.code)) continue;
    const style = JSON.parse(row.style_config_json || '{}');
    const hasLegacyMargins =
      Number(style.marginTop) === 20 &&
      Number(style.marginRight) === 20 &&
      Number(style.marginBottom) === 20 &&
      Number(style.marginLeft) === 25;
    if (!hasLegacyMargins) continue;
    updateStyle.run(JSON.stringify({
      ...style,
      marginTop: DEFAULT_STYLE.marginTop,
      marginRight: DEFAULT_STYLE.marginRight,
      marginBottom: DEFAULT_STYLE.marginBottom,
      marginLeft: DEFAULT_STYLE.marginLeft
    }), row.id);
  }
}

module.exports = { seedTemplates, TEMPLATES, DEFAULT_STYLE };
