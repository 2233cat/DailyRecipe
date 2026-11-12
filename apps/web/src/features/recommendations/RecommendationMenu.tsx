import { ChevronDown, Dices, Refrigerator, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";
import { useCatalogStore, type RecommendationMode } from "../recipes/model/catalog-store";
import styles from "./RecommendationMenu.module.css";

export function RecommendationMenu({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { configured, user } = useAuth();
  const requestRecommendation = useCatalogStore((state) => state.requestRecommendation);
  const recommendationMode = useCatalogStore((state) => state.recommendationMode) ?? "pantry";
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pantryDisabled = !configured || !user;

  useEffect(() => {
    if (!open) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const choose = (mode: RecommendationMode) => {
    if (mode === "pantry" && pantryDisabled) return;
    requestRecommendation(mode);
    setOpen(false);
    navigate("/");
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} ref={rootRef}>
      <button
        className={styles.trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Sparkles aria-hidden="true" />
        <span>{recommendationMode === "pantry" ? "冰箱推荐" : "随机推荐"}</span>
        <ChevronDown aria-hidden="true" />
      </button>

      {open ? (
        <div className={styles.menu} role="menu" aria-label="推荐方式">
          <button
            className={`${styles.option} ${recommendationMode === "random" ? styles.selected : ""}`}
            type="button"
            role="menuitem"
            onClick={() => choose("random")}
          >
            <Dices aria-hidden="true" />
            <span>随机推荐</span>
            {recommendationMode === "random" ? (
              <span className={styles.check} aria-hidden="true">
                ✓
              </span>
            ) : null}
          </button>
          <button
            className={`${styles.option} ${recommendationMode === "pantry" ? styles.selected : ""}`}
            type="button"
            role="menuitem"
            disabled={pantryDisabled}
            title={pantryDisabled ? "登录后可根据冰箱食材推荐" : undefined}
            onClick={() => choose("pantry")}
          >
            <Refrigerator aria-hidden="true" />
            <span>根据冰箱存储食材推荐</span>
            {recommendationMode === "pantry" ? (
              <span className={styles.check} aria-hidden="true">
                ✓
              </span>
            ) : null}
          </button>
        </div>
      ) : null}
    </div>
  );
}
