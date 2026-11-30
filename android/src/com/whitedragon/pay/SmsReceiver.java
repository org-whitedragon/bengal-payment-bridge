package com.whitedragon.pay;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.provider.Telephony;
import android.telephony.SmsMessage;

public class SmsReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent intent) {
        SmsMessage[] msgs = Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if (msgs == null || msgs.length == 0) return;
        StringBuilder b = new StringBuilder();
        for (SmsMessage m : msgs) b.append(m.getMessageBody());
        Sync.send(ctx, msgs[0].getOriginatingAddress(), b.toString(), msgs[0].getTimestampMillis());
    }
}
