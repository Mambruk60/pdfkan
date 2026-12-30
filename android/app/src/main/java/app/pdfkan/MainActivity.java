package app.pdfkan;

import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private WebView webView;
    private Bridge bridge;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FileReceiverPlugin.class);
        // Edge-to-edge is handled by Capacitor's SystemBars plugin; enable the window mode first.
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);

        bridge = getBridge();
        webView = findWebView(getWindow().getDecorView());
        if (webView != null && bridge != null) {
            webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        }
    }

    /**
     * Minimal JavaScript interface for device metadata. System bar appearance and
     * safe-area insets are handled by Capacitor's SystemBars plugin
     * (configured under plugins.SystemBars in capacitor.config.ts).
     */
    public class AndroidBridge {
        @JavascriptInterface
        public String getDeviceInfo() {
            try {
                android.util.DisplayMetrics metrics = new android.util.DisplayMetrics();
                getWindowManager().getDefaultDisplay().getRealMetrics(metrics);

                org.json.JSONObject info = new org.json.JSONObject();
                info.put("width", metrics.widthPixels);
                info.put("height", metrics.heightPixels);
                info.put("density", metrics.density);
                info.put("densityDpi", metrics.densityDpi);
                info.put("orientation", getResources().getConfiguration().orientation);
                return info.toString();
            } catch (Exception e) {
                return "{}";
            }
        }
    }

    private WebView findWebView(View view) {
        if (view instanceof WebView) {
            return (WebView) view;
        }
        if (view instanceof android.view.ViewGroup) {
            android.view.ViewGroup group = (android.view.ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView result = findWebView(group.getChildAt(i));
                if (result != null) return result;
            }
        }
        return null;
    }
}
