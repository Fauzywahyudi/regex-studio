import { LibraryPattern } from '../types/regex';

export const BUILT_IN_PATTERNS: LibraryPattern[] = [
  {
    id: 'id-nik-ktp',
    title: 'NIK KTP Republik Indonesia (16 Digit)',
    category: 'id-identity',
    description: 'Nomor Induk Kependudukan 16 digit angka resmi KTP Republik Indonesia, tidak boleh diawali dengan angka 0.',
    pattern: '^[1-9][0-9]{15}$',
    flags: 'g',
    sampleData: `3201012304950001 (Valid)
3174051010900003 (Valid)
0201012304950001 (Tidak valid - diawali angka 0)
32010123049 (Tidak valid - kurang dari 16 digit)`,
    tags: ['indonesia', 'ktp', 'nik', 'dukcapil', 'identity'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: 1700000000000,
  },
  {
    id: 'id-phone-hp',
    title: 'Nomor HP Indonesia (+62 & 08xx)',
    category: 'id-identity',
    description: 'Format nomor ponsel seluler Indonesia yang mendukung awalan +62, 62, atau 08 diikuti 8 hingga 11 digit nomor provider.',
    pattern: '^(\\+62|62|0)8[1-9][0-9]{6,10}$',
    flags: 'gm',
    sampleData: `081234567890 (Valid Telkomsel)
+6285712345678 (Valid Indosat dengan +62)
6287898765432 (Valid XL)
0801234567 (Tidak valid - prefix 080 tidak ada)
0812345 (Tidak valid - terlalu pendek)`,
    tags: ['indonesia', 'phone', 'telp', 'whatsapp', 'mobile'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: 1700000001000,
  },
  {
    id: 'id-npwp',
    title: 'NPWP Indonesia (Format Baru & Lama)',
    category: 'finance',
    description: 'Nomor Pokok Wajib Pajak 15 atau 16 digit dengan tanda titik dan garis murni atau angka tanpa pemisah.',
    pattern: '^([0-9]{2}\\.[0-9]{3}\\.[0-9]{3}\\.[0-9]{1}-[0-9]{3}\\.[0-9]{3}|[0-9]{15,16})$',
    flags: 'gm',
    sampleData: `01.234.567.8-901.000 (Valid format lama bertitik)
0123456789012345 (Valid format baru 16 digit angka)
12.345.678.9-012.000 (Valid format standar)`,
    tags: ['pajak', 'npwp', 'keuangan', 'indonesia'],
    isBuiltIn: true,
    createdAt: 1700000002000,
  },
  {
    id: 'id-plat-nomor',
    title: 'Plat Nomor Kendaraan Bermotor Indonesia',
    category: 'id-identity',
    description: 'Format plat nomor polisi Indonesia (1-2 huruf kode wilayah, 1-4 digit angka nomor registrasi, 1-3 huruf seri akhir).',
    pattern: '^[A-Z]{1,2}\\s[1-9][0-9]{0,3}\\s[A-Z]{1,3}$',
    flags: 'gm',
    sampleData: `B 1234 ABC (Valid Jakarta)
D 888 ZZ (Valid Bandung)
AB 1 Q (Valid Yogyakarta)
DK 4567 XYZ (Valid Bali)
1234 B (Tidak valid)`,
    tags: ['plat', 'kendaraan', 'polisi', 'indonesia'],
    isBuiltIn: true,
    createdAt: 1700000003000,
  },
  {
    id: 'id-rupiah',
    title: 'Format Mata Uang Rupiah (Rp)',
    category: 'finance',
    description: 'Validasi string mata uang Rupiah Indonesia dengan titik pemisah ribuan dan opsional koma sen desimal.',
    pattern: '^Rp\\s?[0-9]{1,3}(\\.[0-9]{3})*(,[0-9]{2})?$',
    flags: 'gm',
    sampleData: `Rp 150.000 (Valid)
Rp1.500.000,00 (Valid dengan desimal sen)
Rp 50.000.000 (Valid puluhan juta)
150.000 (Tidak valid - tanpa Rp)`,
    tags: ['rupiah', 'uang', 'harga', 'finance', 'idr'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: 1700000004000,
  },
  {
    id: 'id-kodepos',
    title: 'Kode Pos Indonesia (5 Digit)',
    category: 'id-identity',
    description: 'Kode pos pos Indonesia 5 digit angka resmi yang tidak diawali angka 0.',
    pattern: '^[1-9][0-9]{4}$',
    flags: 'gm',
    sampleData: `12190 (Valid Jakarta Selatan)
40115 (Valid Bandung)
60119 (Valid Surabaya)
01234 (Tidak valid - diawali 0)`,
    tags: ['kodepos', 'alamat', 'kurir', 'indonesia'],
    isBuiltIn: true,
    createdAt: 1700000005000,
  },
  {
    id: 'web-email-rfc',
    title: 'Email Standard (RFC 5322 Compliant)',
    category: 'web',
    description: 'Validasi alamat email komprehensif mendukung subdomain, tag plus, dan ekstensi domain modern.',
    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
    flags: 'gm',
    sampleData: `budi.santoso@gmail.com
developer+test@company.co.id
contact_us@startup.io
invalid-email@
no-domain@.com`,
    tags: ['email', 'rfc', 'web', 'login', 'kontak'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: 1700000006000,
  },
  {
    id: 'web-url-complete',
    title: 'URL Lengkap Web (HTTP/HTTPS)',
    category: 'web',
    description: 'Mencocokkan alamat URL protokol HTTP/HTTPS lengkap beserta path, query parameter, dan hash fragment.',
    pattern: '^https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)$',
    flags: 'gm',
    sampleData: `https://www.google.co.id/search?q=regex+builder
http://subdomain.example.com/api/v1/users?page=2#section
https://github.com/facebook/react
ftp://files.example.com (Tidak valid - bukan http/https)`,
    tags: ['url', 'http', 'https', 'link', 'web'],
    isBuiltIn: true,
    createdAt: 1700000007000,
  },
  {
    id: 'web-ipv4',
    title: 'Alamat IPv4 Valid',
    category: 'web',
    description: 'Validasi alamat IP versi 4 lengkap yang memeriksa rentang angka 0 hingga 255 pada setiap kuadran.',
    pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
    flags: 'gm',
    sampleData: `192.168.1.1 (Valid LAN)
127.0.0.1 (Valid Localhost)
8.8.8.8 (Valid DNS Google)
256.100.0.1 (Tidak valid - kuadran > 255)`,
    tags: ['ip', 'ipv4', 'network', 'jaringan', 'server'],
    isBuiltIn: true,
    createdAt: 1700000008000,
  },
  {
    id: 'auth-strong-password',
    title: 'Password Kuat (Min 8 Karakter, Huruf Besar, Angka, Simbol)',
    category: 'auth',
    description: 'Validasi kata sandi dengan lookahead: minimal 8 karakter, sedikitnya 1 huruf besar, 1 huruf kecil, 1 angka, dan 1 simbol khusus.',
    pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$',
    flags: 'gm',
    sampleData: `Rahasia#2026 (Valid - memenuhi semua syarat)
P@ssw0rd123 (Valid)
lemah123 (Tidak valid - tidak ada huruf besar & simbol)
KATABESAR (Tidak valid - tidak ada angka & simbol)`,
    tags: ['password', 'auth', 'security', 'keamanan', 'lookahead'],
    isBuiltIn: true,
    isFavorite: true,
    createdAt: 1700000009000,
  },
  {
    id: 'auth-uuid-v4',
    title: 'UUID Versi 4 (RFC 4122)',
    category: 'auth',
    description: 'Mencocokkan string format Universally Unique Identifier v4 standar 36 karakter.',
    pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
    flags: 'gm',
    sampleData: `f47ac10b-58cc-4372-a567-0e02b2c3d479 (Valid UUID v4)
de305d54-75b4-431b-adb2-eb6b9e546014 (Valid UUID v4)
123e4567-e89b-12d3-a456-426614174000 (Tidak valid - bukan versi 4)`,
    tags: ['uuid', 'guid', 'id', 'database'],
    isBuiltIn: true,
    createdAt: 1700000010000,
  },
  {
    id: 'datetime-iso8601',
    title: 'Format Tanggal & Waktu ISO 8601',
    category: 'datetime',
    description: 'Format tanggal waktu internasional ISO 8601 standar API (contoh: 2026-11-09T20:30:00Z).',
    pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$',
    flags: 'gm',
    sampleData: `2026-11-09T20:45:00Z (Valid UTC)
2026-11-09T14:30:15.500+07:00 (Valid WIB)
2026-11-09 14:30:00 (Tidak valid - tanpa pemisah T dan timezone)`,
    tags: ['iso8601', 'date', 'time', 'api', 'utc'],
    isBuiltIn: true,
    createdAt: 1700000011000,
  },
  {
    id: 'datetime-indonesia',
    title: 'Format Tanggal Indonesia (DD/MM/YYYY)',
    category: 'datetime',
    description: 'Pola tanggal format Indonesia hari/bulan/tahun dengan validasi rentang tanggal 01-31 dan bulan 01-12.',
    pattern: '^(0[1-9]|[12]\\d|3[01])\\/(0[1-9]|1[0-2])\\/(19|20)\\d{2}$',
    flags: 'gm',
    sampleData: `17/08/1945 (Valid)
25/12/2026 (Valid)
32/01/2026 (Tidak valid - hari 32)
15/13/2026 (Tidak valid - bulan 13)`,
    tags: ['tanggal', 'indonesia', 'date', 'kalender'],
    isBuiltIn: true,
    createdAt: 1700000012000,
  },
  {
    id: 'text-html-tags',
    title: 'Cocokkan Tag HTML Lengkap',
    category: 'text',
    description: 'Menemukan pembuka, penutup, atau self-closing tag HTML dengan atribut di dalamnya.',
    pattern: '<\\/?([a-z0-9]+)(?:\\s+[^>]*)?>',
    flags: 'gi',
    sampleData: `<div class="container" id="main">
  <h1>Judul Halaman</h1>
  <p>Paragraf teks.</p>
  <img src="logo.png" alt="Logo" />
</div>`,
    tags: ['html', 'scraping', 'parser', 'web', 'tag'],
    isBuiltIn: true,
    createdAt: 1700000013000,
  },
  {
    id: 'text-slug-seo',
    title: 'URL Slug SEO Friendly',
    category: 'text',
    description: 'Memastikan slug artikel/produk hanya berupa huruf kecil, angka, dan dipisahkan tanda strip tunggal.',
    pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
    flags: 'gm',
    sampleData: `belajar-regex-mudah-2026 (Valid)
panduan-lengkap-api-json (Valid)
belajar_regex (Tidak valid - memakai garis bawah)
slug--ganda (Tidak valid - tanda strip ganda)`,
    tags: ['slug', 'seo', 'url', 'blog'],
    isBuiltIn: true,
    createdAt: 1700000014000,
  },
  {
    id: 'auth-jwt-token',
    title: 'Token JWT (JSON Web Token)',
    category: 'auth',
    description: 'Mencocokkan format 3 segmen Base64Url yang dipisahkan titik dari token otentikasi JWT.',
    pattern: '^[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_.+/=]+$',
    flags: 'gm',
    sampleData: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
bukan-jwt-token`,
    tags: ['jwt', 'bearer', 'token', 'auth', 'security'],
    isBuiltIn: true,
    createdAt: 1700000015000,
  },
  {
    id: 'text-hex-color',
    title: 'Kode Warna Hexadesimal (#HEX)',
    category: 'web',
    description: 'Mencocokkan warna hex 3 atau 6 karakter, opsional dengan alpha channel 8 karakter.',
    pattern: '^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3}|[A-Fa-f0-9]{8})$',
    flags: 'gm',
    sampleData: `#6366f1 (Indigo)
#fff (Putih 3 digit)
#0F172A (Slate 900)
#10b98180 (Dengan alpha transparansi)
#gggggg (Tidak valid - bukan karakter hex)`,
    tags: ['css', 'color', 'hex', 'frontend', 'design'],
    isBuiltIn: true,
    createdAt: 1700000016000,
  },
];
