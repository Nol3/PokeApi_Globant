import type { AuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";
import CredentialsProvider from "next-auth/providers/credentials";

/**
 * Solo en desarrollo local: permite entrar con un usuario ficticio para
 * probar "Me gusta" y la colección sin configurar OAuth de GitHub.
 * Nunca se registra cuando NODE_ENV === "production".
 */
export function isDevAuthEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.DEV_AUTH === "1";
}

export const authOptions: AuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID ?? "github-client-id-not-configured",
      clientSecret: process.env.GITHUB_SECRET ?? "github-client-secret-not-configured",
      authorization: {
        params: {
          redirect_uri: process.env.NEXTAUTH_URL
            ? `${process.env.NEXTAUTH_URL}/api/auth/callback/github`
            : process.env.VERCEL_URL
              ? `https://${process.env.VERCEL_URL}/api/auth/callback/github`
              : "http://localhost:3000/api/auth/callback/github",
        },
      },
    }),
    ...(isDevAuthEnabled()
      ? [
          CredentialsProvider({
            id: "dev",
            name: "Demo local",
            credentials: {},
            async authorize() {
              return {
                id: "dev-user",
                name: "Demo Local",
                email: "demo@pokeforge.local",
                image: null,
              } as { id: string; name: string; email: string; image: string | null };
            },
          }),
        ]
      : []),
  ],
  secret:
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV !== "production" ? "pokeforge-dev-only-secret" : undefined),
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as { id?: string }).id = token.sub;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith(baseUrl)) return url;
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      return baseUrl;
    },
  },
};
