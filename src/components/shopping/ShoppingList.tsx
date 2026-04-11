"use client";

import React, { useState, useTransition } from "react";
import {
  deleteShoppingItem,
  generateShoppingList,
  syncCheckedToStock,
  toggleShoppingItem,
} from "@/app/shopping/actions";
import type { IngredientCategory, ShoppingItem } from "@/types";
import { INGREDIENT_CATEGORIES } from "@/types";
import { useRouter } from "next/navigation";

type StatusFilter = "tous" | "a-acheter" | "achetes";

// ─── Checkbox button ──────────────────────────────────────────────────────────

function Checkbox({ checked, onClick, disabled }: { checked: boolean; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={checked ? "Décocher" : "Cocher"}
      className={`w-5 h-5 rounded flex-shrink-0 border-2 flex items-center justify-center transition-colors disabled:opacity-40 ${
        checked
          ? "bg-green-500 border-green-500 text-white"
          : "border-gray-300 hover:border-brand-400"
      }`}
    >
      {checked && (
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
        </svg>
      )}
    </button>
  );
}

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
    <tr className={`border-t border-gray-100 hover:bg-gray-50 ${item.checked ? "opacity-50" : ""}`}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Checkbox checked={item.checked} onClick={onToggle} disabled={disabled} />
          <span className={`text-sm ${item.checked ? "line-through text-gray-400" : "text-gray-800"}`}>
            {item.name}
          </span>
        </div>
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-right">
        <button
          onClick={onDelete}
          disabled={disabled}
          className="text-sm text-gray-400 hover:text-red-500 disabled:opacity-40"
        >
          Supprimer
        </button>
      </td>
    </tr>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("tous");
  const [isPending, startTransition] = useTransition();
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
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          <span className={`font-medium ${toBuy > 0 ? "text-gray-800" : "text-gray-400"}`}>
            {toBuy} à acheter
          </span>
          <span className="text-gray-300 mx-2">·</span>
          <span className={`font-medium ${bought > 0 ? "text-green-600" : "text-gray-400"}`}>
            {bought} acheté{bought !== 1 ? "s" : ""}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerate}
            disabled={isPending}
            className="text-sm text-gray-400 hover:text-brand-600 disabled:opacity-40"
          >
            ↻ Rafraîchir
          </button>
          {checkedWithIngredient.length > 0 && (
            <button
              onClick={handleSyncToStock}
              disabled={isPending}
              className="text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 px-3 py-1 rounded-full transition-colors disabled:opacity-40"
            >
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
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                statusFilter === val
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {val === "tous" ? "Tous" : val === "a-acheter" ? "À acheter" : "Achetés"}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                Article
              </th>
              <th className="px-4 py-2 w-32" />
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
                      <tr className="border-t border-gray-100 bg-gray-50">
                        <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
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
                      <tr className="border-t border-gray-100 bg-gray-50">
                        <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide italic">
                          Sans catégorie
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
                <td colSpan={2} className="px-4 py-10 text-center text-sm text-gray-400">
                  <p className="mb-2">La liste est vide.</p>
                  <button
                    onClick={handleGenerate}
                    disabled={isPending}
                    className="text-brand-600 hover:text-brand-800 font-medium disabled:opacity-40"
                  >
                    Générer depuis les ingrédients épuisés →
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
