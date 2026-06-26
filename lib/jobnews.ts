// 청년 취업에 도움이 되는 소식/인사이트 샘플 풀 (클라이언트/서버 공용 순수 데이터)
// NOTE: MVP에서는 큐레이션된 샘플 데이터를 사용자 관심사로 개인화(룰 기반)합니다.
//       실제 운영 시 외부 채용 뉴스 API + LLM 요약/분류로 교체할 수 있습니다.
export interface JobNews {
  id: string;
  title: string;
  summary: string;
  categoryCodes: string[]; // 관련 분야(사용자 목적과 매칭). []이면 일반 소식
  tag: string;
  source: string;
}

export const JOB_NEWS: JobNews[] = [
  { id: "n1", title: "공공기관 채용, NCS 직무능력 비중 확대", summary: "최근 공공기관 채용에서 직무능력(NCS) 평가 비중이 커지는 추세. 모듈형 기출 반복이 합격률을 좌우합니다.", categoryCodes: ["JOB"], tag: "채용 트렌드", source: "취업 인사이트" },
  { id: "n2", title: "직무 중심 수시채용 확대", summary: "대기업·중견기업의 수시·상시채용 전환이 이어지며, 직무 경험을 구체적으로 정리한 자소서·포트폴리오 중요도가 높아졌습니다.", categoryCodes: ["JOB"], tag: "채용 트렌드", source: "취업 인사이트" },
  { id: "n3", title: "정보처리기사 실기, 데이터·네트워크 비중↑", summary: "실기에서 SQL·네트워크·보안 영역 출제 비중이 높아지는 흐름. 최신 기출 중심 학습을 추천합니다.", categoryCodes: ["CERT", "DEV"], tag: "자격증", source: "자격증 동향" },
  { id: "n4", title: "데이터 자격증 가산점 인정 확대", summary: "SQLD·ADsP 등 데이터 자격이 직무 가산점으로 인정되는 채용이 늘고 있습니다.", categoryCodes: ["CERT"], tag: "자격증", source: "자격증 동향" },
  { id: "n5", title: "어학 성적 유효기간(2년) 관리 팁", summary: "토익·토스·OPIc 성적은 2년 유효. 지원 시즌을 역산해 응시 일정을 잡으면 유리합니다.", categoryCodes: ["LANG"], tag: "어학", source: "취업 인사이트" },
  { id: "n6", title: "일본어 역량, IT·글로벌 직무 우대", summary: "JLPT N2 이상 보유 시 일본계·글로벌 IT 직무에서 우대받는 사례가 늘고 있습니다.", categoryCodes: ["LANG", "DEV"], tag: "어학", source: "취업 인사이트" },
  { id: "n7", title: "백엔드 신입 요구 스택 변화", summary: "클라우드(AWS)·컨테이너(Docker)·CI/CD 경험을 요구하는 신입 공고가 증가. 사이드 프로젝트 배포 경험이 강점이 됩니다.", categoryCodes: ["DEV"], tag: "개발 직무", source: "기술 채용 리포트" },
  { id: "n8", title: "AI·데이터 직무, 포트폴리오 중시", summary: "정량 성과가 드러나는 프로젝트·공모전 이력이 서류 통과율을 높입니다.", categoryCodes: ["DEV", "CONTEST"], tag: "개발 직무", source: "기술 채용 리포트" },
  { id: "n9", title: "청년 창업 지원사업 모집 시즌", summary: "예비창업패키지·청년창업사관학교 등 정부 지원사업 모집 시즌. 사업계획서 사전 준비가 핵심입니다.", categoryCodes: ["STARTUP"], tag: "창업 지원", source: "창업 지원 소식" },
  { id: "n10", title: "세종 지역 창업 보육·자금 지원", summary: "세종창조경제혁신센터 등 지역 기관의 보육·자금 지원 프로그램으로 초기 비용을 줄일 수 있습니다.", categoryCodes: ["STARTUP"], tag: "창업 지원", source: "세종 청년" },
  { id: "n11", title: "공공데이터 활용 공모전 다수 진행", summary: "공공데이터 아이디어·분석 공모전이 연중 다수 진행. 팀 단위 참여가 수상 확률을 높입니다.", categoryCodes: ["CONTEST"], tag: "공모전", source: "공모전 캘린더" },
  { id: "n12", title: "해커톤 수상 이력의 차별화 효과", summary: "해커톤·개발 공모전 수상 경력은 개발 직무 서류에서 강력한 차별화 포인트가 됩니다.", categoryCodes: ["CONTEST", "DEV"], tag: "공모전", source: "공모전 캘린더" },
  { id: "n13", title: "세종 청년 일자리센터 프로그램", summary: "채용설명회·취업특강·1:1 컨설팅을 무료로 이용할 수 있습니다. 정기 일정을 확인해 보세요.", categoryCodes: [], tag: "지역 지원", source: "세종 청년 일자리센터" },
  { id: "n14", title: "국민취업지원제도 활용 확인", summary: "구직 청년은 국민취업지원제도를 통해 취업지원서비스와 수당 지원 대상인지 확인해 보세요.", categoryCodes: [], tag: "정부 지원", source: "고용노동부" },
];
