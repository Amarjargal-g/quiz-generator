import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-[#F6F7FB]">
        <AppSidebar />
        <main className="flex-1 overflow-auto">
          <header className="sticky top-0 z-20 flex h-14 items-center border-b border-gray-200 bg-white px-5">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <p className="text-[34px] font-semibold leading-none text-black">Quiz app</p>
            </div>
          </header>
          <div className="p-6 md:p-8">{children}</div>
        </main>
      </div>
    </SidebarProvider>
  );
}
