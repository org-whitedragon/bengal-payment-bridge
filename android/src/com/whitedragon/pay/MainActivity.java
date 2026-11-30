package com.whitedragon.pay;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public class MainActivity extends Activity {
    static final int BG = 0xFF0B1220, CARD = 0xFF131C2E, BORDER = 0xFF1F2A40, MUTED = 0xFF8B97AD, GREEN = 0xFF22C55E, RED = 0xFFEF4444, AMBER = 0xFFF59E0B;
    private TextView bannerTitle, bannerSub, bannerDot, deviceInfo, logView, keyMsg;
    private LinearLayout banner;
    private Row rKey, rNotif, rSms, rBattery;
    private final Handler ui = new Handler(Looper.getMainLooper());

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private GradientDrawable box(int fill, int stroke, int radius) {
        GradientDrawable g = new GradientDrawable(); g.setColor(fill); g.setCornerRadius(dp(radius)); if (stroke != 0) g.setStroke(dp(1), stroke); return g;
    }
    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t;
    }
    private LinearLayout card() {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL); c.setPadding(dp(16), dp(16), dp(16), dp(16));
        c.setBackground(box(CARD, BORDER, 14));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(14); c.setLayoutParams(lp); return c;
    }
    private Button button(String s, boolean primary) {
        Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextSize(14); b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setTextColor(primary ? BG : Color.WHITE); b.setBackground(box(primary ? GREEN : 0xFF1B2640, primary ? 0 : BORDER, 10));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(46)); lp.topMargin = dp(12); b.setLayoutParams(lp); return b;
    }
    private EditText input(String value, String hint) {
        EditText e = new EditText(this); e.setText(value); e.setHint(hint); e.setTextColor(Color.WHITE); e.setHintTextColor(0xFF55617A); e.setTextSize(14);
        e.setBackground(box(BG, BORDER, 10)); e.setPadding(dp(12), dp(10), dp(12), dp(10)); e.setSingleLine(true);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = dp(6); e.setLayoutParams(lp); return e;
    }
    private TextView fieldLabel(String s) { TextView t = text(s, 12, MUTED, false); t.setPadding(0, dp(12), 0, 0); return t; }

    /** One checklist line: title, status pill and an optional fix action. */
    class Row {
        TextView pill; LinearLayout root;
        Row(LinearLayout parent, String title, final Runnable fix) {
            root = new LinearLayout(MainActivity.this); root.setOrientation(LinearLayout.HORIZONTAL); root.setGravity(Gravity.CENTER_VERTICAL);
            root.setPadding(0, dp(10), 0, dp(10));
            TextView t = text(title, 14, Color.WHITE, false); root.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            pill = text("", 12, Color.WHITE, true); pill.setPadding(dp(10), dp(4), dp(10), dp(4)); root.addView(pill);
            if (fix != null) root.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { fix.run(); } });
            parent.addView(root);
        }
        void set(boolean ok, String okText, String badText) {
            pill.setText(ok ? "✓ " + okText : "! " + badText);
            pill.setTextColor(ok ? GREEN : RED); pill.setBackground(box(ok ? 0x2222C55E : 0x22EF4444, 0, 20));
        }
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        if (Build.VERSION.SDK_INT >= 21) { getWindow().setStatusBarColor(BG); getWindow().setNavigationBarColor(BG); }
        final SharedPreferences p = Sync.prefs(this);

        ScrollView scroll = new ScrollView(this); scroll.setBackgroundColor(BG); scroll.setFillViewport(true);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setPadding(dp(18), dp(20), dp(18), dp(28));
        scroll.addView(root);

        // Header
        LinearLayout head = new LinearLayout(this); head.setOrientation(LinearLayout.HORIZONTAL); head.setGravity(Gravity.CENTER_VERTICAL);
        TextView logo = text("WD", 15, BG, true); logo.setGravity(Gravity.CENTER); logo.setBackground(box(GREEN, 0, 10));
        head.addView(logo, new LinearLayout.LayoutParams(dp(40), dp(40)));
        LinearLayout ht = new LinearLayout(this); ht.setOrientation(LinearLayout.VERTICAL); ht.setPadding(dp(12), 0, 0, 0);
        ht.addView(text("White Dragon Pay", 18, Color.WHITE, true));
        ht.addView(text("পেমেন্ট নোটিফিকেশন রিডার", 12, MUTED, false));
        head.addView(ht); root.addView(head);

        // Status banner
        banner = new LinearLayout(this); banner.setOrientation(LinearLayout.HORIZONTAL); banner.setGravity(Gravity.CENTER_VERTICAL);
        banner.setPadding(dp(16), dp(16), dp(16), dp(16));
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(-1, -2); blp.topMargin = dp(18); banner.setLayoutParams(blp);
        bannerDot = text("●", 22, GREEN, true); banner.addView(bannerDot);
        LinearLayout bt = new LinearLayout(this); bt.setOrientation(LinearLayout.VERTICAL); bt.setPadding(dp(12), 0, 0, 0);
        bannerTitle = text("", 16, Color.WHITE, true); bannerSub = text("", 12, MUTED, false);
        bt.addView(bannerTitle); bt.addView(bannerSub); banner.addView(bt, new LinearLayout.LayoutParams(0, -2, 1));
        root.addView(banner);

        // Checklist
        LinearLayout check = card(); root.addView(check);
        check.addView(text("সংযোগের অবস্থা", 13, MUTED, true));
        rKey = new Row(check, "সার্ভার সংযোগ", null);
        rNotif = new Row(check, "নোটিফিকেশন অ্যাক্সেস", new Runnable() { public void run() { startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")); } });
        rSms = new Row(check, "SMS অনুমতি", new Runnable() { public void run() { if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECEIVE_SMS}, 1); } });
        rBattery = new Row(check, "ব্যাটারি অপটিমাইজেশন বন্ধ", new Runnable() { public void run() {
            try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {} } });
        TextView hint = text("লাল কোনো লাইনে চাপ দিলে সেটা ঠিক করার পেজ খুলবে।", 11, MUTED, false); hint.setPadding(0, dp(6), 0, 0); check.addView(hint);
        deviceInfo = text("", 12, MUTED, false); deviceInfo.setPadding(0, dp(8), 0, 0); check.addView(deviceInfo);

        // Setup
        LinearLayout setup = card(); root.addView(setup);
        setup.addView(text("ডিভাইস সেটআপ", 13, MUTED, true));
        setup.addView(fieldLabel("সার্ভার URL"));
        final EditText url = input(p.getString("url", Sync.DEFAULT_URL), "https://"); url.setInputType(InputType.TYPE_TEXT_VARIATION_URI); setup.addView(url);
        setup.addView(fieldLabel("Activation key (Dashboard → Devices)"));
        final EditText key = input(p.getString("key", ""), "dev_..."); setup.addView(key);
        keyMsg = text("", 12, MUTED, false); keyMsg.setPadding(0, dp(8), 0, 0); setup.addView(keyMsg);
        final Button save = button("সেভ ও সংযোগ যাচাই করুন", true); setup.addView(save);
        save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            p.edit().putString("url", url.getText().toString().trim()).putString("key", key.getText().toString().trim()).apply();
            save.setEnabled(false); keyMsg.setTextColor(MUTED); keyMsg.setText("সার্ভারের সাথে যাচাই হচ্ছে…");
            new Thread(new Runnable() { public void run() {
                final int st = Sync.pingNow(MainActivity.this);
                ui.post(new Runnable() { public void run() {
                    save.setEnabled(true);
                    if (st == 200) { keyMsg.setTextColor(GREEN); keyMsg.setText("✓ সংযুক্ত হয়েছে। এই ফোন এখন পেমেন্ট রিড করবে।"); }
                    else if (st == 401) { keyMsg.setTextColor(RED); keyMsg.setText("✕ Activation key ভুল বা ডিভাইস বন্ধ করা আছে। Dashboard থেকে আবার কপি করুন।"); }
                    else if (st == 0) { keyMsg.setTextColor(RED); keyMsg.setText("✕ Activation key দিন।"); }
                    else { keyMsg.setTextColor(RED); keyMsg.setText("✕ সার্ভারে পৌঁছানো যায়নি। ইন্টারনেট ও সার্ভার URL দেখুন।"); }
                    refresh();
                }});
            }}).start();
        }});

        // Activity log
        LinearLayout logCard = card(); root.addView(logCard);
        logCard.addView(text("সাম্প্রতিক কার্যক্রম", 13, MUTED, true));
        logView = text("", 12, Color.WHITE, false); logView.setPadding(0, dp(10), 0, 0); logView.setLineSpacing(dp(4), 1f); logCard.addView(logView);

        TextView foot = text("শুধু bKash, Nagad ও Rocket পেমেন্ট মেসেজ পাঠানো হয়। OTP ও ব্যক্তিগত SMS ফোনেই থাকে।", 11, MUTED, false);
        foot.setGravity(Gravity.CENTER); foot.setPadding(dp(8), dp(18), dp(8), 0); root.addView(foot);

        setContentView(scroll);
    }

    private final Runnable ticker = new Runnable() { public void run() { refresh(); ui.postDelayed(this, 5000); } };

    @Override protected void onResume() {
        super.onResume();
        if (Build.VERSION.SDK_INT >= 24 && notifAccess()) {
            try { NotificationListenerService.requestRebind(new ComponentName(this, NotifService.class)); } catch (Exception ignored) {}
        }
        new Thread(new Runnable() { public void run() { Sync.pingNow(MainActivity.this); ui.post(new Runnable() { public void run() { refresh(); } }); } }).start();
        ui.post(ticker);
    }
    @Override protected void onPause() { super.onPause(); ui.removeCallbacks(ticker); }
    @Override public void onRequestPermissionsResult(int c, String[] perms, int[] res) { refresh(); }

    private boolean notifAccess() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return flat != null && flat.contains(getPackageName());
    }

    private void refresh() {
        if (banner == null) return;
        SharedPreferences p = Sync.prefs(this);
        boolean hasKey = p.getString("key", "").length() > 0;
        int ping = p.getInt("ping_status", 0);
        boolean server = hasKey && ping == 200;
        boolean notif = notifAccess();
        boolean listener = notif && p.getBoolean("listener_on", false);
        boolean sms = Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED;
        boolean battery = true;
        if (Build.VERSION.SDK_INT >= 23) { PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE); battery = pm != null && pm.isIgnoringBatteryOptimizations(getPackageName()); }

        rKey.set(server, "সংযুক্ত", !hasKey ? "Key নেই" : ping == 401 ? "Key ভুল" : "অফলাইন");
        rNotif.set(listener, "চালু", notif ? "সার্ভিস বন্ধ" : "বন্ধ");
        rSms.set(sms, "দেওয়া", "দেওয়া হয়নি");
        rBattery.set(battery, "বন্ধ", "চালু আছে");

        int color; String title, sub;
        if (server && listener && sms) {
            color = GREEN; title = "সংযুক্ত — পেমেন্ট রিড হচ্ছে";
            sub = battery ? "সবকিছু ঠিকঠাক চলছে।" : "ব্যাটারি অপটিমাইজেশন বন্ধ করুন, নাহলে ফোন অ্যাপ বন্ধ করে দিতে পারে।";
            if (!battery) color = AMBER;
        } else if (!hasKey) { color = AMBER; title = "সেটআপ বাকি"; sub = "নিচে Activation key দিয়ে সেভ করুন।"; }
        else if (!server) { color = RED; title = "সংযোগ নেই"; sub = ping == 401 ? "Activation key কাজ করছে না।" : "সার্ভারে পৌঁছানো যাচ্ছে না। ইন্টারনেট দেখুন।"; }
        else if (!notif) { color = RED; title = "কাজ করছে না"; sub = "নোটিফিকেশন অ্যাক্সেস চালু করুন।"; }
        else if (!listener) { color = RED; title = "রিডার বন্ধ হয়ে গেছে"; sub = "নোটিফিকেশন অ্যাক্সেস একবার বন্ধ করে আবার চালু করুন।"; }
        else { color = RED; title = "কাজ করছে না"; sub = "SMS অনুমতি দিন।"; }
        bannerDot.setTextColor(color); bannerTitle.setText(title); bannerSub.setText(sub);
        banner.setBackground(box((color & 0x00FFFFFF) | 0x1F000000, (color & 0x00FFFFFF) | 0x66000000, 14));

        long at = p.getLong("ping_at", 0);
        String name = p.getString("device_name", "");
        deviceInfo.setText((name.length() > 0 ? "ডিভাইস: " + name + "\n" : "") + "শেষ যাচাই: " + (at == 0 ? "—" :
            android.text.format.DateUtils.getRelativeTimeSpanString(at, System.currentTimeMillis(), 60000)) + "   ·   মোট পাঠানো: " + p.getInt("count", 0));
        String log = p.getString("log", "");
        logView.setTextColor(log.length() > 0 ? Color.WHITE : MUTED);
        logView.setText(log.length() > 0 ? log : "এখনো কোনো পেমেন্ট আসেনি। টাকা এলে এখানে দেখাবে।");
    }
}
