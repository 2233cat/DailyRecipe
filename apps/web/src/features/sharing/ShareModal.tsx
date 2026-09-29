import type { RecipeCatalogItem } from "@cookcook/domain";
import { RecipeCard } from "@cookcook/recipe-card";
import { toPng } from "html-to-image";
import { Download, LoaderCircle, RefreshCw, Share2, X } from "lucide-react";
import { useRef, useState } from "react";
import { isNativePlatform, saveAndShareImages } from "../../lib/native";
import styles from "./ShareModal.module.css";

export interface ShareModalProps {
  items: RecipeCatalogItem[];
  locale: "zh-CN" | "en";
  onClose: () => void;
}

export function ShareModal({ items, locale, onClose }: ShareModalProps) {
  const frontCaptureRef = useRef<HTMLDivElement>(null);
  const backCaptureRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");
  const [flipped, setFlipped] = useState(false);
  const title = locale === "en" ? "Tonight's menu" : "今晚菜单";

  const capture = async (element: HTMLDivElement | null) => {
    if (!element) throw new Error("Share canvas is not ready");
    return toPng(element, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#080604",
    });
  };

  const generateImages = async () => {
    const [front, back] = await Promise.all([
      capture(frontCaptureRef.current),
      capture(backCaptureRef.current),
    ]);
    return { front, back };
  };

  const save = async () => {
    setStatus("working");
    try {
      const { front, back } = await generateImages();
      const timestamp = Date.now();
      [
        { dataUrl: front, fileName: `cookcook-menu-front-${timestamp}.png` },
        { dataUrl: back, fileName: `cookcook-menu-back-${timestamp}.png` },
      ].forEach(({ dataUrl, fileName }) => {
        const anchor = document.createElement("a");
        anchor.download = fileName;
        anchor.href = dataUrl;
        anchor.click();
      });
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  const share = async () => {
    setStatus("working");
    try {
      const { front, back } = await generateImages();
      const timestamp = Date.now();
      const images = [
        { dataUrl: front, fileName: `cookcook-menu-front-${timestamp}.png` },
        { dataUrl: back, fileName: `cookcook-menu-back-${timestamp}.png` },
      ];
      if (isNativePlatform()) {
        await saveAndShareImages(images, title);
        setStatus("idle");
        return;
      }
      const files = await Promise.all(
        images.map(async ({ dataUrl, fileName }) => {
          const blob = await (await fetch(dataUrl)).blob();
          return new File([blob], fileName, { type: "image/png" });
        }),
      );
      if (navigator.share && navigator.canShare?.({ files })) {
        await navigator.share({ files, title, text: title });
      } else {
        images.forEach(({ dataUrl, fileName }) => {
          const anchor = document.createElement("a");
          anchor.download = fileName;
          anchor.href = dataUrl;
          anchor.click();
        });
      }
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  const renderStack = (cardFlipped: boolean) => (
    <div className={styles.cardStack}>
      {items.map((item) => (
        <RecipeCard
          key={`${cardFlipped ? "back" : "front"}-${item.id}`}
          recipe={item.card}
          flipped={cardFlipped}
          interactive={false}
          seamless
        />
      ))}
    </div>
  );

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.modal}>
        <header className={styles.header}>
          <div>
            <p>CookCook · Share menu</p>
            <h2>{title}</h2>
          </div>
          <button aria-label={locale === "en" ? "Close" : "关闭"} type="button" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>

        <div className={styles.previewViewport}>
          <div className={styles.previewToolbar}>
            <button
              className={styles.flipToggle}
              type="button"
              aria-pressed={flipped}
              onClick={() => setFlipped((current) => !current)}
            >
              <RefreshCw aria-hidden="true" />
              {flipped
                ? locale === "en"
                  ? "Show front"
                  : "查看正面"
                : locale === "en"
                  ? "Show back"
                  : "查看反面"}
            </button>
          </div>
          <div
            className={styles.flipStage}
            style={{ aspectRatio: `3 / ${Math.max(items.length, 1) * 2}` }}
            data-testid="share-preview-stage"
          >
            <div className={styles.flipShell} data-flipped={flipped}>
              <div className={styles.flipFace} data-share-face="front">
                {renderStack(false)}
              </div>
              <div className={`${styles.flipFace} ${styles.flipBack}`} data-share-face="back">
                {renderStack(true)}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.captureLayer} aria-hidden="true">
          <div className={styles.captureCanvas} data-capture-side="front" ref={frontCaptureRef}>
            {renderStack(false)}
          </div>
          <div className={styles.captureCanvas} data-capture-side="back" ref={backCaptureRef}>
            {renderStack(true)}
          </div>
        </div>

        <footer className={styles.actions}>
          <button type="button" onClick={() => void share()} disabled={status === "working"}>
            {status === "working" ? <LoaderCircle className={styles.spin} /> : <Share2 />}
            {locale === "en" ? "Share both sides" : "分享正反面"}
          </button>
          <button type="button" onClick={() => void save()} disabled={status === "working"}>
            <Download aria-hidden="true" />
            {locale === "en" ? "Save both sides" : "保存正反面"}
          </button>
          {status === "error" ? (
            <span className={styles.error}>
              {locale === "en" ? "Image generation failed." : "图片生成失败。"}
            </span>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
