import { DEMO_USERS, ROLES, can, inScope, type Permission, type Role } from "./rbac";
import { roleName } from "./user-names";

/*
 * The signed-in demo user. Stands in for the server session: store mutations call
 * assertCan() the way the API will check permissions, so bypassing a hidden button
 * doesn't bypass the rule.
 */

const KEY = "tw-role";
export const DEFAULT_ROLE: Role = "managing_partner";

const listeners = new Set<() => void>();

export function getRole(): Role | null {
  try {
    const stored = typeof window !== "undefined" ? (localStorage.getItem(KEY) as Role | null) : null;
    return stored && stored in ROLES ? stored : null;
  } catch {
    return null;
  }
}

export function setRole(role: Role) {
  try {
    // A different role than the stored profile's means that profile is stale - never mix them.
    const prof = localStorage.getItem("tw-employee-profile");
    if (prof && (JSON.parse(prof) as { rbacRole?: Role }).rbacRole !== role) {
      localStorage.removeItem("tw-employee-profile");
      localStorage.removeItem("tw-employee-id");
      localStorage.removeItem("tw-employee-name");
    }
    localStorage.setItem(KEY, role);
  } catch {
    // storage blocked: role still changes for this page view below
  }
  memory = role;
  listeners.forEach((l) => l());
}

let memory: Role | null = null;

export function currentRole(): Role {
  return memory ?? getRole() ?? DEFAULT_ROLE;
}
export function hasActiveSession(): boolean {
  return !!(memory ?? getRole());
  return Boolean(memory ?? getRole());
}

/** Sign-out: forgets the stored role so the next visit starts from DEFAULT_ROLE, same as a first-ever visit. */
export function clearSession() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem("tw-employee-id");
    localStorage.removeItem("tw-employee-name");
    localStorage.removeItem("tw-employee-profile");
    sessionStorage.clear();
  } catch {
    // storage blocked: memory reset below still clears it for this page view
  }
  memory = null;
  listeners.forEach((l) => l());
}

/*
 * The exact employee record behind the signed-in account. Roles such as Branch Manager and Branch
 * Accountant are held by several people (one per branch), so a role alone can never identify the
 * user - the session keeps the employee's own id/email/name/role/branch, resolved by login email.
 */
export interface SessionEmployee {
  id: string;
  email: string;
  name: string;
  rbacRole: Role;
  branchId: string;
  branchIds?: string[];
}

const PROFILE_KEY = "tw-employee-profile";

export function getSessionEmployee(): SessionEmployee | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as SessionEmployee;
    return p && p.id && p.rbacRole && p.rbacRole in ROLES ? p : null;
  } catch {
    return null;
  }
}

export function setSessionEmployee(e: { id: string; email: string; name: string; rbacRole?: Role; branchId: string; branchIds?: string[] }) {
  if (!e.rbacRole) return;
  const profile: SessionEmployee = { id: e.id, email: e.email.trim().toLowerCase(), name: e.name, rbacRole: e.rbacRole, branchId: e.branchId, branchIds: e.branchIds };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem("tw-employee-id", profile.id);
    localStorage.setItem("tw-employee-name", profile.name);
  } catch {
    // storage blocked
  }
  listeners.forEach((l) => l());
}

/** Roles that belong to specific branches: several people hold them, each pinned to their own branch. */
const BRANCH_BOUND: readonly Role[] = ["branch_manager", "branch_accountant"];

/** Branches the signed-in user may see: their own assigned branch(es) for branch-bound roles, else the role's scope. */
export function sessionInScope(role: Role, branchId: string) {
  const me = getSessionEmployee();
  if (me && me.rbacRole === role && BRANCH_BOUND.includes(role)) {
    const own = me.branchIds?.length ? me.branchIds : [me.branchId];
    return own.includes(branchId);
  }
  return inScope(role, branchId);
}

export function subscribeRole(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getActor() {
  const role = currentRole();
  const demo = DEMO_USERS[role] || { id: "u-unknown", name: "User", role, base: "b1" };

  try {
    if (typeof window !== "undefined") {
      const emp = getSessionEmployee();
      if (emp && emp.rbacRole === role) {
        return { ...demo, id: emp.id, name: emp.name, base: emp.branchId || demo.base, role: emp.rbacRole };
      }
      const storedName = localStorage.getItem("tw-employee-name");
      const storedId = localStorage.getItem("tw-employee-id");
      return {
        ...demo,
        id: storedId || demo.id,
        name: storedName || demo.name,
      };
    }
  } catch {}

  return demo;
}

export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`Not allowed: ${ROLES[currentRole()].label} can't do "${permission}"`);
  }
}

export function assertCan(permission: Permission) {
  if (!can(currentRole(), permission)) throw new ForbiddenError(permission);
}

export function assertScope(branchId: string) {
  if (!sessionInScope(currentRole(), branchId)) throw new Error("Not allowed: this branch is outside your scope");
}
