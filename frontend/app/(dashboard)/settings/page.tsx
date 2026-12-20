"use client";

import { useState, useEffect } from 'react';
import { User, Lock, Save, CheckCircle2, AlertCircle } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface UserProfile {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: ''
  });
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        setProfile(data);
        setProfileForm({
          firstName: data.firstName || '',
          lastName: data.lastName || ''
        });
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load profile', err);
        setLoading(false);
      });
  }, []);

  const handleProfileChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(profileForm)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setProfile(data);
      setProfileForm({
        firstName: data.firstName || '',
        lastName: data.lastName || ''
      });
      setProfileSuccess('Profile updated successfully');

      // Dispatch custom event to notify other components (e.g. Sidebar)
      window.dispatchEvent(new Event('profileUpdated'));
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwords.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          newPassword: passwords.newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setPasswordSuccess('Password updated successfully');
      setPasswords({ newPassword: '', confirmPassword: '' });
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-lg text-muted-foreground">Loading settings...</div>;
  }

  return (
    <div className="space-y-8 w-full max-w-7xl mx-auto">
      <div>
        <h1 className="text-4xl font-extrabold text-foreground tracking-tight mb-2">Settings</h1>
        <p className="text-lg text-muted-foreground">Manage your profile and password</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

        {/* Profile Section */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div className="px-8 py-5 border-b border-border flex items-center gap-3">
            <User className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold text-foreground">Profile Information</h2>
          </div>
          <div className="p-8 flex flex-col">
            <form onSubmit={handleProfileChange} className="space-y-6 flex flex-col">
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-base font-semibold text-stone-700 mb-2">First Name</label>
                    <input
                      required
                      value={profileForm.firstName}
                      onChange={e => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-base font-semibold text-stone-700 mb-2">Last Name</label>
                    <input
                      required
                      value={profileForm.lastName}
                      onChange={e => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3.5 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-base font-semibold text-stone-700 mb-2">Email Address</label>
                  <input
                    disabled
                    value={profile?.email || ''}
                    className="w-full bg-surface-muted border border-border rounded-xl px-4 py-3.5 text-base text-muted-foreground opacity-80 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-t border-border">
                <div className="flex-1 min-w-0">
                  {profileError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium flex items-center gap-2.5">
                      <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
                      <span>{profileError}</span>
                    </div>
                  )}
                  {profileSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-medium flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                      <span>{profileSuccess}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="shrink-0 ml-auto bg-primary hover:bg-primary-hover text-white px-6 py-3.5 rounded-xl text-base font-semibold transition-all shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-5 h-5" /> {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Security Section */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col">
          <div className="px-8 py-5 border-b border-border flex items-center gap-3">
            <Lock className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold text-foreground">Change Password</h2>
          </div>
          <div className="p-8 flex flex-col">
            <form onSubmit={handlePasswordChange} className="space-y-6 flex flex-col">
              <div className="space-y-6">
                <div>
                  <label className="block text-base font-semibold text-stone-700 mb-2">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Enter a new password"
                    value={passwords.newPassword}
                    onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3.5 text-base text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="block text-base font-semibold text-stone-700 mb-2">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={passwords.confirmPassword}
                    onChange={e => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3.5 text-base text-foreground placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-t border-border">
                <div className="flex-1 min-w-0">
                  {passwordError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium flex items-center gap-2.5">
                      <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
                      <span>{passwordError}</span>
                    </div>
                  )}
                  {passwordSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-medium flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                      <span>{passwordSuccess}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="shrink-0 ml-auto bg-primary hover:bg-primary-hover text-white px-6 py-3.5 rounded-xl text-base font-semibold transition-all shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-5 h-5" /> {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
