package com.whitedragon.pay;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private TextView status;

    private TextView label(String s, int size, int color) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color); t.setPadding(0, 24, 0, 8); return t;
    }
    private Button btn(String s) {
        Button b = new Button(this); b.setText(s); b.setBackgroundColor(Color.parseColor("#22C55E")); b.setTextColor(Color.parseColor("#0B1220"));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2); lp.topMargin = 20; b.setLayoutParams(lp); return b;
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        final SharedPreferences p = Sync.prefs(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL); root.setPadding(48, 64, 48, 48); root.setBackgroundColor(Color.parseColor("#0B1220"));
        root.addView(label("White Dragon Pay", 26, Color.WHITE));
        root.addView(label("Notification Reader — only bKash, Nagad & Rocket payment messages are sent. OTPs and personal SMS stay on this phone.", 13, Color.parseColor("#94A3B8")));
        root.addView(label("Server URL", 14, Color.WHITE));
        final EditText url = new EditText(this); url.setText(p.getString("url", Sync.DEFAULT_URL)); url.setTextColor(Color.WHITE); url.setInputType(InputType.TYPE_TEXT_VARIATION_URI); root.addView(url);
        root.addView(label("Activation key (from Dashboard → Devices)", 14, Color.WHITE));
        final EditText key = new EditText(this); key.setText(p.getString("key", "")); key.setTextColor(Color.WHITE); key.setHint("dev_..."); key.setHintTextColor(Color.GRAY); root.addView(key);
        Button save = btn("Save & Activate"); root.addView(save);
        Button notif = btn("1. Allow notification access"); root.addView(notif);
        Button sms = btn("2. Allow SMS permission"); root.addView(sms);
        Button battery = btn("3. Turn off battery optimisation"); root.addView(battery);
        status = label("", 13, Color.parseColor("#22C55E")); root.addView(status);

        save.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            p.edit().putString("url", url.getText().toString().trim()).putString("key", key.getText().toString().trim()).apply();
            Toast.makeText(MainActivity.this, "Saved. Reading started.", Toast.LENGTH_SHORT).show(); refresh();
        }});
        notif.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
        }});
        sms.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.RECEIVE_SMS}, 1);
        }});
        battery.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {}
        }});
        setContentView(root);
        refresh();
    }

    @Override protected void onResume() { super.onResume(); refresh(); }

    private void refresh() {
        if (status == null) return;
        SharedPreferences p = Sync.prefs(this);
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        boolean listening = flat != null && flat.contains(getPackageName());
        boolean active = p.getString("key", "").length() > 0;
        status.setText((active ? "● Activated" : "○ Not activated — enter key") + "\n" + (listening ? "● Notification access ON" : "○ Notification access OFF")
            + "\nSent: " + p.getInt("count", 0) + "\nLast: " + p.getString("last", "—"));
    }
}
