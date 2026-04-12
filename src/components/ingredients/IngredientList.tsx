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
      <td colSpan={3} className="px-4 py-3">
        <div className="flex flex-col gap-2">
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
          <div className="flex gap-3">
            <button
              onClick={() => onSave(name.trim(), category)}
              disabled={disabled || !name.trim()}
              className="text-sm font-medium text-brand-600 hover:text-brand-800 disabled:opacity-40"
            >
              Enregistrer
            </button>
            <button onClick={onCancel} className="text-sm text-gray-400 hover:text-gray-600">
              Annuler
            </button>
          </div>
        </div>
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
      <td className="px-3 py-3 text-right">
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={onEdit}
            disabled={disabled}
            title="Modifier"
            className="p-1.5 rounded text-gray-400 hover:text-brand-600 hover:bg-brand-50 disabled:opacity-40 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
            </svg>
            <span className="sr-only">Modifier</span>
          </button>
          <button
            onClick={onDelete}
            disabled={disabled}
            title="Supprimer"
            className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-40 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="sr-only">Supprimer</span>
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type StockFilter = "tous" | "en-stock" | "epuise";

// "uncategorized" is used when adding to the "Sans catégorie" bucket
type AddingKey = IngredientCategory | "uncategorized";

export default function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingKey, setAddingKey] = useState<AddingKey | null>(null);
  const [activeFilter, setActiveFilter] = useState<IngredientCategory | "tous">("tous");
  const [stockFilter, setStockFilter] = useState<StockFilter>("tous");
  const [isPending, startTransition] = useTransition();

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

  function startAdding(key: AddingKey) {
    setAddingKey(key);
    setEditingId(null);
  }

  function handleAdd(name: string, category: IngredientCategory | "") {
    const fd = new FormData();
    fd.set("name", name);
    if (category) fd.set("category", category);
    startTransition(async () => {
      await createIngredient(fd);
      setAddingKey(null);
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
        onEdit={() => { setEditingId(ingredient.id); setAddingKey(null); }}
        onDelete={() => startTransition(() => deleteIngredient(ingredient.id))}
        onToggle={(val) => startTransition(() => toggleIngredient(ingredient.id, val))}
        disabled={isPending}
      />
    );
  }

  // Inline "+ Ajouter" button row
  function addButtonRow(key: AddingKey) {
    return (
      <tr key={`add-btn-${key}`}>
        <td colSpan={3} className="px-4 py-2 border-t border-gray-50">
          <button
            onClick={() => startAdding(key)}
            disabled={isPending}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-brand-600 disabled:opacity-40 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Ajouter un ingrédient
          </button>
        </td>
      </tr>
    );
  }

  // Form row or + button, depending on whether this key is active
  function addRowForKey(key: AddingKey, prefilledCategory: IngredientCategory | "") {
    if (addingKey === key) {
      return (
        <FormRow
          key={`form-${key}`}
          initial={{ name: "", category: prefilledCategory }}
          onSave={handleAdd}
          onCancel={() => setAddingKey(null)}
          disabled={isPending}
        />
      );
    }
    return addButtonRow(key);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">
          <span className="text-green-600 font-medium">{inStock} en stock</span>
          <span className="text-gray-300 mx-2">·</span>
          <span className={`font-medium ${outOfStock > 0 ? "text-red-500" : "text-gray-400"}`}>
            {outOfStock} épuisé{outOfStock !== 1 ? "s" : ""}
          </span>
        </p>
        {outOfStock > 0 && (
          <button
            onClick={() => startTransition(generateShoppingList)}
            disabled={isPending}
            className="flex items-center gap-1.5 text-sm font-medium text-brand-600 border border-brand-300 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors disabled:opacity-40"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Générer la liste de courses
          </button>
        )}
      </div>

      {/* Filter pills */}
      {ingredients.length > 0 && (
        <div className="space-y-2">
          {/* Stock filter */}
          <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {(["tous", "en-stock", "epuise"] as StockFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setStockFilter(val)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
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
          <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => setActiveFilter("tous")}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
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
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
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
                className="shrink-0 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-400 cursor-default"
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
              <th className="px-3 py-2 w-20" />
            </tr>
          </thead>
          <tbody>
            {isGrouped ? (
              // ── Grouped view — + button at the bottom of each category ────────
              <>
                {usedCategories.map((cat) => {
                  const rows = applyStockFilter(ingredients.filter((i) => i.category === cat));
                  const isAddingHere = addingKey === cat;
                  if (rows.length === 0 && !isAddingHere) return null;
                  return (
                    <React.Fragment key={cat}>
                      <tr className="border-t border-brand-100 bg-brand-50">
                        <td
                          colSpan={3}
                          className="px-4 py-2 text-xs font-semibold text-brand-700 uppercase tracking-wide"
                        >
                          {INGREDIENT_CATEGORIES[cat]}
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                      {addRowForKey(cat, cat)}
                    </React.Fragment>
                  );
                })}
                {(() => {
                  const rows = applyStockFilter(uncategorized);
                  const isAddingHere = addingKey === "uncategorized";
                  if (rows.length === 0 && !isAddingHere) return null;
                  return (
                    <React.Fragment key="uncategorized">
                      <tr className="border-t border-brand-100 bg-brand-50">
                        <td
                          colSpan={3}
                          className="px-4 py-2 text-xs font-semibold text-brand-400 uppercase tracking-wide italic"
                        >
                          Sans catégorie
                        </td>
                      </tr>
                      {rows.map((i) => renderRow(i))}
                      {addRowForKey("uncategorized", "")}
                    </React.Fragment>
                  );
                })()}
              </>
            ) : (
              // ── Flat / single-category view — + button at the bottom ──────────
              <>
                {filtered.map((i) => renderRow(i))}
                {activeFilter !== "tous"
                  ? addRowForKey(activeFilter, activeFilter)
                  : addRowForKey("uncategorized", "")}
              </>
            )}

            {ingredients.length === 0 && addingKey === null && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                  Aucun ingrédient pour l&apos;instant.{" "}
                  <button
                    onClick={() => startAdding("uncategorized")}
                    disabled={isPending}
                    className="text-brand-600 hover:text-brand-800 font-medium disabled:opacity-40"
                  >
                    Ajouter le premier →
                  </button>
                </td>
              </tr>
            )}
            {ingredients.length === 0 && addingKey !== null && (
              <FormRow
                initial={{ name: "", category: "" }}
                onSave={handleAdd}
                onCancel={() => setAddingKey(null)}
                disabled={isPending}
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
