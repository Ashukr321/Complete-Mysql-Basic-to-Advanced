import { Shell } from "@/components/Shell";
import { getNav } from "@/lib/content";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <Shell nav={getNav()}>{children}</Shell>;
}
