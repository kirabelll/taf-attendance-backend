import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useRealTimeAttendance, useAttendanceByDate, useToday } from "@/hooks/useAttendanceData";
import { LogIn, LogOut, RefreshCw, Wifi, Clock, Loader2, AlertCircle, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function AttendanceMonitor() {
  const today = useToday();
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Fetch real-time data with auto-refresh
  const {
    data: realTimeData,
    isLoading: isRealTimeLoading,
    error: realTimeError,
    refetch: refetchRealTime
  } = useRealTimeAttendance(5000); // Refresh every 5 seconds

  // Fetch today's attendance data
  const {
    data: todayData,
    isLoading: isTodayLoading,
    error: todayError,
    refetch: refetchToday
  } = useAttendanceByDate({ date: today });

  useEffect(() => {
    const interval = setInterval(() => {
      setLastRefresh(new Date());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const manualRefresh = () => {
    refetchRealTime();
    refetchToday();
    setLastRefresh(new Date());
  };

  // Loading state
  if (isRealTimeLoading || isTodayLoading) {
    return (
      <AppLayout>
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Attendance Monitor</h1>
              <p className="text-sm text-muted-foreground mt-1">Real-time attendance tracking and live feed</p>
            </div>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <Card className="stat-card">
              <CardContent className="p-5">
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                      <Skeleton className="w-9 h-9 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                      <Skeleton className="w-24 h-6 rounded-full" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card className="stat-card">
              <CardContent className="p-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="w-8 h-8 rounded-lg" />
                  </div>
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Error state
  if (realTimeError || todayError) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="w-6 h-6" />
            <span>Error loading attendance data. Please check your backend connection.</span>
          </div>
        </div>
      </AppLayout>
    );
  }

  const stats = todayData?.statistics;
  const recentActivity = realTimeData?.attendance?.slice(0, 20) || [];
  const todayAttendance = todayData?.attendance || [];

  // Calculate stats for header cards
  const checkedIn = todayAttendance.filter(r => r.clock_in).length;
  const checkedOut = todayAttendance.filter(r => r.clock_out).length;
  const stillWorking = todayAttendance.filter(r => r.clock_in && !r.clock_out).length;
  const absent = stats?.absent || 0;

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance Monitor</h1>
            <p className="text-sm text-muted-foreground mt-1">Real-time attendance tracking and live feed</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Activity className="w-3 h-3 text-success" />
              <span className="text-success font-medium">Live</span>
            </Badge>
            <Button variant="outline" size="sm" onClick={manualRefresh} className="gap-1">
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Header stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Checked In", value: checkedIn, color: "text-success", bg: "bg-success-subtle", icon: LogIn },
            { label: "Checked Out", value: checkedOut, color: "text-primary", bg: "bg-primary-subtle", icon: LogOut },
            { label: "Still Working", value: stillWorking, color: "text-warning", bg: "bg-warning-subtle", icon: Clock },
            { label: "Absent", value: absent, color: "text-danger", bg: "bg-danger-subtle", icon: AlertCircle },
          ].map(s => (
            <Card key={s.label} className="stat-card text-center">
              <CardContent className="p-5">
                <div className={`p-2 rounded-xl ${s.bg} w-fit mx-auto mb-3`}>
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Live feed */}
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Live Attendance Feed</CardTitle>
                  <CardDescription className="text-xs flex items-center gap-1">
                    <span className="pulse-dot online" />
                    <span className="text-success font-medium">Live</span>
                    <Clock className="w-3 h-3" />
                    Last updated: {lastRefresh.toLocaleTimeString()}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={manualRefresh}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {recentActivity.map((item, i) => {
                  const isCheckIn = item.clock_in && !item.clock_out;
                  const isCheckOut = item.clock_in && item.clock_out;
                  const type = isCheckOut ? 'checkout' : 'checkin';
                  const time = isCheckOut ? item.clock_out : item.clock_in;

                  return (
                    <div
                      key={`${item.employee_id}-${i}`}
                      className={`flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-muted/20 ${i === 0 ? "animate-fade-up" : ""}`}
                    >
                      <div className="w-9 h-9 rounded-full bg-primary-subtle flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0">
                        {item.full_name.split(" ").map(n => n?.[0] || '').join("").slice(0, 2) || '??'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.full_name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Wifi className="w-3 h-3" /> {item.device_id}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <Badge variant="outline" className={
                          type === "checkin"
                            ? "border-success text-success bg-success-subtle"
                            : "border-primary text-primary bg-primary-subtle"
                        }>
                          {type === "checkin" ? <LogIn className="w-3 h-3 mr-1" /> : <LogOut className="w-3 h-3 mr-1" />}
                          {type === "checkin" ? "Check In" : "Check Out"}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">{time || "—"}</p>
                      </div>
                    </div>
                  );
                })}
                {recentActivity.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No recent activity</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Today's full attendance */}
          <Card className="stat-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Today's Attendance Log</CardTitle>
              <CardDescription className="text-xs">All employee check-in/out times</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      {["Employee", "Check In", "Check Out", "Hours", "Status", "Device"].map(h => (
                        <th key={h} className="text-left text-xs font-medium text-muted-foreground py-3 px-2 first:pl-0">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {todayAttendance.slice(0, 15).map((r, index) => (
                      <tr key={`${r.employee_id}-${index}`} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-2 first:pl-0">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-primary-subtle flex items-center justify-center text-primary text-[10px] font-semibold flex-shrink-0">
                              {r.full_name.split(" ").map(n => n?.[0] || '').join("").slice(0, 2) || '??'}
                            </div>
                            <span className="text-xs font-medium text-foreground truncate max-w-[100px]">{r.full_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 font-mono text-xs text-foreground">{r.clock_in ?? "—"}</td>
                        <td className="py-3 px-2 font-mono text-xs text-foreground">{r.clock_out ?? "—"}</td>
                        <td className="py-3 px-2 font-mono text-xs text-foreground">
                          {r.working_hours ? `${r.working_hours}h` : "—"}
                        </td>
                        <td className="py-3 px-2">
                          <Badge variant="outline" className={
                            r.status === "On Time" ? "border-success text-success bg-success-subtle" :
                            r.status === "Absent" ? "border-danger text-danger bg-danger-subtle" : "border-warning text-warning bg-warning-subtle"
                          }>
                            {r.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-2 text-xs text-muted-foreground">{r.device_id}</td>
                      </tr>
                    ))}
                    {todayAttendance.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-muted-foreground">
                          No attendance records for today
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}