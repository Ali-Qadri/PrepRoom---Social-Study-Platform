"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  X, Plus, GripVertical, Check, Trash2,
  ChevronDown, ChevronRight
} from "lucide-react";

/* ── Types ── */
interface Todo {
  id: string;
  text: string;
  section: string;
  done: boolean;
  createdAt: number;
}

interface Section {
  id: string;
  label: string;
  collapsed: boolean;
}

const DEFAULT_SECTIONS: Section[] = [
  { id: "today", label: "Today", collapsed: false },
  { id: "upcoming", label: "Upcoming", collapsed: false },
  { id: "done", label: "Done", collapsed: true },
];

const STORAGE_KEY = "preproom_todos";
const SECTIONS_KEY = "preproom_todo_sections";

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function TodoPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const [newText, setNewText] = useState("");
  const [activeSection, setActiveSection] = useState("today");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setTodos(JSON.parse(stored));
      const storedSections = localStorage.getItem(SECTIONS_KEY);
      if (storedSections) setSections(JSON.parse(storedSections));
    } catch {}
  }, []);

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {}
  }, [todos]);

  useEffect(() => {
    try {
      localStorage.setItem(SECTIONS_KEY, JSON.stringify(sections));
    } catch {}
  }, [sections]);

  // Focus input when panel opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  const addTodo = () => {
    const text = newText.trim();
    if (!text) return;
    setTodos((prev) => [
      ...prev,
      { id: uid(), text, section: activeSection, done: false, createdAt: Date.now() },
    ]);
    setNewText("");
  };

  const toggleDone = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nowDone = !t.done;
        return { ...t, done: nowDone, section: nowDone ? "done" : "today" };
      })
    );
  };

  const deleteTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const toggleSection = (id: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, collapsed: !s.collapsed } : s))
    );
  };

  const todosInSection = (sectionId: string) =>
    todos.filter((t) => t.section === sectionId);

  /* ── Drag and drop between sections ── */
  const handleDragStart = (id: string) => setDraggedId(id);

  const handleDragOver = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    setDropTarget(sectionId);
  };

  const handleDrop = (sectionId: string) => {
    if (draggedId) {
      setTodos((prev) =>
        prev.map((t) =>
          t.id === draggedId
            ? { ...t, section: sectionId, done: sectionId === "done" }
            : t
        )
      );
    }
    setDraggedId(null);
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTarget(null);
  };

  const remaining = todos.filter((t) => !t.done).length;
  const doneCount = todos.length - remaining;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: "var(--color-overlay)" }}
          />

          <motion.aside
            role="dialog"
            aria-label="Tasks"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
            className="fixed right-3 top-3 bottom-3 z-50 flex flex-col overflow-hidden w-[calc(100%-24px)] max-w-[380px] rounded-[24px]"
            style={{
              backgroundColor: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              boxShadow: "var(--shadow-float)",
            }}
          >
            <div className="flex items-start justify-between px-6 pt-6 pb-4">
              <div>
                <h2 style={{ fontSize: 20 }}>Tasks</h2>
                <p className="text-sm mt-0.5 num" style={{ color: "var(--color-text-muted)" }}>
                  {remaining === 0 ? "Nothing left to do" : `${remaining} left to do`}
                </p>
              </div>
              <button onClick={onClose} className="icon-btn" aria-label="Close tasks">
                <X size={16} />
              </button>
            </div>

            <div className="px-6 pb-4">
              <div className="flex items-center gap-2">
                <label htmlFor="todo-new" className="sr-only">New task</label>
                <input
                  id="todo-new"
                  ref={inputRef}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addTodo(); }}
                  placeholder="Add a task"
                  className="input-base"
                />
                <button
                  onClick={addTodo}
                  disabled={!newText.trim()}
                  className="btn-primary"
                  style={{ width: 44, minHeight: 44, padding: 0 }}
                  aria-label="Add task"
                >
                  <Plus size={18} />
                </button>
              </div>
              <div className="flex gap-2 mt-3" role="group" aria-label="Add to">
                {sections
                  .filter((s) => s.id !== "done")
                  .map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setActiveSection(s.id)}
                      aria-pressed={activeSection === s.id}
                      className="chip"
                      style={{ height: 30 }}
                    >
                      {s.label}
                    </button>
                  ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3">
              {sections.map((section) => {
                const items = todosInSection(section.id);
                const isDropping = dropTarget === section.id && draggedId !== null;
                return (
                  <div
                    key={section.id}
                    className="mb-2"
                    onDragOver={(e) => handleDragOver(e, section.id)}
                    onDrop={() => handleDrop(section.id)}
                    onDragLeave={() => setDropTarget(null)}
                  >
                    <button
                      onClick={() => toggleSection(section.id)}
                      aria-expanded={!section.collapsed}
                      className="flex items-center gap-1.5 w-full h-9 px-3 rounded-xl text-[13px] font-medium hover-bg-row"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {section.collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                      {section.label}
                      <span className="ml-auto num" style={{ color: "var(--color-text-muted)" }}>{items.length}</span>
                    </button>

                    <div
                      className="rounded-2xl"
                      style={{
                        backgroundColor: isDropping ? "var(--color-hover-bg-md)" : "transparent",
                        transition: "background-color var(--dur-micro)",
                      }}
                    >
                      <AnimatePresence initial={false}>
                        {!section.collapsed &&
                          items.map((todo) => (
                            <motion.div
                              key={todo.id}
                              layout
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, x: 12 }}
                              transition={{ duration: 0.18 }}
                              draggable
                              onDragStart={() => handleDragStart(todo.id)}
                              onDragEnd={handleDragEnd}
                              className="flex items-center gap-3 px-3 min-h-[44px] rounded-xl group hover-bg-row"
                              style={{ cursor: "grab", opacity: draggedId === todo.id ? 0.4 : 1 }}
                            >
                              <GripVertical
                                size={14}
                                className="flex-shrink-0 -ml-1 opacity-0 group-hover:opacity-40"
                                style={{ color: "var(--color-text-muted)" }}
                                aria-hidden="true"
                              />
                              <button
                                onClick={() => toggleDone(todo.id)}
                                role="checkbox"
                                aria-checked={todo.done}
                                aria-label={todo.done ? "Mark as not done" : "Mark as done"}
                                className="flex-shrink-0 flex items-center justify-center rounded-full"
                                style={{
                                  width: 20,
                                  height: 20,
                                  border: `1.5px solid ${todo.done ? "var(--color-ink)" : "var(--color-border-hover)"}`,
                                  backgroundColor: todo.done ? "var(--color-ink)" : "transparent",
                                  color: "var(--color-on-accent)",
                                  transition: "background-color var(--dur-micro), border-color var(--dur-micro)",
                                }}
                              >
                                {todo.done && <Check size={12} strokeWidth={3} />}
                              </button>
                              <span
                                className="flex-1 min-w-0 truncate text-sm"
                                style={{
                                  color: todo.done ? "var(--color-text-muted)" : "var(--color-text-primary)",
                                  textDecoration: todo.done ? "line-through" : "none",
                                }}
                              >
                                {todo.text}
                              </span>
                              <button
                                onClick={() => deleteTodo(todo.id)}
                                className="flex-shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1.5 rounded-lg"
                                style={{ color: "var(--color-destructive)" }}
                                aria-label="Delete task"
                              >
                                <Trash2 size={14} />
                              </button>
                            </motion.div>
                          ))}
                      </AnimatePresence>

                      {!section.collapsed && items.length === 0 && (
                        <p className="px-3 py-3 text-[13px]" style={{ color: "var(--color-text-muted)" }}>
                          {section.id === "done" ? "Finished tasks land here." : "Drag a task here, or add one above."}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {doneCount > 0 && (
              <div className="px-6 py-4 flex justify-end" style={{ borderTop: "1px solid var(--color-border)" }}>
                <button
                  onClick={() => setTodos((prev) => prev.filter((t) => !t.done))}
                  className="btn-ghost"
                  style={{ minHeight: 36 }}
                >
                  Clear finished
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
