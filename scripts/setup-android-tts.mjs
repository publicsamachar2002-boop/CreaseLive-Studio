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
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.HashMap;
import java.util.Locale;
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
        settings.setMediaPlaybackRequiresUserGesture(false);
        webView.addJavascriptInterface(ttsBridge, "AndroidTTS");
        ttsBridge.setWebView(webView);
        bridgeAttached = true;
    }

    public static class CreaseLiveTtsBridge {
        private static final String GOOGLE_TTS = "com.google.android.tts";
        private final MainActivity activity;
        private final AudioManager audioManager;
        private WebView webView;
        private TextToSpeech tts;
        private boolean ready = false;
        private boolean triedDefault = false;
        private boolean hasHindi = false;
        private String activeEngine = "";
        private String activeVoice = "";
        private String lastError = "";

        private String pendingText;
        private String pendingLang;
        private float pendingRate = 1.0f;
        private float pendingPitch = 1.0f;
        private float pendingVolume = 1.0f;
        private String pendingVoice = "";
        private String pendingId;

        CreaseLiveTtsBridge(MainActivity activity) {
            this.activity = activity;
            this.audioManager = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
            initEngine(true);
        }

        void setWebView(WebView webView) {
            this.webView = webView;
            if (ready) {
                emit("ready", "", getStatusJson());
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
                        onTtsReady(preferGoogle ? GOOGLE_TTS : "default");
                    } else if (preferGoogle && !triedDefault) {
                        triedDefault = true;
                        initEngine(false);
                    } else {
                        ready = false;
                        lastError = "init_status_" + status;
                        emit("error", "", lastError);
                    }
                }
            };

            try {
                if (preferGoogle) {
                    activeEngine = GOOGLE_TTS;
                    tts = new TextToSpeech(activity.getApplicationContext(), listener, GOOGLE_TTS);
                } else {
                    activeEngine = "default";
                    tts = new TextToSpeech(activity.getApplicationContext(), listener);
                }
            } catch (Exception e) {
                if (preferGoogle && !triedDefault) {
                    triedDefault = true;
                    initEngine(false);
                } else {
                    lastError = e.getMessage() != null ? e.getMessage() : "init_error";
                    emit("error", "", lastError);
                }
            }
        }

        private void onTtsReady(String label) {
            try {
                activeEngine = label;
                if (Build.VERSION.SDK_INT >= 21) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                    tts.setAudioAttributes(attrs);
                }
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String id) {
                        emit("start", id != null ? id : "", activeVoice);
                    }

                    @Override
                    public void onDone(String id) {
                        abandonFocus();
                        emit("done", id != null ? id : "", "");
                    }

                    @Override
                    public void onError(String id) {
                        abandonFocus();
                        emit("error", id != null ? id : "", "tts_error");
                    }
                });

                int hi = tts.isLanguageAvailable(new Locale("hi", "IN"));
                int hi2 = tts.isLanguageAvailable(new Locale("hi"));
                hasHindi = (hi >= TextToSpeech.LANG_AVAILABLE) || (hi2 >= TextToSpeech.LANG_AVAILABLE);
                ready = true;
                lastError = "";
                emit("ready", "", getStatusJson());

                if (pendingText != null && pendingText.length() > 0) {
                    String t = pendingText;
                    String l = pendingLang;
                    float r = pendingRate;
                    float p = pendingPitch;
                    float v = pendingVolume;
                    String vn = pendingVoice;
                    String id = pendingId;
                    pendingText = null;
                    pendingId = null;
                    doSpeak(t, l, r, p, v, vn, id);
                }
            } catch (Exception e) {
                ready = false;
                lastError = e.getMessage() != null ? e.getMessage() : "ready_error";
                emit("error", "", lastError);
            }
        }

        private void applyLocale(String langTag, String voiceHint) {
            String src = (voiceHint != null && voiceHint.length() > 0) ? voiceHint : langTag;
            boolean wantHindi = src != null && src.toLowerCase(Locale.US).startsWith("hi");
            Locale[] order = wantHindi
                ? new Locale[] { new Locale("hi", "IN"), new Locale("hi"), new Locale("en", "IN"), Locale.US, Locale.getDefault() }
                : new Locale[] { new Locale("en", "IN"), Locale.UK, Locale.US, Locale.getDefault() };

            for (Locale loc : order) {
                try {
                    if (tts.setLanguage(loc) >= TextToSpeech.LANG_AVAILABLE) {
                        activeVoice = loc.toString();
                        return;
                    }
                } catch (Exception ignored) {
                }
            }
            activeVoice = Locale.getDefault().toString();
        }

        private void requestFocus() {
            if (audioManager == null) return;
            try {
                audioManager.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
            } catch (Exception ignored) {
            }
        }

        private void abandonFocus() {
            if (audioManager == null) return;
            try {
                audioManager.abandonAudioFocus(null);
            } catch (Exception ignored) {
            }
        }

        private boolean doSpeak(String text, String lang, float rate, float pitch, float volume, String voiceHint, String uttId) {
            if (tts == null || !ready) return false;
            try {
                applyLocale(lang, voiceHint);
                tts.setSpeechRate(Math.max(0.6f, Math.min(1.65f, rate)));
                tts.setPitch(Math.max(0.6f, Math.min(1.5f, pitch)));
                requestFocus();

                String uid = (uttId != null && uttId.length() > 0) ? uttId : "cl_" + System.currentTimeMillis();
                float safeVol = Math.max(0.0f, Math.min(1.0f, volume));
                int res;
                if (Build.VERSION.SDK_INT >= 21) {
                    Bundle params = new Bundle();
                    params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, safeVol);
                    params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                    res = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, uid);
                } else {
                    HashMap<String, String> params = new HashMap<>();
                    params.put(TextToSpeech.Engine.KEY_PARAM_VOLUME, String.valueOf(safeVol));
                    params.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uid);
                    params.put(TextToSpeech.Engine.KEY_PARAM_STREAM, String.valueOf(AudioManager.STREAM_MUSIC));
                    res = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params);
                }
                if (res != TextToSpeech.SUCCESS) {
                    lastError = "speak_ret_" + res;
                    abandonFocus();
                    emit("error", uid, lastError);
                    return false;
                }
                return true;
            } catch (Exception e) {
                lastError = e.getMessage() != null ? e.getMessage() : "speak_error";
                abandonFocus();
                emit("error", uttId != null ? uttId : "", lastError);
                return false;
            }
        }

        private void emit(final String type, final String id, final String info) {
            final WebView wv = this.webView;
            if (wv == null) return;
            final String js = "try{if(window.__creaseLiveTtsEvent){window.__creaseLiveTtsEvent("
                + JSONObject.quote(type != null ? type : "") + ","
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
        public boolean speak(String text, String lang, float rate, float pitch, float volume, String voiceName, String utteranceId) {
            if (text == null || text.trim().length() == 0) return false;
            if (!ready) {
                pendingText = text;
                pendingLang = lang;
                pendingRate = rate;
                pendingPitch = pitch;
                pendingVolume = volume;
                pendingVoice = voiceName;
                pendingId = utteranceId;
                return true;
            }
            return doSpeak(text, lang, rate, pitch, volume, voiceName, utteranceId);
        }

        @JavascriptInterface
        public void stop() {
            pendingText = null;
            pendingId = null;
            try {
                if (tts != null) tts.stop();
            } catch (Exception ignored) {
            }
            abandonFocus();
        }

        @JavascriptInterface
        public String getVoicesJson() {
            JSONArray arr = new JSONArray();
            if (tts == null || !ready) return arr.toString();
            try {
                Locale[] list = new Locale[] {
                    new Locale("hi", "IN"),
                    new Locale("en", "IN"),
                    Locale.UK,
                    Locale.US
                };
                for (Locale loc : list) {
                    if (tts.isLanguageAvailable(loc) >= TextToSpeech.LANG_AVAILABLE) {
                        JSONObject o = new JSONObject();
                        String tag = loc.getLanguage() + "-" + loc.getCountry();
                        o.put("name", tag);
                        o.put("lang", tag);
                        o.put("localService", true);
                        arr.put(o);
                    }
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
                    } catch (Exception ignored) {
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
  ];

  let inject = '';
  for (const perm of perms) {
    if (!xml.includes(perm)) {
      inject += `    <uses-permission android:name="${perm}" />\n`;
    }
  }

  if (!xml.includes('android.intent.action.TTS_SERVICE')) {
    inject +=
      '    <queries>\n' +
      '        <intent>\n' +
      '            <action android:name="android.intent.action.TTS_SERVICE" />\n' +
      '        </intent>\n' +
      '        <package android:name="com.google.android.tts" />\n' +
      '    </queries>\n';
  } else if (!xml.includes('com.google.android.tts')) {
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
  console.log('Patched AndroidManifest.xml cleanly.');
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
  console.log(`Wrote clean CreaseLiveTtsBridge into ${mainActivityPath} (package ${pkg})`);

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
  }
  patchAndroidManifest(manifestPath);
}

main();
