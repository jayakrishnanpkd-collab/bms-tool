#!/usr/bin/env python3
"""Run once after `npx cap add android`: adds the Bluetooth permissions to the Android manifest, and gives every
build a higher versionCode than the last so Android installs it as an update over whatever is already on the
phone, instead of refusing it as a conflicting/older package and forcing an uninstall first.
v103: also signs every build with the same fixed key (ci/debug.keystore), written straight into build.gradle. Before,
the fixed key was only set in the workflow file -- but GitHub runs the workflow already in the repo, not the copy inside
the uploaded zip, so builds were signed with a new random key each time and Android forced an uninstall."""
import os, re
p = 'android/app/src/main/AndroidManifest.xml'
s = open(p).read()
if 'BLUETOOTH_SCAN' not in s:
    perm = '''
    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" tools:targetApi="s" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" android:maxSdkVersion="30" />
    <uses-feature android:name="android.hardware.bluetooth_le" android:required="true" />
'''
    if 'xmlns:tools' not in s: s = s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ', 1)
    s = s.replace('</manifest>', perm + '</manifest>')
    open(p, 'w').write(s); print('permissions added')
else:
    print('permissions already done')

# `npx cap add android` always regenerates android/app/build.gradle with versionCode 1, every single build --
# GitHub Actions' own run number (always unique and always increasing) makes a simple, reliable replacement.
run = os.environ.get('GITHUB_RUN_NUMBER', '1')
gp = 'android/app/build.gradle'
g = open(gp).read()
g2 = re.sub(r'versionCode \d+', 'versionCode ' + run, g, count=1)
g2 = re.sub(r'versionName "[^"]*"', 'versionName "1.0.' + run + '"', g2, count=1)
if g2 != g: open(gp, 'w').write(g2); print('versionCode set to', run)
else: print('versionCode already', run, 'or pattern not found')

# v103: fixed signing key, set in build.gradle itself so it works whatever version of the workflow file the repo has.
ks = os.path.abspath('ci/debug.keystore')
g = open(gp).read()
if os.path.exists(ks) and 'FIXED_KEY_V103' not in g:
    block = ("\n    signingConfigs {  // FIXED_KEY_V103\n        debug {\n            storeFile file('" + ks.replace('\\', '/') + "')\n"
             "            storePassword 'android'\n            keyAlias 'androiddebugkey'\n            keyPassword 'android'\n        }\n    }\n")
    g2 = re.sub(r'(\nandroid\s*\{)', lambda m: m.group(1) + block, g, count=1)
    if g2 != g: open(gp, 'w').write(g2); print('fixed signing key set:', ks)
    else: print('android { block not found in build.gradle -- signing key NOT set')
elif not os.path.exists(ks): print('ci/debug.keystore missing -- signing key NOT set')
