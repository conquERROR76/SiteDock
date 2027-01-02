package com.sitedock.app

import android.app.Activity
import androidx.activity.result.ActivityResult
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.util.Base64
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class LaunchArgs {
    var url: String = ""
    var packageName: String = ""
}

@InvokeArg
class PinShortcutArgs {
    var id: String = ""
    var name: String = ""
    var url: String = ""
    var packageName: String = ""
    var iconBase64: String? = null
}

@InvokeArg
class SaveTextFileArgs {
    var fileName: String = ""
    var content: String = ""
}

@TauriPlugin
class SiteDockPlugin(private val activity: Activity) : Plugin(activity) {

    companion object {
        @Volatile
        var pendingSharedUrl: String? = null
    }

    /** Tells the UI whether this is the Google Play build (different application id). */
    @Command
    fun getDistribution(invoke: Invoke) {
        val ret = JSObject()
        ret.put("playStore", activity.packageName == "com.bykyo.sitedock")
        invoke.resolve(ret)
    }

    /** WebView cannot save blob downloads, so the backup is written through the system file picker. */
    @Command
    fun saveTextFile(invoke: Invoke) {
        try {
            val args = invoke.parseArgs(SaveTextFileArgs::class.java)
            val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "application/json"
                putExtra(Intent.EXTRA_TITLE, args.fileName)
            }
            startActivityForResult(invoke, intent, "saveTextFileResult")
        } catch (e: Exception) {
            invoke.reject("Dosya kaydedilemedi: ${e.message}")
        }
    }

    @ActivityCallback
    fun saveTextFileResult(invoke: Invoke, result: ActivityResult) {
        val ret = JSObject()
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            ret.put("saved", false)
            invoke.resolve(ret)
            return
        }
        try {
            val args = invoke.parseArgs(SaveTextFileArgs::class.java)
            val stream = activity.contentResolver.openOutputStream(uri, "wt")
                ?: throw IllegalStateException("openOutputStream returned null")
            stream.use { it.write(args.content.toByteArray(Charsets.UTF_8)) }
            ret.put("saved", true)
            invoke.resolve(ret)
        } catch (e: Exception) {
            invoke.reject("Dosya kaydedilemedi: ${e.message}")
        }
    }

    @Command
    fun takeSharedUrl(invoke: Invoke) {
        val url = pendingSharedUrl
        pendingSharedUrl = null
        val ret = JSObject()
        if (url != null) {
            ret.put("url", url)
        } else {
            ret.put("url", org.json.JSONObject.NULL)
        }
        invoke.resolve(ret)
    }

    @Command
    fun listBrowsers(invoke: Invoke) {
        try {
            val pm = activity.packageManager
            val probeIntent = Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
            }

            val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(
                    probeIntent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                pm.queryIntentActivities(probeIntent, PackageManager.MATCH_ALL)
            }

            val seen = HashSet<String>()
            val arr = JSArray()
            for (info in resolved) {
                val pkg = info.activityInfo?.packageName ?: continue
                if (pkg == activity.packageName || !seen.add(pkg)) continue
                val label = info.loadLabel(pm)?.toString()?.takeIf { it.isNotBlank() } ?: pkg
                val item = JSObject()
                item.put("packageName", pkg)
                item.put("name", label)
                arr.put(item)
            }

            val ret = JSObject()
            ret.put("browsers", arr)
            invoke.resolve(ret)
        } catch (e: Exception) {
            invoke.reject("Tarayıcı listesi alınamadı: ${e.message}")
        }
    }

    @Command
    fun launchUrl(invoke: Invoke) {
        try {
            val args = invoke.parseArgs(LaunchArgs::class.java)
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(args.url)).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (args.packageName.isNotBlank()) {
                    setPackage(args.packageName)
                }
            }
            activity.startActivity(intent)
            invoke.resolve(JSObject())
        } catch (e: Exception) {
            invoke.reject("Tarayıcı açılamadı: ${e.message}")
        }
    }

    @Command
    fun pinShortcut(invoke: Invoke) {
        try {
            val args = invoke.parseArgs(PinShortcutArgs::class.java)
            if (!ShortcutManagerCompat.isRequestPinShortcutSupported(activity)) {
                val ret = JSObject()
                ret.put("pinned", false)
                invoke.resolve(ret)
                return
            }

            val launchIntent = Intent(Intent.ACTION_VIEW, Uri.parse(args.url)).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (args.packageName.isNotBlank()) {
                    setPackage(args.packageName)
                }
            }

            val builder = ShortcutInfoCompat.Builder(activity, "sitedock-${args.id}")
                .setShortLabel(args.name)
                .setLongLabel(args.name)
                .setIntent(launchIntent)

            val b64 = args.iconBase64
            if (!b64.isNullOrBlank()) {
                val bytes = Base64.decode(b64, Base64.DEFAULT)
                val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                if (bitmap != null) {
                    builder.setIcon(IconCompat.createWithBitmap(bitmap))
                }
            }

            val pinned = ShortcutManagerCompat.requestPinShortcut(activity, builder.build(), null)
            val ret = JSObject()
            ret.put("pinned", pinned)
            invoke.resolve(ret)
        } catch (e: Exception) {
            invoke.reject("Kısayol sabitlenemedi: ${e.message}")
        }
    }
}
