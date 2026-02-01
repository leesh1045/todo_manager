// 개별 할 일을 카드 형태로 보여주는 컴포넌트
/**
 * 개별 할 일을 카드 형태로 표시합니다.
 * @param props - 할 일 데이터와 카드 상호작용 콜백
 */
export type TodoPriority = "high" | "medium" | "low";

export type Todo = {
  id: string;
  title: string;
  description?: string | null;
  createdDate?: string;
  dueDate?: string | null;
  priority: TodoPriority;
  category?: string[];
  completed: boolean;
};

export type TodoCardProps = {
  todo: Todo;
  onToggleComplete?: (id: string) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (id: string) => void;
};

export const TodoCard = ({ todo, onToggleComplete, onEdit, onDelete }: TodoCardProps) => {
  const handleToggle = () => {
    if (onToggleComplete) {
      onToggleComplete(todo.id);
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(todo);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(todo.id);
    }
  };

  const priorityLabel: Record<TodoPriority, string> = {
    high: "높음",
    medium: "보통",
    low: "낮음",
  };

  const priorityColor: Record<TodoPriority, string> = {
    high: "bg-red-100 text-red-700",
    medium: "bg-yellow-100 text-yellow-700",
    low: "bg-emerald-100 text-emerald-700",
  };

  return (
    <div className="flex w-full items-start justify-between gap-4 rounded-xl border bg-card p-4 shadow-sm transition hover:border-primary/50 hover:shadow-md">
      <div className="flex flex-1 items-start gap-3">
        <button
          type="button"
          onClick={handleToggle}
          aria-label={todo.completed ? "할 일 미완료로 변경" : "할 일 완료로 변경"}
          className="mt-1 h-5 w-5 shrink-0 rounded-full border border-primary/40 bg-background ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {todo.completed && <span className="block h-3 w-3 rounded-full bg-primary" />}
        </button>

        <div className="flex flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h3
              className={`text-sm font-semibold ${
                todo.completed ? "text-muted-foreground line-through" : "text-foreground"
              }`}
            >
              {todo.title}
            </h3>

            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${priorityColor[todo.priority]}`}
            >
              {priorityLabel[todo.priority]}
            </span>

            {todo.dueDate && (
              <span className="inline-flex items-center rounded-full bg-accent/10 px-2 py-0.5 text-xs text-accent-foreground">
                마감 {todo.dueDate}
              </span>
            )}
          </div>

          {todo.description && (
            <p className="line-clamp-2 text-xs text-muted-foreground">{todo.description}</p>
          )}

          {todo.category && todo.category.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {todo.category.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center rounded-full bg-secondary/10 px-2 py-0.5 text-[11px] text-secondary-foreground"
                >
                  #{cat}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-[10px] text-muted-foreground">
          {todo.createdDate ? `생성 ${todo.createdDate}` : null}
        </span>

        <div className="flex gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={handleEdit}
              className="rounded-md px-2 py-1 text-xs text-primary hover:bg-primary/10"
            >
              수정
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-md px-2 py-1 text-xs text-destructive hover:bg-destructive/10"
            >
              삭제
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

