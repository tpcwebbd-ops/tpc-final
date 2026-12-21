/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

"use client";

import { useState, type FormEvent } from "react";

import { authClient } from "@/app/api/lib/auth-client";

import { Field, ProfileSection, SaveRow, type Notice } from "../profile-section";

export default function PasswordPage() {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword"));
    const newPassword = String(data.get("newPassword"));
    if (newPassword !== data.get("confirmPassword")) {
      setNotice({ error: true, message: "New passwords do not match." });
      return;
    }
    if (newPassword === currentPassword) {
      setNotice({ error: true, message: "Choose a different new password." });
      return;
    }
    setNotice(null);
    setSaving(true);
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (error) {
        setNotice({ error: true, message: error.message || "Could not change your password." });
        return;
      }
      form.reset();
      setNotice({ message: "Password updated. Other sessions have been signed out." });
    } catch {
      setNotice({ error: true, message: "Could not change your password. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfileSection title="Password">
      <form onSubmit={updatePassword} onChange={() => setNotice(null)}>
        <p className="mb-5 text-sm text-stone-600">
          Use at least 8 characters. Changing your password signs you out on other devices.
        </p>
        <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2" disabled={saving}>
          <div className="sm:col-span-2">
            <Field label="Current password">
              <input
                className="input"
                name="currentPassword"
                required
                autoComplete="current-password"
                type="password"
              />
            </Field>
          </div>
          <Field label="New password">
            <input
              className="input"
              name="newPassword"
              required
              minLength={8}
              autoComplete="new-password"
              type="password"
            />
          </Field>
          <Field label="Confirm new password">
            <input
              className="input"
              name="confirmPassword"
              required
              minLength={8}
              autoComplete="new-password"
              type="password"
            />
          </Field>
        </fieldset>
        <SaveRow label={saving ? "Updating…" : "Update password"} disabled={saving} notice={notice} />
      </form>
    </ProfileSection>
  );
}
