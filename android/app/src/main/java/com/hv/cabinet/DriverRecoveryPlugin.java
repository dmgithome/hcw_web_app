package com.hv.cabinet;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.Socket;

/** Reload existing MQTT connections on the 117 terminal only. No device control or card payloads. */
@CapacitorPlugin(name = "DriverRecovery")
public final class DriverRecoveryPlugin extends Plugin {
    private static final String PACKAGE = "com.example.devicetest";
    private static final String ACTION = PACKAGE + ".action.MQTT_CONFIG_CHANGED";
    private static final long COOLDOWN_MS = 125_000L;
    private static final String LOCAL = "172.25.5.117";
    private static final String BROKER = "172.25.5.250";
    private static final int PORT = 1884;

    private boolean onTerminal() throws IOException, PackageManager.NameNotFoundException {
        NetworkInterface net = NetworkInterface.getByInetAddress(InetAddress.getByName(LOCAL));
        if (net == null || !net.isUp() || net.isLoopback()) return false;
        PackageInfo info = getContext().getPackageManager().getPackageInfo(PACKAGE, 0);
        return info.applicationInfo != null && info.applicationInfo.enabled && info.versionCode == 1;
    }

    private void request(String reader) {
        Intent intent = new Intent(ACTION)
            .setPackage(PACKAGE)
            .addFlags(Intent.FLAG_RECEIVER_REGISTERED_ONLY)
            .putExtra("deviceType", reader)
            .putExtra("enableMqtt", true)
            .putExtra("reload", true);
        getContext().sendBroadcast(intent);
    }

    private static void finish(PluginCall call, boolean requested, boolean retry) {
        JSObject response = new JSObject();
        response.put("requested", requested);
        response.put("retry", retry);
        call.resolve(response);
    }

    @PluginMethod
    public void recover(PluginCall call) {
        final boolean nfc = Boolean.TRUE.equals(call.getBoolean("nfc"));
        final boolean rfid = Boolean.TRUE.equals(call.getBoolean("rfid"));
        if (!nfc && !rfid) {
            finish(call, false, false);
            return;
        }
        try {
            if (!onTerminal()) {
                finish(call, false, true);
                return;
            }
            // Do not tear down any connection until the device broker accepts TCP again.
            try (Socket probe = new Socket()) {
                probe.bind(new InetSocketAddress(LOCAL, 0));
                probe.connect(new InetSocketAddress(BROKER, PORT), 1500);
            }
        } catch (IOException unavailable) {
            finish(call, false, true);
            return;
        } catch (PackageManager.NameNotFoundException | SecurityException unsupported) {
            finish(call, false, false);
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            finish(call, false, true);
            return;
        }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed() || !activity.hasWindowFocus()) {
                finish(call, false, true);
                return;
            }
            String url = getBridge().getWebView().getUrl();
            Uri page = Uri.parse(url == null ? "" : url);
            String route = page.getFragment() == null ? page.getPath() : Uri.parse(page.getFragment()).getPath();
            if (!"http".equals(page.getScheme()) || !"localhost".equals(page.getHost())
                    || route == null || !(route.equals("/login") || route.startsWith("/login/"))) {
                finish(call, false, true);
                return;
            }
            SharedPreferences prefs = getContext().getSharedPreferences("driverRecovery", Context.MODE_PRIVATE);
            long now = SystemClock.elapsedRealtime();
            long previous = prefs.getLong("last", -1);
            if (previous >= 0 && now >= previous && now - previous < COOLDOWN_MS) {
                finish(call, false, true);
                return;
            }
            try {
                if (nfc) request("nfc_reader");
                if (rfid) request("xinlian_reader");
                prefs.edit().putLong("last", now).apply();
                finish(call, true, false);
            } catch (SecurityException denied) {
                finish(call, false, false);
            }
        });
    }
}
