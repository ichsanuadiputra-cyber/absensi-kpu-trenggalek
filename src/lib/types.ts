export type EmploymentType = "PNS" | "PPPK";

export type UserRole =
  | "pegawai"
  | "kasubbag"
  | "sekretaris"
  | "admin"
  | "pimpinan";

export type WorkMode = "WFO" | "WFA" | "Dinas Luar";

export type AttendanceStatus =
  | "Hadir"
  | "Terlambat"
  | "Dinas Luar"
  | "Izin"
  | "Sakit"
  | "Cuti"
  | "Alpha";

export type LeaveType =
  | "Cuti Tahunan"
  | "Cuti Besar"
  | "Cuti Melahirkan"
  | "Cuti Alasan Penting"
  | "Cuti Bersama"
  | "Cuti di Luar Tanggungan Negara"
  | "Izin Pribadi"
  | "Sakit"
  | "Dinas Luar";

export type ApprovalStatus =
  | "Menunggu Kasubbag"
  | "Menunggu Sekretaris"
  | "Disetujui"
  | "Ditolak";

export interface Employee {
  id: string;
  nip: string;
  fullName: string;
  jabatan: string;
  subBagian: string;
  employmentType: EmploymentType;
  role: UserRole;
  phone: string;
  email: string;
  initials: string;
  isActive: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId?: string;
  date: string; // YYYY-MM-DD
  checkInTime: string | null; // HH:mm
  checkOutTime: string | null; // HH:mm
  workMode: WorkMode;
  status: AttendanceStatus;
  locationLabel: string;
  distanceMeters?: number;
  notes?: string;
  realisasiKinerja?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId?: string;
  employeeName?: string;
  subBagian?: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: ApprovalStatus;
  submittedAt: string;
  approvedByKasubbag?: string | null;
  approvedByKasubbagName?: string | null;
  approvedAtKasubbag?: string | null;
  approvedBySekretaris?: string | null;
  approvedBySekretarisName?: string | null;
  approvedAtSekretaris?: string | null;
  rejectedByName?: string | null;
  reviewerNote?: string;
}

export interface OfficeLocation {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface AppSettings {
  requireGeolocation: boolean;
  allowWfa?: boolean;
  officeLatitude: number;
  officeLongitude: number;
  maxRadiusMeters: number;
  monThuCheckIn: string;
  monThuCheckOut: string;
  friCheckIn: string;
  friCheckOut: string;
  lateToleranceMinutes: number;
}

export interface MonthlyEmployeeRecap {
  employeeId: string;
  nip: string;
  fullName: string;
  jabatan: string;
  employmentType: EmploymentType;
  totalHariMasuk: number;
  hadir: number;
  terlambat: number;
  totalJamKerjaMenit: number;
  totalJamKerjaLabel: string;
  cuti: number;
  izin: number;
  sakit: number;
  dinasLuar: number;
  dailyCodes: Record<number, string>;
}