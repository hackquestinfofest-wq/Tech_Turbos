package in.saarthilink.app;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * The web app is a Next.js static export: every page is a folder with its own index.html
 * (/en/ -> en/index.html, /en/sos/ -> en/sos/index.html). Capacitor's local server answers
 * every extension-less path with the ROOT index.html (single-page-app mode), which here
 * redirects to /en/ again and loops on a white screen. Serve the page's own index.html instead.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // The app has its own text-size button; the phone's font scale on top of it pushed buttons into each other.
        bridge.getWebView().getSettings().setTextZoom(100);
        // The phone's back button goes back a page; it closes the app only on the first page.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = bridge.getWebView();
                if (web.canGoBack()) web.goBack();
                else finish();
            }
        });
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse page = exportedPage(request);
                return page != null ? page : super.shouldInterceptRequest(view, request);
            }
        });
    }

    private WebResourceResponse exportedPage(WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!"localhost".equals(url.getHost()) || !"GET".equalsIgnoreCase(request.getMethod())) return null;
        String path = url.getPath();
        if (path == null || path.equals("/")) return null;
        String last = url.getLastPathSegment();
        if (last != null && last.contains(".")) return null;
        String asset = "public" + (path.endsWith("/") ? path : path + "/") + "index.html";
        try {
            InputStream in = getAssets().open(asset.replaceAll("/+", "/"));
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers, in);
        } catch (IOException e) {
            return null;
        }
    }
}
