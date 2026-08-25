import * as fs from "fs";
import * as path from "path";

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

const DB_FILE = path.join(process.cwd(), "users_database.json");

// Usuários iniciais padrão
const INITIAL_USERS: UserAccount[] = [
  {
    id: "admin-1",
    name: "Administrador",
    email: "admin@flowaki.com",
    password: "admin",
    role: "admin",
    planName: "Admin Master",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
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
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_USERS, null, 2), "utf8");
      return INITIAL_USERS;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Erro ao ler banco de usuários:", err);
    return INITIAL_USERS;
  }
}

export function saveUsers(users: UserAccount[]): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2), "utf8");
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
  let nextExpiresAt = current.expiresAt;

  if (updates.daysToAdd && updates.daysToAdd > 0) {
    const baseTime = Math.max(Date.now(), new Date(current.expiresAt).getTime());
    nextExpiresAt = new Date(baseTime + updates.daysToAdd * 24 * 60 * 60 * 1000).toISOString();
  }

  const updated: UserAccount = {
    ...current,
    ...updates,
    expiresAt: updates.expiresAt || nextExpiresAt,
  };

  users[index] = updated;
  saveUsers(users);
  return updated;
}

export function deleteUser(id: string): boolean {
  const users = readUsers();
  const filtered = users.filter((u) => u.id !== id);
  if (filtered.length === users.length) return false;
  saveUsers(filtered);
  return true;
}
