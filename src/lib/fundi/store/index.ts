import "server-only";
import { isDemo } from "../../env";
import { demoFundi } from "./demo";
import { supabaseFundi } from "./supabase";
import type { FundiStore } from "./source";

export const fundiDb: FundiStore = isDemo ? demoFundi : supabaseFundi;
export type { FundiStore } from "./source";
