"use client";

import React from "react";
import {
  createIngredient,
  deleteIngredient,
  toggleIngredient,
  updateIngredient,
} from "@/app/ingredients/actions";
import { generateShoppingList } from "@/app/shopping/actions";
import type { Ingredient, IngredientCategory } from "@/types";
import { INGREDIENT_CATEGORIES } from "@/types";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// ─── Category select ──────────────────────────────────────────────────────────

function CategorySelect({
  value,
  onChange,
}: {
  value: IngredientCategory | "";
  onChange: (v: IngredientCategory | "") => void;
}) {
  return (
    <select
      className="border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-brand-400 text-gray-600"
      value={value}
      onChange={(e) => onChange(e.target.value as IngredientCategory | "")}
    >
      <option value="">— Catégorie —</option>
      {(Object.entries(INGREDIENT_CATEGORIES) as [IngredientCategory, string][]).map(
        ([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        )
      )}
    </select>
  );
}

// ─── Inline add/edit form row ─────────────────────────────────────────────────

function FormRow({
  initial,
  onSave,
  onCancel,
  disabled,
}: {
  initial?: { name: string; category: IngredientCategory | "" };
  onSave: (name: string, category: IngredientCategory | "") => void;
  onCancel: () => void;
  disabled: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState<IngredientCategory | "">(initial?.category ?? "");

  return (
    <tr className="bg-brand-50">
      <td className="px-4 py-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            autoFocus
            className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-400"
            placeholder="ex : Tomates cerises"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && name.trim()) onSave(name.trim(), category);
              if (e.key === "Escape") onCancel();
            }}
          />
          <CategorySelect value={category} onChange={setCategory} />
        </div>
      </td>
      <td className="px-4 py-2" />
      <td className="px-4 py-2 whitespace-nowrap">
        <button
          onClick={() => onSave(name.trim(), category)}
          disabled={disabled || !name.trim()}
          className="text-sm font-medium text-brand-600 hover:text-brand-800 disabled:opacity-40 mr-3"
        >
          Enregistrer
        </button>
        <button onClick={onCancel} className="text-sm text-gray-400 hover:text-gray-600">
          Annuler
        </button>
      </td>
    </tr>
  );
}

// ─── Single ingredient row ────────────────────────────────────────────────────

function IngredientRow({
  ingredient,
  onEdit,
  onDelete,
  onToggle,
  disabled,
}: {
  ingredient: Ingredient;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (val: boolean) => void;
  disabled: boolean;
}) {
  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50">
      <td className="px-4 py-3 text-sm text-gray-800">{ingredient.name}</td>
      <td className="px-4 py-3">
        <button
          onClick={() => onToggle(!ingredient.in_stock)}
          disabled={disabled}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full transition-colors disabled:opacity-40 ${
            ingredient.in_stock
              ? "bg-green-100 text-green-700 hover:bg-green-200"
              : "bg-red-50 text-red-500 hover:bg-red-100"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${ingredient.in_stock ? "bg-green-500" : "bg-red-400"}`} />
          {ingredient.in_stock ? "En stock" : "Épuisé"}
        </button>
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-right">
        <button
          onClick={onEdit}
          disabled={disabled}
          className="text-sm text-gray-400 hover:text-brand-600 disabled:opacity-40 mr-3"
        >
          Modifier
        </button>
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

type StockFilter = "tous" | "en-stock" | "epuise";

export default function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [activeFilter, setActiveFilter] = useState<IngredientCategory | "tous">("tous");
  const [stockFilter, setStockFilter] = useState<StockFilter>("tous");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const usedCategories = (Object.keys(INGREDIENT_CATEGORIES) as IngredientCategory[]).filter(
    (cat) => ingredients.some((i) => i.category === cat)
  );
  const uncategorized = ingredients.filter((i) => i.category === null);

  function applyStockFilter(list: Ingredient[]): Ingredient[] {
    if (stockFilter === "en-stock") return list.filter((i) => i.in_stock);
    if (stockFilter === "epuise") return list.filter((i) => !i.in_stock);
    return list;
  }

  const isGrouped = activeFilter === "tous" && usedCategories.length > 0;
  const filtered = applyStockFilter(
    activeFilter === "tous"
      ? ingredients
      : ingredients.filter((i) => i.category === activeFilter)
  );

  function handleAdd(name: string, category: IngredientCategory | "") {
    const fd = new FormData();
    fd.set("name", name);
    if (category) fd.set("category", category);
    startTransition(async () => {
      await createIngredient(fd);
      setAdding(false);
    });
  }

  function handleUpdate(id: string, name: string, category: IngredientCategory | "") {
    const fd = new FormData();
    fd.set("name", name);
    if (category) fd.set("category", category);
    startTransition(async () => {
      await updateIngredient(id, fd);
      setEditingId(null);
    });
  }

  const inStock = ingredients.filter((i) => i.in_stock).length;
  const outOfStock = ingredients.filter((i) => !i.in_stock).length;

  function renderRow(ingredient: Ingredient) {
    if (editingId === ingredient.id) {
      return (
        <FormRow
          key={ingredient.id}
          initial={{ name: ingredient.name, category: ingredient.category ?? "" }}
          onSave={(name, cat) => handleUpdate(ingredient.id, name, cat)}
          onCancel={() => setEditingId(null)}
          disabled={isPending}
        />
      );
    }
    return (
      <IngredientRow
        key={ingredient.id}
        ingredient={ingredient}
        onEdit={() => { setEditingId(ingredient.id); setAdding(false); }}
        onDelete={() => startTransition(() => deleteIngredient(ingredient.id))}
        onToggle={(val) => startTransition(() => toggleIngredient(ingredient.id, val))}
        disabled={isPending}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Header — stacks on mobile */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">
          <span className="text-green-600 font-medium">{inStock} en stock</span>
          <span className="text-gray-300 mx-2">·</span>
          <span className={`font-medium ${outOfStock > 0 ? "text-red-500" : "text-gray-400"}`}>
            {outOfStock} épuisé{outOfStock !== 1 ? "s" : ""}
          </span>
        </p>
        {!adding && (
          <div className="flex items-center gap-3">
            {outOfStock > 0 && (
              <button
                onClick={() => startTransition(async () => {
                  await generateShoppingList();
                  router.push("/shopping");
                })}
                disabled={isPending}
                className="text-sm text-gray-500 hover:text-brand-600 disabled:opacity-40"
              >
                🛒 Générer la liste de courses
              </button>
            )}
            <button
              onClick={() => { setAdding(true); setEditingId(null); setActiveFilter("tous"); setStockFilter("tous"); }}
              disabled={isPending}
              className="text-sm font-medium text-brand-600 hover:text-brand-800 disabled:opacity-40"
            >
              + Ajouter un ingrédient
            </button>
          </div>
        )}
      </div>

      {/* Filter pills */}
      {ingredients.length > 0 && (
        <div className="space-y-2">
          {/* Stock filter */}
          <div className="flex flex-wrap gap-2">
            {(["tous", "en-stock", "epuise"] as StockFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setStockFilter(val)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  stockFilter === val
                    ? val === "en-stock"
                      ? "bg-green-600 text-white"
                      : val === "epuise"
                      ? "bg-red-500 text-white"
                      : "bg-gray-700 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {val === "tous" ? "Tous" : val === "en-stock" ? "En stock" : "Épuisés"}
              </button>
            ))}
          </div>

          {/* Category filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveFilter("tous")}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                activeFilter === "tous"
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Toutes catégories
            </button>
            {usedCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  activeFilter === cat
                    ? "bg-brand-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {INGREDIENT_CATEGORIES[cat]}
              </button>
            ))}
            {uncategorized.length > 0 && (
              <button
                onClick={() => setActiveFilter("tous")}
                className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-400 cursor-default"
              >
                {uncategorized.length} sans catégorie
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single table — columns always aligned */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="hidden sm:table-header-group bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Ingrédient</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wide w-36">Disponibilité</th>
              <th className="px-4 py-2 w-32" />
            </tr>
          </thead>
          <tbody>
            {adding && (
              <FormRow
                onSave={handleAdd}
                onCancel={() => setAdding(false)}
                disabled={isPending}
              />
            )}

            {isGrouped ? (
              // ── Grouped view ──────────────────────────────────────────────
              <>
                {usedCategories.map((cat) => {
                  const rows = applyStockFilter(ingredients.filter((i) => i.category === cat));
                  if (rows.length === 0) return null;
                  return (
                    <React.Fragment key={cat}>
                      <tr className="border-t border-gray-100 bg-gray-50">
                        <td
                          colSpan={3}
                          className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide"
                        >
                          {INGREDIENT_CATEGORIES[cat]}
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                    </React.Fragment>
                  );
                })}
                {(() => {
                  const rows = applyStockFilter(uncategorized);
                  if (rows.length === 0) return null;
                  return (
                    <React.Fragment key="uncategorized">
                      <tr className="border-t border-gray-100 bg-gray-50">
                        <td
                          colSpan={3}
                          className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide italic"
                        >
                          Sans catégorie
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                    </React.Fragment>
                  );
                })()}
              </>
            ) : (
              // ── Flat / filtered view ──────────────────────────────────────
              filtered.map((i) => renderRow(i))
            )}

            {ingredients.length === 0 && !adding && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                  Aucun ingrédient pour l&apos;instant. Ajoutez-en un ci-dessus.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
