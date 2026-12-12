import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Download, Fingerprint, LoaderCircle, Search, Server, Users, Filter } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiService } from "@/lib/api";

type Punch = {
  transaction_id: string;
  employee_id: string;
  employee_name: string;
  device_id: string;
  punch_time: string;
  punch_type: string;
  raw_punch_state: string;
};

function localDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function exportPunches(punches: Punch[], date: string) {
  const columns = ["Punch Time", "Employee Name", "Employee ID", "Punch Type", "Device ID", "Raw State", "Transaction ID"];
  const rows = punches.map((punch) => [
    new Date(punch.punch_time).toLocaleString(), punch.employee_name, punch.employee_id,
    punch.punch_type, punch.device_id, punch.raw_punch_state, punch.transaction_id,
  ]);
  const quote = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [columns, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `daily-punches-${date}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function DailyPunches() {
  const [date, setDate] = useState(localDateString);
  const [search, setSearch] = useState("");
  const [deviceFilter, setDeviceFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["daily-punches", date],
    queryFn: () => apiService.getDailyPunches(date),
  });

  const punches: Punch[] = data?.punches || [];
  const filteredPunches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...punches]
      .filter((punch) => !query || [punch.employee_name, punch.employee_id, punch.device_id, punch.punch_type]
        .some((value) => value?.toLowerCase().includes(query)))
      .filter((punch) => deviceFilter === "All" || punch.device_id === deviceFilter)
      .filter((punch) => typeFilter === "All" || punch.punch_type === typeFilter)
      .sort((a, b) => b.punch_time.localeCompare(a.punch_time));
  }, [punches, search, deviceFilter, typeFilter]);
  const devices = Array.from(new Set(punches.map((punch) => punch.device_id).filter(Boolean))).sort();
  const punchTypes = Array.from(new Set(punches.map((punch) => punch.punch_type).filter(Boolean))).sort();
  const employeeCount = new Set(filteredPunches.map((punch) => punch.employee_id).filter(Boolean)).size;
  const deviceCount = new Set(filteredPunches.map((punch) => punch.device_id).filter(Boolean)).size;

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Daily Punches</h1>
            <p className="text-sm text-muted-foreground mt-1">Every raw attendance punch received from BioTime devices.</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="stat-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Filters</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex flex-col gap-1.5 flex-1 min-w-[180px]">
                <Label className="text-xs text-muted-foreground flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" /> Punch Date
                </Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="h-10"
                />
              </div>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search employee, device..."
                  className="h-10 pl-9"
                />
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[160px]">
                <Label className="text-xs text-muted-foreground">Device</Label>
                <Select value={deviceFilter} onValueChange={setDeviceFilter}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="All devices" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All devices</SelectItem>
                    {devices.map((device) => <SelectItem key={device} value={device}>{device}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5 flex-1 min-w-[160px]">
                <Label className="text-xs text-muted-foreground">Punch Type</Label>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="All punch types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All punch types</SelectItem>
                    {punchTypes.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" onClick={() => exportPunches(filteredPunches, date)} disabled={!filteredPunches.length} className="h-10 gap-2">
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="stat-card">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary-subtle">
                <Fingerprint className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total punches</p>
                <p className="text-xl font-bold text-foreground">{filteredPunches.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-success-subtle">
                <Users className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Employees</p>
                <p className="text-xl font-bold text-foreground">{employeeCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="stat-card">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-info-subtle">
                <Server className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Devices</p>
                <p className="text-xl font-bold text-foreground">{deviceCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Punch Table */}
        <Card className="stat-card overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-sm font-semibold">Punch Log</CardTitle>
                <CardDescription className="text-xs">{date} · {filteredPunches.length} punches</CardDescription>
              </div>
              <p className="text-xs text-muted-foreground">Filtered by employee, device, and punch type</p>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>{["Time", "Employee", "Employee ID", "Punch type", "Device", "Raw state"].map((heading) => <th key={heading} className="px-5 py-3 font-medium first:pl-0">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading && <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground"><LoaderCircle className="mx-auto mb-2 w-5 h-5 animate-spin" />Loading device punches&hellip;</td></tr>}
                  {isError && <tr><td colSpan={6} className="px-5 py-12 text-center text-destructive">{error instanceof Error ? error.message : "Could not load punches from BioTime."}</td></tr>}
                  {!isLoading && !isError && filteredPunches.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No device punches found for this date.</td></tr>}
                  {!isLoading && !isError && filteredPunches.map((punch, index) => (
                    <tr key={punch.transaction_id || `${punch.employee_id}-${punch.punch_time}-${index}`} className="hover:bg-muted/20">
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-foreground">{new Date(punch.punch_time).toLocaleTimeString()}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{punch.employee_name || "Unknown employee"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{punch.employee_id || "—"}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="bg-primary-subtle text-primary">
                          {punch.punch_type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">{punch.device_id || "Unknown"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{punch.raw_punch_state || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}