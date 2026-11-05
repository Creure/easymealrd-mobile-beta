package com.easymealrd.app;

import com.getcapacitor.BridgeActivity;
import android.webkit.WebView;

public class MainActivity extends BridgeActivity {
    @Override
    public void onStart() {
        super.onStart();
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.getSettings().setSupportZoom(false);
            webView.getSettings().setBuiltInZoomControls(false);
            webView.getSettings().setDisplayZoomControls(false);
            String userAgent = webView.getSettings().getUserAgentString();
            if (!userAgent.contains("EasyMealRD/")) {
                webView.getSettings().setUserAgentString(userAgent + " EasyMealRD/0.1 (+https://emhub.app)");
            }
        }
    }
}
