type IconName =
  | "dashboard"
  | "wallet"
  | "bank"
  | "package"
  | "approvals"
  | "reports"
  | "users"
  | "admin"
  | "audit"
  | "settings"
  | "search"
  | "calendar"
  | "bell"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "trend-up"
  | "trend-down"
  | "dot"
  | "menu"
  | "plus"
  | "filter"
  | "download"
  | "print"
  | "help"
  | "logout"
  | "eye"
  | "edit"
  | "alert"
  | "home";

type Props = {
  name: IconName;
  className?: string;
};

const common = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function NavIcon({ name, className }: Props) {
  switch (name) {
    case "dashboard":
      return (
        <svg {...common} className={className} aria-hidden>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h12A1.5 1.5 0 0 1 19 6.5V8" />
          <path d="M3 7.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1H5.5A2.5 2.5 0 0 1 3 7.5Z" />
          <circle cx="16.5" cy="14" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "bank":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M3 10 12 4l9 6" />
          <path d="M5 10v8M9 10v8M15 10v8M19 10v8" />
          <path d="M3 20h18" />
        </svg>
      );
    case "package":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M12 3 3 7.5v9L12 21l9-4.5v-9Z" />
          <path d="M3 7.5 12 12l9-4.5" />
          <path d="M12 12v9" />
          <path d="m7.5 5.25 9 4.5" />
        </svg>
      );
    case "approvals":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M9 12.5 11 14.5 15.5 10" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M3 21h18" />
          <rect x="5" y="11" width="3" height="8" rx="0.5" />
          <rect x="10.5" y="7" width="3" height="12" rx="0.5" />
          <rect x="16" y="14" width="3" height="5" rx="0.5" />
        </svg>
      );
    case "users":
      return (
        <svg {...common} className={className} aria-hidden>
          <circle cx="9" cy="8" r="3.25" />
          <path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
          <circle cx="16.5" cy="9" r="2.5" />
          <path d="M15 14.5c3 .2 5 2.3 5 5" />
        </svg>
      );
    case "admin":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m12 3 7 3v5c0 4.6-3 8.8-7 10-4-1.2-7-5.4-7-10V6l7-3Z" />
          <path d="M9.5 12.5 11.3 14.3 14.8 10.8" />
        </svg>
      );
    case "audit":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
          <path d="M14 3v4h4" />
          <path d="M9 12h7M9 16h7M9 8h2" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common} className={className} aria-hidden>
          <circle cx="12" cy="12" r="2.75" />
          <path d="M19.5 12a7.5 7.5 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2.3-1.3l-.4-2.4h-4l-.4 2.4a7.5 7.5 0 0 0-2.3 1.3l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 2.3 1.3l.4 2.4h4l.4-2.4a7.5 7.5 0 0 0 2.3-1.3l2.3.9 2-3.4-2-1.5c.06-.43.1-.86.1-1.3Z" />
        </svg>
      );
    case "search":
      return (
        <svg {...common} className={className} aria-hidden>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...common} className={className} aria-hidden>
          <rect x="3.5" y="5" width="17" height="15" rx="1.5" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" />
        </svg>
      );
    case "bell":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
      );
    case "chevron-down":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case "chevron-left":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m15 6-6 6 6 6" />
        </svg>
      );
    case "chevron-right":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
    case "trend-up":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m4 17 6-6 4 4 6-7" />
          <path d="M15 8h5v5" />
        </svg>
      );
    case "trend-down":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m4 7 6 6 4-4 6 7" />
          <path d="M15 16h5v-5" />
        </svg>
      );
    case "dot":
      return (
        <svg {...common} className={className} aria-hidden>
          <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "filter":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M4 7h16M7 12h10M10 17h4" />
        </svg>
      );
    case "download":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M12 4v10" />
          <path d="m8 10 4 4 4-4" />
          <path d="M5 19h14" />
        </svg>
      );
    case "print":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M7 8V4h10v4" />
          <rect x="6" y="14" width="12" height="6" rx="1.5" />
          <path d="M6 10H5a2 2 0 0 0-2 2v3h3" />
          <path d="M18 10h1a2 2 0 0 1 2 2v3h-3" />
        </svg>
      );
    case "help":
      return (
        <svg {...common} className={className} aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.8.6-1.5 1.1-1.5 2" />
          <circle cx="12" cy="17" r="0.75" fill="currentColor" stroke="none" />
        </svg>
      );
    case "logout":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M9 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3" />
          <path d="M13 8l4 4-4 4" />
          <path d="M8 12h9" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.75" />
        </svg>
      );
    case "edit":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="m4 20 4.5-1 9-9a2.1 2.1 0 0 0-3-3l-9 9L4 20Z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
      );
    case "alert":
      return (
        <svg {...common} className={className} aria-hidden>
          <path d="M12 4 3.5 19h17L12 4Z" />
          <path d="M12 9v4" />
          <circle cx="12" cy="16.5" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}
