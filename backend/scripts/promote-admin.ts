import "dotenv/config";

const email = process.argv.slice(2).find((argument) => !argument.startsWith("-"))?.trim().toLowerCase();
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email || !supabaseUrl || !serviceRoleKey) {
  console.error("Usage: pnpm --filter @eclora/api admin:promote -- email@example.com");
  console.error("Required environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

type SupabaseAdminUser = {
  id: string;
  email?: string;
  app_metadata?: Record<string, unknown>;
};

const headers = {
  apikey: serviceRoleKey,
  Authorization: `Bearer ${serviceRoleKey}`,
};

async function main() {
  let page = 1;
  let matchedUser: SupabaseAdminUser | undefined;

  while (!matchedUser) {
    const response = await fetch(
      new URL(`/auth/v1/admin/users?page=${page}&per_page=100`, supabaseUrl),
      { headers },
    );
    if (!response.ok) {
      throw new Error(`Supabase user lookup failed (HTTP ${response.status}).`);
    }

    const payload = (await response.json()) as { users?: SupabaseAdminUser[] };
    const users = payload.users ?? [];
    matchedUser = users.find((user) => user.email?.toLowerCase() === email);

    if (matchedUser || users.length < 100) break;
    page += 1;
  }

  if (!matchedUser) {
    throw new Error(`No Supabase account found for ${email}. Create and confirm the account first.`);
  }

  const response = await fetch(
    new URL(`/auth/v1/admin/users/${matchedUser.id}`, supabaseUrl),
    {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        app_metadata: { ...(matchedUser.app_metadata ?? {}), role: "admin" },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Supabase role update failed (HTTP ${response.status}).`);
  }

  console.log(`Admin role assigned to ${email}. Sign out and sign in again to refresh the access token.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Admin promotion failed.");
  process.exitCode = 1;
});
