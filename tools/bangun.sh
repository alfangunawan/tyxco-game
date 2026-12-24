#!/bin/bash
# Membangun DLL C++. Pakai: tools/bangun.sh [template_debug|template_release]
cd "$(dirname "$0")/../native" || exit 1
export PATH="$PWD/../.tools/w64devkit/bin:$PATH"
nice -n 5 ../.tools/py/Scripts/scons -Q platform=windows use_mingw=yes api_version=4.8 target="${1:-template_debug}" -j14 -k
