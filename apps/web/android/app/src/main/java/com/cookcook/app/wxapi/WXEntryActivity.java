package com.cookcook.app.wxapi;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import com.cookcook.app.WechatAuthBridge;
import com.tencent.mm.opensdk.constants.ConstantsAPI;
import com.tencent.mm.opensdk.modelbase.BaseReq;
import com.tencent.mm.opensdk.modelbase.BaseResp;
import com.tencent.mm.opensdk.modelmsg.SendAuth;
import com.tencent.mm.opensdk.openapi.IWXAPI;
import com.tencent.mm.opensdk.openapi.IWXAPIEventHandler;
import com.tencent.mm.opensdk.openapi.WXAPIFactory;

public class WXEntryActivity extends Activity implements IWXAPIEventHandler {
    private IWXAPI api;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        SharedPreferences preferences = getSharedPreferences("wechat_auth", MODE_PRIVATE);
        String appId = preferences.getString("app_id", "");
        if (appId == null || appId.isEmpty()) {
            WechatAuthBridge.failure("微信登录配置缺失，请重新打开登录页。");
            finish();
            return;
        }
        api = WXAPIFactory.createWXAPI(this, appId, true);
        api.registerApp(appId);
        api.handleIntent(getIntent(), this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (api != null) {
            api.handleIntent(intent, this);
        }
    }

    @Override
    public void onReq(BaseReq req) {}

    @Override
    public void onResp(BaseResp resp) {
        if (resp.getType() == ConstantsAPI.COMMAND_SENDAUTH) {
            SendAuth.Resp authResponse = (SendAuth.Resp) resp;
            if (resp.errCode == BaseResp.ErrCode.ERR_OK && authResponse.code != null) {
                WechatAuthBridge.success(authResponse.code, authResponse.state);
            } else if (resp.errCode == BaseResp.ErrCode.ERR_USER_CANCEL) {
                WechatAuthBridge.failure("已取消微信登录。");
            } else {
                String message = resp.errStr == null || resp.errStr.isEmpty()
                    ? "微信授权失败，请稍后重试。"
                    : resp.errStr;
                WechatAuthBridge.failure(message);
            }
        }
        finish();
    }
}
