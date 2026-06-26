// 클라이언트/서버 공용 순수 데이터 모듈 (fs 등 서버 전용 의존성 없음)

export interface Category {
  code: string;
  name: string;
  tags: string[];
}

// 명세 6.4 카테고리 체계 (대분류 → 세부 태그). 차별화 전략상 목적형(JOB/CERT/LANG/DEV/STARTUP/CONTEST) 우선.
export const CATEGORIES: Category[] = [
  { code: "JOB", name: "취업", tags: ["공기업", "대기업", "공무원", "면접스터디", "자소서첨삭", "NCS", "인적성"] },
  { code: "CERT", name: "자격증", tags: ["정보처리기사", "SQLD", "ADsP", "한국사", "컴활1급", "전기기사", "토익"] },
  { code: "LANG", name: "어학", tags: ["TOEIC", "OPIc", "JLPT", "HSK", "회화", "토익스피킹"] },
  { code: "DEV", name: "개발", tags: ["Python", "C++", "Java", "백엔드/서버", "네트워크", "AI/ML", "알고리즘", "프론트엔드", "앱"] },
  { code: "STARTUP", name: "창업", tags: ["아이템발굴", "IR/투자", "팀빌딩", "정부지원사업", "린스타트업", "사이드프로젝트"] },
  { code: "CONTEST", name: "공모전", tags: ["해커톤", "아이디어공모", "디자인공모", "논문", "데이터분석대회"] },
  { code: "EXERCISE", name: "운동", tags: ["러닝", "헬스", "클라이밍", "풋살", "배드민턴", "요가"] },
  { code: "READING", name: "독서", tags: ["독서모임", "글쓰기", "인문학", "경제/경영서"] },
  { code: "HOBBY", name: "취미/기타", tags: ["사진", "악기/합주", "보드게임", "전시/문화"] },
];

export const CATEGORY_MAP: Record<string, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.code, c])
);

export function categoryName(code: string): string {
  return CATEGORY_MAP[code]?.name ?? code;
}

// 세종특별자치시 행정동/읍·면 (시드용 일부)
export interface Region {
  id: string;
  name: string;
}

export const REGIONS: Region[] = [
  { id: "jochiwon", name: "조치원읍" },
  { id: "dodam", name: "도담동" },
  { id: "areum", name: "아름동" },
  { id: "jongchon", name: "종촌동" },
  { id: "goun", name: "고운동" },
  { id: "saerom", name: "새롬동" },
  { id: "hansol", name: "한솔동" },
  { id: "naseong", name: "나성동" },
  { id: "dajeong", name: "다정동" },
  { id: "boram", name: "보람동" },
  { id: "sodam", name: "소담동" },
  { id: "bangok", name: "반곡동" },
  { id: "daepyeong", name: "대평동" },
  { id: "yeonseo", name: "연서면" },
];

export const REGION_MAP: Record<string, Region> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
);

export function regionName(id?: string): string {
  if (!id) return "지역 무관";
  return REGION_MAP[id]?.name ?? id;
}

export const GROUP_TYPES: { code: string; name: string }[] = [
  { code: "STUDY", name: "스터디" },
  { code: "MEETUP", name: "모임" },
  { code: "PROJECT", name: "사이드프로젝트" },
  { code: "CONTEST_TEAM", name: "공모전 팀" },
];

export function groupTypeName(code: string): string {
  return GROUP_TYPES.find((t) => t.code === code)?.name ?? code;
}
