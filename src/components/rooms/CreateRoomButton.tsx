"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { CreateRoomDialog } from "@/components/rooms/CreateRoomDialog";

export function CreateRoomButton({ userId, label = "New room" }: { userId: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary">
        <Plus className="w-4 h-4" /> {label}
      </button>
      <CreateRoomDialog open={open} onClose={() => setOpen(false)} userId={userId} />
    </>
  );
}
