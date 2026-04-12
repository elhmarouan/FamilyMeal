import { getSupabaseClient } from "../supabase";
import type { Repository } from "../repository";

export const supabaseRepository: Repository = {
  ingredients: {
    async list() {
      const { data, error } = await getSupabaseClient()
        .from("ingredients")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async create(payload) {
      const { data, error } = await getSupabaseClient()
        .from("ingredients")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async update(id, payload) {
      const { data, error } = await getSupabaseClient()
        .from("ingredients")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async delete(id) {
      const { error } = await getSupabaseClient().from("ingredients").delete().eq("id", id);
      if (error) throw error;
    },
  },

  recipes: {
    async list() {
      const { data, error } = await getSupabaseClient()
        .from("recipes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async get(id) {
      const { data, error } = await getSupabaseClient()
        .from("recipes")
        .select("*")
        .eq("id", id)
        .single();
      if (error) return null;
      return data;
    },
    async create(payload) {
      const { data, error } = await getSupabaseClient()
        .from("recipes")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async update(id, payload) {
      const { data, error } = await getSupabaseClient()
        .from("recipes")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async delete(id) {
      const { error } = await getSupabaseClient().from("recipes").delete().eq("id", id);
      if (error) throw error;
    },
  },

  mealPlans: {
    async list(start, end) {
      const { data, error } = await getSupabaseClient()
        .from("meal_plans")
        .select("*, recipe:recipes(*)")
        .gte("date", start)
        .lte("date", end)
        .order("date", { ascending: true });
      if (error) throw error;
      return data as never;
    },
    async create(payload) {
      const { data, error } = await getSupabaseClient()
        .from("meal_plans")
        .insert(payload)
        .select("*, recipe:recipes(*)")
        .single();
      if (error) throw error;
      return data as never;
    },
    async delete(id) {
      const { error } = await getSupabaseClient().from("meal_plans").delete().eq("id", id);
      if (error) throw error;
    },
  },

  shoppingItems: {
    async list() {
      const { data, error } = await getSupabaseClient()
        .from("shopping_items")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    async create(payload) {
      const { data, error } = await getSupabaseClient()
        .from("shopping_items")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async update(id, payload) {
      const { data, error } = await getSupabaseClient()
        .from("shopping_items")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async delete(id) {
      const { error } = await getSupabaseClient().from("shopping_items").delete().eq("id", id);
      if (error) throw error;
    },
  },
};
