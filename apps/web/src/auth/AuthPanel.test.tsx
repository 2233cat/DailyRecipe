import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthPanel } from "./AuthPanel";
import { AuthContext, type AuthContextValue } from "./auth-context";

const asyncNoop = vi.fn(async () => undefined);
const value: AuthContextValue = {
  configured: false,
  loading: false,
  session: null,
  user: null,
  wechatLoginError: null,
  signIn: asyncNoop,
  signUp: vi.fn(async () => ({ needsEmailConfirmation: false })),
  signInWithWechat: asyncNoop,
  signOut: asyncNoop,
  clearWechatLoginError: vi.fn(),
};

describe("AuthPanel", () => {
  it("switches between login and registration and disables remote auth when unconfigured", () => {
    render(
      <AuthContext.Provider value={value}>
        <AuthPanel open onClose={() => undefined} />
      </AuthContext.Provider>,
    );

    expect(screen.getByRole("dialog", { name: "登录" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "提交登录" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "注册" }));

    expect(screen.getByRole("dialog", { name: "创建账户" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "提交注册" })).toBeDisabled();
    expect(screen.getByRole("complementary", { name: "微信登录" })).toBeInTheDocument();
  });

  it("starts native WeChat login from the WeChat card", () => {
    const signInWithWechat = vi.fn(async () => undefined);
    render(
      <AuthContext.Provider value={{ ...value, configured: true, signInWithWechat }}>
        <AuthPanel open onClose={() => undefined} />
      </AuthContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "微信登录" }));
    expect(signInWithWechat).toHaveBeenCalledOnce();
  });
});
