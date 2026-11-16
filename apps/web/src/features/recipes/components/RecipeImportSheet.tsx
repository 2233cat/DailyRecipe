import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Link2, LoaderCircle, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../auth/auth-context";
import {
  importRecipeFromXiaohongshu,
  isXiaohongshuRecipeUrl,
  type ImportedRecipeResult,
} from "../api/recipe-repository";
import styles from "./RecipeImportSheet.module.css";

interface RecipeImportSheetProps {
  open: boolean;
  onClose: () => void;
  onImported: (result: ImportedRecipeResult) => void;
}

export function RecipeImportSheet({ open, onClose, onImported }: RecipeImportSheetProps) {
  const navigate = useNavigate();
  const { configured, loading, user } = useAuth();
  const [sourceUrl, setSourceUrl] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const importMutation = useMutation({
    mutationFn: importRecipeFromXiaohongshu,
    onSuccess: onImported,
  });

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedUrl = sourceUrl.trim();
    if (!isXiaohongshuRecipeUrl(normalizedUrl)) {
      setValidationError("请粘贴有效的小红书或 xhslink.com 链接。");
      return;
    }

    setValidationError(null);
    importMutation.mutate(normalizedUrl);
  };

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-import-title"
      >
        <header className={styles.header}>
          <div>
            <p>CookCook · Recipe import</p>
            <h2 id="recipe-import-title">添加小红书食谱</h2>
          </div>
          <button className={styles.closeButton} type="button" aria-label="关闭" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>

        {loading ? (
          <p className={styles.state} role="status">
            正在确认登录状态...
          </p>
        ) : !configured ? (
          <p className={styles.state}>当前环境未配置 Supabase，暂时无法保存私人食谱。</p>
        ) : !user ? (
          <div className={styles.loginGate}>
            <p>小红书食谱会保存为你的私人菜谱，请先登录。</p>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={() => {
                onClose();
                navigate("/settings");
              }}
            >
              去“我的”页登录
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <label className={styles.field}>
              <span>笔记链接</span>
              <span className={styles.inputShell}>
                <Link2 aria-hidden="true" />
                <input
                  type="url"
                  inputMode="url"
                  autoFocus
                  value={sourceUrl}
                  placeholder="https://www.xiaohongshu.com/..."
                  aria-invalid={Boolean(validationError || importMutation.error)}
                  onChange={(event) => {
                    setSourceUrl(event.target.value);
                    setValidationError(null);
                    importMutation.reset();
                  }}
                />
              </span>
            </label>
            <p className={styles.hint}>
              将读取公开笔记中的食材和步骤，保存为你的私人食谱，不会公开。请确认你有权使用原帖内容。
            </p>

            {validationError || importMutation.error ? (
              <p className={styles.error} role="alert">
                {validationError ??
                  (importMutation.error instanceof Error
                    ? importMutation.error.message
                    : "食谱识别失败，请稍后重试。")}
              </p>
            ) : null}

            <button
              className={styles.primaryButton}
              type="submit"
              disabled={!sourceUrl.trim() || importMutation.isPending}
            >
              {importMutation.isPending ? (
                <>
                  <LoaderCircle className={styles.spinner} aria-hidden="true" />
                  正在识别笔记...
                </>
              ) : (
                <>
                  识别并添加
                  <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        )}
      </section>
    </div>,
    document.body,
  );
}
