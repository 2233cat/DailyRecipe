import { LoaderCircle, LogIn, MessageCircle, UserPlus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { useAuth } from "./auth-context";
import styles from "./AuthPanel.module.css";

type AuthMode = "sign-in" | "sign-up";

export function AuthPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { clearWechatLoginError, configured, signIn, signInWithWechat, signUp, wechatLoginError } =
    useAuth();
  const emailId = useId();
  const passwordId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageKind, setMessageKind] = useState<"info" | "error">("info");
  const [wechatPending, setWechatPending] = useState(false);
  const [wechatMessage, setWechatMessage] = useState("使用已安装的微信 App 一键登录。");

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || !wechatLoginError) return;
    setMessageKind("error");
    setMessage(wechatLoginError);
    clearWechatLoginError();
  }, [clearWechatLoginError, open, wechatLoginError]);

  useEffect(() => {
    if (!open) return;

    emailRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!open) return null;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage(null);
    setMessageKind("info");
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configured || pending) return;

    setPending(true);
    setMessage(null);

    try {
      if (mode === "sign-in") {
        await signIn(email.trim(), password);
        onClose();
      } else {
        const result = await signUp(email.trim(), password);
        if (result.needsEmailConfirmation) {
          setMessageKind("info");
          setMessage("确认邮件已发送，请完成邮箱验证后登录。");
        } else {
          onClose();
        }
      }
    } catch (error) {
      setMessageKind("error");
      setMessage(error instanceof Error ? error.message : "认证请求失败，请稍后重试。");
    } finally {
      setPending(false);
    }
  };

  const handleWechatLogin = async () => {
    if (!configured || wechatPending) return;

    setWechatPending(true);
    setWechatMessage("正在唤起微信...");
    try {
      await signInWithWechat();
      onClose();
    } catch (error) {
      setWechatMessage(error instanceof Error ? error.message : "微信登录失败，请稍后重试。");
    } finally {
      setWechatPending(false);
    }
  };

  return (
    <div className={styles.backdrop} onMouseDown={handleBackdropClick}>
      <section
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-panel-title"
      >
        <header className={styles.head}>
          <div>
            <p className={styles.eyebrow}>CookCook private kitchen</p>
            <h2 id="auth-panel-title" className={styles.title}>
              {mode === "sign-in" ? "登录" : "创建账户"}
            </h2>
          </div>
          <button
            className={styles.close}
            type="button"
            aria-label="关闭"
            title="关闭"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className={styles.authGrid}>
          <div className={styles.emailColumn}>
            <div className={styles.tabs} role="group" aria-label="认证方式">
              <button
                className={`${styles.tab} ${mode === "sign-in" ? styles.tabActive : ""}`}
                type="button"
                aria-pressed={mode === "sign-in"}
                onClick={() => switchMode("sign-in")}
              >
                登录
              </button>
              <button
                className={`${styles.tab} ${mode === "sign-up" ? styles.tabActive : ""}`}
                type="button"
                aria-pressed={mode === "sign-up"}
                onClick={() => switchMode("sign-up")}
              >
                注册
              </button>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field} htmlFor={emailId}>
                <span className={styles.label}>邮箱</span>
                <input
                  ref={emailRef}
                  id={emailId}
                  className={styles.input}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>

              <label className={styles.field} htmlFor={passwordId}>
                <span className={styles.label}>密码</span>
                <input
                  id={passwordId}
                  className={styles.input}
                  type="password"
                  autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>

              {message ? (
                <p
                  className={`${styles.message} ${messageKind === "error" ? styles.error : ""}`}
                  role={messageKind === "error" ? "alert" : "status"}
                >
                  {message}
                </p>
              ) : null}

              {!configured ? (
                <p className={styles.message} role="status">
                  当前运行在本地示例模式，配置 Supabase 后可启用账户。
                </p>
              ) : null}

              <button
                className={styles.submit}
                type="submit"
                aria-label={mode === "sign-in" ? "提交登录" : "提交注册"}
                disabled={!configured || pending}
              >
                {pending ? (
                  <LoaderCircle className={styles.spin} aria-hidden="true" />
                ) : mode === "sign-in" ? (
                  <LogIn aria-hidden="true" />
                ) : (
                  <UserPlus aria-hidden="true" />
                )}
                {pending ? "处理中" : mode === "sign-in" ? "登录" : "创建账户"}
              </button>
            </form>
          </div>

          <aside className={styles.wechatPane} aria-label="微信登录">
            <div className={styles.wechatHead}>
              <MessageCircle aria-hidden="true" />
              <div>
                <p className={styles.wechatEyebrow}>WeChat sign in</p>
                <h3 className={styles.wechatTitle}>微信登录</h3>
              </div>
            </div>

            <button
              className={styles.wechatButton}
              type="button"
              disabled={!configured || wechatPending}
              onClick={() => void handleWechatLogin()}
            >
              <span className={styles.wechatIcon}>
                {wechatPending ? (
                  <LoaderCircle className={styles.spin} aria-hidden="true" />
                ) : (
                  <MessageCircle aria-hidden="true" />
                )}
              </span>
              <span>{wechatPending ? "正在唤起微信..." : "微信登录"}</span>
            </button>

            <p
              className={styles.wechatMessage}
              role={wechatMessage.includes("失败") ? "alert" : "status"}
            >
              {wechatMessage}
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
