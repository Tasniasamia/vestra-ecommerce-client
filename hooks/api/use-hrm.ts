"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { cleanParams } from "@/lib/hrm-format";
import type {
  AdjustLeaveBalancePayload,
  AdminHrmDashboard,
  ApiResponse,
  CreateAdminLeaveRequestPayload,
  CreateAttendancePayload,
  CreateEmployeePayload,
  CreateLeaveRequestPayload,
  CreatePayrollAdjustmentPayload,
  CreatePayrollPolicyPayload,
  CreatePayrollRunPayload,
  CreatePayoutPayload,
  CreateShiftExchangePayload,
  CreateShiftPayload,
  EmployeeDashboard,
  EmployeePerformanceResult,
  EmployeePayslip,
  HrmAttendanceRecord,
  HrmActivityData,
  HrmDepartment,
  HrmEmployeeDetailResponse,
  HrmEmployeeDirectoryItem,
  HrmHoliday,
  HrmLeaveRequest,
  HrmLeaveType,
  HrmNotificationListData,
  HrmSchedule,
  HrmShift,
  HrmShiftExchange,
  LeaveBalanceRow,
  ListAttendanceParams,
  ListEmployeesParams,
  ListLeaveRequestsParams,
  ListPayoutsParams,
  ListPayrollRunsParams,
  ListSchedulesParams,
  MyActivityData,
  MyHolidaysData,
  MySchedulesData,
  PaginatedEmployeesData,
  PaginatedSalaryHistoryData,
  PaginationMeta,
  PayrollAdjustment,
  PayrollPolicy,
  PayrollPayout,
  PayrollRun,
  PayrollRunDetail,
  PayoutDetail,
  PayoutProviderInfo,
  PayoutTokenPreview,
  PerformanceLeaderboard,
  PerformanceScoringSettings,
  ReplacePermissionsPayload,
  SalaryHistoryFilters,
  SalaryRevisionPayload,
  ShiftExchangeCalendarData,
  ShiftExchangeColleagueDetailData,
  ShiftExchangeColleaguesData,
  ShiftExchangeTokenPreview,
  SpecialWorkingDay,
  UpdateAttendancePayload,
  UpdateEmployeePayload,
  UpsertLeaveTypePayload,
} from "@/lib/api/types";

function unwrap<T>(response: { data: ApiResponse<T> }): T {
  return response.data.data;
}

/* ==========================================================================
   Admin / Staff HRM queries
   ========================================================================== */

export function useHrmDashboard() {
  return useQuery({
    queryKey: queryKeys.hrm.dashboard(),
    queryFn: async () =>
      unwrap(await apiClient.get<ApiResponse<AdminHrmDashboard>>(API_ENDPOINTS.hrm.dashboard)),
  });
}

export function useHrmPerformance(filters: {
  from?: string;
  to?: string;
  department?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.hrm.performance(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PerformanceLeaderboard>>(
          API_ENDPOINTS.hrm.performance,
          { params: cleanParams(filters) },
        ),
      ),
  });
}

export function useHrmPerformanceSettings() {
  return useQuery({
    queryKey: queryKeys.hrm.performanceSettings(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ settings: PerformanceScoringSettings }>>(
          API_ENDPOINTS.hrm.performanceSettings,
        ),
      ),
  });
}

export function useUpdatePerformanceSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PerformanceScoringSettings) =>
      unwrap(
        await apiClient.put<ApiResponse<{ settings: PerformanceScoringSettings }>>(
          API_ENDPOINTS.hrm.performanceSettings,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.performanceSettings() });
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.all, "performance"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useHrmActivity(filters: {
  page?: number;
  limit?: number;
  actor_user_id?: string;
  entity_type?: string;
  entity_id?: string;
  action?: string;
  from?: string;
  to?: string;
}) {
  return useQuery({
    queryKey: queryKeys.hrm.activity(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<HrmActivityData>>(
          API_ENDPOINTS.hrm.activity,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
  });
}

/* ------------------------------ Employees ------------------------------- */

export function useHrmEmployees(filters: ListEmployeesParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.employees.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PaginatedEmployeesData>>(
          API_ENDPOINTS.hrm.employees.list,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useHrmEmployeeDirectory(enabled = true) {
  return useQuery({
    queryKey: queryKeys.hrm.employees.directory(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ employees: HrmEmployeeDirectoryItem[] }>>(
          API_ENDPOINTS.hrm.employees.directory,
        ),
      ),
    enabled,
    staleTime: 30_000,
  });
}

export function useHrmEmployee(id?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.employees.detail(id ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<HrmEmployeeDetailResponse>>(
          API_ENDPOINTS.hrm.employees.detail(id!),
        ),
      ),
    enabled: Boolean(id),
  });
}

export function useHrmSalaryHistory(
  employeeId: string | undefined,
  filters: SalaryHistoryFilters = {},
) {
  return useQuery({
    queryKey: queryKeys.hrm.employees.salaryHistory(employeeId ?? "", filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PaginatedSalaryHistoryData>>(
          API_ENDPOINTS.hrm.employees.salaryHistory(employeeId!),
          { params: cleanParams(filters) },
        ),
      ),
    enabled: Boolean(employeeId),
    placeholderData: keepPreviousData,
  });
}

export function useGenerateEmployeeCode() {
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ employee_code: string }>>(
          API_ENDPOINTS.hrm.employees.nextCode,
        ),
      ),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateEmployeePayload) =>
      unwrap(
        await apiClient.post<ApiResponse<HrmEmployeeDetailResponse>>(
          API_ENDPOINTS.hrm.employees.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateEmployeePayload }) =>
      unwrap(
        await apiClient.patch<ApiResponse<HrmEmployeeDetailResponse>>(
          API_ENDPOINTS.hrm.employees.detail(id),
          payload,
        ),
      ),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await apiClient.delete<ApiResponse<Record<string, unknown>>>(
        API_ENDPOINTS.hrm.employees.detail(id),
      )),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.hrm.employees.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useAddSalaryRevision(employeeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SalaryRevisionPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<HrmEmployeeDetailResponse>>(
          API_ENDPOINTS.hrm.employees.salaryRevisions(employeeId),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.hrm.employees.detail(employeeId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
    },
  });
}

export function useReplaceEmployeePermissions(employeeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ReplacePermissionsPayload) =>
      unwrap(
        await apiClient.put<
          ApiResponse<{ permissions: HrmEmployeeDetailResponse["permissions"] }>
        >(API_ENDPOINTS.hrm.employees.permissions(employeeId), payload),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.hrm.employees.detail(employeeId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

/* ------------------------------ Departments ----------------------------- */

export function useHrmDepartments(includeInactive = false) {
  return useQuery({
    queryKey: queryKeys.hrm.departments.list(includeInactive),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ departments: HrmDepartment[] }>>(
          API_ENDPOINTS.hrm.departments.list,
          { params: includeInactive ? { include_inactive: "true" } : undefined },
        ),
      ),
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      description?: string | null;
      is_active?: boolean;
    }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ department: HrmDepartment }>>(
          API_ENDPOINTS.hrm.departments.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.departments.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { name?: string; description?: string | null; is_active?: boolean };
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ department: HrmDepartment }>>(
          API_ENDPOINTS.hrm.departments.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.departments.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ result: { id: string } }>>(
          API_ENDPOINTS.hrm.departments.detail(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.departments.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* -------------------------------- Shifts -------------------------------- */

export function useHrmShifts(activeOnly = false) {
  return useQuery({
    queryKey: queryKeys.hrm.shifts.list(activeOnly),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ shifts: HrmShift[] }>>(
          API_ENDPOINTS.hrm.shifts.list,
          { params: activeOnly ? { active_only: "true" } : undefined },
        ),
      ),
  });
}

export function useCreateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateShiftPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ shift: HrmShift }>>(
          API_ENDPOINTS.hrm.shifts.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shifts.all() });
    },
  });
}

export function useUpdateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<CreateShiftPayload> }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ shift: HrmShift }>>(
          API_ENDPOINTS.hrm.shifts.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shifts.all() });
    },
  });
}

export function useDeleteShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<
          ApiResponse<{
            result: {
              id: string;
              mode: "deleted" | "deactivated";
              references: { schedules: number; employees: number };
            };
          }>
        >(API_ENDPOINTS.hrm.shifts.detail(id)),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shifts.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* ------------------------------ Schedules ------------------------------- */

export function useHrmSchedules(filters: ListSchedulesParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.schedules.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ schedules: HrmSchedule[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.schedules.list, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { shift_id?: string; work_date?: string };
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ schedule: HrmSchedule }>>(
          API_ENDPOINTS.hrm.schedules.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
    },
  });
}

export function useCancelSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ schedule: HrmSchedule }>>(
          API_ENDPOINTS.hrm.schedules.detail(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* ------------------------------ Attendance ------------------------------ */

export function useHrmAttendance(filters: ListAttendanceParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.attendance.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ records: HrmAttendanceRecord[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.attendance.list, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCreateAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAttendancePayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ record: HrmAttendanceRecord }>>(
          API_ENDPOINTS.hrm.attendance.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.attendance.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useUpdateAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateAttendancePayload }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ record: HrmAttendanceRecord }>>(
          API_ENDPOINTS.hrm.attendance.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.attendance.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useDeleteAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ id: string }>>(
          API_ENDPOINTS.hrm.attendance.detail(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.attendance.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* ------------------------------- Holidays ------------------------------- */

export function useHrmHolidays(filters: { from?: string; to?: string; year?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.holidays.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ holidays: HrmHoliday[] }>>(
          API_ENDPOINTS.hrm.holidays.list,
          { params: cleanParams(filters) },
        ),
      ),
  });
}

export function useCreateHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      holiday_date: string;
      name: string;
      is_paid?: boolean;
      note?: string | null;
    }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ holiday: HrmHoliday }>>(
          API_ENDPOINTS.hrm.holidays.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.holidays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useUpdateHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { holiday_date?: string; name?: string; is_paid?: boolean; note?: string | null };
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ holiday: HrmHoliday }>>(
          API_ENDPOINTS.hrm.holidays.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.holidays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useDeleteHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ id: string }>>(
          API_ENDPOINTS.hrm.holidays.detail(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.holidays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* --------------------------- Special working days ----------------------- */

export function useHrmSpecialWorkingDays(
  filters: { from?: string; to?: string; year?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.hrm.specialWorkingDays.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ days: SpecialWorkingDay[] }>>(
          API_ENDPOINTS.hrm.specialWorkingDays.list,
          { params: cleanParams(filters) },
        ),
      ),
  });
}

export function useCreateSpecialWorkingDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      work_date: string;
      name: string;
      note?: string | null;
    }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ day: SpecialWorkingDay }>>(
          API_ENDPOINTS.hrm.specialWorkingDays.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.specialWorkingDays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useUpdateSpecialWorkingDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { work_date?: string; name?: string; note?: string | null };
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ day: SpecialWorkingDay }>>(
          API_ENDPOINTS.hrm.specialWorkingDays.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.specialWorkingDays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useDeleteSpecialWorkingDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ id: string }>>(
          API_ENDPOINTS.hrm.specialWorkingDays.detail(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.specialWorkingDays.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

/* -------------------------------- Leave -------------------------------- */

export function useHrmLeaveTypes(activeOnly = false) {
  return useQuery({
    queryKey: queryKeys.hrm.leaveTypes.list(activeOnly),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ leave_types: HrmLeaveType[] }>>(
          API_ENDPOINTS.hrm.leaveTypes.list,
          { params: activeOnly ? { active_only: "true" } : undefined },
        ),
      ),
  });
}

export function useCreateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertLeaveTypePayload & { code: string; name: string }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ leave_type: HrmLeaveType }>>(
          API_ENDPOINTS.hrm.leaveTypes.create,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveTypes.all() });
    },
  });
}

export function useUpdateLeaveType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpsertLeaveTypePayload }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ leave_type: HrmLeaveType }>>(
          API_ENDPOINTS.hrm.leaveTypes.detail(id),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveTypes.all() });
    },
  });
}

export function useHrmLeaveBalances(employeeId?: string, year?: number) {
  const y = year ?? new Date().getFullYear();
  return useQuery({
    queryKey: queryKeys.hrm.leaveBalances.employee(employeeId ?? "", y),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ year: number; balances: LeaveBalanceRow[] }>>(
          API_ENDPOINTS.hrm.leaveBalances.list,
          { params: cleanParams({ employee_id: employeeId, year: y }) },
        ),
      ),
    enabled: Boolean(employeeId),
  });
}

export function useAdjustLeaveBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdjustLeaveBalancePayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ year: number; balances: LeaveBalanceRow[] }>>(
          API_ENDPOINTS.hrm.leaveBalances.adjust,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveBalances.all() });
    },
  });
}

export function useHrmLeaveRequests(filters: ListLeaveRequestsParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.leaveRequests.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ requests: HrmLeaveRequest[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.leaveRequests.list, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

function invalidateLeave(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveRequests.all() });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveBalances.all() });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
}

export function useCreateAdminLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAdminLeaveRequestPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ request: HrmLeaveRequest }>>(
          API_ENDPOINTS.hrm.leaveRequests.create,
          payload,
        ),
      ),
    onSuccess: () => invalidateLeave(queryClient),
  });
}

export function useReviewLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      decision_note,
    }: {
      id: string;
      decision: "approve" | "reject";
      decision_note?: string;
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmLeaveRequest }>>(
          decision === "approve"
            ? API_ENDPOINTS.hrm.leaveRequests.approve(id)
            : API_ENDPOINTS.hrm.leaveRequests.reject(id),
          { decision_note },
        ),
      ),
    onSuccess: () => invalidateLeave(queryClient),
  });
}

export function useCancelHrmLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmLeaveRequest }>>(
          API_ENDPOINTS.hrm.leaveRequests.cancel(id),
          { reason },
        ),
      ),
    onSuccess: () => invalidateLeave(queryClient),
  });
}

/* --------------------------- Shift exchanges ---------------------------- */

export function useHrmShiftExchanges(
  filters: { page?: number; limit?: number; employee_id?: string; status?: string } = {},
) {
  return useQuery({
    queryKey: queryKeys.hrm.shiftExchanges.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ requests: HrmShiftExchange[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.shiftExchanges.list, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useDecideShiftExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      note,
    }: {
      id: string;
      decision: "approve" | "reject";
      note?: string;
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmShiftExchange }>>(
          API_ENDPOINTS.hrm.shiftExchanges.decision(id),
          { decision, note },
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftExchanges.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useCancelAdminShiftExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmShiftExchange }>>(
          API_ENDPOINTS.hrm.shiftExchanges.cancel(id),
          { reason },
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftExchanges.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useShiftTokenPreview(token?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.shiftTokens.preview(token ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<ShiftExchangeTokenPreview>>(
          API_ENDPOINTS.hrm.shiftTokens.preview(token!),
        ),
      ),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useRespondShiftToken(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { action: "accept" | "reject" | "approve"; note?: string }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ request: HrmShiftExchange }>>(
          API_ENDPOINTS.hrm.shiftTokens.respond(token),
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftTokens.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftExchanges.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "shift-exchanges"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* -------------------------------- Payroll ------------------------------- */

export function useHrmPayrollPolicies() {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.policies(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ policies: PayrollPolicy[] }>>(
          API_ENDPOINTS.hrm.payroll.policies,
        ),
      ),
  });
}

export function useCreatePayrollPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePayrollPolicyPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ policy: PayrollPolicy }>>(
          API_ENDPOINTS.hrm.payroll.policies,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.policies() });
    },
  });
}

export function useHrmPayrollRuns(filters: ListPayrollRunsParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.runs(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ runs: PayrollRun[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.payroll.runs, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useCreatePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePayrollRunPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.runs,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

export function useHrmPayrollRun(id?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.run(id ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.runDetail(id!),
        ),
      ),
    enabled: Boolean(id),
  });
}

function invalidatePayroll(queryClient: ReturnType<typeof useQueryClient>, runId?: string) {
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.all() });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
  if (runId) {
    queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.run(runId) });
  }
}

export function useCalculatePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.post<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.calculate(id),
        ),
      ),
    onSuccess: (_data, id) => invalidatePayroll(queryClient, id),
  });
}

export function useApprovePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.post<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.approve(id),
        ),
      ),
    onSuccess: (_data, id) => invalidatePayroll(queryClient, id),
  });
}

export function useCancelPayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.post<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.cancel(id),
        ),
      ),
    onSuccess: (_data, id) => invalidatePayroll(queryClient, id),
  });
}

export function useDeletePayrollRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<
          ApiResponse<{
            result: {
              id: string;
              mode: "deleted" | "archived";
              items_deleted?: number;
              adjustments_deleted?: number;
              payouts_deleted?: number;
            };
          }>
        >(API_ENDPOINTS.hrm.payroll.deleteRun(id)),
      ),
    onSuccess: (data, id) => {
      invalidatePayroll(queryClient, id);
      queryClient.removeQueries({ queryKey: queryKeys.hrm.payroll.run(id) });
      if (data.result.mode === "deleted") {
        queryClient.invalidateQueries({ queryKey: queryKeys.hrm.employees.all() });
      }
    },
  });
}

export function useAddPayrollAdjustment(runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePayrollAdjustmentPayload) =>
      unwrap(
        await apiClient.post<
          ApiResponse<PayrollRunDetail & { adjustment: PayrollAdjustment | null; duplicate?: boolean }>
        >(API_ENDPOINTS.hrm.payroll.adjustments(runId), payload),
      ),
    onSuccess: () => invalidatePayroll(queryClient, runId),
  });
}

export function useDeletePayrollAdjustment(runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (adjustmentId: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<PayrollRunDetail>>(
          API_ENDPOINTS.hrm.payroll.adjustment(runId, adjustmentId),
        ),
      ),
    onSuccess: () => invalidatePayroll(queryClient, runId),
  });
}

/* -------------------------------- Payouts ------------------------------- */

export function usePayoutProviders() {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.providers(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ providers: PayoutProviderInfo[] }>>(
          API_ENDPOINTS.hrm.payouts.providers,
        ),
      ),
  });
}

export function usePayouts(filters: ListPayoutsParams = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.payouts(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ payouts: PayrollPayout[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrm.payouts.list, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePayoutDetail(id?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.payroll.payout(id ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PayoutDetail>>(
          API_ENDPOINTS.hrm.payouts.detail(id!),
        ),
      ),
    enabled: Boolean(id),
  });
}

export function useCreatePayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePayoutPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<PayoutDetail & { duplicate?: boolean }>>(
          API_ENDPOINTS.hrm.payouts.create,
          payload,
        ),
      ),
    onSuccess: () => invalidatePayroll(queryClient),
  });
}

/** Verify a Stripe payout with the backend (never trusts the browser return URL). */
export function useVerifyStripePayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.post<ApiResponse<PayoutDetail>>(
          API_ENDPOINTS.hrm.payouts.verify(id),
        ),
      ),
    onSuccess: (_data, id) => {
      invalidatePayroll(queryClient);
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.payout(id) });
    },
  });
}

export function useCancelPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note?: string }) =>
      unwrap(
        await apiClient.post<ApiResponse<PayoutDetail>>(
          API_ENDPOINTS.hrm.payouts.cancel(id),
          { note },
        ),
      ),
    onSuccess: (_data, { id }) => {
      invalidatePayroll(queryClient);
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payroll.payout(id) });
    },
  });
}

export function useDeletePayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ result: { id: string; mode: "deleted" | "archived" } }>>(
          API_ENDPOINTS.hrm.payouts.delete(id),
        ),
      ),
    onSuccess: (_data, id) => {
      invalidatePayroll(queryClient);
      queryClient.removeQueries({ queryKey: queryKeys.hrm.payroll.payout(id) });
    },
  });
}

/* --------------------- Employee cash payout confirmation ---------------- */

export function usePayoutTokenPreview(token?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.payoutTokens.preview(token ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PayoutTokenPreview>>(
          API_ENDPOINTS.hrm.payoutTokens.preview(token!),
        ),
      ),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useConfirmPayoutToken(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.post<ApiResponse<PayoutDetail>>(
          API_ENDPOINTS.hrm.payoutTokens.confirm(token),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payoutTokens.all() });
      invalidatePayroll(queryClient);
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useCancelPayoutToken(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.post<ApiResponse<PayoutDetail>>(
          API_ENDPOINTS.hrm.payoutTokens.cancel(token),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.payoutTokens.all() });
      invalidatePayroll(queryClient);
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

/* --------------------------- Staff notifications ------------------------ */

export function useHrmNotifications(limit = 50) {
  return useQuery({
    queryKey: queryKeys.hrm.notifications.list(limit),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<HrmNotificationListData>>(
          API_ENDPOINTS.hrm.notifications.list,
          { params: { limit } },
        ),
      ),
  });
}

export function useMarkHrmNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ notification: unknown }>>(
          API_ENDPOINTS.hrm.notifications.read(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.notifications.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.all() });
    },
  });
}

export function useMarkAllHrmNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.post<ApiResponse<{ read: boolean }>>(
          API_ENDPOINTS.hrm.notifications.readAll,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.notifications.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.dashboard() });
    },
  });
}

/* ==========================================================================
   Employee self-service queries
   ========================================================================== */

export function useEmployeeDashboard() {
  return useQuery({
    queryKey: queryKeys.hrm.me.dashboard(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<EmployeeDashboard>>(API_ENDPOINTS.hrmMe.dashboard),
      ),
  });
}

export function useEmployeeProfile() {
  return useQuery({
    queryKey: queryKeys.hrm.me.profile(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<HrmEmployeeDetailResponse>>(
          API_ENDPOINTS.hrmMe.profile,
        ),
      ),
  });
}

export function useMySchedules(
  filters: { from?: string; to?: string; page?: number; limit?: number } = {},
) {
  return useQuery({
    queryKey: queryKeys.hrm.me.schedules(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<MySchedulesData>>(API_ENDPOINTS.hrmMe.schedules, {
          params: cleanParams(filters),
        }),
      ),
  });
}

export function useMyAttendance(filters: {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
} = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.attendance(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ records: HrmAttendanceRecord[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrmMe.attendance, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

function invalidateMyAttendance(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.attendance({}) });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
  queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "attendance"] });
  queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "schedules"] });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.schedules.all() });
}

export function useClockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note?: string) =>
      unwrap(
        await apiClient.post<ApiResponse<{ record: HrmAttendanceRecord }>>(
          API_ENDPOINTS.hrmMe.clockIn,
          { note },
        ),
      ),
    onSuccess: () => invalidateMyAttendance(queryClient),
  });
}

export function useClockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note?: string) =>
      unwrap(
        await apiClient.post<ApiResponse<{ record: HrmAttendanceRecord }>>(
          API_ENDPOINTS.hrmMe.clockOut,
          { note },
        ),
      ),
    onSuccess: () => invalidateMyAttendance(queryClient),
  });
}

export function useMyHolidays(filters: { year?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.holidays(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<MyHolidaysData>>(
          API_ENDPOINTS.hrmMe.holidays,
          { params: cleanParams(filters) },
        ),
      ),
  });
}

export function useMyLeaveTypes() {
  return useQuery({
    queryKey: queryKeys.hrm.me.leaveTypes(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ leave_types: HrmLeaveType[] }>>(
          API_ENDPOINTS.hrmMe.leaveTypes,
        ),
      ),
  });
}

export function useMyLeaveBalances(year?: number) {
  const y = year ?? new Date().getFullYear();
  return useQuery({
    queryKey: queryKeys.hrm.me.leaveBalances(y),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ year: number; balances: LeaveBalanceRow[] }>>(
          API_ENDPOINTS.hrmMe.leaveBalances,
          { params: { year: y } },
        ),
      ),
  });
}

export function useMyLeaveRequests(filters: {
  page?: number;
  limit?: number;
  status?: string;
} = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.leaveRequests(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ requests: HrmLeaveRequest[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrmMe.leaveRequests, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

function invalidateMyLeave(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "leave-requests"] });
  queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "leave-balances"] });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
  queryClient.invalidateQueries({ queryKey: queryKeys.hrm.leaveRequests.all() });
}

export function useSubmitLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateLeaveRequestPayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ request: HrmLeaveRequest }>>(
          API_ENDPOINTS.hrmMe.leaveRequests,
          payload,
        ),
      ),
    onSuccess: () => invalidateMyLeave(queryClient),
  });
}

export function useCancelMyLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmLeaveRequest }>>(
          API_ENDPOINTS.hrmMe.leaveRequestCancel(id),
          { reason },
        ),
      ),
    onSuccess: () => invalidateMyLeave(queryClient),
  });
}

export function useHrmDirectory() {
  return useQuery({
    queryKey: queryKeys.hrm.me.directory(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ employees: HrmEmployeeDirectoryItem[] }>>(
          API_ENDPOINTS.hrmMe.directory,
        ),
      ),
  });
}

export function useShiftExchangeCalendar(month?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.hrm.me.shiftExchangeCalendar(month ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<ShiftExchangeCalendarData>>(
          API_ENDPOINTS.hrmMe.shiftExchangeCalendar,
          { params: { month } },
        ),
      ),
    enabled: Boolean(month) && enabled,
  });
}

export function useShiftExchangeColleagues(workDate?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.hrm.me.shiftExchangeColleagues(workDate ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<ShiftExchangeColleaguesData>>(
          API_ENDPOINTS.hrmMe.shiftExchangeColleagues,
          { params: { work_date: workDate } },
        ),
      ),
    enabled: Boolean(workDate) && enabled,
  });
}

export function useShiftExchangeColleagueDetail(
  workDate?: string,
  employeeId?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.hrm.me.shiftExchangeColleagueDetail(
      workDate ?? "",
      employeeId ?? "",
    ),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<ShiftExchangeColleagueDetailData>>(
          API_ENDPOINTS.hrmMe.shiftExchangeColleagueDetail(employeeId!),
          { params: { work_date: workDate } },
        ),
      ),
    enabled: Boolean(workDate) && Boolean(employeeId) && enabled,
  });
}

export function useMyShiftExchanges(filters: { page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.shiftExchanges(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<
          ApiResponse<{ requests: HrmShiftExchange[]; pagination: PaginationMeta }>
        >(API_ENDPOINTS.hrmMe.shiftExchanges, { params: cleanParams(filters) }),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useRequestShiftExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateShiftExchangePayload) =>
      unwrap(
        await apiClient.post<ApiResponse<{ request: HrmShiftExchange }>>(
          API_ENDPOINTS.hrmMe.shiftExchanges,
          payload,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "shift-exchanges"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftExchanges.all() });
    },
  });
}

export function useCancelMyShiftExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ request: HrmShiftExchange }>>(
          API_ENDPOINTS.hrmMe.shiftExchangeCancel(id),
          { reason },
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "shift-exchanges"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.shiftExchanges.all() });
    },
  });
}

export function useMyPayslips() {
  return useQuery({
    queryKey: queryKeys.hrm.me.payslips(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ payslips: EmployeePayslip[] }>>(
          API_ENDPOINTS.hrmMe.payslips,
        ),
      ),
  });
}

export function useMyPayslip(id?: string) {
  return useQuery({
    queryKey: queryKeys.hrm.me.payslip(id ?? ""),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ payslip: EmployeePayslip }>>(
          API_ENDPOINTS.hrmMe.payslip(id!),
        ),
      ),
    enabled: Boolean(id),
  });
}

export function useMyPerformance(filters: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.performance(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<EmployeePerformanceResult>>(
          API_ENDPOINTS.hrmMe.performance,
          { params: cleanParams(filters) },
        ),
      ),
  });
}

export function useMyActivity(filters: {
  page?: number;
  limit?: number;
  entity_type?: string;
  action?: string;
  from?: string;
  to?: string;
} = {}) {
  return useQuery({
    queryKey: queryKeys.hrm.me.activity(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<MyActivityData>>(
          API_ENDPOINTS.hrmMe.activity,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
  });
}

export function useMyNotifications(limit = 50) {
  return useQuery({
    queryKey: queryKeys.hrm.me.notifications(limit),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<HrmNotificationListData>>(
          API_ENDPOINTS.hrmMe.notifications,
          { params: { limit } },
        ),
      ),
  });
}

export function useMarkMyNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ notification: unknown }>>(
          API_ENDPOINTS.hrmMe.notificationRead(id),
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "notifications"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
    },
  });
}

export function useMarkAllMyNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await apiClient.post<ApiResponse<{ read: boolean }>>(
          API_ENDPOINTS.hrmMe.notificationsReadAll,
        ),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.hrm.me.all(), "notifications"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.hrm.me.dashboard() });
    },
  });
}

/* ==========================================================================
   Active usage heartbeat (distinct from logged-in session duration)
   ========================================================================== */

export async function sendActivityHeartbeat(active = true) {
  const response = await apiClient.post<
    ApiResponse<{
      tracked: boolean;
      session_id?: string;
      active_seconds?: number | null;
      last_seen_at?: string | null;
    }>
  >(API_ENDPOINTS.auth.heartbeat, { active });
  return response.data.data;
}
