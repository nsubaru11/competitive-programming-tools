# 同梱しているソフトウェアの一覧

Bun 1.5.0 の実行ファイルに入っている、第三者のソフトウェアと移植元です。「原文」は [LICENSES.txt](LICENSES.txt) の番号です。

## Bun

| 名前 | バージョン | ライセンス | 原文 |
|---|---|---|---|
| [Bun](https://github.com/oven-sh/bun/tree/bun-v1.5.0) | 1.5.0 | MIT | 1 |
| [uSockets（Bun の改変版）](https://github.com/oven-sh/bun/tree/bun-v1.5.0/packages/bun-usockets) | 1.5.0 | Apache-2.0 | 2 |
| [uWebSockets（Bun の改変版）](https://github.com/oven-sh/bun/tree/bun-v1.5.0/packages/bun-uws) | 1.5.0 | Apache-2.0 | 2 |
| [clap（Bun の改変版）](https://github.com/oven-sh/bun/tree/bun-v1.5.0/src/clap) | 1.5.0 | MIT | 3 |

## C、C++

| 名前 | バージョン | ライセンス | 原文 |
|---|---|---|---|
| [JavaScriptCore](https://github.com/oven-sh/WebKit/tree/98ba5155977261a0fdb17431816ab17b7fff031b) | 98ba51559772 | LGPL-2.0-or-later、BSD-2-Clause | 4 |
| [WebCore](https://github.com/oven-sh/WebKit/tree/98ba5155977261a0fdb17431816ab17b7fff031b) | 98ba51559772 | LGPL-2.0-or-later、LGPL-2.1-or-later、BSD-2-Clause | 5、6、7 |
| [WTF と JavaScriptCore に入っている部品](https://github.com/oven-sh/WebKit/tree/98ba5155977261a0fdb17431816ab17b7fff031b) | 98ba51559772 | Apache-2.0 WITH LLVM-exception、MIT、BSD-3-Clause ほか | 8、9、10、11、12、13、14、15、16、17、18 |
| [ICU](https://github.com/unicode-org/icu/tree/release-79.1) | 79.1 | Unicode-3.0 ほか | 19 |
| [Node.js](https://github.com/nodejs/node/tree/v26.12.1) | 26.12.1 | MIT ほか | 20 |
| [SQLite](https://www.sqlite.org/copyright.html) | 3.54.1 | パブリックドメイン | 21 |
| [boringssl](https://github.com/oven-sh/boringssl/tree/3b0ec9f1c48faf732ff266a876053a503da3cb2d) | 3b0ec9f1c48f | Apache-2.0 ほか | 22 |
| [highway](https://github.com/google/highway/tree/2607d3b5b0113992fe84d3848859eae13b3b52c1) | 2607d3b5b011 | BSD-3-Clause または Apache-2.0 | 23 |
| [lolhtml](https://github.com/oven-sh/lol-html/tree/725ce499aa9b71e38b7a2d0a9fbb6d7294a4079e) | 725ce499aa9b | BSD-3-Clause | 24 |
| [lsqpack](https://github.com/litespeedtech/ls-qpack/tree/91567706c41c0d97ab8dc576873ecd472d7869fa) | 91567706c41c | MIT | 25 |
| [lsquic](https://github.com/litespeedtech/lsquic/tree/f52c00172e04f9b889ab9e28d21e5d1805133cfb) | f52c00172e04 | MIT、BSD-3-Clause | 26、27 |
| [rust-argon2](https://github.com/sru-systems/rust-argon2/tree/ed81866f163f0c7026aa6fd8388adf37242eb32a) | ed81866f163f | MIT または Apache-2.0 | 28 |
| [tinycc](https://github.com/oven-sh/tinycc/tree/05f0fafaa3be31e31d7b4b5c17dc60f62c991171) | 05f0fafaa3be | LGPL-2.1 | 29 |
| [libstdc++、libgcc](https://github.com/gcc-mirror/gcc/tree/releases/gcc-13.3.0) |  | GPL-3.0-or-later WITH GCC-exception-3.1 | 30、31 |
| [glibc（Linux の起動プログラム）](https://launchpad.net/ubuntu/noble/+source/glibc) | 2.39 | LGPL-2.1-or-later ほか | 6、32 |

## Rust

| 名前 | バージョン | ライセンス | 原文 |
|---|---|---|---|
| [bcrypt](https://crates.io/crates/bcrypt/0.19.0) | 0.19.0 | MIT | 33 |
| [base64](https://crates.io/crates/base64/0.22.1) | 0.22.1 | MIT OR Apache-2.0 | 34 |
| [blowfish](https://crates.io/crates/blowfish/0.9.1) | 0.9.1 | MIT OR Apache-2.0 | 35 |
| [byteorder](https://crates.io/crates/byteorder/1.5.0) | 1.5.0 | Unlicense OR MIT | 36 |
| [cipher](https://crates.io/crates/cipher/0.4.4) | 0.4.4 | MIT OR Apache-2.0 | 37 |
| [crypto-common](https://crates.io/crates/crypto-common/0.1.7) | 0.1.7 | MIT OR Apache-2.0 | 38 |
| [generic-array](https://crates.io/crates/generic-array/0.14.7) | 0.14.7 | MIT | 39 |
| [typenum](https://crates.io/crates/typenum/1.20.0) | 1.20.0 | MIT OR Apache-2.0 | 40 |
| [inout](https://crates.io/crates/inout/0.1.4) | 0.1.4 | MIT OR Apache-2.0 | 41 |
| [getrandom](https://crates.io/crates/getrandom/0.4.2) | 0.4.2 | MIT OR Apache-2.0 | 42 |
| [cfg-if](https://crates.io/crates/cfg-if/1.0.4) | 1.0.4 | MIT OR Apache-2.0 | 43 |
| [libc](https://crates.io/crates/libc/0.2.186) | 0.2.186 | MIT OR Apache-2.0 | 44 |
| [subtle](https://crates.io/crates/subtle/2.6.1) | 2.6.1 | BSD-3-Clause | 45 |
| [zeroize](https://crates.io/crates/zeroize/1.8.2) | 1.8.2 | Apache-2.0 OR MIT | 46 |
| [bitflags](https://crates.io/crates/bitflags/2.11.1) | 2.11.1 | MIT OR Apache-2.0 | 47 |
| [blake2](https://crates.io/crates/blake2/0.10.6) | 0.10.6 | MIT OR Apache-2.0 | 48 |
| [digest](https://crates.io/crates/digest/0.10.7) | 0.10.7 | MIT OR Apache-2.0 | 49 |
| [block-buffer](https://crates.io/crates/block-buffer/0.10.4) | 0.10.4 | MIT OR Apache-2.0 | 50 |
| [bstr](https://crates.io/crates/bstr/1.12.1) | 1.12.1 | MIT OR Apache-2.0 | 51 |
| [memchr](https://crates.io/crates/memchr/2.8.0) | 2.8.0 | Unlicense OR MIT | 36 |
| [rustc-hash](https://crates.io/crates/rustc-hash/2.1.2) | 2.1.2 | Apache-2.0 OR MIT | 52 |
| [const_format](https://crates.io/crates/const_format/0.2.36) | 0.2.36 | Zlib | 53 |
| [konst](https://crates.io/crates/konst/0.2.20) | 0.2.20 | Zlib | 54 |
| [konst_macro_rules](https://crates.io/crates/konst_macro_rules/0.2.19) | 0.2.19 | Zlib | 54 |
| [itoa](https://crates.io/crates/itoa/1.0.18) | 1.0.18 | MIT OR Apache-2.0 | 52 |
| [strum](https://crates.io/crates/strum/0.26.3) | 0.26.3 | MIT | 55 |
| [thiserror](https://crates.io/crates/thiserror/2.0.18) | 2.0.18 | MIT OR Apache-2.0 | 52 |
| [allocator-api2](https://crates.io/crates/allocator-api2/0.2.21) | 0.2.21 | MIT OR Apache-2.0 | 52 |
| [hashbrown](https://crates.io/crates/hashbrown/0.15.5) | 0.15.5 | MIT OR Apache-2.0 | 56 |
| [scopeguard](https://crates.io/crates/scopeguard/1.2.0) | 1.2.0 | MIT OR Apache-2.0 | 57 |
| [smallvec](https://crates.io/crates/smallvec/1.15.1) | 1.15.1 | MIT OR Apache-2.0 | 58 |
| [enum-map](https://crates.io/crates/enum-map/2.7.3) | 2.7.3 | MIT OR Apache-2.0 | 2 |
| [enumset](https://crates.io/crates/enumset/1.1.10) | 1.1.10 | MIT/Apache-2.0 | 59 |
| [cssparser](https://crates.io/crates/cssparser/0.36.0) | 0.36.0 | MPL-2.0 | 60 |
| [dtoa-short](https://crates.io/crates/dtoa-short/0.3.5) | 0.3.5 | MPL-2.0 | 60 |
| [dtoa](https://crates.io/crates/dtoa/1.0.11) | 1.0.11 | MIT OR Apache-2.0 | 52 |
| [phf](https://crates.io/crates/phf/0.13.1) | 0.13.1 | MIT | 61 |
| [phf_shared](https://crates.io/crates/phf_shared/0.13.1) | 0.13.1 | MIT | 61 |
| [siphasher](https://crates.io/crates/siphasher/1.0.3) | 1.0.3 | MIT/Apache-2.0 | 62 |
| [encoding_rs](https://crates.io/crates/encoding_rs/0.8.35) | 0.8.35 | (Apache-2.0 OR MIT) AND BSD-3-Clause | 63、2、64、65 |
| [foldhash](https://crates.io/crates/foldhash/0.2.0) | 0.2.0 | Zlib | 66 |
| [hashbrown](https://crates.io/crates/hashbrown/0.16.1) | 0.16.1 | MIT OR Apache-2.0 | 56 |
| [equivalent](https://crates.io/crates/equivalent/1.0.2) | 1.0.2 | Apache-2.0 OR MIT | 67 |
| [mime](https://crates.io/crates/mime/0.3.17) | 0.3.17 | MIT OR Apache-2.0 | 68 |
| [precomputed-hash](https://crates.io/crates/precomputed-hash/0.1.1) | 0.1.1 | MIT | 69 |
| [selectors](https://crates.io/crates/selectors/0.33.0) | 0.33.0 | MPL-2.0 | 60 |
| [derive_more](https://crates.io/crates/derive_more/2.1.1) | 2.1.1 | MIT | 70 |
| [log](https://crates.io/crates/log/0.4.29) | 0.4.29 | MIT OR Apache-2.0 | 47 |
| [new_debug_unreachable](https://crates.io/crates/new_debug_unreachable/1.0.6) | 1.0.6 | MIT | 71 |
| [servo_arc](https://crates.io/crates/servo_arc/0.4.3) | 0.4.3 | MIT OR Apache-2.0 | 52 |
| [stable_deref_trait](https://crates.io/crates/stable_deref_trait/1.2.1) | 1.2.1 | MIT OR Apache-2.0 | 72 |
| [blake2b_simd](https://crates.io/crates/blake2b_simd/1.0.4) | 1.0.4 | MIT | 73 |
| [arrayref](https://crates.io/crates/arrayref/0.3.9) | 0.3.9 | BSD-2-Clause | 74 |
| [arrayvec](https://crates.io/crates/arrayvec/0.7.6) | 0.7.6 | MIT OR Apache-2.0 | 75 |
| [constant_time_eq](https://crates.io/crates/constant_time_eq/0.4.2) | 0.4.2 | CC0-1.0 OR MIT-0 OR Apache-2.0 | 76 |
| [crossbeam-utils](https://crates.io/crates/crossbeam-utils/0.8.21) | 0.8.21 | MIT OR Apache-2.0 | 77 |
| [sha3](https://crates.io/crates/sha3/0.10.9) | 0.10.9 | MIT OR Apache-2.0 | 78 |
| [keccak](https://crates.io/crates/keccak/0.1.6) | 0.1.6 | Apache-2.0 OR MIT | 79 |
| [Rust の標準ライブラリ](https://github.com/rust-lang/rust/tree/5f4effd579500175af844241eb179e756190f1e7) | 5f4effd57950 | MIT または Apache-2.0 | 80、81 |
| [addr2line](https://crates.io/crates/addr2line/0.27.1) | 0.27.1 | MIT OR Apache-2.0 | 82 |
| [adler2](https://crates.io/crates/adler2/2.0.1) | 2.0.1 | MIT OR Apache-2.0 | 52 |
| [gimli](https://crates.io/crates/gimli/0.34.0) | 0.34.0 | MIT OR Apache-2.0 | 83 |
| [hashbrown](https://crates.io/crates/hashbrown/0.17.1) | 0.17.1 | MIT OR Apache-2.0 | 56 |
| [libc](https://crates.io/crates/libc/0.2.191) | 0.2.191 | MIT OR Apache-2.0 | 44 |
| [memchr](https://crates.io/crates/memchr/2.8.3) | 2.8.3 | MIT OR Apache-2.0 | 36 |
| [miniz_oxide](https://crates.io/crates/miniz_oxide/0.9.1) | 0.9.1 | MIT OR Apache-2.0 | 84 |
| [object](https://crates.io/crates/object/0.39.1) | 0.39.1 | MIT OR Apache-2.0 | 85 |
| [rustc-demangle](https://crates.io/crates/rustc-demangle/0.1.28) | 0.1.28 | MIT OR Apache-2.0 | 43 |

## JavaScript

| 名前 | バージョン | ライセンス | 原文 |
|---|---|---|---|
| [abort-controller](https://www.npmjs.com/package/abort-controller) | 3.0.0 | MIT | 86 |
| [asn1.js](https://www.npmjs.com/package/asn1.js) | 4.10.1 | MIT | 87 |
| [assert](https://www.npmjs.com/package/assert) | 2.1.0 | MIT | 88 |
| [available-typed-arrays](https://www.npmjs.com/package/available-typed-arrays) | 1.0.7 | MIT | 89 |
| [base64-js](https://www.npmjs.com/package/base64-js) | 1.5.1 | MIT | 90 |
| [bn.js](https://www.npmjs.com/package/bn.js) | 5.2.2 | MIT | 91 |
| [brorand](https://www.npmjs.com/package/brorand) | 1.1.0 | MIT | 92 |
| [browserify-aes](https://www.npmjs.com/package/browserify-aes) | 1.2.0 | MIT | 93 |
| [browserify-cipher](https://www.npmjs.com/package/browserify-cipher) | 1.0.1 | MIT | 94 |
| [browserify-des](https://www.npmjs.com/package/browserify-des) | 1.0.2 | MIT | 95 |
| [browserify-rsa](https://www.npmjs.com/package/browserify-rsa) | 4.1.1 | MIT | 96 |
| [browserify-sign](https://www.npmjs.com/package/browserify-sign) | 4.2.5 | ISC | 97 |
| [browserify-zlib](https://www.npmjs.com/package/browserify-zlib) | 0.2.0 | MIT | 98 |
| [buffer](https://www.npmjs.com/package/buffer) | 5.0.5 | MIT | 99 |
| [buffer-xor](https://www.npmjs.com/package/buffer-xor) | 1.0.3 | MIT | 100 |
| [builtin-status-codes](https://www.npmjs.com/package/builtin-status-codes) | 3.0.0 | MIT | 101 |
| [call-bind](https://www.npmjs.com/package/call-bind) | 1.0.8 | MIT | 102 |
| [call-bind-apply-helpers](https://www.npmjs.com/package/call-bind-apply-helpers) | 1.0.2 | MIT | 103 |
| [call-bound](https://www.npmjs.com/package/call-bound) | 1.0.4 | MIT | 103 |
| [cipher-base](https://www.npmjs.com/package/cipher-base) | 1.0.7 | MIT | 104 |
| [core-util-is](https://www.npmjs.com/package/core-util-is) | 1.0.3 | MIT | 105 |
| [create-ecdh](https://www.npmjs.com/package/create-ecdh) | 4.0.4 | MIT | 106 |
| [create-hash](https://www.npmjs.com/package/create-hash) | 1.2.0 | MIT | 104 |
| [create-hmac](https://www.npmjs.com/package/create-hmac) | 1.1.7 | MIT | 104 |
| [crypto-browserify](https://www.npmjs.com/package/crypto-browserify) | 3.12.1 | MIT | 107 |
| [define-data-property](https://www.npmjs.com/package/define-data-property) | 1.1.4 | MIT | 108 |
| [define-properties](https://www.npmjs.com/package/define-properties) | 1.2.1 | MIT | 109 |
| [des.js](https://www.npmjs.com/package/des.js) | 1.1.0 | MIT | 110 |
| [diffie-hellman](https://www.npmjs.com/package/diffie-hellman) | 5.0.3 | MIT | 111 |
| [domain-browser](https://www.npmjs.com/package/domain-browser) | 4.23.0 | Artistic-2.0 | 112 |
| [dunder-proto](https://www.npmjs.com/package/dunder-proto) | 1.0.1 | MIT | 113 |
| [elliptic](https://www.npmjs.com/package/elliptic) | 6.6.1 | MIT | 114 |
| [es-define-property](https://www.npmjs.com/package/es-define-property) | 1.0.1 | MIT | 103 |
| [es-errors](https://www.npmjs.com/package/es-errors) | 1.3.0 | MIT | 103 |
| [es-object-atoms](https://www.npmjs.com/package/es-object-atoms) | 1.1.1 | MIT | 103 |
| [event-target-shim](https://www.npmjs.com/package/event-target-shim) | 5.0.1 | MIT | 115 |
| [events](https://www.npmjs.com/package/events) | 3.3.0 | MIT | 116 |
| [evp_bytestokey](https://www.npmjs.com/package/evp_bytestokey) | 1.0.3 | MIT | 104 |
| [for-each](https://www.npmjs.com/package/for-each) | 0.3.5 | MIT | 117 |
| [function-bind](https://www.npmjs.com/package/function-bind) | 1.1.2 | MIT | 118 |
| [generator-function](https://www.npmjs.com/package/generator-function) | 2.0.1 | MIT | 119 |
| [get-intrinsic](https://www.npmjs.com/package/get-intrinsic) | 1.3.0 | MIT | 102 |
| [get-proto](https://www.npmjs.com/package/get-proto) | 1.0.1 | MIT | 120 |
| [gopd](https://www.npmjs.com/package/gopd) | 1.2.0 | MIT | 121 |
| [has-property-descriptors](https://www.npmjs.com/package/has-property-descriptors) | 1.0.2 | MIT | 122 |
| [has-symbols](https://www.npmjs.com/package/has-symbols) | 1.1.0 | MIT | 123 |
| [has-tostringtag](https://www.npmjs.com/package/has-tostringtag) | 1.0.2 | MIT | 124 |
| [hash-base](https://www.npmjs.com/package/hash-base) | 3.0.5 | MIT | 125 |
| [hash.js](https://www.npmjs.com/package/hash.js) | 1.1.7 | MIT | 92 |
| [hasown](https://www.npmjs.com/package/hasown) | 2.0.2 | MIT | 126 |
| [hmac-drbg](https://www.npmjs.com/package/hmac-drbg) | 1.0.1 | MIT | 127 |
| [https-browserify](https://www.npmjs.com/package/https-browserify) | 1.0.0 | MIT | 128 |
| [ieee754](https://www.npmjs.com/package/ieee754) | 1.2.1 | BSD-3-Clause | 129 |
| [inherits](https://www.npmjs.com/package/inherits) | 2.0.4 | ISC | 130 |
| [is-arguments](https://www.npmjs.com/package/is-arguments) | 1.2.0 | MIT | 131 |
| [is-callable](https://www.npmjs.com/package/is-callable) | 1.2.7 | MIT | 132 |
| [is-generator-function](https://www.npmjs.com/package/is-generator-function) | 1.1.2 | MIT | 131 |
| [is-nan](https://www.npmjs.com/package/is-nan) | 1.3.2 | MIT | 131 |
| [is-regex](https://www.npmjs.com/package/is-regex) | 1.2.1 | MIT | 131 |
| [is-typed-array](https://www.npmjs.com/package/is-typed-array) | 1.1.15 | MIT | 132 |
| [isarray](https://www.npmjs.com/package/isarray) | 1.0.0 | MIT | 133 |
| [math-intrinsics](https://www.npmjs.com/package/math-intrinsics) | 1.1.0 | MIT | 113 |
| [md5.js](https://www.npmjs.com/package/md5.js) | 1.3.5 | MIT | 125 |
| [miller-rabin](https://www.npmjs.com/package/miller-rabin) | 4.0.1 | MIT | 92 |
| [minimalistic-assert](https://www.npmjs.com/package/minimalistic-assert) | 1.0.1 | ISC | 134 |
| [minimalistic-crypto-utils](https://www.npmjs.com/package/minimalistic-crypto-utils) | 1.0.1 | MIT | 135 |
| [object-is](https://www.npmjs.com/package/object-is) | 1.1.6 | MIT | 131 |
| [object-keys](https://www.npmjs.com/package/object-keys) | 1.1.1 | MIT | 136 |
| [object.assign](https://www.npmjs.com/package/object.assign) | 4.1.7 | MIT | 131 |
| [pako](https://www.npmjs.com/package/pako) | 1.0.11 | (MIT AND Zlib) | 137 |
| [parse-asn1](https://www.npmjs.com/package/parse-asn1) | 5.1.9 | ISC | 138 |
| [pbkdf2](https://www.npmjs.com/package/pbkdf2) | 3.1.5 | MIT | 139 |
| [possible-typed-array-names](https://www.npmjs.com/package/possible-typed-array-names) | 1.1.0 | MIT | 103 |
| [process](https://www.npmjs.com/package/process) | 0.11.10 | MIT | 140 |
| [process-nextick-args](https://www.npmjs.com/package/process-nextick-args) | 2.0.1 | MIT | 141 |
| [public-encrypt](https://www.npmjs.com/package/public-encrypt) | 4.0.3 | MIT | 111 |
| [punycode](https://www.npmjs.com/package/punycode) | 2.3.1 | MIT | 142 |
| [querystring-es3](https://www.npmjs.com/package/querystring-es3) | 1.0.0-0 | MIT | 143 |
| [randombytes](https://www.npmjs.com/package/randombytes) | 2.1.0 | MIT | 144 |
| [randomfill](https://www.npmjs.com/package/randomfill) | 1.0.4 | MIT | 144 |
| [react-refresh](https://www.npmjs.com/package/react-refresh) | 0.17.0 | MIT | 145 |
| [readable-stream](https://www.npmjs.com/package/readable-stream) | 4.7.0 | MIT | 146 |
| [ripemd160](https://www.npmjs.com/package/ripemd160) | 2.0.3 | MIT | 147 |
| [safe-buffer](https://www.npmjs.com/package/safe-buffer) | 5.2.1 | MIT | 148 |
| [safe-regex-test](https://www.npmjs.com/package/safe-regex-test) | 1.1.0 | MIT | 121 |
| [set-function-length](https://www.npmjs.com/package/set-function-length) | 1.2.2 | MIT | 126 |
| [sha.js](https://www.npmjs.com/package/sha.js) | 2.4.12 | (MIT AND BSD-3-Clause) | 149 |
| [stream-http](https://www.npmjs.com/package/stream-http) | 3.2.0 | MIT | 150 |
| [string_decoder](https://www.npmjs.com/package/string_decoder) | 1.3.0 | MIT | 146 |
| [to-buffer](https://www.npmjs.com/package/to-buffer) | 1.2.2 | MIT | 151 |
| [typed-array-buffer](https://www.npmjs.com/package/typed-array-buffer) | 1.0.3 | MIT | 108 |
| [util](https://www.npmjs.com/package/util) | 0.12.5 | MIT | 88 |
| [util-deprecate](https://www.npmjs.com/package/util-deprecate) | 1.0.2 | MIT | 152 |
| [which-typed-array](https://www.npmjs.com/package/which-typed-array) | 1.1.19 | MIT | 132 |
| [xtend](https://www.npmjs.com/package/xtend) | 4.0.2 | MIT | 153 |
| [bn.js](https://www.npmjs.com/package/bn.js) | 4.12.2 | MIT | 91 |
| [readable-stream](https://www.npmjs.com/package/readable-stream) | 2.3.8 | MIT | 146 |
| [buffer](https://www.npmjs.com/package/buffer) | 6.0.3 | MIT | 99 |
| [hash-base](https://www.npmjs.com/package/hash-base) | 3.1.2 | MIT | 125 |
| [readable-stream](https://www.npmjs.com/package/readable-stream) | 3.6.2 | MIT | 146 |
| [isarray](https://www.npmjs.com/package/isarray) | 2.0.5 | MIT | 154 |
| [safe-buffer](https://www.npmjs.com/package/safe-buffer) | 5.1.2 | MIT | 148 |
| [string_decoder](https://www.npmjs.com/package/string_decoder) | 1.1.1 | MIT | 146 |

## 移植元

| 名前 | バージョン | ライセンス | 原文 |
|---|---|---|---|
| [lightningcss](https://github.com/parcel-bundler/lightningcss) |  | MPL-2.0 | 155 |
| [glob-match](https://github.com/devongovett/glob-match) |  | MIT | 156 |
| [minimatch](https://github.com/isaacs/minimatch) |  | ISC | 157 |
| [react](https://github.com/facebook/react) |  | MIT | 145 |
| [zig](https://github.com/ziglang/zig) |  | MIT | 158 |
| [end-of-stream](https://github.com/mafintosh/end-of-stream) |  | MIT | 159 |
| [pump](https://github.com/mafintosh/pump) |  | MIT | 159 |
| [ci-info](https://github.com/watson/ci-info) |  | MIT | 160 |
| [zhp](https://github.com/frmdstryr/zhp) |  | MIT | 161 |
| [brotli](https://github.com/google/brotli) |  | MIT | 162 |
| [libarchive](https://github.com/libarchive/libarchive) |  | several licenses | 163 |
| [llhttp](https://github.com/nodejs/llhttp) |  | MIT | 164 |
| [ls-hpack](https://github.com/litespeedtech/ls-hpack) |  | MIT | 25 |
| [mimalloc](https://github.com/microsoft/mimalloc) |  | MIT | 165 |
| [picohttpparser](https://github.com/h2o/picohttpparser) |  | dual-licensed under the Perl License or the MIT License | 166 |
| [rcedit](https://github.com/electron/rcedit) |  | MIT | 167 |
| [zstd](https://github.com/facebook/zstd) |  | dual-licensed under the BSD License or GPLv2 license | 168 |
| [zlib-ng](https://github.com/zlib-ng/zlib-ng) |  | zlib | 169 |
| [c-ares](https://github.com/c-ares/c-ares) |  | MIT licensed | 170 |
| [base64](https://github.com/aklomp/base64/blob/master/LICENSE) |  | BSD 2-Clause | 171 |
| [libuv](https://github.com/libuv/libuv) |  | MIT | 172、173 |
| [libdeflate](https://github.com/ebiggers/libdeflate) |  | MIT | 174 |
| [libjpeg-turbo](https://github.com/libjpeg-turbo/libjpeg-turbo) |  | BSD 3-Clause / IJG / zlib | 175、176 |
| [libspng](https://github.com/randy408/libspng) |  | BSD 2-Clause | 177 |
| [stb](https://github.com/nothings/stb) |  | MIT or public domain | 178 |
| [libwebp](https://github.com/webmproject/libwebp) |  | BSD 3-Clause | 179、180 |
| [uucode](https://github.com/jacobsandlund/uucode) |  | MIT | 181 |
| [tigerbeetle](https://github.com/tigerbeetle/tigerbeetle/blob/532c8b70b9142c17e07737ab6d3da68d7500cbca/src/io/windows.zig#L1) |  | Apache 2.0 licensed | 182 |
| [llvm-project](https://github.com/llvm/llvm-project/blob/llvmorg-19.1.0/libcxxabi/src/cxa_thread_atexit.cpp) |  | Apache 2.0 with LLVM exception | 183 |
| [typescript-go](https://github.com/microsoft/typescript-go) |  | Apache 2.0 | 184 |
| [eslint](https://github.com/eslint/eslint) |  | MIT | 185 |
| [typescript-eslint](https://github.com/typescript-eslint/typescript-eslint) |  | MIT | 186 |
| [esquery](https://github.com/estools/esquery) |  | BSD 3-Clause | 187 |
| [regexpp](https://github.com/eslint-community/regexpp) |  | MIT | 188 |
| [eslint-utils](https://github.com/eslint-community/eslint-utils) |  | MIT | 188 |
| [levn](https://github.com/gkz/levn) |  | MIT | 189 |
| [natural-compare-lite](https://github.com/litejs/natural-compare-lite) |  | MIT | 190 |
| [ts-api-utils](https://github.com/JoshuaKGoldberg/ts-api-utils) |  | MIT | 191 |
| [eslintrc](https://github.com/eslint/eslintrc) |  | MIT | 185 |
| [ajv](https://github.com/ajv-validator/ajv) |  | MIT | 192 |
| [acorn](https://github.com/acornjs/acorn) |  | MIT | 193 |
| [optionator](https://github.com/gkz/optionator) |  | MIT | 189 |
| [globals](https://github.com/sindresorhus/globals) |  | MIT | 194 |
| [is-core-module](https://github.com/inspect-js/is-core-module) |  | MIT | 195 |
| [espree](https://github.com/eslint/js/tree/main/packages/espree) |  | BSD 2-Clause | 196 |
| [v8](https://github.com/v8/v8) |  | BSD 3-Clause | 197 |
| [rewrite](https://github.com/eslint/rewrite) |  | Apache 2.0 | 2 |
| [node-ignore](https://github.com/kaelzhang/node-ignore) |  | MIT | 198 |
| [is-glob](https://github.com/micromatch/is-glob) |  | MIT | 199 |
| [is-extglob](https://github.com/jonschlinkert/is-extglob) |  | MIT | 200 |
| [glob-parent](https://github.com/gulpjs/glob-parent) |  | ISC | 201 |
| [eslint-plugin-react-hooks](https://github.com/facebook/react/tree/main/packages/eslint-plugin-react-hooks) |  | MIT | 145 |
| [eslint-plugin-import](https://github.com/import-js/eslint-plugin-import) |  | MIT | 202 |
| [eslint-plugin-n](https://github.com/eslint-community/eslint-plugin-n) |  | MIT | 115 |
| [eslint-plugin-es-x](https://github.com/eslint-community/eslint-plugin-es-x) |  | MIT | 188 |
| [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react) |  | MIT | 203 |
| [eslint-plugin-prettier](https://github.com/prettier/eslint-plugin-prettier) |  | MIT | 204 |
| [jsx-ast-utils](https://github.com/jsx-eslint/jsx-ast-utils) |  | MIT | 205 |
| [prettier-linter-helpers](https://github.com/prettier/prettier-linter-helpers) |  | MIT | 204 |
| [diff-match-patch](https://github.com/google/diff-match-patch) |  | Apache 2.0 | 2 |
| [fast-diff](https://github.com/jhchen/fast-diff) |  | Apache 2.0 | 206 |
| [jsdiff](https://github.com/kpdecker/jsdiff) |  | BSD 3-Clause | 207 |
| [node](https://github.com/nodejs/node) |  | MIT | 208 |
| [oxc](https://github.com/oxc-project/oxc) |  | MIT | 209 |
| [tsgolint](https://github.com/oxc-project/tsgolint) |  | MIT | 210 |
| [eslint-plugin-unicorn](https://github.com/sindresorhus/eslint-plugin-unicorn) |  | MIT | 194 |
| [eslint-plugin-react-perf](https://github.com/cvazac/eslint-plugin-react-perf) |  | MIT | 211 |
| [eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) |  | MIT | 205 |
| [eslint-plugin-next](https://github.com/vercel/next.js/tree/canary/packages/eslint-plugin-next) |  | MIT | 212 |
| [eslint-plugin-jest](https://github.com/jest-community/eslint-plugin-jest) |  | MIT | 213 |
| [eslint-plugin-vitest](https://github.com/vitest-dev/eslint-plugin-vitest) |  | MIT | 214 |
| [eslint-plugin-promise](https://github.com/eslint-community/eslint-plugin-promise) |  | ISC | 215 |
| [aria-query](https://github.com/A11yance/aria-query) |  | Apache 2.0 | 216 |
| [prettier](https://github.com/prettier/prettier) |  | MIT | 217 |
| [oxc](https://github.com/oxc-project/oxc/tree/main/crates/oxc_formatter) |  | MIT | 209 |
| [biome](https://github.com/biomejs/biome) |  | MIT | 218 |
| [postcss](https://github.com/postcss/postcss) |  | MIT | 219 |
| [postcss-scss](https://www.npmjs.com/package/postcss-scss) |  | MIT | 220 |
| [postcss-less](https://www.npmjs.com/package/postcss-less) |  | MIT | 221 |
| [postcss-selector-parser](https://github.com/postcss/postcss-selector-parser) |  | MIT | 222 |
| [postcss-media-query-parser](https://github.com/dryoma/postcss-media-query-parser) |  | MIT | 223 |
| [postcss-values-parser](https://www.npmjs.com/package/postcss-values-parser) |  | MPL-2.0 | 60 |
| [angular-html-parser](https://www.npmjs.com/package/angular-html-parser) |  | MIT | 224 |
| [graphql-js](https://github.com/graphql/graphql-js) |  | MIT | 225 |
| [glimmer-vm](https://github.com/glimmerjs/glimmer-vm) |  | MIT | 226 |
| [simple-html-tokenizer](https://github.com/tildeio/simple-html-tokenizer) |  | MIT | 227 |
| [angular](https://github.com/angular/angular) |  | MIT | 228 |
| [yaml-unist-parser](https://www.npmjs.com/package/yaml-unist-parser) |  | MIT | 224 |
| [angular-estree-parser](https://www.npmjs.com/package/angular-estree-parser) |  | MIT | 224 |
| [handlebars-parser](https://github.com/handlebars-lang/handlebars-parser) |  | ISC | 229 |
| [yaml](https://www.npmjs.com/package/yaml) |  | ISC | 230 |
| [prettier-plugin-sort-imports](https://github.com/trivago/prettier-plugin-sort-imports) |  | Apache 2.0 | 2 |
| [prettier-plugin-sort-imports](https://github.com/ianvs/prettier-plugin-sort-imports) |  | Apache 2.0 | 2 |
| [TypeScript](https://github.com/microsoft/TypeScript) |  | Apache 2.0 | 184 |
| [jest-docblock](https://github.com/jestjs/jest/tree/main/packages/jest-docblock) |  | MIT | 231 |
| [sort-package-json](https://crates.io/crates/sort-package-json/1.0.0) |  | MIT | 232 |
| [oxc-toml](https://crates.io/crates/oxc-toml/0.15.2) |  | MIT | 233 |
| [babel](https://github.com/babel/babel) |  | MIT | 234 |
| [micromark](https://github.com/micromark/micromark) |  | MIT | 235 |
| [editorconfig-core-js-without-wasm](https://github.com/fisker/editorconfig-core-js-without-wasm) |  | MIT | 236 |
| [emoji-regex](https://github.com/mathiasbynens/emoji-regex) |  | MIT | 142 |
| [get-east-asian-width](https://github.com/sindresorhus/get-east-asian-width) |  | MIT | 194 |
| [narrow-emojis](https://www.npmjs.com/package/narrow-emojis) |  | MIT | 237 |
| [prettier-plugin-tailwindcss](https://github.com/tailwindlabs/prettier-plugin-tailwindcss) |  | MIT | 238 |
| [prettier-plugin-svelte](https://github.com/sveltejs/prettier-plugin-svelte) |  | MIT | 239 |
| [svelte](https://github.com/sveltejs/svelte) |  | MIT | 240 |
| [sort-package-json](https://github.com/keithamus/sort-package-json) |  | MIT | 241 |
| [git-hooks-list](https://github.com/fisker/git-hooks-list) |  | MIT | 237 |
| [constants-browserify](https://www.npmjs.com/package/constants-browserify) |  | MIT | 242 |
| [os-browserify](https://www.npmjs.com/package/os-browserify) |  | MIT | 243 |
| [path-browserify](https://www.npmjs.com/package/path-browserify) |  | MIT | 244 |
| [stream-browserify](https://www.npmjs.com/package/stream-browserify) |  | MIT | 245 |
| [timers-browserify](https://www.npmjs.com/package/timers-browserify) |  | MIT | 246 |
| [tty-browserify](https://www.npmjs.com/package/tty-browserify) |  | MIT | 247 |
| [url](https://www.npmjs.com/package/url) |  | MIT | 248 |
| [vm-browserify](https://www.npmjs.com/package/vm-browserify) |  | MIT | 249 |
| [@types/node](https://www.npmjs.com/package/@types/node) |  | MIT | 250 |
| [undici-types](https://www.npmjs.com/package/undici-types) |  | MIT | 251 |
| [expect-type](https://www.npmjs.com/package/expect-type) |  | Apache-2.0 | 252 |
| [jest-mock](https://www.npmjs.com/package/jest-mock) |  | MIT | 231 |
| [esbuild](https://github.com/evanw/esbuild) |  | MIT | 253 |
