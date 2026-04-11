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
    <tr className={`border-t border-gray-100 ${item.checked ? "bg-gray-50" : "hover:bg-gray-50"}`}>
      {/* Full-width tap area for toggling — easier at the supermarket */}
      <td className="pl-4 pr-2 py-0">
        <button
          onClick={onToggle}
          disabled={disabled}
          className="w-full flex items-center gap-3 py-4 text-left disabled:opacity-40"
        >
          {/* Checkbox visual */}
          <span
            className={`w-6 h-6 rounded flex-shrink-0 border-2 flex items-center justify-center transition-colors ${
              item.checked
                ? "bg-green-500 border-green-500 text-white"
                : "border-gray-300"
            }`}
          >
            {item.checked && (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </span>
          <span
            className={`text-base sm:text-sm font-medium sm:font-normal ${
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
          className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-40 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
          <span className="sr-only">Supprimer</span>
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
      {/* Header — stacks on mobile */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
              className="flex-1 sm:flex-none text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 px-4 py-2 sm:py-1 rounded-full transition-colors disabled:opacity-40"
            >
              ✓ Mettre en stock ({checkedWithIngredient.length})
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
              className={`px-4 py-1.5 sm:py-1 rounded-full text-xs font-medium transition-colors ${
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
          <thead className="hidden sm:table-header-group bg-gray-50">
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
                      <tr className="border-t border-brand-100 bg-brand-50">
                        <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-brand-700 uppercase tracking-wide">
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
                      <tr className="border-t border-brand-100 bg-brand-50">
                        <td colSpan={2} className="px-4 py-2 text-xs font-semibold text-brand-400 uppercase tracking-wide italic">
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
