import { CodeModuleShell } from "@/components/portal/code/CodeModuleShell";
import "@/styles/portal-code.css";

export default function CodeModuleLayout({ children }: { children: React.ReactNode }) {
  return <CodeModuleShell>{children}</CodeModuleShell>;
}