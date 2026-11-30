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
            p.edit().putString("last", prov + " → " + (status == 200 ? "sent" : ("error " + status)) + " @ " + new java.util.Date().toString())
                .putInt("count", p.getInt("count", 0) + (status == 200 ? 1 : 0)).apply();
        }}).start();
    }
}
