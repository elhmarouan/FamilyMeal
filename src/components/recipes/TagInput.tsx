"use client";

import { useState } from "react";

export function TagInput({
  value,
  onChange,
  allTags,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  allTags: string[];
}) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);

  const inputTrimmed = input.trim();
  const inputLower = inputTrimmed.toLowerCase();

  const suggestions = allTags.filter(
    (t) => !value.includes(t) && t.toLowerCase().includes(inputLower)
  );
  const hasExactMatch = allTags.some((t) => t.toLowerCase() === inputLower);
  const canCreate =
    inputTrimmed.length > 0 &&
    !hasExactMatch &&
    !value.some((t) => t.toLowerCase() === inputLower);

  function add(tag: string) {
    const t = tag.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setInput("");
    setOpen(false);
  }

  function remove(tag: string) {
    onChange(value.filter((t) => t !== tag));
  }

  return (
    <div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {value.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-1 px-2.5 py-1 bg-brand-100 text-brand-700 text-xs font-medium rounded-full"
            >
              {tag}
              <button
                type="button"
                onClick={() => remove(tag)}
                className="ml-0.5 text-brand-400 hover:text-brand-800 transition-colors"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={input}
          onChange={(e) => { setInput(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!inputTrimmed) return;
              const exact = allTags.find((t) => t.toLowerCase() === inputLower);
              add(exact ?? inputTrimmed);
            }
            if (e.key === "Backspace" && !input && value.length > 0) {
              remove(value[value.length - 1]);
            }
          }}
          placeholder={value.length === 0 ? "Ex : Healthy, Cheat meal, Rapide…" : "Ajouter un tag…"}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        {open && (canCreate || suggestions.length > 0) && (
          <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
            {canCreate && (
              <li>
                <button
                  type="button"
                  onMouseDown={() => add(inputTrimmed)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50 flex items-center gap-2"
                >
                  <span className="text-brand-600 font-medium">+ Créer</span>
                  <span className="text-gray-700">&ldquo;{inputTrimmed}&rdquo;</span>
                </button>
              </li>
            )}
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onMouseDown={() => add(s)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50 text-gray-700"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
