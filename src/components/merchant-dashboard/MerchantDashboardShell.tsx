"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  PanelLeft,
  ChevronRight,
  Search,
  Sun,
  Moon,
  Bell,
  CircleHelp,
  LogOut,
  RefreshCw,
  ChevronsUpDown,
} from "lucide-react";
import { MERCHANT_NAV, tabLabel, type MerchantTabId } from "./merchantNav";
import { MerchantMark } from "./MerchantMark";
import { useMerchantTheme, usePageMotion, useTiltCard } from "@/hooks/useMerchantMotion";

import "@/styles/merchant-dashboard.css";

type MerchantDashboardShellProps = {
  businessName: string;
  ownerHint?: string;
  demoMode?: boolean;
  activeTab: MerchantTabId;
  onTabChange: (tab: MerchantTabId) => void;
  onRefresh: () => void;
  onLogout: () => void;
  demoBanner?: ReactNode;
  headerActions?: ReactNode;
  pageActions?: ReactNode;
  children: ReactNode;
  onSearchOpen?: () => void;
};

export function MerchantDashboardShell({
  businessName,
  ownerHint = "Owner",
  demoMode,
  activeTab,
  onTabChange,
  onRefresh,
  onLogout,
  demoBanner,
  headerActions,
  pageActions,
  children,
  onSearchOpen,
}: MerchantDashboardShellProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [dark, setDark] = useState(true);
  const { toggle: toggleTheme } = useMerchantTheme();

  usePageMotion(sectionRef, activeTab);
  useTiltCard(sectionRef);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setDark(el.classList.contains("dark"));
  }, [activeTab]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 980) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function toggleMenu() {
    if (window.innerWidth <= 980) {
      setMenuOpen((o) => {
        const next = !o;
        rootRef.current?.classList.toggle("open", next);
        return next;
      });
    } else {
      setCompact((c) => {
        const next = !c;
        rootRef.current?.classList.toggle("compact", next);
        return next;
      });
    }
  }

  function closeMenu() {
    setMenuOpen(false);
    rootRef.current?.classList.remove("open");
  }

  function selectTab(tab: MerchantTabId) {
    closeMenu();
    onTabChange(tab);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function handleTheme() {
    toggleTheme();
    const el = rootRef.current;
    if (el) setDark(el.classList.contains("dark"));
  }

  const rootClass = [
    "slice-merchant",
    "dark",
    menuOpen ? "open" : "",
    compact ? "compact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={rootRef} className={rootClass}>
      <aside>
        <a className="brand" href="/" onClick={(e) => e.preventDefault()}>
          <Image src="/merchant/slicepay.webp" alt="" width={33} height={37} />
          SlicePay
        </a>
        <button type="button" className="shop btn">
          <MerchantMark name={businessName} />
          <div>
            <b>{businessName}</b>
            <small>Business account</small>
          </div>
          <ChevronsUpDown size={15} />
        </button>
        <nav>
          <label>Workspace</label>
          {MERCHANT_NAV.filter((n) => n.section === "workspace").map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeTab === item.id ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  selectTab(item.id);
                }}
              >
                <Icon size={19} strokeWidth={1.8} />
                {item.label}
              </a>
            );
          })}
          <hr />
          <label>Management</label>
          {MERCHANT_NAV.filter((n) => n.section === "management").map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeTab === item.id ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  selectTab(item.id);
                }}
              >
                <Icon size={19} strokeWidth={1.8} />
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="bottom">
          <button type="button" onClick={() => selectTab("settings")}>
            <CircleHelp size={17} />
            Help &amp; support
          </button>
          <hr />
          <button type="button" onClick={() => selectTab("settings")}>
            <span className="avatar box">
              <MerchantMark name={ownerHint} size={34} />
            </span>
            <div style={{ textAlign: "left", color: "var(--t)" }}>
              {ownerHint}
              <br />
              <small>{demoMode ? "Demo" : "Owner"}</small>
            </div>
            <ChevronsUpDown size={16} className="right" />
          </button>
        </div>
      </aside>

      <div
        id="shade"
        role="presentation"
        onClick={closeMenu}
        onKeyDown={() => {}}
      />

      <main>
        <header>
          <button
            type="button"
            className="mobile"
            aria-label="Toggle menu"
            onClick={toggleMenu}
          >
            <PanelLeft size={20} />
          </button>
          <span className="crumb">Workspace</span>
          <ChevronRight size={14} />
          <b>{tabLabel(activeTab)}</b>
          {demoMode && (
            <span className="badge negative" style={{ marginLeft: 7 }}>
              Demo
            </span>
          )}
          <div className="right" />
          <button
            type="button"
            className="btn search"
            onClick={() => onSearchOpen?.()}
          >
            <Search size={17} />
            <span>Search...</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            type="button"
            className="theme-toggle"
            aria-label="Toggle theme"
            onClick={handleTheme}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button type="button" aria-label="Notifications">
            <Bell size={20} />
          </button>
          <button type="button" aria-label="Refresh" title="Refresh" onClick={onRefresh}>
            <RefreshCw size={18} />
          </button>
          <button type="button" aria-label="Logout" title="Logout" onClick={onLogout}>
            <LogOut size={18} />
          </button>
          {headerActions}
        </header>

        {demoBanner}

        <section ref={sectionRef}>
          <div className="row between head">
            <h1>{tabLabel(activeTab)}</h1>
            <div className="row">{pageActions}</div>
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}