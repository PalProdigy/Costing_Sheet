import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { AuthProvider } from "@/src/context/auth-context";
import { PermissionProvider } from "@/src/context/permission-context";
import { getServerAuthContext } from "@/src/lib/server-auth-context";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NHQ CRM",
  description: "NHQ CRM System",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { currentUser } = await getServerAuthContext();
  const permissions = currentUser?.permissions.map((p) => p.key) ?? [];

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F5F8FC] text-slate-900">
        <AuthProvider>
          <PermissionProvider permissions={permissions}>
            <div className="min-h-screen bg-[#F5F8FC]">
              {children}
            </div>
          </PermissionProvider>
        </AuthProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
