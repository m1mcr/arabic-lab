// The study reminder. The page (js/habit.js) works out the next few, one a day at most, and sends them whenever they change.
// They are kept as JSON, and only the next one is set as an alarm. When it goes off it is shown and the one after is set.
package io.github.m1mcr.arabiclab;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class Reminder extends BroadcastReceiver {
    static final String CHANNEL = "study";
    static final long LATE = 3 * 3600_000L;   // a phone that was off or asleep for longer than this skips that day's reminder

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }
    static NotificationManager notes(Context c) { return c.getSystemService(NotificationManager.class); }

    // Where the person can turn it off in the phone's own settings. It has to exist before notifications can be asked about.
    static void channel(Context c) { notes(c).createNotificationChannel(new NotificationChannel(CHANNEL, "Study reminder", NotificationManager.IMPORTANCE_DEFAULT)); }
    static boolean allowed(Context c) { NotificationChannel ch = notes(c).getNotificationChannel(CHANNEL); return notes(c).areNotificationsEnabled() && (ch == null || ch.getImportance() != NotificationManager.IMPORTANCE_NONE); }

    static void set(Context c, JSONArray list) {
        notes(c).cancel(1);
        prefs(c).edit().putString("reminders", list.toString()).apply();
        next(c, false);
    }
    // Sets the first one still to come, and shows the latest one whose time has just passed if asked to.
    static void next(Context c, boolean show) {
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent me = PendingIntent.getBroadcast(c, 1, new Intent(c, Reminder.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(me);
        try {
            JSONArray list = new JSONArray(prefs(c).getString("reminders", "[]")), left = new JSONArray();
            JSONObject now = null;
            for (int i = 0; i < list.length(); i++) {
                JSONObject r = list.getJSONObject(i); long at = r.getLong("at"), late = System.currentTimeMillis() - at;
                if (late < 0) left.put(r); else if (late < LATE) now = r;
            }
            prefs(c).edit().putString("reminders", left.toString()).apply();
            if (show && now != null) show(c, now);
            // To within a few minutes is close enough, and it needs no special permission.
            if (left.length() > 0) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, left.getJSONObject(0).getLong("at"), me);
        } catch (JSONException e) { prefs(c).edit().remove("reminders").apply(); }
    }
    static void show(Context c, JSONObject r) {
        if (!allowed(c)) return;
        channel(c);
        PendingIntent open = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String body = r.optString("body");
        notes(c).notify(1, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.reminder).setContentTitle(r.optString("title")).setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(open).setAutoCancel(true).build());
    }

    // The alarm itself, or the phone restarting, the app being updated or the clock being changed.
    @Override public void onReceive(Context c, Intent i) { next(c, true); }
}
