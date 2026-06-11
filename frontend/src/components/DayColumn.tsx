import { useDroppable } from "@dnd-kit/core";
import { Todo, Status, DayColumn as DayCol } from "../api/todos";
import TodoCard from "./TodoCard";

interface Props {
    column: DayCol;
    todos: Todo[];
    highlight?: string;
    onCycleStatus: (id: number, next: Status) => void;
    onSaveDescription: (id: number, description: string) => void;
    onDelete: (id: number) => void;
    onDeleteSeries: (seriesID: string) => void;
}

export default function DayColumn({
    column,
    todos,
    highlight,
    onCycleStatus,
    onSaveDescription,
    onDelete,
    onDeleteSeries,
}: Props) {
    const { setNodeRef, isOver } = useDroppable({ id: column.key || "__none__" });

    return (
        <div className={`column${isOver ? " column-over" : ""}`} ref={setNodeRef}>
            <div className="column-head">
                <span className="column-title">{column.label}</span>
                <span className="column-count">{todos.length}</span>
            </div>
            <div className="column-body">
                {todos.map((t) => (
                    <TodoCard
                        key={t.ID}
                        todo={t}
                        highlight={highlight}
                        onCycleStatus={onCycleStatus}
                        onSaveDescription={onSaveDescription}
                        onDelete={onDelete}
                        onDeleteSeries={onDeleteSeries}
                    />
                ))}
                {todos.length === 0 ? (
                    <div className="column-empty">拖卡片到这里</div>
                ) : null}
            </div>
        </div>
    );
}
