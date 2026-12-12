import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useDailyAttendanceSummary, useRealTimeAttendance, useEmployees, useToday } from "@/hooks/useAttendanceData";
import {
  Users, UserCheck, UserX, Clock, TrendingUp, TrendingDown, ChevronRight, AlertCircle, Loader2,
  ArrowUpRight, ArrowDownRight, Calendar, Building2, Activity
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell
} from "recharts";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

const PIE_COLORS = ["hsl(var(--success))", "hsl(var(--danger))", "hsl(var(--warning))"];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-lg px-4 py-3 shadow-elevated text-sm">
        <p className="font-semibold text-foreground mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
            <span className="text-muted-foreground capitalize">{p.name}:</span>
            <span className="font-medium text-foreground">{p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// Mock weekly trend data (you can replace this with real API data later)
const weeklyTrend = [
  { day: "Mon", present: 9, absent: 2, late: 1 },
  { day: "Tue", present: 10, absent: 1, late: 1 },
  { day: "Wed", present: 8, absent: 3, late: 1 },
  { day: "Thu", present: 11, absent: 0, late: 1 },
  { day: "Fri", present: 7, absent: 2, late: 3 },
  { day: "Sat", present: 4, absent: 7, late: 1 },
  { day: "Sun", present: 2, absent: 9, late: 1 },
];

export default function Dashboard() {
  const today = useToday();

  // Fetch real-time data
  const {
    data: dailySummary,
    isLoading: isDailySummaryLoading,
    error: dailySummaryError
  } = useDailyAttendanceSummary(today);

  const {
    data: realTimeData,
    isLoading: isRealTimeLoading,
    error: realTimeError
  } = useRealTimeAttendance();

  // Fetch employees for department data
  const {
    data: employeesData,
    isLoading: isEmployeesLoading,
    error: employeesError
  } = useEmployees();

  // Helper function to get department name
  const getDepartmentName = (department: any): string => {
    if (typeof department === 'string') {
      return department;
    } else if (department && typeof department === 'object' && 'dept_name' in department) {
      return department.dept_name;
    }
    return 'Unknown';
  };

  // Loading state
  if (isDailySummaryLoading || isRealTimeLoading || isEmployeesLoading) {
    return (
      <AppLayout>
        <div className="space-y-6 animate-fade-in">
          {/* Stats skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="stat-card">
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-1/4 mb-2" />
                  <Skeleton className="h-8 w-1/2" />
                  <Skeleton className="h-3 w-1/3 mt-3" />
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Charts skeleton */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <Card className="xl:col-span-2 stat-card">
              <CardContent className="p-5">
                <Skeleton className="h-4 w-1/3 mb-1" />
                <Skeleton className="h-3 w-1/4 mb-4" />
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
            <Card className="stat-card">
              <CardContent className="p-5">
                <Skeleton className="h-4 w-1/3 mb-1" />
                <Skeleton className="h-3 w-1/4 mb-4" />
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Error state
  if (dailySummaryError || realTimeError || employeesError) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="w-6 h-6" />
            <span>Error loading dashboard data. Please check your backend connection.</span>
          </div>
        </div>
      </AppLayout>
    );
  }

  const summary = dailySummary?.summary;
  const recentAttendance = realTimeData?.attendance?.slice(0, 6) || [];
  const employees = employeesData?.employees || [];

  // Calculate real department stats from employee and attendance data
  const calculateDepartmentStats = () => {
    if (!employees.length || !dailySummary?.breakdown) return [];

    // Group employees by department
    const departmentGroups: Record<string, { total: number; present: number }> = {};

    employees.forEach(emp => {
      const deptName = getDepartmentName(emp.department);
      if (!departmentGroups[deptName]) {
        departmentGroups[deptName] = { total: 0, present: 0 };
      }
      departmentGroups[deptName].total++;
    });

    // Count present employees by department
    const presentEmployees = [
      ...(dailySummary.breakdown.on_time_employees || []),
      ...(dailySummary.breakdown.late_employees || [])
    ];

    presentEmployees.forEach(attendanceRecord => {
      const employee = employees.find(emp => emp.employee_id === attendanceRecord.employee_id);
      if (employee) {
        const deptName = getDepartmentName(employee.department);
        if (departmentGroups[deptName]) {
          departmentGroups[deptName].present++;
        }
      }
    });

    // Convert to array and sort by total employees (largest departments first)
    return Object.entries(departmentGroups)
      .map(([dept, stats]) => ({
        dept,
        present: stats.present,
        total: stats.total
      }))
      .filter(dept => dept.total > 0)
      .sort((a, b) => b.total - a.total);
  };

  const departmentStats = calculateDepartmentStats();

  const statsData = summary ? [
    {
      label: "Total Employees",
      value: summary.total_employees,
      icon: Users,
      color: "bg-primary-subtle text-primary",
      trend: "+2 this month",
      trendIcon: ArrowUpRight,
      positive: true,
      description: "Active employees in system"
    },
    {
      label: "Present Today",
      value: summary.present,
      icon: UserCheck,
      color: "bg-success-subtle text-success",
      trend: `${summary.attendance_rate?.toFixed(1)}% attendance rate`,
      trendIcon: ArrowUpRight,
      positive: true,
      description: "Checked in on time"
    },
    {
      label: "Absent Today",
      value: summary.absent,
      icon: UserX,
      color: "bg-danger-subtle text-danger",
      trend: `${((summary.absent / summary.total_employees) * 100).toFixed(1)}% absent`,
      trendIcon: ArrowDownRight,
      positive: false,
      description: "Not checked in yet"
    },
    {
      label: "Late Arrivals",
      value: summary.late,
      icon: Clock,
      color: "bg-warning-subtle text-warning",
      trend: `${summary.total_late_minutes} total minutes`,
      trendIcon: ArrowDownRight,
      positive: false,
      description: "Checked in after grace period"
    },
  ] : [];

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Overview of today's attendance and key metrics
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Calendar className="w-3 h-3" />
              {today}
            </Badge>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statsData.map(stat => (
            <Card key={stat.label} className="stat-card relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300" />
              <CardContent className="p-5 relative">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-muted-foreground truncate">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{stat.description}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color} flex-shrink-0`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-4 pt-3 border-t border-border">
                  {stat.positive
                    ? <stat.trendIcon className="w-3.5 h-3.5 text-success" />
                    : <stat.trendIcon className="w-3.5 h-3.5 text-danger" />}
                  <span className="text-xs text-muted-foreground">{stat.trend}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Weekly Attendance Trend */}
          <Card className="xl:col-span-2 stat-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Weekly Attendance Trend</CardTitle>
                  <CardDescription className="text-xs">Present, Absent & Late breakdown</CardDescription>
                </div>
                <Link to="/reports" className="text-xs text-primary hover:underline flex items-center gap-1">
                  View Reports <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={weeklyTrend} barSize={14} barGap={3} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, 'dataMax + 2']}
                  />
                  <YAxis
                    dataKey="day"
                    type="category"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    width={50}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} layout="horizontal" align="center" verticalAlign="top" />
                  <Bar dataKey="present" name="Present" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="absent" name="Absent" fill="hsl(var(--danger))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="late" name="Late" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Today's Summary Pie Chart */}
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Today's Summary</CardTitle>
              <CardDescription className="text-xs">Attendance distribution</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {summary && (
                <>
                  <div className="flex justify-center mb-4">
                    <PieChart width={200} height={180}>
                      <Pie
                        data={[
                          { name: "Present", value: summary.on_time },
                          { name: "Absent", value: summary.absent },
                          { name: "Late", value: summary.late },
                        ]}
                        cx={100} cy={85} innerRadius={55} outerRadius={80}
                        paddingAngle={3} dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {PIE_COLORS.map((color, i) => <Cell key={i} fill={color} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: "On Time", value: summary.on_time, color: "bg-success" },
                      { label: "Absent", value: summary.absent, color: "bg-danger" },
                      { label: "Late", value: summary.late, color: "bg-warning" },
                    ].map(item => (
                      <div key={item.label} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                          <span className="text-sm text-muted-foreground">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{item.value}</span>
                          <span className="text-xs text-muted-foreground">
                            ({Math.round((item.value / summary.total_employees) * 100)}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Department Stats + Attendance Rate */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Department Breakdown */}
          <Card className="xl:col-span-2 stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Department Attendance</CardTitle>
              <CardDescription className="text-xs">Today's attendance by department</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {departmentStats.length > 0 ? departmentStats.map(d => {
                  const pct = d.total > 0 ? Math.round((d.present / d.total) * 100) : 0;
                  return (
                    <div key={d.dept} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary-subtle flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-sm text-foreground font-medium truncate flex-1">{d.dept}</span>
                      <div className="flex-1 max-w-xs bg-muted rounded-full h-2.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 bg-green-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-foreground w-24 text-right flex-shrink-0">
                        <span className="text-green-600 font-semibold">{d.present}</span>
                        <span className="text-muted-foreground">/{d.total}</span>
                        <span className="text-muted-foreground text-xs ml-1">({pct}%)</span>
                      </span>
                    </div>
                  );
                }) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Building2 className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p className="text-sm">No department data available</p>
                    <p className="text-xs mt-1">Employee department information may not be configured</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Attendance Rate Area Chart */}
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Attendance Rate</CardTitle>
              <CardDescription className="text-xs">Last 7 days trend</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={weeklyTrend.map(w => ({ ...w, rate: Math.round((w.present / 12) * 100) }))}>
                  <defs>
                    <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone" dataKey="rate" name="Rate"
                    stroke="hsl(var(--primary))" strokeWidth={2}
                    fill="url(#rateGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent Attendance Table */}
        <Card className="stat-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Recent Attendance</CardTitle>
                <CardDescription className="text-xs">Today's check-in overview</CardDescription>
              </div>
              <Link to="/employees" className="text-xs text-primary hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-x-auto -mx-1">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {["Employee", "Department", "Check In", "Check Out", "Status", "Hours"].map(h => (
                      <th key={h} className="text-left text-xs font-medium text-muted-foreground py-3 px-2 first:pl-0">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.map((r, index) => {
                    // Find employee to get department info
                    const employee = employees.find(emp => emp.employee_id === r.employee_id);
                    const department = employee ? getDepartmentName(employee.department) : 'Unknown';

                    return (
                      <tr key={`${r.employee_id}-${index}`} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-2 first:pl-0">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary-subtle flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0">
                              {r.full_name.split(" ").map(n => n?.[0] || '').join("").slice(0, 2) || '??'}
                            </div>
                            <span className="font-medium text-foreground truncate max-w-[140px]">{r.full_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground">
                          <span className="text-sm">{department}</span>
                        </td>
                        <td className="py-3 px-2 font-mono text-sm text-foreground">{r.clock_in ?? "—"}</td>
                        <td className="py-3 px-2 font-mono text-sm text-foreground">{r.clock_out ?? "—"}</td>
                        <td className="py-3 px-2">
                          <Badge variant="outline" className={
                            r.status === "On Time" ? "border-success text-success bg-success-subtle" :
                            r.status === "Absent" ? "border-danger text-danger bg-danger-subtle" : "border-warning text-warning bg-warning-subtle"
                          }>
                            <Activity className="w-3 h-3 mr-1" />
                            {r.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-2 font-mono text-sm text-muted-foreground">
                          {r.working_hours ? `${r.working_hours}h` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                  {recentAttendance.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-muted-foreground">
                        <Activity className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                        <p className="text-sm">No recent attendance data available</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}