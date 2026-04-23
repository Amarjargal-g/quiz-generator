"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { FileText } from "lucide-react";

export function AppSidebar() {
  const pathname = usePathname();
  const [historyTitles, setHistoryTitles] = useState<string[]>([]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await fetch("/api/summarize");
        const data = await res.json();
        if (!res.ok) return;
        const titles = Array.isArray(data.summaries)
          ? data.summaries
              .slice(0, 10)
              .map((item: { title?: string }) => item.title || "Untitled")
          : [];
        setHistoryTitles(titles);
      } catch {
        setHistoryTitles([]);
      }
    };

    loadHistory();
  }, []);

  return (
    <Sidebar collapsible="icon" className="border-r border-gray-200 bg-white">
      <SidebarHeader className="px-4 py-4">
        <p className="text-[30px] font-semibold leading-none text-gray-900">History</p>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/dashboard"}>
                <Link href="/dashboard">
                  <FileText />
                  <span>New article</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {historyTitles.map((title, idx) => (
              <SidebarMenuItem key={`${title}-${idx}`}>
                <SidebarMenuButton asChild>
                  <Link href="/dashboard/summerize">
                    <span className="line-clamp-2">{title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
