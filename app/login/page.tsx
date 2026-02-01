// 사용자의 이메일과 비밀번호로 로그인할 수 있는 화면
"use client";

/**
 * AI 할일 관리 웹서비스의 로그인 페이지를 렌더링합니다.
 * 서비스 로고, 소개 문구, 이메일/비밀번호 입력 폼, 회원가입 링크를 포함합니다.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";

const PAGE_TITLE = "AI 할일 관리자";
const PAGE_DESCRIPTION =
  "자연어로 할 일을 추가하고, AI 요약으로 하루를 정리해 보세요.";

// 이메일 형식 검증 함수
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const LoginPage = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    // 기본 유효성 검사
    if (!email.trim()) {
      setError("이메일을 입력해주세요.");
      return;
    }

    if (!isValidEmail(email.trim())) {
      setError("올바른 이메일 형식이 아닙니다.");
      return;
    }

    if (!password || password.trim().length === 0) {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      // Supabase Auth 로그인
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (signInError) {
        // Supabase 오류 메시지를 사용자 친화적으로 변환
        let errorMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";

        if (signInError.message.includes("Invalid login credentials")) {
          errorMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";
        } else if (signInError.message.includes("Email not confirmed")) {
          errorMessage = "이메일 인증이 완료되지 않았습니다. 이메일을 확인해주세요.";
        } else if (signInError.message.includes("Too many requests")) {
          errorMessage = "너무 많은 로그인 시도가 있었습니다. 잠시 후 다시 시도해주세요.";
        } else {
          // 원본 메시지가 더 명확한 경우 사용
          errorMessage = signInError.message;
        }

        setError(errorMessage);
        setIsSubmitting(false);
        return;
      }

      // 로그인 성공 처리
      if (data.user) {
        // 메인 페이지로 이동
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      console.error("로그인 오류:", err);
      setError("예상치 못한 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-background px-4 py-8 sm:py-10">
      <div className="mx-auto flex w-full max-w-md flex-col items-stretch gap-8 sm:max-w-5xl sm:flex-row sm:items-stretch sm:gap-10">
        {/* 브랜드 소개 영역 */}
        <div className="flex w-full flex-1 flex-col items-start justify-center gap-4 text-center sm:max-w-md sm:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-3 py-1 text-xs font-medium text-primary ring-1 ring-primary/10 sm:self-start self-center">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            AI 기반 할 일 관리
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl md:text-4xl">
              {PAGE_TITLE}
            </h1>
            <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground sm:mx-0 sm:max-w-md">
              {PAGE_DESCRIPTION}
            </p>
          </div>

          <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
            <li>• 자연어로 한 번에 할 일 추가</li>
            <li>• 오늘/이번 주 작업을 AI가 요약 정리</li>
            <li>• 우선순위와 카테고리로 중요한 일에 집중</li>
          </ul>
        </div>

        {/* 로그인 카드 영역 */}
        <div className="w-full max-w-md flex-1">
          <Card className="backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">로그인</CardTitle>
                  <CardDescription className="mt-1">
                    계정에 로그인하고 AI 할일 관리 서비스를 시작하세요.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* 오류 메시지 */}
              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTitle>로그인 실패</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-xs font-medium text-foreground"
                  >
                    이메일
                  </label>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>@</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      disabled={isSubmitting}
                    />
                  </InputGroup>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-foreground"
                  >
                    비밀번호
                  </label>
                  <InputGroup>
                    <InputGroupInput
                      id="password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="비밀번호를 입력하세요"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      disabled={isSubmitting}
                    />
                  </InputGroup>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    아직 계정이 없으신가요?
                  </span>
                  <Link
                    href="/signup"
                    className="font-medium text-primary hover:underline"
                  >
                    회원가입 하기
                  </Link>
                </div>

                <Button
                  type="submit"
                  className="mt-2 w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      로그인 중...
                    </span>
                  ) : (
                    "로그인"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

