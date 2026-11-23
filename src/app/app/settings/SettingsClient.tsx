"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/lib/theme";
import type { Profile } from "@/lib/supabase/types";
import { Sun, Moon, Monitor, Palette, User, Clock, Shield, AlertTriangle, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Page, PageHeader } from "@/components/layout/Page";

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
    { key: "appearance", label: "Appearance", icon: <Palette className="w-4 h-4" /> },
    { key: "account",    label: "Account",    icon: <User className="w-4 h-4" /> },
    { key: "focus",      label: "Focus",      icon: <Clock className="w-4 h-4" /> },
    { key: "privacy",    label: "Privacy",    icon: <Shield className="w-4 h-4" /> },
    { key: "danger",     label: "Delete account", icon: <AlertTriangle className="w-4 h-4" /> },
  ];

  return (
    <Page className="max-w-[1000px]">
      <PageHeader title="Settings" description="Make PrepRoom work the way you study." />

      <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)] items-start">
        <nav className="rise flex md:flex-col gap-1 overflow-x-auto scrollbar-none -mx-5 px-5 md:mx-0 md:px-0" aria-label="Settings sections">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-current={active ? "page" : undefined}
                className={`nav-item flex-shrink-0 ${active ? "nav-item-active" : ""}`}
                style={t.key === "danger" && !active ? { color: "var(--color-destructive)" } : undefined}
              >
                {active && (
                  <motion.span
                    layoutId="settings-pill"
                    className="absolute inset-0"
                    style={{ backgroundColor: "var(--color-surface)", borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-card)", border: "1px solid var(--color-border)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative">{t.icon}</span>
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="min-w-0 flex flex-col gap-5"
          >
            {tab === "appearance" && (
              <section className="card p-6" aria-labelledby="theme-title">
                <h2 id="theme-title">Theme</h2>
                <p className="mt-1 mb-5 text-sm" style={{ color: "var(--color-text-secondary)" }}>Light is the default. Dark keeps the same layout.</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
                  {([
                    { key: "light",  label: "Light",  icon: Sun },
                    { key: "dark",   label: "Dark",   icon: Moon },
                    { key: "system", label: "System", icon: Monitor },
                  ] as const).map(({ key, label, icon: Icon }) => {
                    const active = theme === key;
                    return (
                      <button
                        key={key}
                        role="radio"
                        aria-checked={active}
                        onClick={() => setTheme(key)}
                        className="text-left rounded-[18px] p-2 pb-3"
                        style={{
                          border: "1px solid var(--color-border)",
                          boxShadow: active ? "0 0 0 2px var(--color-ink)" : "none",
                          transition: "box-shadow var(--dur-micro)",
                        }}
                      >
                        {key === "system" ? (
                          <span className="flex h-20 rounded-[12px] overflow-hidden" aria-hidden="true">
                            <span data-theme="light" className="flex-1" style={{ backgroundColor: "var(--color-background)" }} />
                            <span data-theme="dark" className="flex-1" style={{ backgroundColor: "var(--color-background)" }} />
                          </span>
                        ) : (
                          <span data-theme={key} className="block h-20 rounded-[12px] p-2.5" style={{ backgroundColor: "var(--color-background)" }} aria-hidden="true">
                            <span className="block h-3 w-1/2 rounded-full" style={{ backgroundColor: "var(--color-ink)" }} />
                            <span className="mt-2 flex gap-1.5">
                              <span className="h-8 flex-1 rounded-lg" style={{ backgroundColor: "var(--tile-lavender)" }} />
                              <span className="h-8 flex-1 rounded-lg" style={{ backgroundColor: "var(--tile-mint)" }} />
                              <span className="h-8 flex-1 rounded-lg" style={{ backgroundColor: "var(--color-surface)" }} />
                            </span>
                          </span>
                        )}
                        <span className="mt-3 px-1 flex items-center gap-2 text-sm font-medium">
                          <Icon className="w-4 h-4" /> {label}
                          {active && <Check className="w-4 h-4 ml-auto" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {tab === "account" && (
              <>
                <section className="card p-6" aria-labelledby="acct-title">
                  <h2 id="acct-title" className="mb-4">Email</h2>
                  <label htmlFor="s-email" className="label">Email address</label>
                  <input id="s-email" className="input-base" value={email} readOnly disabled />
                  <p className="mt-2 text-[13px]" style={{ color: "var(--color-text-muted)" }}>Your sign-in email can&apos;t be changed here.</p>
                </section>
                <section className="card p-6" aria-labelledby="pw-title">
                  <h2 id="pw-title" className="mb-4">Change password</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="s-pw" className="label">New password</label>
                      <input id="s-pw" type="password" autoComplete="new-password" className="input-base" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 8 characters" />
                    </div>
                    <div>
                      <label htmlFor="s-pw2" className="label">Confirm new password</label>
                      <input id="s-pw2" type="password" autoComplete="new-password" className="input-base" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-5">
                    <button onClick={changePassword} disabled={!newPassword || !confirmPassword || pwSaving} className="btn-primary">
                      {pwSaving ? "Updating" : "Update password"}
                    </button>
                    {pwMsg && (
                      <span role="status" className="text-[13px]" style={{ color: pwMsg.includes("updated") ? "var(--color-success)" : "var(--color-error)" }}>{pwMsg}</span>
                    )}
                  </div>
                </section>
              </>
            )}

            {tab === "focus" && (
              <section className="card p-6" aria-labelledby="focus-title">
                <h2 id="focus-title">Default focus length</h2>
                <p className="mt-1 mb-5 text-sm" style={{ color: "var(--color-text-secondary)" }}>Used when you start a timer. You can change it in any room.</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="radiogroup" aria-label="Default focus length">
                  {[15, 25, 50, 90].map((min) => {
                    const active = defaultFocusDuration === min;
                    return (
                      <button
                        key={min}
                        role="radio"
                        aria-checked={active}
                        onClick={() => setDefaultFocusDuration(min)}
                        className="tile p-4 text-left"
                        style={{
                          backgroundColor: active ? "var(--color-ink)" : "var(--color-sunken)",
                          color: active ? "var(--color-on-accent)" : "var(--color-text-primary)",
                          transition: "background-color var(--dur-short), color var(--dur-short)",
                        }}
                      >
                        <span className="num block font-semibold text-[26px] leading-none">{min}</span>
                        <span className="block mt-1 text-[13px] opacity-70">minutes</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 mt-6">
                  <button onClick={savePreferences} disabled={prefSaving} className="btn-primary">{prefSaving ? "Saving" : "Save"}</button>
                  {prefMsg && <span role="status" className="text-[13px]" style={{ color: prefMsg === "Saved" ? "var(--color-success)" : "var(--color-error)" }}>{prefMsg}</span>}
                </div>
              </section>
            )}

            {tab === "privacy" && (
              <section className="card p-6" aria-labelledby="privacy-title">
                <h2 id="privacy-title">Your data</h2>
                <p className="mt-1 mb-5 text-sm max-w-[60ch]" style={{ color: "var(--color-text-secondary)" }}>
                  PrepRoom keeps your study sessions to show you progress. Your data isn&apos;t sold or shared outside your rooms.
                </p>
                <ul className="flex flex-col gap-3">
                  {[
                    "Focus sessions and goals are private to you",
                    "Only your username and avatar show in rooms",
                    "Room chat is visible only to room members",
                    "You can delete your account and all data at any time",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "var(--tile-mint)" }}>
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {tab === "danger" && (
              <section className="card p-6" style={{ borderColor: "var(--color-destructive-muted)" }} aria-labelledby="del-title">
                <h2 id="del-title" style={{ color: "var(--color-destructive)" }}>Delete account</h2>
                <p className="mt-1 mb-5 text-sm max-w-[60ch]" style={{ color: "var(--color-text-secondary)" }}>
                  This permanently deletes your account, the rooms you own, your messages, goals and study history. It can&apos;t be undone.
                </p>
                <label htmlFor="s-del" className="label">Type DELETE to confirm</label>
                <input
                  id="s-del"
                  className="input-base max-w-[320px]"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                />
                {deleteError && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--color-error)" }}>{deleteError}</p>}
                <div className="mt-5">
                  <button
                    onClick={deleteAccount}
                    disabled={deleteConfirm !== "DELETE" || deleting}
                    className="btn-primary"
                    style={{ backgroundColor: "var(--color-destructive)", borderColor: "var(--color-destructive)", color: "var(--color-on-accent)" }}
                  >
                    {deleting ? "Deleting" : "Delete my account"}
                  </button>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  );
}
