import {
    GetTodos,
    CreateTodo,
    CreateRecurringTodo,
    UpdateTodoStatus,
    UpdateTodoDescription,
    UpdateTodoDueDate,
    DeleteTodo,
    DeleteTodoSeries,
    ExportToFile,
} from "../../wailsjs/go/main/App";
import { todo } from "../../wailsjs/go/models";

export type Todo = todo.Todo;

export {
    GetTodos,
    CreateTodo,
    CreateRecurringTodo,
    UpdateTodoStatus,
    UpdateTodoDescription,
    UpdateTodoDueDate,
    DeleteTodo,
    DeleteTodoSeries,
    ExportToFile,
};

// ---- Status ----
export const STATUSES = ["todo", "doing", "done"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
    todo: "待办",
    doing: "进行中",
    done: "完成",
};

export const STATUS_COLOR: Record<Status, string> = {
    todo: "#8b8a85",
    doing: "#d99100",
    done: "#2e9e57",
};

export function nextStatus(s: string): Status {
    const i = STATUSES.indexOf(s as Status);
    return STATUSES[(i + 1) % STATUSES.length];
}

// ---- Day helpers ----

// Local "YYYY-MM-DD" key for a Date.
export function dayKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

// The day-bucket key for a todo's DueDate. Empty/absent -> "" (未排期).
export function todoDayKey(t: Todo): string {
    if (!t.DueDate) return "";
    return dayKey(new Date(t.DueDate as string));
}

export const UNSCHEDULED = "" as const;

export interface DayColumn {
    key: string; // "YYYY-MM-DD" or "" for unscheduled
    label: string; // 今天 / 明天 / 周三 06-13 / 未排期
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

// Build the day columns: today .. today+n-1, plus an unscheduled column.
export function buildDayColumns(n: number): DayColumn[] {
    const cols: DayColumn[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < n; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        let label: string;
        if (i === 0) label = "今天";
        else if (i === 1) label = "明天";
        else if (i === 2) label = "后天";
        else
            label = `${WEEKDAYS[d.getDay()]} ${String(d.getMonth() + 1).padStart(2, "0")}-${String(
                d.getDate()
            ).padStart(2, "0")}`;
        cols.push({ key: dayKey(d), label });
    }
    cols.push({ key: UNSCHEDULED, label: "未排期" });
    return cols;
}

// Group todos by their day-bucket key.
export function bucketByDay(todos: Todo[]): Record<string, Todo[]> {
    const map: Record<string, Todo[]> = {};
    for (const t of todos) {
        const k = todoDayKey(t);
        (map[k] ??= []).push(t);
    }
    return map;
}
