export const USER_STATUS = {
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
};

export const USER_ROLE = {
  user: "user",
  admin: "admin",
  superadmin: "superadmin",
};

export function isApproved(user) {
  return user?.status === USER_STATUS.approved;
}

export function isAdmin(user) {
  return (
    isApproved(user) &&
    (user?.role === USER_ROLE.admin || user?.role === USER_ROLE.superadmin)
  );
}

export function isSuperAdmin(user) {
  return isApproved(user) && user?.role === USER_ROLE.superadmin;
}

export function authDenialCode(user) {
  if (!user) return "pending_approval";
  if (user.status === USER_STATUS.pending) return "pending_approval";
  if (user.status === USER_STATUS.rejected) return "access_denied";
  if (user.status !== USER_STATUS.approved) return "access_denied";
  return null;
}

export function displayNameFromEmail(email) {
  const local = String(email || "").split("@")[0] || "User";
  return local.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "User";
}
