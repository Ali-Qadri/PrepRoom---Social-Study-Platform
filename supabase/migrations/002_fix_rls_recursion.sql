-- ============================================================
-- Migration 002: Fix RLS infinite recursion on room_members
-- ============================================================
-- The original SELECT policy on room_members contains a subquery
-- that references room_members itself, causing Postgres to recurse
-- infinitely when evaluating the policy.
--
-- Fix: replace the recursive policy with a SECURITY DEFINER
-- helper function that bypasses RLS when checking membership,
-- breaking the recursion.
-- ============================================================

-- Step 1: Drop the broken policy
drop policy if exists "Members can view room_members for rooms they're in" on public.room_members;

-- Step 2: Create a SECURITY DEFINER function so the membership
-- check runs as the function owner (bypassing RLS), not as the
-- calling user (which would trigger the same policy again).
create or replace function public.is_room_member(p_room_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.room_members
    where room_id = p_room_id
      and user_id = p_user_id
  );
$$;

-- Only the postgres role (and service_role) should be able to
-- call this function; anon/authenticated call it indirectly via RLS.
revoke all on function public.is_room_member(uuid, uuid) from public;
grant execute on function public.is_room_member(uuid, uuid) to authenticated;
grant execute on function public.is_room_member(uuid, uuid) to anon;

-- Step 3: Recreate the policy using the helper function.
-- Now the EXISTS(...) check calls the SECURITY DEFINER fn instead
-- of directly querying room_members, so the policy is not re-evaluated.
create policy "Members can view room_members for rooms they're in"
  on public.room_members
  for select
  using (
    public.is_room_member(room_id, auth.uid())
    or
    exists (
      select 1
      from public.rooms r
      where r.id = room_id
        and r.visibility = 'public'
    )
  );
