-- Skema Database Supabase untuk Absensi & HRMS KPU Kabupaten Trenggalek
-- Jalankan SQL ini di SQL Editor dashboard Supabase Anda.

create extension if not exists "uuid-ossp";

-- 1. Lokasi Kantor & Titik Geofence
create table if not exists public.office_locations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters integer not null default 150,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.office_locations (name, address, latitude, longitude, radius_meters)
values (
  'Kantor KPU Kabupaten Trenggalek',
  'Jl. Brigjen Soetran No. 17, Kel. Ngantru, Kec. Trenggalek, Kab. Trenggalek',
  -8.053512,
  111.711486,
  150
);

-- 2. Profil Pegawai (terhubung dengan auth.users)
create table if not exists public.employees (
  id uuid primary key references auth.users(id) on delete cascade,
  nip text unique not null,
  full_name text not null,
  position text not null,
  division text not null,
  sub_bagian text not null default 'Sekretariat',
  employment_type text not null check (employment_type in ('PNS', 'PPPK', 'PPNPN', 'Komisioner')),
  phone text,
  email text,
  role text not null default 'pegawai' check (role in ('pegawai', 'kasubbag', 'sekretaris', 'admin', 'pimpinan')),
  avatar_initials text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Log Absensi Harian
create table if not exists public.attendance_logs (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  attendance_date date not null default current_date,
  check_in_at timestamptz,
  check_out_at timestamptz,
  check_in_lat double precision,
  check_in_lng double precision,
  check_out_lat double precision,
  check_out_lng double precision,
  work_mode text not null default 'WFO' check (work_mode in ('WFO', 'Dinas Luar', 'WFA')),
  status text not null default 'Hadir' check (status in ('Hadir', 'Terlambat', 'Izin', 'Sakit', 'Cuti', 'Dinas Luar', 'Alpha')),
  location_label text,
  notes text,
  created_at timestamptz not null default now(),
  unique(employee_id, attendance_date)
);

-- 4. Pengajuan Cuti, Izin, Sakit & Dinas Luar (Persetujuan Berjenjang 2 Tahap)
create table if not exists public.leave_requests (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  sub_bagian text,
  request_type text not null check (request_type in ('Cuti Tahunan', 'Izin Pribadi', 'Sakit', 'Dinas Luar')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  attachment_url text,
  status text not null default 'Menunggu Kasubbag' check (status in ('Menunggu Kasubbag', 'Menunggu Sekretaris', 'Disetujui', 'Ditolak')),
  approved_by_kasubbag uuid references public.employees(id),
  approved_at_kasubbag timestamptz,
  approved_by_sekretaris uuid references public.employees(id),
  approved_at_sekretaris timestamptz,
  rejected_by uuid references public.employees(id),
  reviewer_note text,
  reviewed_by uuid references public.employees(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Pengaturan Aplikasi & Jam Kerja (Admin)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  require_geolocation boolean not null default true,
  office_latitude double precision not null default -8.053512,
  office_longitude double precision not null default 111.711486,
  max_radius_meters integer not null default 150,
  mon_thu_check_in text not null default '07:30',
  mon_thu_check_out text not null default '16:00',
  fri_check_in text not null default '07:30',
  fri_check_out text not null default '16:30',
  late_tolerance_minutes integer not null default 15,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.employees(id)
);

insert into public.app_settings (
  id,
  require_geolocation,
  office_latitude,
  office_longitude,
  max_radius_meters,
  mon_thu_check_in,
  mon_thu_check_out,
  fri_check_in,
  fri_check_out,
  late_tolerance_minutes
)
values (
  1,
  true,
  -8.053512,
  111.711486,
  150,
  '07:30',
  '16:00',
  '07:30',
  '16:30',
  15
)
on conflict (id) do nothing;

-- Aktifkan Row Level Security (RLS)
alter table public.office_locations enable row level security;
alter table public.employees enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.leave_requests enable row level security;
alter table public.app_settings enable row level security;

-- Kebijakan akses dasar
create policy "Lokasi kantor dapat dibaca semua user terautentikasi"
  on public.office_locations for select to authenticated using (true);

create policy "Pengaturan aplikasi dapat dibaca semua user terautentikasi"
  on public.app_settings for select to authenticated using (true);

create policy "Hanya admin yang dapat mengubah pengaturan aplikasi"
  on public.app_settings for all to authenticated
  using (
    exists (
      select 1 from public.employees
      where employees.id = auth.uid() and employees.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.employees
      where employees.id = auth.uid() and employees.role = 'admin'
    )
  );

create policy "Pegawai dapat melihat direktori pegawai aktif"
  on public.employees for select to authenticated using (is_active = true);

create policy "Pegawai dapat memperbarui profil sendiri"
  on public.employees for update to authenticated using (auth.uid() = id);

create policy "Pegawai dapat membaca absensi sendiri"
  on public.attendance_logs for select to authenticated using (auth.uid() = employee_id);

create policy "Admin dan pimpinan dapat membaca semua absensi"
  on public.attendance_logs for select to authenticated
  using (
    exists (
      select 1 from public.employees
      where employees.id = auth.uid() and employees.role in ('admin', 'pimpinan')
    )
  );

create policy "Pegawai dapat mencatat absensi sendiri"
  on public.attendance_logs for insert to authenticated with check (auth.uid() = employee_id);

create policy "Pegawai dapat memperbarui absensi hari ini"
  on public.attendance_logs for update to authenticated using (auth.uid() = employee_id);

create policy "Pegawai dapat membaca pengajuan sendiri"
  on public.leave_requests for select to authenticated using (auth.uid() = employee_id);

create policy "Admin dan pimpinan dapat membaca semua pengajuan"
  on public.leave_requests for select to authenticated
  using (
    exists (
      select 1 from public.employees
      where employees.id = auth.uid() and employees.role in ('admin', 'pimpinan', 'sekretaris')
    )
  );

create policy "Kasubbag dapat membaca dan memproses pengajuan sub bagiannya"
  on public.leave_requests for all to authenticated
  using (
    exists (
      select 1 from public.employees as reviewer
      where reviewer.id = auth.uid()
        and reviewer.role = 'kasubbag'
        and reviewer.sub_bagian = leave_requests.sub_bagian
    )
  );

create policy "Sekretaris dapat memproses pengajuan yang sudah disetujui Kasubbag"
  on public.leave_requests for update to authenticated
  using (
    exists (
      select 1 from public.employees as reviewer
      where reviewer.id = auth.uid() and reviewer.role = 'sekretaris'
    )
    and leave_requests.status = 'Menunggu Sekretaris'
  );

create policy "Pegawai dapat membuat pengajuan sendiri"
  on public.leave_requests for insert to authenticated with check (auth.uid() = employee_id);
