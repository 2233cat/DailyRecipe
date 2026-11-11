import { ArrowLeft, Languages, LogIn, LogOut, Refrigerator, Settings, Shield } from "lucide-react";
import { lazy, Suspense, useCallback, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { AuthPanel } from "./auth/AuthPanel";
import { useAuth } from "./auth/auth-context";
import { MobileTabBar } from "./components/MobileTabBar";
import { NotificationCenter } from "./features/notifications/NotificationCenter";
import { useCatalogStore } from "./features/recipes/model/catalog-store";
import { HomePage } from "./features/recipes/pages/HomePage";
import { RecipeDetailPage } from "./features/recipes/pages/RecipeDetailPage";
import { RecipesPage } from "./features/recipes/pages/RecipesPage";
import { MenuPage } from "./features/sharing/MenuPage";
import styles from "./App.module.css";

const PantryImportPage = lazy(() =>
  import("./features/pantry/pages/PantryImportPage").then((module) => ({
    default: module.PantryImportPage,
  })),
);
const PantryPage = lazy(() =>
  import("./features/pantry/pages/PantryPage").then((module) => ({ default: module.PantryPage })),
);
const PrivacyPage = lazy(() =>
  import("./features/privacy/PrivacyPage").then((module) => ({ default: module.PrivacyPage })),
);
const SettingsPage = lazy(() =>
  import("./features/settings/pages/SettingsPage").then((module) => ({
    default: module.SettingsPage,
  })),
);

export function App() {
  const { configured, signOut, user } = useAuth();
  const location = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const locale = useCatalogStore((state) => state.locale);
  const setLocale = useCatalogStore((state) => state.setLocale);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const isMobileTabRoot = ["/recipes", "/menu", "/pantry", "/settings", "/privacy"].includes(
    location.pathname,
  );

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerStart}>
          <Link className={styles.brand} to="/" aria-label="返回 CookCook 首页">
            COOKCOOK
          </Link>
          <nav className={styles.nav} aria-label="主导航">
            <Link className={styles.navLink} to="/pantry">
              <Refrigerator aria-hidden="true" />
              <span>{locale === "en" ? "Pantry" : "冰箱"}</span>
            </Link>
            <Link className={styles.navLink} to="/settings">
              <Settings aria-hidden="true" />
              <span>{locale === "en" ? "Settings" : "设置"}</span>
            </Link>
            <Link className={styles.navLink} to="/privacy">
              <Shield aria-hidden="true" />
              <span>{locale === "en" ? "Privacy" : "隐私"}</span>
            </Link>
          </nav>
        </div>
        <div className={styles.headerActions}>
          <NotificationCenter />
          <button
            className={styles.languageButton}
            type="button"
            aria-label={locale === "zh-CN" ? "切换到英文" : "Switch to Chinese"}
            title={locale === "zh-CN" ? "切换到英文" : "Switch to Chinese"}
            onClick={() => setLocale(locale === "zh-CN" ? "en" : "zh-CN")}
          >
            <Languages aria-hidden="true" />
            <span>{locale === "zh-CN" ? "EN" : "中"}</span>
          </button>
          <div className={styles.account}>
            {configured && user ? (
              <>
                <span className={styles.userEmail} title={user.email ?? undefined}>
                  {user.email}
                </span>
                <button
                  className={styles.accountButton}
                  type="button"
                  aria-label="退出登录"
                  title="退出登录"
                  onClick={() => void signOut()}
                >
                  <LogOut aria-hidden="true" />
                </button>
              </>
            ) : configured ? (
              <button className={styles.authButton} type="button" onClick={() => setAuthOpen(true)}>
                <LogIn aria-hidden="true" />
                登录
              </button>
            ) : (
              <span className={styles.status}>
                <i aria-hidden="true" />
                Private Kitchen
              </span>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {location.pathname !== "/" ? (
          <div
            className={`${styles.backBar} ${isMobileTabRoot ? styles.mobileTabRootBackBar : ""}`}
          >
            <Link className={styles.backLink} to="/">
              <ArrowLeft aria-hidden="true" />
              {locale === "en" ? "Back to home" : "返回主页"}
            </Link>
          </div>
        ) : null}
        <Suspense fallback={<p className={styles.routeFallback}>Loading...</p>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/pantry" element={<PantryPage />} />
            <Route path="/pantry/import" element={<PantryImportPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </main>

      <MobileTabBar />
      <AuthPanel open={authOpen} onClose={closeAuth} />
    </div>
  );
}
