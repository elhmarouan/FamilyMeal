import type { IngredientCategory, MealType, RecipeIngredient, RecipeType, Unit } from "@/types";

export interface Database {
  public: {
    Tables: {
      ingredients: {
        Row: {
          id: string;
          name: string;
          category: IngredientCategory | null;
          in_stock: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category?: IngredientCategory | null;
          in_stock?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: IngredientCategory | null;
          in_stock?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      recipes: {
        Row: {
          id: string;
          title: string;
          type: RecipeType;
          ingredients: RecipeIngredient[];
          steps: string[];
          source: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          type: RecipeType;
          ingredients: RecipeIngredient[];
          steps: string[];
          source?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          type?: RecipeType;
          ingredients?: RecipeIngredient[];
          steps?: string[];
          source?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      meal_plans: {
        Row: {
          id: string;
          date: string;
          meal_type: MealType;
          recipe_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          date: string;
          meal_type: MealType;
          recipe_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          date?: string;
          meal_type?: MealType;
          recipe_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meal_plans_recipe_id_fkey";
            columns: ["recipe_id"];
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      shopping_items: {
        Row: {
          id: string;
          name: string;
          quantity: number;
          unit: Unit;
          checked: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          quantity: number;
          unit: Unit;
          checked?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          quantity?: number;
          unit?: Unit;
          checked?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
