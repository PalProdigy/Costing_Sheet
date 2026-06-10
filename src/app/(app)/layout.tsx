import { Header } from "@/src/component/app-header";
import AppFooter from "@/src/component/app-footer";
import AuthGuard from "@/src/component/auth-guard";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-1 flex-col bg-white">
        <Header />
        <main className="flex-1 overflow-x-hidden pb-5 px-4 md:pb-6 md:px-6 xl:pb-8 xl:px-8">
          {children}
        </main>
        <AppFooter />
      </div>
    </AuthGuard>
  );
}
