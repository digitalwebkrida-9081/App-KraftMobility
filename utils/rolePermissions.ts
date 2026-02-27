/**
 * Role-Based Access Control (RBAC) Configuration
 *
 * This file defines what features are accessible to each role
 */

export type UserRole = "Admin" | "Operator" | "HR" | "End-User";

export interface Permission {
  canCreateTicket: boolean;
  canViewAllTickets: boolean;
  canEditTicket: boolean;
  canDeleteTicket: boolean;
  canAssignTicket: boolean;
  canViewAnalytics: boolean;
  canManageUsers: boolean;
  canExtendTicketTime: boolean;
  canAddNotes: boolean;
  canViewNotes: boolean;
  canChangeTicketStatus: boolean;
  canViewRatings: boolean;
}

/**
 * Permissions matrix for each role
 */
const rolePermissions: Record<UserRole, Permission> = {
  Admin: {
    canCreateTicket: false, // Admins manage tickets, don't create them
    canViewAllTickets: true,
    canEditTicket: false, // Cannot edit ticket content (only manage status/assignment)
    canDeleteTicket: true,
    canAssignTicket: true,
    canViewAnalytics: true,
    canManageUsers: true,
    canExtendTicketTime: false, // Operators extend time, not admins
    canAddNotes: true,
    canViewNotes: true,
    canChangeTicketStatus: true,
    canViewRatings: true,
  },
  Operator: {
    canCreateTicket: false, // Operators work on tickets, don't create them
    canViewAllTickets: true,
    canEditTicket: false, // Can edit ticket content while working on it
    canDeleteTicket: false, // Cannot delete
    canAssignTicket: false, // Cannot assign (Admin only)
    canViewAnalytics: true, // Can view analytics
    canManageUsers: false,
    canExtendTicketTime: false, // Can extend time while working
    canAddNotes: true,
    canViewNotes: true,
    canChangeTicketStatus: true, // Can change status of their tickets
    canViewRatings: false,
  },
  HR: {
    canCreateTicket: false, // HR doesn't create tickets
    canViewAllTickets: true, // Only sees HR-related tickets
    canEditTicket: false,
    canDeleteTicket: false,
    canAssignTicket: false,
    canViewAnalytics: true,
    canManageUsers: true, // Can manage users
    canExtendTicketTime: false,
    canAddNotes: false,
    canViewNotes: true,
    canChangeTicketStatus: false,
    canViewRatings: true,
  },
  "End-User": {
    canCreateTicket: true, // End users create tickets
    canViewAllTickets: false, // Only sees their own tickets
    canEditTicket: true, // Cannot edit after creation
    canDeleteTicket: false,
    canAssignTicket: false,
    canViewAnalytics: true,
    canManageUsers: false,
    canExtendTicketTime: true,
    canAddNotes: false,
    canViewNotes: true, // Can view notes on their tickets
    canChangeTicketStatus: false,
    canViewRatings: false,
  },
};

/**
 * Get permissions for a specific role
 */
export const getPermissions = (role: UserRole | string): Permission => {
  return rolePermissions[role as UserRole] || rolePermissions["End-User"];
};

/**
 * Check if a role has a specific permission
 */
export const hasPermission = (
  role: UserRole | string,
  permission: keyof Permission,
): boolean => {
  const permissions = getPermissions(role);
  return permissions[permission];
};

/**
 * Check if the user can access a specific screen/route
 */
export const canAccessRoute = (
  role: UserRole | string,
  route: string,
): boolean => {
  const permissions = getPermissions(role);

  // Route-based access control
  const routePermissions: Record<string, (p: Permission) => boolean> = {
    "/create-ticket": (p) => p.canCreateTicket,
    "/tickets": (p) => p.canViewAllTickets || p.canCreateTicket, // Everyone can see tickets page
    "/users": (p) => p.canManageUsers,
    "/analytics": (p) => p.canViewAnalytics,
  };

  const check = routePermissions[route];
  return check ? check(permissions) : true; // Default to true for unlisted routes
};
