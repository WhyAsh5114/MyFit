package fit.myfit;

import android.content.ClipData;
import android.content.Context;
import android.net.Uri;
import android.text.InputType;
import android.util.AttributeSet;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import androidx.core.view.ContentInfoCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.inputmethod.EditorInfoCompat;
import androidx.core.view.inputmethod.InputConnectionCompat;
import com.getcapacitor.CapacitorWebView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * Lets the keyboard insert images, such as one from Gboard's clipboard, which Android's WebView
 * refuses. The focused element receives each one as an ordinary `paste` event.
 */
public class ImagePasteWebView extends CapacitorWebView {

    private static final String TAG = "ImagePasteWebView";
    private static final String[] IMAGE_TYPES = { "image/*" };

    /** Larger images are ignored, so a huge one can't exhaust memory on its way to the page. */
    private static final int MAX_BYTES = 30 * 1024 * 1024;

    private static final String DISPATCH_PASTE =
        "((type, base64) => {" +
        "const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));" +
        "const clipboardData = new DataTransfer();" +
        "const name = 'image.' + type.slice('image/'.length);" +
        "clipboardData.items.add(new File([bytes], name, { type }));" +
        "(document.activeElement ?? document.body).dispatchEvent(" +
        "new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));" +
        "})(%s, '%s')";

    private final ExecutorService reader = Executors.newSingleThreadExecutor();

    public ImagePasteWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
        ViewCompat.setOnReceiveContentListener(this, IMAGE_TYPES, this::onReceiveContent);
    }

    @Override
    public InputConnection onCreateInputConnection(EditorInfo outAttrs) {
        InputConnection connection = super.onCreateInputConnection(outAttrs);
        // A one-line field (search, a number, the login code) has no use for an image, so the
        // keyboard keeps telling the user so there.
        if (connection == null || !isMultiLine(outAttrs)) return connection;

        EditorInfoCompat.setContentMimeTypes(outAttrs, IMAGE_TYPES);
        return InputConnectionCompat.createWrapper(this, connection, outAttrs);
    }

    private static boolean isMultiLine(EditorInfo info) {
        return (
            (info.inputType & InputType.TYPE_MASK_CLASS) == InputType.TYPE_CLASS_TEXT &&
            (info.inputType & InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0
        );
    }

    /** Returns null when it takes the content, or the content for the system to handle. */
    private ContentInfoCompat onReceiveContent(View view, ContentInfoCompat payload) {
        ClipData clip = payload.getClip();
        if (!clip.getDescription().hasMimeType("image/*")) return payload;

        reader.execute(() -> {
            for (int i = 0; i < clip.getItemCount(); i++) {
                Uri uri = clip.getItemAt(i).getUri();
                if (uri != null) paste(uri, clip.getDescription().getMimeType(0));
            }
            // Holding `payload` until here keeps the keyboard's permission to read the image.
            payload.getExtras();
        });
        return null;
    }

    private void paste(Uri uri, String describedType) {
        String type = getContext().getContentResolver().getType(uri);
        if (type == null) type = describedType;
        try {
            String base64 = Base64.encodeToString(read(uri), Base64.NO_WRAP);
            String script = String.format(DISPATCH_PASTE, JSONObject.quote(type), base64);
            post(() -> evaluateJavascript(script, null));
        } catch (IOException | SecurityException error) {
            Log.e(TAG, "Could not read the pasted image", error);
        }
    }

    private byte[] read(Uri uri) throws IOException {
        try (InputStream input = getContext().getContentResolver().openInputStream(uri)) {
            if (input == null) throw new IOException("No content at the pasted image's address");
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            for (int count = input.read(buffer); count != -1; count = input.read(buffer)) {
                output.write(buffer, 0, count);
                if (output.size() > MAX_BYTES) throw new IOException("The pasted image is too large");
            }
            return output.toByteArray();
        }
    }
}
