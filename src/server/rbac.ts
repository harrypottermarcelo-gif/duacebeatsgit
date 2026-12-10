// DUACE OS — Role-Based Access Control (RBAC) Matrix & Permission Engine
// Enforced strictly on the backend (API routes + Server Components).

export type UserRole = "SUPER_ADMIN" | "ADMIN" | "SALES_MARKETING" | "CLIENT";
export type AccountStatus = "ACTIVE" | "BLOCKED";

export const ALL_PERMISSIONS = [
  "marketplace.manage", // Exclusive to DUACE unless explicitly delegated
  "users.manage",       // Create/edit/block/delete users & permissions (DUACE only)
  "users.view",         // Read-only user directory
  "content.manage",     // Site editorial content & press kit management
  "orders.view",        // Read-only orders list
  "orders.manage",      // Update order statuses / fulfillment
  "sales.view",         // Revenue, conversion & sales dashboards
  "marketing.view",     // Read-only coupons, banners & campaigns
  "marketing.manage",   // Create/edit coupons, campaigns & banners
  "audit.view",         // Security & admin audit logs
  "settings.manage",    // Critical platform settings
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<
  Permission,
  { pt: string; en: string; critical?: boolean }
> = {
  "marketplace.manage": {
    pt: "Gerenciar Marketplace (Publicar/Editar Beats, Plugins e Arquivos)",
    en: "Manage Marketplace (Publish/Edit Beats, Plugins & Digital Files)",
    critical: true,
  },
  "users.manage": {
    pt: "Gerenciar Usuários & Permissões",
    en: "Manage Users & Roles",
    critical: true,
  },
  "users.view": {
    pt: "Visualizar Usuários",
    en: "View Users Directory",
  },
  "content.manage": {
    pt: "Gerenciar Conteúdo do Site",
    en: "Manage Site Content",
  },
  "orders.view": {
    pt: "Visualizar Pedidos",
    en: "View Orders",
  },
  "orders.manage": {
    pt: "Gerenciar Pedidos & Transações",
    en: "Manage Orders & Transactions",
  },
  "sales.view": {
    pt: "Visualizar Relatórios de Vendas & Faturamento",
    en: "View Sales & Revenue Reports",
  },
  "marketing.view": {
    pt: "Visualizar Campanhas & Cupons",
    en: "View Marketing Campaigns & Coupons",
  },
  "marketing.manage": {
    pt: "Criar/Editar Cupons, Banners & Campanhas",
    en: "Manage Coupons, Banners & Campaigns",
  },
  "audit.view": {
    pt: "Visualizar Logs de Auditoria",
    en: "View Security Audit Logs",
  },
  "settings.manage": {
    pt: "Configurações Críticas da Plataforma",
    en: "Critical Platform Settings",
    critical: true,
  },
};

export const ROLE_META: Record<
  UserRole,
  {
    level: number;
    labelPt: string;
    labelEn: string;
    dashboardPath: string;
    defaultPermissions: Permission[];
  }
> = {
  SUPER_ADMIN: {
    level: 1,
    labelPt: "Super Administrador (DUACE)",
    labelEn: "Super Administrator (DUACE)",
    dashboardPath: "/dashboard/admin",
    defaultPermissions: [...ALL_PERMISSIONS],
  },
  ADMIN: {
    level: 2,
    labelPt: "Administrador do Site",
    labelEn: "Site Administrator",
    dashboardPath: "/dashboard/site-admin",
    // Notice: does NOT include marketplace.manage or users.manage by default!
    defaultPermissions: ["content.manage", "users.view", "orders.view", "sales.view", "marketing.view"],
  },
  SALES_MARKETING: {
    level: 3,
    labelPt: "Vendas & Marketing",
    labelEn: "Sales & Marketing Manager",
    dashboardPath: "/dashboard/sales",
    // Read-only commercial intelligence by default!
    defaultPermissions: ["sales.view", "orders.view", "marketing.view"],
  },
  CLIENT: {
    level: 4,
    labelPt: "Cliente",
    labelEn: "Client",
    dashboardPath: "/dashboard/client",
    defaultPermissions: [],
  },
};

export function getDashboardPathForRole(role: UserRole): string {
  return ROLE_META[role]?.dashboardPath ?? "/dashboard/client";
}

export function hasPermission(
  user: { role: UserRole; status: AccountStatus; permissions: Permission[] } | null | undefined,
  permission: Permission
): boolean {
  if (!user || user.status !== "ACTIVE") return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "CLIENT") return false;
  return user.permissions.includes(permission);
}

export function hasAnyAdminAccess(
  user: { role: UserRole; status: AccountStatus } | null | undefined
): boolean {
  if (!user || user.status !== "ACTIVE") return false;
  return user.role === "SUPER_ADMIN" || user.role === "ADMIN" || user.role === "SALES_MARKETING";
}

export function sanitizePermissionsForRole(role: UserRole, requested: string[]): Permission[] {
  if (role === "SUPER_ADMIN") return [...ALL_PERMISSIONS];
  if (role === "CLIENT") return [];
  const validSet = new Set<string>(ALL_PERMISSIONS);
  // Sales & Marketing can never hold users.manage, settings.manage, or marketplace.manage
  const forbiddenForSales = new Set<string>([
    "users.manage",
    "settings.manage",
    "marketplace.manage",
    "audit.view",
    "content.manage",
  ]);
  // Site Admin can never hold users.manage or settings.manage
  const forbiddenForAdmin = new Set<string>(["users.manage", "settings.manage"]);

  return requested.filter((p): p is Permission => {
    if (!validSet.has(p)) return false;
    if (role === "SALES_MARKETING" && forbiddenForSales.has(p)) return false;
    if (role === "ADMIN" && forbiddenForAdmin.has(p)) return false;
    return true;
  });
}

