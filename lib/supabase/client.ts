// 클라이언트 컴포넌트에서 사용하는 Supabase 클라이언트 초기화
/**
 * 클라이언트 컴포넌트용 Supabase 브라우저 클라이언트를 생성합니다.
 * NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 환경변수를 사용합니다.
 */

import { createBrowserClient } from "@supabase/ssr"

export const createSupabaseBrowserClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase 환경변수가 설정되지 않았습니다. NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 확인하세요."
    )
  }

  return createBrowserClient(supabaseUrl, supabaseKey)
}

