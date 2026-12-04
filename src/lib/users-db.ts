import * as fs from "fs";
import * as path from "path";
import { MASTER_ADMIN_EMAIL, isAdmin } from "./auth-helpers";

export { MASTER_ADMIN_EMAIL, isAdmin };

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: "admin" | "user";
  planName: string;
  createdAt: string;
  expiresAt: string;
  isActive: boolean;
}

function getDbPath(): string {
  try {
    const cwd = typeof process !== "undefined" && typeof process.cwd === "function" ? process.cwd() : ".";
    return path.join(cwd, "users_database.json");
  } catch (_e) {
    return "users_database.json";
  }
}

// Usuários iniciais com Administrador Master oficial
const INITIAL_USERS: UserAccount[] = [
  {
    id: "admin-master",
    name: "Administrador Master",
    email: MASTER_ADMIN_EMAIL,
    password: "admin",
    role: "admin",
    planName: "Master Lifetime",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  },
  {
    id: "user-1",
    name: "Maicon",
    email: "bibliainanime@gmail.com",
    password: "123",
    role: "user",
    planName: "Solo Pro",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    isActive: true,
  }
];

export function readUsers(): UserAccount[] {
  try {
    const dbPath = getDbPath();
    if (!fs.existsSync(dbPath)) {
      fs.writeFileSync(dbPath, JSON.stringify(INITIAL_USERS, null, 2), "utf8");
      return INITIAL_USERS;
    }
    const raw = fs.readFileSync(dbPath, "utf8");
    let users: UserAccount[] = JSON.parse(raw);

    const masterExists = users.some((u) => u.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase());
    if (!masterExists) {
      const masterUser = INITIAL_USERS[0];
      if (masterUser) users.unshift(masterUser);
      saveUsers(users);
    } else {
      users = users.map((u) => {
        if (u.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
          return { ...u, role: "admin", planName: "Master Lifetime", isActive: true };
        }
        return u;
      });
    }
    return users;
  } catch (err) {
    console.error("Erro ao ler banco de usuários:", err);
    return INITIAL_USERS;
  }
}

export function saveUsers(users: UserAccount[]): void {
  try {
    const dbPath = getDbPath();
    fs.writeFileSync(dbPath, JSON.stringify(users, null, 2), "utf8");
  } catch (err) {
    console.error("Erro ao salvar banco de usuários:", err);
  }
}

export function calculateTimeRemaining(expiresAtStr: string) {
  const expiresAt = new Date(expiresAtStr).getTime();
  const diffMs = expiresAt - Date.now();

  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      isExpired: true,
      timeDisplay: "Expirado",
    };
  }

  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));

  return {
    days,
    hours,
    minutes,
    isExpired: false,
    timeDisplay: `${days}d ${hours}h ${minutes}m`,
  };
}

export function findUserByEmail(email: string): UserAccount | undefined {
  const users = readUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(data: {
  name: string;
  email: string;
  password?: string;
  planName?: string;
  days: number;
}): UserAccount {
  const users = readUsers();
  const expiresAt = new Date(Date.now() + (data.days || 30) * 24 * 60 * 60 * 1000).toISOString();

  const newUser: UserAccount = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    password: data.password || "123456",
    role: "user",
    planName: data.planName || "Solo Pro",
    createdAt: new Date().toISOString(),
    expiresAt,
    isActive: true,
  };

  users.push(newUser);
  saveUsers(users);
  return newUser;
}

export function updateUser(
  id: string,
  updates: Partial<UserAccount> & { daysToAdd?: number }
): UserAccount | null {
  const users = readUsers();
  const index = users.findIndex((u) => u.id === id);
  if (index === -1) return null;

  const current = users[index];
  if (!current) return null;

  if (current.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
    updates.role = "admin";
    updates.isActive = true;
  }

  let nextExpiresAt = current.expiresAt;
  if (updates.daysToAdd && updates.daysToAdd > 0) {
    const baseTime = Math.max(Date.now(), new Date(current.expiresAt).getTime());
    nextExpiresAt = new Date(baseTime + updates.daysToAdd * 24 * 60 * 60 * 1000).toISOString();
  }

  const updated: UserAccount = {
    ...current,
    ...updates,
    expiresAt: updates.expiresAt || nextExpiresAt,
  } as UserAccount;

  users[index] = updated;
  saveUsers(users);
  return updated;
}

export function deleteUser(id: string): boolean {
  const users = readUsers();
  const target = users.find((u) => u.id === id);
  if (!target || target.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
    return false;
  }

  const filtered = users.filter((u) => u.id !== id);
  saveUsers(filtered);
  return true;
}
