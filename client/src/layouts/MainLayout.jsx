import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Sidebar } from "../components/layout/Sidebar";
import { TopSearchBar } from "../components/layout/TopSearchBar";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { cn } from "../lib/cn";

export function MainLayout() {
  const { user } = useCurrentUser();
  const [collapsed, setCollapsed] = useLocalStorage("ui.sidebarCollapsed", false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  // Close the mobile drawer on navigation.
  useEffect(() => setDrawerOpen(false), [pathname]);

  // Lock body scroll and support Escape while the drawer is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow-float"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block",
          collapsed ? "w-[4.25rem]" : "w-64",
        )}
      >
        <Sidebar user={user} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      </aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", !drawerOpen && "pointer-events-none")}>
        <div
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
          className={cn(
            "absolute inset-0 bg-navy-950/50 transition-opacity duration-200",
            drawerOpen ? "opacity-100" : "opacity-0",
          )}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          inert={!drawerOpen}
          className={cn(
            "absolute inset-y-0 left-0 w-72 max-w-[85vw] transition-transform duration-200",
            drawerOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Sidebar user={user} variant="drawer" onClose={() => setDrawerOpen(false)} />
        </aside>
      </div>

      {/* Workspace */}
      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[4.25rem]" : "lg:pl-64",
        )}
      >
        <TopSearchBar onOpenNav={() => setDrawerOpen(true)} />
        <main id="main" className="flex flex-1 flex-col">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
