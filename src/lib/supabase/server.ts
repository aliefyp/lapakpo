import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Client dengan sesi owner dari cookie. Tunduk pada RLS sebagai owner tersebut. */
export async function createSessionClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            for (const { name, value, options } of toSet)
              cookieStore.set(name, value, options);
          } catch {
            // Dipanggil dari Server Component: cookie diperbarui oleh proxy.
          }
        },
      },
    },
  );
}
