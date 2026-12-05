import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      {/* overflow-x: clip lets the hero chart bleed past the gutter without a scrollbar. */}
      <div className="overflow-x-clip">
        <main
          id="main"
          className={cn(CONTAINER, "pt-(--space-6) lg:pt-(--space-7)")}
        >
          {children}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
