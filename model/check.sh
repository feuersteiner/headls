#!/usr/bin/env bash
set -eu
here=$(cd "$(dirname "$0")" && pwd)
out=$(mktemp -d "${HEADLS_TMP:-${TMPDIR:-/tmp}}/headls-model.XXXXXX")
cd "$out"
echo "Logs in $out"
cp "$here"/Headls.{cfg,tla} .
jar=${TLA_JAR:-$out/tla2tools.jar}
if [ ! -f "$jar" ]; then
 curl -fsSL https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar -o "$jar"
fi
echo "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88  $jar" | shasum -a 256 -c -
tlc() { java -XX:+UseParallelGC -Xmx512m -cp "$jar" tlc2.TLC -workers 1 -config "$1" Headls.tla; }
tlc Headls.cfg > good.log || { cat good.log; exit 1; }
grep -E 'TLC2 Version|No error|states generated|depth' good.log
sed 's/Unsafe = FALSE/Unsafe = TRUE/' Headls.cfg > Bad.cfg
if tlc Bad.cfg > bad.log; then exit 1; fi
grep -E 'Action property .* violated|Temporal properties were violated' bad.log
grep '^State ' bad.log
sed 's/PROPERTY CAS Current/PROPERTY CAS/' Bad.cfg > Race.cfg
if tlc Race.cfg > race.log; then exit 1; fi
grep 'Action property CAS is violated' race.log
grep '^State ' race.log
