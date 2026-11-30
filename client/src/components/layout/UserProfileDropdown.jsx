import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ChevronsUpDown, LogOut, Settings, UserRound } from "lucide-react";
import { Avatar } from "./Avatar";
import { useDismiss } from "../../hooks/useDismiss";
import { cn } from "../../lib/cn";

export function UserProfileDropdown({ user, collapsed }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, close, open);

  const go = (path) => {
    close();
    navigate(path);
  };

  const handleLogout = () => {
    close();
    // Session handling arrives with authentication in Phase 5.
    navigate("/assistant");
  };

  if (!user) {
    return <div className="h-12 animate-pulse rounded-md bg-navy-900" aria-hidden="true" />;
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors duration-150 hover:bg-navy-900",
          collapsed && "justify-center",
        )}
      >
        <Avatar name={user.name} src={user.avatarUrl} />
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-medium text-white">{user.name}</span>
              <span className="block truncate text-2xs text-navy-400">{user.role}</span>
            </span>
            <ChevronsUpDown className="size-4 text-navy-400" strokeWidth={1.75} />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute bottom-full z-50 mb-2 w-60 overflow-hidden rounded-lg border border-line bg-surface shadow-float",
            collapsed ? "left-0" : "inset-x-0 w-auto",
          )}
        >
          <div className="border-b border-line px-3 py-3">
            <p className="truncate text-sm font-medium text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>
          <div className="p-1">
            <MenuItem icon={UserRound} onClick={() => go("/settings#profile")}>Profile</MenuItem>
            <MenuItem icon={Settings} onClick={() => go("/settings")}>Settings</MenuItem>
          </div>
          <div className="border-t border-line p-1">
            <MenuItem icon={LogOut} onClick={handleLogout} danger>Log out</MenuItem>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, children, danger, ...props }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[0.8125rem] transition-colors duration-150",
        danger ? "text-danger-600 hover:bg-danger-50" : "text-ink hover:bg-subtle",
      )}
      {...props}
    >
      <Icon className="size-4 opacity-70" strokeWidth={1.75} />
      {children}
    </button>
  );
}
