import "server-only";
import { isDemo } from "../env";
import { demo } from "./demo";
import { supabaseSource } from "./supabase";
import type { DataSource } from "./source";

export const db: DataSource = isDemo ? demo : supabaseSource;
export * from "./source";
