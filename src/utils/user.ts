import type { User } from "../api/auth";

function nameParts(user: User | null): string[] {
    const displayName = user?.name.trim();

    if (displayName) {
        return displayName.split(/\s+/u);
    }

    const emailName = user?.email.split("@")[0]?.trim() || "User";

    return emailName.split(/[._-]+/u).filter(Boolean);
}

export function userFirstName(user: User | null): string {
    return nameParts(user)[0] || "there";
}

export function userInitials(user: User | null): string {
    const parts = nameParts(user);
    const firstInitial = parts[0]?.charAt(0) || "U";
    const lastInitial = parts.length > 1
        ? parts[parts.length - 1]?.charAt(0) || ""
        : "";

    return `${firstInitial}${lastInitial}`.toLocaleUpperCase();
}
