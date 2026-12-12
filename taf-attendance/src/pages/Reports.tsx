import { useMemo, useState } from "react";
import AppLayout from "@/components/AppLayout";
import {
  useAttendanceByDate,
  useAttendanceReport,
  useDepartmentStats,
  useEmployees,
  useExportReport,
  useEmployeeLateReport,
  useExportLateReportCsv,
  useToday
} from "@/hooks/useAttendanceData";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, AreaChart, Area
} from "recharts";
import {
  Download, FileSpreadsheet, FileText, Calendar, Building2, TrendingUp,
  Loader2, AlertCircle, CheckCircle, Clock, Users, Target, Search, Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-lg px-4 py-3 shadow-elevated text-sm">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground">{p.name}:</span>
            <span className="font-medium text-foreground">{p.value}{p.name === "Rate" ? "%" : ""}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Reports() {
  const today = useToday();
  const [dateFrom, setDateFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(today);
  const [dept, setDept] = useState("All");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [generated, setGenerated] = useState(false);
  const [showLateReport, setShowLateReport] = useState(false);
  const [lateReportEnabled, setLateReportEnabled] = useState(false);

  // Fetch data
  const { data: employeesData } = useEmployees();
  const {
    data: reportData,
    isLoading: isReportLoading,
    error: reportError,
    refetch: refetchReport
  } = useAttendanceByDate({
    start_date: dateFrom,
    end_date: dateTo
  });
  const {
    data: departmentData,
    isLoading: isDepartmentLoading
  } = useDepartmentStats(today);

  const {
    data: attendanceReportData,
    isLoading: isAttendanceReportLoading
  } = useAttendanceReport(today);

  // Late report query
  const {
    data: lateReportData,
    isLoading: isLateReportLoading,
    error: lateReportError
  } = useEmployeeLateReport({
    start_date: dateFrom,
    end_date: dateTo
  }, lateReportEnabled);

  // Export mutation
  const exportMutation = useExportReport();

  // Late report CSV export mutation
  const exportLateReportMutation = useExportLateReportCsv();

  const employees = employeesData?.employees || [];

  // Helper function to get department name
  const getDepartmentName = (department: any): string => {
    if (typeof department === 'string') {
      return department;
    } else if (department && typeof department === 'object' && 'dept_name' in department) {
      return department.dept_name;
    }
    return '';
  };

  const departments = ["All", ...new Set(employees.map(e => getDepartmentName(e.department)).filter(Boolean))];
  const filteredAttendance = useMemo(() => {
    const search = employeeSearch.trim().toLowerCase();
    return (reportData?.attendance || []).filter((record: any) => {
      const employee = employees.find((item: any) => String(item.employee_id) === String(record.employee_id));
      const department = employee ? getDepartmentName(employee.department) : "";
      const matchesEmployee = !search || `${record.full_name || ""} ${record.employee_id}`.toLowerCase().includes(search);
      const matchesDepartment = dept === "All" || department === dept;
      const status = record.attendance_entry_status || record.status || "";
      const matchesStatus = statusFilter === "All"
        || (statusFilter === "Present" && (["Late", "On Time", "Paid Leave", "Present", "Half Day"].includes(status) || Boolean(record.clock_in || record.clock_out)))
        || (statusFilter === "Absent" && status === "Absent")
        || (statusFilter === "On Leave" && ["On Leave", "Paid Leave", "Unpaid Leave"].includes(status))
        || (statusFilter === "Late" && status === "Late");
      return matchesEmployee && matchesDepartment && matchesStatus;
    });
  }, [reportData, employees, employeeSearch, dept, statusFilter]);

  // Process data for charts
  const processWeeklyData = () => {
    if (!reportData?.attendance) return [];

    const dailyStats: Record<string, { present: number; absent: number; late: number; date: string }> = {};

    // Initialize with date range
    const startDate = new Date(dateFrom);
    const endDate = new Date(dateTo);
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      dailyStats[dateStr] = { present: 0, absent: 0, late: 0, date: dateStr };
    }

    // Count attendance by date
    filteredAttendance.forEach((record: any) => {
      const date = record.date;
      if (dailyStats[date]) {
        if (record.status === 'Absent') {
          dailyStats[date].absent++;
        } else if (record.status === 'Late') {
          dailyStats[date].late++;
        } else if (record.status === 'Unpaid Leave' || record.status === 'On Leave') {
          // Leave is shown separately and is not counted as present.
        } else {
          dailyStats[date].present++;
        }
      }
    });

    return Object.values(dailyStats).map(day => ({
      day: new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' }),
      present: day.present,
      absent: day.absent,
      late: day.late,
      date: day.date
    }));
  };

  const processMonthlyTrend = () => {
    const weeklyData = processWeeklyData();
    return weeklyData.map(day => ({
      date: new Date(day.date).getDate().toString(),
      rate: day.present + day.late > 0 ? Math.round((day.present / (day.present + day.absent + day.late)) * 100) : 0
    }));
  };
  const processDepartmentStats = () => {
    if (!departmentData?.breakdown || !employees.length) return [];

    const deptStats: Record<string, { present: number; total: number }> = {};

    // Initialize departments
    departments.filter(d => d !== "All").forEach(dept => {
      deptStats[dept] = { present: 0, total: 0 };
    });

    // Count employees by department
    employees.forEach(emp => {
      const deptName = getDepartmentName(emp.department);
      if (deptName && deptStats[deptName]) {
        deptStats[deptName].total++;
      }
    });

    // Count present employees
    [...(departmentData.breakdown.on_time_employees || []), ...(departmentData.breakdown.late_employees || [])].forEach(emp => {
      const employee = employees.find(e => e.employee_id === emp.employee_id);
      if (employee) {
        const deptName = getDepartmentName(employee.department);
        if (deptName && deptStats[deptName]) {
          deptStats[deptName].present++;
        }
      }
    });

    return Object.entries(deptStats).filter(([department]) => dept === "All" || department === dept).map(([dept, stats]) => ({
      dept,
      present: stats.present,
      total: stats.total
    }));
  };

  const handleGenerateReport = () => {
    setGenerated(true);
    refetchReport();
  };

  const handleGenerateLateReport = () => {
    setLateReportEnabled(true);
    setShowLateReport(true);
  };

  const handleExportLateReportCsv = async () => {
    try {
      const result = await exportLateReportMutation.mutateAsync({
        start_date: dateFrom,
        end_date: dateTo
      });

      console.log('Late report CSV export successful:', result.message);
    } catch (error) {
      console.error('Late report CSV export failed:', error);
    }
  };

  const handleExport = async (format: 'csv' | 'pdf' | 'excel') => {
    try {
      const result = await exportMutation.mutateAsync({
        format,
        params: {
          start_date: dateFrom,
          end_date: dateTo,
          ...(dept !== "All" && { department: dept })
        }
      });

      console.log('Export successful:', result.message);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const weeklyData = processWeeklyData();
  const monthlyTrend = processMonthlyTrend();
  const departmentStats = processDepartmentStats();

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reports</h1>
            <p className="text-sm text-muted-foreground mt-1">Generate and export attendance reports</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="stat-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Generate Report</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex flex-col gap-1.5 flex-1 min-w-[150px]">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> From
                </Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[150px]">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> To
                </Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[180px]">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> Department
                </Label>
                <Select value={dept} onValueChange={setDept}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map(d => (
                      <SelectItem key={d} value={d}>{d === "All" ? "All Departments" : d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[180px]">
                <Label className="text-xs text-muted-foreground">Employee</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={employeeSearch}
                    onChange={event => setEmployeeSearch(event.target.value)}
                    placeholder="Name or employee ID"
                    className="h-10 pl-9"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[150px]">
                <Label className="text-xs text-muted-foreground">Attendance status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["All", "Present", "Absent", "On Leave", "Late"].map(status => (
                      <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleGenerateReport}
                disabled={isReportLoading}
                className="h-10 bg-primary text-primary-foreground shadow-primary hover:opacity-90 transition-opacity gap-2"
              >
                {isReportLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <TrendingUp className="w-4 h-4" />
                )}
                Generate Report
              </Button>
            </div>
            {generated && reportData && (
              <div className="flex items-center gap-2 text-sm text-success bg-success-subtle border border-success p-3 rounded-lg">
                <CheckCircle className="w-4 h-4" />
                Report generated successfully! Found {filteredAttendance.length} records.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Export buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => handleExport('csv')}
            disabled={exportMutation.isPending}
            className="gap-2"
          >
            {exportMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-success" />
            )}
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport('pdf')}
            disabled={exportMutation.isPending}
            className="gap-2"
          >
            {exportMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4 text-danger" />
            )}
            Export PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport('excel')}
            disabled={exportMutation.isPending}
            className="gap-2"
          >
            {exportMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-primary" />
            )}
            Download Excel
          </Button>
          <Button
            variant="outline"
            onClick={handleGenerateLateReport}
            disabled={isLateReportLoading}
            className="gap-2"
          >
            {isLateReportLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Clock className="w-4 h-4 text-warning" />
            )}
            Late Report
          </Button>
        </div>

        {/* Error state */}
        {reportError && (
          <Card className="stat-card border-danger/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-danger">
                <AlertCircle className="w-5 h-5" />
                <span>Error loading report data. Please check your backend connection.</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        {!reportError && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Monthly attendance rate */}
            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Attendance Rate Trend</CardTitle>
                <CardDescription className="text-xs">Daily attendance % for selected period</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {isReportLoading ? (
                  <div className="flex items-center justify-center h-[220px]">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={monthlyTrend}>
                      <defs>
                        <linearGradient id="rateGrad2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="rate" name="Rate" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rateGrad2)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Department comparison */}
            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Department Comparison</CardTitle>
                <CardDescription className="text-xs">Present vs Total by department</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {isDepartmentLoading ? (
                  <div className="flex items-center justify-center h-[220px]">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={departmentStats} barSize={14} barGap={4} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="dept" type="category" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={70} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="present" name="Present" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="total" name="Total" fill="hsl(var(--muted-foreground) / 0.3)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Weekly breakdown */}
        {!reportError && (
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Period Breakdown</CardTitle>
              <CardDescription className="text-xs">Daily present, absent and late trends</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {isReportLoading ? (
                <div className="flex items-center justify-center h-[240px]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "12px" }} />
                    <Line type="monotone" dataKey="present" name="Present" stroke="hsl(var(--success))" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="absent" name="Absent" stroke="hsl(var(--danger))" strokeWidth={2} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="late" name="Late" stroke="hsl(var(--warning))" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary table */}
        {!reportError && (
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Department Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {isDepartmentLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        {["Department", "Total Employees", "Present", "Absent", "Late", "Attendance %"].map(h => (
                          <th key={h} className="text-left text-xs font-medium text-muted-foreground py-3 px-3 first:pl-0">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {departmentStats.map(d => {
                        const pct = d.total > 0 ? Math.round((d.present / d.total) * 100) : 0;
                        const absent = d.total - d.present;
                        return (
                          <tr key={d.dept} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-3 first:pl-0 font-medium text-foreground">{d.dept}</td>
                            <td className="py-3 px-3 text-muted-foreground">{d.total}</td>
                            <td className="py-3 px-3 text-success font-medium">{d.present}</td>
                            <td className="py-3 px-3 text-danger font-medium">{absent}</td>
                            <td className="py-3 px-3 text-warning font-medium">0</td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden max-w-[80px]">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${pct}%`,
                                      background: pct >= 80 ? "hsl(var(--success))" : pct >= 50 ? "hsl(var(--warning))" : "hsl(var(--danger))"
                                    }}
                                  />
                                </div>
                                <span className="font-medium text-foreground">{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {departmentStats.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-muted-foreground">
                            No department data available
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Late Report Section */}
        {showLateReport && (
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Employee Late Report</CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportLateReportCsv}
                    disabled={exportLateReportMutation.isPending || !lateReportData}
                    className="gap-1"
                  >
                    {exportLateReportMutation.isPending ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="w-3.5 h-3.5 text-success" />
                    )}
                    Export CSV
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setShowLateReport(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {lateReportError && (
                <div className="flex items-center gap-2 text-danger mb-4">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">Failed to load late report</span>
                </div>
              )}

              {isLateReportLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : lateReportData ? (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <Card className="stat-card">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span className="text-xs text-muted-foreground">Total Employees</span>
                        </div>
                        <p className="text-lg font-semibold text-foreground">{lateReportData.summary.total_employees}</p>
                      </CardContent>
                    </Card>
                    <Card className="stat-card">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="w-4 h-4 text-warning" />
                          <span className="text-xs text-muted-foreground">Employees with Late</span>
                        </div>
                        <p className="text-lg font-semibold text-warning">{lateReportData.summary.employees_with_late}</p>
                      </CardContent>
                    </Card>
                    <Card className="stat-card">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-4 h-4 text-success" />
                          <span className="text-xs text-muted-foreground">Avg Punctuality</span>
                        </div>
                        <p className="text-lg font-semibold text-success">{lateReportData.summary.average_punctuality_rate}%</p>
                      </CardContent>
                    </Card>
                    <Card className="stat-card">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="w-4 h-4 text-danger" />
                          <span className="text-xs text-muted-foreground">Total Late Hours</span>
                        </div>
                        <p className="text-lg font-semibold text-danger">{lateReportData.summary.total_late_hours}h</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Period Info */}
                  <div className="mb-4 text-sm text-muted-foreground">
                    Report Period: {lateReportData.period.start_date} to {lateReportData.period.end_date} ({lateReportData.period.days} days)
                  </div>

                  {/* Employee Late Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3 first:pl-0">Rank</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Employee</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Total Days</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Late Days</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Total Late (min)</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Avg Late (min)</th>
                          <th className="text-left text-xs font-medium text-muted-foreground py-3 px-3">Punctuality %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lateReportData.employees.map((employee, index) => (
                          <tr key={employee.employee_id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-3 first:pl-0 font-medium text-foreground">#{index + 1}</td>
                            <td className="py-3 px-3 font-medium text-foreground">{employee.full_name}</td>
                            <td className="py-3 px-3 text-muted-foreground">{employee.total_days}</td>
                            <td className="py-3 px-3 text-warning font-medium">{employee.late_days}</td>
                            <td className="py-3 px-3 text-danger font-medium">{employee.total_late_minutes}</td>
                            <td className="py-3 px-3 text-muted-foreground">{employee.average_late_minutes}</td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden max-w-[60px]">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${employee.punctuality_rate}%`,
                                      background: employee.punctuality_rate >= 90 ? "hsl(var(--success))" :
                                                employee.punctuality_rate >= 70 ? "hsl(var(--warning))" : "hsl(var(--danger))"
                                    }}
                                  />
                                </div>
                                <span className="font-medium text-foreground text-xs">{employee.punctuality_rate}%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {lateReportData.employees.length === 0 && (
                          <tr>
                            <td colSpan={7} className="text-center py-8 text-muted-foreground">
                              No late records found for the selected period
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}