package com.whitedragon.pay;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

public class NotifService extends NotificationListenerService {
    private static String fromPackage(String pkg) {
        if (pkg == null) return null;
        if (pkg.startsWith("com.bkash")) return "bKash";
        if (pkg.startsWith("com.konasl.nagad")) return "NAGAD";
        if (pkg.startsWith("com.dbbl")) return "16216";
        return null;
    }

    private final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable beat = new Runnable() { public void run() {
        Sync.prefs(NotifService.this).edit().putLong("alive_at", System.currentTimeMillis()).apply();
        new Thread(new Runnable() { public void run() { Sync.pingNow(NotifService.this); } }).start();
        h.postDelayed(this, 5 * 60 * 1000);
    }};

    @Override public void onListenerConnected() {
        Sync.prefs(this).edit().putBoolean("listener_on", true).apply();
        h.removeCallbacks(beat); h.post(beat);
    }
    @Override public void onListenerDisconnected() {
        Sync.prefs(this).edit().putBoolean("listener_on", false).apply();
        h.removeCallbacks(beat);
    }

    @Override public void onNotificationPosted(StatusBarNotification sbn) {
        Bundle e = sbn.getNotification().extras;
        if (e == null) return;
        CharSequence title = e.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence big = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence text = big != null ? big : e.getCharSequence(Notification.EXTRA_TEXT);
        if (text == null) return;
        String sender = fromPackage(sbn.getPackageName());
        // SMS apps show the sender (bKash, NAGAD, 16216) as the title.
        if (sender == null && title != null) sender = title.toString();
        Sync.send(this, sender, text.toString(), sbn.getPostTime());
    }
}
