export type AuthScreen =
    | "login"
    | "signup"
    | "forgot-password"
    | "reset-password"
    | "signup-success"
    | "error";

export interface AuthScreenMeta {
    title: string;
    description: string;
}

export const AUTH_SCREEN_META: Record<AuthScreen, AuthScreenMeta> = {
    login: {
        title: "Welcome back",
        description: "Enter your details to continue to Skill-Verse.",
    },
    signup: {
        title: "Create your account",
        description: "It's free, and it only takes a minute.",
    },
    "forgot-password": {
        title: "Reset your password",
        description: "Enter your email and we'll send you a secure reset link.",
    },
    "reset-password": {
        title: "Set a new password",
        description: "Choose a strong password you don't use anywhere else.",
    },
    "signup-success": {
        title: "Check your inbox",
        description: "Open the link we sent to verify your email address.",
    },
    error: {
        title: "We couldn't finish that",
        description: "This link may be invalid or may have expired.",
    },
};
