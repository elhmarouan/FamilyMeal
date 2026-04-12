import type { CuisineType, IngredientCategory, MealType, RecipeIngredient } from "@/types";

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
          meal_types: MealType[];
          cuisine: CuisineType | null;
          image_url: string | null;
          prep_time: number | null;
          kcal_per_serving: number | null;
          ingredients: RecipeIngredient[];
          steps: string[];
          tags: string[];
          notes: string | null;
          source: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          meal_types?: MealType[];
          cuisine?: CuisineType | null;
          image_url?: string | null;
          prep_time?: number | null;
          kcal_per_serving?: number | null;
          ingredients: RecipeIngredient[];
          steps: string[];
          tags?: string[];
          notes?: string | null;
          source?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          meal_types?: MealType[];
          cuisine?: CuisineType | null;
          image_url?: string | null;
          prep_time?: number | null;
          kcal_per_serving?: number | null;
          ingredients?: RecipeIngredient[];
          steps?: string[];
          tags?: string[];
          notes?: string | null;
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
          ingredient_id: string | null;
          name: string;
          category: IngredientCategory | null;
          checked: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          ingredient_id?: string | null;
          name: string;
          category?: IngredientCategory | null;
          checked?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          ingredient_id?: string | null;
          name?: string;
          category?: IngredientCategory | null;
          checked?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shopping_items_ingredient_id_fkey";
            columns: ["ingredient_id"];
            referencedRelation: "ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
