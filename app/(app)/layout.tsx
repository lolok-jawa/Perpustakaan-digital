import { requireUser } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireUser();

  return (
    <div className="relative mx-auto min-h-screen w-full max-w-[440px] bg-cream shadow-[0_0_70px_rgba(60,40,20,0.14)]">
      {children}
      <BottomNav />
    </div>
  );
}
