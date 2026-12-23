"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export function StorefrontChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isEmployeeRoute = pathname === "/employee" || pathname.startsWith("/employee/");
  const isTokenResponseRoute = pathname === "/shift-exchange/respond";

  if (isAdminRoute || isEmployeeRoute || isTokenResponseRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <main id="main" className="flex flex-1 flex-col bg-bg">
        {children}
      </main>
      <Footer />
    </>
  );
}
