// Listen on the go (js/listen.js) with the screen off. Android stops an app nobody can see, unless it shows that it is playing something.
// This does that: a notification with Pause and Stop, the buttons on headphones and the lock screen, and pausing for a phone call.
// The page does all the work. Its waits are timed here (MainActivity, "listening wait"), because a hidden page's own timers slow down.
package io.github.m1mcr.arabiclab;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.lang.ref.WeakReference;

public class Listen extends Service {
    static final String CHANNEL = "listen", GO = "go", STATE = "state";
    static final int NOTE = 3;
    static final long LONGEST = 90 * 60_000L;   // the phone may sleep again after this, whatever happens
    static WeakReference<MainActivity> app = new WeakReference<>(null);
    static WeakReference<Listen> now = new WeakReference<>(null);

    MediaSession session;
    PowerManager.WakeLock awake;
    AudioFocusRequest focus;
    AudioTrack silence;
    boolean playing = true, cutOff;
    String title = "Arabic lab", text = "";

    static void start(MainActivity a, String title, String text) {
        app = new WeakReference<>(a);
        a.startForegroundService(new Intent(a, Listen.class).setAction(GO).putExtra("title", title).putExtra("text", text));
    }
    static void state(Context c, boolean playing) { c.startService(new Intent(c, Listen.class).setAction(STATE).putExtra("playing", playing)); }
    // Headphone buttons go to the page while the app is in front, so the activity passes them on (MainActivity.dispatchKeyEvent). True if it was one of ours.
    static boolean key(android.view.KeyEvent e) {
        Listen me = now.get(); if (me == null) return false;
        String what;
        switch (e.getKeyCode()) {
            case android.view.KeyEvent.KEYCODE_MEDIA_PLAY: what = "play"; break;
            case android.view.KeyEvent.KEYCODE_MEDIA_PAUSE: what = "pause"; break;
            case android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case android.view.KeyEvent.KEYCODE_HEADSETHOOK: what = "toggle"; break;
            case android.view.KeyEvent.KEYCODE_MEDIA_NEXT: what = "next"; break;
            case android.view.KeyEvent.KEYCODE_MEDIA_STOP: what = "stop"; break;
            default: return false;
        }
        if (e.getAction() == android.view.KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) me.tell(what);
        return true;
    }
    static void stop(Context c) { c.stopService(new Intent(c, Listen.class)); }

    // The page answers a button by pausing, carrying on or stopping, then says so (state), which changes the notification.
    void tell(String what) { MainActivity a = app.get(); if (a != null) a.run("window.__alListen && __alListen('" + what + "')"); else stopSelf(); }

    final BroadcastReceiver unplugged = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { tell("pause"); } };

    @Override public void onCreate() {
        super.onCreate();
        now = new WeakReference<>(this);
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL, "Listen on the go", NotificationManager.IMPORTANCE_LOW));
        session = new MediaSession(this, "Arabic lab");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { tell("play"); }
            @Override public void onPause() { tell("pause"); }
            @Override public void onSkipToNext() { tell("next"); }
            @Override public void onStop() { tell("stop"); }
        });
        session.setActive(true);
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ArabicLab:listen");
        awake.setReferenceCounted(false);
        IntentFilter f = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(unplugged, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(unplugged, f);
        // Android sends headphone buttons to the app whose own sound played last, and the voice is another app's (the phone's speech service). So this app plays silence.
        byte[] none = new byte[16000];
        silence = new AudioTrack.Builder().setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setAudioFormat(new AudioFormat.Builder().setSampleRate(8000).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(none.length).build();
        silence.write(none, 0, none.length);
        silence.setLoopPoints(0, none.length / 2, -1);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            .setWillPauseWhenDucked(false)
            .setOnAudioFocusChangeListener(change -> {
                // A call or another player: pause, and carry on by itself only after a short interruption such as a call.
                if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) { cutOff = playing && change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT; tell("pause"); }
                else if (change == AudioManager.AUDIOFOCUS_GAIN && cutOff) { cutOff = false; tell("play"); }
            }).build();
    }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        String what = i == null || i.getAction() == null ? "" : i.getAction();
        if (what.equals(GO)) { title = i.getStringExtra("title"); text = i.getStringExtra("text"); set(true); }
        else if (what.equals(STATE)) set(i.getBooleanExtra("playing", true));
        else if (!what.isEmpty()) tell(what);
        return START_NOT_STICKY;
    }

    void set(boolean on) {
        playing = on;
        try { if (on) silence.play(); else silence.pause(); } catch (IllegalStateException ignored) { }   // only the buttons need it
        if (on) { awake.acquire(LONGEST); getSystemService(AudioManager.class).requestAudioFocus(focus); } else if (awake.isHeld()) awake.release();
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, text).putString(MediaMetadata.METADATA_KEY_ARTIST, title).build());
        session.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_STOP)
            .setState(on ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1).build());
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTE, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); else startForeground(NOTE, note());
    }

    PendingIntent button(String what) { return PendingIntent.getService(this, 0, new Intent(this, Listen.class).setAction(what), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    Notification.Action action(int icon, String label, String what) { return new Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this, icon), label, button(what)).build(); }
    Notification note() {
        PendingIntent open = PendingIntent.getActivity(this, 4, new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL).setSmallIcon(R.drawable.reminder).setContentTitle(text).setContentText(playing ? title : "Paused").setContentIntent(open).setOngoing(playing)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(playing ? action(android.R.drawable.ic_media_pause, "Pause", "pause") : action(android.R.drawable.ic_media_play, "Play", "play"))
            .addAction(action(android.R.drawable.ic_menu_close_clear_cancel, "Stop", "stop"))
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1)).build();
    }

    // Swiping the app away ends it.
    @Override public void onTaskRemoved(Intent i) { tell("stop"); stopSelf(); }
    @Override public void onDestroy() {
        now.clear();
        unregisterReceiver(unplugged);
        getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
        if (awake.isHeld()) awake.release();
        silence.release();
        session.release();
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
