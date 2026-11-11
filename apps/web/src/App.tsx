import { ArrowLeft } from "lucide-react";
import { lazy, Suspense, useCallback, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { AuthPanel } from "./auth/AuthPanel";
import { MobileTabBar } from "./components/MobileTabBar";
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
  const location = useLocation();
  const [authOpen, setAuthOpen] = useState(false);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const isMobileTabRoot = ["/recipes", "/menu", "/pantry", "/settings", "/privacy"].includes(
    location.pathname,
  );

  return (
    <div className={styles.app}>
      <main className={styles.main}>
        {location.pathname !== "/" ? (
          <div
            className={`${styles.backBar} ${isMobileTabRoot ? styles.mobileTabRootBackBar : ""}`}
          >
            <Link className={styles.backLink} to="/">
              <ArrowLeft aria-hidden="true" />
              返回主页
            </Link>
          </div>
        ) : null}
        <Suspense fallback={<p className={styles.routeFallback}>加载中...</p>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/pantry" element={<PantryPage />} />
            <Route path="/pantry/import" element={<PantryImportPage />} />
            <Route
              path="/settings"
              element={<SettingsPage onOpenAuth={() => setAuthOpen(true)} />}
            />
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
