package com.cyberguardian.agent.receivers

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class SecurityDeviceAdminReceiver : DeviceAdminReceiver() {
    companion object {
        private const val TAG = "CyberGuardian_Admin"
    }

    override fun onEnabled(context: Context, intent: Intent) {
        super.onEnabled(context, intent)
        Log.i(TAG, "Device Admin Enabled. CyberGuardian can now enforce security policies.")
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        Log.w(TAG, "Device Admin Disabled. Security policies removed.")
    }

    fun lockDevice(context: Context) {
        val devicePolicyManager = getManager(context)
        val componentName = getWho(context)
        if (devicePolicyManager.isAdminActive(componentName)) {
            Log.w(TAG, "Ransomware activity detected by backend. Locking device immediately.")
            devicePolicyManager.lockNow()
        }
    }
}
