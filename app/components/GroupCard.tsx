import Link from "next/link";
import { categoryName, regionName, groupTypeName } from "@/lib/catalog";

interface GroupLike {
  id: string;
  title: string;
  type: string;
  categoryCode: string;
  tags: string[];
  isOnline: boolean;
  regionId?: string;
  capacity: number;
  memberCount: number;
  ownerNickname: string;
  recruitStatus: string;
}

function statusLabel(s: string) {
  if (s === "OPEN") return { text: "모집중", cls: "open" };
  if (s === "FULL") return { text: "정원마감", cls: "full" };
  return { text: "마감", cls: "closed" };
}

export default function GroupCard({ group, reasons }: { group: GroupLike; reasons?: string[] }) {
  const st = statusLabel(group.recruitStatus);
  return (
    <Link href={`/groups/${group.id}`} className="card group-card">
      <div className="group-card-top">
        <span className="chip">{categoryName(group.categoryCode)}</span>
        <span className="chip chip-ghost">{groupTypeName(group.type)}</span>
        <span className="chip chip-ghost">
          {group.isOnline ? "💻 온라인" : `📍 ${regionName(group.regionId)}`}
        </span>
      </div>
      <h3 className="group-title">{group.title}</h3>
      {group.tags?.length > 0 && (
        <div className="tags">
          {group.tags.map((t) => (
            <span key={t} className="tag">
              #{t}
            </span>
          ))}
        </div>
      )}
      <div className="group-meta">
        <span>👥 {group.memberCount}/{group.capacity}명</span>
        <span>· {group.ownerNickname}님</span>
        <span className={`status ${st.cls}`}>{st.text}</span>
      </div>
      {reasons && reasons.length > 0 && <div className="reasons">💡 {reasons.join(" · ")}</div>}
    </Link>
  );
}
