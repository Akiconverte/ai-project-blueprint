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

export const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

const DB_FILE = path.join(process.cwd(), "users_database.json");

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
    expiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(), // 10 anos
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

export function isAdmin(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
}

export function readUsers(): UserAccount[] {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_USERS, null, 2), "utf8");
      return INITIAL_USERS;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    let users: UserAccount[] = JSON.parse(raw);

    // Garante que o Administrador Master sempre existe e é admin
    const masterExists = users.some((u) => u.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase());
    if (!masterExists) {
      users.unshift(INITIAL_USERS[0]);
      saveUsers(users);
    } else {
      // Força a role do master ser sempre admin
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

  // Não permite rebaixar ou desativar o Administrador Master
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
  };

  users[index] = updated;
  saveUsers(users);
  return updated;
}

export function deleteUser(id: string): boolean {
  const users = readUsers();
  const target = users.find((u) => u.id === id);
  if (!target || target.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
    // Bloqueia exclusão do master
    return false;
  }

  const filtered = users.filter((u) => u.id !== id);
  saveUsers(filtered);
  return true;
}
