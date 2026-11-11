import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, LogIn, LogOut, Save, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../../auth/auth-context";
import { deleteCurrentAccount } from "../../../auth/account-repository";
import {
  getNotificationPreference,
  saveNotificationPreference,
} from "../../notifications/api/notification-repository";
import { useCatalogStore } from "../../recipes/model/catalog-store";
import { enableNativePush, isNativePlatform } from "../../../lib/native";
import styles from "./SettingsPage.module.css";

interface PreferenceForm {
  enabled: boolean;
  daysBefore: number;
  reminderTime: string;
  timezoneOffsetMinutes: number;
}

const defaultPreference = (): PreferenceForm => ({
  enabled: true,
  daysBefore: 2,
  reminderTime: "09:00",
  timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
});

export function SettingsPage({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { configured, signOut, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PreferenceForm>(defaultPreference);
  const [pushStatus, setPushStatus] = useState<"idle" | "enabled" | "denied">("idle");
  const nativePlatform = isNativePlatform();
  const preferenceKey = ["notification-preference", user?.id ?? "guest"] as const;
  const preferenceQuery = useQuery({
    queryKey: preferenceKey,
    queryFn: getNotificationPreference,
    enabled: configured && Boolean(user),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteCurrentAccount,
  });
  const saveMutation = useMutation({
    mutationFn: () =>
      saveNotificationPreference({
        enabled: form.enabled,
        daysBefore: form.daysBefore,
        reminderTime: form.reminderTime,
        timezoneOffsetMinutes: form.timezoneOffsetMinutes,
        channel: "in_app",
      }),
    onSuccess: async (preference) => {
      queryClient.setQueryData(preferenceKey, preference);
      await queryClient.invalidateQueries({ queryKey: ["reminder-jobs", user?.id ?? "guest"] });
    },
  });

  useEffect(() => {
    if (!preferenceQuery.data) return;
    setForm({
      enabled: preferenceQuery.data.enabled,
      daysBefore: preferenceQuery.data.daysBefore,
      reminderTime: preferenceQuery.data.reminderTime,
      timezoneOffsetMinutes: preferenceQuery.data.timezoneOffsetMinutes,
    });
  }, [preferenceQuery.data]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate();
  };

  const copy =
    locale === "en"
      ? {
          title: "Me",
          account: "Account",
          login: "Sign in or create account",
          loggedOut: "Not signed in",
          loginHint: "Sign in to sync recipes, pantry and reminders.",
          logout: "Sign out",
          notConfigured: "Account services are not configured.",
          reminders: "Pantry reminders",
          enabled: "Enable reminders",
          daysBefore: "Days before expiry",
          reminderTime: "Reminder time",
          timezone: "UTC offset (minutes; Beijing is 480)",
          save: "Save",
          androidPush: "Enable Android notifications",
          pushEnabled: "Android notifications enabled",
          pushDenied: "Notification permission was not granted",
          deleteAccount: "Delete account",
          deleteHint: "This permanently deletes the account and personal data.",
        }
      : {
          title: "我的",
          account: "账户",
          login: "登录 / 注册",
          loggedOut: "未登录",
          loginHint: "登录后可同步菜谱、冰箱和提醒设置。",
          logout: "退出登录",
          notConfigured: "当前未配置账户服务。",
          reminders: "冰箱提醒",
          enabled: "启用提醒",
          daysBefore: "提前天数",
          reminderTime: "提醒时间",
          timezone: "时区偏移（分钟，北京时间填 480）",
          save: "保存",
          androidPush: "启用 Android 通知",
          pushEnabled: "Android 通知已启用",
          pushDenied: "未获得通知权限",
          deleteAccount: "删除账号",
          deleteHint: "此操作会永久删除账号和个人数据。",
        };

  const accountPanel = (
    <section className={styles.accountPanel}>
      <div>
        <p className={styles.accountLabel}>{copy.account}</p>
        <h2>{user?.email ?? copy.loggedOut}</h2>
      </div>
      {!configured ? (
        <span className={styles.accountHint}>{copy.notConfigured}</span>
      ) : user ? (
        <button type="button" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {copy.logout}
        </button>
      ) : (
        <button type="button" onClick={onOpenAuth}>
          <LogIn aria-hidden="true" />
          {copy.login}
        </button>
      )}
    </section>
  );

  if (!configured || !user) {
    return (
      <div className={styles.page}>
        <header>
          <p className={styles.eyebrow}>CookCook · Profile</p>
          <h1>{copy.title}</h1>
        </header>
        {accountPanel}
        <p className={styles.state}>{copy.loginHint}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>CookCook · Profile</p>
        <h1>{copy.title}</h1>
      </header>

      {accountPanel}

      <form className={styles.panel} onSubmit={submit}>
        <div className={styles.panelHead}>
          <BellRing aria-hidden="true" />
          <h2>{copy.reminders}</h2>
        </div>

        {nativePlatform ? (
          <button
            className={styles.nativePush}
            type="button"
            onClick={() => {
              void enableNativePush().then((enabled) =>
                setPushStatus(enabled ? "enabled" : "denied"),
              );
            }}
          >
            <BellRing aria-hidden="true" />
            {copy.androidPush}
          </button>
        ) : null}
        {pushStatus !== "idle" ? (
          <p className={styles.pushStatus}>
            {pushStatus === "enabled" ? copy.pushEnabled : copy.pushDenied}
          </p>
        ) : null}

        <label className={styles.toggle}>
          <span>{copy.enabled}</span>
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(event) =>
              setForm((current) => ({ ...current, enabled: event.target.checked }))
            }
          />
        </label>

        <label>
          <span>{copy.daysBefore}</span>
          <input
            min="0"
            max="30"
            type="number"
            value={form.daysBefore}
            onChange={(event) =>
              setForm((current) => ({ ...current, daysBefore: Number(event.target.value) }))
            }
          />
        </label>

        <label>
          <span>{copy.reminderTime}</span>
          <input
            type="time"
            value={form.reminderTime}
            onChange={(event) =>
              setForm((current) => ({ ...current, reminderTime: event.target.value }))
            }
          />
        </label>

        <label>
          <span>{copy.timezone}</span>
          <input
            min="-720"
            max="840"
            step="15"
            type="number"
            value={form.timezoneOffsetMinutes}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                timezoneOffsetMinutes: Number(event.target.value),
              }))
            }
          />
        </label>

        <button className={styles.save} disabled={saveMutation.isPending} type="submit">
          <Save aria-hidden="true" />
          {copy.save}
        </button>
      </form>

      <section className={styles.dangerZone}>
        <div>
          <h2>{copy.deleteAccount}</h2>
          <p>{copy.deleteHint}</p>
        </div>
        <button
          type="button"
          disabled={deleteMutation.isPending}
          onClick={() => {
            if (window.confirm(copy.deleteHint)) deleteMutation.mutate();
          }}
        >
          <Trash2 aria-hidden="true" />
          {copy.deleteAccount}
        </button>
      </section>
    </div>
  );
}
