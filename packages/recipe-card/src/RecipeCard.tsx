import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type TouchEvent,
} from "react";
import type { RecipeCardContent } from "@cookcook/domain";
import styles from "./RecipeCard.module.css";

export interface RecipeCardHandle {
  flip: () => void;
  showFront: () => void;
  showBack: () => void;
  root: HTMLDivElement | null;
}

export interface RecipeCardProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  recipe: RecipeCardContent;
  flipped?: boolean;
  defaultFlipped?: boolean;
  interactive?: boolean;
  stack?: boolean;
  seamless?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
}

function hasTextSelection() {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && selection.toString());
}

export const RecipeCard = forwardRef<RecipeCardHandle, RecipeCardProps>(function RecipeCard(
  {
    recipe,
    flipped,
    defaultFlipped = false,
    interactive = true,
    stack = false,
    seamless = false,
    onFlippedChange,
    className,
    onClick,
    onKeyDown,
    ...rest
  },
  forwardedRef,
) {
  const [internalFlipped, setInternalFlipped] = useState(defaultFlipped);
  const rootRef = useRef<HTMLDivElement>(null);
  const backContentRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number | null>(null);
  const didTouchScroll = useRef(false);
  const isControlled = flipped !== undefined;
  const currentFlipped = isControlled ? flipped : internalFlipped;

  const setFlipped = useCallback(
    (nextFlipped: boolean) => {
      if (!isControlled) setInternalFlipped(nextFlipped);
      onFlippedChange?.(nextFlipped);
    },
    [isControlled, onFlippedChange],
  );

  const flip = useCallback(() => setFlipped(!currentFlipped), [currentFlipped, setFlipped]);
  const showFront = useCallback(() => setFlipped(false), [setFlipped]);
  const showBack = useCallback(() => setFlipped(true), [setFlipped]);

  useImperativeHandle(forwardedRef, () => ({ flip, showFront, showBack, root: rootRef.current }), [
    flip,
    showBack,
    showFront,
  ]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (!interactive || event.defaultPrevented || hasTextSelection()) return;
    if (didTouchScroll.current) {
      didTouchScroll.current = false;
      return;
    }
    flip();
  };

  useEffect(() => {
    const scroller = backContentRef.current;
    if (!scroller || !currentFlipped) return;

    let wheelLocked = false;

    const handleWheel = (event: globalThis.WheelEvent) => {
      if (event.deltaY === 0 || event.ctrlKey) return;

      const maxScrollTop = scroller.scrollHeight - scroller.clientHeight;
      if (maxScrollTop <= 0) return;
      if (wheelLocked) {
        event.preventDefault();
        return;
      }

      const direction = event.deltaY > 0 ? 1 : -1;
      const pageSize = Math.max(1, Math.round(scroller.clientHeight * 0.82));
      const nextScrollTop = Math.max(
        0,
        Math.min(maxScrollTop, scroller.scrollTop + direction * pageSize),
      );
      if (nextScrollTop === scroller.scrollTop) return;

      event.preventDefault();
      scroller.scrollTop = nextScrollTop;
      wheelLocked = true;
      window.setTimeout(() => {
        wheelLocked = false;
      }, 260);
    };

    scroller.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      scroller.removeEventListener("wheel", handleWheel);
    };
  }, [currentFlipped]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (!interactive || event.defaultPrevented) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      flip();
    }
  };

  const rootClassName = [
    styles.card,
    stack ? styles.stack : "",
    seamless ? styles.seamless : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const hasDistinctEnglishTitle =
    recipe.englishTitle.trim().length > 0 && recipe.englishTitle.trim() !== recipe.title.trim();

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartY.current = event.touches[0]?.clientY ?? null;
    didTouchScroll.current = false;
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const startY = touchStartY.current;
    const currentY = event.touches[0]?.clientY;
    if (startY === null || currentY === undefined) return;
    if (Math.abs(currentY - startY) > 6) didTouchScroll.current = true;
  };

  return (
    <div
      {...rest}
      ref={rootRef}
      className={rootClassName}
      role={interactive ? "button" : "group"}
      tabIndex={interactive ? 0 : -1}
      aria-label={`${recipe.title}，${currentFlipped ? "翻回正面" : "查看食材和做法"}`}
      aria-pressed={interactive ? currentFlipped : undefined}
      data-flipped={currentFlipped}
      data-interactive={interactive}
      data-seamless={seamless}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.stage}>
        <span className={`${styles.backing} ${styles.backingOne}`} aria-hidden="true" />
        <span className={`${styles.backing} ${styles.backingTwo}`} aria-hidden="true" />
        <div className={styles.flipShell}>
          <section className={styles.face} data-face="front" aria-hidden={currentFlipped}>
            <div className={styles.frontContent}>
              <header className={styles.frontMeta}>
                <span className={styles.brand}>CookCook · Private Recipe</span>
                <span className={styles.rule} />
                <span className={styles.number}>{recipe.number}</span>
              </header>
              <div className={styles.frontImageSlot}>
                {recipe.imageUrl ? (
                  <img
                    src={recipe.imageUrl}
                    alt={`${recipe.title}成品图`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
              </div>
              <div className={styles.frontMain}>
                {hasDistinctEnglishTitle ? (
                  <p className={styles.scriptTitle}>{recipe.englishTitle}</p>
                ) : null}
                <h1 className={`${styles.dishTitle} ${styles.goldInk}`}>{recipe.title}</h1>
                <p className={styles.dishSubtitle}>{recipe.subtitle}</p>
                <div className={styles.titleRule} aria-hidden="true">
                  <span className={styles.rule} />
                  <span className={styles.diamond} />
                  <span className={styles.rule} />
                </div>
                <ul className={styles.tags}>
                  {recipe.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
              <p className={styles.frontNote}>Chef&apos;s selection</p>
              <footer className={styles.frontFooter}>
                <span>Private recipe collection</span>
                <span>Serves {recipe.serves}</span>
              </footer>
            </div>
          </section>

          <section
            className={`${styles.face} ${styles.back}`}
            data-face="back"
            aria-hidden={!currentFlipped}
          >
            <div
              className={styles.backContent}
              data-scroll-region="recipe-back-content"
              ref={backContentRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchCancel={() => {
                touchStartY.current = null;
              }}
            >
              <header className={styles.backHead} data-has-english-title={hasDistinctEnglishTitle}>
                <div>
                  <h2 className={`${styles.backTitle} ${styles.goldInk}`}>{recipe.title}</h2>
                  {hasDistinctEnglishTitle ? (
                    <p className={styles.backEnTitle}>{recipe.englishTitle}</p>
                  ) : null}
                </div>
                <span className={styles.backNumber}>{recipe.number}</span>
              </header>
              <div className={`${styles.rule} ${styles.backHeadRule}`} />
              <div className={styles.recipeGrid}>
                <section>
                  <h3 className={styles.sectionHeading}>
                    <span className={styles.labelCn}>食材</span>
                    <span>Ingredients</span>
                  </h3>
                  <ul className={styles.ingredients}>
                    {recipe.ingredients.map((ingredient) => (
                      <li key={`${ingredient.name}-${ingredient.amount}`}>
                        <span>{ingredient.name}</span>
                        <i className={styles.leader} />
                        <span className={styles.amount}>{ingredient.amount}</span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3 className={styles.sectionHeading}>
                    <span className={styles.labelCn}>做法</span>
                    <span>Method</span>
                  </h3>
                  <ol className={styles.steps}>
                    {recipe.steps.map((step, index) => (
                      <li key={step}>
                        <span className={styles.stepNumber}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <p>{step}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
              <footer className={styles.backBottom}>
                <div className={styles.rule} />
                <div className={styles.backFooter}>
                  <span>{recipe.collection}</span>
                  <span className={styles.measure}>
                    <b>{recipe.time}</b>
                    <b>Serves {recipe.serves}</b>
                  </span>
                </div>
              </footer>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});
