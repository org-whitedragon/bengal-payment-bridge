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
