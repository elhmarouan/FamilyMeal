"use client";

import {
  createIngredient,
  deleteIngredient,
  toggleIngredient,
  updateIngredient,
} from "@/app/ingredients/actions";
import type { Ingredient } from "@/types";
import { useState, useTransition } from "react";

// ─── Inline add/edit form ─────────────────────────────────────────────────────

function FormRow({
  initial = "",
  onSave,
  onCancel,
  disabled,
}: {
  initial?: string;
  onSave: (name: string) => void;
  onCancel: () => void;
  disabled: boolean;
}) {
  const [name, setName] = useState(initial);

  return (
    <tr className="bg-brand-50">
      <td className="px-4 py-2" colSpan={2}>
        <input
          autoFocus
          className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-brand-400"
          placeholder="ex : Tomates cerises"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) onSave(name.trim());
            if (e.key === "Escape") onCancel();
          }}
        />
      </td>
      <td className="px-4 py-2 whitespace-nowrap">
        <button
          onClick={() => onSave(name.trim())}
          disabled={disabled || !name.trim()}
          className="text-sm font-medium text-brand-600 hover:text-brand-800 disabled:opacity-40 mr-3"
        >
          Enregistrer
        </button>
        <button
          onClick={onCancel}
          className="text-sm text-gray-400 hover:text-gray-600"
        >
          Annuler
        </button>
      </td>
    </tr>
  );
}

// ─── Single row ───────────────────────────────────────────────────────────────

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
              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${ingredient.in_stock ? "bg-green-500" : "bg-gray-400"}`} />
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

// ─── Main list ────────────────────────────────────────────────────────────────

export default function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleAdd(name: string) {
    const fd = new FormData();
    fd.set("name", name);
    startTransition(async () => {
      await createIngredient(fd);
      setAdding(false);
    });
  }

  function handleUpdate(id: string, name: string) {
    const fd = new FormData();
    fd.set("name", name);
    startTransition(async () => {
      await updateIngredient(id, fd);
      setEditingId(null);
    });
  }

  function handleToggle(id: string, in_stock: boolean) {
    startTransition(() => toggleIngredient(id, in_stock));
  }

  function handleDelete(id: string) {
    startTransition(() => deleteIngredient(id));
  }

  const inStock = ingredients.filter((i) => i.in_stock);
  const outOfStock = ingredients.filter((i) => !i.in_stock);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <span className="text-sm text-gray-500">
          {inStock.length} en stock · {outOfStock.length} épuisé{outOfStock.length !== 1 ? "s" : ""}
        </span>
        {!adding && (
          <button
            onClick={() => { setAdding(true); setEditingId(null); }}
            disabled={isPending}
            className="text-sm font-medium text-brand-600 hover:text-brand-800 disabled:opacity-40"
          >
            + Ajouter un ingrédient
          </button>
        )}
      </div>

      {/* Table */}
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Ingrédient</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Disponibilité</th>
            <th className="px-4 py-2" />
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
          {ingredients.length === 0 && !adding && (
            <tr>
              <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-400">
                Aucun ingrédient pour l&apos;instant. Ajoutez-en un ci-dessus.
              </td>
            </tr>
          )}
          {ingredients.map((ingredient) =>
            editingId === ingredient.id ? (
              <FormRow
                key={ingredient.id}
                initial={ingredient.name}
                onSave={(name) => handleUpdate(ingredient.id, name)}
                onCancel={() => setEditingId(null)}
                disabled={isPending}
              />
            ) : (
              <IngredientRow
                key={ingredient.id}
                ingredient={ingredient}
                onEdit={() => { setEditingId(ingredient.id); setAdding(false); }}
                onDelete={() => handleDelete(ingredient.id)}
                onToggle={(val) => handleToggle(ingredient.id, val)}
                disabled={isPending}
              />
            )
          )}
        </tbody>
      </table>
    </div>
  );
}
