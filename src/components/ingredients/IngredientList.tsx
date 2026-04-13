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
import { ShoppingCart, Plus, Pencil, Trash2, Check } from "lucide-react";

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
      className="input !w-auto !py-2"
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
    <tr className="bg-brand-50/50">
      <td colSpan={3} className="px-4 py-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              autoFocus
              className="input flex-1"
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
              className="text-sm font-semibold text-brand-600 hover:text-brand-800 disabled:opacity-40 transition-colors"
            >
              Enregistrer
            </button>
            <button onClick={onCancel} className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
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
    <tr className="border-t border-gray-100/80 hover:bg-white/60 transition-colors">
      <td className="px-4 py-3.5 text-sm font-medium text-gray-800">{ingredient.name}</td>
      <td className="px-4 py-3.5">
        <button
          onClick={() => onToggle(!ingredient.in_stock)}
          disabled={disabled}
          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full transition-all duration-200 disabled:opacity-40 ${
            ingredient.in_stock
              ? "bg-green-50 text-green-700 hover:bg-green-100"
              : "bg-red-50 text-red-500 hover:bg-red-100"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${ingredient.in_stock ? "bg-green-500" : "bg-red-400"}`} />
          {ingredient.in_stock ? "En stock" : "Épuisé"}
        </button>
      </td>
      <td className="px-3 py-3.5 text-right">
        <div className="flex items-center justify-end gap-0.5">
          <button
            onClick={onEdit}
            disabled={disabled}
            title="Modifier"
            className="p-2 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50/80 disabled:opacity-40 transition-all"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span className="sr-only">Modifier</span>
          </button>
          <button
            onClick={onDelete}
            disabled={disabled}
            title="Supprimer"
            className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50/80 disabled:opacity-40 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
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
        <td colSpan={3} className="px-4 py-2.5 border-t border-gray-50">
          <button
            onClick={() => startAdding(key)}
            disabled={isPending}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-600 disabled:opacity-40 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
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
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700">
              <Check className="w-3 h-3" />
              {inStock} en stock
            </span>
          </span>
          {outOfStock > 0 && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-500 text-sm font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
              {outOfStock} épuisé{outOfStock !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        {outOfStock > 0 && (
          <button
            onClick={() => startTransition(generateShoppingList)}
            disabled={isPending}
            className="btn-primary !py-1.5 !px-4 !text-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            Générer la liste de courses
          </button>
        )}
      </div>

      {/* Filter pills */}
      {ingredients.length > 0 && (
        <div className="space-y-3">
          {/* Stock filter */}
          <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {(["tous", "en-stock", "epuise"] as StockFilter[]).map((val) => (
              <button
                key={val}
                onClick={() => setStockFilter(val)}
                className={`pill ${
                  stockFilter === val
                    ? val === "en-stock"
                      ? "bg-green-600 text-white shadow-sm"
                      : val === "epuise"
                      ? "bg-red-500 text-white shadow-sm"
                      : "bg-gray-800 text-white shadow-sm"
                    : "pill-inactive"
                }`}
              >
                {val === "tous" ? "Tous" : val === "en-stock" ? "En stock" : "Épuisés"}
              </button>
            ))}
          </div>

          {/* Category filter */}
          <div className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              onClick={() => setActiveFilter("tous")}
              className={`pill ${activeFilter === "tous" ? "pill-active" : "pill-inactive"}`}
            >
              Toutes catégories
            </button>
            {usedCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`pill ${activeFilter === cat ? "pill-active" : "pill-inactive"}`}
              >
                {INGREDIENT_CATEGORIES[cat]}
              </button>
            ))}
            {uncategorized.length > 0 && (
              <button
                onClick={() => setActiveFilter("tous")}
                className="pill pill-inactive !text-gray-400 cursor-default"
              >
                {uncategorized.length} sans catégorie
              </button>
            )}
          </div>
        </div>
      )}

      {/* Single table — columns always aligned */}
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="hidden sm:table-header-group bg-gray-50/60">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Ingrédient</th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-36">Disponibilité</th>
              <th className="px-3 py-2.5 w-20" />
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
                      <tr className="border-t border-brand-100/60 bg-gradient-to-r from-brand-50/60 to-transparent">
                        <td
                          colSpan={3}
                          className="px-4 py-2.5 text-xs font-bold text-brand-700 uppercase tracking-wider"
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
                      <tr className="border-t border-gray-100/60 bg-gradient-to-r from-gray-50/60 to-transparent">
                        <td
                          colSpan={3}
                          className="px-4 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider italic"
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
                <td colSpan={3} className="px-4 py-12 text-center text-sm text-gray-400">
                  Aucun ingrédient pour l&apos;instant.{" "}
                  <button
                    onClick={() => startAdding("uncategorized")}
                    disabled={isPending}
                    className="text-brand-600 hover:text-brand-800 font-semibold disabled:opacity-40 transition-colors"
                  >
                    Ajouter le premier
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
