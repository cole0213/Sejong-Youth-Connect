import fs from "fs";
import path from "path";
import { hashPassword } from "./crypto";

// ── 타입 정의 (명세 6장 데이터 모델의 MVP 코어 일부) ──────────────────────
export interface User {
  id: string;
  email: string;
  passwordHash: string; // "salt:hash"
  nickname: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "UNDISCLOSED";
  birthDate: string; // YYYY-MM-DD (만 19세 이상만 가입)
  phone?: string;
  purposeCodes: string[]; // 앱 사용 목적(카테고리 코드)
  interestTags: string[];
  regionId?: string;
  locationShareOn: boolean; // 거주지 on/off 토글
  badges: string[]; // 예: ["SCHOOL"]
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash" | "phone">;

export interface Group {
  id: string;
  ownerId: string;
  title: string;
  type: "STUDY" | "MEETUP" | "PROJECT" | "CONTEST_TEAM";
  categoryCode: string;
  tags: string[];
  description: string;
  regionId?: string;
  isOnline: boolean;
  capacity: number;
  requiredTags: string[]; // 모집 요건(필요 스펙) — 역매칭 기준
  recruitStatus: "OPEN" | "FULL" | "CLOSED" | "ENDED";
  createdAt: string;
}

export interface Membership {
  id: string;
  groupId: string;
  userId: string;
  role: "OWNER" | "MEMBER";
  joinedAt: string;
}

export interface Application {
  id: string;
  groupId: string;
  applicantId: string;
  message?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export interface Invite {
  id: string;
  groupId: string;
  inviteeId: string;
  status: "SENT" | "ACCEPTED" | "DECLINED";
  createdAt: string;
}

export interface Message {
  id: string;
  groupId: string;
  userId: string;
  body: string;
  createdAt: string;
}

export interface RequiredSpec {
  id: string;
  userId: string;
  categoryCode: string;
  tags: string[];
  regionId?: string;
  note?: string;
  receiveOn: boolean; // 역제안 수신 on/off
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: "INVITE" | "APPLICATION" | "APPROVED" | "REJECTED" | "NOTICE";
  text: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

// 내가 신청한 시험·공모전 D-day
export interface DDay {
  id: string;
  userId: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: "EXAM" | "CONTEST" | "ETC";
  createdAt: string;
}

// 게시판 글(공지·게시물) — 채팅(messages)과 별개
export interface Post {
  id: string;
  groupId: string;
  userId: string;
  body: string;
  createdAt: string;
}

// 채팅 읽음 추적: (groupId, userId)별 마지막으로 읽은 시각
export interface ChatRead {
  groupId: string;
  userId: string;
  lastReadAt: string;
}

interface DB {
  counters: Record<string, number>;
  users: User[];
  groups: Group[];
  memberships: Membership[];
  applications: Application[];
  invites: Invite[];
  messages: Message[]; // 채팅
  posts: Post[]; // 게시판
  chatReads: ChatRead[]; // 채팅 읽음
  specs: RequiredSpec[];
  notifications: Notification[];
  ddays: DDay[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function nowISO(): string {
  return new Date().toISOString();
}

// ── 시드 데이터 (빈 앱 방지: 명세 GTM "앵커 모임 선세팅") ───────────────────
function seed(): DB {
  const t = "2026-06-01T09:00:00.000Z";
  const pw = hashPassword("test1234");
  const users: User[] = [
    {
      id: "user_1", email: "dohyun@korea.ac.kr", passwordHash: pw, nickname: "김도현",
      gender: "MALE", birthDate: "2003-03-15", phone: "010-1111-1111",
      purposeCodes: ["CERT", "LANG"], interestTags: ["정보처리기사", "JLPT"],
      regionId: "areum", locationShareOn: true, badges: ["SCHOOL"], createdAt: t,
    },
    {
      id: "user_2", email: "seoyeon@example.com", passwordHash: pw, nickname: "이서연",
      gender: "FEMALE", birthDate: "1999-07-20", phone: "010-2222-2222",
      purposeCodes: ["DEV", "LANG"], interestTags: ["Python", "회화"],
      regionId: "dodam", locationShareOn: true, badges: [], createdAt: t,
    },
    {
      id: "user_3", email: "junyoung@example.com", passwordHash: pw, nickname: "박준영",
      gender: "MALE", birthDate: "1995-01-10", phone: "010-3333-3333",
      purposeCodes: ["DEV", "STARTUP", "CONTEST"], interestTags: ["C++", "백엔드/서버", "해커톤"],
      regionId: "saerom", locationShareOn: true, badges: [], createdAt: t,
    },
    {
      id: "user_4", email: "yujin@example.com", passwordHash: pw, nickname: "최유진",
      gender: "FEMALE", birthDate: "2001-11-05", phone: "010-4444-4444",
      purposeCodes: ["JOB"], interestTags: ["공무원", "NCS"],
      regionId: "hansol", locationShareOn: false, badges: [], createdAt: t,
    },
  ];

  const groups: Group[] = [
    {
      id: "group_1", ownerId: "user_1", title: "정보처리기사 + JLPT N3 캘린더 공유 스터디",
      type: "STUDY", categoryCode: "CERT", tags: ["정보처리기사", "JLPT", "토익"],
      description: "정처기 실기와 JLPT N3를 한 학기에 같이 준비합니다. 주 2회 도서관 모임 + 진도 캘린더 공유.",
      regionId: "areum", isOnline: false, capacity: 6, requiredTags: ["정보처리기사"],
      recruitStatus: "OPEN", createdAt: t,
    },
    {
      id: "group_2", ownerId: "user_3", title: "C++/Python 기반 네트워크·서버 사이드 프로젝트",
      type: "PROJECT", categoryCode: "DEV", tags: ["C++", "Python", "백엔드/서버", "네트워크"],
      description: "실제 배포까지 목표로 하는 사이드 프로젝트. 진지하게 끝까지 할 동료 구합니다.",
      regionId: "saerom", isOnline: false, capacity: 5, requiredTags: ["C++", "백엔드/서버"],
      recruitStatus: "OPEN", createdAt: t,
    },
    {
      id: "group_3", ownerId: "user_2", title: "퇴근 후 영어 회화 모임",
      type: "MEETUP", categoryCode: "LANG", tags: ["회화", "OPIc"],
      description: "정부청사 직장인 중심, 평일 저녁 가벼운 영어 회화. 초보 환영.",
      regionId: "dodam", isOnline: false, capacity: 8, requiredTags: [],
      recruitStatus: "OPEN", createdAt: t,
    },
    {
      id: "group_4", ownerId: "user_4", title: "9급 공무원 NCS 스터디 (한솔동)",
      type: "STUDY", categoryCode: "JOB", tags: ["공무원", "NCS"],
      description: "장기전을 함께 버틸 동료 구함. 출석 체크로 이탈 방지.",
      regionId: "hansol", isOnline: false, capacity: 6, requiredTags: [],
      recruitStatus: "OPEN", createdAt: t,
    },
    {
      id: "group_5", ownerId: "user_3", title: "세종 해커톤 팀빌딩",
      type: "CONTEST_TEAM", categoryCode: "CONTEST", tags: ["해커톤", "데이터분석대회"],
      description: "다가오는 공모전 함께 나갈 팀원(기획/개발/디자인) 모집.",
      regionId: "naseong", isOnline: true, capacity: 4, requiredTags: ["해커톤"],
      recruitStatus: "OPEN", createdAt: t,
    },
  ];

  const memberships: Membership[] = groups.map((g, i) => ({
    id: `mem_${i + 1}`, groupId: g.id, userId: g.ownerId, role: "OWNER", joinedAt: t,
  }));

  const specs: RequiredSpec[] = [
    {
      id: "spec_1", userId: "user_2", categoryCode: "DEV", tags: ["Python", "백엔드/서버"],
      regionId: undefined, note: "주말 가능, 지역 무관", receiveOn: true, createdAt: t,
    },
    {
      id: "spec_2", userId: "user_1", categoryCode: "CONTEST", tags: ["해커톤"],
      regionId: undefined, note: "공모전 도전해보고 싶어요", receiveOn: true, createdAt: t,
    },
  ];

  const ddays: DDay[] = [
    { id: "dday_1", userId: "user_1", title: "정보처리기사 실기", date: "2026-07-26", type: "EXAM", createdAt: t },
    { id: "dday_2", userId: "user_1", title: "JLPT N3 시험", date: "2026-12-06", type: "EXAM", createdAt: t },
    { id: "dday_3", userId: "user_1", title: "세종 공공데이터 공모전 마감", date: "2026-08-15", type: "CONTEST", createdAt: t },
    { id: "dday_4", userId: "user_3", title: "예비창업패키지 접수 마감", date: "2026-07-10", type: "CONTEST", createdAt: t },
  ];

  return {
    counters: { user: 4, group: 5, mem: 5, app: 0, invite: 0, msg: 0, post: 0, spec: 2, notif: 0, dday: 4 },
    users, groups, memberships, applications: [], invites: [], messages: [], posts: [], chatReads: [], specs,
    notifications: [], ddays,
  };
}

function persist(db: DB): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  // 원자적 쓰기: 임시 파일에 먼저 쓴 뒤 교체(동시 쓰기로 인한 파일 손상 방지)
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DB_FILE);
}

function load(): DB {
  const g = globalThis as unknown as { __SYC_DB__?: DB };
  if (g.__SYC_DB__) return g.__SYC_DB__;
  let db: DB;
  try {
    if (fs.existsSync(DB_FILE)) {
      db = JSON.parse(fs.readFileSync(DB_FILE, "utf-8")) as DB;
    } else {
      db = seed();
      persist(db);
    }
  } catch {
    db = seed();
    persist(db);
  }
  // 구버전 데이터 파일 호환(신규 컬렉션 백필)
  if (!db.ddays) db.ddays = [];
  if (!db.posts) db.posts = [];
  if (!db.chatReads) db.chatReads = [];
  if (!db.counters) db.counters = {};
  g.__SYC_DB__ = db;
  return db;
}

export function getDB(): DB {
  return load();
}

export function save(): void {
  persist(load());
}

export function nextId(col: string): string {
  const db = load();
  db.counters[col] = (db.counters[col] || 0) + 1;
  return `${col}_${db.counters[col]}`;
}

// ── 조회 헬퍼 ─────────────────────────────────────────────────────────────
export function findUser(id: string): User | undefined {
  return load().users.find((u) => u.id === id);
}

export function findUserByEmail(email: string): User | undefined {
  return load().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function toPublicUser(u: User): PublicUser {
  const { passwordHash, phone, ...rest } = u;
  void passwordHash;
  void phone;
  return rest;
}

export function memberCount(groupId: string): number {
  return load().memberships.filter((m) => m.groupId === groupId).length;
}

export function isMember(groupId: string, userId: string): boolean {
  return load().memberships.some((m) => m.groupId === groupId && m.userId === userId);
}

export function addNotification(
  userId: string,
  type: Notification["type"],
  text: string,
  link?: string
): Notification {
  const db = load();
  const n: Notification = {
    id: nextId("notif"), userId, type, text, link, read: false, createdAt: nowISO(),
  };
  db.notifications.push(n);
  save();
  return n;
}

// 그룹 멤버 userId 목록
export function memberIds(groupId: string): string[] {
  return load().memberships.filter((m) => m.groupId === groupId).map((m) => m.userId);
}

// 채팅 읽음 시각 upsert
export function setChatRead(groupId: string, userId: string, atISO: string): void {
  const db = load();
  const r = db.chatReads.find((x) => x.groupId === groupId && x.userId === userId);
  if (r) r.lastReadAt = atISO;
  else db.chatReads.push({ groupId, userId, lastReadAt: atISO });
  save();
}

// 특정 채팅 메시지를 아직 안 읽은 인원 수(작성자 제외) — 카톡식 안읽음 표시
export function unreadCount(groupId: string, senderId: string, msgCreatedAt: string): number {
  const db = load();
  const reads = new Map(
    db.chatReads.filter((r) => r.groupId === groupId).map((r) => [r.userId, r.lastReadAt])
  );
  return memberIds(groupId).filter((uid) => {
    if (uid === senderId) return false;
    const last = reads.get(uid);
    return !last || last < msgCreatedAt;
  }).length;
}

export { nowISO };
