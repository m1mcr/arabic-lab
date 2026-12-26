// Arabic lab: the Android app around the web app. The page talks to it through shared/shim.js.
// It does what macapp/ does on the Mac, with the phone's own speech recognition, Arabic voice and file picker.
// Plain Android, no libraries, so it builds with build.sh alone.
package io.github.m1mcr.arabiclab;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.text.InputType;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends Activity {
    // Android keeps this address for apps' own files, so no website can ever be behind it. The page's saved progress belongs
    // to it: changing it would lose everyone's progress.
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String SYNC_NAME = "Arabic lab progress.json";
    static final String REPO = "m1mcr/arabic-lab", ASSET = "Arabic-lab-Android.apk";

    interface Reply { void send(Object value, String error); }
    interface Picked { void file(Uri uri); }
    interface Allowed { void answer(boolean yes); }

    WebView web;
    FrameLayout frame;
    SharedPreferences prefs;
    final ExecutorService work = Executors.newCachedThreadPool();
    // Reading and writing progress happen one at a time, in order.
    final ExecutorService syncWork = Executors.newSingleThreadExecutor();
    final Map<Integer, Picked> picks = new HashMap<>();
    final Map<Integer, Allowed> asks = new HashMap<>();
    int nextCode = 1;
    final List<Long> stops = new ArrayList<>();   // when the page's process ended, in the last minute
    boolean stopped;
    Uri pickedReview;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        frame = new FrameLayout(this);
        setContentView(frame);
        // Keep the page clear of the status bar, the navigation bar, camera holes and the keyboard.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, in) -> {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        makeWeb(ORIGIN + "/index.html");
        checkWebView();
        tts = new TextToSpeech(this, s -> { ttsReady = s == TextToSpeech.SUCCESS; ttsDone = true; for (Runnable r : ttsWaiting) r.run(); ttsWaiting.clear(); });
        frame.postDelayed(() -> checkUpdates(true), 4000);
    }

    // The page needs a 2024 or later WebView (Chrome 123). Phones update it by themselves through the Play Store; one without the store may not have.
    void checkWebView() {
        android.content.pm.PackageInfo p = WebView.getCurrentWebViewPackage();
        try { if (p == null || Integer.parseInt(p.versionName.split("\\.")[0]) >= 123) return; } catch (NumberFormatException e) { return; }
        new AlertDialog.Builder(this).setTitle("Update Android System WebView").setMessage("Arabic lab uses it to draw its pages, and the one on this phone is too old, so some pages may look wrong.")
            .setPositiveButton("Update", (d, w) -> open(Uri.parse("https://play.google.com/store/apps/details?id=" + p.packageName))).setNegativeButton("Not now", null).show();
    }

    void makeWeb(String page) {
        boolean debug = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(debug);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Host(), "ArabicLabHost");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        frame.addView(web);
        web.loadUrl(page);
    }

    boolean dark() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
    // The page's own switch for light and dark. WebView doesn't pass on the phone's setting reliably, and this way it changes at once.
    String theme() { return "document.documentElement.dataset.theme='" + (dark() ? "dark" : "light") + "';"; }
    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); run(theme()); }
    void run(String js) { runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); }); }
    void open(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { } }

    // Back closes what is open, or goes to the page before, then leaves the app without closing it.
    void back() { web.evaluateJavascript("window.__alBack ? __alBack() : false", done -> { if ("true".equals(done)) return; if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }); }
    @Override public void onBackPressed() { back(); }
    @Override public boolean dispatchKeyEvent(android.view.KeyEvent e) { return Listen.key(e) || super.dispatchKeyEvent(e); }
    // Pick up progress saved on another device when the app comes to the front.
    @Override protected void onResume() { super.onResume(); run("window.AL && AL.E && AL.E.initSync && AL.E.initSync()"); }
    @Override protected void onStop() { super.onStop(); stopListening(); }
    @Override protected void onDestroy() {
        Listen.stop(this);
        if (tts != null) tts.shutdown();
        if (ear != null) ear.destroy();
        web.destroy();
        super.onDestroy();
    }

    class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!r.getUrl().toString().startsWith(ORIGIN + "/")) return null;
            String path = r.getUrl().getPath().substring(1);
            try {
                if (path.equals("index.html")) {
                    // The shim has to be there before any of the page's own scripts.
                    String html = new String(bytes(getAssets().open("web/index.html")), StandardCharsets.UTF_8);
                    String shim = new String(bytes(getAssets().open("shim.js")), StandardCharsets.UTF_8).replace("__PLATFORM__", "android");
                    return answer("text/html", new ByteArrayInputStream(html.replaceFirst("<head>", java.util.regex.Matcher.quoteReplacement("<head><script>" + theme() + shim + "</script>")).getBytes(StandardCharsets.UTF_8)));
                }
                return answer(path.endsWith(".js") ? "text/javascript" : "text/plain", getAssets().open("web/" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
            }
        }
        WebResourceResponse answer(String type, InputStream in) {
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(type, "utf-8", 200, "OK", h, in);
        }
        // Web links open in the browser; only the app itself opens here.
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (r.getUrl().toString().startsWith(ORIGIN + "/")) return false;
            open(r.getUrl());
            return true;
        }
        // Android can stop the page to free memory. Open the same page again rather than close the app. One that stops again and again is given
        // up for the first page, and then for a question, so that it can't go round for ever.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            String first = ORIGIN + "/index.html", was = v.getUrl();
            frame.removeView(v); v.destroy(); stopped = true;
            long now = android.os.SystemClock.elapsedRealtime();
            stops.removeIf(t -> now - t > 60000); stops.add(now);
            makeWeb(stops.size() < 3 && was != null && was.startsWith(first) ? was : stops.size() < 4 ? first : "about:blank");
            if (stops.size() > 3 && !isFinishing()) new AlertDialog.Builder(MainActivity.this).setTitle("Arabic lab’s page keeps stopping")
                .setMessage("Your progress is saved on this phone. Try again. If it goes on, restart the phone.").setCancelable(false)
                .setPositiveButton("Try again", (b, w) -> { stops.clear(); web.loadUrl(first); }).setNegativeButton("Close", (b, w) -> finish()).show();
            return true;
        }
        @Override public void onPageFinished(WebView v, String url) {
            if (stopped && url.startsWith(ORIGIN)) { stopped = false; run("window.AL && AL.report && AL.report.note('The page stopped and was opened again')"); }
        }
    }

    class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            String what = r.getOrigin().toString().startsWith(ORIGIN) && r.getResources().length == 1 ? r.getResources()[0] : "";
            boolean mic = what.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE), camera = what.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
            if (!mic && !camera) { r.deny(); return; }
            askFor(mic ? Manifest.permission.RECORD_AUDIO : Manifest.permission.CAMERA, yes -> { if (yes) r.grant(r.getResources()); else r.deny(); });
        }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
            pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(p.getAcceptTypes().length == 1 && p.getAcceptTypes()[0].equals("image/*") ? "image/*" : "*/*").addCategory(Intent.CATEGORY_OPENABLE), u -> done.onReceiveValue(u == null ? null : new Uri[]{u}));
            return true;
        }
    }

    /* ---------- messages from the page ---------- */
    class Host {
        @JavascriptInterface public void post(String text) {
            runOnUiThread(() -> {
                try {
                    JSONObject m = new JSONObject(text);
                    Reply reply = (value, error) -> {
                        try { run("__alReply(" + new JSONObject().put("id", m.getInt("id")).put("value", value == null ? JSONObject.NULL : value).put("error", error == null ? JSONObject.NULL : error) + ")"); } catch (JSONException ignored) { }
                    };
                    try { answer(m.getString("to") + " " + m.getString("op"), m, reply); } catch (Exception e) { reply.send(null, "failed: " + e.getMessage()); }
                } catch (JSONException ignored) { }
            });
        }
    }

    void answer(String what, JSONObject m, Reply reply) throws Exception {
        switch (what) {
            case "ai ok": reply.send(key() != null, null); break;
            case "ai msg": work.execute(() -> ask(m.optString("prompt"), m.optInt("maxTokens", 4000), m.optJSONArray("images"), reply)); break;

            case "speech canListen": reply.send(SpeechRecognizer.isRecognitionAvailable(this), null); break;
            case "speech start": askMic(yes -> { if (yes) listen(reply); else reply.send("Allow the microphone for Arabic lab in the phone’s Settings, under Apps.", null); }); break;
            case "speech stop": stopListening(); reply.send(true, null); break;
            case "speech canSay": whenTts(() -> reply.send(hasArabic(), null)); break;
            case "speech say": whenTts(() -> reply.send(say(m.optString("text"), m.optDouble("rate", 1), m.optString("lang", "ar"), m.optInt("n")), null)); break;
            case "speech hush": if (tts != null) tts.stop(); reply.send(true, null); break;

            case "sync status": reply.send(prefs.getString("sync", null), null); break;
            case "sync places": work.execute(() -> places(reply)); break;
            case "sync use": useFile(m.optString("place").equals("new"), reply); break;
            case "sync choose": useFile(false, reply); break;
            case "sync off": forget("sync"); reply.send(true, null); break;
            case "sync read": syncWork.execute(() -> readSync(reply)); break;
            case "sync write": syncWork.execute(() -> writeSync(m.optString("text"), reply)); break;
            case "sync saveFile":
                pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(type(m.getString("name"))).addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE, m.getString("name")), u -> {
                    if (u == null) { reply.send(false, null); return; }
                    work.execute(() -> { try { write(u, Base64.decode(m.getString("base64"), Base64.DEFAULT)); reply.send(true, null); } catch (Exception e) { reply.send(null, "write failed"); } });
                });
                break;

            case "sync reviewOpen":
                pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_MIME_TYPES, new String[]{type(".pdf"), type(".xlsx")}), u -> {
                    if (u == null) { reply.send(null, null); return; }
                    work.execute(() -> { try { byte[] b = read(u); pickedReview = u; reply.send(new JSONObject().put("name", name(u)).put("base64", Base64.encodeToString(b, Base64.NO_WRAP)), null); } catch (Exception e) { reply.send(null, "read failed"); } });
                });
                break;
            case "sync reviewLink": if (pickedReview != null) keep("review", pickedReview); reply.send(pickedReview != null, null); break;
            case "sync reviewName": work.execute(() -> { Uri u = kept("review"); reply.send(u == null ? null : name(u), null); }); break;
            case "sync reviewRead": work.execute(() -> { try { Uri u = kept("review"); reply.send(u == null ? null : Base64.encodeToString(read(u), Base64.NO_WRAP), null); } catch (Exception e) { reply.send(null, null); } }); break;
            case "sync reviewWrite": work.execute(() -> { try { Uri u = kept("review"); if (u != null) write(u, Base64.decode(m.getString("base64"), Base64.DEFAULT)); reply.send(u != null, null); } catch (Exception e) { reply.send(false, null); } }); break;

            case "remind ask": askNotes(yes -> reply.send(yes, null)); break;
            case "remind set": Reminder.set(this, m.getJSONArray("list")); reply.send(true, null); break;

            case "listening start": Listen.start(this, m.optString("title"), m.optString("text")); reply.send(true, null); break;
            case "listening state": Listen.state(this, m.optBoolean("playing")); reply.send(true, null); break;
            case "listening stop": Listen.stop(this); reply.send(true, null); break;
            case "listening wait": frame.postDelayed(() -> reply.send(true, null), Math.max(0, Math.min(60000, m.optLong("ms")))); break;

            case "app info": reply.send(new JSONObject().put("build", build()).put("key", key() != null), null); break;
            case "app setKey": setKey(reply); break;
            case "app removeKey": prefs.edit().remove("key").apply(); web.reload(); reply.send(true, null); break;
            case "app updates": checkUpdates(false); reply.send(true, null); break;
            case "app voice": voiceSettings(); reply.send(true, null); break;
            case "app colour": colour(Color.rgb(m.getInt("r"), m.getInt("g"), m.getInt("b"))); reply.send(true, null); break;
            default: reply.send(null, "unknown op");
        }
    }

    void colour(int c) {
        boolean light = Color.luminance(c) > 0.4;
        frame.setBackgroundColor(c);
        web.setBackgroundColor(c);
        if (Build.VERSION.SDK_INT >= 30) {
            int bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController k = getWindow().getInsetsController();
            if (k != null) k.setSystemBarsAppearance(light ? bars : 0, bars);
        } else {
            getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c);
            getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
        }
    }

    /* ---------- asking the person ---------- */
    void pick(Intent i, Picked then) {
        int code = nextCode++;
        picks.put(code, then);
        try { startActivityForResult(i, code); } catch (ActivityNotFoundException e) { picks.remove(code); then.file(null); }
    }
    @Override protected void onActivityResult(int code, int result, Intent data) {
        Picked then = picks.remove(code);
        if (then != null) then.file(result == RESULT_OK && data != null ? data.getData() : null);
    }
    void askMic(Allowed then) { askFor(Manifest.permission.RECORD_AUDIO, then); }
    void askFor(String permission, Allowed then) {
        if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) { then.answer(true); return; }
        int code = nextCode++;
        asks.put(code, then);
        requestPermissions(new String[]{permission}, code);
    }
    // Before Android 13 notifications are on from the start, so there is nothing to ask.
    void askNotes(Allowed then) {
        Reminder.channel(this);
        if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) { then.answer(Reminder.allowed(this)); return; }
        int code = nextCode++;
        asks.put(code, then);
        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, code);
    }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        Allowed then = asks.remove(code);
        if (then != null) then.answer(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    /* ---------- files ---------- */
    static byte[] bytes(InputStream in) throws IOException {
        if (in == null) throw new IOException("no file");
        try (InputStream s = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = s.read(b)) > 0; ) out.write(b, 0, n);
            return out.toByteArray();
        }
    }
    byte[] read(Uri u) throws IOException { return bytes(getContentResolver().openInputStream(u)); }
    // "wt" empties the file first, so a shorter copy doesn't leave the end of the old one behind.
    void write(Uri u, byte[] data) throws IOException {
        try (OutputStream out = getContentResolver().openOutputStream(u, "wt")) { if (out == null) throw new IOException("no file"); out.write(data); }
    }
    String name(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (c != null && c.moveToFirst()) return c.getString(0); } catch (Exception ignored) { }
        return "the file you chose";
    }
    static String type(String name) {
        return name.endsWith(".pdf") ? "application/pdf" : name.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : name.endsWith(".json") ? "application/json" : "application/octet-stream";
    }
    // Android gives the app lasting permission for just this one file.
    void keep(String what, Uri u) {
        forget(what);
        getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        prefs.edit().putString(what, u.toString()).apply();
    }
    Uri kept(String what) { String s = prefs.getString(what, null); return s == null ? null : Uri.parse(s); }
    void forget(String what) {
        Uri u = kept(what);
        prefs.edit().remove(what).apply();
        if (u != null && !u.equals(kept(what.equals("sync") ? "review" : "sync"))) try { getContentResolver().releasePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION); } catch (SecurityException ignored) { }
    }

    /* ---------- progress sync ----------
       One JSON file, in Google Drive or anywhere else the phone's file picker reaches. Android lets an app keep a file there,
       not a folder, so the person picks the file their other devices use, or starts one. The page (E.initSync in js/engine.js)
       reads it when the app opens or comes to the front, merges, and writes it back after changes. */
    void places(Reply reply) {
        try {
            Uri u = kept("sync");
            String where = "";
            if (u != null) {
                String a = String.valueOf(u.getAuthority());
                where = a.contains("google.android.apps.docs") ? "Google Drive" : a.contains("skydrive") ? "OneDrive" : a.contains("dropbox") ? "Dropbox" : "“" + name(u) + "”";
            }
            reply.send(new JSONObject().put("current", u == null ? "" : "file").put("name", where).put("places", new JSONArray()), null);
        } catch (JSONException e) { reply.send(null, "failed"); }
    }
    void useFile(boolean fresh, Reply reply) {
        Intent i = fresh ? new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, SYNC_NAME) : new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*");
        pick(i.addCategory(Intent.CATEGORY_OPENABLE), u -> {
            if (u == null) { reply.send(null, null); return; }
            syncWork.execute(() -> {
                try {
                    // Saving writes over the file, so make sure it is ours before using it.
                    if (!fresh && !"arabic-lab".equals(new JSONObject(new String(read(u), StandardCharsets.UTF_8)).optString("app"))) throw new JSONException("not ours");
                    keep("sync", u);
                    prefs.edit().putBoolean("fresh", fresh).apply();
                    reply.send(u.toString(), null);
                } catch (Exception e) {
                    runOnUiThread(() -> new AlertDialog.Builder(this).setTitle(e instanceof JSONException ? "That isn’t an Arabic lab progress file" : "That file couldn’t be opened")
                        .setMessage(e instanceof JSONException ? "Look for “" + SYNC_NAME + "”. On a Mac or PC it’s in the Arabic lab folder." : "Check the phone is online, then try again.").setPositiveButton("OK", null).show());
                    reply.send(null, null);
                }
            });
        });
    }
    // Answers null only for a file this app has just started. A copy that can't be read is an error, so the page doesn't write over it.
    void readSync(Reply reply) {
        Uri u = kept("sync");
        if (u == null) { reply.send(null, null); return; }
        try {
            String text = new String(read(u), StandardCharsets.UTF_8);
            if (!text.isEmpty()) reply.send(text, null);
            else reply.send(null, prefs.getBoolean("fresh", false) ? null : "read failed");
        } catch (Exception e) { reply.send(null, "read failed"); }
    }
    void writeSync(String text, Reply reply) {
        Uri u = kept("sync");
        try {
            if (u == null) { reply.send(false, null); return; }
            write(u, text.getBytes(StandardCharsets.UTF_8));
            prefs.edit().putBoolean("fresh", false).apply();
            reply.send(true, null);
        } catch (Exception e) { reply.send(false, null); }
    }

    /* ---------- speech ---------- */
    TextToSpeech tts;
    boolean ttsReady, ttsDone;
    final List<Runnable> ttsWaiting = new ArrayList<>();
    void whenTts(Runnable r) { if (ttsDone) r.run(); else ttsWaiting.add(r); }
    // Phones differ in which Arabic they have, so take the first one there is.
    Locale arabic() {
        for (String tag : new String[]{"ar-SA", "ar-EG", "ar-XA", "ar"}) { Locale l = Locale.forLanguageTag(tag); if (tts.isLanguageAvailable(l) >= TextToSpeech.LANG_AVAILABLE) return l; }
        return null;
    }
    boolean hasArabic() { try { return ttsReady && arabic() != null; } catch (Exception e) { return false; } }
    // Tells the page when line n is heard and when it has ended.
    void voice(String n, String state) { run("window.__alSpeech && __alSpeech({voice:'" + state + "',n:" + n + "})"); }
    boolean say(String text, double rate, String lang, int n) {
        boolean en = lang.equals("en");
        if (en ? !ttsReady : !hasArabic()) return false;
        stopListening();
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { voice(id, "speaking"); }
            @Override public void onDone(String id) { voice(id, "idle"); }
            @Override public void onError(String id) { voice(id, "idle"); }
            @Override public void onStop(String id, boolean heard) { voice(id, "idle"); }
        });
        tts.setLanguage(!en ? arabic() : tts.isLanguageAvailable(Locale.UK) >= TextToSpeech.LANG_COUNTRY_AVAILABLE ? Locale.UK : Locale.US);
        tts.setSpeechRate((float) Math.max(0.5, Math.min(1.5, rate)));
        return tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(n)) == TextToSpeech.SUCCESS;
    }
    void voiceSettings() {
        for (String a : new String[]{"com.android.settings.TTS_SETTINGS", TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA, android.provider.Settings.ACTION_SETTINGS})
            try { startActivity(new Intent(a)); return; } catch (ActivityNotFoundException | SecurityException ignored) { }
    }

    SpeechRecognizer ear;
    int round;   // so a late answer from an earlier try is ignored
    // Some makers put in their own recogniser, often without Arabic. Google's knows it, so use that one where it is installed.
    ComponentName google() {
        for (ResolveInfo r : getPackageManager().queryIntentServices(new Intent(RecognitionService.SERVICE_INTERFACE), 0))
            if (r.serviceInfo.packageName.equals("com.google.android.googlequicksearchbox")) return new ComponentName(r.serviceInfo.packageName, r.serviceInfo.name);
        return null;
    }
    void heard(String text, boolean last, boolean ended) {
        try {
            JSONObject o = new JSONObject();
            if (text != null) o.put("text", text).put("final", last);
            if (ended) o.put("ended", true);
            run("window.__alSpeech && __alSpeech(" + o + ")");
        } catch (JSONException ignored) { }
    }
    void listen(Reply reply) {
        if (tts != null) tts.stop();
        if (ear != null) ear.destroy();
        int me = ++round;
        ComponentName g = google();
        ear = g == null ? SpeechRecognizer.createSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this, g);
        boolean[] answered = {false};
        ear.setRecognitionListener(new RecognitionListener() {
            void ready() { if (!answered[0]) { answered[0] = true; reply.send(true, null); } }
            String best(Bundle b) { List<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); return l == null || l.isEmpty() ? null : l.get(0); }
            @Override public void onReadyForSpeech(Bundle b) { if (me == round) ready(); }
            @Override public void onPartialResults(Bundle b) { if (me == round) heard(best(b), false, false); }
            @Override public void onResults(Bundle b) { if (me == round) { ready(); heard(best(b), true, true); } }
            @Override public void onError(int code) {
                if (me != round) return;
                if (answered[0]) { heard(null, false, true); return; }
                answered[0] = true;
                reply.send(null, "speech error " + code);
            }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float v) { }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onEvent(int t, Bundle b) { }
        });
        ear.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA")
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName()));
    }
    void stopListening() { if (ear != null) ear.stopListening(); }

    /* ---------- the Talk partner ----------
       The same request as the Mac app (AIBridge in macapp/Shared.swift): change both together. */
    void ask(String prompt, int maxTokens, JSONArray images, Reply reply) {
        String key = key();
        if (key == null) { reply.send(null, "not_granted"); return; }
        try {
            Object content = prompt;
            if (images != null && images.length() > 0) {   // a photo to read (js/photo.js)
                JSONArray all = new JSONArray();
                for (int i = 0; i < images.length(); i++) all.put(new JSONObject().put("type", "image").put("source", new JSONObject().put("type", "base64").put("media_type", "image/jpeg").put("data", images.getString(i))));
                content = all.put(new JSONObject().put("type", "text").put("text", prompt));
            }
            JSONObject body = new JSONObject().put("model", "claude-opus-5-5").put("max_tokens", Math.max(1024, maxTokens + 2000))
                .put("output_config", new JSONObject().put("effort", "low")).put("fallbacks", "default")
                .put("messages", new JSONArray().put(new JSONObject().put("role", "user").put("content", content)));
            HttpURLConnection c = (HttpURLConnection) new URL("https://api.anthropic.com/v1/messages").openConnection();
            c.setRequestMethod("POST"); c.setDoOutput(true); c.setConnectTimeout(20000); c.setReadTimeout(180000);
            c.setRequestProperty("Content-Type", "application/json");
            c.setRequestProperty("x-api-key", key);
            c.setRequestProperty("anthropic-version", "2026-10-21");
            c.setRequestProperty("anthropic-beta", "server-side-fallback-2026-07-01");
            try (OutputStream out = c.getOutputStream()) { out.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
            int code = c.getResponseCode();
            JSONObject j = new JSONObject(new String(bytes(code < 400 ? c.getInputStream() : c.getErrorStream()), StandardCharsets.UTF_8));
            if (code != 200) { reply.send(null, code == 429 ? "rate_limited" : code == 401 ? "not_granted" : j.optJSONObject("error") != null ? j.getJSONObject("error").optString("message") : "HTTP " + code); return; }
            if (j.optString("stop_reason").equals("refusal")) { reply.send(null, "The request was declined."); return; }
            StringBuilder text = new StringBuilder();
            JSONArray parts = j.getJSONArray("content");
            for (int i = 0; i < parts.length(); i++) if (parts.getJSONObject(i).optString("type").equals("text")) text.append(parts.getJSONObject(i).getString("text"));
            reply.send(text.toString(), null);
        } catch (Exception e) { reply.send(null, "Network error: " + e.getMessage()); }
    }

    // The key is locked with one that never leaves the phone's own key store.
    SecretKey lock() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias("api")) return (SecretKey) ks.getKey("api", null);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder("api", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }
    String key() {
        String s = prefs.getString("key", null);
        if (s == null) return null;
        try {
            byte[] all = Base64.decode(s, Base64.NO_WRAP);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, lock(), new GCMParameterSpec(128, all, 0, 12));
            return new String(c.doFinal(all, 12, all.length - 12), StandardCharsets.UTF_8);
        } catch (Exception e) { return null; }
    }
    void setKey(Reply reply) {
        EditText box = new EditText(this);
        box.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        box.setHint("sk-ant-…");
        FrameLayout pad = new FrameLayout(this);
        int p = Math.round(20 * getResources().getDisplayMetrics().density);
        pad.setPadding(p, 0, p, 0);
        pad.addView(box);
        new AlertDialog.Builder(this).setTitle("Turn on the Claude conversation partner").setView(pad)
            .setMessage("Paste an Anthropic API key from console.anthropic.com. It is locked on this phone and only sent to Anthropic. Usage is billed to that account.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Save", (d, w) -> {
                String v = box.getText().toString().trim();
                if (v.isEmpty()) return;
                try {
                    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
                    c.init(Cipher.ENCRYPT_MODE, lock());
                    byte[] sealed = c.doFinal(v.getBytes(StandardCharsets.UTF_8)), all = new byte[12 + sealed.length];
                    System.arraycopy(c.getIV(), 0, all, 0, 12);
                    System.arraycopy(sealed, 0, all, 12, sealed.length);
                    prefs.edit().putString("key", Base64.encodeToString(all, Base64.NO_WRAP)).apply();
                    web.reload();
                } catch (Exception e) { new AlertDialog.Builder(this).setMessage("The key couldn’t be saved on this phone.").setPositiveButton("OK", null).show(); }
            }).show();
        reply.send(true, null);
    }

    /* ---------- updates ----------
       New versions are on the repository's Releases page. The Android file is added a few minutes after each release, so a
       release without it yet doesn't count. */
    int build() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; } }
    void checkUpdates(boolean quiet) {
        work.execute(() -> {
            int n = 0; String url = null; boolean ok = false;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL("https://api.github.com/repos/" + REPO + "/releases/latest").openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(15000);
                JSONObject j = new JSONObject(new String(bytes(c.getInputStream()), StandardCharsets.UTF_8));
                JSONArray files = j.getJSONArray("assets");
                for (int i = 0; i < files.length(); i++) if (files.getJSONObject(i).getString("name").equals(ASSET)) { url = files.getJSONObject(i).getString("browser_download_url"); n = Integer.parseInt(j.getString("tag_name").replaceAll("\\D", "")); }
                ok = true;
            } catch (Exception ignored) { }
            final int found = n; final String from = url; final boolean told = ok;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                AlertDialog.Builder d = new AlertDialog.Builder(this);
                if (!told) { if (!quiet) d.setTitle("Couldn’t check for updates").setMessage("Check the phone is online, then try again.").setPositiveButton("OK", null).show(); return; }
                if (found <= build()) { if (!quiet) d.setTitle("You’re up to date").setMessage("Build " + build() + " is the newest version for Android.").setPositiveButton("OK", null).show(); return; }
                if (quiet && prefs.getInt("skip", 0) == found) return;
                d.setTitle("A new version is available").setMessage("Build " + found + " is ready (you have build " + build() + "). Download it, then open the downloaded file and tap Update. Your progress is kept.")
                    .setPositiveButton("Download", (x, w) -> open(Uri.parse(from))).setNegativeButton("Later", null);
                if (quiet) d.setNeutralButton("Skip this version", (x, w) -> prefs.edit().putInt("skip", found).apply());
                d.show();
            });
        });
    }
}
