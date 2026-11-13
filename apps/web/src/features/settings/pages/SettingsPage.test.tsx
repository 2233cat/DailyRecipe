import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../../auth/auth-context";
import type { UserProfile, UserProfilePatch } from "../../../auth/profile-repository";
import { SettingsPage } from "./SettingsPage";

const profile: UserProfile = {
  userId: "user-1",
  displayName: "user@example.com",
  avatarUrl: null,
  tastePreferences: ["清淡"],
  dietaryRestrictions: ["花生"],
  fatLossMode: false,
};

const getCurrentUserProfile = vi.fn(async () => profile);
const updateCurrentUserProfile = vi.fn(async (patch: UserProfilePatch) => ({
  ...profile,
  ...patch,
}));

vi.mock("../../../auth/profile-repository", () => ({
  getCurrentUserProfile: () => getCurrentUserProfile(),
  updateCurrentUserProfile: (patch: UserProfilePatch) => updateCurrentUserProfile(patch),
}));

vi.mock("../../notifications/api/notification-repository", () => ({
  getNotificationPreference: vi.fn(async () => ({
    userId: "user-1",
    enabled: true,
    daysBefore: 2,
    reminderTime: "09:00",
    timezoneOffsetMinutes: 480,
    channel: "in_app",
  })),
  saveNotificationPreference: vi.fn(),
}));

const authValue: AuthContextValue = {
  configured: true,
  loading: false,
  session: null,
  user: {
    id: "user-1",
    email: "user@example.com",
  } as never,
  wechatLoginError: null,
  signIn: vi.fn(async () => undefined),
  signUp: vi.fn(async () => ({ needsEmailConfirmation: false })),
  signInWithWechat: vi.fn(async () => undefined),
  signOut: vi.fn(async () => undefined),
  clearWechatLoginError: vi.fn(),
};

function renderSettings() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthContext.Provider value={authValue}>
          <SettingsPage onOpenAuth={vi.fn()} />
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows account controls and removes account deletion", async () => {
    renderSettings();

    expect(await screen.findByText("user@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更换头像" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "修改用户名" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "退出登录" })).toBeInTheDocument();
    expect(screen.queryByText("删除账号")).not.toBeInTheDocument();
  });

  it("shows save feedback after saving pantry reminders", async () => {
    renderSettings();
    await screen.findByRole("heading", { name: "冰箱提醒" });
    const reminderForm = screen.getByRole("heading", { name: "冰箱提醒" }).closest("form");
    if (!reminderForm) throw new Error("Reminder form was not rendered");

    fireEvent.click(within(reminderForm).getByRole("button", { name: "保存" }));

    expect(await within(reminderForm).findByText("保存成功")).toBeInTheDocument();
  });

  it("edits username and personalization preferences", async () => {
    renderSettings();
    await screen.findByText("个性化设置");

    fireEvent.click(screen.getByRole("button", { name: "修改用户名" }));
    const nameInput = screen.getByRole("textbox", { name: "修改用户名" });
    fireEvent.change(nameInput, { target: { value: "厨房小明" } });
    fireEvent.click(screen.getByRole("button", { name: "保存用户名" }));

    await waitFor(() =>
      expect(updateCurrentUserProfile).toHaveBeenCalledWith({ displayName: "厨房小明" }),
    );
    expect(await screen.findByText("已保存")).toBeInTheDocument();

    const personalizationHeading = screen.getByRole("heading", { name: "个性化设置" });
    const form = personalizationHeading.closest("form");
    if (!form) throw new Error("Personalization form was not rendered");
    fireEvent.change(within(form).getByLabelText("口味偏好"), {
      target: { value: "清淡、酸甜" },
    });
    fireEvent.change(within(form).getByLabelText("忌口 / 不吃"), {
      target: { value: "海鲜、香菜" },
    });
    fireEvent.click(within(form).getByLabelText("减脂优先"));
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    await waitFor(() =>
      expect(updateCurrentUserProfile).toHaveBeenCalledWith({
        tastePreferences: ["清淡", "酸甜"],
        dietaryRestrictions: ["海鲜", "香菜"],
        fatLossMode: true,
      }),
    );
    expect(await screen.findByText("保存成功")).toBeInTheDocument();
  });
});
