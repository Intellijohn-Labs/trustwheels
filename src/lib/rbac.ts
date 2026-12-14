/*
 * Role-based access control. One table of roles -> permissions, one table of routes -> permissions.
 * The sidebar, the route guard, action buttons and the store's own checks all read from here,
 * so a role's rights are defined in exactly one place.
 */

export type Role =
  | "managing_partner"
  | "partner"
  | "branch_manager"
  | "branch_accountant"
  | "hub_admin"
  | "supervisor"
  | "gate_manager"
  | "sales_executive"
  | "telecaller"
  | "central_accountant"
  | "hr";

export const PERMISSIONS = [
  "dashboard.view",
  "deck.view",
  "stock.view",
  "stock.create",
  "stock.verify",
  "stock.delete",
  "transit.view",
  "transit.dispatch",
  "hub.receive",
  "recon.view",
  "recon.manage",
  "sales.view",
  "sale.book",
  "sale.docs",
  "delivery.view",
  "delivery.transfer",
  "delivery.release",
  "delivery.handover",
  "leads.view",
  "leads.manage",
  "leads.delete",
  "calls.view",
  "calls.manage",
  "calls.delete",
  "payments.view",
  "purchase.enter",
  "payout.approve",
  "fees.view",
  "fees.manage",
  "funds.view",
  "funds.delete",
  "accounts.view",
  "accounts.manage",
  "reports.view",
  "escalations.view",
  "attendance.view",
  "staff.manage",
  "audit.view",
  "audit.delete",
  "hr.view",
  "hr.manage",
  "hr.delete",
  "documents.delete",
  "settings.manage",
  "escalation_contacts.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export interface RoleDef {
  label: string;
  description: string;
  permissions: readonly Permission[];
  /** Branch ids whose data this role may see; "all" for group-wide roles. */
  scope: "all" | string[];
}

export const ROLES: Record<Role, RoleDef> = {
  managing_partner: {
    label: "Managing Partner",
    description: "Master admin. Every branch, every module; HR is view-only.",
    // Full access everywhere except editing HR records (the Managing Partner gets the HR overview).
    permissions: PERMISSIONS.filter((p) => p !== "hr.manage"),
    scope: "all",
  },
  partner: {
    label: "Partner",
    description: "Branch admin / investor for the assigned branches.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "sales.view", "funds.view", "reports.view"],
    scope: ["b1", "b2"],
  },
  branch_manager: {
    label: "Branch Manager",
    description: "Acquisition, documents, dispatch to Angamaly, transit tracking.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "stock.verify", "transit.view", "transit.dispatch"],
    scope: ["b1", "b3"],
  },
  branch_accountant: {
    label: "Branch Accountant",
    description: "Purchase values, seller payments, amounts due from Angamaly.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "payments.view", "purchase.enter"],
    scope: ["b1"],
  },
  hub_admin: {
    label: "Administration (Angamaly)",
    description: "Receives vehicles, checks identity against dispatch, books into stock.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "stock.verify", "transit.view", "hub.receive"],
    scope: "all",
  },
  supervisor: {
    label: "Supervisor (Reconditioning)",
    description: "Job cards, costing, repair photos, completion sign-off, RED count.",
    permissions: ["dashboard.view", "recon.view", "recon.manage"],
    scope: "all",
  },
  gate_manager: {
    label: "Manager (Angamaly Gatekeeper)",
    description: "Final delivery release, SLA and Code Red monitoring.",
    permissions: [
      "dashboard.view",
      "deck.view",
      "stock.view",
      "stock.create",
      "stock.verify",
      "transit.view",
      "recon.view",
      "sales.view",
      "delivery.view",
      "delivery.transfer",
      "delivery.release",
      "escalations.view",
    ],
    scope: "all",
  },
  sales_executive: {
    label: "Sales Executive",
    description: "Enquiries, Day 2/3/4 follow-ups, bookings and booking documents.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "sales.view", "sale.book", "sale.docs", "delivery.view", "delivery.transfer", "delivery.handover", "leads.view", "leads.manage"],
    scope: "all",
  },
  telecaller: {
    label: "Telecaller",
    description: "Outbound call lists, dispositions, callbacks, campaigns.",
    permissions: ["dashboard.view", "calls.view", "calls.manage"],
    scope: "all",
  },
  central_accountant: {
    label: "Central Accountant",
    description: "Seller payouts, RTO fees, and the customer-facing sales accounts ledger.",
    permissions: ["dashboard.view", "deck.view", "stock.view", "stock.create", "payments.view", "payout.approve", "fees.view", "fees.manage", "accounts.view", "accounts.manage"],
    scope: "all",
  },
  hr: {
    label: "HR / Admin",
    description: "Employees, attendance, leave, shift roster, payroll input.",
    permissions: ["dashboard.view", "hr.view", "hr.manage", "settings.manage"],
    scope: "all",
  },
};

export const ROLE_ORDER = Object.keys(ROLES) as Role[];

export interface DemoUser {
  id: string;
  name: string;
  role: Role;
  base: string; // branch id where the person sits
}

/**
 * Per-role structural defaults (a stable id for non-name references, a default home branch) -
 * NOT display names. `.name` is always "Unassigned": the real display name for whoever holds a
 * role comes from the active `hr_employees` record via roleName()/nameOf() (lib/user-names.ts),
 * never from here. Still used for id/base by session.ts's getActor(), attendance-sheet.tsx's GPS
 * user id, and the dev-only role switcher's login role list.
 */
export const DEMO_USERS: Record<Role, DemoUser> = {
  managing_partner: { id: "u-prop", name: "Unassigned", role: "managing_partner", base: "ang" },
  partner: { id: "u-partner", name: "Unassigned", role: "partner", base: "b1" },
  branch_manager: { id: "u-bm", name: "Unassigned", role: "branch_manager", base: "b1" },
  branch_accountant: { id: "u-bacc", name: "Unassigned", role: "branch_accountant", base: "b1" },
  hub_admin: { id: "u-hub", name: "Unassigned", role: "hub_admin", base: "ang" },
  supervisor: { id: "u-sup", name: "Unassigned", role: "supervisor", base: "ang" },
  gate_manager: { id: "u-gate", name: "Unassigned", role: "gate_manager", base: "ang" },
  sales_executive: { id: "u-sales", name: "Unassigned", role: "sales_executive", base: "ang" },
  telecaller: { id: "u-tele", name: "Unassigned", role: "telecaller", base: "ang" },
  central_accountant: { id: "u-cacc", name: "Unassigned", role: "central_accountant", base: "ang" },
  hr: { id: "u-hr", name: "Unassigned", role: "hr", base: "ang" },
};

export function can(role: Role, permission: Permission) {
  return ROLES[role].permissions.includes(permission);
}

export function inScope(role: Role, branchId: string) {
  const scope = ROLES[role].scope;
  return scope === "all" || scope.includes(branchId);
}

/** Every branch id (kept in step with masters.ts DEFAULT_BRANCHES); an employee assigned all of them has group-wide access. */
export const ALL_BRANCH_IDS = ["b1", "b2", "b3", "b4", "b5", "ang"] as const;

/**
 * The branches a signed-in employee may see. The branches selected on their employee profile win
 * over the role's static default, for every role. Only the Managing Partner, or anyone assigned
 * every branch, is group-wide. With no assignment on record, fall back to the role's own scope.
 */
export function effectiveScope(role: Role, assigned?: readonly string[]): "all" | string[] {
  if (role === "managing_partner") return "all";
  const own = assigned?.filter(Boolean) ?? [];
  if (own.length === 0) return ROLES[role].scope;
  if (ALL_BRANCH_IDS.every((id) => own.includes(id))) return "all";
  return [...new Set(own)];
}

/*
 * Per-employee panel access (Employees & Access). One entry per sidebar panel; each maps to the
 * one permission that gates it, so withholding that permission is enough to hide the panel from
 * the sidebar and refuse its route, without enumerating the finer-grained action permissions the
 * role also holds for that area (e.g. recon.manage stays with the role). Panels share no
 * permission, so each can be toggled on its own.
 */
export type PanelGroup = "Overview" | "Stock & hub" | "Sales & finance";

export const PANEL_GROUPS: PanelGroup[] = ["Overview", "Stock & hub", "Sales & finance"];

export const PANELS = [
  { key: "dashboard", label: "Dashboard", group: "Overview", permission: "dashboard.view" },
  { key: "escalations", label: "Escalations", group: "Overview", permission: "escalations.view" },
  { key: "reports", label: "Reports", group: "Overview", permission: "reports.view" },
  { key: "attendance_log", label: "Attendance Log", group: "Overview", permission: "attendance.view" },
  { key: "employees_access", label: "Employees & Access", group: "Overview", permission: "staff.manage" },
  { key: "activity_log", label: "Activity Log", group: "Overview", permission: "audit.view" },
  { key: "all_stock", label: "All Stock", group: "Stock & hub", permission: "stock.view" },
  { key: "add_stock", label: "Add Stock", group: "Stock & hub", permission: "stock.create" },
  { key: "doc_verification", label: "Document Verification", group: "Stock & hub", permission: "stock.verify" },
  { key: "transit", label: "Transit", group: "Stock & hub", permission: "transit.view" },
  { key: "receiving", label: "Receiving", group: "Stock & hub", permission: "hub.receive" },
  { key: "reconditioning", label: "Reconditioning", group: "Stock & hub", permission: "recon.view" },
  { key: "stock_deck", label: "Stock Deck", group: "Stock & hub", permission: "deck.view" },
  { key: "book_sell", label: "Book & Sell", group: "Sales & finance", permission: "sales.view" },
  { key: "enquiries", label: "Enquiries", group: "Sales & finance", permission: "leads.view" },
  { key: "deliveries", label: "Deliveries", group: "Sales & finance", permission: "delivery.view" },
  { key: "customer_accounts", label: "Accounts", group: "Sales & finance", permission: "accounts.view" },
] as const satisfies { key: string; label: string; group: PanelGroup; permission: Permission }[];

export type PanelKey = (typeof PANELS)[number]["key"];

/** Which panels a role gets by default, i.e. before any per-employee override. */
export function roleDefaultPanels(role?: Role): PanelKey[] {
  if (!role) return [];
  return PANELS.filter((m) => can(role, m.permission)).map((m) => m.key);
}

/**
 * The first version of this override covered five coarse modules, stored as `allowedPanels`.
 * Records that still carry it keep working: each old module maps onto the panel that carried the
 * same permission, and everything else stays as the role has it.
 */
export type LegacyPanelModule = "stock" | "recon" | "sales" | "accounts" | "attendance";

const LEGACY_PANELS: [LegacyPanelModule, PanelKey][] = [
  ["stock", "all_stock"],
  ["recon", "reconditioning"],
  ["sales", "book_sell"],
  ["accounts", "customer_accounts"],
  ["attendance", "attendance_log"],
];

/** An employee's explicit panel set: their `panelAccess`, else their old `allowedPanels` carried across, else undefined (never customized). */
export function resolvePanels(role: Role, panelAccess?: PanelKey[], legacy?: LegacyPanelModule[]): PanelKey[] | undefined {
  if (panelAccess) return panelAccess;
  if (!legacy) return undefined;
  const panels = new Set<PanelKey>(roleDefaultPanels(role));
  for (const [oldKey, newKey] of LEGACY_PANELS) {
    if (legacy.includes(oldKey)) panels.add(newKey);
    else panels.delete(newKey);
  }
  return [...panels];
}

/**
 * A role's permissions, overridden by an employee's explicit panel picks when they have any:
 * a panel they toggled ON is granted even if their base role never had it, and a panel they
 * toggled OFF is withheld even if the role normally includes it. `undefined` (never customized)
 * falls back to the role's own permission set untouched.
 */
export function effectivePermissions(role: Role, panels?: PanelKey[]): readonly Permission[] {
  const base = ROLES[role].permissions;
  if (!panels) return base;
  const blocked = new Set<Permission>(PANELS.filter((m) => !panels.includes(m.key)).map((m) => m.permission));
  const granted = PANELS.filter((m) => panels.includes(m.key)).map((m) => m.permission);
  return [...new Set([...base.filter((p) => !blocked.has(p)), ...granted])];
}

// ---- routes ------------------------------------------------------------------

export type NavGroup = "Overview" | "Stock & hub" | "Sales" | "Calls" | "Finance" | "People" | "Settings";

export interface RouteDef {
  path: string;
  label: string;
  group: NavGroup;
  /** Lucide icon name, resolved in the sidebar. */
  icon: string;
  /** The role needs at least one of these to open the route. Empty = everyone signed in. */
  anyOf: Permission[];
  /** Hidden routes are guarded but not listed in the sidebar (e.g. detail pages). */
  hidden?: boolean;
  pattern?: RegExp;
  /** Gives the sidebar item its own look (the Stock Deck has a purple identity) instead of the standard blue. */
  accent?: "deck";
}

export const ROUTES: RouteDef[] = [
  { path: "/dashboard", label: "Dashboard", group: "Overview", icon: "LayoutDashboard", anyOf: ["dashboard.view"] },
  { path: "/escalations", label: "Escalations", group: "Overview", icon: "Siren", anyOf: ["escalations.view"] },
  { path: "/reports", label: "Reports", group: "Overview", icon: "ChartColumn", anyOf: ["reports.view"] },
  { path: "/attendance-log", label: "Attendance Log", group: "Overview", icon: "MapPin", anyOf: ["attendance.view"] },
  { path: "/employees", label: "Employees & Access", group: "Overview", icon: "Users", anyOf: ["staff.manage"] },
  { path: "/audit-logs", label: "Activity Log", group: "Overview", icon: "BookOpen", anyOf: ["audit.view"] },

  { path: "/stock", label: "All stock", group: "Stock & hub", icon: "LayoutList", anyOf: ["stock.view"] },
  { path: "/stock/new", label: "Add stock", group: "Stock & hub", icon: "Plus", anyOf: ["stock.create"] },
  { path: "/stock/[id]", label: "Vehicle", group: "Stock & hub", icon: "Bike", anyOf: ["stock.view", "recon.view"], hidden: true, pattern: /^\/stock\/(?!(?:new|deck)$)[^/]+$/ },
  { path: "/overdue", label: "Document Verification", group: "Stock & hub", icon: "TriangleAlert", anyOf: ["stock.verify"] },
  { path: "/transit", label: "Transit", group: "Stock & hub", icon: "Truck", anyOf: ["transit.view"] },
  { path: "/receiving", label: "Receiving", group: "Stock & hub", icon: "PackageCheck", anyOf: ["hub.receive"] },
  { path: "/recon", label: "Reconditioning", group: "Stock & hub", icon: "Wrench", anyOf: ["recon.view"] },
  { path: "/stock/deck", label: "Stock Deck", group: "Stock & hub", icon: "Layers", anyOf: ["deck.view"], accent: "deck" },

  { path: "/verified", label: "Book & sell", group: "Sales", icon: "BadgeCheck", anyOf: ["sales.view"] },
  { path: "/enquiries", label: "Enquiries", group: "Sales", icon: "UserPlus", anyOf: ["leads.view"] },
  { path: "/deliveries", label: "Deliveries", group: "Sales", icon: "KeyRound", anyOf: ["delivery.view"] },
  { path: "/accounts", label: "Accounts", group: "Sales", icon: "Landmark", anyOf: ["accounts.view"] },

  { path: "/calls", label: "Call lists", group: "Calls", icon: "PhoneCall", anyOf: ["calls.view"] },
  { path: "/campaigns", label: "Campaigns", group: "Calls", icon: "Megaphone", anyOf: ["calls.view"] },

  { path: "/payments", label: "Seller payments", group: "Finance", icon: "Wallet", anyOf: ["payments.view"] },
  { path: "/fees", label: "RTO & transfer fees", group: "Finance", icon: "Landmark", anyOf: ["fees.view"] },
  { path: "/funds", label: "Funds & cash flow", group: "Finance", icon: "PiggyBank", anyOf: ["funds.view"] },

  { path: "/hr/employees", label: "Employees", group: "People", icon: "Users", anyOf: ["hr.view"] },
  { path: "/hr/attendance", label: "Attendance", group: "People", icon: "CalendarCheck", anyOf: ["hr.view"] },
  { path: "/hr/leave", label: "Leave requests", group: "People", icon: "Plane", anyOf: ["hr.view"] },
  { path: "/hr/roster", label: "Shift roster", group: "People", icon: "CalendarRange", anyOf: ["hr.view"] },
  { path: "/hr/payroll", label: "Payroll input", group: "People", icon: "FileSpreadsheet", anyOf: ["hr.view"] },
  // Settings live behind the gear button, not in the sidebar.
  { path: "/settings", label: "Settings", group: "Settings", icon: "Settings", anyOf: [], hidden: true },
  { path: "/team", label: "Team & roles", group: "Settings", icon: "UserCog", anyOf: ["settings.manage"], hidden: true },
  { path: "/branches", label: "Branches", group: "Settings", icon: "Building2", anyOf: ["settings.manage"], hidden: true },
];

// "Finance" and "People" are intentionally left out here: their routes still carry
// group: "Finance" / group: "People" for their own bookkeeping, but with no group in this
// list the sidebar never renders those section headers - the pages stay reachable (and
// permission-gated) via their own links/URLs. (HR's employee data also backs role-holder
// name resolution app-wide via role-context.tsx's NameSync, so lib/hr.ts stays untouched.)
export const NAV_GROUPS: NavGroup[] = ["Overview", "Stock & hub", "Sales", "Calls", "Settings"];

export function findRoute(pathname: string) {
  return ROUTES.find((r) => (r.pattern ? r.pattern.test(pathname) : r.path === pathname));
}

export function canOpen(role: Role, route: RouteDef) {
  return route.anyOf.length === 0 || route.anyOf.some((p) => can(role, p));
}

/** Roles that may open a route, for the 403 page. */
export function rolesFor(route: RouteDef) {
  return ROLE_ORDER.filter((r) => canOpen(r, route));
}
