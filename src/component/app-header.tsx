"use client";

import { useEffect, useRef, useState } from "react";
import { NavIcon } from "./nav-icon";
import { NameIcon } from "./name-icon";
import Image from "next/image";
import { useAuth } from "@/src/context/auth-context";

export function Header() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { logoutUrl?: string };
        window.location.href = data.logoutUrl ?? "/api/auth/login";
      } else {
        window.location.href = "/api/auth/login";
      }
    } catch {
      window.location.href = "/api/auth/login";
    }
  }

  const displayName = user?.name ?? "Loading...";
  const displayEmail = user?.email ?? "";
  const displayRole = user?.roleName ?? "";

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-[linear-gradient(180deg,rgba(255,253,249,0.98),rgba(255,253,249,0.9))] px-4 backdrop-blur md:px-6">
      <div className="flex h-auto py-0 items-center gap-3">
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
          {/* Notifications */}
          <button
            type="button"
            aria-label="Notifications"
            className="relative inline-flex size-10 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:border-navy hover:text-navy"
          >
            <NavIcon name="bell" className="size-4.5" />
            <span className="absolute right-1.5 top-1.5 inline-flex size-2 rounded-full bg-amber ring-2 ring-surface" />
          </button>

          {/* Profile trigger + dropdown */}
          <div ref={dropdownRef} className="relative ml-1">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex items-center gap-3 rounded-xl border border-line bg-surface px-2.5 py-1.5 shadow-[0_14px_24px_-20px_rgba(15,45,78,0.45)] transition hover:border-line-strong"
            >
              <NameIcon name={displayName} size="sm" />

              <div className="hidden sm:flex flex-col leading-tight text-left">
                <span className="text-[12.5px] font-semibold text-ink">
                  {displayName}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-mute">
                  {displayRole}
                </span>
              </div>

              {displayRole && (
                <span className="hidden sm:inline-flex items-center rounded-full bg-teal-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal">
                  {displayRole}
                </span>
              )}

              <svg
                viewBox="0 0 16 16"
                fill="currentColor"
                className={`size-3.5 text-mute transition-transform duration-200 ${profileOpen ? "rotate-180" : ""}`}
              >
                <path
                  fillRule="evenodd"
                  d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {/* Dropdown panel */}
            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-68 rounded-2xl border border-line bg-surface shadow-[0_24px_54px_-20px_rgba(18,42,69,0.32)] overflow-hidden">
                {/* User hero */}
                <div
                  className="px-4 py-4"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--nhq-navy) 0%, var(--nhq-navy-700) 100%)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <NameIcon
                      name={displayName}
                      size="lg"
                      className="rounded-xl ring-2 ring-white/20"
                    />
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-[13px] font-semibold text-white leading-tight">
                        {displayName}
                      </span>
                      {displayEmail && (
                        <span className="text-[11px] text-white/55 leading-tight truncate">
                          {displayEmail}
                        </span>
                      )}
                      {displayRole && (
                        <span className="mt-0.5 inline-flex w-fit items-center rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white/80">
                          {displayRole}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Role row */}
                <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
                  <svg
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className="size-3.5 shrink-0 text-mute"
                  >
                    <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12.735 14c.618 0 1.093-.561.872-1.139a6.002 6.002 0 0 0-11.215 0c-.22.578.254 1.139.872 1.139h9.47Z" />
                  </svg>
                  <span className="text-[11px] text-mute">
                    {displayRole} · NHQ Distributions
                  </span>
                </div>

                {/* Actions */}
                <div className="p-2">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-danger transition-colors hover:bg-danger-soft disabled:opacity-50"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="size-4 shrink-0"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25Z"
                        clipRule="evenodd"
                      />
                      <path
                        fillRule="evenodd"
                        d="M6 10a.75.75 0 0 1 .75-.75h9.546l-1.048-.943a.75.75 0 1 1 1.004-1.114l2.5 2.25a.75.75 0 0 1 0 1.114l-2.5 2.25a.75.75 0 1 1-1.004-1.114l1.048-.943H6.75A.75.75 0 0 1 6 10Z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {signingOut ? "Signing out…" : "Sign Out"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
