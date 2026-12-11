import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Globe, Image as ImageIcon, Lock, RefreshCw, Shield, Users, X } from 'lucide-react';
import { getApiUrl } from '../lib/runtimeUrls';

interface OwnerDashboardModalProps {
  onClose: () => void;
}

interface OwnerStatsResponse {
  counters: {
    totalLogins: number;
    totalMessagesObserved: number;
    totalUploads: number;
    totalServersCreated: number;
    onlineNow: number;
    knownUsersCount: number;
  };
  onlineSessions: {
    uid: string;
    username: string;
    displayName: string;
    email: string;
    region: string;
    status: string;
    currentServerName: string;
    currentChannelName: string;
    connectedAt: string;
  }[];
  loginHistory: {
    id: string;
    uid: string;
    username: string;
    displayName: string;
    email: string;
    region: string;
    method: string;
    timestamp: string;
  }[];
  recentEvents: {
    id: string;
    kind: string;
    actor: string;
    detail: string;
    timestamp: string;
  }[];
}

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({ onClose }) => {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [token, setToken] = useState<string>('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<OwnerStatsResponse | null>(null);

  useEffect(() => {
    fetch(getApiUrl('/api/owner/status'))
      .then((r) => r.json())
      .then((data: { configured: boolean }) => setConfigured(data.configured))
      .catch(() => setConfigured(true));
  }, []);

  const loadStats = useCallback(async (authToken: string) => {
    setLoading(true);
    setError('');
    try {
      const resp = await fetch(getApiUrl('/api/owner/stats'), {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!resp.ok) {
        if (resp.status === 401) {
          setToken('');
          setStats(null);
        }
        throw new Error('Failed to load Owner Console telemetry');
      }
      const data = (await resp.json()) as OwnerStatsResponse;
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch owner stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    void loadStats(token);
  }, [token, loadStats]);

  const [isResetting, setIsResetting] = useState(false);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Owner password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch(getApiUrl('/api/owner/bootstrap'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Setup failed');
      }
      setConfigured(true);
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Owner password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch(getApiUrl('/api/owner/reset'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Password reset failed');
      }
      setConfigured(true);
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setIsResetting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const resp = await fetch(getApiUrl('/api/owner/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        throw new Error(data.error || 'Incorrect owner password');
      }
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-5xl max-h-[92dvh] sm:max-h-[90vh] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold font-display truncate">Owner Operations Console</h2>
              <p className="text-xs text-[var(--text-secondary)] truncate hidden sm:block">
                Password-protected live telemetry of active users and server activity.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {token && (
              <button
                type="button"
                onClick={() => loadStats(token)}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!token ? (
            <div className="max-w-md mx-auto py-8 space-y-5">
              {configured === false || isResetting ? (
                <form onSubmit={isResetting ? handleReset : handleBootstrap} className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Lock className="w-4 h-4" />
                    <h3 className="text-base font-semibold font-display">{isResetting ? 'Reset Owner Password' : 'Claim Owner Console Password'}</h3>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {isResetting ? 'Enter a new password for the Owner Console.' : 'No owner password is set yet. Create your private owner password below.'}
                  </p>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="New owner password (min 6 chars)"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm owner password"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                  {error && <p className="text-xs text-rose-400">{error}</p>}
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]"
                    >
                      {loading ? 'Processing...' : isResetting ? 'Reset Password & Enter' : 'Set Owner Password & Enter'}
                    </button>
                    {isResetting && (
                      <button
                        type="button"
                        onClick={() => { setIsResetting(false); setError(''); setPassword(''); setConfirmPassword(''); }}
                        className="px-4 py-2.5 rounded-lg text-sm font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[var(--accent)]" />
                      <h3 className="text-base font-semibold font-display">Owner Authentication</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setIsResetting(true); setError(''); setPassword(''); setConfirmPassword(''); }}
                      className="text-xs text-[var(--accent)] hover:underline"
                    >
                      Reset Password?
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Enter your owner password to inspect live users, login history, and platform activity.
                  </p>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Owner password"
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                  {error && <p className="text-xs text-rose-400">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]"
                  >
                    {loading ? 'Verifying...' : 'Unlock Owner Dashboard'}
                  </button>
                </form>
              )}
            </div>
          ) : stats ? (
            <div className="space-y-6">
              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: 'Online Now', value: stats.counters.onlineNow, icon: Users },
                  { label: 'Known Accounts', value: stats.counters.knownUsersCount, icon: Globe },
                  { label: 'Total Logins', value: stats.counters.totalLogins, icon: Activity },
                  { label: 'Messages Sent', value: stats.counters.totalMessagesObserved, icon: Activity },
                  { label: 'Media Uploads', value: stats.counters.totalUploads, icon: ImageIcon },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1">
                        <span>{kpi.label}</span>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-xl font-bold font-mono tabular-nums">{kpi.value}</p>
                    </div>
                  );
                })}
              </div>

              {/* Currently Online Sessions */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <h3 className="text-sm font-semibold font-display">Currently Connected Users</h3>
                  <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                    {stats.onlineSessions.length} active connections
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <tr>
                        <th className="px-4 py-2.5">User</th>
                        <th className="px-4 py-2.5">Email</th>
                        <th className="px-4 py-2.5">State / Country</th>
                        <th className="px-4 py-2.5">Current Location</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {stats.onlineSessions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-[var(--text-secondary)]">
                            No users currently connected.
                          </td>
                        </tr>
                      ) : (
                        stats.onlineSessions.map((s) => (
                          <tr key={`${s.uid}_${s.connectedAt}`}>
                            <td className="px-4 py-2.5 font-medium">
                              {s.displayName} <span className="font-mono text-[var(--text-muted)]">@{s.username}</span>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">{s.email || '—'}</td>
                            <td className="px-4 py-2.5">{s.region}</td>
                            <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                              {s.currentServerName} · {s.currentChannelName}
                            </td>
                            <td className="px-4 py-2.5 capitalize">{s.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Login History & Live Event Stream */}
              <div className="grid lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
                    <h3 className="text-sm font-semibold font-display">Recent Logins</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {stats.loginHistory.map((ev) => (
                      <div key={ev.id} className="px-4 py-2.5 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">
                            {ev.displayName} (@{ev.username})
                          </p>
                          <p className="text-[var(--text-muted)] truncate">
                            {ev.email} · {ev.region} · {ev.method}
                          </p>
                        </div>
                        <span className="font-mono text-[var(--text-muted)] shrink-0 tabular-nums">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
                    <h3 className="text-sm font-semibold font-display">Live Platform Activity</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {stats.recentEvents.map((ev) => (
                      <div key={ev.id} className="px-4 py-2.5 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{ev.actor}</p>
                          <p className="text-[var(--text-secondary)] truncate">{ev.detail}</p>
                        </div>
                        <span className="font-mono text-[var(--text-muted)] shrink-0 tabular-nums">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
