import type { ReactNode } from "react";
import { EmployeeLayoutShell } from "@/components/employee/EmployeeLayoutShell";

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return <EmployeeLayoutShell>{children}</EmployeeLayoutShell>;
}
