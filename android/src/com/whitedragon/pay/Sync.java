package com.whitedragon.pay;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import org.json.JSONObject;

/** Forwards only MFS payment messages. Everything else (OTPs, personal SMS) never leaves the phone. */
public class Sync {
    public static final String DEFAULT_URL = "https://bengal-payment-bridge.lovable.app";

    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences("wdp", Context.MODE_PRIVATE); }

    /** Returns provider label for a sender/title, or null when it is not an MFS sender. */
    public static String provider(String sender) {
        if (sender == null) return null;
        String s = sender.toLowerCase(Locale.ROOT).replace(" ", "");
        if (s.contains("bkash")) return "bKash";
        if (s.contains("nagad") || s.contains("16167")) return "NAGAD";
        if (s.contains("16216") || s.contains("rocket") || s.contains("dbbl")) return "16216";
        return null;
    }

    public static boolean looksLikeOtp(String body) {
        String b = body.toLowerCase(Locale.ROOT);
        return b.contains("otp") || b.contains("verification code") || b.contains("pin ") || b.contains("one time");
    }

    /** Checks the activation key with the server. Stores the result; safe to call off the UI thread only. */
    public static int pingNow(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String key = p.getString("key", "");
        String base = p.getString("url", DEFAULT_URL);
        if (key.length() == 0) return 0;
        int status = -1; String name = "";
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(base.replaceAll("/+$", "") + "/api/v1/device/ping").openConnection();
            c.setRequestMethod("POST"); c.setConnectTimeout(15000); c.setReadTimeout(15000); c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json");
            c.setRequestProperty("Authorization", "Bearer " + key);
            OutputStream o = c.getOutputStream(); o.write("{}".getBytes("UTF-8")); o.close();
            status = c.getResponseCode();
            if (status == 200) {
                java.io.InputStream in = c.getInputStream(); java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[1024]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); in.close();
                name = new JSONObject(b.toString("UTF-8")).optString("device_name", "");
            }
            c.disconnect();
        } catch (Exception e) { status = -1; }
        p.edit().putInt("ping_status", status).putLong("ping_at", System.currentTimeMillis())
            .putString("device_name", status == 200 ? name : p.getString("device_name", "")).apply();
        return status;
    }

    public static void addLog(SharedPreferences p, String line) {
        String old = p.getString("log", "");
        String all = line + (old.length() > 0 ? "\n" + old : "");
        String[] parts = all.split("\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(parts.length, 8); i++) { if (i > 0) sb.append("\n"); sb.append(parts[i]); }
        p.edit().putString("log", sb.toString()).apply();
    }

    public static void send(final Context ctx, final String sender, final String body, final long ts) {
        final String prov = provider(sender);
        if (prov == null || body == null || body.length() == 0 || looksLikeOtp(body)) return;
        final SharedPreferences p = prefs(ctx);
        final String key = p.getString("key", "");
        final String base = p.getString("url", DEFAULT_URL);
        if (key.length() == 0) return;
        new Thread(new Runnable() { public void run() {
            int status = -1;
            try {
                JSONObject j = new JSONObject();
                j.put("sender", prov);
                j.put("body", body.length() > 1000 ? body.substring(0, 1000) : body);
                j.put("timestamp", ts);
                HttpURLConnection c = (HttpURLConnection) new URL(base.replaceAll("/+$", "") + "/api/v1/device/sync-sms").openConnection();
                c.setRequestMethod("POST");
                c.setConnectTimeout(15000); c.setReadTimeout(15000);
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "application/json");
                c.setRequestProperty("Authorization", "Bearer " + key);
                OutputStream o = c.getOutputStream(); o.write(j.toString().getBytes("UTF-8")); o.close();
                status = c.getResponseCode();
                c.disconnect();
            } catch (Exception e) { status = -1; }
            String t = new java.text.SimpleDateFormat("dd MMM, hh:mm a", Locale.US).format(new java.util.Date());
            p.edit().putInt("count", p.getInt("count", 0) + (status == 200 ? 1 : 0)).apply();
            if (status == 200) p.edit().putInt("ping_status", 200).putLong("ping_at", System.currentTimeMillis()).apply();
            addLog(p, (status == 200 ? "✓ " : "✕ ") + prov + " — " + (status == 200 ? "সার্ভারে পাঠানো হয়েছে" : ("পাঠানো যায়নি (" + status + ")")) + " · " + t);
        }}).start();
    }
}
