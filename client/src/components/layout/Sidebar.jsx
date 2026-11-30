import { NavLink } from "react-router";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { navigation } from "../../config/navigation";
import { LogoMark } from "../ui/Logo";
import { IconButton } from "../ui/Button";
import { UserProfileDropdown } from "./UserProfileDropdown";
import { cn } from "../../lib/cn";

/**
 * Fixed sidebar on desktop (collapsible to an icon rail), slide-in drawer on mobile.
 * `variant` is "desktop" | "drawer".
 */
export function Sidebar({ user, collapsed = false, onToggleCollapse, onClose, variant = "desktop" }) {
  const isDrawer = variant === "drawer";
  const isRail = collapsed && !isDrawer;

  return (
    <div className="flex h-full flex-col bg-navy-950 text-navy-300">
      {/* Brand */}
      <div className={cn("flex h-16 items-center gap-3 px-4", isRail && "justify-center px-0")}>
        <LogoMark className="size-8 shrink-0" />
        {!isRail && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[0.9375rem] font-semibold tracking-tight text-white">RAG Platform</p>
            <p className="truncate text-2xs text-navy-400">Smart Knowledge Hub</p>
          </div>
        )}
        {isDrawer && (
          <IconButton label="Close navigation" tone="dark" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Primary" className="scroll-quiet-dark flex-1 overflow-y-auto px-3 pt-4">
        {!isRail && (
          <p className="px-2.5 pb-2 text-2xs font-medium uppercase tracking-[0.08em] text-navy-400/70">
            Workspace
          </p>
        )}
        <ul className="space-y-0.5">
          {navigation.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={isDrawer ? onClose : undefined}
                title={isRail ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    "group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[0.8125rem] font-medium transition-colors duration-150",
                    isRail && "justify-center px-0",
                    isActive ? "bg-accent-500/15 text-white" : "text-navy-300 hover:bg-navy-900 hover:text-white",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent-400" />
                    )}
                    <Icon
                      className={cn(
                        "size-[1.05rem] shrink-0",
                        isActive ? "text-accent-400" : "text-navy-400 group-hover:text-navy-300",
                      )}
                      strokeWidth={1.75}
                    />
                    {isRail ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className="space-y-2 border-t border-navy-800 p-3">
        {!isDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "flex h-8 w-full items-center gap-3 rounded-md px-2.5 text-xs text-navy-400 transition-colors duration-150 hover:bg-navy-900 hover:text-white",
              isRail && "justify-center px-0",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            )}
            {!isRail && <span>Collapse</span>}
          </button>
        )}
        <UserProfileDropdown user={user} collapsed={isRail} />
      </div>
    </div>
  );
}
