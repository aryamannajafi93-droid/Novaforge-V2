
import fs from 'node:fs';
import path from 'node:path';

const android = 'android/app/src/main';
const manifestPath = path.join(android, 'AndroidManifest.xml');

if (!fs.existsSync(manifestPath)) {
  throw new Error(`Android manifest not found: ${manifestPath}`);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

// 1. Add notification permission safely.
if (!xml.includes('android.permission.POST_NOTIFICATIONS')) {
  const manifestTag = xml.match(/<manifest\b[^>]*>/);

  if (!manifestTag) {
    throw new Error('Could not find opening manifest tag.');
  }

  xml = xml.replace(
    manifestTag[0],
    `${manifestTag[0]}\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`
  );
}

// 2. Find the application tag.
const appTag = xml.match(/<application\b[^>]*>/);

if (!appTag) {
  throw new Error('Could not find Android application tag.');
}

let appAttrs = appTag[0];

// 3. Set launcher icons.
if (/\bandroid:icon="/.test(appAttrs)) {
  appAttrs = appAttrs.replace(
    /android:icon="[^"]*"/,
    'android:icon="@mipmap/ic_launcher"'
  );
} else {
  appAttrs = appAttrs.replace(
    '<application',
    '<application android:icon="@mipmap/ic_launcher"'
  );
}

if (/\bandroid:roundIcon="/.test(appAttrs)) {
  appAttrs = appAttrs.replace(
    /android:roundIcon="[^"]*"/,
    'android:roundIcon="@mipmap/ic_launcher"'
  );
} else {
  appAttrs = appAttrs.replace(
    />$/,
    ' android:roundIcon="@mipmap/ic_launcher">'
  );
}

xml = xml.replace(appTag[0], appAttrs);

// 4. Register the XP and Rank widget.
if (!xml.includes('NovaforgeRankWidgetProvider')) {
  const receiver = `
        <receiver
            android:name=".NovaforgeRankWidgetProvider"
            android:exported="true"
            android:label="Novaforge XP &amp; Rank">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/novaforge_rank_widget_info" />
        </receiver>
`;

  if (!xml.includes('</application>')) {
    throw new Error('Could not find closing application tag.');
  }

  xml = xml.replace('</application>', `${receiver}\n    </application>`);
}

fs.writeFileSync(manifestPath, xml);

// 5. Copy Android icon resources.
// IMPORTANT: Ignore placeholder.txt and all unsupported files.
const iconSource = path.join('android-icon-res', 'res');

if (!fs.existsSync(iconSource)) {
  throw new Error(`Novaforge icon resources not found: ${iconSource}`);
}

function copyTree(source, target) {
  fs.mkdirSync(target, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);

    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (/\.(xml|png|webp|jpg|jpeg)$/i.test(entry.name)) {
      fs.copyFileSync(from, to);
    }
  }
}

copyTree(iconSource, path.join(android, 'res'));

// 6. Find MainActivity.java.
const javaRoot = path.join(android, 'java');
const mainActivity = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name === 'MainActivity.java') {
      mainActivity.push(full);
    }
  }
}

walk(javaRoot);

if (mainActivity.length !== 1) {
  throw new Error(
    `Expected one MainActivity.java, found ${mainActivity.length}`
  );
}

const activityPath = mainActivity[0];
let activity = fs.readFileSync(activityPath, 'utf8');

if (!activity.includes('NovaforgeWidgetPlugin.class')) {
  const classPattern =
    /(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)/;

  if (!classPattern.test(activity)) {
    throw new Error('Could not find MainActivity class declaration.');
  }

  activity = activity.replace(
    classPattern,
    `$1
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(NovaforgeWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }`
  );

  fs.writeFileSync(activityPath, activity);
}

const packageLine = activity.match(/^package\s+([\w.]+);/m)?.[1];

if (!packageLine) {
  throw new Error('Could not determine Android package from MainActivity.java');
}

const javaDir = path.dirname(activityPath);

// 7. Create the native Capacitor plugin.
const pluginCode = `package ${packageLine};

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NovaforgeWidget")
public class NovaforgeWidgetPlugin extends Plugin {

    @PluginMethod
    public void updateRank(PluginCall call) {
        String rank = call.getString("rank", "Rookie");
        String icon = call.getString("icon", "✦");
        int xp = call.getInt("xp", 0);
        int progress = call.getInt("progress", 0);
        String next = call.getString("next", "Highest rank");

        Context context = getContext();

        SharedPreferences prefs = context.getSharedPreferences(
            "novaforge_widget",
            Context.MODE_PRIVATE
        );

        prefs.edit()
            .putString("rank", rank)
            .putString("icon", icon)
            .putInt("xp", xp)
            .putInt("progress", progress)
            .putString("next", next)
            .apply();

        AppWidgetManager manager =
            AppWidgetManager.getInstance(context);

        ComponentName component = new ComponentName(
            context,
            NovaforgeRankWidgetProvider.class
        );

        int[] ids = manager.getAppWidgetIds(component);

        for (int id : ids) {
            NovaforgeRankWidgetProvider.update(context, manager, id);
        }

        call.resolve();
    }
}
`;

fs.writeFileSync(
  path.join(javaDir, 'NovaforgeWidgetPlugin.java'),
  pluginCode
);

// 8. Create the native Android widget provider.
const providerCode = `package ${packageLine};

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class NovaforgeRankWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(
        Context context,
        AppWidgetManager manager,
        int[] ids
    ) {
        for (int id : ids) {
            update(context, manager, id);
        }
    }

    static void update(
        Context context,
        AppWidgetManager manager,
        int id
    ) {
        SharedPreferences prefs = context.getSharedPreferences(
            "novaforge_widget",
            Context.MODE_PRIVATE
        );

        RemoteViews views = new RemoteViews(
            context.getPackageName(),
            R.layout.novaforge_rank_widget
        );

        int progress = prefs.getInt("progress", 0);

        views.setTextViewText(
            R.id.rank_icon,
            prefs.getString("icon", "✦")
        );

        views.setTextViewText(
            R.id.rank_name,
            prefs.getString("rank", "Rookie")
        );

        views.setTextViewText(
            R.id.rank_xp,
            prefs.getInt("xp", 0) + " XP"
        );

        views.setProgressBar(
            R.id.rank_progress,
            100,
            progress,
            false
        );

        views.setTextViewText(
            R.id.rank_next,
            progress + "% · " + prefs.getString("next", "Next rank")
        );

        Intent launch = context.getPackageManager()
            .getLaunchIntentForPackage(context.getPackageName());

        if (launch != null) {
            PendingIntent pending = PendingIntent.getActivity(
                context,
                0,
                launch,
                PendingIntent.FLAG_UPDATE_CURRENT |
                PendingIntent.FLAG_IMMUTABLE
            );

            views.setOnClickPendingIntent(
                R.id.widget_root,
                pending
            );
        }

        manager.updateAppWidget(id, views);
    }
}
`;

fs.writeFileSync(
  path.join(javaDir, 'NovaforgeRankWidgetProvider.java'),
  providerCode
);

// 9. Create the widget layout.
const res = path.join(android, 'res');

fs.mkdirSync(path.join(res, 'layout'), { recursive: true });
fs.mkdirSync(path.join(res, 'xml'), { recursive: true });

const layoutXml = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout
    xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="16dp"
    android:background="#171C24">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">

        <TextView
            android:id="@+id/rank_icon"
            android:layout_width="48dp"
            android:layout_height="48dp"
            android:gravity="center"
            android:text="✦"
            android:textColor="#A3E635"
            android:textSize="30sp" />

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical"
            android:paddingStart="10dp">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="NOVAFORGE RANK"
                android:textColor="#9AA3AF"
                android:textSize="10sp" />

            <TextView
                android:id="@+id/rank_name"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Rookie"
                android:textColor="#FFFFFF"
                android:textStyle="bold"
                android:textSize="20sp" />
        </LinearLayout>

        <TextView
            android:id="@+id/rank_xp"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="0 XP"
            android:textColor="#A3E635"
            android:textStyle="bold"
            android:textSize="14sp" />
    </LinearLayout>

    <ProgressBar
        android:id="@+id/rank_progress"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent"
        android:layout_height="8dp"
        android:layout_marginTop="14dp"
        android:max="100"
        android:progress="0"
        android:progressTint="#A3E635"
        android:progressBackgroundTint="#343B46" />

    <TextView
        android:id="@+id/rank_next"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="7dp"
        android:text="0% · Beginner"
        android:textColor="#B8C0CB"
        android:textSize="11sp" />

</LinearLayout>
`;

fs.writeFileSync(
  path.join(res, 'layout', 'novaforge_rank_widget.xml'),
  layoutXml
);

// 10. Create widget configuration.
const widgetInfoXml = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider
    xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:updatePeriodMillis="0"
    android:initialLayout="@layout/novaforge_rank_widget"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`;

fs.writeFileSync(
  path.join(res, 'xml', 'novaforge_rank_widget_info.xml'),
  widgetInfoXml
);

console.log('Novaforge Android rank widget and launcher icon installed.');
