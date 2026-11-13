package com.cookcook.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WechatAuthPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
