import { useEffect, useMemo, useState } from "react";
import {
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    Todo,
    Status,
    GetTodos,
    CreateTodo,
    CreateRecurringTodo,
    UpdateTodoStatus,
    UpdateTodoDescription,
    UpdateTodoDueDate,
    DeleteTodo,
    DeleteTodoSeries,
    ExportToFile,
    buildDayColumns,
    bucketByDay,
    dayKey,
    STATUS_COLOR,
    STATUS_LABEL,
} from "../api/todos";
import { toJSON, toMarkdown } from "../api/exporters";
import DayColumn from "./DayColumn";

const DAYS = 7;

// useDroppable ids can't be the empty string, so the unscheduled column
// uses this sentinel. Map back to "" when calling the backend.
const NONE_ID = "__none__";
function colKeyToDue(droppableId: string): string {
    return droppableId === NONE_ID ? "" : droppableId;
}

export default function Board() {
    const [todos, setTodos] = useState<Todo[]>([]);
    const [activeId, setActiveId] = useState<number | null>(null);
    const [newTitle, setNewTitle] = useState("");
    const [newDay, setNewDay] = useState(""); // "" = unscheduled
    const [query, setQuery] = useState("");

    // recurring task options
    const [recurring, setRecurring] = useState(false);
    const [interval, setInterval] = useState(1); // every N days
    const [endDate, setEndDate] = useState(""); // ISO "YYYY-MM-DD"

    const columns = useMemo(() => buildDayColumns(DAYS), []);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
    );

    useEffect(() => {
        GetTodos()
            .then((list) => setTodos(list ?? []))
            .catch((e) => console.error("GetTodos failed:", e));
    }, []);

    // Local filtering: mirrors the backend SearchTodos (title/description,
    // case-insensitive) but stays instant and keeps the day-column layout.
    const q = query.trim().toLowerCase();
    const visibleTodos = useMemo(() => {
        if (!q) return todos;
        return todos.filter(
            (t) =>
                t.Title.toLowerCase().includes(q) ||
                (t.Description ?? "").toLowerCase().includes(q)
        );
    }, [todos, q]);

    const buckets = useMemo(() => bucketByDay(visibleTodos), [visibleTodos]);
    const activeTodo = todos.find((t) => t.ID === activeId) ?? null;
    const matchCount = visibleTodos.length;

    function patch(id: number, updated: Todo) {
        setTodos((cur) => cur.map((t) => (t.ID === id ? updated : t)));
    }

    async function handleCreate() {
        const title = newTitle.trim();
        if (!title) return;

        if (recurring) {
            if (!endDate) {
                alert("重复任务需要选择一个结束日期");
                return;
            }
            const ivl = Math.max(1, Math.floor(interval) || 1);
            try {
                const created = await CreateRecurringTodo(
                    title,
                    "todo",
                    "",
                    endDate,
                    ivl
                );
                setTodos((cur) => [...cur, ...(created ?? [])]);
                setNewTitle("");
            } catch (e) {
                console.error("CreateRecurringTodo failed:", e);
                alert("创建重复任务失败,请检查结束日期");
            }
            return;
        }

        try {
            const created = await CreateTodo(title, "todo", "", newDay);
            setTodos((cur) => [...cur, created]);
            setNewTitle("");
        } catch (e) {
            console.error("CreateTodo failed:", e);
        }
    }

    async function handleCycleStatus(id: number, next: Status) {
        const prev = todos;
        setTodos((cur) =>
            cur.map((t) => (t.ID === id ? { ...t, Status: next } as Todo : t))
        );
        try {
            const updated = await UpdateTodoStatus(id, next);
            patch(id, updated);
        } catch (e) {
            console.error("UpdateTodoStatus failed:", e);
            setTodos(prev); // rollback
        }
    }

    async function handleSaveDescription(id: number, description: string) {
        try {
            const updated = await UpdateTodoDescription(id, description);
            patch(id, updated);
        } catch (e) {
            console.error("UpdateTodoDescription failed:", e);
        }
    }

    async function handleDelete(id: number) {
        const prev = todos;
        setTodos((cur) => cur.filter((t) => t.ID !== id));
        try {
            await DeleteTodo(id);
        } catch (e) {
            console.error("DeleteTodo failed:", e);
            setTodos(prev); // rollback
        }
    }

    async function handleDeleteSeries(seriesID: string) {
        if (!seriesID) return;
        const prev = todos;
        setTodos((cur) => cur.filter((t) => t.SeriesID !== seriesID));
        try {
            await DeleteTodoSeries(seriesID);
        } catch (e) {
            console.error("DeleteTodoSeries failed:", e);
            setTodos(prev); // rollback
        }
    }

    async function handleExportMarkdown() {
        try {
            await ExportToFile(toMarkdown(todos), "todos.md");
        } catch (e) {
            console.error("ExportToFile (md) failed:", e);
        }
    }

    async function handleExportJSON() {
        try {
            await ExportToFile(toJSON(todos), "todos.json");
        } catch (e) {
            console.error("ExportToFile (json) failed:", e);
        }
    }

    function handleDragStart(e: DragStartEvent) {
        setActiveId(Number(e.active.id));
    }

    async function handleDragEnd(e: DragEndEvent) {
        setActiveId(null);
        const { active, over } = e;
        if (!over) return;
        const id = Number(active.id);
        const due = colKeyToDue(String(over.id));

        const moved = todos.find((t) => t.ID === id);
        if (!moved) return;
        const currentDue = moved.DueDate ? String(moved.DueDate).slice(0, 10) : "";
        if (currentDue === due) return; // same column, nothing to do

        const prev = todos;
        // optimistic: set DueDate locally (ISO or undefined)
        setTodos((cur) =>
            cur.map((t) =>
                t.ID === id
                    ? ({ ...t, DueDate: due ? new Date(due).toISOString() : undefined } as Todo)
                    : t
            )
        );
        try {
            const updated = await UpdateTodoDueDate(id, due);
            patch(id, updated);
        } catch (err) {
            console.error("UpdateTodoDueDate failed:", err);
            setTodos(prev); // rollback
        }
    }

    return (
        <div className="board-wrap">
            <header className="board-header">
                <h1 className="board-title">名片板</h1>

                <div className="search-box">
                    <svg
                        className="search-icon"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    >
                        <circle cx="11" cy="11" r="7" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        className="search-input"
                        placeholder="搜索标题或描述…"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                    {query ? (
                        <button
                            className="search-clear"
                            onClick={() => setQuery("")}
                            title="清除"
                        >
                            ×
                        </button>
                    ) : null}
                </div>

                <div className="new-todo">
                    <input
                        className="new-input"
                        placeholder="新建一张名片…"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleCreate();
                        }}
                    />

                    {recurring ? (
                        <div className="recur-fields">
                            <span className="recur-text">每</span>
                            <input
                                className="recur-interval"
                                type="number"
                                min={1}
                                value={interval}
                                onChange={(e) =>
                                    setInterval(Number(e.target.value))
                                }
                            />
                            <span className="recur-text">天，直到</span>
                            <input
                                className="recur-end"
                                type="date"
                                min={dayKey(new Date())}
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    ) : (
                        <select
                            className="new-day"
                            value={newDay}
                            onChange={(e) => setNewDay(e.target.value)}
                        >
                            {columns.map((c) => (
                                <option key={c.key || NONE_ID} value={c.key}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    )}

                    <label className="recur-toggle" title="重复任务从今天开始生成">
                        <input
                            type="checkbox"
                            checked={recurring}
                            onChange={(e) => setRecurring(e.target.checked)}
                        />
                        重复
                    </label>

                    <button className="new-btn" onClick={handleCreate}>
                        添加
                    </button>
                </div>

                <div className="export-actions">
                    <button
                        className="export-btn"
                        onClick={handleExportMarkdown}
                        title="导出为 Markdown"
                    >
                        导出 MD
                    </button>
                    <button
                        className="export-btn"
                        onClick={handleExportJSON}
                        title="导出为 JSON"
                    >
                        导出 JSON
                    </button>
                </div>
            </header>

            {q ? (
                <div className="search-meta">
                    找到 {matchCount} 张匹配「{query.trim()}」
                    {matchCount === 0 ? " — 试试别的关键词" : ""}
                </div>
            ) : null}

            <DndContext
                sensors={sensors}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
            >
                <div className="board">
                    {columns
                        .filter(
                            // while searching, hide day-columns that have no matches
                            (col) => !q || (buckets[col.key]?.length ?? 0) > 0
                        )
                        .map((col) => (
                            <DayColumn
                                key={col.key || NONE_ID}
                                column={col}
                                todos={buckets[col.key] ?? []}
                                highlight={q}
                                onCycleStatus={handleCycleStatus}
                                onSaveDescription={handleSaveDescription}
                                onDelete={handleDelete}
                                onDeleteSeries={handleDeleteSeries}
                            />
                        ))}
                </div>

                <DragOverlay>
                    {activeTodo ? (
                        <div
                            className="card card-overlay"
                            style={{
                                borderLeftColor:
                                    STATUS_COLOR[(activeTodo.Status as Status)] ??
                                    STATUS_COLOR.todo,
                            }}
                        >
                            <div className="card-head">
                                <span className="card-title">{activeTodo.Title}</span>
                                <span
                                    className="status-pill"
                                    style={{
                                        background:
                                            STATUS_COLOR[(activeTodo.Status as Status)] ??
                                            STATUS_COLOR.todo,
                                    }}
                                >
                                    {STATUS_LABEL[(activeTodo.Status as Status)] ?? ""}
                                </span>
                            </div>
                        </div>
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
}
