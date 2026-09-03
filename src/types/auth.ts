export type UserRole = "admin" | "propietario" | "inquilino";

export interface AuthUser {
  id?: string | number;
  email?: string;
  rol?: UserRole; // keep 'rol' to match existing persisted shape
  inquilinoId?: string | null;
  [key: string]: any;
}

export type MaybeAuthUser = AuthUser | null;
