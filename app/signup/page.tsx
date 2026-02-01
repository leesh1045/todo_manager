// 사용자의 이름, 이메일, 비밀번호로 회원가입할 수 있는 화면
"use client";

/**
 * AI 할일 관리 웹서비스의 회원가입 페이지를 렌더링합니다.
 * 이름, 이메일, 비밀번호 입력 폼과 Supabase Auth 회원가입 기능을 포함합니다.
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

// 비밀번호 최소 길이 검증 (최소 6자)
const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

export const SignupPage = () => {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    // 유효성 검사
    if (!name.trim()) {
      setError("이름을 입력해주세요.");
      return;
    }

    if (!email.trim()) {
      setError("이메일을 입력해주세요.");
      return;
    }

    if (!isValidEmail(email)) {
      setError("올바른 이메일 형식이 아닙니다.");
      return;
    }

    if (!password) {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    if (!isValidPassword(password)) {
      setError("비밀번호는 최소 6자 이상이어야 합니다.");
      return;
    }

    if (password !== confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();

      // Supabase Auth 회원가입
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            name: name.trim(),
          },
        },
      });

      if (signUpError) {
        // Supabase 오류 메시지를 사용자 친화적으로 변환
        let errorMessage = "회원가입 중 오류가 발생했습니다. 다시 시도해주세요.";

        if (signUpError.message.includes("already registered")) {
          errorMessage = "이미 등록된 이메일입니다. 로그인을 시도해주세요.";
        } else if (signUpError.message.includes("invalid email")) {
          errorMessage = "올바른 이메일 형식이 아닙니다.";
        } else if (signUpError.message.includes("password")) {
          errorMessage = "비밀번호가 너무 짧거나 약합니다.";
        } else {
          // 원본 메시지가 한글이거나 더 명확한 경우 사용
          errorMessage = signUpError.message;
        }

        setError(errorMessage);
        setIsSubmitting(false);
        return;
      }

      // 회원가입 성공 처리
      if (data.user) {
        // 이메일 확인이 필요한 경우 (Supabase 설정에 따라)
        // 일반적으로 Supabase는 이메일 확인을 요구하므로 안내 메시지 표시
        setSuccessMessage(
          "회원가입이 완료되었습니다! 이메일을 확인하여 계정을 활성화해주세요. 확인 후 로그인해주세요."
        );

        // 3초 후 로그인 페이지로 이동
        setTimeout(() => {
          router.push("/login");
        }, 3000);
      }
    } catch (err) {
      console.error("회원가입 오류:", err);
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

        {/* 회원가입 카드 영역 */}
        <div className="w-full max-w-md flex-1">
          <Card className="backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">회원가입</CardTitle>
                  <CardDescription className="mt-1">
                    새 계정을 만들고 AI 할일 관리 서비스를 시작하세요.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* 성공 메시지 */}
              {successMessage && (
                <Alert className="mb-4 border-green-500/50 bg-green-50 dark:bg-green-950/20">
                  <AlertTitle className="text-green-700 dark:text-green-400">
                    회원가입 완료
                  </AlertTitle>
                  <AlertDescription className="text-green-600 dark:text-green-300">
                    {successMessage}
                  </AlertDescription>
                </Alert>
              )}

              {/* 오류 메시지 */}
              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTitle>오류</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-1.5">
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-foreground"
                  >
                    이름
                  </label>
                  <InputGroup>
                    <InputGroupInput
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="홍길동"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      disabled={isSubmitting}
                    />
                  </InputGroup>
                </div>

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
                      autoComplete="new-password"
                      placeholder="최소 6자 이상"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      disabled={isSubmitting}
                      minLength={6}
                    />
                  </InputGroup>
                  <p className="text-[10px] text-muted-foreground">
                    비밀번호는 최소 6자 이상이어야 합니다.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirmPassword"
                    className="block text-xs font-medium text-foreground"
                  >
                    비밀번호 확인
                  </label>
                  <InputGroup>
                    <InputGroupInput
                      id="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="비밀번호를 다시 입력하세요"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      disabled={isSubmitting}
                      minLength={6}
                    />
                  </InputGroup>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    이미 계정이 있으신가요?
                  </span>
                  <Link
                    href="/login"
                    className="font-medium text-primary hover:underline"
                  >
                    로그인 하기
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
                      회원가입 중...
                    </span>
                  ) : (
                    "회원가입"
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

export default SignupPage;
