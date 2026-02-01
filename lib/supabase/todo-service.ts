import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Todo, TodoPriority } from "@/components/todo/TodoCard";

export type TodoFilter = {
    status: "all" | "active" | "completed";
    priority: "all" | TodoPriority;
    query: string;
};

export type TodoSort = "created_date" | "due_date" | "priority";

const priorityRank: Record<TodoPriority, number> = {
    high: 3,
    medium: 2,
    low: 1,
};

// Todo DB 타입 (Supabase 리턴값)
type TodoRow = {
    id: string;
    user_id: string;
    title: string;
    description: string | null;
    created_date: string;
    due_date: string | null;
    priority: string;
    category: string[] | null;
    completed: boolean;
    deleted_at: string | null;
};

// DB Row -> UI Model 변환
const mapRowToTodo = (row: TodoRow): Todo => ({
    id: row.id,
    title: row.title,
    description: row.description,
    createdDate: new Date(row.created_date).toISOString().split("T")[0], // YYYY-MM-DD
    dueDate: row.due_date ? new Date(row.due_date).toISOString().slice(0, 16) : undefined,
    priority: row.priority as TodoPriority,
    category: row.category ?? [],
    completed: row.completed,
});

export const todoService = {
    // 할 일 목록 조회
    async fetchTodos(sort: TodoSort = "created_date") {
        const supabase = createSupabaseBrowserClient();

        // 삭제되지 않은(deleted_at is null) 항목만 조회
        let query = supabase
            .from("todos")
            .select("*")
            .is("deleted_at", null);

        // 정렬 적용
        if (sort === "created_date") {
            query = query.order("created_date", { ascending: false });
        } else if (sort === "due_date") {
            // 마감일 순 (마감일 없는 경우 뒤로) -> Supabase nullsLast 지원 여부 확인 필요, 기본적으로 오름차순 시 null이 뒤에 옴
            query = query.order("due_date", { ascending: true, nullsFirst: false });
        } else if (sort === "priority") {
            // 우선순위 정렬은 SQL에서 복잡하므로 클라이언트에서 처리하거나, 
            // created_date로 1차 정렬 후 클라이언트에서 2차 정렬 권장. 여기선 created_date 기본.
            query = query.order("created_date", { ascending: false });
        }

        const { data, error } = await query;

        if (error) throw error;

        let todos = (data as TodoRow[]).map(mapRowToTodo);

        // 우선순위 정렬 (High -> Medium -> Low)
        if (sort === "priority") {
            todos.sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);
        }

        return todos;
    },

    // 할 일 생성
    async createTodo(todo: {
        title: string;
        description?: string;
        dueDate?: string;
        priority: TodoPriority;
        category?: string[];
    }) {
        const supabase = createSupabaseBrowserClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) throw new Error("로그인이 필요합니다.");

        try {
            const { data, error } = await supabase
                .from("todos")
                .insert({
                    user_id: user.id,
                    title: todo.title,
                    description: todo.description,
                    due_date: todo.dueDate ? new Date(todo.dueDate).toISOString() : null,
                    priority: todo.priority,
                    category: todo.category,
                })
                .select()
                .single();

            if (error) throw error;
            return mapRowToTodo(data as TodoRow);
        } catch (error: any) {
            // Foreign Key Violation (missing user in public.users)
            if (error.code === "23503") {
                // Try to create the user profile
                const { error: profileError } = await supabase.from("users").insert({
                    id: user.id,
                    email: user.email,
                });

                if (!profileError) {
                    // Retry Todo Creation
                    const { data, error: retryError } = await supabase
                        .from("todos")
                        .insert({
                            user_id: user.id,
                            title: todo.title,
                            description: todo.description,
                            due_date: todo.dueDate ? new Date(todo.dueDate).toISOString() : null,
                            priority: todo.priority,
                            category: todo.category,
                        })
                        .select()
                        .single();

                    if (retryError) throw retryError;
                    return mapRowToTodo(data as TodoRow);
                }
            }
            throw error;
        }
    },

    // 할 일 수정
    async updateTodo(id: string, updates: Partial<Omit<Todo, "id" | "createdDate">>) {
        const supabase = createSupabaseBrowserClient();

        const dbUpdates: any = {};
        if (updates.title !== undefined) dbUpdates.title = updates.title;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.dueDate !== undefined) dbUpdates.dueDate = updates.dueDate ? new Date(updates.dueDate).toISOString() : null;
        if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.completed !== undefined) dbUpdates.completed = updates.completed;

        // dueDate 필드명 매핑 (CamelCase -> SnakeCase)
        if (dbUpdates.dueDate) {
            dbUpdates.due_date = dbUpdates.dueDate;
            delete dbUpdates.dueDate;
        }

        const { data, error } = await supabase
            .from("todos")
            .update(dbUpdates)
            .eq("id", id)
            .select()
            .single();

        if (error) throw error;
        return mapRowToTodo(data as TodoRow);
    },

    // 완료 상태 토글
    async toggleComplete(id: string, currentStatus: boolean) {
        return this.updateTodo(id, { completed: !currentStatus });
    },

    // 소프트 삭제 (휴지통으로 이동)
    async softDeleteTodo(id: string) {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase
            .from("todos")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", id);

        if (error) throw error;
    },

    // 삭제 복구 (실행 취소)
    async restoreTodo(id: string) {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase
            .from("todos")
            .update({ deleted_at: null })
            .eq("id", id);

        if (error) throw error;
    }
};
