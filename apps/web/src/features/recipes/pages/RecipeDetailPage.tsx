import { RecipeCard } from "@cookcook/recipe-card";
import { useQuery } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getRecipe } from "../api/recipe-repository";
import { useCatalogStore } from "../model/catalog-store";
import styles from "./RecipeDetailPage.module.css";

export function RecipeDetailPage() {
  const { recipeId = "" } = useParams();
  const locale = useCatalogStore((state) => state.locale);
  const [flipped, setFlipped] = useState(false);
  const recipeQuery = useQuery({
    queryKey: ["recipes", recipeId, locale],
    queryFn: () => getRecipe(recipeId, locale),
    enabled: Boolean(recipeId),
  });
  const copy =
    locale === "zh-CN"
      ? {
          loading: "正在展开食谱卡...",
          missing: "没有找到这张食谱卡。",
          back: "返回卡组",
          time: "时间",
          serves: "份量",
          people: (serves: number) => `${serves} 人`,
          showBack: "查看食材与做法",
          showFront: "查看正面",
          machineTranslation: "机器翻译 · 待审核",
        }
      : {
          loading: "Opening recipe card...",
          missing: "This recipe card could not be found.",
          back: "Back to deck",
          time: "Time",
          serves: "Serves",
          people: (serves: number) => `${serves}`,
          showBack: "View ingredients and method",
          showFront: "View front",
          machineTranslation: "Machine translation · Pending review",
        };

  if (recipeQuery.isLoading) {
    return (
      <p className={styles.state} role="status">
        {copy.loading}
      </p>
    );
  }

  if (!recipeQuery.data) {
    return (
      <div className={styles.state}>
        <p>{copy.missing}</p>
        <Link to="/">{copy.back}</Link>
      </div>
    );
  }

  const recipe = recipeQuery.data;

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.cardSlot}>
          <RecipeCard recipe={recipe.card} flipped={flipped} onFlippedChange={setFlipped} />
        </div>

        <aside className={styles.info}>
          <p className={styles.eyebrow}>{recipe.card.collection}</p>
          <h1>{recipe.card.title}</h1>
          <p className={styles.subtitle}>{recipe.card.subtitle}</p>
          {recipe.translationStatus === "machine" ? (
            <p className={styles.translationBadge}>{copy.machineTranslation}</p>
          ) : null}
          <p className={styles.description}>{recipe.description}</p>

          <dl className={styles.meta}>
            <div>
              <dt>{copy.time}</dt>
              <dd>{recipe.card.time}</dd>
            </div>
            <div>
              <dt>{copy.serves}</dt>
              <dd>{copy.people(recipe.card.serves)}</dd>
            </div>
          </dl>

          <ul className={styles.tags}>
            {recipe.card.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>

          <button
            className={styles.flipButton}
            type="button"
            onClick={() => setFlipped((value) => !value)}
          >
            <RotateCw aria-hidden="true" />
            {flipped ? copy.showFront : copy.showBack}
          </button>
        </aside>
      </div>
    </div>
  );
}
