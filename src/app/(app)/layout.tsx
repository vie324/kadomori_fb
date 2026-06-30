import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Nav } from "@/components/Nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const supabase = createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("name")
    .eq("id", user.org_id)
    .single();

  return (
    <div className="flex min-h-screen">
      <Nav role={user.role} name={user.name} orgName={org?.name ?? "店舗"} />
      <main className="flex-1 animate-fade-in overflow-x-hidden p-6 md:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
