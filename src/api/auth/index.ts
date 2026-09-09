import { http } from "../http";
import type { AuthResponse, LoginRequest, SignupRequest, User } from "./types";

export const authApi = {
    async me(): Promise<User> {
        const { data } = await http.get<User>("/users/me");
        return data;
    },

    async signup(payload: SignupRequest): Promise<AuthResponse> {
        const { data } = await http.post<AuthResponse>("/auth/signup", payload);
        return data;
    },

    async login(payload: LoginRequest): Promise<AuthResponse> {
        const { data } = await http.post<AuthResponse>("/auth/login", payload);
        return data;
    },
};

export type { AuthResponse, LoginRequest, SignupRequest, User, UserRole } from "./types";
