import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  ArrowLeftRight,
  Users,
  QrCode,
  Landmark,
  Building2,
  Settings,
} from "lucide-react";

export type MerchantTabId =
  | "overview"
  | "analytics"
  | "transactions"
  | "employees"
  | "payment"
  | "ngn-settlement"
  | "xago-settlement"
  | "settings";

export const MERCHANT_NAV: {
  id: MerchantTabId;
  label: string;
  icon: LucideIcon;
  section?: "workspace" | "management";
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, section: "workspace" },
  { id: "analytics", label: "Analytics", icon: ChartNoAxesCombined, section: "workspace" },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight, section: "workspace" },
  { id: "employees", label: "Employees", icon: Users, section: "management" },
  { id: "payment", label: "Payment QR", icon: QrCode, section: "management" },
  { id: "ngn-settlement", label: "NGN Settlement", icon: Building2, section: "management" },
  { id: "xago-settlement", label: "Xago Fiat", icon: Landmark, section: "management" },
  { id: "settings", label: "Settings", icon: Settings, section: "management" },
];

export function tabLabel(id: MerchantTabId): string {
  return MERCHANT_NAV.find((n) => n.id === id)?.label ?? id;
}