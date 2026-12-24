import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.supabaseUrl;
const supabaseKey = process.env.supabaseKey;

if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase URL or API key is missing.");
}

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);