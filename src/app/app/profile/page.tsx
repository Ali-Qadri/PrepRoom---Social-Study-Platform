import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProfileClient } from "./ProfileClient";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/onboarding");

  // Stats
  const { data: focusRecords } = await supabase
    .from("focus_records")
    .select("total_seconds, sessions_count")
    .eq("user_id", user.id);

  const totalSeconds = (focusRecords ?? []).reduce((s, r) => s + r.total_seconds, 0);
  const totalSessions = (focusRecords ?? []).reduce((s, r) => s + r.sessions_count, 0);

  const { count: completedGoals } = await supabase
    .from("study_goals")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "completed");

  return (
    <ProfileClient
      profile={profile as any}
      email={user.email ?? ""}
      totalSeconds={totalSeconds}
      totalSessions={totalSessions}
      completedGoals={completedGoals ?? 0}
    />
  );
}
