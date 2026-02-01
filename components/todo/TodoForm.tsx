// 할 일을 추가하거나 수정하는 폼 컴포넌트
/**
 * 할 일을 추가하거나 수정하기 위한 입력 폼을 제공합니다.
 * @param props - 초기 할 일 값, 제출/취소 콜백, 제출 상태
 */
"use client";

import { useEffect, useState } from "react";
import { Wand2, Loader2 } from "lucide-react"; // Import icons
import { toast } from "sonner"; // Assuming sonner is used for toasts based on package.json

import type { Todo, TodoPriority } from "./TodoCard";

export type TodoFormValues = {
  title: string;
  description?: string;
  dueDate?: string;
  priority: TodoPriority;
  categoryText?: string;
};

export type TodoFormProps = {
  mode?: "create" | "edit";
  initialTodo?: Partial<Todo>;
  onSubmit: (values: TodoFormValues) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
};

export const TodoForm = ({
  mode = "create",
  initialTodo,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: TodoFormProps) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TodoPriority>("medium");
  const [categoryText, setCategoryText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (!initialTodo) return;

    setTitle(initialTodo.title ?? "");
    setDescription(initialTodo.description ?? "");
    setDueDate(initialTodo.dueDate ?? "");
    setPriority(initialTodo.priority ?? "medium");
    setCategoryText(initialTodo.category?.join(", ") ?? "");
  }, [initialTodo]);

  const handleMagicGenerate = async () => {
    if (!title.trim()) {
      toast.error("할 일 내용을 입력해주세요.");
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch("/api/todos/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: title }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate todo");
      }

      const data = await response.json();

      // Update form fields with AI generated data
      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.due_date) {
        // AI format YYYY-MM-DD
        // Input type="datetime-local" needs YYYY-MM-DDThh:mm
        let dueDateTime = data.due_date;
        if (data.due_time) {
          dueDateTime += `T${data.due_time}`;
        } else {
          // If no time, maybe set to end of day or keeping it just date depending on valid format?
          // datetime-local expects T. If only date is present, likely need to decide a time or just set date part if input supports date only?
          // But existing input is type="datetime-local". 
          // Let's assume we create a ISO like string.
          dueDateTime += "T23:59"; // Default end of day? Or just 09:00?
          // Or better, if time is missing, user can fill it. But request said "시간이 누락된 경우 기본값 설정".
        }
        setDueDate(dueDateTime);
      }
      if (data.priority) setPriority(data.priority);
      if (data.category && typeof data.category === 'string') {
        setCategoryText(data.category);
      } else if (Array.isArray(data.category)) {
        setCategoryText(data.category.join(", "));
      }

      toast.success("AI가 할 일 정보를 채웠습니다!");

    } catch (error) {
      console.error(error);
      toast.error("AI 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!title.trim()) {
      // TODO: UI 레벨의 에러 표시와 연동 가능
      return;
    }

    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      dueDate: dueDate || undefined,
      priority,
      categoryText: categoryText.trim() || undefined,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="todo-title" className="text-xs font-medium text-foreground">
          제목
        </label>
        <div className="flex gap-2">
          <input
            id="todo-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="예: 내일 오전 10시 팀 회의 준비"
            className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            required
          />
          <button
            type="button"
            onClick={handleMagicGenerate}
            disabled={isGenerating || !title.trim()}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9"
            title="AI로 내용 자동 채우기"
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="todo-description" className="text-xs font-medium text-foreground">
          상세 설명
        </label>
        <textarea
          id="todo-description"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="할 일을 더 자세히 적어주세요."
          className="min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="todo-due-date" className="text-xs font-medium text-foreground">
            마감일
          </label>
          <input
            id="todo-due-date"
            name="dueDate"
            type="datetime-local"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-foreground">우선순위</span>
          <div className="inline-flex h-9 items-center gap-1 rounded-md border border-input bg-background p-1">
            {(["high", "medium", "low"] as TodoPriority[]).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setPriority(value)}
                className={`flex-1 rounded-sm px-2 text-xs font-medium transition ${priority === value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/60"
                  }`}
              >
                {value === "high" && "높음"}
                {value === "medium" && "보통"}
                {value === "low" && "낮음"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="todo-category" className="text-xs font-medium text-foreground">
            카테고리
          </label>
          <input
            id="todo-category"
            name="category"
            value={categoryText}
            onChange={(event) => setCategoryText(event.target.value)}
            placeholder="업무, 개인, 학습"
            className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
          <p className="text-[10px] text-muted-foreground">
            여러 개의 카테고리는 쉼표(,)로 구분해 입력하세요.
          </p>
        </div>
      </div>

      <div className="mt-2 flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium text-muted-foreground hover:bg-muted/60"
          >
            취소
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting || isGenerating}
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {mode === "create" ? "할 일 추가" : "할 일 수정"}
        </button>
      </div>
    </form>
  );
};

