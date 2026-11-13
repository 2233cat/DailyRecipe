package com.cookcook.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;

public final class WechatAuthBridge {
    private static PluginCall pendingCall;

    private WechatAuthBridge() {}

    public static synchronized void attach(PluginCall call) {
        if (pendingCall != null) {
            pendingCall.reject("A new WeChat login request replaced the previous one.");
        }
        pendingCall = call;
    }

    public static synchronized void clear() {
        pendingCall = null;
    }

    public static synchronized void success(String code, String state) {
        PluginCall call = pendingCall;
        pendingCall = null;
        if (call == null) {
            return;
        }
        JSObject result = new JSObject();
        result.put("code", code);
        result.put("state", state);
        call.resolve(result);
    }

    public static synchronized void failure(String message) {
        PluginCall call = pendingCall;
        pendingCall = null;
        if (call != null) {
            call.reject(message);
        }
    }
}
