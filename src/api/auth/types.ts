export type UserRole = "SHAMAN_KING" | "NARU" | "ADMIN" | "USER";

export interface User {
    id: string;
    email: string;
    name: string;
    defaultCurrency: string;
    role: UserRole;
}

export interface SignupRequest {
    name: string;
    email: string;
    password: string;
    defaultCurrency: string;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}
