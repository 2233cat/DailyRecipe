package com.cookcook.app;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.tencent.mm.opensdk.modelmsg.SendAuth;
import com.tencent.mm.opensdk.openapi.IWXAPI;
import com.tencent.mm.opensdk.openapi.WXAPIFactory;

@CapacitorPlugin(name = "WechatAuth")
public class WechatAuthPlugin extends Plugin {
    @PluginMethod
    public void login(PluginCall call) {
        String appId = call.getString("appId");
        String state = call.getString("state");
        if (appId == null || appId.trim().isEmpty() || state == null || state.trim().isEmpty()) {
            call.reject("WeChat AppID and state are required.");
            return;
        }

        getContext()
            .getSharedPreferences("wechat_auth", Context.MODE_PRIVATE)
            .edit()
            .putString("app_id", appId)
            .apply();

        IWXAPI api = WXAPIFactory.createWXAPI(getActivity(), appId, true);
        api.registerApp(appId);
        if (!api.isWXAppInstalled()) {
            call.reject("未安装微信，请先安装微信后再登录。");
            return;
        }

        SendAuth.Req request = new SendAuth.Req();
        request.scope = "snsapi_userinfo";
        request.state = state;

        WechatAuthBridge.attach(call);
        if (!api.sendReq(request)) {
            WechatAuthBridge.clear();
            call.reject("无法唤起微信，请稍后重试。");
        }
    }
}
