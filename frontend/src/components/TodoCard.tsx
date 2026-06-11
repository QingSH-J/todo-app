import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
    Todo,
    Status,
    STATUS_COLOR,
    STATUS_LABEL,
    nextStatus,
} from "../api/todos";

interface Props {
    todo: Todo;
    highlight?: string;
    onCycleStatus: (id: number, next: Status) => void;
    onSaveDescription: (id: number, description: string) => void;
    onDelete: (id: number) => void;
    onDeleteSeries: (seriesID: string) => void;
}

// Wrap occurrences of `term` (case-insensitive) in <mark> for search highlight.
function Highlight({ text, term }: { text: string; term?: string }) {
    if (!term) return <>{text}</>;
    const lower = text.toLowerCase();
    const t = term.toLowerCase();
    const parts: React.ReactNode[] = [];
    let i = 0;
    let key = 0;
    while (i < text.length) {
        const idx = lower.indexOf(t, i);
        if (idx === -1) {
            parts.push(text.slice(i));
            break;
        }
        if (idx > i) parts.push(text.slice(i, idx));
        parts.push(<mark key={key++}>{text.slice(idx, idx + t.length)}</mark>);
        i = idx + t.length;
    }
    return <>{parts}</>;
}

export default function TodoCard({
    todo,
    highlight,
    onCycleStatus,
    onSaveDescription,
    onDelete,
    onDeleteSeries,
}: Props) {
    const isRecurring = !!todo.SeriesID;
    const [expanded, setExpanded] = useState(false);
    const [confirmSeries, setConfirmSeries] = useState(false);
    const [draft, setDraft] = useState(todo.Description ?? "");

    const { attributes, listeners, setNodeRef, transform, isDragging } =
        useDraggable({ id: todo.ID });

    const status = (todo.Status as Status) ?? "todo";
    const color = STATUS_COLOR[status] ?? STATUS_COLOR.todo;

    const style: React.CSSProperties = {
        transform: CSS.Translate.toString(transform),
        borderLeftColor: color,
        opacity: isDragging ? 0.4 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            className="card"
            style={style}
            {...listeners}
            {...attributes}
        >
            <div className="card-head">
                <span className="card-title">
                    {isRecurring ? (
                        <span className="recur-badge" title="重复任务">
                            🔁
                        </span>
                    ) : null}
                    <Highlight text={todo.Title} term={highlight} />
                </span>
                <button
                    className="status-pill"
                    style={{ background: color }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onCycleStatus(todo.ID, nextStatus(todo.Status));
                    }}
                    title="点击切换状态"
                >
                    {STATUS_LABEL[status]}
                </button>
            </div>

            {!expanded && todo.Description ? (
                <div className="card-desc-preview">
                    <Highlight text={todo.Description} term={highlight} />
                </div>
            ) : null}

            <button
                className="card-expand"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                    e.stopPropagation();
                    setDraft(todo.Description ?? "");
                    setConfirmSeries(false);
                    setExpanded((v) => !v);
                }}
            >
                {expanded ? "收起" : "编辑"}
            </button>

            {expanded ? (
                <div
                    className="card-editor"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <textarea
                        className="card-textarea"
                        value={draft}
                        placeholder="描述…"
                        onChange={(e) => setDraft(e.target.value)}
                    />
                    <div className="card-editor-actions">
                        <button
                            className="btn-save"
                            onClick={() => {
                                onSaveDescription(todo.ID, draft);
                                setExpanded(false);
                            }}
                        >
                            保存
                        </button>
                        <button
                            className="btn-delete"
                            onClick={() => onDelete(todo.ID)}
                        >
                            删除
                        </button>
                        {isRecurring ? (
                            <button
                                className="btn-delete"
                                onClick={() => {
                                    if (confirmSeries) {
                                        onDeleteSeries(todo.SeriesID);
                                    } else {
                                        setConfirmSeries(true);
                                    }
                                }}
                                title="删除该重复系列的全部卡片"
                            >
                                {confirmSeries ? "确认删整组?" : "删整组"}
                            </button>
                        ) : null}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
