"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { DEMO_USERS, ROLES, ROLE_ORDER, effectivePermissions, resolvePanels, type Permission, type Role, type RouteDef } from "./rbac";
import { DEFAULT_ROLE, currentRole, getSessionEmployee, sessionInScope, sessionScope, setRole, setSessionEmployee, subscribeRole } from "./session";
import { hydrateRoleNames, setRoleNames, useRoleNames } from "./user-names";
import { employees } from "./hr";
import { hydrateBranchNames, useBranchNames } from "./branch-names";

interface RoleContextValue {
  role: Role;
  user: (typeof DEMO_USERS)[Role];
  roleDef: (typeof ROLES)[Role];
  setRole: (role: Role) => void;
  can: (permission: Permission) => boolean;
  inScope: (branchId: string) => boolean;
  /** Whether the signed-in person can open a route, honouring their employee record's panel overrides. */
  canOpenRoute: (route: RouteDef) => boolean;
  /** Current display name of whoever holds a role (from the HR employee master). */
  nameOf: (role: Role) => string;
}

const RoleContext = createContext<RoleContextValue | null>(null);

/** Keeps role holders' display names in step with the HR employee master. */
function NameSync() {
  const { items, ready } = employees.useItems();
  useEffect(hydrateRoleNames, []);
  useEffect(hydrateBranchNames, []);
  useEffect(() => {
    if (!ready) return;
    const map: Partial<Record<Role, string>> = {};
    for (const e of items) if (e.rbacRole && e.status !== "exited" && !map[e.rbacRole]) map[e.rbacRole] = e.name;
    setRoleNames(map);
  }, [items, ready]);
  return null;
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const role = useSyncExternalStore(subscribeRole, currentRole, () => DEFAULT_ROLE);
  const nameOf = useRoleNames();
  const allNames = ROLE_ORDER.map(nameOf).join("|");
  const branchNames = useBranchNames();
  // Whoever currently holds this role may have their own panel overrides set in Employees &
  // Access - apply those (grant a module the role lacks, or withhold one it has) before
  // exposing can()/canOpenRoute(), so the sidebar and every route guard see the same picture.
  const { items: staff } = employees.useItems();
  // The signed-in person's own record (by employee id, else login email) - never "first holder of this role".
  const sessionVersion = useSyncExternalStore(subscribeRole, () => localStorage.getItem("tw-employee-profile") ?? "", () => "");
  const me = useMemo(() => getSessionEmployee(), [sessionVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const holder = me
    ? staff.find((e) => e.id === me.id && e.status !== "exited") ?? staff.find((e) => e.status !== "exited" && e.email.trim().toLowerCase() === me.email)
    : undefined;
  // Keep the cached profile (name/branch/role) in step with the live employee record.
  useEffect(() => {
    if (!me || !holder || !holder.rbacRole) return;
    if (holder.id !== me.id || holder.name !== me.name || holder.branchId !== me.branchId || holder.rbacRole !== me.rbacRole || JSON.stringify(holder.branchIds) !== JSON.stringify(me.branchIds)) {
      setSessionEmployee(holder);
    }
  }, [holder, me]);
  const panelAccess = holder?.panelAccess;
  const legacyPanels = holder?.allowedPanels;
  const permissions = useMemo(() => effectivePermissions(role, resolvePanels(role, panelAccess, legacyPanels)), [role, panelAccess, legacyPanels]);
  const value = useMemo<RoleContextValue>(
    () => ({
      role,
      user: me && me.rbacRole === role
        ? { ...DEMO_USERS[role], id: me.id, name: me.name, base: me.branchId }
        : { ...DEMO_USERS[role], name: nameOf(role) },
      roleDef: { ...ROLES[role], scope: sessionScope(role) },
      setRole,
      can: (p) => permissions.includes(p),
      inScope: (b) => sessionInScope(role, b),
      canOpenRoute: (route) => route.anyOf.length === 0 || route.anyOf.some((p) => permissions.includes(p)),
      nameOf,
    }),
    // allNames / branchNames change on a rename, so every screen using the context refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, allNames, branchNames, permissions, me],
  );
  return (
    <RoleContext.Provider value={value}>
      <NameSync />
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside <RoleProvider>");
  return ctx;
}
