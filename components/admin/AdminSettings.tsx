// AdminSettings: Shadcn Tabbed Settings for Company, Square Payment Gateway & Admin Security
import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../services/api';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Select,
  Label,
  Badge,
  PageTransition,
} from '../ui/shadcn';
import { CreditCard, Shield, Building2, CheckCircle2, Save, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

type SettingsTab = 'general' | 'square' | 'security';

const AdminSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('square');
  const [settings, setSettings] = useState<Record<string, string>>({
    companyName: 'Syntrix Solutions LLC',
    companyEmail: 'syntrixsolutionsllc@gmail.com',
    companyPhone: '+1 (510) 850-7000',
    currency: 'USD',
    taxRate: '0',
    squareEnvironment: 'sandbox',
    squareApplicationId: '',
    squareLocationId: '',
    squareAccessToken: '',
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [testingSquare, setTestingSquare] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<Record<string, string>>('/settings')
      .then((data) => setSettings((prev) => ({ ...prev, ...data })))
      .catch(() => {});
  }, []);

  const handleTestSquareConnection = async () => {
    setTestingSquare(true);
    setMessage(null);
    try {
      await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      const res = await apiRequest<{
        success: boolean;
        environment: string;
        locationName?: string;
        locationStatus?: string;
        currency?: string;
      }>('/payments/square/verify', { method: 'POST' });
      setMessage({
        type: 'success',
        text: `Square ${res.environment.toUpperCase()} connected! Location: ${res.locationName} (${res.locationStatus}, ${res.currency}).`,
      });
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err?.message || 'Square connection test failed. Check your Sandbox/Production credentials.',
      });
    } finally {
      setTestingSquare(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword.trim() && newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const saved = await apiRequest<Record<string, string>>('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings((prev) => ({ ...prev, ...saved }));
      if (newPassword.trim()) {
        await apiRequest('/auth/change-password', {
          method: 'PUT',
          body: JSON.stringify({ newPassword: newPassword.trim() }),
        });
        setNewPassword('');
        setConfirmPassword('');
      }
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const squareConfigured = Boolean(
    settings.squareApplicationId?.trim() &&
      settings.squareLocationId?.trim() &&
      settings.squareAccessToken?.trim()
  );

  const tabs: { id: SettingsTab; label: string; icon: React.ElementType }[] = [
    { id: 'square', label: 'Square Payments', icon: CreditCard },
    { id: 'general', label: 'Company & Billing', icon: Building2 },
    { id: 'security', label: 'Admin Security', icon: Shield },
  ];

  return (
    <PageTransition className="space-y-6 w-full">
      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 bg-white/85 backdrop-blur-md p-1.5 rounded-2xl border border-white/90 shadow-xs w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer',
              activeTab === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            )}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {message && (
        <div
          className={cn(
            'p-4 rounded-xl text-sm flex items-center gap-2 border',
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          )}
        >
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {activeTab === 'square' && (
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle>Square Payment Gateway</CardTitle>
                <CardDescription>
                  Connect your Square Sandbox or Production credentials for live card checkout & refunds.
                </CardDescription>
              </div>
              <Badge variant={squareConfigured ? 'success' : 'warning'}>
                {squareConfigured
                  ? settings.squareEnvironment === 'production'
                    ? 'Production Connected'
                    : 'Sandbox Connected'
                  : 'Not Configured (Missing Location ID / Keys)'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Environment</Label>
                  <Select
                    value={settings.squareEnvironment || 'sandbox'}
                    onChange={(e) => setSettings({ ...settings, squareEnvironment: e.target.value })}
                  >
                    <option value="sandbox">Sandbox (Testing)</option>
                    <option value="production">Production (Live Payments)</option>
                  </Select>
                </div>
                <div>
                  <Label>Currency</Label>
                  <Select
                    value={settings.currency || 'USD'}
                    onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="AUD">AUD ($)</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Square Application ID</Label>
                <Input
                  value={settings.squareApplicationId || ''}
                  onChange={(e) => setSettings({ ...settings, squareApplicationId: e.target.value })}
                  placeholder="sandbox-sq0idb-..."
                  className="font-mono"
                />
              </div>
              <div>
                <Label>Square Location ID</Label>
                <Input
                  value={settings.squareLocationId || ''}
                  onChange={(e) => setSettings({ ...settings, squareLocationId: e.target.value })}
                  placeholder="LXXXXXXXXXXXX"
                  className="font-mono"
                />
              </div>
              <div>
                <Label>Square Access Token</Label>
                <Input
                  type="password"
                  value={settings.squareAccessToken || ''}
                  onChange={(e) => setSettings({ ...settings, squareAccessToken: e.target.value })}
                  placeholder="EAAAl..."
                  className="font-mono"
                />
              </div>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={testingSquare || !squareConfigured}
                  onClick={handleTestSquareConnection}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>{testingSquare ? 'Verifying with Square...' : 'Test Square Connection'}</span>
                </Button>
                <span className="text-xs text-[#61728b]">
                  Get Sandbox keys from{' '}
                  <a
                    href="https://developer.squareup.com/apps"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2460d9] font-semibold hover:underline"
                  >
                    developer.squareup.com/apps
                  </a>
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'general' && (
          <Card>
            <CardHeader>
              <CardTitle>Company & Billing Configuration</CardTitle>
              <CardDescription>Business details used on invoices, receipts, and checkout tax calculation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Company Name</Label>
                  <Input
                    value={settings.companyName || ''}
                    onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Notification Email</Label>
                  <Input
                    type="email"
                    value={settings.companyEmail || ''}
                    onChange={(e) => setSettings({ ...settings, companyEmail: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Support Phone</Label>
                  <Input
                    value={settings.companyPhone || ''}
                    onChange={(e) => setSettings({ ...settings, companyPhone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Sales Tax Rate (%)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={settings.taxRate || '0'}
                    onChange={(e) => setSettings({ ...settings, taxRate: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'security' && (
          <Card>
            <CardHeader>
              <CardTitle>Admin Password & Security</CardTitle>
              <CardDescription>Update your administrator login password.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-md">
              <div>
                <Label>New Password</Label>
                <Input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>
            </CardContent>
          </Card>
        )}

        <div>
          <Button type="submit" variant="destructive" disabled={saving}>
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </Button>
        </div>
      </form>
    </PageTransition>
  );
};

export default AdminSettings;
