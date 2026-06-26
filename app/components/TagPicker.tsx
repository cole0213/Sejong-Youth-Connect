"use client";
import { useState, type KeyboardEvent } from "react";

// 추천 태그(suggestions) 토글 + 직접 입력 추가가 가능한 태그 선택기
export default function TagPicker({
  suggestions,
  value,
  onChange,
  placeholder = "태그 직접 입력 후 Enter",
}: {
  suggestions: string[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState("");
  const chips = Array.from(new Set([...suggestions, ...value])); // 추천 + 직접 추가한 태그

  function toggle(t: string) {
    onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  }
  function add() {
    const t = input.trim().replace(/^#/, "").trim();
    if (!t) return;
    if (!value.includes(t)) onChange([...value, t]);
    setInput("");
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  }

  return (
    <div>
      <div className="choices">
        {chips.map((t) => (
          <button
            type="button"
            key={t}
            className={value.includes(t) ? "choice on" : "choice"}
            onClick={() => toggle(t)}
          >
            #{t}
          </button>
        ))}
      </div>
      <div className="tag-add">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder={placeholder}
        />
        <button type="button" className="btn btn-sm btn-outline" onClick={add}>
          추가
        </button>
      </div>
    </div>
  );
}
