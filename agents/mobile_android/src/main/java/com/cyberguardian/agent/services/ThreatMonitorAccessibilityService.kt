package com.cyberguardian.agent.services

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class ThreatMonitorAccessibilityService : AccessibilityService() {

    companion object {
        private const val TAG = "CyberGuardian_Monitor"
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        Log.i(TAG, "CyberGuardian Accessibility Service Connected")
        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED or AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS or AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
        }
        this.serviceInfo = info
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        val packageName = event.packageName?.toString() ?: return
        val rootNode = rootInActiveWindow ?: return

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED,
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
                // Monitor messaging apps for malicious SMS (e.g., Whatsapp, Messages)
                if (isMessagingApp(packageName)) {
                    scanForMaliciousLinks(rootNode)
                }
                
                // Monitor browsers to intercept malicious downloads or phishing URLs
                if (isBrowserApp(packageName)) {
                    scanBrowserUrl(rootNode)
                }
            }
        }
    }

    private fun isMessagingApp(packageName: String): Boolean {
        val targets = listOf(
            "com.google.android.apps.messaging",
            "com.whatsapp",
            "org.telegram.messenger"
        )
        return targets.contains(packageName)
    }

    private fun isBrowserApp(packageName: String): Boolean {
        val targets = listOf(
            "com.android.chrome",
            "org.mozilla.firefox",
            "com.opera.browser"
        )
        return targets.contains(packageName)
    }

    private fun scanForMaliciousLinks(node: AccessibilityNodeInfo) {
        if (node.text != null) {
            val text = node.text.toString()
            if (text.contains("http://") || text.contains("https://")) {
                Log.d(TAG, "Link detected in messaging app: $text")
                // TODO: Send link to CyberGuardian backend for ML analysis
                // If malicious, show a warning overlay using WindowManager
            }
        }
        
        for (i in 0 until node.childCount) {
            val child = node.getChild(i)
            if (child != null) {
                scanForMaliciousLinks(child)
                child.recycle()
            }
        }
    }

    private fun scanBrowserUrl(node: AccessibilityNodeInfo) {
        // Typically the URL bar has the viewIdResourceName containing "url_bar"
        if (node.viewIdResourceName?.contains("url_bar", ignoreCase = true) == true) {
            val url = node.text?.toString()
            if (!url.isNullOrEmpty()) {
                Log.d(TAG, "Browser URL visited: $url")
                // TODO: Correlate URL with backend threat feed.
                // If malicious, we can trigger an ACTION_CLICK on the back button or show an overlay block page.
            }
        }

        for (i in 0 until node.childCount) {
            val child = node.getChild(i)
            if (child != null) {
                scanBrowserUrl(child)
                child.recycle()
            }
        }
    }

    override fun onInterrupt() {
        Log.w(TAG, "Accessibility Service Interrupted")
    }
}
