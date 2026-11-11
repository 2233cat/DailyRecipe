import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listRecipes } from "../api/recipe-repository";
import { useCatalogStore } from "../model/catalog-store";
import styles from "./RecipesPage.module.css";

function normalize(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase();
}

export function RecipesPage() {
  const navigate = useNavigate();
  const locale = useCatalogStore((state) => state.locale);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const recipesQuery = useQuery({
    queryKey: ["recipe-catalog", locale],
    queryFn: () => listRecipes(locale),
    staleTime: Number.POSITIVE_INFINITY,
  });
  const items = useMemo(() => {
    const recipes = recipesQuery.data ?? [];
    if (!deferredQuery) return recipes;
    const search = normalize(deferredQuery);
    return recipes.filter((item) =>
      normalize(
        [
          item.card.title,
          item.card.englishTitle,
          item.card.subtitle,
          item.description,
          ...item.card.tags,
        ].join(" "),
      ).includes(search),
    );
  }, [deferredQuery, recipesQuery.data]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p>CookCook · Recipes</p>
        <h1>{locale === "en" ? "All recipes" : "菜谱"}</h1>
      </header>

      <label className={styles.search}>
        <Search aria-hidden="true" />
        <span className={styles.srOnly}>{locale === "en" ? "Search recipes" : "搜索菜谱"}</span>
        <input
          type="search"
          value={query}
          placeholder={locale === "en" ? "Search recipes or tags" : "搜索菜名或标签"}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <section className={styles.list} aria-busy={recipesQuery.isLoading}>
        {items.map((item) => (
          <button
            className={styles.card}
            key={item.id}
            type="button"
            onClick={() => navigate(`/recipes/${item.id}`)}
          >
            <span className={styles.number}>{item.card.number}</span>
            <span className={styles.content}>
              <strong>{item.card.title}</strong>
              <small>{item.card.subtitle}</small>
              <span className={styles.meta}>
                {item.card.tags.slice(0, 2).join(" · ")} · {item.card.time}
              </span>
            </span>
            <ArrowUpRight aria-hidden="true" />
          </button>
        ))}
      </section>
    </div>
  );
}
