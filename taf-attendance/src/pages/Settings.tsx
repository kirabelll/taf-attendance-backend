import AppLayout from "@/components/AppLayout";
import { useTheme } from "@/hooks/useTheme";
import { useConnectionTest, useRefreshEmployeeCache } from "@/hooks/useAttendanceData";
import {
  Sun, Moon, Bell, Lock, Globe, Database,
  Server, Shield, Save, User, Mail, Phone, CheckCircle, AlertCircle, Loader2,
  Building2, Key, HardDrive, Wifi, Palette, Languages, Globe as GlobeIcon
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

function SettingSection({ title, description, icon: Icon, children }: { title: string; description?: string; icon: any; children: React.ReactNode }) {
  return (
    <Card className="stat-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary-subtle">
            <Icon className="w-4 h-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            {description && <CardDescription className="text-xs">{description}</CardDescription>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function ToggleRow({ label, desc, defaultOn, onChange }: { label: string; desc: string; defaultOn?: boolean; onChange?: (value: boolean) => void }) {
  const [on, setOn] = useState(defaultOn ?? false);
  const handleToggle = () => {
    const newValue = !on;
    setOn(newValue);
    onChange?.(newValue);
  };
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
      </div>
      <Switch checked={on} onCheckedChange={handleToggle} />
    </div>
  );
}

function FormField({ label, description, icon: Icon, children, className = "" }: { label: string; description?: string; icon?: any; children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs text-muted-foreground flex items-center gap-1">
        {Icon && <Icon className="w-3.5 h-3.5" />}
        {label}
      </Label>
      <div className="relative">{children}</div>
      {description && <p className="text-[10px] text-muted-foreground">{description}</p>}
    </div>
  );
}

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [saved, setSaved] = useState(false);
  const [apiUrl, setApiUrl] = useState("http://localhost:8000/api");
  const [checkInTime, setCheckInTime] = useState("09:00");
  const [gracePeriod, setGracePeriod] = useState("15");
  const [pollingInterval, setPollingInterval] = useState("30");
  const [requestTimeout, setRequestTimeout] = useState("10");
  const [language, setLanguage] = useState("en");

  // Backend connection test
  const { data: connectionData, isLoading: isConnectionLoading, error: connectionError } = useConnectionTest();

  // Employee cache refresh
  const refreshCacheMutation = useRefreshEmployeeCache();

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleRefreshCache = () => {
    refreshCacheMutation.mutate();
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-5xl">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage your preferences and system configuration</p>
          </div>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList className="bg-muted rounded-lg p-1 w-full sm:w-auto">
            <TabsTrigger value="general" className="px-4 py-2 text-sm">General</TabsTrigger>
            <TabsTrigger value="attendance" className="px-4 py-2 text-sm">Attendance</TabsTrigger>
            <TabsTrigger value="api" className="px-4 py-2 text-sm">API & Backend</TabsTrigger>
            <TabsTrigger value="notifications" className="px-4 py-2 text-sm">Notifications</TabsTrigger>
            <TabsTrigger value="security" className="px-4 py-2 text-sm">Security</TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value="general" className="space-y-4 animate-fade-in">
            <SettingSection title="Profile" description="Manage your account profile and preferences" icon={User}>
              <div className="flex items-center gap-4 pb-4 border-b border-border">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-xl font-bold bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
                    HR
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-foreground">HR Administrator</p>
                  <p className="text-xs text-muted-foreground">Super Admin</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                <FormField label="Full Name" icon={User}>
                  <Input defaultValue="HR Administrator" className="h-9" />
                </FormField>
                <FormField label="Email" icon={Mail}>
                  <Input defaultValue="admin@company.com" type="email" className="h-9" />
                </FormField>
                <FormField label="Phone" icon={Phone}>
                  <Input defaultValue="+1 (555) 000-0000" className="h-9" />
                </FormField>
              </div>
            </SettingSection>

            <SettingSection title="Appearance" description="Customize how the application looks" icon={Palette}>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-foreground mb-3">Theme</p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={theme === "light" ? "default" : "outline"}
                      onClick={() => theme !== "light" && toggleTheme()}
                      className="flex items-center gap-2"
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>Light</span>
                    </Button>
                    <Button
                      variant={theme === "dark" ? "default" : "outline"}
                      onClick={() => theme !== "dark" && toggleTheme()}
                      className="flex items-center gap-2"
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dark</span>
                    </Button>
                    <Button
                      variant={theme === "system" ? "default" : "outline"}
                      onClick={() => theme !== "system" && toggleTheme()}
                      className="flex items-center gap-2"
                    >
                      <GlobeIcon className="w-3.5 h-3.5" />
                      <span>System</span>
                    </Button>
                  </div>
                </div>
                <FormField label="Language" icon={Languages}>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="h-9 w-full sm:w-[200px]">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English (US)</SelectItem>
                      <SelectItem value="ar">Arabic</SelectItem>
                      <SelectItem value="fr">French</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
            </SettingSection>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-4 animate-fade-in">
            <SettingSection title="Attendance Rules" description="Configure attendance tracking parameters" icon={Database}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Standard Check-in Time" icon={Clock}>
                  <Input
                    type="time"
                    value={checkInTime}
                    onChange={e => setCheckInTime(e.target.value)}
                    className="h-9"
                  />
                </FormField>
                <FormField label="Grace Period (minutes)" icon={Clock}>
                  <Input
                    type="number"
                    value={gracePeriod}
                    onChange={e => setGracePeriod(e.target.value)}
                    className="h-9"
                    min="0"
                    max="60"
                  />
                </FormField>
              </div>
              <Separator className="my-4" />
              <ToggleRow
                label="Auto Mark Absent"
                desc="Automatically mark employees absent if not checked in by cutoff"
                defaultOn={true}
              />
              <ToggleRow
                label="Allow Manual Override"
                desc="Allow HR to manually adjust attendance records"
                defaultOn={true}
              />
              <ToggleRow
                label="Overtime Tracking"
                desc="Track and flag overtime hours automatically"
              />
              <ToggleRow
                label="Weekend Tracking"
                desc="Track attendance on weekends and holidays"
              />
            </SettingSection>

            <SettingSection title="Device Settings" description="Configure attendance device behavior" icon={HardDrive}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Sync Interval (seconds)" icon={Wifi}>
                  <Input
                    type="number"
                    defaultValue="300"
                    className="h-9"
                    min="60"
                    max="3600"
                  />
                </FormField>
                <FormField label="Offline Threshold (minutes)" icon={AlertCircle}>
                  <Input
                    type="number"
                    defaultValue="5"
                    className="h-9"
                    min="1"
                    max="60"
                  />
                </FormField>
              </div>
            </SettingSection>
          </TabsContent>

          {/* API Tab */}
          <TabsContent value="api" className="space-y-4 animate-fade-in">
            <SettingSection title="API Configuration" description="Configure connection to the Django backend API" icon={Server}>
              <FormField label="Django API Base URL" icon={GlobeIcon} description="The base URL for the Django REST API">
                <Input
                  value={apiUrl}
                  onChange={e => setApiUrl(e.target.value)}
                  className="h-9 font-mono text-sm"
                  placeholder="http://localhost:8000/api"
                />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <FormField label="Polling Interval (seconds)" icon={Wifi} description="How often to fetch real-time data">
                  <Input
                    type="number"
                    value={pollingInterval}
                    onChange={e => setPollingInterval(e.target.value)}
                    className="h-9"
                    min="10"
                    max="300"
                  />
                </FormField>
                <FormField label="Request Timeout (seconds)" icon={HardDrive} description="Maximum time to wait for API response">
                  <Input
                    type="number"
                    value={requestTimeout}
                    onChange={e => setRequestTimeout(e.target.value)}
                    className="h-9"
                    min="5"
                    max="60"
                  />
                </FormField>
              </div>
            </SettingSection>

            <SettingSection title="Connection Status" description="Monitor backend connectivity" icon={Wifi}>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center">
                    {isConnectionLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    ) : connectionError || !connectionData?.success ? (
                      <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center">
                        <AlertCircle className="w-5 h-5 text-danger" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-success" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {isConnectionLoading ? "Testing connection..." :
                       connectionError || !connectionData?.success ? "Connection Failed" : "Connected to Django API"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {connectionData?.server || "Backend server status"}
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleRefreshCache}
                  disabled={refreshCacheMutation.isPending}
                  variant="outline"
                  size="sm"
                  className="gap-1"
                >
                  {refreshCacheMutation.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : null}
                  Refresh Employee Cache
                </Button>
              </div>

              {refreshCacheMutation.isSuccess && (
                <div className="mt-3 flex items-center gap-2 text-sm text-success bg-success-subtle border border-success p-3 rounded-lg">
                  <CheckCircle className="w-4 h-4" />
                  Employee cache refreshed successfully
                </div>
              )}

              {refreshCacheMutation.isError && (
                <div className="mt-3 flex items-center gap-2 text-sm text-danger bg-danger-subtle border border-danger p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4" />
                  Failed to refresh employee cache
                </div>
              )}
            </SettingSection>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4 animate-fade-in">
            <SettingSection title="Alert Preferences" description="Configure which notifications you receive" icon={Bell}>
              <div className="space-y-0">
                <ToggleRow
                  label="Device Offline Alerts"
                  desc="Get notified when an attendance device goes offline"
                  defaultOn={true}
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Late Arrival Alerts"
                  desc="Send alerts when employees arrive late"
                  defaultOn={true}
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Absence Alerts"
                  desc="Notify when employees are marked absent"
                  defaultOn={true}
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Daily Summary Email"
                  desc="Receive a daily attendance summary via email"
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="System Error Alerts"
                  desc="Alerts for sync failures and system errors"
                  defaultOn={true}
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Weekly Reports"
                  desc="Receive weekly attendance reports via email"
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="New Employee Notifications"
                  desc="Notify when new employees are added to the system"
                />
              </div>
            </SettingSection>

            <SettingSection title="Notification Channels" description="Choose how you want to receive notifications" icon={Mail}>
              <div className="space-y-0">
                <ToggleRow
                  label="In-App Notifications"
                  desc="Show notifications in the application bell icon"
                  defaultOn={true}
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Email Notifications"
                  desc="Send notifications via email"
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="Push Notifications"
                  desc="Send browser push notifications (requires permission)"
                />
                <Separator className="mx-0" />
                <ToggleRow
                  label="SMS Alerts"
                  desc="Send critical alerts via SMS (requires integration)"
                />
              </div>
            </SettingSection>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4 animate-fade-in">
            <SettingSection title="Authentication" description="Manage your login security settings" icon={Shield}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Current Password" icon={Lock}>
                  <Input type="password" placeholder="••••••••" className="h-9" />
                </FormField>
                <FormField label="New Password" icon={Lock}>
                  <Input type="password" placeholder="••••••••" className="h-9" />
                </FormField>
                <FormField label="Confirm New Password" icon={Lock}>
                  <Input type="password" placeholder="••••••••" className="h-9" />
                </FormField>
              </div>
              <Separator className="my-4" />
              <ToggleRow
                label="Two-Factor Authentication"
                desc="Enable 2FA for extra account security"
              />
              <ToggleRow
                label="Session Timeout"
                desc="Auto-logout after 30 minutes of inactivity"
                defaultOn={true}
              />
            </SettingSection>

            <SettingSection title="Access Control" description="Manage API keys and integrations" icon={Key}>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-subtle flex items-center justify-center">
                      <Key className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">API Access Key</p>
                      <p className="text-xs text-muted-foreground">Used for external integrations</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">Generate New Key</Button>
                </div>
                <p className="text-xs text-muted-foreground">Keep your API keys secure. They provide access to your attendance data.</p>
              </div>
            </SettingSection>

            <SettingSection title="Audit Log" description="Track important system changes" icon={Building2}>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Audit logging is managed at the system level. Contact your system administrator for access to audit logs.</p>
                <Button variant="outline" size="sm" className="w-full sm:w-auto">
                  View Audit Logs
                </Button>
              </div>
            </SettingSection>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <Button onClick={handleSave} className="bg-primary text-primary-foreground shadow-primary hover:opacity-90 transition-opacity gap-2">
            <Save className="w-4 h-4" />
            Save Changes
          </Button>
          {saved && (
            <Badge variant="outline" className="border-success text-success bg-success-subtle gap-1">
              <CheckCircle className="w-3 h-3" />
              Settings saved successfully
            </Badge>
          )}
        </div>
      </div>
    </AppLayout>
  );
}