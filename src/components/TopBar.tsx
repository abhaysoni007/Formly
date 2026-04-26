import { Link, useRouterState, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import {
  Sparkles, LogOut, Menu, X, Home, Wand2, ChevronDown,
} from "lucide-react";
import { useAuth, logout } from "@/lib/nxtform";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function TopBar() {
  const { user } = useAuth();
  const router = useRouter();
  const { location } = useRouterState();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    router.navigate({ to: "/" });
    setMobileOpen(false);
  }

  function isActive(path: string, exact = false) {
    return exact
      ? location.pathname === path
      : location.pathname === path || location.pathname.startsWith(path + "/");
  }

  const navLinks = user
    ? [
        { to: "/", label: "Home", icon: Home, exact: true },
        { to: "/workspace", label: "Workspace", icon: Wand2, exact: false },
      ]
    : [];

  return (
    <header className="sticky top-0 z-50 px-4 sm:px-8 py-3">
      <div className="mx-auto max-w-7xl glass-panel rounded-2xl">
        {/* Main row */}
        <div className="flex items-center justify-between px-5 py-3">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-mocha to-espresso flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform duration-200">
              <Sparkles className="h-3.5 w-3.5 text-cream" />
            </div>
            <div className="leading-tight">
              <div className="font-display text-[1.1rem] text-espresso select-none">
                Nxt<span className="italic font-extrabold">Form</span>
              </div>
              <div className="text-[9px] uppercase tracking-[0.22em] text-muted-foreground -mt-0.5 hidden sm:block">
                AI Studio
              </div>
            </div>
          </Link>

          {/* Desktop nav — centered */}
          <nav className="hidden md:flex items-center gap-0.5 absolute left-1/2 -translate-x-1/2">
            {navLinks.map(({ to, label, icon: Icon, exact }) => {
              const active = isActive(to as string, exact);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-espresso/10 text-espresso"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                  {active && (
                    <span className="h-1 w-1 rounded-full bg-mocha ml-0.5" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {/* Desktop user dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-secondary/60 hover:bg-secondary/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-mocha/40">
                      <div className="h-6 w-6 rounded-full bg-gradient-to-br from-latte to-mocha text-cream text-xs font-bold flex items-center justify-center shrink-0">
                        {user.name[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium max-w-[110px] truncate">{user.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 rounded-xl">
                    <div className="px-3 py-2.5">
                      <p className="text-sm font-semibold text-espresso truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{user.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-destructive focus:text-destructive focus:bg-destructive/8 cursor-pointer rounded-lg mx-1 mb-1"
                    >
                      <LogOut className="mr-2 h-3.5 w-3.5" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Mobile: avatar only */}
                <div className="sm:hidden h-8 w-8 rounded-full bg-gradient-to-br from-latte to-mocha text-cream text-xs font-bold flex items-center justify-center">
                  {user.name[0]?.toUpperCase()}
                </div>
              </>
            ) : (
              <Link to="/auth" className="hidden sm:block">
                <Button className="rounded-xl bg-espresso text-cream hover:bg-mocha h-9 px-4 text-sm font-medium">
                  Sign in
                </Button>
              </Link>
            )}

            {/* Mobile hamburger */}
            <button
              type="button"
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-xl hover:bg-secondary/60 transition-colors"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {mobileOpen && (
          <div className="md:hidden px-3 pb-3 space-y-0.5 border-t border-mocha/10 pt-3 mx-2">
            {navLinks.map(({ to, label, icon: Icon, exact }) => {
              const active = isActive(to as string, exact);
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? "bg-espresso/10 text-espresso"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}

            {user ? (
              <>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-latte to-mocha text-cream text-xs font-bold flex items-center justify-center shrink-0">
                    {user.name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-espresso truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/8 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileOpen(false)}>
                <Button className="w-full rounded-xl bg-espresso text-cream hover:bg-mocha mt-1 h-10">
                  Sign in
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
