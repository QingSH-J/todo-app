// Build the export text (JSON / Markdown) from the in-memory todos.
// Pure string-building — no I/O. The actual file write happens in Go
// via ExportToFile (SaveFileDialog).

import { Todo, Status, STATUS_LABEL, dayKey, todoDayKey } from "./todos";

// ---- JSON ----

// Only the meaningful, stable fields — keeps the file clean and makes a
// future "import" symmetric.
interface ExportRow {
    id: number;
    title: string;
    status: string;
    description: string;
    dueDate: string | null; // "YYYY-MM-DD" or null
    seriesId: string;
    createdAt: string | null;
}

function toRow(t: Todo): ExportRow {
    return {
        id: t.ID,
        title: t.Title,
        status: t.Status,
        description: t.Description ?? "",
        dueDate: t.DueDate ? dayKey(new Date(t.DueDate as string)) : null,
        seriesId: t.SeriesID ?? "",
        createdAt: t.CreatedAt ? new Date(t.CreatedAt as string).toISOString() : null,
    };
}

export function toJSON(todos: Todo[]): string {
    return JSON.stringify(todos.map(toRow), null, 2);
}

// ---- Markdown ----

// A nice human-readable label for a day-bucket key.
function dayHeading(key: string): string {
    if (key === "") return "未排期";
    const today = dayKey(new Date());
    if (key === today) return `今天 (${key})`;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (key === dayKey(tomorrow)) return `明天 (${key})`;
    return key;
}

export function toMarkdown(todos: Todo[]): string {
    const today = dayKey(new Date());
    const lines: string[] = [`# 我的待办  (导出于 ${today})`, ""];

    // group by day
    const groups = new Map<string, Todo[]>();
    for (const t of todos) {
        const k = todoDayKey(t);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(t);
    }

    // sort: dated days ascending, "未排期" ("") last
    const keys = [...groups.keys()].sort((a, b) => {
        if (a === "") return 1;
        if (b === "") return -1;
        return a < b ? -1 : a > b ? 1 : 0;
    });

    for (const key of keys) {
        lines.push(`## ${dayHeading(key)}`);
        for (const t of groups.get(key)!) {
            const box = t.Status === "done" ? "[x]" : "[ ]";
            const recur = t.SeriesID ? "🔁 " : "";
            const statusTag =
                t.Status === "done"
                    ? ""
                    : `  (${STATUS_LABEL[t.Status as Status] ?? t.Status})`;
            lines.push(`- ${box} ${recur}${t.Title}${statusTag}`);
            if (t.Description) {
                // description as an indented sub-line
                lines.push(`  - ${t.Description.replace(/\n/g, " ")}`);
            }
        }
        lines.push("");
    }

    return lines.join("\n");
}
