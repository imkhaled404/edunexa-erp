import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        userId: session.userId,
        name: session.name,
        nameBn: session.nameBn,
        email: session.email,
        role: session.role,
        tenantName: session.tenantName,
        tenantNameBn: session.tenantNameBn,
        tenantSlug: session.tenantSlug,
        isPlatformAdmin: session.isPlatformAdmin,
      }}
    >
      {children}
    </AppShell>
  );
}
