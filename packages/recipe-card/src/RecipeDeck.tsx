import type { RecipeCatalogItem } from "@cookcook/domain";
import { ChevronLeft, ChevronRight, Heart, Pin, RotateCw } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { RecipeCard } from "./RecipeCard";
import styles from "./RecipeDeck.module.css";

const MAX_PINNED_RECIPES = 5;
const MAX_FAN_CARDS = 5;

export interface RecipeDeckProps {
  items: RecipeCatalogItem[];
  className?: string;
  initialIndex?: number;
  drawRecipeId?: string;
  drawNonce?: number;
  activeItemId?: string;
  favoriteIds?: readonly string[];
  pinnedIds?: readonly string[];
  onActiveItemChange?: (item: RecipeCatalogItem, index: number) => void;
  onNearEnd?: () => void;
  onFavoriteChange?: (item: RecipeCatalogItem, favorite: boolean) => void;
  onPinnedChange?: (item: RecipeCatalogItem, pinned: boolean) => void;
  onOpen?: (item: RecipeCatalogItem) => void;
}

interface FanStyle extends CSSProperties {
  "--fan-index": number;
  "--fan-y": string;
  "--fan-rotate": string;
  "--fan-scale": string;
  "--fan-opacity": string;
  "--fan-z": string;
}

function getFanStyle(delta: number): FanStyle {
  const distance = Math.abs(delta);
  const y = delta === 0 ? -18 : distance * distance * 4;

  return {
    "--fan-index": delta,
    "--fan-y": `${y}px`,
    "--fan-rotate": `${delta * 7.5}deg`,
    "--fan-scale": String(Math.max(0.76, 1 - distance * 0.12)),
    "--fan-opacity": String(Math.max(0.58, 1 - distance * 0.13)),
    "--fan-z": String(20 - distance),
  };
}

export function RecipeDeck({
  items,
  className,
  initialIndex = 0,
  drawRecipeId,
  drawNonce,
  activeItemId,
  favoriteIds,
  pinnedIds,
  onActiveItemChange,
  onNearEnd,
  onPinnedChange,
  onFavoriteChange,
  onOpen,
}: RecipeDeckProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [flipped, setFlipped] = useState(false);
  const [localFavoriteIds, setLocalFavoriteIds] = useState<Set<string>>(() => new Set());
  const [localPinnedIds, setLocalPinnedIds] = useState<Set<string>>(() => new Set());
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(items.length - 1, 0)));
    setFlipped(false);
  }, [items]);

  useEffect(() => {
    if (!drawRecipeId) return;
    const index = items.findIndex((item) => item.id === drawRecipeId);
    if (index < 0) return;
    setActiveIndex(index);
    setFlipped(false);
  }, [drawNonce, drawRecipeId, items]);

  useEffect(() => {
    if (!activeItemId) return;
    const index = items.findIndex((item) => item.id === activeItemId);
    if (index < 0) return;
    setActiveIndex((current) => (current === index ? current : index));
  }, [activeItemId, items]);

  useEffect(() => {
    if (items.length === 0) return;
    const resolvedIndex = Math.min(activeIndex, items.length - 1);
    const item = items[resolvedIndex];
    if (!item) return;
    onActiveItemChange?.(item, resolvedIndex);
    if (resolvedIndex >= items.length - 4) onNearEnd?.();
  }, [activeIndex, items, onActiveItemChange, onNearEnd]);

  if (items.length === 0) {
    return <p className={styles.empty}>没有符合条件的食谱。</p>;
  }

  const resolvedActiveIndex = Math.min(activeIndex, items.length - 1);
  const currentItem = items[resolvedActiveIndex]!;

  const fanCount = Math.min(MAX_FAN_CARDS, items.length);
  const fanHalf = Math.floor(fanCount / 2);
  const visibleItems = Array.from({ length: fanCount }, (_, offsetIndex) => {
    const delta = offsetIndex - fanHalf;
    const index = (resolvedActiveIndex + delta + items.length) % items.length;
    return { delta, index, item: items[index]! };
  });
  const isFavorite = favoriteIds
    ? favoriteIds.includes(currentItem.id)
    : localFavoriteIds.has(currentItem.id);
  const isPinned = pinnedIds
    ? pinnedIds.includes(currentItem.id)
    : localPinnedIds.has(currentItem.id);
  const pinnedCount = pinnedIds?.length ?? localPinnedIds.size;
  const pinLimitReached = !isPinned && pinnedCount >= MAX_PINNED_RECIPES;

  const selectIndex = (index: number) => {
    setActiveIndex(index);
    setFlipped(false);
  };

  const move = (direction: -1 | 1) => {
    const nextIndexValue = (resolvedActiveIndex + direction + items.length) % items.length;
    selectIndex(nextIndexValue);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
    didSwipe.current = false;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

    didSwipe.current = true;
    move(deltaX < 0 ? 1 : -1);
    window.setTimeout(() => {
      didSwipe.current = false;
    }, 0);
  };

  const toggleFavorite = () => {
    const nextFavorite = !isFavorite;
    if (!favoriteIds) {
      setLocalFavoriteIds((current) => {
        const next = new Set(current);
        if (nextFavorite) next.add(currentItem.id);
        else next.delete(currentItem.id);
        return next;
      });
    }
    onFavoriteChange?.(currentItem, nextFavorite);
  };

  const togglePinned = () => {
    if (pinLimitReached) return;
    const nextPinned = !isPinned;
    if (!pinnedIds) {
      setLocalPinnedIds((current) => {
        const next = new Set(current);
        if (nextPinned) next.add(currentItem.id);
        else next.delete(currentItem.id);
        return next;
      });
    }
    onPinnedChange?.(currentItem, nextPinned);
  };

  const handleLayerKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (index === resolvedActiveIndex) onOpen?.(currentItem);
    else selectIndex(index);
  };

  return (
    <section className={[styles.deck, className].filter(Boolean).join(" ")} aria-label="食谱卡组">
      <div className={styles.stage}>
        <div
          className={styles.fan}
          data-deck-fan
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
        >
          {visibleItems.map(({ delta, index, item }) => {
            const isActive = index === resolvedActiveIndex;

            return (
              <div
                key={isActive && drawNonce ? `${item.id}-${drawNonce}` : item.id}
                className={styles.layer}
                data-active={isActive}
                data-revealed={isActive && drawNonce ? "true" : undefined}
                style={getFanStyle(delta)}
                role="button"
                tabIndex={0}
                aria-label={isActive ? `查看 ${item.card.title}` : `选择 ${item.card.title}`}
                onClick={() => {
                  if (didSwipe.current) return;
                  if (isActive) onOpen?.(item);
                  else selectIndex(index);
                }}
                onKeyDown={(event) => handleLayerKeyDown(event, index)}
              >
                <div className={styles.cardShell}>
                  <RecipeCard
                    recipe={item.card}
                    interactive={false}
                    flipped={isActive && flipped}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.controls}>
          <button
            className={styles.iconButton}
            type="button"
            aria-label="上一张"
            title="上一张"
            onClick={() => move(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            aria-label="翻面"
            title="翻面"
            aria-pressed={flipped}
            onClick={() => setFlipped((value) => !value)}
          >
            <RotateCw aria-hidden="true" />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            aria-label={isFavorite ? "取消收藏" : "收藏"}
            title={isFavorite ? "取消收藏" : "收藏"}
            aria-pressed={isFavorite}
            onClick={toggleFavorite}
          >
            <Heart aria-hidden="true" />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            aria-label={isPinned ? "移出菜单" : "加入菜单"}
            title={pinLimitReached ? "菜单最多 5 道菜" : isPinned ? "移出菜单" : "加入菜单"}
            aria-pressed={isPinned}
            disabled={pinLimitReached}
            onClick={togglePinned}
          >
            <Pin aria-hidden="true" />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            aria-label="下一张"
            title="下一张"
            onClick={() => move(1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className={styles.summary}>
          <span className={styles.counter}>
            {String(resolvedActiveIndex + 1).padStart(2, "0")} /{" "}
            {String(items.length).padStart(2, "0")}
          </span>
          <span className={styles.pinCounter}>
            菜单 {pinnedCount} / {MAX_PINNED_RECIPES}
          </span>
        </div>
      </div>
    </section>
  );
}
