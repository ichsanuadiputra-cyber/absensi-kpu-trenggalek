"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CURRENT_USER,
  DEFAULT_APP_SETTINGS,
  EMPLOYEES_DIRECTORY,
  INITIAL_ATTENDANCE_HISTORY,
  INITIAL_LEAVE_REQUESTS,
  OTHER_EMPLOYEES_ATTENDANCE_LOGS,
} from "@/lib/mock-data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  getCurrentTimeHHMM,
  getTodayIsoDate,
  isCheckInLate,
} from "@/lib/geo";
import type {
  AppSettings,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  LeaveType,
  WorkMode,
} from "@/lib/types";

interface HrmsContextValue {
  user: Employee;
  employees: Employee[];
  attendanceHistory: AttendanceRecord[];
  allAttendanceLogs: AttendanceRecord[];
  todayRecord: AttendanceRecord | null;
  leaveRequests: LeaveRequest[];
  allLeaveRequests: LeaveRequest[];
  appSettings: AppSettings;
  hasApprovedDinasLuarToday: boolean;
  isDemoMode: boolean;
  isHydrated: boolean;
  recordCheckIn: (params: {
    workMode: WorkMode;
    locationLabel: string;
    distanceMeters?: number;
    lat?: number;
    lng?: number;
    notes?: string;
  }) => Promise<AttendanceRecord>;
  recordCheckOut: (params: {
    lat?: number;
    lng?: number;
    notes?: string;
    realisasiKinerja?: string;
  }) => Promise<AttendanceRecord | null>;
  submitLeaveRequest: (params: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }) => Promise<LeaveRequest>;
  processLeaveRequest: (
    requestId: string,
    decision: "approve" | "reject",
    note?: string
  ) => Promise<void>;
  updateAppSettings: (nextSettings: AppSettings) => Promise<void>;
  switchDemoUser: (employeeId: string) => void;
}

const HrmsContext = createContext<HrmsContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  attendance: "kpu_trenggalek_attendance_v1",
  leaves: "kpu_trenggalek_leaves_v2",
  userId: "kpu_trenggalek_user_id_v1",
  settings: "kpu_trenggalek_app_settings_v1",
};

export function HrmsProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Employee>(CURRENT_USER);
  const [employeesList, setEmployeesList] = useState<Employee[]>(
    EMPLOYEES_DIRECTORY
  );
  const [attendanceHistory, setAttendanceHistory] = useState<
    AttendanceRecord[]
  >(INITIAL_ATTENDANCE_HISTORY);
  const [extraAttendanceLogs, setExtraAttendanceLogs] = useState<
    AttendanceRecord[]
  >(OTHER_EMPLOYEES_ATTENDANCE_LOGS);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(
    INITIAL_LEAVE_REQUESTS
  );
  const [extraLeaveRequests, setExtraLeaveRequests] = useState<LeaveRequest[]>(
    []
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(
    DEFAULT_APP_SETTINGS
  );
  const [isHydrated, setIsHydrated] = useState(false);

  // Muat state tersimpan di browser agar data absensi & pengaturan demo tetap persisten saat refresh
  useEffect(() => {
    try {
      const savedAttendance = localStorage.getItem(STORAGE_KEYS.attendance);
      const savedLeaves = localStorage.getItem(STORAGE_KEYS.leaves);
      const savedUserId = localStorage.getItem(STORAGE_KEYS.userId);
      const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);

      if (savedAttendance) {
        setAttendanceHistory(JSON.parse(savedAttendance));
      }
      if (savedLeaves) {
        setLeaveRequests(JSON.parse(savedLeaves));
      }
      if (savedSettings) {
        setAppSettings({
          ...DEFAULT_APP_SETTINGS,
          ...JSON.parse(savedSettings),
        });
      }
      if (savedUserId) {
        const found = EMPLOYEES_DIRECTORY.find((e) => e.id === savedUserId);
        if (found) setUser(found);
      }
    } catch {
      // Abaikan error localStorage jika mode privat ketat
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Jika Supabase sudah dikonfigurasi, muat profil aktif, pengaturan aplikasi, dan pengajuan cuti/dinas luar
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let isMounted = true;

    const loadAppSettings = async () => {
      const { data: settingsRow } = await supabase
        .from("app_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (settingsRow && isMounted) {
        setAppSettings({
          requireGeolocation: Boolean(settingsRow.require_geolocation),
          officeLatitude: Number(settingsRow.office_latitude),
          officeLongitude: Number(settingsRow.office_longitude),
          maxRadiusMeters: Number(settingsRow.max_radius_meters),
          monThuCheckIn: settingsRow.mon_thu_check_in,
          monThuCheckOut: settingsRow.mon_thu_check_out,
          friCheckIn: settingsRow.fri_check_in,
          friCheckOut: settingsRow.fri_check_out,
          lateToleranceMinutes: Number(settingsRow.late_tolerance_minutes),
        });
      }
    };

    const loadUserData = async (authUserId: string, authEmail?: string) => {
      const { data: profile } = await supabase
        .from("employees")
        .select("*")
        .eq("id", authUserId)
        .single();

      if (!isMounted) return;

      if (profile) {
        setUser({
          id: profile.id,
          nip: profile.nip,
          fullName: profile.full_name,
          jabatan: profile.jabatan,
          subBagian: profile.sub_bagian ?? "",
          employmentType: profile.employment_type,
          role: profile.role ?? "pegawai",
          phone: profile.phone ?? "-",
          email: profile.email ?? authEmail ?? "-",
          initials:
            profile.avatar_initials ??
            profile.full_name
              .split(" ")
              .slice(0, 2)
              .map((w: string) => w[0])
              .join("")
              .toUpperCase(),
          isActive: profile.is_active,
        });
      }

      const { data: leaveRows } = await supabase
        .from("leave_requests")
        .select("*")
        .eq("employee_id", authUserId)
        .order("created_at", { ascending: false });

      if (leaveRows && isMounted) {
        setLeaveRequests(
          leaveRows.map((row) => ({
            id: row.id,
            employeeId: row.employee_id,
            subBagian: row.sub_bagian ?? undefined,
            type: row.request_type,
            startDate: row.start_date,
            endDate: row.end_date,
            reason: row.reason,
            status: row.status,
            submittedAt: row.created_at.slice(0, 10),
            approvedByKasubbag: row.approved_by_kasubbag,
            approvedAtKasubbag: row.approved_at_kasubbag,
            approvedBySekretaris: row.approved_by_sekretaris,
            approvedAtSekretaris: row.approved_at_sekretaris,
            reviewerNote: row.reviewer_note ?? undefined,
          }))
        );
      }

      const { data: allEmpRows } = await supabase
        .from("employees")
        .select("*")
        .eq("is_active", true);

      const empNameMap = new Map<string, { name: string; subBagian: string }>();

      if (allEmpRows && allEmpRows.length > 0 && isMounted) {
        const mappedEmps: Employee[] = allEmpRows.map((p) => {
          const sub = p.sub_bagian ?? "";
          empNameMap.set(p.id, { name: p.full_name, subBagian: sub });
          return {
            id: p.id,
            nip: p.nip,
            fullName: p.full_name,
            jabatan: p.jabatan,
            subBagian: sub,
            employmentType: p.employment_type,
            role: p.role ?? "pegawai",
            phone: p.phone ?? "-",
            email: p.email ?? "-",
            initials:
              p.avatar_initials ??
              p.full_name
                .split(" ")
                .slice(0, 2)
                .map((w: string) => w[0])
                .join("")
                .toUpperCase(),
            isActive: p.is_active,
          };
        });
        setEmployeesList(mappedEmps);
      }

      if (
        profile &&
        (profile.role === "admin" ||
          profile.role === "pimpinan" ||
          profile.role === "kasubbag" ||
          profile.role === "sekretaris")
      ) {
        const [{ data: allLogRows }, { data: allLeaveRows }] =
          await Promise.all([
            supabase
              .from("attendance_logs")
              .select("*")
              .order("attendance_date", { ascending: false }),
            supabase
              .from("leave_requests")
              .select("*")
              .order("created_at", { ascending: false }),
          ]);

        if (allLogRows && isMounted) {
          setExtraAttendanceLogs(
            allLogRows
              .filter((r) => r.employee_id !== authUserId)
              .map((r) => ({
                id: r.id,
                employeeId: r.employee_id,
                date: r.attendance_date,
                checkInTime: r.check_in_at
                  ? new Date(r.check_in_at).toTimeString().slice(0, 5)
                  : null,
                checkOutTime: r.check_out_at
                  ? new Date(r.check_out_at).toTimeString().slice(0, 5)
                  : null,
                workMode: r.work_mode,
                status: r.status,
                locationLabel: r.location_label ?? "-",
                notes: r.notes ?? undefined,
                realisasiKinerja: r.realisasi_kinerja ?? undefined,
              }))
          );
        }

        if (allLeaveRows && isMounted) {
          setExtraLeaveRequests(
            allLeaveRows
              .filter((r) => r.employee_id !== authUserId)
              .map((r) => {
                const empMeta = empNameMap.get(r.employee_id);
                return {
                  id: r.id,
                  employeeId: r.employee_id,
                  employeeName: empMeta?.name,
                  subBagian: r.sub_bagian ?? empMeta?.subBagian,
                  type: r.request_type,
                  startDate: r.start_date,
                  endDate: r.end_date,
                  reason: r.reason,
                  status: r.status,
                  submittedAt: r.created_at.slice(0, 10),
                  approvedByKasubbag: r.approved_by_kasubbag,
                  approvedByKasubbagName: r.approved_by_kasubbag
                    ? empNameMap.get(r.approved_by_kasubbag)?.name
                    : null,
                  approvedAtKasubbag: r.approved_at_kasubbag,
                  approvedBySekretaris: r.approved_by_sekretaris,
                  approvedBySekretarisName: r.approved_by_sekretaris
                    ? empNameMap.get(r.approved_by_sekretaris)?.name
                    : null,
                  approvedAtSekretaris: r.approved_at_sekretaris,
                  rejectedByName: r.rejected_by
                    ? empNameMap.get(r.rejected_by)?.name
                    : null,
                  reviewerNote: r.reviewer_note ?? undefined,
                };
              })
          );
        }
      }
    };

    loadAppSettings();

    supabase.auth.getUser().then(({ data }) => {
      if (data.user && isMounted) {
        loadUserData(data.user.id, data.user.email);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
        session?.user
      ) {
        loadUserData(session.user.id, session.user.email);
      } else if (event === "SIGNED_OUT") {
        setUser(CURRENT_USER);
        setEmployeesList(EMPLOYEES_DIRECTORY);
        setExtraAttendanceLogs(OTHER_EMPLOYEES_ATTENDANCE_LOGS);
        setExtraLeaveRequests([]);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const persistAttendance = useCallback((records: AttendanceRecord[]) => {
    setAttendanceHistory(records);
    try {
      localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(records));
    } catch {
      // ignore
    }
  }, []);

  const persistLeaves = useCallback((requests: LeaveRequest[]) => {
    setLeaveRequests(requests);
    try {
      localStorage.setItem(STORAGE_KEYS.leaves, JSON.stringify(requests));
    } catch {
      // ignore
    }
  }, []);

  const todayDate = getTodayIsoDate();

  const todayRecord = useMemo(() => {
    return (
      attendanceHistory.find(
        (item) =>
          item.date === todayDate &&
          (item.employeeId ?? "emp-001") === user.id
      ) ?? null
    );
  }, [attendanceHistory, todayDate, user.id]);

  const hasApprovedDinasLuarToday = useMemo(() => {
    return leaveRequests.some(
      (req) =>
        (req.employeeId ?? "emp-001") === user.id &&
        req.type === "Dinas Luar" &&
        req.status === "Disetujui" &&
        req.startDate <= todayDate &&
        req.endDate >= todayDate
    );
  }, [leaveRequests, todayDate, user.id]);

  const recordCheckIn: HrmsContextValue["recordCheckIn"] = useCallback(
    async ({ workMode, locationLabel, distanceMeters, lat, lng, notes }) => {
      const now = new Date();
      const checkInTime = getCurrentTimeHHMM();
      const isLate =
        workMode === "WFO" && isCheckInLate(checkInTime, now, appSettings);

      const status =
        workMode === "Dinas Luar"
          ? "Dinas Luar"
          : isLate
          ? "Terlambat"
          : "Hadir";

      const newRecord: AttendanceRecord = {
        id: `att-${Date.now()}`,
        employeeId: user.id,
        date: todayDate,
        checkInTime,
        checkOutTime: null,
        workMode,
        status,
        locationLabel,
        distanceMeters,
        notes,
      };

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          await supabase.from("attendance_logs").upsert(
            {
              employee_id: authData.user.id,
              attendance_date: todayDate,
              check_in_at: now.toISOString(),
              check_in_lat: lat ?? null,
              check_in_lng: lng ?? null,
              work_mode: workMode,
              status,
              location_label: locationLabel,
              notes: notes ?? null,
            },
            { onConflict: "employee_id,attendance_date" }
          );
        }
      }

      const filtered = attendanceHistory.filter(
        (r) => !(r.date === todayDate && (r.employeeId ?? user.id) === user.id)
      );
      persistAttendance([newRecord, ...filtered]);
      return newRecord;
    },
    [appSettings, attendanceHistory, persistAttendance, todayDate, user.id]
  );

  const recordCheckOut: HrmsContextValue["recordCheckOut"] = useCallback(
    async ({ lat, lng, notes, realisasiKinerja }) => {
      if (!todayRecord) return null;

      const checkOutTime = getCurrentTimeHHMM();
      const cleanRealisasi = realisasiKinerja?.trim() || undefined;
      const updated: AttendanceRecord = {
        ...todayRecord,
        checkOutTime,
        notes: notes
          ? `${todayRecord.notes ? todayRecord.notes + " • " : ""}${notes}`
          : todayRecord.notes,
        realisasiKinerja: cleanRealisasi ?? todayRecord.realisasiKinerja,
      };

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          await supabase
            .from("attendance_logs")
            .update({
              check_out_at: new Date().toISOString(),
              check_out_lat: lat ?? null,
              check_out_lng: lng ?? null,
              notes: updated.notes ?? null,
              realisasi_kinerja: updated.realisasiKinerja ?? null,
            })
            .eq("employee_id", authData.user.id)
            .eq("attendance_date", todayDate);
        }
      }

      const nextList = attendanceHistory.map((item) =>
        item.date === todayDate && (item.employeeId ?? "emp-001") === user.id
          ? updated
          : item
      );
      persistAttendance(nextList);
      return updated;
    },
    [attendanceHistory, persistAttendance, todayDate, todayRecord, user.id]
  );

  const submitLeaveRequest: HrmsContextValue["submitLeaveRequest"] =
    useCallback(
      async ({ type, startDate, endDate, reason }) => {
        const initialStatus: LeaveRequest["status"] =
          user.role === "kasubbag" ? "Menunggu Sekretaris" : "Menunggu Kasubbag";

        const newReq: LeaveRequest = {
          id: `req-${Date.now()}`,
          employeeId: user.id,
          employeeName: user.fullName,
          subBagian: user.subBagian,
          type,
          startDate,
          endDate,
          reason,
          status: initialStatus,
          submittedAt: getTodayIsoDate(),
          ...(user.role === "kasubbag"
            ? {
                approvedByKasubbag: user.id,
                approvedByKasubbagName: `${user.fullName} (Otomatis Kasubbag)`,
                approvedAtKasubbag: new Date().toISOString(),
              }
            : {}),
        };

        const supabase = getSupabaseClient();
        if (supabase) {
          const { data: authData } = await supabase.auth.getUser();
          if (authData.user) {
            await supabase.from("leave_requests").insert({
              employee_id: authData.user.id,
              sub_bagian: user.subBagian,
              request_type: type,
              start_date: startDate,
              end_date: endDate,
              reason,
              status: initialStatus,
              approved_by_kasubbag:
                user.role === "kasubbag" ? authData.user.id : null,
              approved_at_kasubbag:
                user.role === "kasubbag" ? new Date().toISOString() : null,
            });
          }
        }

        persistLeaves([newReq, ...leaveRequests]);
        return newReq;
      },
      [
        leaveRequests,
        persistLeaves,
        user.fullName,
        user.id,
        user.role,
        user.subBagian,
      ]
    );

  const processLeaveRequest: HrmsContextValue["processLeaveRequest"] =
    useCallback(
      async (requestId, decision, note) => {
        const combined = [...leaveRequests, ...extraLeaveRequests];
        const target = combined.find((r) => r.id === requestId);
        if (!target) return;

        const nowIso = new Date().toISOString();
        let patch: Partial<LeaveRequest> = {};
        let supabasePatch: Record<string, string | null> = {
          reviewed_by: user.id,
          reviewed_at: nowIso,
        };

        if (
          target.status === "Menunggu Kasubbag" &&
          user.role === "kasubbag" &&
          target.subBagian === user.subBagian &&
          target.employeeId !== user.id
        ) {
          if (decision === "approve") {
            patch = {
              status: "Menunggu Sekretaris",
              approvedByKasubbag: user.id,
              approvedByKasubbagName: user.fullName,
              approvedAtKasubbag: nowIso,
              reviewerNote:
                note?.trim() ||
                `Disetujui Tahap 1 oleh Kasubbag (${user.fullName}), diteruskan ke Sekretaris`,
            };
            supabasePatch = {
              ...supabasePatch,
              status: "Menunggu Sekretaris",
              approved_by_kasubbag: user.id,
              approved_at_kasubbag: nowIso,
              reviewer_note: patch.reviewerNote ?? null,
            };
          } else {
            patch = {
              status: "Ditolak",
              rejectedByName: user.fullName,
              reviewerNote:
                note?.trim() || `Ditolak oleh Kasubbag (${user.fullName})`,
            };
            supabasePatch = {
              ...supabasePatch,
              status: "Ditolak",
              rejected_by: user.id,
              reviewer_note: patch.reviewerNote ?? null,
            };
          }
        } else if (
          target.status === "Menunggu Sekretaris" &&
          user.role === "sekretaris" &&
          target.employeeId !== user.id
        ) {
          if (decision === "approve") {
            patch = {
              status: "Disetujui",
              approvedBySekretaris: user.id,
              approvedBySekretarisName: user.fullName,
              approvedAtSekretaris: nowIso,
              reviewerNote:
                note?.trim() ||
                `Disetujui Final oleh Sekretaris (${user.fullName})`,
            };
            supabasePatch = {
              ...supabasePatch,
              status: "Disetujui",
              approved_by_sekretaris: user.id,
              approved_at_sekretaris: nowIso,
              reviewer_note: patch.reviewerNote ?? null,
            };
          } else {
            patch = {
              status: "Ditolak",
              rejectedByName: user.fullName,
              reviewerNote:
                note?.trim() || `Ditolak oleh Sekretaris (${user.fullName})`,
            };
            supabasePatch = {
              ...supabasePatch,
              status: "Ditolak",
              rejected_by: user.id,
              reviewer_note: patch.reviewerNote ?? null,
            };
          }
        } else {
          return;
        }

        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase
            .from("leave_requests")
            .update(supabasePatch)
            .eq("id", requestId);
        }

        if (leaveRequests.some((r) => r.id === requestId)) {
          persistLeaves(
            leaveRequests.map((req) =>
              req.id === requestId ? { ...req, ...patch } : req
            )
          );
        }

        if (extraLeaveRequests.some((r) => r.id === requestId)) {
          setExtraLeaveRequests((prev) =>
            prev.map((req) =>
              req.id === requestId ? { ...req, ...patch } : req
            )
          );
        }
      },
      [
        extraLeaveRequests,
        leaveRequests,
        persistLeaves,
        user.fullName,
        user.id,
        user.role,
        user.subBagian,
      ]
    );

  const updateAppSettings: HrmsContextValue["updateAppSettings"] = useCallback(
    async (nextSettings) => {
      setAppSettings(nextSettings);
      try {
        localStorage.setItem(
          STORAGE_KEYS.settings,
          JSON.stringify(nextSettings)
        );
      } catch {
        // ignore
      }

      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        const { error } = await supabase.from("app_settings").upsert(
          {
            id: 1,
            require_geolocation: nextSettings.requireGeolocation,
            office_latitude: nextSettings.officeLatitude,
            office_longitude: nextSettings.officeLongitude,
            max_radius_meters: nextSettings.maxRadiusMeters,
            mon_thu_check_in: nextSettings.monThuCheckIn,
            mon_thu_check_out: nextSettings.monThuCheckOut,
            fri_check_in: nextSettings.friCheckIn,
            fri_check_out: nextSettings.friCheckOut,
            late_tolerance_minutes: nextSettings.lateToleranceMinutes,
            updated_at: new Date().toISOString(),
            updated_by: authData.user?.id ?? null,
          },
          { onConflict: "id" }
        );
        if (error) {
          throw new Error(error.message);
        }
      }
    },
    []
  );

  const switchDemoUser = useCallback((employeeId: string) => {
    const found = EMPLOYEES_DIRECTORY.find((e) => e.id === employeeId);
    if (found) {
      setUser(found);
      try {
        localStorage.setItem(STORAGE_KEYS.userId, found.id);
      } catch {
        // ignore
      }
    }
  }, []);

  const allAttendanceLogs = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const log of extraAttendanceLogs) {
      map.set(`${log.employeeId ?? "emp-001"}_${log.date}`, log);
    }
    for (const log of attendanceHistory) {
      map.set(`${log.employeeId ?? "emp-001"}_${log.date}`, log);
    }
    return Array.from(map.values());
  }, [attendanceHistory, extraAttendanceLogs]);

  const allLeaveRequests = useMemo(() => {
    const map = new Map<string, LeaveRequest>();
    for (const req of extraLeaveRequests) {
      map.set(req.id, req);
    }
    for (const req of leaveRequests) {
      map.set(req.id, req);
    }
    return Array.from(map.values());
  }, [leaveRequests, extraLeaveRequests]);

  const value: HrmsContextValue = {
    user,
    employees: employeesList,
    attendanceHistory,
    allAttendanceLogs,
    todayRecord,
    leaveRequests,
    allLeaveRequests,
    appSettings,
    hasApprovedDinasLuarToday,
    isDemoMode: !isSupabaseConfigured,
    isHydrated,
    recordCheckIn,
    recordCheckOut,
    submitLeaveRequest,
    processLeaveRequest,
    updateAppSettings,
    switchDemoUser,
  };

  return <HrmsContext.Provider value={value}>{children}</HrmsContext.Provider>;
}

export function useHrms() {
  const ctx = useContext(HrmsContext);
  if (!ctx) {
    throw new Error("useHrms harus digunakan di dalam HrmsProvider");
  }
  return ctx;
}