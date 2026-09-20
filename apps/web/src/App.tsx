import { useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { sampleRecipeCard } from "@cookcook/domain";
import { RecipeCard, type RecipeCardHandle } from "@cookcook/recipe-card";
import styles from "./App.module.css";

export function App() {
  const cardRef = useRef<RecipeCardHandle>(null);
  const [flipped, setFlipped] = useState(false);

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <span className={styles.brand}>COOKCOOK</span>
        <span className={styles.status}>
          <i aria-hidden="true" />
          Private Kitchen
        </span>
      </header>

      <main className={styles.main}>
        <div className={styles.cardSlot}>
          <RecipeCard
            ref={cardRef}
            recipe={sampleRecipeCard}
            flipped={flipped}
            onFlippedChange={setFlipped}
            stack
          />
        </div>
      </main>

      <footer className={styles.footer}>
        <button
          className={styles.flipButton}
          type="button"
          aria-label="翻面"
          title="翻面"
          onClick={() => cardRef.current?.flip()}
        >
          <RotateCw aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}
