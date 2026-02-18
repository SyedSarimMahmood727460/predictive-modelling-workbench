import Link from "next/link";

interface HeroNavProps {
  active: "home" | "workbench" | "database";
}

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "/" },
  { id: "workbench", label: "Workbench", href: "/workbench" },
  { id: "database", label: "Database", href: "/database" }
] as const;

export function HeroNav({ active }: HeroNavProps) {
  return (
    <div className="hero-nav-slab" aria-label="Hero quick navigation">
      {NAV_ITEMS.map((item) => (
        <Link
          className={`hero-nav-link ${item.id === active ? "hero-nav-link-active" : ""}`}
          href={item.href}
          key={item.id}
        >
          {item.label}
        </Link>
      ))}
      <span className="hero-nav-badge" aria-hidden="true">
        +
      </span>
    </div>
  );
}
