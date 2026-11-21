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

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: "rgba(0,0,0,0.15)" }}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex flex-col overflow-hidden"
            style={{
              width: 320,
              backgroundColor: "var(--color-sidebar)",
              borderLeft: "1px solid var(--color-border)",
              boxShadow: "-4px 0 24px rgba(0,0,0,0.08)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 h-14 flex-shrink-0"
              style={{ borderBottom: "1px solid var(--color-border)" }}
            >
              <h2
                className="font-semibold"
                style={{
                  fontSize: "var(--text-section)",
                  color: "var(--color-text-primary)",
                }}
              >
                Tasks
              </h2>
              <button
                onClick={onClose}
                className="p-1 rounded transition-colors"
                style={{ color: "var(--color-text-muted)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Add task */}
            <div
              className="px-4 py-3 flex-shrink-0"
              style={{ borderBottom: "1px solid var(--color-border)" }}
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addTodo(); }}
                  placeholder="Add a task…"
                  className="flex-1 outline-none"
                  style={{
                    padding: "6px 10px",
                    fontSize: "var(--text-sm)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                />
                <button
                  onClick={addTodo}
                  disabled={!newText.trim()}
                  className="p-1.5 rounded transition-colors disabled:opacity-30"
                  style={{
                    backgroundColor: "var(--color-todo)",
                    color: "#fff",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
              {/* Section selector */}
              <div className="flex gap-1.5 mt-2">
                {sections
                  .filter((s) => s.id !== "done")
                  .map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setActiveSection(s.id)}
                      style={{
                        padding: "2px 8px",
                        fontSize: "var(--text-xs)",
                        borderRadius: "var(--radius-sm)",
                        border: `1px solid ${activeSection === s.id ? "var(--color-todo)" : "var(--color-border)"}`,
                        backgroundColor: activeSection === s.id ? "var(--color-todo)" : "transparent",
                        color: activeSection === s.id ? "#fff" : "var(--color-text-muted)",
                        fontWeight: activeSection === s.id ? 600 : 400,
                        transition: "all 0.15s ease",
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
              </div>
            </div>

            {/* Sections + Tasks */}
            <div
              className="flex-1 overflow-y-auto px-2 py-2"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "var(--color-scrollbar) transparent",
              }}
            >
              {sections.map((section) => {
                const items = todosInSection(section.id);
                const isDropping = dropTarget === section.id && draggedId !== null;
                return (
                  <div
                    key={section.id}
                    className="mb-3"
                    onDragOver={(e) => handleDragOver(e, section.id)}
                    onDrop={() => handleDrop(section.id)}
                    onDragLeave={() => setDropTarget(null)}
                  >
                    {/* Section header */}
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="flex items-center gap-1.5 w-full px-2 py-1.5 rounded transition-colors"
                      style={{
                        fontSize: "var(--text-xs)",
                        fontWeight: 600,
                        color: "var(--color-text-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                      }}
                    >
                      {section.collapsed ? (
                        <ChevronRight size={12} />
                      ) : (
                        <ChevronDown size={12} />
                      )}
                      {section.label}
                      <span
                        className="ml-auto"
                        style={{
                          fontSize: "var(--text-xs)",
                          color: "var(--color-text-muted)",
                          fontWeight: 400,
                        }}
                      >
                        {items.length}
                      </span>
                    </button>

                    {/* Drop zone highlight */}
                    <div
                      className="rounded transition-colors"
                      style={{
                        backgroundColor: isDropping ? "var(--color-todo-muted)" : "transparent",
                        minHeight: !section.collapsed && items.length === 0 ? 32 : 0,
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <AnimatePresence>
                        {!section.collapsed &&
                          items.map((todo) => (
                            <motion.div
                              key={todo.id}
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.15 }}
                              draggable
                              onDragStart={() => handleDragStart(todo.id)}
                              onDragEnd={handleDragEnd}
                              className="flex items-center gap-2 px-2 py-1.5 rounded group"
                              style={{
                                cursor: "grab",
                                borderRadius: "var(--radius-sm)",
                                opacity: draggedId === todo.id ? 0.4 : 1,
                              }}
                              onMouseEnter={(e) => {
                                (e.currentTarget as HTMLDivElement).style.backgroundColor = "var(--color-hover-bg)";
                              }}
                              onMouseLeave={(e) => {
                                (e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent";
                              }}
                            >
                              <GripVertical
                                size={12}
                                className="flex-shrink-0 opacity-0 group-hover:opacity-40 transition-opacity"
                                style={{ color: "var(--color-text-muted)", cursor: "grab" }}
                              />

                              {/* Checkbox */}
                              <button
                                onClick={() => toggleDone(todo.id)}
                                className="flex-shrink-0 flex items-center justify-center rounded-full transition-colors"
                                style={{
                                  width: 16,
                                  height: 16,
                                  border: `1.5px solid ${todo.done ? "var(--color-todo)" : "var(--color-border-hover)"}`,
                                  backgroundColor: todo.done ? "var(--color-todo)" : "transparent",
                                }}
                              >
                                {todo.done && <Check size={10} className="text-white" />}
                              </button>

                              {/* Text */}
                              <span
                                className="flex-1 min-w-0 truncate"
                                style={{
                                  fontSize: "var(--text-sm)",
                                  color: todo.done ? "var(--color-text-muted)" : "var(--color-text-primary)",
                                  textDecoration: todo.done ? "line-through" : "none",
                                }}
                              >
                                {todo.text}
                              </span>

                              {/* Delete */}
                              <button
                                onClick={() => deleteTodo(todo.id)}
                                className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded"
                                style={{ color: "var(--color-text-muted)" }}
                                onMouseEnter={(e) => {
                                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-destructive)";
                                }}
                                onMouseLeave={(e) => {
                                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                                }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </motion.div>
                          ))}
                      </AnimatePresence>

                      {/* Empty state */}
                      {!section.collapsed && items.length === 0 && (
                        <p
                          className="px-2 py-2 text-center"
                          style={{
                            fontSize: "var(--text-xs)",
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {section.id === "done" ? "No completed tasks" : "Drag tasks here or add above"}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div
              className="px-4 py-2.5 flex-shrink-0 flex items-center justify-between"
              style={{
                borderTop: "1px solid var(--color-border)",
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
              }}
            >
              <span>{todos.filter((t) => !t.done).length} remaining</span>
              {todos.filter((t) => t.done).length > 0 && (
                <button
                  onClick={() => setTodos((prev) => prev.filter((t) => !t.done))}
                  className="transition-colors"
                  style={{ color: "var(--color-text-muted)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-destructive)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
                  }}
                >
                  Clear done
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
