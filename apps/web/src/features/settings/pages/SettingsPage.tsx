import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  Check,
  LogIn,
  LogOut,
  Pencil,
  Save,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "../../../auth/auth-context";
import { getCurrentUserProfile, updateCurrentUserProfile } from "../../../auth/profile-repository";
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

function splitPreferenceTerms(value: string) {
  return [
    ...new Set(
      value
        .split(/[,，、;；\s]+/u)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

async function resizeAvatar(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("请选择图片文件。");
  if (file.size > 5 * 1024 * 1024) throw new Error("头像图片不能超过 5MB。");

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("头像读取失败。"));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("头像处理失败。");
  const size = Math.min(image.naturalWidth, image.naturalHeight);
  context.drawImage(
    image,
    (image.naturalWidth - size) / 2,
    (image.naturalHeight - size) / 2,
    size,
    size,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function SettingsPage({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { configured, signOut, user } = useAuth();
  const locale = useCatalogStore((state) => state.locale);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PreferenceForm>(defaultPreference);
  const [pushStatus, setPushStatus] = useState<"idle" | "enabled" | "denied">("idle");
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [tasteText, setTasteText] = useState("");
  const [restrictionText, setRestrictionText] = useState("");
  const [fatLossMode, setFatLossMode] = useState(false);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);
  const [personalizationMessage, setPersonalizationMessage] = useState<string | null>(null);
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const accountMessageTimer = useRef<number | null>(null);
  const personalizationMessageTimer = useRef<number | null>(null);
  const reminderMessageTimer = useRef<number | null>(null);
  const nativePlatform = isNativePlatform();
  const preferenceKey = ["notification-preference", user?.id ?? "guest"] as const;
  const profileKey = ["user-profile", user?.id ?? "guest"] as const;
  const preferenceQuery = useQuery({
    queryKey: preferenceKey,
    queryFn: getNotificationPreference,
    enabled: configured && Boolean(user),
  });
  const profileQuery = useQuery({
    queryKey: profileKey,
    queryFn: getCurrentUserProfile,
    enabled: configured && Boolean(user),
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
  const profileMutation = useMutation({
    mutationFn: updateCurrentUserProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKey, profile);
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

  useEffect(() => {
    if (!profileQuery.data) return;
    setDisplayName(profileQuery.data.displayName ?? user?.email ?? "");
    setTasteText(profileQuery.data.tastePreferences.join("、"));
    setRestrictionText(profileQuery.data.dietaryRestrictions.join("、"));
    setFatLossMode(profileQuery.data.fatLossMode);
  }, [profileQuery.data, user?.email]);

  useEffect(
    () => () => {
      if (accountMessageTimer.current !== null) window.clearTimeout(accountMessageTimer.current);
      if (personalizationMessageTimer.current !== null) {
        window.clearTimeout(personalizationMessageTimer.current);
      }
      if (reminderMessageTimer.current !== null) window.clearTimeout(reminderMessageTimer.current);
    },
    [],
  );

  const showTimedMessage = (
    message: string,
    setter: (value: string | null) => void,
    timer: { current: number | null },
  ) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setter(message);
    timer.current = window.setTimeout(() => {
      setter(null);
      timer.current = null;
    }, 3000);
  };

  const showAccountMessage = (message: string) =>
    showTimedMessage(message, setAccountMessage, accountMessageTimer);
  const showPersonalizationMessage = (message: string) =>
    showTimedMessage(message, setPersonalizationMessage, personalizationMessageTimer);
  const showReminderMessage = (message: string) =>
    showTimedMessage(message, setReminderMessage, reminderMessageTimer);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setReminderMessage(null);
    saveMutation.mutate(undefined, {
      onSuccess: () => showReminderMessage("保存成功"),
      onError: (error) => showReminderMessage(error instanceof Error ? error.message : "保存失败"),
    });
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
          personalization: "Personalized recommendations",
          taste: "Taste preferences",
          tasteHint: "e.g. light, spicy, sour, sweet",
          restrictions: "Dietary restrictions",
          restrictionsHint: "e.g. peanuts, seafood, cilantro",
          fatLoss: "Prefer fat-loss friendly recipes",
          personalizationHint:
            "Restrictions exclude matching recipes. Taste and fat-loss preferences rank recommendations.",
          changeAvatar: "Change avatar",
          editName: "Edit username",
          saveName: "Save username",
          cancel: "Cancel",
          uploadAvatar: "Upload avatar",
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
          personalization: "个性化设置",
          taste: "口味偏好",
          tasteHint: "如：清淡、微辣、酸甜",
          restrictions: "忌口 / 不吃",
          restrictionsHint: "如：花生、海鲜、香菜",
          fatLoss: "减脂优先",
          personalizationHint: "忌口会排除含相应食材的菜谱，口味与减脂偏好用于调整推荐排序。",
          changeAvatar: "更换头像",
          editName: "修改用户名",
          saveName: "保存用户名",
          cancel: "取消",
          uploadAvatar: "上传头像",
        };

  const saveDisplayName = () => {
    const nextName = displayName.trim() || user?.email || "";
    setAccountMessage(null);
    profileMutation.mutate(
      { displayName: nextName },
      {
        onSuccess: () => {
          setEditingName(false);
          showAccountMessage("已保存");
        },
        onError: (error) => showAccountMessage(error instanceof Error ? error.message : "保存失败"),
      },
    );
  };

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setAccountMessage(null);
    try {
      const avatarUrl = await resizeAvatar(file);
      profileMutation.mutate(
        { avatarUrl },
        {
          onSuccess: () => showAccountMessage("保存成功"),
          onError: (error) =>
            showAccountMessage(error instanceof Error ? error.message : "保存失败"),
        },
      );
    } catch (error) {
      showAccountMessage(error instanceof Error ? error.message : copy.uploadAvatar);
    }
  };

  const savePersonalization = (event: FormEvent) => {
    event.preventDefault();
    setPersonalizationMessage(null);
    profileMutation.mutate(
      {
        tastePreferences: splitPreferenceTerms(tasteText),
        dietaryRestrictions: splitPreferenceTerms(restrictionText),
        fatLossMode,
      },
      {
        onSuccess: () => showPersonalizationMessage("保存成功"),
        onError: (error) =>
          showPersonalizationMessage(error instanceof Error ? error.message : "保存失败"),
      },
    );
  };

  const currentDisplayName = profileQuery.data?.displayName ?? user?.email ?? copy.loggedOut;

  const accountPanel = (
    <section className={`${styles.accountPanel} ${user ? styles.signedIn : ""}`}>
      <div className={styles.accountIdentity}>
        {user ? (
          <button
            className={styles.avatarButton}
            type="button"
            aria-label={copy.changeAvatar}
            title={copy.changeAvatar}
            onClick={() => avatarInputRef.current?.click()}
          >
            {profileQuery.data?.avatarUrl ? (
              <img src={profileQuery.data.avatarUrl} alt="" />
            ) : (
              <UserRound aria-hidden="true" />
            )}
          </button>
        ) : (
          <span className={`${styles.avatarButton} ${styles.avatarPlaceholder}`}>
            <UserRound aria-hidden="true" />
          </span>
        )}

        <div className={styles.accountCopy}>
          <p className={styles.accountLabel}>{copy.account}</p>
          {editingName && user ? (
            <div className={styles.nameEditor}>
              <input
                value={displayName}
                aria-label={copy.editName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <button
                type="button"
                aria-label={copy.saveName}
                disabled={profileMutation.isPending}
                onClick={saveDisplayName}
              >
                <Check aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={copy.cancel}
                onClick={() => {
                  setDisplayName(currentDisplayName);
                  setEditingName(false);
                }}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className={styles.nameRow}>
              <h2>{currentDisplayName}</h2>
              {user ? (
                <button
                  className={styles.editNameButton}
                  type="button"
                  aria-label={copy.editName}
                  title={copy.editName}
                  onClick={() => {
                    setDisplayName(currentDisplayName);
                    setEditingName(true);
                  }}
                >
                  <Pencil aria-hidden="true" />
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>
      {!configured ? (
        <span className={styles.accountHint}>{copy.notConfigured}</span>
      ) : user ? (
        <button className={styles.accountAction} type="button" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {copy.logout}
        </button>
      ) : (
        <button className={styles.accountAction} type="button" onClick={onOpenAuth}>
          <LogIn aria-hidden="true" />
          {copy.login}
        </button>
      )}
      <input
        ref={avatarInputRef}
        className={styles.srOnly}
        type="file"
        accept="image/*"
        aria-label={copy.uploadAvatar}
        onChange={(event) => void handleAvatarChange(event)}
      />
      {accountMessage ? (
        <p className={styles.profileMessage} role="status">
          {accountMessage}
        </p>
      ) : null}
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

      <form
        className={`${styles.panel} ${styles.personalizationPanel}`}
        onSubmit={savePersonalization}
      >
        <div className={styles.panelHead}>
          <SlidersHorizontal aria-hidden="true" />
          <h2>{copy.personalization}</h2>
        </div>

        <div className={styles.personalizationGrid}>
          <label>
            <span>{copy.taste}</span>
            <input
              type="text"
              value={tasteText}
              placeholder={copy.tasteHint}
              onChange={(event) => setTasteText(event.target.value)}
            />
          </label>
          <label>
            <span>{copy.restrictions}</span>
            <input
              type="text"
              value={restrictionText}
              placeholder={copy.restrictionsHint}
              onChange={(event) => setRestrictionText(event.target.value)}
            />
          </label>
          <label className={styles.fatLossToggle}>
            <span>{copy.fatLoss}</span>
            <input
              type="checkbox"
              checked={fatLossMode}
              onChange={(event) => setFatLossMode(event.target.checked)}
            />
          </label>
        </div>
        <p className={styles.preferenceHint}>{copy.personalizationHint}</p>
        {personalizationMessage ? (
          <p className={styles.profileMessage} role="status">
            {personalizationMessage}
          </p>
        ) : null}
        <button className={styles.save} disabled={profileMutation.isPending} type="submit">
          <Save aria-hidden="true" />
          {copy.save}
        </button>
      </form>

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

        {reminderMessage ? (
          <p className={styles.profileMessage} role="status">
            {reminderMessage}
          </p>
        ) : null}
        <button className={styles.save} disabled={saveMutation.isPending} type="submit">
          <Save aria-hidden="true" />
          {copy.save}
        </button>
      </form>
    </div>
  );
}
