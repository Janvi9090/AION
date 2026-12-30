import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import aionIcon from "./assets/aion-icon.png";


interface Task {
  id: string;
  title: string;
  description: string | null;
  category_id: string | null;
  priority: number;
  due_date: string | null;
  completed: number;
  completed_at: string | null;
  created_at: string;
  reminder_at: string | null;
}

const PRIORITY_LABELS: Record<number, string> = { 2: "High", 1: "Medium", 0: "Low" };
const PRIORITY_COLORS: Record<number, string> = {
  2: "text-red-400",
  1: "text-yellow-400",
  0: "text-green-400",
};

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function formatWeekday(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: "long" });
}
function formatFullDate(d: Date): string {
  return d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

function App() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [openPriorityFor, setOpenPriorityFor] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");

  const loadTasks = async () => {
    const result = await invoke<Task[]>("get_tasks");
    setAllTasks(result);
  };

  useEffect(() => {
    if (isExpanded) loadTasks();
  }, [isExpanded]);

    const handleExpand = async () => {
    try {
      await invoke("set_panel_state", { expanded: true });
    } catch (err) {
      console.error("set_panel_state failed:", err);
    }
    setIsExpanded(true);
  };

  const handleCollapse = async () => {
    try {
      await invoke("set_panel_state", { expanded: false });
    } catch (err) {
      console.error("set_panel_state failed:", err);
    }
    setIsExpanded(false);
  };

  const selectedISO = toISODate(selectedDate);

  const dayTasks = allTasks
    .filter((t) => t.due_date === selectedISO)
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.created_at.localeCompare(a.created_at);
    });

  const searchResults = query.trim()
    ? allTasks.filter((t) => t.title.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  const handleAdd = async () => {
    if (!title.trim()) return;
    await invoke("create_task", {
      task: { title, description: null, category_id: null, priority: 1, due_date: selectedISO },
    });
    setTitle("");
    loadTasks();
  };

  const handleToggle = async (task: Task) => {
    if (task.completed) {
      await invoke("uncomplete_task", { id: task.id });
    } else {
      await invoke("complete_task", { id: task.id });
    }
    loadTasks();
  };

  const handleDelete = async (id: string) => {
    await invoke("delete_task", { id });
    loadTasks();
  };

  const handlePriorityChange = async (id: string, priority: number) => {
    await invoke("update_priority", { id, priority });
    setOpenPriorityFor(null);
    loadTasks();
  };

  const shiftDay = (delta: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + delta);
    setSelectedDate(next);
  };

  const jumpToTask = (task: Task) => {
    if (task.due_date) {
      setSelectedDate(new Date(task.due_date + "T00:00:00"));
    }
    setShowSearch(false);
    setQuery("");
  };

     // ---- COMPACT VIEW ----
  if (!isExpanded) {
    return (
      <div
        data-tauri-drag-region
        onClick={handleExpand}
        className="w-16 h-16 flex items-center justify-center cursor-pointer select-none bg-transparent"
      >
        <img
          src={aionIcon}
          alt="AION"
          data-tauri-drag-region
          className="w-12 h-12 pointer-events-none drop-shadow-lg"
          draggable={false}
        />
      </div>
    );
  }


  // ---- EXPANDED VIEW ----
  return (
    <div className="h-screen bg-neutral-900 text-white flex flex-col">
      <div className="flex flex-col items-center gap-6 p-8 pb-4">
        <div className="w-full max-w-md flex justify-between items-start">
          <div>
            <div className="text-sm text-neutral-400">My {formatWeekday(selectedDate)}</div>
            <div className="flex items-center gap-3 mt-1">
              <button onClick={() => shiftDay(-1)} className="text-neutral-400 hover:text-white px-1">←</button>
              <span className="text-sm">{formatFullDate(selectedDate)}</span>
              <button onClick={() => shiftDay(1)} className="text-neutral-400 hover:text-white px-1">→</button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="text-xs text-neutral-400 hover:text-white border border-neutral-700 rounded px-2 py-1"
            >
              Search
            </button>
            <button
              onClick={handleCollapse}
              className="text-xs text-neutral-400 hover:text-white border border-neutral-700 rounded px-2 py-1"
            >
              Close
            </button>
          </div>
        </div>

        <h1 className="text-2xl font-bold">AION</h1>

        {showSearch && (
          <div className="w-full max-w-md bg-neutral-800 border border-neutral-700 rounded p-3 flex flex-col gap-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks..."
              className="px-2 py-1 rounded bg-neutral-900 border border-neutral-700 text-sm"
            />
            <div className="flex flex-col max-h-48 overflow-y-auto">
              {query.trim() && searchResults.length === 0 && (
                <span className="text-xs text-neutral-500 py-1">No matches.</span>
              )}
              {searchResults.map((t) => (
                <button
                  key={t.id}
                  onClick={() => jumpToTask(t)}
                  className="text-left text-sm px-2 py-1 rounded hover:bg-neutral-700 flex justify-between"
                >
                  <span className={t.completed ? "line-through text-neutral-500" : ""}>{t.title}</span>
                  <span className="text-xs text-neutral-500">{t.due_date}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 w-full max-w-md">
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="New task..."
            rows={1}
            className="flex-1 px-3 py-2 rounded bg-neutral-800 border border-neutral-700 text-white resize-none"
          />
          <button onClick={handleAdd} className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 h-fit">
            Add
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 pb-8 flex flex-col items-center">
        <ul className="w-full max-w-md">
          {dayTasks.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-b border-neutral-700 py-2">
              <input
                type="checkbox"
                checked={!!t.completed}
                onChange={() => handleToggle(t)}
                className="w-4 h-4"
              />
              <div className="flex-1">
                <div className={t.completed ? "line-through text-neutral-500" : ""}>{t.title}</div>
                <div className="relative mt-0.5 text-xs">
                  <button
                    onClick={() => setOpenPriorityFor(openPriorityFor === t.id ? null : t.id)}
                    className={`${PRIORITY_COLORS[t.priority]} hover:underline`}
                  >
                    {PRIORITY_LABELS[t.priority]}
                  </button>
                  {openPriorityFor === t.id && (
                    <div className="absolute mt-1 bg-neutral-800 border border-neutral-700 rounded shadow-lg z-10">
                      {[2, 1, 0].map((p) => (
                        <button
                          key={p}
                          onClick={() => handlePriorityChange(t.id, p)}
                          className={`block w-full text-left px-3 py-1 hover:bg-neutral-700 ${PRIORITY_COLORS[p]}`}
                        >
                          {PRIORITY_LABELS[p]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <button onClick={() => handleDelete(t.id)} className="text-red-400 hover:text-red-300 text-sm">
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;
