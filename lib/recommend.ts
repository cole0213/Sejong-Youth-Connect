import { type Group, type User, type RequiredSpec } from "./store";
import { categoryName, regionName } from "./catalog";

export interface Scored {
  group: Group;
  score: number;
  reasons: string[];
}

// 명세 8.3 룰 기반 가중치 스코어링 (설명 가능한 추천)
export function scoreGroup(group: Group, user: User, count: number): Scored {
  let score = 0;
  const reasons: string[] = [];

  if (user.purposeCodes.includes(group.categoryCode)) {
    score += 30;
    reasons.push(`목적 분야 일치(${categoryName(group.categoryCode)})`);
  }

  const overlap = group.tags.filter((t) => user.interestTags.includes(t));
  if (overlap.length > 0) {
    score += Math.min(overlap.length * 12, 36);
    reasons.push(`관심사 일치: ${overlap.join(", ")}`);
  }

  if (user.regionId && group.regionId && user.regionId === group.regionId) {
    score += 20;
    reasons.push(`같은 지역(${regionName(group.regionId)})`);
  } else if (group.isOnline) {
    score += 8;
    reasons.push("온라인 모임");
  }

  if (group.recruitStatus === "OPEN") score += 10;
  if (count < group.capacity) {
    score += 5;
    reasons.push(`모집 중(${count}/${group.capacity}명)`);
  }

  return { group, score, reasons };
}

// 역매칭: 사용자의 필요 스펙(RequiredSpec)이 특정 모임에 부합하는지 (명세 8.4)
export function specMatchesGroup(spec: RequiredSpec, group: Group): boolean {
  if (!spec.receiveOn) return false;
  if (spec.categoryCode !== group.categoryCode) return false;
  // 지역 조건: 스펙에 지역이 없으면 무관, 있으면 일치(또는 온라인)해야
  if (spec.regionId && group.regionId && spec.regionId !== group.regionId && !group.isOnline) {
    return false;
  }
  // 태그 교집합: 모임의 태그 또는 모집요건과 스펙 태그가 하나라도 겹치면 후보
  const pool = new Set([...group.tags, ...group.requiredTags]);
  return spec.tags.some((t) => pool.has(t));
}
