import { supabase } from "../src/config/supabase.js";
if (!supabase) throw new Error("Configure Supabase first.");

const tables = [
  "payment_events","order_status_history","order_items","orders",
  "cart_items","carts","pickup_slots","coupons","products","categories","users"
];

for (const table of tables) {
  const { error } = await supabase.from(table).delete().not("id","is",null);
  if (error) console.warn(`Could not clear ${table}: ${error.message}`);
}
console.log("Development data reset attempted.");
