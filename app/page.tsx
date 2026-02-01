// AI 할일 관리 웹서비스 메인 화면(목록/폼/검색/필터/정렬/사용자/로그아웃)을 구성하는 페이지
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner"; // Sonner toast 사용 (없으면 설치 필요, shadcn/ui 기본)

import { useAuth } from "@/components/auth/auth-provider";
import { todoService, TodoSort } from "@/lib/supabase/todo-service";
import { TodoForm } from "@/components/todo/TodoForm";
import { TodoList } from "@/components/todo/TodoList";
import type { Todo, TodoPriority } from "@/components/todo/TodoCard";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

type StatusFilter = "all" | "active" | "completed";
type PriorityFilter = "all" | TodoPriority;

const parseCategories = (categoryText?: string) => {
  if (!categoryText) return [];
  return categoryText
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
};

export default function Home() {
  const router = useRouter();
  const { user, signOut, isLoading: isAuthLoading } = useAuth();

  // Data State
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // UI State
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [sortKey, setSortKey] = useState<TodoSort>("created_date");

  // Initial Fetch
  const fetchTodos = async () => {
    if (!user) return;
    setIsLoadingData(true);
    try {
      const data = await todoService.fetchTodos(sortKey);
      setTodos(data);
      setError(null);

    } catch (err: any) {
      console.error("데이터 로딩 실패:", err);
      // 상세 에러 메시지 표시
      setError(err.message || "할 일 목록을 불러오는데 실패했습니다.");
    } finally {

      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchTodos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, sortKey]);

  // Filter Logic (Client-side for responsiveness on small datasets)
  const filteredTodos = useMemo(() => {
    return todos.filter((todo) => {
      // 1. Search Query
      if (query) {
        const q = query.toLowerCase();
        const inTitle = todo.title.toLowerCase().includes(q);
        const inDesc = (todo.description || "").toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      // 2. Status Filter
      if (statusFilter === "active" && todo.completed) return false;
      if (statusFilter === "completed" && !todo.completed) return false;
      // 3. Priority Filter
      if (priorityFilter !== "all" && todo.priority !== priorityFilter) return false;

      return true;
    });
  }, [todos, query, statusFilter, priorityFilter]);

  const activeCount = useMemo(() => todos.filter((t) => !t.completed).length, [todos]);
  const completedCount = useMemo(() => todos.filter((t) => t.completed).length, [todos]);

  // Actions
  const handleCreate = async (values: any) => {
    try {
      const category = parseCategories(values.categoryText);
      const newTodo = await todoService.createTodo({
        title: values.title,
        description: values.description,
        dueDate: values.dueDate,
        priority: values.priority,
        category,
      });
      setTodos((prev) => [newTodo, ...prev]);
      toast.success("할 일이 추가되었습니다.");
    } catch (err) {
      console.error("Create Todo Error Details:", JSON.stringify(err, null, 2));
      toast.error("할 일 추가 실패");
    }
  };

  const handleUpdate = async (values: any) => {
    if (!editingTodo) return;
    try {
      const category = parseCategories(values.categoryText);
      const updated = await todoService.updateTodo(editingTodo.id, {
        title: values.title,
        description: values.description,
        dueDate: values.dueDate,
        priority: values.priority,
        category,
      });
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditingTodo(null);
      toast.success("할 일이 수정되었습니다.");
    } catch (err) {
      console.error(err);
      toast.error("수정 실패");
    }
  };

  const handleSubmitTodo = (values: any) => {
    if (editingTodo) {
      handleUpdate(values);
    } else {
      handleCreate(values);
    }
  };

  const handleToggleComplete = async (id: string) => {
    const target = todos.find((t) => t.id === id);
    if (!target) return;

    // Optimistic Update
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

    try {
      await todoService.toggleComplete(id, target.completed);
    } catch (err) {
      // Revert on failure
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: target.completed } : t))
      );
      toast.error("상태 변경 실패");
    }
  };

  const handleDelete = async (id: string) => {
    // Optimistic Delete
    const targetFn = todos.find((t) => t.id === id);
    if (!targetFn) return;

    if (!confirm("이 할 일을 휴지통으로 이동하시겠습니까?")) return;

    setTodos((prev) => prev.filter((t) => t.id !== id));

    try {
      await todoService.softDeleteTodo(id);

      // Undo Toast
      toast("할 일이 휴지통으로 이동되었습니다.", {
        action: {
          label: "실행 취소",
          onClick: async () => {
            try {
              await todoService.restoreTodo(id);
              setTodos((prev) => [targetFn, ...prev]); // Simply add back, real ordering happens on refresh or sort
              // Re-fetch to respect sort order properly if needed, but append to top is UX friendly for 'undo'
              fetchTodos();
            } catch (e) {
              toast.error("복구 실패");
            }
          },
        },
      });
    } catch (err) {
      setTodos((prev) => [...prev, targetFn]); // Revert
      toast.error("삭제 실패");
    }
  };

  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Loading States
  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">로그인 상태 확인 중...</p>
        </div>
      </div>
    );
  }

  // Provider handles redirect, but purely for type safety
  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <span className="text-sm font-bold">AI</span>
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">AI 할일 관리자</div>
              <div className="truncate text-xs text-muted-foreground">오늘의 할 일을 빠르게 정리해 보세요</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <Badge variant="outline" className="text-xs">
                미완료 {activeCount}
              </Badge>
              <Badge variant="outline" className="text-xs">
                완료 {completedCount}
              </Badge>
            </div>

            <div className="flex items-center gap-2 rounded-full border bg-card px-2 py-1">
              <Avatar size="sm">
                <AvatarFallback>{user.email?.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="hidden max-w-[180px] sm:block">
                <div className="truncate text-xs font-medium text-foreground">
                  {user.user_metadata?.name || "사용자"}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">{user.email}</div>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={() => signOut()}>
              로그아웃
            </Button>
          </div>
        </div>
      </header>

      {/* 툴바 */}
      <section className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="할 일을 검색하세요 (제목/설명)"
              className="h-9"
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuery("")}
                className="shrink-0"
              >
                초기화
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* 필터/정렬 메뉴는 기존과 동일하게 유지 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  상태: {statusFilter === "all" ? "전체" : statusFilter === "active" ? "미완료" : "완료"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>상태 필터</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                  <DropdownMenuRadioItem value="all">전체</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="active">미완료</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="completed">완료</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  우선순위: {priorityFilter === "all" ? "전체" : priorityFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>우선순위 필터</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as PriorityFilter)}>
                  <DropdownMenuRadioItem value="all">전체</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="high">높음</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="medium">보통</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="low">낮음</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  정렬: {sortKey === "created_date" ? "생성일" : sortKey === "due_date" ? "마감일" : "우선순위"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>정렬 기준</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={sortKey} onValueChange={(v) => setSortKey(v as TodoSort)}>
                  <DropdownMenuRadioItem value="created_date">생성일</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="due_date">마감일</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="priority">우선순위</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </section>

      {/* 본문 */}
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="lg:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {editingTodo ? "할 일 수정" : "할 일 추가"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  제목은 필수이며, 우선순위/마감일/카테고리를 설정할 수 있어요.
                </p>
              </div>
            </div>

            <TodoForm
              mode={editingTodo ? "edit" : "create"}
              initialTodo={editingTodo ?? undefined}
              onSubmit={handleSubmitTodo}
              onCancel={editingTodo ? () => setEditingTodo(null) : undefined}
            />
          </section>

          <section className="lg:col-span-8">
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>오류 발생</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-foreground">할 일 목록</h2>
                <p className="text-xs text-muted-foreground">
                  총 {filteredTodos.length}개
                  {isLoadingData && " (로딩 중...)"}
                </p>
              </div>
            </div>

            <TodoList
              todos={filteredTodos}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEdit}
              onDelete={handleDelete}
              emptyMessage={isLoadingData ? "데이터를 불러오는 중입니다..." : "조건에 맞는 할 일이 없습니다."}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

