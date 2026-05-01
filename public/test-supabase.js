import { createClient } from "@supabase/supabase-js";

try {
  const supabase = createClient(undefined, undefined);
  console.log("Created successfully", supabase);
} catch (e) {
  console.error("Error creating client", e);
}
