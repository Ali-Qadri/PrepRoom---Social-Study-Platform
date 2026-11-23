import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ProgressClient } from "./ProgressClient";

export default async function ProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const startOf30Days = new Date(now);
  startOf30Days.setDate(now.getDate() - 29);
  startOf30Days.setHours(0, 0, 0, 0);

  // Last 30 days of focus records
  const { data: focusRecords } = await supabase
    .from("focus_records")
    .select("*")
    .eq("user_id", user.id)
    .gte("date", startOf30Days.toISOString().split("T")[0])
    .order("date", { ascending: true });

  // All-time stats
  const { data: allTimeRecords } = await supabase
    .from("focus_records")
    .select("total_seconds, sessions_count")
    .eq("user_id", user.id);

  const totalSeconds = (allTimeRecords ?? []).reduce((s, r) => s + r.total_seconds, 0);
  const totalSessions = (allTimeRecords ?? []).reduce((s, r) => s + r.sessions_count, 0);

  // Goals stats
  const { data: goals } = await supabase
    .from("study_goals")
    .select("status, created_at")
    .eq("user_id", user.id);

  const completedGoals = (goals ?? []).filter((g) => g.status === "completed").length;
  const activeGoals = (goals ?? []).filter((g) => g.status === "in_progress").length;

  // Week focus
  const weekStartKey = `${startOfWeek.getFullYear()}-${String(startOfWeek.getMonth() + 1).padStart(2, "0")}-${String(startOfWeek.getDate()).padStart(2, "0")}`;
  const weekSeconds = (focusRecords ?? [])
    .filter((r) => r.date >= weekStartKey)
    .reduce((s, r) => s + r.total_seconds, 0);

  return (
    <ProgressClient
      focusRecords={(focusRecords ?? []) as any}
      totalSeconds={totalSeconds}
      totalSessions={totalSessions}
      completedGoals={completedGoals}
      activeGoals={activeGoals}
      weekSeconds={weekSeconds}
    />
  );
}
