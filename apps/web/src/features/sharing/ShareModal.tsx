import type { RecipeCatalogItem } from "@cookcook/domain";
import { RecipeCard } from "@cookcook/recipe-card";
import { toPng } from "html-to-image";
import { Download, LoaderCircle, Share2, X } from "lucide-react";
import { useRef, useState } from "react";
import { isNativePlatform, saveAndShareImage } from "../../lib/native";
import { selectShareTemplate, type ShareTemplate } from "./model/share-template";
import styles from "./ShareModal.module.css";

export interface ShareModalProps {
  items: RecipeCatalogItem[];
  locale: "zh-CN" | "en";
  onClose: () => void;
}

const templateClass: Record<ShareTemplate, string> = {
  single: styles.single!,
  list: styles.list!,
  "cover-grid": styles.coverGrid!,
};

export function ShareModal({ items, locale, onClose }: ShareModalProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");
  const template = selectShareTemplate(items.length);
  const title = locale === "en" ? "Tonight's menu" : "今晚菜单";

  const generateImage = async () => {
    if (!canvasRef.current) throw new Error("Share canvas is not ready");
    return toPng(canvasRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#080604",
    });
  };

  const save = async () => {
    setStatus("working");
    try {
      const dataUrl = await generateImage();
      const anchor = document.createElement("a");
      anchor.download = `cookcook-menu-${Date.now()}.png`;
      anchor.href = dataUrl;
      anchor.click();
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  const share = async () => {
    setStatus("working");
    try {
      const dataUrl = await generateImage();
      const fileName = `cookcook-menu-${Date.now()}.png`;
      if (isNativePlatform()) {
        await saveAndShareImage(dataUrl, fileName);
        setStatus("idle");
        return;
      }
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: title });
      } else {
        const anchor = document.createElement("a");
        anchor.download = file.name;
        anchor.href = dataUrl;
        anchor.click();
      }
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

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
          <div className={`${styles.canvas} ${templateClass[template]}`} ref={canvasRef}>
            <header className={styles.canvasHeader}>
              <span>COOKCOOK</span>
              <strong>{title}</strong>
            </header>
            <div className={styles.cardGrid}>
              {items.map((item) => (
                <RecipeCard key={item.id} recipe={item.card} interactive={false} />
              ))}
            </div>
            <footer>cookcook · private recipe collection</footer>
          </div>
        </div>

        <footer className={styles.actions}>
          <button type="button" onClick={() => void share()} disabled={status === "working"}>
            {status === "working" ? <LoaderCircle className={styles.spin} /> : <Share2 />}
            {locale === "en" ? "Share" : "系统分享"}
          </button>
          <button type="button" onClick={() => void save()} disabled={status === "working"}>
            <Download aria-hidden="true" />
            {locale === "en" ? "Save image" : "保存图片"}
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
