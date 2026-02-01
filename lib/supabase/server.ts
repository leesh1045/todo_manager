// 서버 컴포넌트에서 사용하는 Supabase 클라이언트 초기화
/**
 * 서버 컴포넌트/서버 액션용 Supabase 서버 클라이언트를 생성합니다.
 * 쿠키 기반 세션 동기화를 위해 Next.js cookies()와 @supabase/ssr를 사용합니다.
 */

import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"

export const createSupabaseServerClient = async () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Supabase 환경변수가 설정되지 않았습니다. NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 확인하세요."
    )
  }

  const cookieStore = await cookies()

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // 서버 컴포넌트에서 setAll이 호출될 수 있으나, 해당 컨텍스트에서는 쿠키 설정이 불가능할 수 있습니다.
          // 필요한 경우 서버 액션 또는 Route Handler에서 처리하세요.
        }
      },
    },
  })
}

