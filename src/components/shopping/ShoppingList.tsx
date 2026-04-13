"use client";

import React, { useState, useTransition } from "react";
import {
  addShoppingItem,
  clearShoppingList,
  deleteShoppingItem,
  generateShoppingList,
  syncCheckedToStock,
  toggleShoppingItem,
} from "@/app/shopping/actions";
import type { Ingredient, IngredientCategory, ShoppingItem } from "@/types";
import { INGREDIENT_CATEGORIES } from "@/types";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  Trash2,
  CheckCircle2,
  Plus,
  X,
  Check,
} from "lucide-react";

type StatusFilter = "tous" | "a-acheter" | "achetes";

// ─── Single shopping row ──────────────────────────────────────────────────────

function ShoppingRow({
  item,
  onToggle,
  onDelete,
  disabled,
}: {
  item: ShoppingItem;
  onToggle: () => void;
  onDelete: () => void;
  disabled: boolean;
}) {
  return (
    <tr className={`border-t border-gray-100/60 transition-colors ${item.checked ? "bg-gray-50/40" : "hover:bg-white/60"}`}>
      {/* Full-width tap area for toggling — easier at the supermarket */}
      <td className="pl-4 pr-2 py-0">
        <button
          onClick={onToggle}
          disabled={disabled}
          className="w-full flex items-center gap-3 py-4 text-left disabled:opacity-40"
        >
          {/* Checkbox visual */}
          <span
            className={`w-6 h-6 rounded-lg flex-shrink-0 border-2 flex items-center justify-center transition-all duration-200 ${
              item.checked
                ? "bg-green-500 border-green-500 text-white scale-95"
                : "border-gray-300 hover:border-brand-400"
            }`}
          >
            {item.checked && (
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            )}
          </span>
          <span
            className={`text-base sm:text-sm font-medium sm:font-normal transition-all duration-200 ${
              item.checked ? "line-through text-gray-400" : "text-gray-800"
            }`}
          >
            {item.name}
          </span>
        </button>
      </td>
      <td className="pr-4 pl-2 text-right">
        <button
          onClick={onDelete}
          disabled={disabled}
          title="Supprimer"
          className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50/80 disabled:opacity-40 transition-all"
        >
          <X className="w-4 h-4" />
          <span className="sr-only">Supprimer</span>
        </button>
      </td>
    </tr>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ShoppingList({
  items,
  ingredients,
}: {
  items: ShoppingItem[];
  ingredients: Ingredient[];
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("tous");
  const [isPending, startTransition] = useTransition();
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<IngredientCategory | "">("");
  const [suggestions, setSuggestions] = useState<Ingredient[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const router = useRouter();

  const usedCategories = (Object.keys(INGREDIENT_CATEGORIES) as IngredientCategory[]).filter(
    (cat) => items.some((i) => i.category === cat)
  );
  const uncategorized = items.filter((i) => i.category === null);

  function applyStatusFilter(list: ShoppingItem[]): ShoppingItem[] {
    if (statusFilter === "a-acheter") return list.filter((i) => !i.checked);
    if (statusFilter === "achetes") return list.filter((i) => i.checked);
    return list;
  }

  const isGrouped = statusFilter === "tous" && usedCategories.length > 0;
  const filtered = applyStatusFilter(items);

  const checkedWithIngredient = items.filter((i) => i.checked && i.ingredient_id);
  const toBuy = items.filter((i) => !i.checked).length;
  const bought = items.filter((i) => i.checked).length;

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setNewName(val);
    setHighlightedIndex(-1);
    if (val.trim().length > 0) {
      const filtered = ingredients
        .filter((ing) => ing.name.toLowerCase().includes(val.toLowerCase()))
        .slice(0, 6);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }

  function selectSuggestion(ingredient: Ingredient) {
    setNewName(ingredient.name);
    setNewCategory(ingredient.category ?? "");
    setSuggestions([]);
    setShowSuggestions(false);
    setHighlightedIndex(-1);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions) {
      if (e.key === "Enter") handleAddItem();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0) {
        selectSuggestion(suggestions[highlightedIndex]);
      } else {
        setShowSuggestions(false);
        handleAddItem();
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setHighlightedIndex(-1);
    }
  }

  function handleAddItem() {
    if (!newName.trim()) return;
    startTransition(async () => {
      await addShoppingItem({
        name: newName.trim(),
        category: (newCategory as IngredientCategory) || null,
      });
      setNewName("");
      setNewCategory("");
      setSuggestions([]);
      setShowSuggestions(false);
    });
  }

  function handleGenerate() {
    startTransition(async () => {
      await generateShoppingList();
      router.refresh();
    });
  }

  function handleSyncToStock() {
    startTransition(async () => {
      await syncCheckedToStock();
    });
  }

  function renderRow(item: ShoppingItem) {
    return (
      <ShoppingRow
        key={item.id}
        item={item}
        onToggle={() => startTransition(() => toggleShoppingItem(item.id, !item.checked))}
        onDelete={() => startTransition(() => deleteShoppingItem(item.id))}
        disabled={isPending}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header — stacks on mobile */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium ${toBuy > 0 ? "bg-brand-50 text-brand-700" : "bg-gray-100 text-gray-400"}`}>
            {toBuy} à acheter
          </span>
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium ${bought > 0 ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-400"}`}>
            <Check className="w-3 h-3" />
            {bought} acheté{bought !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerate}
            disabled={isPending}
            title="Rafraîchir"
            className="btn-ghost !py-1.5 !px-3 !text-sm !text-brand-600 !bg-brand-50/80 hover:!bg-brand-100"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rafraîchir</span>
          </button>
          {items.length > 0 && (
            <button
              onClick={() => startTransition(() => clearShoppingList())}
              disabled={isPending}
              title="Vider la liste"
              className="btn-ghost !py-1.5 !px-3 !text-sm !text-red-500 !bg-red-50/80 hover:!bg-red-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vider la liste</span>
            </button>
          )}
          {checkedWithIngredient.length > 0 && (
            <button
              onClick={handleSyncToStock}
              disabled={isPending}
              className="btn-ghost !py-1.5 !px-3 !text-sm !text-green-700 !bg-green-50/80 hover:!bg-green-100 flex-1 sm:flex-none"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mettre en stock ({checkedWithIngredient.length})
            </button>
          )}
        </div>
      </div>

      {/* Filter pills */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(["tous", "a-acheter", "achetes"] as StatusFilter[]).map((val) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={`pill ${statusFilter === val ? "pill-active" : "pill-inactive"}`}
            >
              {val === "tous" ? "Tous" : val === "a-acheter" ? "À acheter" : "Achetés"}
            </button>
          ))}
        </div>
      )}

      {/* Add item */}
      <div className="card px-4 py-3.5">
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <div className="flex-1 min-w-0 relative">
            <input
              type="text"
              value={newName}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onFocus={() => {
                if (newName.trim() && suggestions.length > 0) setShowSuggestions(true);
              }}
              placeholder="Ajouter un article..."
              disabled={isPending}
              className="w-full text-sm focus:outline-none placeholder:text-gray-400 disabled:opacity-40 bg-transparent"
              autoComplete="off"
            />
            {showSuggestions && (
              <ul className="absolute z-20 top-full left-0 right-0 mt-3 bg-white/95 backdrop-blur-lg border border-gray-200/80 rounded-xl shadow-elevated overflow-hidden">
                {suggestions.map((ing, idx) => (
                  <li key={ing.id}>
                    <button
                      type="button"
                      onMouseDown={() => selectSuggestion(ing)}
                      className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between gap-3 transition-colors ${
                        idx === highlightedIndex
                          ? "bg-brand-50 text-brand-700"
                          : "hover:bg-gray-50 text-gray-800"
                      }`}
                    >
                      <span className="font-medium">{ing.name}</span>
                      {ing.category && (
                        <span className="text-xs text-gray-400 shrink-0">
                          {INGREDIENT_CATEGORIES[ing.category]}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {/* On mobile: select + button on same row below input. On desktop: inline via display:contents */}
          <div className="flex gap-2 items-center sm:contents">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as IngredientCategory | "")}
              disabled={isPending}
              className="flex-1 sm:flex-none text-xs text-gray-500 border border-gray-200/80 rounded-lg px-2.5 py-2 bg-white/80 focus:outline-none focus:ring-2 focus:ring-brand-400/40 disabled:opacity-40 sm:max-w-[160px] transition-all"
            >
              <option value="">Autres</option>
              {(Object.keys(INGREDIENT_CATEGORIES) as IngredientCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {INGREDIENT_CATEGORIES[cat]}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddItem}
              disabled={isPending || !newName.trim()}
              className="flex-shrink-0 p-2.5 bg-gradient-to-br from-brand-500 to-brand-600 text-white rounded-xl hover:shadow-glow disabled:opacity-40 transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="hidden sm:table-header-group bg-gray-50/60">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Article
              </th>
              <th className="px-4 py-2.5 w-32" />
            </tr>
          </thead>
          <tbody>
            {isGrouped ? (
              <>
                {usedCategories.map((cat) => {
                  const rows = applyStatusFilter(items.filter((i) => i.category === cat));
                  if (rows.length === 0) return null;
                  return (
                    <React.Fragment key={cat}>
                      <tr className="border-t border-brand-100/60 bg-gradient-to-r from-brand-50/60 to-transparent">
                        <td colSpan={2} className="px-4 py-2.5 text-xs font-bold text-brand-700 uppercase tracking-wider">
                          {INGREDIENT_CATEGORIES[cat]}
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                    </React.Fragment>
                  );
                })}
                {(() => {
                  const rows = applyStatusFilter(uncategorized);
                  if (rows.length === 0) return null;
                  return (
                    <React.Fragment key="uncategorized">
                      <tr className="border-t border-gray-100/60 bg-gradient-to-r from-gray-50/60 to-transparent">
                        <td colSpan={2} className="px-4 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                          Autres
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                    </React.Fragment>
                  );
                })()}
              </>
            ) : (
              filtered.map((i) => renderRow(i))
            )}

            {items.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-12 text-center text-sm text-gray-400">
                  <p className="mb-2">La liste est vide.</p>
                  <button
                    onClick={handleGenerate}
                    disabled={isPending}
                    className="text-brand-600 hover:text-brand-800 font-semibold disabled:opacity-40 transition-colors"
                  >
                    Générer depuis les ingrédients épuisés
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
