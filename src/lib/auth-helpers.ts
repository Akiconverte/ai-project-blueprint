export const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

export function isAdmin(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
}
