"use client";

import { usePathname } from "next/navigation";
import { NavIcon } from "./nav-icon";
import Image from "next/image";

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[linear-gradient(180deg,rgba(255,253,249,0.98),rgba(255,253,249,0.9))] px-4 backdrop-blur md:px-6">
      <div className="flex h-auto py-1 items-center gap-3">
        <div>
          <Image
            src="/brand/nhq-logo.png"
            alt="NHQ Distributions Pvt. Ltd"
            width={78}
            height={48}
            className=""
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-label="Notifications"
            className="relative inline-flex size-10 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:border-navy hover:text-navy"
          >
            <NavIcon name="bell" className="size-4.5" />
            <span className="absolute right-1.5 top-1.5 inline-flex size-2 rounded-full bg-amber ring-2 ring-surface" />
          </button>

          <div className="ml-1 flex items-center gap-3 rounded-xl border border-line bg-surface px-2.5 py-1.5 shadow-[0_14px_24px_-20px_rgba(15,45,78,0.45)]">
            <div className="flex size-8 items-center justify-center rounded-full bg-navy text-[11px] font-semibold text-white">
              RH
            </div>
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-[12.5px] font-semibold text-ink">
                Rifat Hridoy
              </span>
              <span className="text-[10px] uppercase tracking-wider text-mute">
                Finance Officer
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center rounded-full bg-teal-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal">
              Approver
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
