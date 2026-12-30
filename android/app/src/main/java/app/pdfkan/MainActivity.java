package app.pdfkan;

import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.graphics.Color;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Bridge;

public class MainActivity extends BridgeActivity {

    private WindowInsetsControllerCompat windowInsetsController;
    private WebView webView;
    private Bridge bridge;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FileReceiverPlugin.class);
        
        // Enable edge-to-edge BEFORE super.onCreate
        EdgeToEdge.enable(this);
        
        // Set up window for edge-to-edge
        setupWindow();
        
        super.onCreate(savedInstanceState);
        
        // Get Capacitor bridge
        bridge = getBridge();
        
        // Find WebView after super.onCreate
        webView = findViewById(android.R.id.content).getRootView().findViewById(com.getcapacitor.R.id.webview);
        if (webView == null) {
            // Fallback: find WebView in the view hierarchy
            webView = findWebView(getWindow().getDecorView());
        }
        
        // Set up JavaScript interface for native-web communication
        setupJavaScriptInterface();
        
        // Set up insets handling after WebView is available
        setupWindowInsets();
    }

    private void setupWindow() {
        Window window = getWindow();
        
        // Enable edge-to-edge drawing
        WindowCompat.setDecorFitsSystemWindows(window, false);
        
        // Set system bar colors to transparent (will be controlled by web app via CSS)
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        
        // Set system bar icons to light/dark based on theme
        window.getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        );
    }

    private void setupJavaScriptInterface() {
        if (webView != null && bridge != null) {
            webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        }
    }

    /**
     * JavaScript interface for web app to communicate with native Android
     */
    public class AndroidBridge {
        @JavascriptInterface
        public void setSystemBarTheme(boolean isDark) {
            runOnUiThread(() -> {
                if (windowInsetsController != null) {
                    updateSystemBarAppearance(isDark);
                }
            });
        }

        @JavascriptInterface
        public void notifyKeyboardHeight(int height) {
            // Keyboard height changed, can be used for layout adjustments
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.post(() -> {
                        // WebView will handle keyboard via CSS env() variables
                    });
                }
            });
        }

        @JavascriptInterface
        public String getDeviceInfo() {
            // Return device info for responsive adjustments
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

    private void setupWindow() {
        Window window = getWindow();
        
        // Enable edge-to-edge drawing
        WindowCompat.setDecorFitsSystemWindows(window, false);
        
        // Set system bar colors to transparent (will be controlled by web app via CSS)
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        
        // Set system bar icons to light/dark based on theme
        window.getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        );
    }

    private void setupWindowInsets() {
        Window window = getWindow();
        windowInsetsController = WindowCompat.getInsetsController(window, window.getDecorView());
        
        if (windowInsetsController != null) {
            // Configure system bar appearance
            windowInsetsController.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            
            // Set default system bar appearance (will be overridden by web app theme)
            updateSystemBarAppearance(false);
        }

        // Set up insets listener for the main content
        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(rootView, (view, insets) -> {
                // Pass insets to WebView for CSS env() variables
                if (webView != null) {
                    webView.dispatchApplyWindowInsets(insets);
                }
                return insets;
            });
        }

        // Listen for system bar appearance changes
        setupSystemBarAppearanceListener();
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

    /**
     * Called from web app via JavaScript interface
     * @param isDark true if dark theme, false for light theme
     */
    public void setSystemBarTheme(boolean isDark) {
        runOnUiThread(() -> {
            if (windowInsetsController != null) {
                updateSystemBarAppearance(isDark);
            }
        });
    }

    private void updateSystemBarAppearance(boolean isDark) {
        if (windowInsetsController == null) return;
        
        // Set status bar and navigation bar icon colors
        // Dark theme = light icons, Light theme = dark icons
        if (isDark) {
            windowInsetsController.setSystemBarsAppearance(
                WindowInsetsControllerCompat.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsControllerCompat.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsControllerCompat.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsControllerCompat.APPEARANCE_LIGHT_NAVIGATION_BARS
            );
        } else {
            windowInsetsController.setSystemBarsAppearance(0, 
                WindowInsetsControllerCompat.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsControllerCompat.APPEARANCE_LIGHT_NAVIGATION_BARS
            );
        }
        
        // Set system bar colors to transparent (web app handles background)
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Handle orientation changes
        if (webView != null) {
            webView.requestLayout();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Restore system bar appearance on resume
        if (windowInsetsController != null) {
            // Theme will be restored by web app
        }
    }
}