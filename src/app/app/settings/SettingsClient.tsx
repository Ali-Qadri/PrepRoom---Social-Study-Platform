"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/lib/theme";
import type { Profile } from "@/lib/supabase/types";
import { Sun, Moon, Monitor, Palette, User, Clock, Shield, AlertTriangle } from "lucide-react";

type Tab = "appearance" | "account" | "focus" | "privacy" | "danger";

interface SettingsClientProps {
  profile: Profile;
  email: string;
}

export function SettingsClient({ profile, email }: SettingsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const { theme, setTheme } = useTheme();
  const [tab, setTab] = useState<Tab>("appearance");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const [defaultFocusDuration, setDefaultFocusDuration] = useState(
    profile.default_focus_duration ?? 25
  );
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState("");

  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const changePassword = async () => {
    if (newPassword !== confirmPassword) { setPwMsg("Passwords don't match"); return; }
    if (newPassword.length < 8) { setPwMsg("Must be at least 8 characters"); return; }
    setPwSaving(true); setPwMsg("");
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setPwMsg("Password updated");
      setNewPassword(""); setConfirmPassword("");
    } catch (e: any) {
      setPwMsg(e.message ?? "Error updating password");
    } finally {
      setPwSaving(false);
      setTimeout(() => setPwMsg(""), 3000);
    }
  };

  const savePreferences = async () => {
    setPrefSaving(true); setPrefMsg("");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ default_focus_duration: defaultFocusDuration, updated_at: new Date().toISOString() })
        .eq("id", profile.id);
      if (error) throw error;
      setPrefMsg("Saved");
    } catch {
      setPrefMsg("Error saving");
    } finally {
      setPrefSaving(false);
      setTimeout(() => setPrefMsg(""), 2000);
    }
  };

  const deleteAccount = async () => {
    if (deleteConfirm !== "DELETE") return;
    setDeleting(true); setDeleteError("");
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to delete account");
      }
      await supabase.auth.signOut();
      router.push("/");
    } catch (e: any) {
      setDeleteError(e.message ?? "Error deleting account");
      setDeleting(false);
    }
  };

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "appearance", label: "Appearance", icon: <Palette className="w-3.5 h-3.5" /> },
    { key: "account",    label: "Account",    icon: <User className="w-3.5 h-3.5" /> },
    { key: "focus",      label: "Focus",      icon: <Clock className="w-3.5 h-3.5" /> },
    { key: "privacy",    label: "Privacy",    icon: <Shield className="w-3.5 h-3.5" /> },
    { key: "danger",     label: "Danger",     icon: <AlertTriangle className="w-3.5 h-3.5" /> },
  ];

  const inputStyles: React.CSSProperties = {
    width: "100%",
    padding: "6px 10px",
    borderRadius: "var(--radius-sm)",
    border: "1px solid var(--color-border)",
    backgroundColor: "var(--color-surface)",
    color: "var(--color-text-primary)",
    fontSize: "var(--text-body)",
    outline: "none",
  };

  const labelStyles: React.CSSProperties = {
    display: "block",
    fontSize: "var(--text-xs)",
    fontWeight: 500,
    color: "var(--color-text-muted)",
    marginBottom: "4px",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  };

  return (
    <div
      className="max-w-2xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      <h1
        className="font-semibold tracking-tight mb-1"
        style={{ fontSize: "var(--text-page)" }}
      >
        Settings
      </h1>
      <p
        className="mb-6"
        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
      >
        Tweak things until it feels right.
      </p>

      {/* Tab nav — inline text tabs */}
      <div
        className="flex items-center gap-1 mb-8 pb-3"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex items-center gap-1.5 px-2.5 py-1 transition-colors"
              style={{
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
                backgroundColor: active ? "var(--color-accent-muted)" : "transparent",
                color: active ? "var(--color-accent)" : "var(--color-text-secondary)",
                fontWeight: active ? 600 : 400,
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = "var(--color-hover-bg)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = active ? "var(--color-accent-muted)" : "transparent";
              }}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Appearance */}
      {tab === "appearance" && (
        <div className="space-y-8">
          <section>
            <h2
              className="font-medium mb-4"
              style={{ fontSize: "var(--text-section)" }}
            >
              Theme
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {([
                { key: "dark",   label: "Dark",   icon: Moon,    desc: "Easy on the eyes" },
                { key: "light",  label: "Light",  icon: Sun,     desc: "Bright and clean" },
                { key: "system", label: "System", icon: Monitor, desc: "Match your OS" },
              ] as const).map(({ key, label, icon: Icon, desc }) => (
                <button
                  key={key}
                  onClick={() => setTheme(key)}
                  className="p-3 text-left transition-colors"
                  style={{
                    borderRadius: "var(--radius-md)",
                    backgroundColor: theme === key ? "var(--color-accent-muted)" : "var(--color-surface)",
                    border: `1px solid ${theme === key ? "var(--color-accent)" : "var(--color-border)"}`,
                  }}
                >
                  <Icon
                    className="w-4 h-4 mb-2"
                    style={{ color: theme === key ? "var(--color-accent)" : "var(--color-text-muted)" }}
                  />
                  <div
                    className="font-medium"
                    style={{ fontSize: "var(--text-sm)", color: "var(--color-text-primary)" }}
                  >
                    {label}
                  </div>
                  <div
                    className="mt-0.5"
                    style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
                  >
                    {desc}
                  </div>
                </button>
              ))}
            </div>
          </section>

          <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "1.5rem" }}>
            <h2
              className="font-medium mb-1"
              style={{ fontSize: "var(--text-section)" }}
            >
              Accent color
            </h2>
            <p
              className="mb-3"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              More color options coming soon.
            </p>
            <div className="flex gap-2">
              <button
                className="w-7 h-7 border-2 transition-all"
                style={{
                  backgroundColor: "#0D9488",
                  borderColor: "var(--color-accent)",
                  borderRadius: "var(--radius-sm)",
                }}
                title="Teal (default)"
              />
            </div>
          </div>
        </div>
      )}

      {/* Account */}
      {tab === "account" && (
        <div className="space-y-8">
          <section>
            <h2
              className="font-medium mb-4"
              style={{ fontSize: "var(--text-section)" }}
            >
              Account Info
            </h2>
            <div>
              <label style={labelStyles}>Email</label>
              <input
                style={{ ...inputStyles, opacity: 0.5, cursor: "not-allowed" }}
                value={email}
                readOnly
              />
              <p
                className="mt-1.5"
                style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
              >
                Email cannot be changed
              </p>
            </div>
          </section>

          <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "1.5rem" }}>
            <h2
              className="font-medium mb-4"
              style={{ fontSize: "var(--text-section)" }}
            >
              Change Password
            </h2>
            <div className="space-y-3">
              <div>
                <label style={labelStyles}>New password</label>
                <input
                  type="password"
                  style={inputStyles}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                />
              </div>
              <div>
                <label style={labelStyles}>Confirm new password</label>
                <input
                  type="password"
                  style={inputStyles}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={changePassword}
                  disabled={!newPassword || !confirmPassword || pwSaving}
                  className="btn-primary disabled:opacity-50"
                  style={{
                    padding: "5px 14px",
                    fontSize: "var(--text-xs)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  {pwSaving ? "Updating…" : "Update password"}
                </button>
                {pwMsg && (
                  <span
                    style={{
                      fontSize: "var(--text-xs)",
                      color: pwMsg.includes("updated") ? "#0D9488" : "#f87171",
                    }}
                  >
                    {pwMsg}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Focus */}
      {tab === "focus" && (
        <section>
          <h2
            className="font-medium mb-1"
            style={{ fontSize: "var(--text-section)" }}
          >
            Focus Session
          </h2>
          <p
            className="mb-5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            Set your default Pomodoro length. You can always change it in the room.
          </p>
          <div>
            <label style={labelStyles}>Default duration</label>
            <div className="flex gap-2 mt-2">
              {[15, 25, 50, 90].map((min) => (
                <button
                  key={min}
                  onClick={() => setDefaultFocusDuration(min)}
                  className="flex-1 py-2 font-medium transition-colors"
                  style={{
                    fontSize: "var(--text-sm)",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${defaultFocusDuration === min ? "var(--color-accent)" : "var(--color-border)"}`,
                    backgroundColor: defaultFocusDuration === min ? "var(--color-accent-muted)" : "var(--color-surface)",
                    color: defaultFocusDuration === min ? "var(--color-accent)" : "var(--color-text-secondary)",
                  }}
                >
                  {min}m
                </button>
              ))}
            </div>
          </div>
          <div
            className="flex items-center gap-3 mt-5 pt-4"
            style={{ borderTop: "1px solid var(--color-border)" }}
          >
            <button
              onClick={savePreferences}
              disabled={prefSaving}
              className="btn-primary disabled:opacity-50"
              style={{
                padding: "5px 14px",
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              {prefSaving ? "Saving…" : "Save"}
            </button>
            {prefMsg && (
              <span
                style={{
                  fontSize: "var(--text-xs)",
                  color: prefMsg === "Saved" ? "#0D9488" : "#f87171",
                }}
              >
                {prefMsg}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Privacy */}
      {tab === "privacy" && (
        <section>
          <h2
            className="font-medium mb-2"
            style={{ fontSize: "var(--text-section)" }}
          >
            Your data, your rules
          </h2>
          <p
            className="mb-5"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
          >
            PrepRoom stores your study sessions to show you progress. We don&apos;t sell your data or share it with anyone outside your rooms.
          </p>
          <ul className="space-y-2.5">
            {[
              "Focus sessions and goals are private to you",
              "Only your username and avatar show in rooms",
              "Room chat is visible only to room members",
              "You can delete your account and all data anytime",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-2"
                style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}
              >
                <span
                  className="mt-0.5 flex-shrink-0"
                  style={{ color: "var(--color-accent)", fontSize: "var(--text-xs)" }}
                >
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Danger */}
      {tab === "danger" && (
        <section>
          <h2
            className="font-medium mb-2"
            style={{ fontSize: "var(--text-section)", color: "#f87171" }}
          >
            Delete Account
          </h2>
          <p
            className="mb-5"
            style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
          >
            This permanently deletes your account, rooms you own, messages, goals, and all study history. There&apos;s no going back.
          </p>
          <label style={{ ...labelStyles, color: "rgba(248,113,113,0.8)" }}>
            Type <span style={{ fontFamily: "monospace", color: "#f87171" }}>DELETE</span> to confirm
          </label>
          <input
            style={{ ...inputStyles, borderColor: "rgba(239,68,68,0.3)", marginTop: "6px" }}
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="DELETE"
          />
          {deleteError && (
            <p
              className="mt-2"
              style={{ fontSize: "var(--text-sm)", color: "#f87171" }}
            >
              {deleteError}
            </p>
          )}
          <button
            onClick={deleteAccount}
            disabled={deleteConfirm !== "DELETE" || deleting}
            className="mt-4 w-full py-2 font-medium transition-colors"
            style={{
              borderRadius: "var(--radius-sm)",
              backgroundColor: "rgba(239,68,68,0.08)",
              color: "#f87171",
              border: "1px solid rgba(239,68,68,0.2)",
              fontSize: "var(--text-sm)",
              opacity: deleteConfirm !== "DELETE" || deleting ? 0.4 : 1,
              cursor: deleteConfirm !== "DELETE" || deleting ? "not-allowed" : "pointer",
            }}
          >
            {deleting ? "Deleting…" : "Delete My Account Permanently"}
          </button>
        </section>
      )}
    </div>
  );
}
