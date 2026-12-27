import fs from 'node:fs';
import path from 'node:path';

function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

function buildMainActivitySource(pkg) {
  return `package ${pkg};

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private CreaseLiveTtsBridge ttsBridge;
    private boolean bridgeAttached = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        ttsBridge = new CreaseLiveTtsBridge(this);
        attachBridgeIfReady();
        if (getWindow() != null && getWindow().getDecorView() != null) {
            getWindow().getDecorView().post(new Runnable() {
                @Override
                public void run() {
                    attachBridgeIfReady();
                }
            });
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        attachBridgeIfReady();
    }

    @Override
    public void onResume() {
        super.onResume();
        attachBridgeIfReady();
    }

    @Override
    public void onDestroy() {
        if (ttsBridge != null) {
            ttsBridge.shutdown();
            ttsBridge = null;
        }
        bridgeAttached = false;
        super.onDestroy();
    }

    private void attachBridgeIfReady() {
        if (bridgeAttached || ttsBridge == null) return;
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR1) {
            settings.setMediaPlaybackRequiresUserGesture(false);
        }
        webView.addJavascriptInterface(ttsBridge, "AndroidTTS");
        ttsBridge.setWebView(webView);
        bridgeAttached = true;
    }

    public static class CreaseLiveTtsBridge {
        private static final String GOOGLE_TTS_PKG = "com.google.android.tts";
        private final MainActivity activity;
        private final AudioManager audioManager;
        private WebView webView;
        private TextToSpeech tts;
        private boolean ready = false;
        private boolean triedFallbackEngine = false;
        private boolean hasHindi = false;
        private String activeEngine = "";
        private String activeVoice = "";
        private String lastError = "";
        private AudioFocusRequest focusRequest;

        private String pendingText;
        private String pendingLang;
        private float pendingRate = 1.0f;
        private float pendingPitch = 1.0f;
        private float pendingVolume = 1.0f;
        private String pendingVoiceName = "";
        private String pendingUtteranceId;

        CreaseLiveTtsBridge(MainActivity activity) {
            this.activity = activity;
            this.audioManager = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
            initEngine(hasPackage(GOOGLE_TTS_PKG));
        }

        void setWebView(WebView webView) {
            this.webView = webView;
            if (ready) {
                emitEvent("ready", "", getStatusJson());
            }
        }

        private boolean hasPackage(String packageName) {
            try {
                activity.getPackageManager().getPackageInfo(packageName, 0);
                return true;
            } catch (PackageManager.NameNotFoundException e) {
                return false;
            } catch (Exception e) {
                return false;
            }
        }

        private void initEngine(final boolean preferGoogle) {
            try {
                if (tts != null) {
                    tts.stop();
                    tts.shutdown();
                    tts = null;
                }
            } catch (Exception ignored) {
            }

            ready = false;
            TextToSpeech.OnInitListener listener = new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && tts != null) {
                        configureInitializedTts(preferGoogle ? GOOGLE_TTS_PKG : "default");
                    } else if (preferGoogle && !triedFallbackEngine) {
                        triedFallbackEngine = true;
                        initEngine(false);
                    } else {
                        ready = false;
                        lastError = "TTS engine failed to initialize (status " + status + ")";
                        emitEvent("error", "", lastError);
                    }
                }
            };

            try {
                if (preferGoogle) {
                    activeEngine = GOOGLE_TTS_PKG;
                    tts = new TextToSpeech(activity.getApplicationContext(), listener, GOOGLE_TTS_PKG);
                } else {
                    activeEngine = "default";
                    tts = new TextToSpeech(activity.getApplicationContext(), listener);
                }
            } catch (Exception e) {
                if (preferGoogle && !triedFallbackEngine) {
                    triedFallbackEngine = true;
                    initEngine(false);
                } else {
                    lastError = e.getMessage() != null ? e.getMessage() : "TTS init exception";
                    emitEvent("error", "", lastError);
                }
            }
        }

        private void configureInitializedTts(String engineLabel) {
            try {
                String resolved = tts.getDefaultEngine();
                activeEngine = (resolved != null && !resolved.isEmpty() && "default".equals(engineLabel))
                    ? resolved
                    : engineLabel;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                    tts.setAudioAttributes(attrs);
                }

                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {
                        emitEvent("start", utteranceId != null ? utteranceId : "", activeVoice);
                    }

                    @Override
                    public void onDone(String utteranceId) {
                        abandonFocus();
                        emitEvent("done", utteranceId != null ? utteranceId : "", "");
                    }

                    @Override
                    public void onError(String utteranceId) {
                        abandonFocus();
                        emitEvent("error", utteranceId != null ? utteranceId : "", "tts_error");
                    }

                    @Override
                    public void onError(String utteranceId, int errorCode) {
                        abandonFocus();
                        emitEvent("error", utteranceId != null ? utteranceId : "", "tts_error_" + errorCode);
                    }
                });

                hasHindi = detectHindiSupport();
                ready = true;
                lastError = "";
                emitEvent("ready", "", getStatusJson());

                if (pendingText != null && !pendingText.isEmpty()) {
                    String txt = pendingText;
                    String lng = pendingLang;
                    float rt = pendingRate;
                    float pt = pendingPitch;
                    float vl = pendingVolume;
                    String vn = pendingVoiceName;
                    String uid = pendingUtteranceId;
                    pendingText = null;
                    pendingUtteranceId = null;
                    performSpeak(txt, lng, rt, pt, vl, vn, uid);
                }
            } catch (Exception e) {
                lastError = e.getMessage() != null ? e.getMessage() : "TTS config failed";
                ready = false;
                emitEvent("error", "", lastError);
            }
        }

        private boolean detectHindiSupport() {
            if (tts == null) return false;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    Set<Voice> voices = tts.getVoices();
                    if (voices != null) {
                        for (Voice v : voices) {
                            Locale loc = v.getLocale();
                            if (loc != null && "hi".equalsIgnoreCase(loc.getLanguage())) {
                                return true;
                            }
                        }
                    }
                }
                int res = tts.isLanguageAvailable(new Locale("hi", "IN"));
                if (res >= TextToSpeech.LANG_AVAILABLE) return true;
                int resShort = tts.isLanguageAvailable(new Locale("hi"));
                return resShort >= TextToSpeech.LANG_AVAILABLE;
            } catch (Exception e) {
                return false;
            }
        }

        private void requestFocus() {
            if (audioManager == null) return;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                    focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                        .setAudioAttributes(attrs)
                        .build();
                    audioManager.requestAudioFocus(focusRequest);
                } else {
                    audioManager.requestAudioFocus(
                        null,
                        AudioManager.STREAM_MUSIC,
                        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
                    );
                }
            } catch (Exception ignored) {
            }
        }

        private void abandonFocus() {
            if (audioManager == null) return;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && focusRequest != null) {
                    audioManager.abandonAudioFocusRequest(focusRequest);
                    focusRequest = null;
                } else {
                    audioManager.abandonAudioFocus(null);
                }
            } catch (Exception ignored) {
            }
        }

        private boolean applyBestVoice(String requestedLang, String requestedVoiceName) {
            if (tts == null) return false;
            String want = requestedLang != null ? requestedLang.toLowerCase(Locale.US) : "hi-in";
            boolean wantsHindi = want.startsWith("hi");

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                try {
                    Set<Voice> voices = tts.getVoices();
                    if (voices != null && !voices.isEmpty()) {
                        if (requestedVoiceName != null && !requestedVoiceName.isEmpty()) {
                            for (Voice v : voices) {
                                if (requestedVoiceName.equals(v.getName())) {
                                    tts.setVoice(v);
                                    activeVoice = v.getName();
                                    return true;
                                }
                            }
                        }

                        Voice chosen = null;
                        if (wantsHindi) {
                            chosen = findVoice(voices, "hi", "IN", true);
                            if (chosen == null) chosen = findVoice(voices, "hi", "IN", false);
                            if (chosen == null) chosen = findVoice(voices, "hi", null, false);
                        } else {
                            chosen = findVoice(voices, "en", "IN", true);
                            if (chosen == null) chosen = findVoice(voices, "en", "IN", false);
                            if (chosen == null) chosen = findVoice(voices, "en", "GB", false);
                            if (chosen == null) chosen = findVoice(voices, "en", "US", false);
                            if (chosen == null) chosen = findVoice(voices, "en", null, false);
                        }

                        if (chosen != null) {
                            tts.setVoice(chosen);
                            activeVoice = chosen.getName();
                            return true;
                        }
                    }
                } catch (Exception ignored) {
                }
            }

            Locale[] candidates = wantsHindi
                ? new Locale[] {
                    new Locale("hi", "IN"),
                    new Locale("hi"),
                    new Locale("en", "IN"),
                    Locale.US,
                    Locale.getDefault()
                }
                : new Locale[] {
                    new Locale("en", "IN"),
                    Locale.UK,
                    Locale.US,
                    Locale.getDefault()
                };

            for (Locale loc : candidates) {
                try {
                    int r = tts.setLanguage(loc);
                    if (r >= TextToSpeech.LANG_AVAILABLE) {
                        activeVoice = loc.toLanguageTag();
                        return true;
                    }
                } catch (Exception ignored) {
                }
            }
            return false;
        }

        private Voice findVoice(Set<Voice> voices, String lang, String country, boolean offlineOnly) {
            Voice fallback = null;
            for (Voice v : voices) {
                Locale loc = v.getLocale();
                if (loc == null) continue;
                if (!lang.equalsIgnoreCase(loc.getLanguage())) continue;
                if (country != null && !country.equalsIgnoreCase(loc.getCountry())) continue;
                if (offlineOnly && v.isNetworkConnectionRequired()) continue;
                if (v.getQuality() >= Voice.QUALITY_HIGH) {
                    return v;
                }
                if (fallback == null) fallback = v;
            }
            return fallback;
        }

        private boolean performSpeak(
            String text,
            String lang,
            float rate,
            float pitch,
            float volume,
            String voiceName,
            String utteranceId
        ) {
            if (tts == null || !ready) return false;
            try {
                float safeRate = Math.max(0.6f, Math.min(1.65f, rate));
                float safePitch = Math.max(0.6f, Math.min(1.5f, pitch));
                float safeVol = Math.max(0.0f, Math.min(1.0f, volume));

                applyBestVoice(lang, voiceName);
                tts.setSpeechRate(safeRate);
                tts.setPitch(safePitch);
                requestFocus();

                String uid = (utteranceId != null && !utteranceId.isEmpty())
                    ? utteranceId
                    : "cl_" + System.currentTimeMillis();

                int result;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    Bundle params = new Bundle();
                    params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, safeVol);
                    params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                    result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, uid);
                } else {
                    HashMap<String, String> params = new HashMap<>();
                    params.put(TextToSpeech.Engine.KEY_PARAM_VOLUME, String.valueOf(safeVol));
                    params.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uid);
                    params.put(TextToSpeech.Engine.KEY_PARAM_STREAM, String.valueOf(AudioManager.STREAM_MUSIC));
                    result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params);
                }

                if (result != TextToSpeech.SUCCESS) {
                    lastError = "speak() returned " + result;
                    abandonFocus();
                    emitEvent("error", uid, lastError);
                    return false;
                }
                return true;
            } catch (Exception e) {
                lastError = e.getMessage() != null ? e.getMessage() : "speak exception";
                abandonFocus();
                emitEvent("error", utteranceId != null ? utteranceId : "", lastError);
                return false;
            }
        }

        private void emitEvent(final String type, final String id, final String info) {
            final WebView wv = this.webView;
            if (wv == null) return;
            final String js = "try{if(window.__creaseLiveTtsEvent){window.__creaseLiveTtsEvent("
                + JSONObject.quote(type) + ","
                + JSONObject.quote(id != null ? id : "") + ","
                + JSONObject.quote(info != null ? info : "")
                + ");}}catch(e){}";
            wv.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        wv.evaluateJavascript(js, null);
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean speak(
            String text,
            String lang,
            float rate,
            float pitch,
            float volume,
            String voiceName,
            String utteranceId
        ) {
            if (text == null || text.trim().isEmpty()) return false;
            if (!ready) {
                pendingText = text;
                pendingLang = lang;
                pendingRate = rate;
                pendingPitch = pitch;
                pendingVolume = volume;
                pendingVoiceName = voiceName;
                pendingUtteranceId = utteranceId;
                return true;
            }
            return performSpeak(text, lang, rate, pitch, volume, voiceName, utteranceId);
        }

        @JavascriptInterface
        public void stop() {
            pendingText = null;
            pendingUtteranceId = null;
            try {
                if (tts != null) tts.stop();
            } catch (Exception ignored) {
            }
            abandonFocus();
        }

        @JavascriptInterface
        public String getVoicesJson() {
            JSONArray arr = new JSONArray();
            if (tts == null || !ready || Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) {
                return arr.toString();
            }
            try {
                Set<Voice> voices = tts.getVoices();
                if (voices == null) return arr.toString();
                List<Voice> filtered = new ArrayList<>();
                for (Voice v : voices) {
                    Locale loc = v.getLocale();
                    if (loc == null) continue;
                    String l = loc.getLanguage().toLowerCase(Locale.US);
                    if ("hi".equals(l) || "en".equals(l) || "ur".equals(l) || "bn".equals(l) || "mr".equals(l)) {
                        filtered.add(v);
                    }
                }
                Collections.sort(filtered, new Comparator<Voice>() {
                    private String sortKey(Voice v) {
                        Locale loc = v.getLocale();
                        String l = loc != null ? loc.getLanguage() : "zz";
                        String c = loc != null ? loc.getCountry() : "ZZ";
                        int rank = "hi".equalsIgnoreCase(l) ? 0 : ("IN".equalsIgnoreCase(c) ? 1 : 2);
                        return rank + "_" + (v.isNetworkConnectionRequired() ? "1" : "0") + "_" + v.getName();
                    }

                    @Override
                    public int compare(Voice a, Voice b) {
                        return sortKey(a).compareTo(sortKey(b));
                    }
                });

                int limit = Math.min(filtered.size(), 40);
                for (int i = 0; i < limit; i++) {
                    Voice v = filtered.get(i);
                    Locale loc = v.getLocale();
                    JSONObject obj = new JSONObject();
                    obj.put("name", v.getName());
                    obj.put("lang", loc != null ? loc.toLanguageTag() : "");
                    obj.put("localService", !v.isNetworkConnectionRequired());
                    arr.put(obj);
                }
            } catch (Exception ignored) {
            }
            return arr.toString();
        }

        @JavascriptInterface
        public String getStatusJson() {
            JSONObject obj = new JSONObject();
            try {
                int vol = 0;
                int maxVol = 15;
                if (audioManager != null) {
                    vol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC);
                    maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                }
                obj.put("ready", ready);
                obj.put("engine", activeEngine);
                obj.put("hasHindi", hasHindi);
                obj.put("voice", activeVoice);
                obj.put("volume", vol);
                obj.put("maxVolume", maxVol);
                obj.put("error", lastError);
            } catch (Exception ignored) {
            }
            return obj.toString();
        }

        @JavascriptInterface
        public void openTtsSettings() {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(intent);
                    } catch (Exception e) {
                        try {
                            Intent fallback = new Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS);
                            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            activity.startActivity(fallback);
                        } catch (Exception ignored) {
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void installTtsData() {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(intent);
                    } catch (Exception e) {
                        openTtsSettings();
                    }
                }
            });
        }

        void shutdown() {
            ready = false;
            pendingText = null;
            try {
                if (tts != null) {
                    tts.stop();
                    tts.shutdown();
                    tts = null;
                }
            } catch (Exception ignored) {
            }
            abandonFocus();
        }
    }
}
`;
}

function patchAndroidManifest(manifestPath) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const perms = [
    'android.permission.INTERNET',
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
    'android.permission.WAKE_LOCK',
  ];

  let inject = '';
  for (const perm of perms) {
    if (!xml.includes(perm)) {
      inject += `    <uses-permission android:name="${perm}" />\n`;
    }
  }

  const hasTtsQuery = xml.includes('android.intent.action.TTS_SERVICE');
  const hasGoogleTtsPkg = xml.includes('com.google.android.tts');

  if (!hasTtsQuery) {
    inject +=
      '    <queries>\n' +
      '        <intent>\n' +
      '            <action android:name="android.intent.action.TTS_SERVICE" />\n' +
      '        </intent>\n' +
      '        <package android:name="com.google.android.tts" />\n' +
      '    </queries>\n';
  } else if (!hasGoogleTtsPkg) {
    xml = xml.replace(
      '</queries>',
      '        <package android:name="com.google.android.tts" />\n    </queries>'
    );
  }

  if (inject) {
    if (!xml.includes('<application')) {
      throw new Error('AndroidManifest.xml is missing <application tag');
    }
    xml = xml.replace('<application', inject + '\n    <application');
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Patched AndroidManifest.xml with TTS permissions & Google TTS queries.');
}

function main() {
  const androidRoot = process.argv[2] || 'android';
  const javaRoot = path.join(androidRoot, 'app', 'src', 'main', 'java');
  const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');

  const mainActivityPath = findMainActivity(javaRoot);
  if (!mainActivityPath) {
    throw new Error(`MainActivity.java not found under ${javaRoot}`);
  }

  const existing = fs.readFileSync(mainActivityPath, 'utf8');
  const pkgMatch = existing.match(/^\s*package\s+([\w.]+)\s*;/m);
  if (!pkgMatch) {
    throw new Error(`Could not detect package declaration in ${mainActivityPath}`);
  }

  const pkg = pkgMatch[1];
  fs.writeFileSync(mainActivityPath, buildMainActivitySource(pkg), 'utf8');
  console.log(`Wrote native CreaseLiveTtsBridge into ${mainActivityPath} (package ${pkg})`);

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
  }
  patchAndroidManifest(manifestPath);
}

main();
