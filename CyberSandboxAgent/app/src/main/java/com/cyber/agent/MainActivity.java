package com.cyber.agent;

import android.app.Activity;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.os.Bundle;
import android.util.Log;
import android.widget.TextView;
import java.util.UUID;

public class MainActivity extends Activity {
    
    private static final UUID SERVICE_UUID = UUID.fromString("0000ffe0-0000-1000-8000-00805f9b34fb");
    private static final UUID CHAR_UUID = UUID.fromString("0000ffe1-0000-1000-8000-00805f9b34fb");

    private BluetoothManager bluetoothManager;
    private BluetoothGattServer gattServer;
    private BluetoothLeAdvertiser advertiser;
    private TextView logView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        logView = new TextView(this);
        logView.setText("CyberSandbox Agent\nRequesting permissions...\n");
        logView.setTextSize(18);
        logView.setPadding(32, 32, 32, 32);
        setContentView(logView);

        // Request runtime permissions for Android 12+ (API 31+)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
            requestPermissions(new String[]{
                android.Manifest.permission.BLUETOOTH_ADVERTISE,
                android.Manifest.permission.BLUETOOTH_CONNECT,
                android.Manifest.permission.ACCESS_FINE_LOCATION
            }, 1);
        } else {
            requestPermissions(new String[]{
                android.Manifest.permission.ACCESS_FINE_LOCATION
            }, 1);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        log("Permissions checked. Starting Bluetooth...");
        
        bluetoothManager = (BluetoothManager) getSystemService(BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = bluetoothManager.getAdapter();
        
        if (adapter != null && adapter.isEnabled()) {
            try {
                startGattServer();
                startAdvertising(adapter);
            } catch (SecurityException e) {
                log("Error: SecurityException (Permissions denied).");
            }
        } else {
            log("Error: Bluetooth is not enabled.");
        }
    }

    private void log(final String msg) {
        runOnUiThread(() -> logView.append("\n" + msg));
        Log.d("CyberSandbox", msg);
    }

    private void startGattServer() {
        gattServer = bluetoothManager.openGattServer(this, new BluetoothGattServerCallback() {
            @Override
            public void onConnectionStateChange(BluetoothDevice device, int status, int newState) {
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    log("Connected to " + device.getName());
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    log("Disconnected from " + device.getName());
                }
            }

            @Override
            public void onCharacteristicWriteRequest(BluetoothDevice device, int requestId, 
                                                     BluetoothGattCharacteristic characteristic, 
                                                     boolean preparedWrite, boolean responseNeeded, 
                                                     int offset, byte[] value) {
                super.onCharacteristicWriteRequest(device, requestId, characteristic, preparedWrite, responseNeeded, offset, value);
                
                String receivedMessage = new String(value);
                log("SECURE DATA RECEIVED: " + receivedMessage);
                
                if (responseNeeded) {
                    gattServer.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, value);
                }
            }
        });

        BluetoothGattService service = new BluetoothGattService(SERVICE_UUID, BluetoothGattService.SERVICE_TYPE_PRIMARY);
        BluetoothGattCharacteristic characteristic = new BluetoothGattCharacteristic(
                CHAR_UUID,
                BluetoothGattCharacteristic.PROPERTY_WRITE | BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE,
                BluetoothGattCharacteristic.PERMISSION_WRITE
        );
        service.addCharacteristic(characteristic);
        gattServer.addService(service);
        log("GATT Server started. Service UUID: " + SERVICE_UUID);
    }

    private void startAdvertising(BluetoothAdapter adapter) {
        advertiser = adapter.getBluetoothLeAdvertiser();
        if (advertiser == null) {
            log("Error: BLE Advertising not supported on this device.");
            return;
        }

        AdvertiseSettings settings = new AdvertiseSettings.Builder()
                .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
                .setConnectable(true)
                .build();

        AdvertiseData data = new AdvertiseData.Builder()
                .setIncludeDeviceName(true)
                .addServiceUuid(new android.os.ParcelUuid(SERVICE_UUID))
                .build();

        advertiser.startAdvertising(settings, data, new AdvertiseCallback() {
            @Override
            public void onStartSuccess(AdvertiseSettings settingsInEffect) {
                log("BLE Advertising started successfully.");
            }
            @Override
            public void onStartFailure(int errorCode) {
                log("BLE Advertising failed: " + errorCode);
            }
        });
    }
}
