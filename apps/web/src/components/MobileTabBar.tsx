import { BookOpen, House, Pin, Refrigerator, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useCatalogStore } from "../features/recipes/model/catalog-store";
import styles from "./MobileTabBar.module.css";

export function MobileTabBar() {
  const locale = useCatalogStore((state) => state.locale);
  const pinnedCount = useCatalogStore((state) => state.pinnedRecipeIds.length);
  const items = [
    { to: "/", label: locale === "en" ? "Home" : "首页", icon: House, end: true },
    {
      to: "/pantry",
      label: locale === "en" ? "Pantry" : "冰箱",
      icon: Refrigerator,
    },
    {
      to: "/recipes",
      label: locale === "en" ? "Recipes" : "菜谱",
      icon: BookOpen,
      featured: true,
    },
    {
      to: "/menu",
      label: locale === "en" ? "Menu" : "菜单",
      icon: Pin,
      badge: pinnedCount,
    },
    { to: "/settings", label: locale === "en" ? "Me" : "我的", icon: Settings },
  ];

  return (
    <nav className={styles.tabBar} aria-label={locale === "en" ? "Mobile navigation" : "移动导航"}>
      {items.map(({ to, label, icon: Icon, end, featured, badge }) => (
        <NavLink
          key={to}
          className={({ isActive }) =>
            [styles.tab, featured ? styles.featured : "", isActive ? styles.active : ""]
              .filter(Boolean)
              .join(" ")
          }
          end={end}
          to={to}
          aria-label={label}
        >
          <span className={styles.icon}>
            <Icon aria-hidden="true" />
            {badge ? (
              <span
                className={styles.badge}
                aria-hidden="true"
                data-testid="menu-pin-badge"
                key={badge}
              >
                {badge}
              </span>
            ) : null}
          </span>
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
