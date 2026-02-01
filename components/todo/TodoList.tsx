// 할 일 목록을 리스트 형태로 보여주는 컴포넌트
/**
 * 할 일 목록을 카드 리스트 형태로 표시합니다.
 * @param props - 할 일 배열과 상호작용 콜백, 빈 상태 메시지
 */
import type { Todo } from "./TodoCard";
import { TodoCard } from "./TodoCard";

export type TodoListProps = {
  todos: Todo[];
  onToggleComplete?: (id: string) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (id: string) => void;
  emptyMessage?: string;
};

export const TodoList = ({
  todos,
  onToggleComplete,
  onEdit,
  onDelete,
  emptyMessage = "아직 등록된 할 일이 없습니다. 첫 번째 할 일을 추가해 보세요!",
}: TodoListProps) => {
  if (!todos || todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/40 p-6 text-center">
        <p className="text-sm font-medium text-muted-foreground">할 일이 비어 있습니다</p>
        <p className="text-xs text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {todos.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onToggleComplete={onToggleComplete}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};

