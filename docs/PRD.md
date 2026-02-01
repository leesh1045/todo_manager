
# AI To-Do App PRD

## 1. 개요
본 문서는 AI 기반 할 일 관리 웹 애플리케이션의 제품 요구사항 정의서(PRD)이다. 사용자는 일반적인 CRUD 기능뿐 아니라 자연어 입력을 통한 AI 할 일 생성, 요약 및 분석 기능을 활용할 수 있다.

---

## 2. 목표
- 사용자가 쉽고 빠르게 할 일을 관리할 수 있는 환경 제공
- AI를 통해 입력 편의성과 생산성 향상
- 확장 가능한 구조로 향후 통계/분석 기능 추가 가능

---

## 3. 주요 기능

### 3.1 사용자 인증
- Supabase Auth 기반 이메일/비밀번호 로그인 및 회원가입
- 세션 유지 및 로그아웃
- 비밀번호 재설정

### 3.2 할 일 관리 (CRUD)
- Create: 할 일 추가
- Read: 할 일 목록 조회
- Update: 할 일 수정
- Delete: 할 일 삭제
- 필드
  - title (string, 필수)
  - description (text)
  - created_date (timestamp)
  - due_date (timestamp)
  - priority (enum: high, medium, low)
  - category (string[])
  - completed (boolean)

### 3.3 검색, 필터, 정렬
- 검색: title, description 대상
- 필터:
  - priority: high / medium / low
  - category: 업무 / 개인 / 학습 등
  - status: 진행 중 / 완료 / 지연
- 정렬:
  - priority
  - due_date
  - created_date

### 3.4 AI 할 일 생성
- 자연어 입력 → 구조화된 할 일 데이터 변환
- Google Gemini API 사용
- 예시 입력:
  - "내일 오전 10시에 팀 회의 준비"
- 예시 출력(JSON):
```
{
  "title": "팀 회의 준비",
  "description": "내일 오전 10시에 있을 팀 회의를 위해 자료 작성하기",
  "created_date": "2026-01-27 09:00",
  "due_date": "2026-01-28 10:00",
  "priority": "high",
  "category": ["업무"],
  "completed": false
}
```

### 3.5 AI 요약 및 분석
- 일일 요약
  - 오늘 완료된 항목
  - 남은 작업 요약
- 주간 요약
  - 전체 작업 수
  - 완료율
  - 카테고리별 분포

---

## 4. 화면 구성

### 4.1 로그인/회원가입 화면
- 이메일 입력
- 비밀번호 입력
- 회원가입 / 로그인 버튼
- 비밀번호 찾기

### 4.2 할 일 관리 메인 화면
- 상단: 사용자 정보 / 로그아웃
- 할 일 추가 폼
- 검색창
- 필터 및 정렬 드롭다운
- 할 일 리스트
- AI 할 일 생성 입력창
- AI 요약 및 분석 버튼

### 4.3 통계 및 분석 화면 (확장)
- 주간 완료율 차트
- 카테고리별 파이 차트
- 일별 작업량 그래프

---

## 5. 기술 스택

### 프론트엔드
- Next.js (App Router)
- Tailwind CSS
- Shadcn/ui

### 백엔드
- Supabase (PostgreSQL, Auth, Storage)
- API Routes (Next.js)

### AI
- Supabase AI SDK
- Google Gemini API

---

## 6. 데이터 구조 (Supabase)

### 6.1 users 테이블
- id (uuid, PK)
- email (text)
- created_at (timestamp)

### 6.2 todos 테이블
- id (uuid, PK)
- user_id (uuid, FK → users.id)
- title (text, not null)
- description (text)
- created_date (timestamp, default now())
- due_date (timestamp)
- priority (text)
- category (text[])
- completed (boolean, default false)

---

## 7. API 설계 (초안)

### 7.1 인증
- POST /auth/login
- POST /auth/signup
- POST /auth/logout

### 7.2 할 일
- GET /api/todos
- POST /api/todos
- PUT /api/todos/{id}
- DELETE /api/todos/{id}

### 7.3 AI
- POST /api/ai/create-todo
- POST /api/ai/summary

---

## 8. 비기능 요구사항
- 응답 속도: 2초 이내
- 모바일 반응형 UI
- 접근성 고려 (WCAG 2.1 AA)
- 보안: RLS 적용, JWT 기반 인증

---

## 9. 향후 확장
- 캘린더 연동
- 푸시 알림
- 팀 협업 기능
- 다국어 지원

---

작성일: 2026-01-27
버전: v1.0
