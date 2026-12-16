package com.hv.cabinet;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DriverRecoveryPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
