package tutor.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Shows the tutor from the files inside the app. No internet permission: nothing can be sent or loaded from outside. */
public class MainActivity extends Activity {
    private static final String HOST = "app.tutor.localhost";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int PICK_IMAGE = 1;
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        TYPES.put("html", "text/html"); TYPES.put("js", "text/javascript"); TYPES.put("css", "text/css");
        TYPES.put("json", "application/json"); TYPES.put("svg", "image/svg+xml"); TYPES.put("png", "image/png");
    }

    private FrameLayout frame;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private TextToSpeech voice;
    private boolean voiceReady, voiceFailed, voiceWarned;
    private Runnable waiting; // what to say once the voice has started

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.WHITE);
        // From Android 15 apps draw behind the system bars, so leave room for them and for the keyboard.
        frame.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            return v.onApplyWindowInsets(in);
        });
        if (Build.VERSION.SDK_INT < 30) frame.setFitsSystemWindows(true);
        setContentView(frame);
        startVoice();
        openPage(state);
    }

    private void openPage(Bundle state) {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Phone(), "AppPhone");
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = done;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PICK_IMAGE);
                } catch (ActivityNotFoundException e) { picking = null; done.onReceiveValue(null); }
                return true;
            }
        });
        frame.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString());
        if (m.find() && Integer.parseInt(m.group(1)) < 88) new AlertDialog.Builder(this).setTitle("Mise à jour nécessaire")
            .setMessage("Ce téléphone utilise un ancien moteur d’affichage. Ouvrez Play Store, cherchez « Android System WebView » et mettez-le à jour, puis relancez l’application.")
            .setPositiveButton("J’ai compris", null).show();
    }

    /** Serves the pages from the app itself. Any other address gets an empty answer. */
    private class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl(); String path = u.getPath();
            if (HOST.equals(u.getHost()) && path != null && !path.contains("..")) {
                String ext = path.substring(path.lastIndexOf('.') + 1);
                try {
                    WebResourceResponse a = new WebResourceResponse(TYPES.containsKey(ext) ? TYPES.get(ext) : "application/octet-stream", "png".equals(ext) ? null : "utf-8", getAssets().open("www" + path));
                    a.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
                    return a;
                } catch (IOException e) { /* falls through to "not found" */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
        /** Phones with little memory may close the page. Open it again; progress is already saved. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web) return true;
            frame.removeView(v); v.destroy(); openPage(null);
            return true;
        }
    }

    /** The few things the page may ask of the phone. Only our own files can call this. */
    private class Phone {
        @JavascriptInterface public void say(String text, String lang, double rate) { runOnUiThread(() -> speak(text, lang, (float) rate)); }
        @JavascriptInterface public void hush() { runOnUiThread(() -> { waiting = null; if (voiceReady) voice.stop(); }); }
        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Envoyer avec")));
        }
        @JavascriptInterface public void look(String colour) {
            runOnUiThread(() -> {
                int c; try { c = Color.parseColor(colour); } catch (IllegalArgumentException e) { return; }
                frame.setBackgroundColor(c);
                boolean light = Color.red(c) * 0.299 + Color.green(c) * 0.587 + Color.blue(c) * 0.114 > 150;
                if (Build.VERSION.SDK_INT < 35) { getWindow().setStatusBarColor(Build.VERSION.SDK_INT >= 23 ? c : Color.BLACK); if (Build.VERSION.SDK_INT >= 26) getWindow().setNavigationBarColor(c); }
                int flags = light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0) : 0;
                getWindow().getDecorView().setSystemUiVisibility(flags);
            });
        }
    }

    private void startVoice() {
        voice = new TextToSpeech(getApplicationContext(), status -> runOnUiThread(() -> {
            if (voice == null) return;
            voiceReady = status == TextToSpeech.SUCCESS; voiceFailed = !voiceReady;
            // Some phones say they have a French voice when it is not downloaded yet, and then stay silent. Tell the person.
            if (voiceReady) voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { }
                @Override public void onError(String id) { runOnUiThread(MainActivity.this::warnVoice); }
                @Override public void onError(String id, int code) { runOnUiThread(MainActivity.this::warnVoice); }
            });
            Runnable w = waiting; waiting = null; if (w != null) w.run();
        }));
    }

    private void speak(String text, String lang, float rate) {
        if (voiceFailed) { warnVoice(); return; }
        if (!voiceReady) { Runnable before = waiting; waiting = () -> { if (before != null) before.run(); speak(text, lang, rate); }; return; }
        Locale want = Locale.forLanguageTag(lang);
        int ok = voice.setLanguage(want);
        if (ok < 0) ok = voice.setLanguage(new Locale(want.getLanguage()));
        if (ok < 0) { warnVoice(); return; }
        Voice best = offlineVoice(want); if (best != null) voice.setVoice(best);
        voice.setSpeechRate(rate);
        // Android refuses very long texts, so long passages go in pieces.
        int max = Math.min(3000, TextToSpeech.getMaxSpeechInputLength() - 1);
        for (int i = 0; i < text.length(); ) {
            int end = Math.min(text.length(), i + max);
            if (end < text.length()) { int dot = text.lastIndexOf(". ", end); if (dot > i) end = dot + 1; }
            voice.speak(text.substring(i, end), TextToSpeech.QUEUE_ADD, null, "t" + i); i = end;
        }
    }

    /** Prefer a voice that is already on the phone, because many families will be offline. */
    private Voice offlineVoice(Locale want) {
        try {
            Voice best = null;
            for (Voice v : voice.getVoices()) {
                if (!v.getLocale().getLanguage().equals(want.getLanguage()) || v.isNetworkConnectionRequired() || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                boolean same = v.getLocale().getCountry().equals(want.getCountry()), bestSame = best != null && best.getLocale().getCountry().equals(want.getCountry());
                if (best == null || (same && !bestSame) || (same == bestSame && v.getQuality() > best.getQuality())) best = v;
            }
            return best;
        } catch (RuntimeException e) { return null; } // some phone makers' voices do not support this list
    }

    private void warnVoice() {
        if (voiceWarned || isFinishing()) return;
        voiceWarned = true;
        new AlertDialog.Builder(this).setTitle("Voix à installer")
            .setMessage("Pour écouter les leçons, ce téléphone a besoin d’une voix française. Il faut internet une seule fois, ensuite tout marche sans connexion. Sans la voix, vous pouvez quand même lire et répondre.")
            .setPositiveButton("Installer", (d, w) -> { try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (ActivityNotFoundException e) { /* no voice engine on this phone */ } })
            .setNegativeButton("Plus tard", null).show();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code != PICK_IMAGE || picking == null) return;
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        picking.onReceiveValue(u == null ? null : new Uri[] { u }); picking = null;
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        // An open box (the pause) closes first, and the child stays where they were.
        web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(!d)return false;if(!d.dispatchEvent(new Event('cancel',{cancelable:true})))return true;d.close();return true})()", open -> { if (!"true".equals(open)) goUp(); });
    }
    private void goUp() {
        String at = web.getUrl(); int hash = at == null ? -1 : at.indexOf('#');
        String page = hash < 0 ? "" : at.substring(hash + 1);
        if (page.isEmpty()) super.onBackPressed();
        else web.evaluateJavascript("location.hash='" + (page.equals("home") || page.equals("relire") ? "" : "home") + "'", null);
    }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); if (voiceReady) voice.stop(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); voiceWarned = false; if (voiceFailed) { voice.shutdown(); voiceFailed = false; startVoice(); } }
    @Override protected void onDestroy() { if (voice != null) { voice.shutdown(); voice = null; voiceReady = false; } web.destroy(); super.onDestroy(); }
}
