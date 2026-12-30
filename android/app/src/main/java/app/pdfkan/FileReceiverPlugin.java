package app.pdfkan;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Receives PDFs opened from the Android file manager (ACTION_VIEW) or shared
 * to pdfkan (ACTION_SEND) and hands them to the web app as base64.
 */
@CapacitorPlugin(name = "FileReceiver")
public class FileReceiverPlugin extends Plugin {

    private Uri pendingUri = null;
    private String pendingMime = null;

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (!capture(intent)) return;
        if (pendingUri == null) return;
        if (hasListeners("fileReceived")) {
            Uri uri = pendingUri;
            String mime = pendingMime;
            pendingUri = null;
            pendingMime = null;
            try {
                JSObject file = readFile(uri, mime);
                if (file != null) notifyListeners("fileReceived", file);
            } catch (Exception ignored) {
                // unreadable or revoked URI: the web app simply gets nothing
            }
        }
    }

    /** Stores the incoming URI when the intent carries a local PDF (content:// or file://). */
    private boolean capture(Intent intent) {
        if (intent == null) return false;
        String action = intent.getAction();
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(action)) {
            uri = intent.getData();
        } else if (Intent.ACTION_SEND.equals(action)) {
            uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        }
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if (!"content".equals(scheme) && !"file".equals(scheme)) return false;
        pendingUri = uri;
        pendingMime = intent.getType() != null ? intent.getType() : "application/pdf";
        return true;
    }

    @PluginMethod
    public void getPendingFile(PluginCall call) {
        if (pendingUri == null) {
            call.resolve();
            return;
        }
        Uri uri = pendingUri;
        String mime = pendingMime;
        pendingUri = null;
        pendingMime = null;
        try {
            JSObject file = readFile(uri, mime);
            if (file == null) {
                call.reject("Berkas tidak bisa dibaca");
            } else {
                call.resolve(file);
            }
        } catch (Exception e) {
            call.reject("Berkas tidak bisa dibaca: " + e.getMessage());
        }
    }

    private JSObject readFile(Uri uri, String mime) throws Exception {
        String name = "dokumen.pdf";
        try (Cursor cursor = getContext().getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String found = cursor.getString(idx);
                    if (found != null && !found.isEmpty()) name = found;
                }
            }
        }
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            if (in == null) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
            JSObject result = new JSObject();
            result.put("name", name);
            result.put("mime", mime != null ? mime : "application/pdf");
            result.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
            return result;
        }
    }
}
