#!/usr/bin/env bash
# Rebuilds public/downloads/white-dragon-pay.apk. Needs: JDK 17, aapt2, r8.jar, apksig.jar (Google maven), android-34 android.jar, a keystore.
set -e
: "${JDK:?}" "${AJ:?}" "${AAPT:?}" "${APKSIG:?}" "${R8:?}" "${KS:?}" "${KSPASS:?}"
export PATH=$JDK/bin:$PATH
cd "$(dirname "$0")"; B=/tmp/apkbuild; rm -rf $B; mkdir -p $B/classes $B/dex $B/tools
$AAPT compile --dir res -o $B/res.zip
$AAPT link -o $B/base.apk -I $AJ --manifest AndroidManifest.xml --min-sdk-version 23 --target-sdk-version 34 $B/res.zip
javac --release 8 -cp $AJ -d $B/classes src/com/whitedragon/pay/*.java
java -cp $R8 com.android.tools.r8.D8 --release --min-api 23 --lib $AJ --output $B/dex $(find $B/classes -name '*.class')
cp $B/base.apk $B/app.apk && (cd $B && zip -j app.apk dex/classes.dex >/dev/null)
python3 align.py $B/app.apk $B/aligned.apk
javac -cp $APKSIG -d $B/tools tools/Sign.java
java -cp $APKSIG:$B/tools Sign $KS $KSPASS $B/aligned.apk ../public/downloads/white-dragon-pay.apk
