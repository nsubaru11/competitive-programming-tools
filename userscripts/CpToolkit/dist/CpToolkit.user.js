// ==UserScript==
// @name           CP Toolkit
// @name:en        CP Toolkit
// @namespace      https://github.com/nsubaru11
// @version        3.9.0
// @description    入出力例の横並び、提出結果の通知、問題のドロップダウンなど、AtCoder を中心に使える全34機能をまとめた UserScript です。機能ごとに ON/OFF できます。
// @description:en 34 individually configurable features for competitive programming, primarily on AtCoder, including side-by-side samples, verdict notifications and a Tasks dropdown.
// @description:ja 入出力例の横並び、提出結果の通知、問題のドロップダウンなど、AtCoder を中心に使える全34機能をまとめた UserScript です。機能ごとに ON/OFF できます。
// @author         nsubaru
// @license        MIT AND Apache-2.0 AND 0BSD
// @homepageURL    https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/CpToolkit
// @supportURL     https://github.com/nsubaru11/competitive-programming-tools/issues
// @match          https://onlinejudge.u-aizu.ac.jp/*
// @match          https://atcoder.jp/*
// @match          https://codeforces.com/*
// @match          https://*.contest.codeforces.com/*
// @match          https://m1.codeforces.com/*
// @match          https://m2.codeforces.com/*
// @match          https://m3.codeforces.com/*
// @match          https://judge.yosupo.jp/*
// @match          https://paiza.jp/*
// @match          https://yukicoder.me/*
// @grant          unsafeWindow
// @grant          GM_getValue
// @grant          GM_setValue
// @grant          GM_addValueChangeListener
// @grant          GM_removeValueChangeListener
// @grant          GM_registerMenuCommand
// @grant          GM_setClipboard
// @grant          GM_notification
// @grant          GM_openInTab
// @grant          GM_xmlhttpRequest
// @connect        judgedat.u-aizu.ac.jp
// @connect        v3.api.judge.yosupo.jp
// @connect        localhost
// @connect        127.0.0.1
// @connect        api.paiza.io
// @connect        wandbox.org
// @connect        ce.judge0.com
// @connect        godbolt.org
// @connect        cdn.jsdelivr.net
// @connect        raw.githubusercontent.com
// @connect        update.greasyfork.org
// @run-at         document-start
// @icon           https://atcoder.jp/favicon.ico
// @noframes
// @updateURL      https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/dist/CpToolkit.user.js
// @downloadURL    https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/dist/CpToolkit.user.js
// ==/UserScript==

// @formatter:off
/*!
CP Toolkit includes code derived from the following projects.
The toolkit's own code is available under the 0BSD license.
The difficulty ratings from the book "競技プログラミングの鉄則" are not covered by the 0BSD license.

AtCoder Custom Default Submissions by ktnyori (MIT)
https://greasyfork.org/scripts/393705-atcoder-custom-default-submissions

AtCoder Easy Test v2 by magurofly (MIT)
https://greasyfork.org/scripts/433152-atcoder-easy-test-v2

AtCoder Perf Graph by nzm_ort (MIT)
https://greasyfork.org/scripts/476103-atcoder-perf-graph

AtCoder Listing Tasks by luuguas (Apache-2.0), modified by nsubaru
https://github.com/luuguas/AtCoderListingTasks

turndown 7.2.5 by Dom Christie (MIT)
https://github.com/mixmark-io/turndown

turndown-plugin-gfm 1.0.2 by Dom Christie (MIT)
https://github.com/mixmark-io/turndown-plugin-gfm

Copyright (c) ktnyori
Copyright (c) magurofly
Copyright (c) nzm_ort
Copyright (c) 2017 Dom Christie

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The Apache License 2.0 below applies to the parts derived from AtCoder Listing Tasks.


                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

*/

(() => {
	// ../shared/src/async.ts
	function sleep(ms) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	// ../shared/src/atcoder-samples.ts
	var SAMPLE_HEADINGS = [
		{input: true, pattern: /^(?:入力例|Sample Input|Input Example)\s*#?\s*(\d*)$/i},
		{
			input: false,
			pattern: /^(?:出力例|Sample Output|Output Example|Output for (?:the )?Sample Input)\s*#?\s*(\d*)$/i,
		},
		{input: false, pattern: /^入力例\s*#?\s*(\d*)\s*に対する出力例$/},
	];

	function atCoderSampleHeading(text) {
		const heading = text.normalize("NFKC").trim();
		for (const {input, pattern} of SAMPLE_HEADINGS) {
			const match = pattern.exec(heading);
			if (match) return {input, number: match[1] ? Number(match[1]) : undefined};
		}
		return null;
	}

	// ../shared/src/query.ts
	function buildQueryString(data) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(data)) {
			if (value == null) continue;
			params.set(key, String(value));
		}
		return params.toString();
	}

	// ../shared/src/atcoder-url.ts
	var ATCODER_TASK_URL_PATTERN = /^https:\/\/atcoder\.jp\/contests\/([^/?#]+)\/tasks\/([^/?#]+)/;

	function parseAtCoderTaskUrl(url) {
		const match = url.match(ATCODER_TASK_URL_PATTERN);
		if (!match) return null;
		return {
			contestId: match[1],
			taskId: match[2],
		};
	}

	function buildAtCoderClarificationsUrl(contestId) {
		return `https://atcoder.jp/contests/${contestId}/clarifications`;
	}

	function buildAtCoderClarificationCountUrl(contestId, sinceMs) {
		const since = `${new Date(sinceMs).toISOString().slice(0, 19).replace("T", " ")}+0000`;
		return `${buildAtCoderClarificationsUrl(contestId)}/count?t=${encodeURIComponent(since)}`;
	}

	function buildAtCoderSubmissionsQuery(filter) {
		const params = {};
		if (filter.language !== undefined) params["f.LanguageName"] = filter.language;
		if (filter.status !== undefined) params["f.Status"] = filter.status;
		if (filter.orderBy !== undefined) params["orderBy"] = filter.orderBy;
		if (filter.task) params["f.Task"] = filter.task;
		return buildQueryString(params);
	}

	function buildAtCoderSubmissionUrl(contestId, submissionId) {
		return `https://atcoder.jp/contests/${contestId}/submissions/${submissionId}`;
	}

	function buildAtCoderSubmissionStatusJsonUrl(contestId, submissionIds) {
		const base = `https://atcoder.jp/contests/${contestId}/submissions/me/status/json`;
		const params = new URLSearchParams();
		params.set("reload", "true");
		for (const sid of submissionIds) {
			params.append("sids[]", String(sid));
		}
		return `${base}?${params.toString()}`;
	}

	// ../shared/src/utils.ts
	function normalizeNewlines(text) {
		return text.replace(
			/\r\n?/g,
			`
`,
		);
	}

	var IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

	function isIdentifier(name) {
		return IDENTIFIER.test(name);
	}

	function isPlainObject(value) {
		return typeof value === "object" && value !== null && !Array.isArray(value);
	}

	// ../shared/src/debug-flag.ts
	function lineEnd(source, from) {
		const match = /[\r\n]/g;
		match.lastIndex = from;
		return match.exec(source)?.index ?? source.length;
	}

	function afterNewline(source, index) {
		return (
			index +
			(source.startsWith(
				`\r
`,
				index,
			)
				? 2
				: 1)
		);
	}

	var lineComment =
		(marker, continued = false) =>
		(source, at) => {
			if (!source.startsWith(marker, at)) return null;
			let end = lineEnd(source, at);
			while (continued && end < source.length && source[end - 1] === "\\")
				end = lineEnd(source, afterNewline(source, end));
			return {end, literal: false};
		};
	var blockComment = (open, close) => (source, at) => {
		if (!source.startsWith(open, at)) return null;
		const end = source.indexOf(close, at + open.length);
		return {end: end < 0 ? source.length : end + close.length, literal: false};
	};
	var nestedBlockComment = (open, close) => (source, at) => {
		if (!source.startsWith(open, at)) return null;
		for (let i = at, depth = 0; i < source.length;) {
			if (source.startsWith(open, i)) {
				depth++;
				i += open.length;
			} else if (source.startsWith(close, i)) {
				i += close.length;
				if (--depth === 0) return {end: i, literal: false};
			} else i++;
		}
		return {end: source.length, literal: false};
	};
	var quoted =
		(quote, {escapes = true, multiline = false} = {}) =>
		(source, at) => {
			if (!source.startsWith(quote, at)) return null;
			for (let i = at + quote.length; i < source.length; i++) {
				if (escapes && source[i] === "\\") i++;
				else if (
					!multiline &&
					(source[i] ===
						`
` ||
						source[i] === "\r")
				)
					return {end: i, literal: true};
				else if (source.startsWith(quote, i)) return {end: i + quote.length, literal: true};
			}
			return {end: source.length, literal: true};
		};
	var rawQuoted = (open, closeOf) => (source, at) => {
		const match = open.exec(source.slice(at, at + 40));
		if (!match || match.index !== 0) return null;
		const close = closeOf(match);
		const end = source.indexOf(close, at + match[0].length);
		return {end: end < 0 ? source.length : end + close.length, literal: true};
	};
	var numberLiteral = (source, at) => {
		if (!/[0-9]/.test(source[at] ?? "") || /[\w$]/.test(source[at - 1] ?? "")) return null;
		let end = at + 1;
		while (end < source.length && /[\w']/.test(source[end])) end++;
		return {end, literal: false};
	};
	var rustChar = (source, at) => {
		const match = /^'(?:\\(?:u\{[0-9a-fA-F]+\}|x[0-9a-fA-F]{2}|.)|[^'\\\r\n])'/u.exec(source.slice(at, at + 12));
		return match ? {end: at + match[0].length, literal: true} : null;
	};

	function pythonStringEnd(source, start) {
		const quote = source[start];
		const delimiter = source.startsWith(quote.repeat(3), start) ? quote.repeat(3) : quote;
		const formatted = /^(?:f|fr|rf)$/i.test(
			source.slice(Math.max(0, start - 2), start).match(/[a-z]+$/i)?.[0] ?? "",
		);
		for (let i = start + delimiter.length, braces = 0; i < source.length; i++) {
			const ch = source[i];
			if (ch === "\\") {
				i += source.startsWith(
					`\r
`,
					i + 1,
				)
					? 2
					: 1;
			} else if (braces > 0) {
				if (ch === "'" || ch === '"') i = pythonStringEnd(source, i) - 1;
				else if (ch === "#") i = lineEnd(source, i) - 1;
				else if (ch === "{") braces++;
				else if (ch === "}") braces--;
			} else if (source.startsWith(delimiter, i)) {
				return i + delimiter.length;
			} else if (formatted && ch === "{") {
				if (source[i + 1] === "{") i++;
				else braces = 1;
			}
		}
		return source.length;
	}

	var pythonString = (source, at) => {
		return source[at] === "'" || source[at] === '"' ? {end: pythonStringEnd(source, at), literal: true} : null;
	};
	var C_FAMILY_DECLARATION = (flag) =>
		new RegExp(
			String.raw`^([ \t]*(?:(?:static|const|constexpr|constinit|inline|volatile|extern)[ \t]+)*(?:bool|_Bool|auto)[ \t]+${flag}[ \t]*=[ \t]*)(true|false)[ \t]*;`,
		);
	var C_SCANNERS = [numberLiteral, lineComment("//", true), blockComment("/*", "*/"), quoted('"'), quoted("'")];
	var DEBUG_FLAG_SYNTAXES = {
		python3: {
			scanners: [lineComment("#"), pythonString],
			declaration: (flag) =>
				new RegExp(String.raw`^(${flag}[ \t]*(?::[ \t]*bool[ \t]*)?=[ \t]*)(True|False)[ \t]*;?[ \t]*$`),
			literals: ["False", "True"],
			scope: "indent",
		},
		c: {
			scanners: C_SCANNERS,
			declaration: C_FAMILY_DECLARATION,
			literals: ["false", "true"],
			scope: "braces",
			preprocessor: true,
		},
		cpp: {
			scanners: [rawQuoted(/R"([^\s\\()]{0,16})\(/, (match) => `)${match[1]}"`), ...C_SCANNERS],
			declaration: C_FAMILY_DECLARATION,
			literals: ["false", "true"],
			scope: "braces",
			preprocessor: true,
		},
		go: {
			scanners: [
				lineComment("//"),
				blockComment("/*", "*/"),
				quoted('"'),
				quoted("'"),
				quoted("`", {escapes: false, multiline: true}),
			],
			declaration: (flag) =>
				new RegExp(
					String.raw`^([ \t]*(?:const|var)[ \t]+${flag}(?:[ \t]+bool)?[ \t]*=[ \t]*)(true|false)[ \t]*;?[ \t]*(?:$|//)`,
				),
			literals: ["false", "true"],
			scope: "braces",
		},
		rust: {
			scanners: [
				lineComment("//"),
				nestedBlockComment("/*", "*/"),
				rawQuoted(/b?r(#*)"/, (match) => `"${match[1]}`),
				quoted('"', {multiline: true}),
				rustChar,
			],
			declaration: (flag) =>
				new RegExp(
					String.raw`^([ \t]*(?:pub(?:\([^)]*\))?[ \t]+)?(?:const|static)[ \t]+${flag}[ \t]*:[ \t]*bool[ \t]*=[ \t]*)(true|false)[ \t]*;`,
				),
			literals: ["false", "true"],
			scope: "braces",
		},
	};
	var DEBUG_FLAG_FAMILIES = Object.keys(DEBUG_FLAG_SYNTAXES);

	function masked(source, scanners) {
		const parts = [];
		for (let i = 0; i < source.length;) {
			let token = null;
			for (const scanner of scanners) {
				token = scanner(source, i);
				if (token) break;
			}
			if (!token || token.end <= i) {
				parts.push(source[i++]);
				continue;
			}
			const text = source.slice(i, token.end);
			if (token.literal) {
				let mask = text.replace(/[^\r\n]/g, " ");
				mask = "@" + mask.slice(1);
				parts.push(mask);
			} else {
				parts.push(/^[0-9]/.test(text) ? text : text.replace(/[^\r\n]/g, " "));
			}
			i = token.end;
		}
		return parts.join("");
	}

	function findDebugFlag(source, flag, syntax) {
		const code = masked(source, syntax.scanners);
		const pattern = syntax.declaration(flag);
		let found = null;
		for (let lineStart = 0, depth = 0, continued = false; lineStart < code.length;) {
			const end = lineEnd(code, lineStart);
			const line = code.slice(lineStart, end);
			const preprocessor = syntax.preprocessor === true && line.trimStart().startsWith("#");
			if (!continued && !preprocessor && depth === 0) {
				const declaration = pattern.exec(line);
				if (declaration) {
					if (found) return "multiple";
					const start = lineStart + declaration[1].length;
					found = {start, end: start + declaration[2].length};
				}
			}
			if (!preprocessor && (syntax.scope === "indent" || !continued)) {
				for (const ch of line) {
					if ("([{".includes(ch)) depth++;
					else if (")]}".includes(ch)) depth--;
				}
			}
			continued = line.endsWith("\\");
			lineStart = end < code.length ? afterNewline(code, end) : end + 1;
		}
		return found;
	}

	function rewriteDebugFlag(source, flag, debug, family) {
		const syntax = DEBUG_FLAG_SYNTAXES[family];
		if (!syntax || !isIdentifier(flag)) return source;
		const found = findDebugFlag(source, flag, syntax);
		if (found === "multiple") return null;
		if (!found) return source;
		return source.slice(0, found.start) + syntax.literals[debug ? 1 : 0] + source.slice(found.end);
	}

	// ../shared/src/easy-test-judge.ts
	var NUMBER_PATTERN = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/;
	var SCALE = 2 ** -512;

	function withinAllowableError(x, y, allowableError) {
		if (!NUMBER_PATTERN.test(x) || !NUMBER_PATTERN.test(y) || !(x.includes(".") || y.includes("."))) return false;
		const a = Number(x);
		const b = Number(y);
		if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(allowableError)) return false;
		const difference = Math.abs(a - b);
		if (Number.isFinite(difference)) return difference <= Math.max(allowableError, Math.abs(b) * allowableError);
		const a2 = a * SCALE;
		const b2 = b * SCALE;
		return Math.abs(a2 - b2) <= Math.max(allowableError * SCALE, Math.abs(b2) * allowableError);
	}

	function evaluateEasyTestOutput(runResult, expectedOutput, options = {trim: true, split: true}) {
		const status = runResult.status;
		if (status !== "OK" || typeof expectedOutput !== "string") {
			return {status, output: runResult.output || "", expectedOutput};
		}
		let output = runResult.output || "";
		let expected = expectedOutput;
		if (options.trim) {
			expected = expected.trim();
			output = output.trim();
		}
		let equals = (x, y) => x === y;
		const allowableError = options.allowableError;
		if (allowableError) {
			equals = (x, y) => x === y || withinAllowableError(x, y, allowableError);
		}
		if (options.split) {
			const superEquals = equals;
			equals = (x, y) => {
				const xs = x.split(/\s+/);
				const ys = y.split(/\s+/);
				if (xs.length !== ys.length) return false;
				for (let i = 0; i < xs.length; i++) {
					if (!superEquals(xs[i], ys[i])) return false;
				}
				return true;
			};
		}
		const judgedStatus = equals(output, expected) ? "AC" : "WA";
		return {status: judgedStatus, output, expectedOutput: expected};
	}

	// ../shared/src/errors.ts
	class AppError extends Error {
		kind;
		hint;
		code;
		retryable;

		constructor(kind, message, {hint, code, retryable = false, cause} = {}) {
			super(message, cause === undefined ? undefined : {cause});
			this.name = new.target.name;
			this.kind = kind;
			this.hint = hint;
			this.code = code;
			this.retryable = retryable;
		}
	}

	function isSystemError(error) {
		return error instanceof Error && typeof error.syscall === "string";
	}

	function errorKind(error) {
		if (error instanceof AppError) return error.kind;
		return isSystemError(error) ? "environment" : "internal";
	}

	var LEVELS = {
		usage: "info",
		input: "info",
		environment: "warn",
		external: "warn",
		internal: "error",
	};

	function errorLevel(error) {
		return LEVELS[errorKind(error)];
	}

	function fromErrorInfo(value) {
		if (!isPlainObject(value) || typeof value.message !== "string" || !Object.hasOwn(LEVELS, String(value.kind)))
			return null;
		return new AppError(value.kind, value.message, {
			hint: typeof value.hint === "string" ? value.hint : undefined,
			code: typeof value.code === "string" ? value.code : undefined,
			retryable: value.retryable === true,
		});
	}

	function errorMessage(error) {
		return error instanceof Error ? error.message : String(error);
	}

	function errorText(error) {
		const message = errorMessage(error);
		return error instanceof AppError && error.hint
			? `${message}
  ${error.hint}`
			: message;
	}

	// ../shared/src/java-lex.ts
	var JAVA_LEXEME =
		/\s+|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"""(?:\\[\s\S]|(?!""")[^\\])*?(?:"""|$)|"(?:\\[\s\S]|[^"\\\n])*(?:"|$)|'(?:\\[\s\S]|[^'\\\n])*(?:'|$)|[\p{ID_Start}\p{Sc}\p{Pc}$][\p{ID_Continue}\p{Sc}\p{Pc}$]*|\.\.\.|::|[^\s]/gu;
	var PAIRS = {")": "(", "]": "[", "}": "{"};
	var JAVA_IDENTIFIER = /^[\p{ID_Start}\p{Sc}\p{Pc}$][\p{ID_Continue}\p{Sc}\p{Pc}$]*$/u;

	function scanJava(source, decoded = false) {
		const tokens = [];
		const stack = [];
		let complete = decoded || !/\\u+[\da-fA-F]{4}/.test(source);
		for (const m of source.matchAll(JAVA_LEXEME)) {
			const text = m[0];
			if (text.startsWith("/*") && !text.endsWith("*/")) complete = false;
			if (/^\s/u.test(text) || text.startsWith("//") || text.startsWith("/*")) continue;
			const token = {text, start: m.index, end: m.index + text.length, pair: -1};
			if (text.startsWith('"') || text.startsWith("'")) {
				const delimiter = text.startsWith('"""') ? '"""' : text[0];
				if (text.length < 2 * delimiter.length || !text.endsWith(delimiter)) complete = false;
			} else if (text === "(" || text === "[" || text === "{") {
				stack.push(tokens.length);
			} else if (Object.hasOwn(PAIRS, text)) {
				const open = stack.pop();
				if (open === undefined || tokens[open].text !== PAIRS[text]) complete = false;
				else {
					token.pair = open;
					tokens[open].pair = tokens.length;
				}
			}
			tokens.push(token);
		}
		return {tokens, complete: complete && stack.length === 0};
	}

	function isJavaQualifiedName(name) {
		return name.split(".").every((part) => JAVA_IDENTIFIER.test(part));
	}

	function qualifiedName(tokens, start) {
		let index = start;
		if (!JAVA_IDENTIFIER.test(tokens[index]?.text ?? "")) return null;
		let name = tokens[index++].text;
		while (tokens[index]?.text === ".") {
			const part = tokens[index + 1]?.text ?? "";
			if (part !== "*" && !JAVA_IDENTIFIER.test(part)) return null;
			name += "." + part;
			index += 2;
			if (part === "*") break;
		}
		return tokens[index]?.text === ";" ? {name, end: index} : null;
	}

	var UNICODE_ESCAPE = /^\\u+([\da-fA-F]{4})/;

	function decodeUnicodeEscapes(source) {
		const chars = [];
		const offsets = [];
		for (let i = 0, backslashes = 0; i < source.length;) {
			const escape =
				source[i] === "\\" && backslashes % 2 === 0 ? UNICODE_ESCAPE.exec(source.slice(i, i + 32)) : null;
			if (escape) {
				chars.push(String.fromCharCode(Number.parseInt(escape[1], 16)));
				offsets.push(i);
				i += escape[0].length;
				backslashes = 0;
				continue;
			}
			backslashes = source[i] === "\\" ? backslashes + 1 : 0;
			chars.push(source[i]);
			offsets.push(i);
			i++;
		}
		offsets.push(source.length);
		return {text: chars.join(""), offsets};
	}

	// ../shared/src/java-imports.ts
	function importRanges(source) {
		const {tokens} = scanJava(source);
		const result = [];
		for (let i = 0; i < tokens.length; i++) {
			const token = tokens[i];
			if (token.text === "{") break;
			if (token.pair > i) {
				i = token.pair;
				continue;
			}
			if (token.text !== "import") continue;
			const declaration = qualifiedName(tokens, i + (tokens[i + 1]?.text === "static" ? 2 : 1));
			if (declaration) {
				result.push({name: declaration.name, start: token.start, end: tokens[declaration.end].end});
				i = declaration.end;
			}
		}
		return result;
	}

	function importsPackage(code, packageName) {
		return importRanges(normalizeNewlines(code)).some(({name}) => name.startsWith(packageName + "."));
	}

	function diagnosticOffset(lineStarts, source, diagnostic) {
		const start = lineStarts[diagnostic.line - 1];
		if (start === undefined || diagnostic.column <= 0) return -1;
		for (
			let offset = start, column = 1;
			offset < source.length &&
			source[offset] !==
				`
`;
			offset++
		) {
			if (column === diagnostic.column) return offset;
			column += source[offset] === "\t" ? 8 - ((column - 1) % 8) : 1;
			if (column > diagnostic.column) return -1;
		}
		return -1;
	}

	function unresolvedImports(code, diagnostics) {
		const source = normalizeNewlines(code);
		const imports = importRanges(source);
		const found = new Set();
		const starts = [0];
		for (let i = 0; i < source.length; i++)
			if (
				source[i] ===
				`
`
			)
				starts.push(i + 1);
		for (const item of diagnostics) {
			if (item.kind !== "ERROR" || !/^compiler\.err\.(?:doesnt\.exist$|cant\.resolve(?:\.|$))/.test(item.code))
				continue;
			if (item.importName) {
				found.add(item.importName);
				continue;
			}
			const offset = diagnosticOffset(starts, source, item);
			const range = imports.find(({start, end}) => start <= offset && offset < end);
			if (range) found.add(range.name);
		}
		const inSourceOrder = imports.map(({name}) => name).filter((name) => found.has(name));
		return [...new Set([...inSourceOrder, ...found])];
	}

	// ../shared/src/java-transform.ts
	var TYPE_KEYWORDS = new Set(["class", "interface", "record", "enum"]);
	var NOT_TYPE_WORDS = new Set([
		...TYPE_KEYWORDS,
		"new",
		"return",
		"throw",
		"case",
		"instanceof",
		"extends",
		"implements",
		"import",
		"package",
	]);
	var MODIFIERS = new Set([
		"public",
		"protected",
		"private",
		"static",
		"final",
		"abstract",
		"native",
		"synchronized",
		"strictfp",
	]);

	function declaresStringParameter(tokens, index) {
		let previous = index - 1;
		while (previous >= 0 && tokens[previous].text === ",") {
			previous -= 2;
		}
		if (tokens[previous]?.text !== "<") return false;
		const before = tokens[previous - 1]?.text;
		return (
			TYPE_KEYWORDS.has(tokens[previous - 2]?.text) || MODIFIERS.has(before) || ["{", ";", "}"].includes(before)
		);
	}

	function withoutAnnotations(tokens, start, end) {
		const words = [];
		for (let i = start; i < end; i++) {
			if (tokens[i].text !== "@") {
				words.push(tokens[i].text);
				continue;
			}
			i++;
			while (tokens[i + 1]?.text === ".") i += 2;
			if (tokens[i + 1]?.text === "(") i = tokens[i + 1].pair;
		}
		return words;
	}

	function topLevelTypes(tokens) {
		const types = [];
		for (let i = 0; i < tokens.length; i++) {
			const token = tokens[i];
			if (token.pair > i) {
				i = token.pair;
				continue;
			}
			if (
				!TYPE_KEYWORDS.has(token.text) ||
				tokens[i - 1]?.text === "." ||
				!JAVA_IDENTIFIER.test(tokens[i + 1]?.text ?? "")
			)
				continue;
			const nameIndex = i + 1;
			let open = nameIndex + 1;
			while (open < tokens.length && tokens[open].text !== "{") {
				open = Math.max(open, tokens[open].pair) + 1;
			}
			if (open === tokens.length) break;
			types.push({nameIndex, open, close: tokens[open].pair, kind: token.text});
			i = tokens[open].pair;
		}
		return types;
	}

	function isMainParameter(tokens, start, end, stringShadowed) {
		const words = withoutAnnotations(tokens, start, end).filter((word) => word !== "final");
		if (words.slice(0, 4).join("") === "java.lang.") words.splice(0, 4);
		else if (stringShadowed) return false;
		if (words.shift() !== "String") return false;
		if (words[0] === "...") return words.length === 2 && JAVA_IDENTIFIER.test(words[1]);
		if (words.length !== 3) return false;
		return (
			(words[0] === "[" && words[1] === "]" && JAVA_IDENTIFIER.test(words[2])) ||
			(JAVA_IDENTIFIER.test(words[0]) && words[1] === "[" && words[2] === "]")
		);
	}

	function declaresMain(tokens, type, stringShadowed) {
		for (let memberStart = type.open + 1, i = memberStart; i < type.close; i++) {
			const token = tokens[i];
			if (token.text === "void" && tokens[i + 1]?.text === "main" && tokens[i + 2]?.text === "(") {
				const modifiers = withoutAnnotations(tokens, memberStart, i);
				if (
					modifiers.includes("static") &&
					(modifiers.includes("public") || (type.kind === "interface" && !modifiers.includes("private"))) &&
					isMainParameter(tokens, i + 3, tokens[i + 2].pair, stringShadowed)
				)
					return true;
			}
			if (token.pair > i) i = token.pair;
			if (token.text === "{" || token.text === ";") memberStart = i + 1;
		}
		return false;
	}

	function addRenameEdits(tokens, type, packageName, edits) {
		const name = tokens[type.nameIndex].text;
		if (name === "Main") return null;
		const declaredAsValue = tokens.some((token, i) => {
			if (token.text !== name || i === type.nameIndex) return false;
			const before = tokens[i - 1]?.text ?? "";
			const afterType =
				before === "]" || before === ">" || (JAVA_IDENTIFIER.test(before) && !NOT_TYPE_WORDS.has(before));
			return afterType && ["=", ";", ",", ")", ":"].includes(tokens[i + 1]?.text ?? "");
		});
		const members = memberLevel(tokens, type);
		for (let i = 0; i < tokens.length; i++) {
			const token = tokens[i];
			const prev = tokens[i - 1]?.text;
			if (token.text === "Main" && (prev !== "." || (insideImport(tokens, i) && tokens[i + 1]?.text === ";")))
				return "nameCollision";
			if (token.text !== name) continue;
			if (tokens[i + 1]?.text === "(" && i !== type.nameIndex && prev !== "new") {
				if (prev === ".") {
					if (tokens[qualifiedStart(tokens, i) - 1]?.text !== "new") continue;
				} else if (!members.has(i)) continue;
				else if (prev === ">") return "ambiguousReference";
				else if (
					prev !== undefined &&
					!MODIFIERS.has(prev) &&
					!["{", "}", ";", ")"].includes(prev) &&
					!afterAnnotationName(tokens, i)
				)
					continue;
			}
			if (prev === ".") {
				const owner = tokens[i - 2]?.text;
				const ownMember = owner === "this" || (owner === name && tokens[i - 3]?.text !== ".");
				if (ownMember) edits.push({start: token.start, end: token.end, text: "Main"});
				else if ((packageName && qualifiedPrefix(tokens, i) === packageName) || declaredAsValue)
					return "ambiguousReference";
				continue;
			}
			edits.push({start: token.start, end: token.end, text: "Main"});
		}
		return null;
	}

	function qualifiedStart(tokens, index) {
		let start = index;
		while (tokens[start - 1]?.text === "." && JAVA_IDENTIFIER.test(tokens[start - 2]?.text ?? "")) start -= 2;
		return start;
	}

	function afterAnnotationName(tokens, index) {
		const start = qualifiedStart(tokens, index - 1);
		return JAVA_IDENTIFIER.test(tokens[index - 1]?.text ?? "") && tokens[start - 1]?.text === "@";
	}

	function memberLevel(tokens, type) {
		const indexes = new Set();
		for (let i = type.open + 1; i < type.close; i++) {
			indexes.add(i);
			if (tokens[i].pair > i) i = tokens[i].pair;
		}
		return indexes;
	}

	function insideImport(tokens, index) {
		for (let i = index - 1; i >= 0 && ![";", "{", "}"].includes(tokens[i].text); i--) {
			if (tokens[i].text === "import") return true;
		}
		return false;
	}

	function qualifiedPrefix(tokens, index) {
		const parts = [];
		for (let i = index - 1; i >= 1 && tokens[i].text === "." && JAVA_IDENTIFIER.test(tokens[i - 1].text); i -= 2)
			parts.unshift(tokens[i - 1].text);
		return parts.join(".");
	}

	function addDebugEdit(tokens, type, flag, edits) {
		for (let i = type.open + 1; i < type.close; i++) {
			if (tokens[i].pair > i) {
				i = tokens[i].pair;
				continue;
			}
			if (
				tokens[i].text !== "boolean" ||
				!JAVA_IDENTIFIER.test(tokens[i + 1]?.text ?? "") ||
				tokens[i + 2]?.text === "("
			)
				continue;
			for (let j = i + 1; j < type.close; j++) {
				const token = tokens[j];
				if (token.text === ";" || token.text === "{") break;
				if (token.pair > j) {
					j = token.pair;
					continue;
				}
				if (
					(j === i + 1 || tokens[j - 1].text === ",") &&
					token.text === flag &&
					tokens[j + 1]?.text === "=" &&
					tokens[j + 2]?.text === "true" &&
					[",", ";"].includes(tokens[j + 3]?.text)
				) {
					edits.push({start: tokens[j + 2].start, end: tokens[j + 2].end, text: "false"});
					return;
				}
			}
		}
	}

	function transformJavaForSubmission(originalCode, options = {}) {
		const renameMain = options.renameMain !== false;
		if (!renameMain && !options.debugFlag) return {sourceCode: originalCode, issue: null};
		const source = normalizeNewlines(originalCode);
		const {tokens, complete} = scanJava(source);
		const failure = (issue) => ({sourceCode: originalCode, issue});
		if (!complete) return failure("unsupportedSyntax");
		const edits = [];
		let packageName = "";
		let stringShadowed = false;
		for (let i = 0; i < tokens.length; i++) {
			const word = tokens[i].text;
			if (word === "package") {
				const declaration = qualifiedName(tokens, i + 1);
				if (!declaration || declaration.name.endsWith(".*")) return failure("unsupportedSyntax");
				packageName = declaration.name;
				const end = tokens[declaration.end].end;
				if (renameMain)
					edits.push({
						start: tokens[i].start,
						end:
							source[end] ===
							`
`
								? end + 1
								: end,
						text: "",
					});
			}
			if (word === "import") {
				const declaration = qualifiedName(tokens, i + (tokens[i + 1]?.text === "static" ? 2 : 1));
				if (declaration?.name.endsWith(".String") && declaration.name !== "java.lang.String")
					stringShadowed = true;
			}
			if (word === "String" && (TYPE_KEYWORDS.has(tokens[i - 1]?.text) || declaresStringParameter(tokens, i)))
				stringShadowed = true;
		}
		const candidates = topLevelTypes(tokens).filter((type) => declaresMain(tokens, type, stringShadowed));
		const type =
			candidates.length === 1
				? candidates[0]
				: candidates.find(({nameIndex}) => tokens[nameIndex].text === "Main");
		if (!type) return failure(candidates.length === 0 ? "mainNotFound" : "ambiguousMain");
		const issue = renameMain ? addRenameEdits(tokens, type, packageName, edits) : null;
		if (issue) return failure(issue);
		if (options.debugFlag) addDebugEdit(tokens, type, options.debugFlag, edits);
		const result = [];
		let cursor = 0;
		for (const edit of edits.sort((a, b) => a.start - b.start)) {
			if (edit.start < cursor) return failure("ambiguousReference");
			result.push(source.slice(cursor, edit.start), edit.text);
			cursor = edit.end;
		}
		result.push(source.slice(cursor));
		return {sourceCode: result.join(""), issue: null};
	}

	// ../shared/src/json.ts
	function safeJsonParse(text, fallback) {
		if (typeof text !== "string") return fallback;
		try {
			return JSON.parse(text);
		} catch {
			return fallback;
		}
	}

	function parseStoredObject(raw) {
		const value = typeof raw === "string" ? safeJsonParse(raw, null) : raw;
		return isPlainObject(value) ? value : {};
	}

	// ../shared/src/laps.ts
	function formatElapsed(seconds) {
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
	}

	function lapTimes(solvedAt) {
		const order = solvedAt
			.flatMap((time, index) => (time === null ? [] : [{time, index}]))
			.sort((a, b) => a.time - b.time);
		const laps = solvedAt.map(() => null);
		let previous = 0;
		for (const {time, index} of order) {
			laps[index] = time - previous;
			previous = time;
		}
		return laps;
	}

	// ../shared/src/local-runner.ts
	function includesSubmissionHeader(code, header, offset = 0) {
		if (!header.trim()) return true;
		const end = offset + header.length;
		return (
			code.startsWith(header, offset) &&
			(end === code.length ||
				code[end] ===
					`
` ||
				code.startsWith(
					`\r
`,
					end,
				))
		);
	}

	function isHttpUrl(value) {
		return /^https?:\/\//.test(value);
	}

	function toEasyTestStatus(status, exitCode = 0, stdoutTruncated = false) {
		switch (status) {
			case "success":
				if (exitCode !== 0) return "RE";
				return stdoutTruncated ? "OLE" : "OK";
			case "runtimeError":
				return "RE";
			case "timeLimitExceeded":
				return "TLE";
			case "compileError":
				return "CE";
			case "internalError":
			case "badRequest":
			default:
				return "IE";
		}
	}

	// ../shared/src/logger.ts
	var SEVERITY = {debug: 10, info: 20, warn: 30, error: 40, fatal: 50};

	function isLevelAtLeast(level, minLevel) {
		return SEVERITY[level] >= SEVERITY[minLevel];
	}

	class Logger {
		handlers;

		constructor(handlers = []) {
			this.handlers = [...handlers];
		}

		addHandler(handler) {
			this.handlers.push(handler);
		}

		debug(message, error) {
			this.log("debug", message, error);
		}

		info(message, error) {
			this.log("info", message, error);
		}

		warn(message, error) {
			this.log("warn", message, error);
		}

		error(message, error) {
			this.log("error", message, error);
		}

		fatal(message, error) {
			this.log("fatal", message, error);
		}

		log(level, message, error) {
			const record = {level, time: new Date(), message, error};
			for (const handler of this.handlers) {
				if (isLevelAtLeast(level, handler.minLevel)) handler.write(record);
			}
		}
	}

	// ../shared/src/version.ts
	function parseVersion(text) {
		return /^\d+(\.\d+)*$/.test(text) ? text.split(".").map(Number) : null;
	}

	function compareVersionNumbers(left, right) {
		for (let index = 0; index < Math.max(left.length, right.length); index++) {
			const difference = (left[index] ?? 0) - (right[index] ?? 0);
			if (difference !== 0) return difference;
		}
		return 0;
	}

	// CpToolkit/data/contest-links.yaml
	var contest_links_default = {
		lists: [
			[
				{
					title: "コンテスト情報",
					description: "過去(50件まで)、未来のコンテスト一覧",
					href: "https://atcoder.jp/contests",
				},
				{
					title: "ABC",
					subtitle: "AtCoder Beginner Contest",
					label: "初心者〜中級者向け",
					labelClass: "label-success",
					description: "初心者でも参加しやすい基礎コンテスト",
					href: "https://atcoder.jp/contests/archive?ratedType=1&category=0&keyword=",
				},
				{
					title: "ARC",
					subtitle: "AtCoder Regular Contest",
					label: "初級者〜上級者向け",
					labelClass: "label-primary",
					description: "より深い考察力を問うコンテスト",
					href: "https://atcoder.jp/contests/archive?ratedType=2&category=0&keyword=",
				},
				{
					title: "AGC",
					subtitle: "AtCoder Grand Contest",
					label: "世界ランカー向け",
					labelClass: "label-danger",
					description: "世界最高水準の問題をそろえたコンテスト",
					href: "https://atcoder.jp/contests/archive?ratedType=3&category=0&keyword=",
				},
			],
			[
				{
					title: "AHC",
					subtitle: "AtCoder Heuristic Contest",
					label: "最適化",
					labelClass: "label-warning",
					description: "最適解を求めることが困難な問題に対して、どれだけ良い解を求められるかを競うコンテスト",
					href: "https://atcoder.jp/contests/archive?ratedType=4&category=0&keyword=",
				},
			],
		],
	};
	// CpToolkit/data/contests.yaml
	var contests_default = {
		regularPrefixes: ["abc", "arc", "agc", "ahc", "past", "joi", "jag"],
		permanentPrefixes: ["practice", "APG4b", "abs", "practice2", "typical90", "math-and-algorithm", "tessoku-book"],
		titleSeries: [
			{
				prefix: "abc",
				numbered: true,
			},
			{
				prefix: "arc",
				numbered: true,
			},
			{
				prefix: "agc",
				numbered: true,
			},
			{
				prefix: "adt",
				numbered: false,
			},
			{
				prefix: "awc",
				numbered: true,
			},
			{
				prefix: "ahc",
				numbered: true,
			},
			{
				prefix: "past",
				numbered: true,
			},
			{
				prefix: "joi",
				numbered: false,
			},
			{
				prefix: "jag",
				numbered: false,
			},
		],
		lapExcludedPrefixes: ["ahc"],
		maxTabsAtOnce: 20,
		taskCacheDays: 10,
		latest: {
			menuTargets: [
				"#navbar-collapse .navbar-nav:not(.navbar-right)",
				"#header .header-sub_page",
				"#header .header-page",
			],
			cacheMinutes: 60,
		},
	};
	// CpToolkit/data/languages.yaml
	var languages_default = {
		comments: {
			c: {
				line: "//",
				open: "/*",
				close: "*/",
			},
			slash: {
				line: "//",
			},
			hash: {
				line: "#",
			},
			dash: {
				line: "--",
			},
			semicolon: {
				line: ";",
			},
			percent: {
				line: "%",
			},
			ruby: {
				line: "#",
				open: "=begin",
				close: "=end",
			},
			haskell: {
				line: "--",
				open: "{-",
				close: "-}",
			},
			lua: {
				line: "--",
				open: "--[[",
				close: "]]",
			},
			nim: {
				line: "#",
				open: "#[",
				close: "]#",
			},
			julia: {
				line: "#",
				open: "#=",
				close: "=#",
			},
			ocaml: {
				open: "(*",
				close: "*)",
			},
			fsharp: {
				line: "//",
				open: "(*",
				close: "*)",
			},
			lisp: {
				line: ";",
				open: "#|",
				close: "|#",
			},
			pascal: {
				line: "//",
				open: "{",
				close: "}",
			},
			prolog: {
				line: "%",
				open: "/*",
				close: "*/",
			},
			fortran: {
				line: "!",
			},
			basic: {
				line: "'",
			},
			php: {
				line: "//",
				open: "/*",
				close: "*/",
				preamble: "^<\\?(php)?[^\\n]*\\n",
				trailer: "\\?>\\s*$",
			},
		},
		families: [
			{
				id: "cpp",
				name: "C++",
				match: ["^C\\+\\+", "G\\+\\+", "Clang\\+\\+", "Visual C\\+\\+", "^cLay"],
				comment: "c",
			},
			{
				id: "csharp",
				name: "C#",
				match: ["^C#"],
				comment: "c",
			},
			{
				id: "c",
				name: "C",
				match: ["^C\\d*(\\s|\\(|$)", "GCC C\\d"],
				comment: "c",
			},
			{
				id: "python2",
				name: "Python2",
				match: ["^Python ?2", "^PyPy ?2"],
				comment: "hash",
			},
			{
				id: "python3",
				name: "Python3",
				match: ["^Python", "^PyPy", "^CPython"],
				comment: "hash",
			},
			{
				id: "java",
				name: "Java",
				match: ["^Java(?!Script)"],
				comment: "c",
			},
			{
				id: "javascript",
				name: "JavaScript",
				match: ["^JavaScript", "^Node\\.js"],
				comment: "c",
			},
			{
				id: "typescript",
				name: "TypeScript",
				match: ["^TypeScript"],
				comment: "c",
			},
			{
				id: "kotlin",
				name: "Kotlin",
				match: ["^Kotlin"],
				comment: "c",
			},
			{
				id: "rust",
				name: "Rust",
				match: ["^Rust"],
				comment: "c",
			},
			{
				id: "go",
				name: "Go",
				match: ["^Go\\b"],
				comment: "c",
			},
			{
				id: "ruby",
				name: "Ruby",
				match: ["^Ruby"],
				comment: "ruby",
			},
			{
				id: "haskell",
				name: "Haskell",
				match: ["^Haskell"],
				comment: "haskell",
			},
			{
				id: "d",
				name: "D",
				match: ["^D(\\s|\\(|$)"],
				comment: "c",
			},
			{
				id: "scala",
				name: "Scala",
				match: ["^Scala"],
				comment: "c",
			},
			{
				id: "swift",
				name: "Swift",
				match: ["^Swift"],
				comment: "c",
			},
			{
				id: "php",
				name: "PHP",
				match: ["^PHP"],
				comment: "php",
			},
			{
				id: "perl",
				name: "Perl",
				match: ["^Perl"],
				comment: "hash",
			},
			{
				id: "bash",
				name: "Bash",
				match: ["^Bash"],
				comment: "hash",
			},
			{
				id: "lua",
				name: "Lua",
				match: ["^Lua"],
				comment: "lua",
			},
			{
				id: "nim",
				name: "Nim",
				match: ["^Nim"],
				comment: "nim",
			},
			{
				id: "ocaml",
				name: "OCaml",
				match: ["^OCaml"],
				comment: "ocaml",
			},
			{
				id: "crystal",
				name: "Crystal",
				match: ["^Crystal"],
				comment: "hash",
			},
			{
				id: "julia",
				name: "Julia",
				match: ["^Julia"],
				comment: "julia",
			},
			{
				id: "elixir",
				name: "Elixir",
				match: ["^Elixir"],
				comment: "hash",
			},
			{
				id: "erlang",
				name: "Erlang",
				match: ["^Erlang"],
				comment: "percent",
			},
			{
				id: "clojure",
				name: "Clojure",
				match: ["^Clojure"],
				comment: "semicolon",
			},
			{
				id: "fsharp",
				name: "F#",
				match: ["^F#"],
				comment: "fsharp",
			},
			{
				id: "scheme",
				name: "Scheme",
				match: ["^Scheme"],
				comment: "lisp",
			},
			{
				id: "lisp",
				name: "Lisp",
				match: ["Lisp"],
				comment: "lisp",
			},
			{
				id: "pascal",
				name: "Pascal",
				match: ["Pascal", "^Delphi"],
				comment: "pascal",
			},
			{
				id: "fortran",
				name: "Fortran",
				match: ["^Fortran", "^FORTRAN"],
				comment: "fortran",
			},
			{
				id: "cobol",
				name: "COBOL",
				match: ["^COBOL"],
			},
			{
				id: "objective-c",
				name: "Objective-C",
				match: ["^Objective-C"],
				comment: "c",
			},
			{
				id: "basic",
				name: "Visual Basic",
				match: ["^Visual Basic", "^Basic"],
				comment: "basic",
			},
			{
				id: "dart",
				name: "Dart",
				match: ["^Dart"],
				comment: "c",
			},
			{
				id: "zig",
				name: "Zig",
				match: ["^Zig"],
				comment: "slash",
			},
			{
				id: "r",
				name: "R",
				match: ["^R(\\s|\\(|$)"],
				comment: "hash",
			},
			{
				id: "awk",
				name: "Awk",
				match: ["^AWK", "^Awk", "Awk"],
				comment: "hash",
			},
			{
				id: "sed",
				name: "Sed",
				match: ["^Sed", "^sed"],
				comment: "hash",
			},
			{
				id: "fish",
				name: "Fish",
				match: ["^Fish", "^fish"],
				comment: "hash",
			},
			{
				id: "powershell",
				name: "PowerShell",
				match: ["^PowerShell"],
				comment: "hash",
			},
			{
				id: "raku",
				name: "Raku",
				match: ["^Raku"],
				comment: "hash",
			},
			{
				id: "sagemath",
				name: "SageMath",
				match: ["^Sage"],
				comment: "hash",
			},
			{
				id: "octave",
				name: "Octave",
				match: ["^Octave"],
				comment: "percent",
			},
			{
				id: "prolog",
				name: "Prolog",
				match: ["Prolog"],
				comment: "prolog",
			},
			{
				id: "ada",
				name: "Ada",
				match: ["^Ada"],
				comment: "dash",
			},
			{
				id: "lean",
				name: "Lean",
				match: ["^Lean"],
				comment: "dash",
			},
			{
				id: "text",
				name: "Text",
				match: ["^Text"],
			},
		],
	};
	// CpToolkit/data/libraries.yaml
	var libraries_default = {
		katexScript: {
			url: "https://cdn.jsdelivr.net/npm/katex@0.19.4/dist/katex.min.js",
			integrity: "sha384-thazbaCpP+I6tVPDyFZFqjnu9Pqd1h2QBusTc8yYsmRgA5X1x4igiZRq5vt5BxU5",
		},
		katexAutoRender: {
			url: "https://cdn.jsdelivr.net/npm/katex@0.19.4/dist/contrib/auto-render.min.js",
			integrity: "sha384-bjyGPfbij8/NDKJhSGZNP/khQVgtHUE5exjm4Ydllo42FwIgYsdLO2lXGmRBf5Mz",
		},
		katexStylesheet: {
			url: "https://cdn.jsdelivr.net/npm/katex@0.19.4/dist/katex.min.css",
			integrity: "sha384-nlzWi9YwcXO4IOKWHnKc+U6Uh754Ql8KWUBUwJPgFpqCR0ChfpE448iLCZAkLg3z",
		},
		prettify: {
			url: "https://cdn.jsdelivr.net/gh/google/code-prettify@e006587b4a893f0281e9dc9a53001c7ed584d4e7/loader/prettify.js",
			integrity: "sha384-KlbExXRJYYILJYRAJR121vJXgBDx+puqf1yjznMcTt7C5njwQajOLFwk6pMafFnX",
		},
		prettifyStylesheet: {
			url: "https://cdn.jsdelivr.net/gh/google/code-prettify@e006587b4a893f0281e9dc9a53001c7ed584d4e7/loader/prettify.css",
			integrity: "sha384-tGeLopS7aWCwgeqg+ah7c+iI19JU3teQPshyaQVybvOMRravAVLscwoeT4HPsfoW",
		},
	};
	// CpToolkit/data/rating.yaml
	var rating_default = {
		tiers: [
			{
				min: 0,
				color: "#808080",
				alpha: 0.15,
				className: "user-gray",
			},
			{
				min: 400,
				color: "#804000",
				alpha: 0.15,
				className: "user-brown",
			},
			{
				min: 800,
				color: "#008000",
				alpha: 0.15,
				className: "user-green",
			},
			{
				min: 1200,
				color: "#00C0C0",
				alpha: 0.2,
				className: "user-cyan",
			},
			{
				min: 1600,
				color: "#0000FF",
				alpha: 0.1,
				className: "user-blue",
			},
			{
				min: 2000,
				color: "#C0C000",
				alpha: 0.25,
				className: "user-yellow",
			},
			{
				min: 2400,
				color: "#FF8000",
				alpha: 0.2,
				className: "user-orange",
			},
			{
				min: 2800,
				color: "#FF0000",
				alpha: 0.1,
				className: "user-red",
			},
		],
		crownMin: 3200,
	};
	// CpToolkit/data/runners.yaml
	var runners_default = {
		order: ["local", "browser", "godbolt", "judge0", "paiza", "judge", "wandbox"],
		defaults: {
			default: ["local", "browser", "godbolt", "judge", "paiza", "judge0", "wandbox"],
			c: ["local", "godbolt", "judge", "judge0", "paiza", "wandbox"],
			cpp: ["local", "godbolt", "judge", "judge0", "paiza", "wandbox"],
			csharp: ["local", "godbolt", "judge", "paiza", "judge0", "wandbox"],
			go: ["local", "judge", "judge0", "godbolt", "paiza", "wandbox"],
			java: ["local", "godbolt", "judge", "paiza", "judge0", "wandbox"],
			javascript: ["local", "judge0", "judge", "paiza", "wandbox", "browser"],
			kotlin: ["local", "godbolt", "judge", "judge0", "paiza", "wandbox"],
			python3: ["local", "browser", "godbolt", "judge0", "judge", "paiza", "wandbox"],
			ruby: ["local", "godbolt", "judge", "paiza", "judge0", "wandbox", "browser"],
			rust: ["local", "godbolt", "judge", "judge0", "paiza", "wandbox"],
			typescript: ["local", "judge", "judge0", "wandbox", "browser"],
		},
		siteDefaults: {
			aoj: {
				csharp: ["local", "paiza", "judge0", "godbolt", "wandbox"],
				go: ["local", "paiza", "judge0", "godbolt", "wandbox"],
				java: ["local", "judge0", "paiza", "godbolt", "wandbox"],
				javascript: ["local", "paiza", "judge0", "wandbox", "browser"],
				kotlin: ["local", "paiza", "judge0", "godbolt", "wandbox"],
				python3: ["local", "browser", "paiza", "godbolt", "judge0", "wandbox"],
				ruby: ["local", "judge0", "paiza", "godbolt", "wandbox", "browser"],
				rust: ["local", "judge0", "godbolt", "paiza", "wandbox"],
			},
			codeforces: {
				javascript: ["local", "paiza", "judge0", "wandbox", "browser"],
			},
			libraryChecker: {
				go: ["local", "paiza", "judge0", "godbolt", "wandbox"],
				java: ["local", "judge0", "paiza", "godbolt", "wandbox"],
				python3: ["local", "browser", "paiza", "godbolt", "judge0", "wandbox"],
				ruby: ["local", "judge0", "paiza", "godbolt", "wandbox", "browser"],
			},
		},
		maxRetry: 3,
		connect: [
			"localhost",
			"127.0.0.1",
			"api.paiza.io",
			"wandbox.org",
			"ce.judge0.com",
			"godbolt.org",
			"cdn.jsdelivr.net",
		],
		servers: [
			{
				api: "judge0",
				url: "https://ce.judge0.com",
				options: {
					c: "-std=gnu2x -O2 -lm",
					cpp: "-std=gnu++23 -O2",
					rust: "--edition 2024 -C opt-level=3",
				},
				compilers: {
					c: "103",
					cpp: "105",
					csharp: "51",
					java: "91",
					python3: "109",
					python2: "70",
					javascript: "102",
					typescript: "101",
					rust: "108",
					go: "107",
					kotlin: "111",
					ruby: "72",
					bash: "46",
					basic: "47",
					clojure: "86",
					cobol: "77",
					lisp: "55",
					dart: "90",
					d: "56",
					elixir: "57",
					erlang: "58",
					fsharp: "87",
					fortran: "59",
					haskell: "61",
					lua: "64",
					"objective-c": "79",
					ocaml: "65",
					octave: "66",
					pascal: "67",
					perl: "85",
					php: "98",
					prolog: "69",
					r: "99",
					scala: "112",
					swift: "83",
				},
				names: {
					c: "C23 (GCC 14.1)",
					cpp: "C++23 (GCC 14.1)",
					csharp: "C# (Mono 6.6)",
					java: "Java 17",
					python3: "Python 3.13",
					python2: "Python 2.7",
					javascript: "JavaScript (Node.js 22)",
					typescript: "TypeScript 5.6",
					rust: "Rust 1.85",
					go: "Go 1.23",
					kotlin: "Kotlin 2.1",
					ruby: "Ruby 2.7",
					bash: "Bash 5.0",
					basic: "BASIC (FreeBASIC 1.07)",
					clojure: "Clojure 1.10",
					cobol: "COBOL (GnuCOBOL 2.2)",
					lisp: "Common Lisp (SBCL 2.0)",
					dart: "Dart 2.19",
					d: "D (DMD 2.089)",
					elixir: "Elixir 1.9",
					erlang: "Erlang (OTP 22)",
					fsharp: "F# (.NET Core 3.1)",
					fortran: "Fortran (GFortran 9.2)",
					haskell: "Haskell (GHC 8.8)",
					lua: "Lua 5.3",
					"objective-c": "Objective-C (Clang 7.0)",
					ocaml: "OCaml 4.09",
					octave: "Octave 5.1",
					pascal: "Pascal (FPC 3.0)",
					perl: "Perl 5.28",
					php: "PHP 8.3",
					prolog: "Prolog (GNU Prolog 1.4)",
					r: "R 4.4",
					scala: "Scala 3.4",
					swift: "Swift 5.2",
				},
			},
			{
				api: "godbolt",
				url: "https://godbolt.org",
				options: {
					c: "-std=gnu2x -O2 -lm",
					cpp: "-std=gnu++23 -O2",
					rust: "--edition 2024 -C opt-level=3",
				},
				compilers: {
					c: "cg142",
					cpp: "g152",
					csharp: "dotnet90csharpcoreclr",
					go: "gl1257",
					java: "java2402",
					kotlin: "kotlinc2210",
					python3: "python313",
					ruby: "ruby347",
					rust: "r1890",
				},
				names: {
					c: "C23 (GCC 14.2)",
					cpp: "C++23 (GCC 15.2)",
					csharp: "C# (.NET 9.0)",
					go: "Go 1.25",
					java: "Java 24",
					kotlin: "Kotlin 2.2",
					python3: "Python 3.13",
					ruby: "Ruby 3.4",
					rust: "Rust 1.89",
				},
			},
		],
		paiza: {
			apiBase: "https://api.paiza.io/runners",
			languages: [
				{
					family: "c",
					language: "c",
					label: "C17 (Clang 14)",
				},
				{
					family: "cpp",
					language: "cpp",
					label: "C++20 (Clang 18)",
				},
				{
					family: "java",
					language: "java",
					label: "Java 18",
				},
				{
					family: "go",
					language: "go",
					label: "Go 1.19",
				},
				{
					family: "csharp",
					language: "csharp",
					label: "C# (Mono 6.8)",
				},
				{
					family: "python3",
					language: "python3",
					label: "Python 3.11",
				},
				{
					family: "bash",
					language: "bash",
					label: "Bash 5.2",
				},
				{
					family: "clojure",
					language: "clojure",
					label: "Clojure 1.11",
				},
				{
					family: "d",
					language: "d",
					label: "D (LDC, D 2.097)",
				},
				{
					family: "erlang",
					language: "erlang",
					label: "Erlang (OTP 25)",
				},
				{
					family: "elixir",
					language: "elixir",
					label: "Elixir 1.12",
				},
				{
					family: "fsharp",
					language: "fsharp",
					label: "F# (Interactive, Mono 6.8)",
				},
				{
					family: "haskell",
					language: "haskell",
					label: "Haskell (GHC 9.4)",
				},
				{
					family: "javascript",
					language: "javascript",
					label: "JavaScript (Node.js 16)",
				},
				{
					family: "kotlin",
					language: "kotlin",
					label: "Kotlin 1.7",
				},
				{
					family: "objective-c",
					language: "objective-c",
					label: "Objective-C (GCC 13.3)",
				},
				{
					family: "perl",
					language: "perl",
					label: "Perl 5.38",
				},
				{
					family: "php",
					language: "php",
					label: "PHP 8.1",
				},
				{
					family: "ruby",
					language: "ruby",
					label: "Ruby 3.1",
				},
				{
					family: "rust",
					language: "rust",
					label: "Rust 1.75",
				},
				{
					family: "scala",
					language: "scala",
					label: "Scala 2.13",
				},
				{
					family: "scheme",
					language: "scheme",
					label: "Scheme (Gauche 0.9)",
				},
				{
					family: "swift",
					language: "swift",
					label: "Swift 5.10",
				},
				{
					family: "basic",
					language: "vb",
					label: "Visual Basic (Mono 6.8)",
				},
				{
					family: "cobol",
					language: "cobol",
					label: "COBOL - Free (GnuCOBOL 3.1)",
				},
			],
		},
		wandbox: {
			families: [
				"c",
				"cpp",
				"csharp",
				"erlang",
				"elixir",
				"haskell",
				"d",
				"java",
				"rust",
				"python3",
				"ruby",
				"scala",
				"javascript",
				"swift",
				"perl",
				"php",
				"lua",
				"pascal",
				"lisp",
				"ocaml",
				"go",
				"bash",
				"crystal",
				"nim",
				"r",
				"typescript",
				"julia",
				"zig",
			],
			listUrl: "https://wandbox.org/api/list.json",
			compileUrl: "https://wandbox.org/api/compile.json",
			cacheHours: 24,
			cppStandard: "-std=gnu++2b",
			aclBaseUrl: "https://cdn.jsdelivr.net/gh/atcoder/ac-library@864245a00b00dd008d1abfdc239618fdb7d139da/",
		},
		browser: {
			javascript: {
				name: "JavaScript",
				engine: "Browser",
			},
			typescript: {
				name: "TypeScript 5.9",
				engine: "Browser",
				url: "https://cdn.jsdelivr.net/npm/typescript@5.9.3/lib/typescript.js",
				integrity: "sha384-Yg0BGB+SQCw1lz4F661kuVHS51P4j4dWPI8RCyS0Q2QEsFz+7dpr8bpy8trhXITY",
			},
			ruby: {
				name: "Ruby 3.4",
				engine: "ruby.wasm",
				scriptUrl: "https://cdn.jsdelivr.net/npm/@ruby/wasm-wasi@2.11.1/dist/browser.umd.js",
				scriptIntegrity: "sha384-YkCYCojJgYcuGl22Nmu5a15tRO9s7tGHz9YgUSlbsXjW8LG0lGPLbU7XRaHyEJ3K",
				wasmUrl: "https://cdn.jsdelivr.net/npm/@ruby/3.4-wasm-wasi@2.11.1/dist/ruby+stdlib.wasm",
				wasmIntegrity: "sha384-rCajTxdccmobs+ONd0iCpI8BBoJ9QJu/bdz+mjNJRoOMeHToXaK5JGNDKPn49y/2",
			},
		},
		pyodide: {
			name: "Python 3.13",
			baseUrl: "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/",
			integrity: "sha384-VR47TfKeAmT7vMej7bwOVg0tHTQLLGMSIpsXtFMCZG5OpKZSIXoSLtGY//qHcxc6",
		},
	};
	// CpToolkit/data/statement.yaml
	var statement_default = {
		targetHeadings: ["問題文", "Problem Statement", "制約", "Constraints"],
		sampleHeadings: ["入力例", "出力例", "Sample Input", "Sample Output", "Input Example", "Output Example"],
		toolHeadings: ["ツール", "Tools"],
		timeLimitKeywords: ["Time Limit", "実行時間制限"],
		memoryLimitKeywords: ["Memory Limit", "メモリ制限"],
		commonTimeLimit: 2,
		commonMemoryLimit: 1024,
		skipTags: ["SCRIPT", "STYLE", "CODE", "PRE", "VAR", "KBD", "SAMP"],
	};
	// CpToolkit/data/tessoku.yaml
	var tessoku_default = {
		difficulties: {
			A01: 1,
			A02: 1,
			A03: 1,
			A04: 2,
			A05: 2,
			A06: 2,
			A07: 3,
			A08: 4,
			A09: 4,
			A10: 4,
			A11: 2,
			A12: 3,
			A13: 4,
			A14: 5,
			A15: 3,
			A16: 2,
			A17: 3,
			A18: 3,
			A19: 3,
			A20: 4,
			A21: 4,
			A22: 4,
			A23: 5,
			A24: 5,
			A25: 3,
			A26: 2,
			A27: 2,
			A28: 2,
			A29: 3,
			A30: 4,
			A31: 2,
			A32: 3,
			A33: 5,
			A34: 6,
			A35: 4,
			A36: 2,
			A37: 2,
			A38: 3,
			A39: 3,
			A40: 3,
			A41: 3,
			A42: 4,
			A43: 4,
			A44: 3,
			A45: 5,
			A46: 3,
			A49: 6,
			A50: 5,
			A51: 2,
			A52: 2,
			A53: 2,
			A54: 2,
			A55: 4,
			A56: 5,
			A57: 5,
			A58: 5,
			A59: 5,
			A60: 4,
			A61: 2,
			A62: 3,
			A63: 3,
			A64: 4,
			A65: 4,
			A66: 3,
			A67: 5,
			A68: 6,
			A69: 6,
			A70: 5,
			A71: 3,
			A72: 4,
			A73: 5,
			A74: 5,
			A75: 6,
			A76: 4,
			A77: 4,
			B01: 1,
			B02: 1,
			B03: 2,
			B04: 2,
			B06: 2,
			B07: 3,
			B08: 4,
			B09: 4,
			B11: 3,
			B12: 4,
			B13: 4,
			B14: 5,
			B16: 2,
			B17: 3,
			B18: 4,
			B19: 4,
			B20: 6,
			B21: 6,
			B22: 3,
			B23: 5,
			B24: 5,
			B26: 2,
			B27: 2,
			B28: 2,
			B29: 3,
			B30: 4,
			B31: 3,
			B32: 4,
			B33: 6,
			B34: 5,
			B36: 2,
			B37: 5,
			B38: 4,
			B39: 3,
			B40: 3,
			B41: 3,
			B42: 5,
			B43: 2,
			B44: 3,
			B45: 2,
			B51: 4,
			B52: 3,
			B53: 4,
			B54: 2,
			B55: 4,
			B56: 5,
			B57: 5,
			B58: 6,
			B59: 5,
			B61: 2,
			B62: 4,
			B63: 4,
			B64: 4,
			B65: 4,
			B66: 5,
			B67: 5,
			B68: 7,
			B69: 6,
			C01: 1,
			C02: 10,
			C03: 20,
			C04: 20,
			C05: 30,
			C06: 40,
			C07: 45,
			C08: 50,
			C09: 55,
			C10: 65,
			C11: 70,
			C12: 70,
			C13: 75,
			C14: 75,
			C15: 85,
			C16: 85,
			C17: 90,
			C18: 95,
			C19: 95,
			C20: 99,
		},
	};
	// CpToolkit/data/update.yaml
	var update_default = {
		checkIntervalHours: 24,
		connect: ["raw.githubusercontent.com", "update.greasyfork.org"],
	};

	// CpToolkit/src/catalog/tables.ts
	var languageCatalog = languages_default;
	var updateCatalog = update_default;
	var runnerCatalog = runners_default;

	function defaultRunnerOrder(family, site) {
		const {defaults, siteDefaults} = runnerCatalog;
		const overrides = site && Object.hasOwn(siteDefaults, site) ? siteDefaults[site] : undefined;
		const own = (table) => (family !== null && table && Object.hasOwn(table, family) ? table[family] : undefined);
		return own(overrides) ?? own(defaults) ?? defaults.default;
	}

	var statementCatalog = statement_default;
	var contestCatalog = contests_default;
	var ratingScale = rating_default;
	var contestLinks = contest_links_default.lists;
	var tessokuDifficulties = tessoku_default.difficulties;
	var libraries = libraries_default;

	// CpToolkit/src/domain/page/route.ts
	function usesSnippets({variables}) {
		return variables !== undefined;
	}

	var SUBMISSION_ROUTES = [
		"atcoder:task",
		"atcoder:submit",
		"atcoder:customTest",
		"codeforces:page",
		"aoj:page",
		"libraryChecker:page",
		"paiza:page",
		"yukicoder:problem",
	];
	var PATH_AND_QUERY_PATTERN = /^[a-z]+:\/\/[^/?#]+([^#]*)/i;
	var CONTEST_PATH_PATTERN = /^\/contests\/([^/?#]+)/;

	function contestIdOf(pathname) {
		return CONTEST_PATH_PATTERN.exec(pathname)?.[1];
	}

	function matchPatternToRegExp(pattern) {
		const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*");
		return new RegExp(`^${escaped}$`);
	}

	function matchPage(judges, href) {
		const judge = judges.find(({matches}) => matches.some((pattern) => matchPatternToRegExp(pattern).test(href)));
		if (!judge) return null;
		const pathAndQuery = PATH_AND_QUERY_PATTERN.exec(href)?.[1] || "/";
		const routeIds = Object.entries(judge.routes)
			.filter(([, pattern]) => new RegExp(pattern).test(pathAndQuery))
			.map(([name]) => `${judge.id}:${name}`);
		return {judge, routeIds: new Set(routeIds)};
	}

	// CpToolkit/src/domain/settings/shortcut.ts
	var MODIFIERS2 = ["Ctrl", "Shift", "Alt", "Cmd"];
	var MODIFIER_ALIASES = {
		ctrl: "Ctrl",
		shift: "Shift",
		alt: "Alt",
		option: "Alt",
		cmd: "Cmd",
		command: "Cmd",
	};
	var NAMED_KEYS = {
		enter: "Enter",
		escape: "Escape",
		esc: "Escape",
		space: " ",
		tab: "Tab",
		backspace: "Backspace",
		delete: "Delete",
		arrowleft: "ArrowLeft",
		left: "ArrowLeft",
		arrowright: "ArrowRight",
		right: "ArrowRight",
		arrowup: "ArrowUp",
		up: "ArrowUp",
		arrowdown: "ArrowDown",
		down: "ArrowDown",
	};
	var LEGACY_NO_SHORTCUT = "none";
	var SETTING_KEY_NAMES = {
		" ": "Space",
		ArrowLeft: "Left",
		ArrowRight: "Right",
		ArrowUp: "Up",
		ArrowDown: "Down",
	};

	function normalizeShortcut(text) {
		const parts = text.split("+");
		const last = parts.pop() ?? "";
		const key = last === " " ? "Space" : last.trim();
		const modifiers = readModifiers(parts.map((part) => part.trim()));
		if (!modifiers) return null;
		const named = NAMED_KEYS[key.toLowerCase()];
		const normalizedKey =
			named ??
			(/^\S$/u.test(key) ? key.toUpperCase() : /^F([1-9]|1[0-2])$/i.test(key) ? key.toUpperCase() : null);
		if (!normalizedKey) return null;
		return [...modifiers, normalizedKey].join("+");
	}

	function readModifiers(parts) {
		const modifiers = new Set();
		for (const part of parts) {
			const modifier = MODIFIER_ALIASES[part.toLowerCase()];
			if (!modifier) return null;
			modifiers.add(modifier);
		}
		return MODIFIERS2.filter((name) => modifiers.has(name));
	}

	function normalizeModifiers(text) {
		const modifiers = readModifiers(text.split("+").map((part) => part.trim()));
		return modifiers && modifiers.length > 0 ? modifiers.join("+") : null;
	}

	function readShortcutSetting(text) {
		if (isUnused(text)) return "";
		const combo = normalizeShortcut(text);
		if (combo === null) return;
		const parts = combo.split("+");
		const key = parts.pop() ?? "";
		return [...parts, SETTING_KEY_NAMES[key] ?? key].join("+");
	}

	function readModifierSetting(text) {
		return isUnused(text) ? "" : (normalizeModifiers(text) ?? undefined);
	}

	function isUnused(text) {
		return text === "" || text.toLowerCase() === LEGACY_NO_SHORTCUT;
	}

	function matchesShortcut(value, pressed, suffixes) {
		if (!suffixes) return value !== "" && normalizeShortcut(value) === pressed;
		const modifiers = normalizeModifiers(value);
		return (
			modifiers !== null &&
			(pressed === modifiers || suffixes.some((suffix) => pressed === `${modifiers}+${suffix}`))
		);
	}

	// CpToolkit/src/domain/settings/option.ts
	var SHORT_HEX_COLOR_PATTERN = /^#[0-9a-f]{3}$/;
	var HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/;

	function normalizeColor(value) {
		if (typeof value !== "string") return;
		const color = value.trim().toLowerCase();
		if (HEX_COLOR_PATTERN.test(color)) return color;
		if (!SHORT_HEX_COLOR_PATTERN.test(color)) return;
		return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
	}

	var option = {
		boolean(defaultValue, label) {
			return {
				kind: "boolean",
				defaultValue,
				label,
				normalize: (value) => (typeof value === "boolean" ? value : undefined),
			};
		},
		text(defaultValue, label, {validate, invalidMessage, paired, placeholder} = {}) {
			return {
				kind: "text",
				defaultValue,
				label,
				...(invalidMessage !== undefined && {invalidMessage}),
				...(paired && {paired}),
				...(placeholder !== undefined && {placeholder}),
				normalize(value) {
					if (typeof value !== "string") return;
					const text = value.trim();
					return !validate || validate(text) ? text : undefined;
				},
			};
		},
		shortcut(defaultValue, label, {group, suffixes}) {
			const read = suffixes ? readModifierSetting : readShortcutSetting;
			return {
				kind: "shortcut",
				defaultValue,
				label,
				group,
				...(suffixes !== undefined && {suffixes}),
				normalize: (value) => (typeof value === "string" ? read(value.trim()) : undefined),
			};
		},
		color(defaultValue, label) {
			return {kind: "color", defaultValue, label, normalize: normalizeColor};
		},
		number(defaultValue, label, {min = -Infinity, max = Infinity, integer = false} = {}) {
			return {
				kind: "number",
				defaultValue,
				label,
				min,
				max,
				integer,
				normalize: (value) =>
					typeof value === "number" && value >= min && value <= max && (!integer || Number.isInteger(value))
						? value
						: undefined,
			};
		},
		select(defaultValue, label, choices) {
			return {
				kind: "select",
				defaultValue,
				label,
				choices,
				normalize: (value) => choices.find((choice) => choice.value === value)?.value,
			};
		},
	};

	function asButtons(definition, buttons) {
		return {...definition, buttons};
	}

	function onSites(definition, sites) {
		return {...definition, sites};
	}

	function shownWhen(definition, key, value) {
		return {...definition, shownWhen: {key, value}};
	}

	function sharedAcrossSites(definition) {
		return {...definition, shared: true};
	}

	function isOptionOnSite(definition, site) {
		return site === null || definition.sites === undefined || definition.sites.includes(site);
	}

	function normalizeOptions(schema, stored) {
		const source = parseStoredObject(stored);
		const entries = Object.entries(schema).map(([key, definition]) => {
			return [key, definition.normalize(source[key]) ?? definition.defaultValue];
		});
		return Object.fromEntries(entries);
	}

	// CpToolkit/src/domain/settings/toast-place.ts
	var TOAST_SETTINGS_ID = "toast";
	var PLACES = [
		{value: "top-left", label: "toast.topLeft"},
		{value: "top-right", label: "toast.topRight"},
		{value: "bottom-left", label: "toast.bottomLeft"},
		{value: "bottom-right", label: "toast.bottomRight"},
		{value: "off", label: "toast.off"},
	];
	var SIZES = [
		{value: "small", label: "toast.small"},
		{value: "normal", label: "toast.normal"},
		{value: "large", label: "toast.large"},
	];
	var toastPlaceOption = option.select("top-left", "toast.place", PLACES);
	var featureToastPlaceOption = option.select("inherit", "toast.place", [
		{value: "inherit", label: "toast.inherit"},
		...PLACES,
	]);
	var replacedToastPlaceOption = option.select("inherit", "toast.place", [
		{value: "inherit", label: "toast.inherit"},
		...PLACES.filter(({value}) => value !== "off"),
		{value: "off", label: "toast.keepSite"},
	]);
	var featureToastSizeOption = option.select("inherit", "toast.size", [
		{value: "inherit", label: "toast.inherit"},
		...SIZES,
	]);
	var toastSettingsOptions = {
		place: toastPlaceOption,
		size: option.select("normal", "toast.size", SIZES),
		durationSeconds: option.number(5, "toast.duration", {min: 1, max: 60, integer: true}),
		successSound: option.boolean(false, "toast.successSound"),
		errorSound: option.boolean(false, "toast.errorSound"),
	};

	function readToastSettings(stored) {
		return normalizeOptions(toastSettingsOptions, stored);
	}

	// CpToolkit/src/application/feature/runtime.ts
	class FeatureRuntime {
		entries;
		listeners = new Set();
		dependencies;

		constructor(dependencies) {
			this.dependencies = dependencies;
			this.entries = dependencies.features.map((feature) => ({
				feature,
				status: {state: "pending"},
				active: false,
				dispose: undefined,
				appliedKey: "",
				baseline: null,
				queue: Promise.resolve(),
			}));
		}

		start() {
			for (const entry of this.entries) {
				entry.appliedKey = this.settingsKey(entry.feature);
				this.enqueue(entry, () => this.applyInitial(entry));
			}
			this.dependencies.settings.subscribe(() => this.applyChanges());
		}

		async settled() {
			await Promise.all(this.entries.map((entry) => entry.queue));
		}

		statusOf(featureId) {
			return this.entries.find(({feature}) => feature.id === featureId)?.status ?? {state: "outOfScope"};
		}

		subscribe(listener) {
			this.listeners.add(listener);
		}

		settingsKey({id, defaultEnabled, liveOptions}) {
			const {settings} = this.dependencies;
			return JSON.stringify(
				[settings.isEnabled(id, defaultEnabled), settings.storedOptions(id) ?? {}],
				(key, value) => (liveOptions.includes(key) ? undefined : value),
			);
		}

		isEnabled({id, defaultEnabled}) {
			return this.dependencies.settings.isEnabled(id, defaultEnabled);
		}

		isInScope({routes}) {
			const routeIds = this.dependencies.page?.routeIds;
			return routeIds !== undefined && routes.some((route) => routeIds.has(route));
		}

		enqueue(entry, task) {
			entry.queue = entry.queue.then(task);
		}

		applyChanges() {
			for (const entry of this.entries) {
				const key = this.settingsKey(entry.feature);
				if (key === entry.appliedKey) continue;
				entry.appliedKey = key;
				this.enqueue(entry, () => this.applyChange(entry, key));
			}
		}

		async applyInitial(entry) {
			const {feature} = entry;
			if (!this.isInScope(feature)) {
				this.setStatus(entry, {state: "outOfScope"});
			} else if (this.isEnabled(feature)) {
				await this.activate(entry);
			} else {
				this.setStatus(entry, {state: "disabled"});
			}
			entry.baseline = {key: entry.appliedKey, status: entry.status};
		}

		async applyChange(entry, key) {
			const {feature} = entry;
			if (key !== entry.appliedKey || !this.isInScope(feature)) return;
			if (!feature.live) {
				this.setStatus(entry, this.statusBeforeReload(entry, key));
				return;
			}
			this.deactivate(entry);
			if (this.isEnabled(feature)) await this.activate(entry);
			else this.setStatus(entry, {state: "disabled"});
		}

		statusBeforeReload({feature, baseline}, key) {
			if (baseline?.key === key) return baseline.status;
			const remainsDisabled = baseline?.status.state === "disabled" && !this.isEnabled(feature);
			return remainsDisabled ? {state: "disabled"} : {state: "reloadRequired"};
		}

		async activate(entry) {
			const {feature} = entry;
			const {lifecycle, logger, services, settings} = this.dependencies;
			this.setStatus(entry, {state: "pending"});
			try {
				if (feature.preload) {
					lifecycle
						.reach("parsed")
						.then(feature.preload)
						.catch((error) => logger.error(`Failed to preload ${feature.id}`, error));
				}
				await lifecycle.reach(feature.phase);
				entry.dispose = await feature.run(settings.storedOptions(feature.id), services);
				entry.active = true;
				this.setStatus(entry, {state: "running"});
			} catch (error) {
				logger.error(`Failed to start ${feature.id}`, error);
				this.setStatus(entry, {state: "failed", message: String(error)});
			}
		}

		deactivate(entry) {
			if (!entry.active) return;
			try {
				entry.dispose?.();
			} catch (error) {
				this.dependencies.logger.error(`Failed to stop ${entry.feature.id}`, error);
			}
			entry.active = false;
			entry.dispose = undefined;
		}

		setStatus(entry, status) {
			entry.status = status;
			for (const listener of this.listeners) listener();
		}
	}

	// CpToolkit/src/domain/settings/migrations.ts
	var EASY_TEST_KEYS_OFF = {testAndSubmit: "", testAll: "", toggleEasyTest: ""};
	var ALL_SITES = ["atcoder", "codeforces", "yukicoder", "aoj", "libraryChecker", "paiza"];
	var VERSION_2_SITES = {
		"easy-test": ["atcoder", "codeforces", "yukicoder"],
		"keyboard-shortcuts": ALL_SITES,
		"local-runner": ALL_SITES,
		"source-comments": ALL_SITES,
		"submission-helper": ALL_SITES,
		"paiza-language": ["paiza"],
	};

	function migrateToVersion2(settings) {
		const easyTest = settings.features["easy-test"];
		if (!easyTest) return settings;
		const {keyboardShortcuts, ...easyTestOptions} = easyTest.options ?? {};
		const features = {...settings.features, "easy-test": {...easyTest, options: easyTestOptions}};
		if (keyboardShortcuts === false) {
			const shortcuts = settings.features["keyboard-shortcuts"];
			features["keyboard-shortcuts"] = {...shortcuts, options: {...EASY_TEST_KEYS_OFF, ...shortcuts?.options}};
		}
		return {...settings, features};
	}

	function migrateToVersion3(settings) {
		const features = Object.entries(settings.features).map(([id, feature]) => {
			const {enabled, ...rest} = feature;
			if (enabled === undefined) return [id, feature];
			const sites = {...rest.sites};
			for (const site of VERSION_2_SITES[id] ?? ["atcoder"]) {
				sites[site] = {...sites[site], enabled: sites[site]?.enabled ?? enabled};
			}
			return [id, {...rest, sites}];
		});
		return {...settings, features: Object.fromEntries(features)};
	}

	// CpToolkit/src/domain/settings/legacy.ts
	function defined(options) {
		return Object.fromEntries(Object.entries(options).filter(([, value]) => value != null));
	}

	function parseFlag(value) {
		return value === "true" ? true : value === "false" ? false : undefined;
	}

	var LEGACY_SCRIPTS = {
		AtCoderHighlighter: (stored) => [
			{
				featureId: "statement-highlight",
				options: defined({
					numberColor: stored.numColor,
					variableColor: stored.varColor,
					timeColor: stored.timeLimitColor,
					memoryColor: stored.memoryLimitColor,
				}),
			},
		],
		AtCoderWidenContainer: (stored) => [
			{
				featureId: "wide-layout",
				options: defined({width: stored.containerWidth}),
			},
		],
		PaizaLanguageSelector: (stored) => [
			{
				featureId: "paiza-language",
				options: defined({language: stored.paiza_target_language}),
			},
		],
		AtCoderEasyTestForJava: (stored) => {
			const config = parseStoredObject(stored.config);
			const keys =
				parseFlag(config["ui.useKeyboardShortcut"]) === false
					? [{featureId: "keyboard-shortcuts", options: EASY_TEST_KEYS_OFF}]
					: [];
			return [
				{featureId: "local-runner", options: defined({url: config["codeRunner.localRunnerURL"] || undefined})},
				{
					featureId: "easy-test",
					enableOn: ["atcoder", "codeforces", "yukicoder"],
					options: defined({
						precompile: parseFlag(config["codeRunner.precompile.enable"]),
					}),
				},
				...keys,
			];
		},
	};

	// CpToolkit/src/application/settings/legacy-import.ts
	function importLegacySettings(inbox, settings) {
		for (const [scriptId, migrate] of Object.entries(LEGACY_SCRIPTS)) {
			const stored = inbox.take(scriptId);
			if (stored === undefined) continue;
			for (const {featureId, options, enableOn = []} of migrate(parseStoredObject(stored))) {
				for (const site of enableOn) {
					if (!settings.hasEnabledChoice(featureId, site)) settings.forSite(site).setEnabled(featureId, true);
				}
				if (Object.keys(parseStoredObject(settings.storedOptions(featureId))).length > 0) continue;
				for (const [key, value] of Object.entries(options)) settings.setOption(featureId, key, value);
			}
		}
	}

	// CpToolkit/src/domain/settings/settings.ts
	var CURRENT_SETTINGS_VERSION = 3;
	var MIGRATIONS = {1: migrateToVersion2, 2: migrateToVersion3};

	function createDefaultSettings() {
		return {version: CURRENT_SETTINGS_VERSION, features: {}};
	}

	function parseSiteFeatureSettings(raw) {
		const {enabled, options} = parseStoredObject(raw);
		return {
			...(typeof enabled === "boolean" ? {enabled} : {}),
			options: parseStoredObject(options),
		};
	}

	function parseFeatureSettings(raw) {
		const sites = Object.entries(parseStoredObject(parseStoredObject(raw).sites));
		return {
			...parseSiteFeatureSettings(raw),
			...(sites.length > 0
				? {sites: Object.fromEntries(sites.map(([site, value]) => [site, parseSiteFeatureSettings(value)]))}
				: {}),
		};
	}

	function isSiteFeatureSettings(value) {
		return (
			isPlainObject(value) &&
			(value.enabled === undefined || typeof value.enabled === "boolean") &&
			(value.options === undefined || isPlainObject(value.options))
		);
	}

	function isSettingsBackup(raw) {
		if (!isPlainObject(raw) || !isPlainObject(raw.features)) return false;
		const {version} = raw;
		if (
			typeof version !== "number" ||
			!Number.isSafeInteger(version) ||
			version < 1 ||
			version > CURRENT_SETTINGS_VERSION
		)
			return false;
		return Object.values(raw.features).every(
			(feature) =>
				isSiteFeatureSettings(feature) &&
				(!isPlainObject(feature) ||
					feature.sites === undefined ||
					(isPlainObject(feature.sites) && Object.values(feature.sites).every(isSiteFeatureSettings))),
		);
	}

	function parseSettings(raw) {
		if (!isPlainObject(raw)) return createDefaultSettings();
		const {version, features} = parseStoredObject(raw);
		const entries = Object.entries(parseStoredObject(features));
		let settings = {
			version: typeof version === "number" && Number.isSafeInteger(version) && version >= 0 ? version : 1,
			features: Object.fromEntries(entries.map(([id, value]) => [id, parseFeatureSettings(value)])),
		};
		while (settings.version < CURRENT_SETTINGS_VERSION) {
			const migrated = MIGRATIONS[settings.version]?.(settings) ?? settings;
			settings = {...migrated, version: settings.version + 1};
		}
		return settings;
	}

	function updateFeatureSettings(settings, featureId, patch) {
		const current = settings.features[featureId];
		const next = {...current, ...patch, options: {...current?.options, ...patch.options}};
		return {...settings, features: {...settings.features, [featureId]: next}};
	}

	function updateSiteFeatureSettings(settings, featureId, site, patch) {
		const current = settings.features[featureId];
		const currentSite = current?.sites?.[site];
		const nextSite = {...currentSite, ...patch, options: {...currentSite?.options, ...patch.options}};
		const next = {...current, sites: {...current?.sites, [site]: nextSite}};
		return {...settings, features: {...settings.features, [featureId]: next}};
	}

	function isFeatureEnabled(settings, featureId, site, defaultEnabled) {
		const feature = settings.features[featureId];
		if (site === null) return feature?.enabled ?? defaultEnabled === true;
		return (
			feature?.sites?.[site]?.enabled ??
			(typeof defaultEnabled === "boolean" ? defaultEnabled : defaultEnabled.includes(site))
		);
	}

	function featureOptions(settings, featureId, site) {
		const feature = settings.features[featureId];
		return {...feature?.options, ...(site === null ? undefined : feature?.sites?.[site]?.options)};
	}

	// CpToolkit/src/domain/validation/guards.ts
	var isBoolean = (value) => typeof value === "boolean";
	var isString = (value) => typeof value === "string";
	var isNumber = (value) => typeof value === "number";

	function isArrayOf(isItem) {
		return (value) => Array.isArray(value) && value.every(isItem);
	}

	function isRecordOf(isItem) {
		return (value) => isPlainObject(value) && Object.values(value).every(isItem);
	}

	function isOptional(isItem) {
		return (value) => value === undefined || isItem(value);
	}

	function isObjectOf(fields) {
		const entries = Object.entries(fields);
		return (value) => isPlainObject(value) && entries.every(([key, isField]) => isField(value[key]));
	}

	// CpToolkit/src/domain/source/snippets.ts
	var SNIPPET_KINDS = ["template", "header", "footer"];
	var ALL_LANGUAGES = "all";
	var isKind = (value) => SNIPPET_KINDS.some((kind) => kind === value);
	var isSnippetBody = isObjectOf({
		text: isString,
		commentOut: isBoolean,
		multiline: isOptional(isBoolean),
	});
	var isSnippet = isObjectOf({
		id: isString,
		kind: isKind,
		name: isString,
		language: isString,
		site: isOptional(isString),
		text: isString,
		commentOut: isBoolean,
		multiline: isOptional(isBoolean),
	});
	var isSnippets = isObjectOf({
		items: isArrayOf(isSnippet),
		selected: isObjectOf({
			template: isRecordOf(isString),
			header: isRecordOf(isString),
			footer: isRecordOf(isString),
		}),
		overrides: isObjectOf({header: isRecordOf(isSnippetBody), footer: isRecordOf(isSnippetBody)}),
		autoInsert: isOptional(isArrayOf(isString)),
	});
	var EMPTY_SNIPPETS = {
		items: [],
		selected: {template: {}, header: {}, footer: {}},
		overrides: {header: {}, footer: {}},
	};

	function slotKey({site, language}) {
		return site ? `${site}:${language}` : language;
	}

	function selectedSnippetId({selected}, kind, language, site) {
		const ids = selected[kind];
		const target = language ?? ALL_LANGUAGES;
		if (site !== null) {
			const local = ids[slotKey({site, language: target})] ?? ids[slotKey({site, language: ALL_LANGUAGES})];
			if (local !== undefined) return local;
		}
		return ids[target] ?? ids[ALL_LANGUAGES];
	}

	function selectedSnippet(snippets, kind, language, site = null) {
		const id = selectedSnippetId(snippets, kind, language, site);
		if (id === undefined) return null;
		return snippets.items.find((item) => item.id === id && item.kind === kind) ?? null;
	}

	function effectiveAffix(snippets, kind, task, language, site = null) {
		return snippets.overrides[kind][task] ?? selectedSnippet(snippets, kind, language, site);
	}

	function isUsed({selected}, item) {
		return selected[item.kind][slotKey(item)] === item.id;
	}

	function isAutoInsert({autoInsert}, site) {
		return autoInsert?.includes(site) === true;
	}

	function setAutoInsert(snippets, site, enabled) {
		const {autoInsert = [], ...rest} = snippets;
		const others = autoInsert.filter((id) => id !== site);
		const next = enabled ? [...others, site] : others;
		return next.length > 0 ? {...rest, autoInsert: next} : rest;
	}

	function useSnippet(snippets, id, used) {
		const item = snippets.items.find((candidate) => candidate.id === id);
		if (!item || used === isUsed(snippets, item)) return snippets;
		const {[slotKey(item)]: _previous, ...others} = snippets.selected[item.kind];
		const next = used ? {...others, [slotKey(item)]: id} : others;
		return {...snippets, selected: {...snippets.selected, [item.kind]: next}};
	}

	function addSnippet(snippets, item, selectIfVacant = true) {
		const added = {...snippets, items: [...snippets.items, item]};
		const vacant = added.selected[item.kind][slotKey(item)] === undefined;
		return selectIfVacant && vacant ? useSnippet(added, item.id, true) : added;
	}

	function updateSnippet(snippets, id, patch) {
		const current = snippets.items.find((item) => item.id === id);
		if (!current) return snippets;
		const {site, ...fields} = {...current, ...patch};
		const target = site ? {...fields, site} : fields;
		const moved = slotKey(target) !== slotKey(current);
		const wasUsed = isUsed(snippets, current);
		const base = moved ? useSnippet(snippets, id, false) : snippets;
		const updated = {...base, items: base.items.map((item) => (item.id === id ? target : item))};
		if (!moved) return updated;
		const vacant = updated.selected[current.kind][slotKey(target)] === undefined;
		return wasUsed && vacant ? useSnippet(updated, id, true) : updated;
	}

	function removeSnippet(snippets, id) {
		const without = useSnippet(snippets, id, false);
		return {...without, items: without.items.filter((item) => item.id !== id)};
	}

	function setOverride(snippets, kind, task, body) {
		const {[task]: _previous, ...others} = snippets.overrides[kind];
		const next = body === null ? others : {...others, [task]: body};
		return {...snippets, overrides: {...snippets.overrides, [kind]: next}};
	}

	function bodyOf({text, commentOut, multiline}) {
		return {text, commentOut, ...(multiline !== undefined && {multiline})};
	}

	function sameBody(a, b) {
		return a.text === b.text && a.commentOut === b.commentOut && a.multiline === b.multiline;
	}

	function sameSnippet(a, b) {
		return (
			a.id === b.id &&
			a.kind === b.kind &&
			a.name === b.name &&
			a.language === b.language &&
			a.site === b.site &&
			sameBody(a, b)
		);
	}

	function withoutRepeatedHash(task) {
		return task.replace(/(\/problem(?:\/\d+)?\/([^/#?]+))#\2$/, "$1");
	}

	function migrateSnippets(legacy) {
		let snippets = EMPTY_SNIPPETS;
		const addLegacy = (draft) => {
			const id = String(snippets.items.length + 1);
			snippets = addSnippet(snippets, {...draft, id});
			return id;
		};
		for (const kind of ["header", "footer"]) {
			const {last, presets, tasks} = legacy[kind];
			const current = last?.text.trim() ? last : null;
			let used = null;
			for (const preset of presets) {
				const id = addLegacy({...bodyOf(preset), kind, name: preset.name, language: ALL_LANGUAGES});
				if (current && sameBody(preset, current)) used ??= id;
			}
			if (current && used === null) {
				used = addLegacy({...bodyOf(current), kind, name: "", language: ALL_LANGUAGES});
			}
			const selected = used === null ? {} : {[ALL_LANGUAGES]: used};
			snippets = {...snippets, selected: {...snippets.selected, [kind]: selected}};
			for (const [task, body] of Object.entries(tasks))
				snippets = setOverride(snippets, kind, withoutRepeatedHash(task), bodyOf(body));
		}
		return snippets;
	}

	// CpToolkit/src/application/ports/key-value-store.ts
	function readStored(store, key, isValid, fallback) {
		const value = store.get(key);
		return isValid(value) ? value : fallback;
	}

	// CpToolkit/src/application/source/snippet-store.ts
	var STORAGE_KEY = "source-comments:snippets";
	var isPreset = (value) => {
		return isSnippetBody(value) && isObjectOf({name: isString})(value);
	};

	class SnippetStore {
		state;

		constructor(state) {
			this.state = state;
		}

		read() {
			const stored = this.state.get(STORAGE_KEY);
			if (isSnippets(stored)) return stored;
			return migrateSnippets({header: this.legacy("header"), footer: this.legacy("footer")});
		}

		write(snippets) {
			this.state.set(STORAGE_KEY, snippets);
		}

		update(change) {
			const next = change(this.read());
			this.write(next);
			return next;
		}

		exportData() {
			const snippets = this.read();
			return JSON.stringify(snippets) === JSON.stringify(EMPTY_SNIPPETS) ? undefined : snippets;
		}

		importData(data) {
			if (isSnippets(data)) this.write(data);
		}

		legacy(kind) {
			const key = (name) => `source-comments:${kind}:${name}`;
			return {
				last: readStored(this.state, key("last"), isSnippetBody, null),
				presets: readStored(this.state, key("presets"), isArrayOf(isPreset), []),
				tasks: readStored(this.state, key("tasks"), isRecordOf(isSnippetBody), {}),
			};
		}
	}

	// CpToolkit/src/application/settings/settings-service.ts
	var STORAGE_KEY2 = "settings";

	class SettingsService {
		site = null;
		settings;
		listeners = new Set();
		store;

		constructor(store) {
			this.store = store;
			const stored = store.get(STORAGE_KEY2);
			const raw = typeof stored === "string" ? safeJsonParse(stored, null) : stored;
			const fresh = raw === null || raw === undefined;
			this.settings = fresh ? createDefaultSettings() : parseSettings(raw);
			const storedVersion = isPlainObject(raw) ? raw.version : undefined;
			if (storedVersion !== this.settings.version) store.set(STORAGE_KEY2, this.settings);
			store.subscribeRemote(STORAGE_KEY2, (value) => this.replace(parseSettings(value)));
		}

		forSite(site) {
			if (site === null) return this;
			return {
				site,
				isEnabled: (featureId, defaultEnabled) =>
					isFeatureEnabled(this.settings, featureId, site, defaultEnabled),
				storedOptions: (featureId) => featureOptions(this.settings, featureId, site),
				setEnabled: (featureId, enabled) =>
					this.commit(updateSiteFeatureSettings(this.settings, featureId, site, {enabled})),
				setOption: (featureId, key, value) => {
					this.commit(updateSiteFeatureSettings(this.settings, featureId, site, {options: {[key]: value}}));
				},
				setSharedOption: (featureId, key, value) => this.setOption(featureId, key, value),
				subscribe: (listener) => this.subscribe(listener),
			};
		}

		isEnabled(featureId, defaultEnabled) {
			return isFeatureEnabled(this.settings, featureId, null, defaultEnabled);
		}

		hasEnabledChoice(featureId, site) {
			return this.settings.features[featureId]?.sites?.[site]?.enabled !== undefined;
		}

		storedOptions(featureId) {
			return this.settings.features[featureId]?.options;
		}

		setEnabled(featureId, enabled) {
			this.commit(updateFeatureSettings(this.settings, featureId, {enabled}));
		}

		setOption(featureId, key, value) {
			this.commit(updateFeatureSettings(this.settings, featureId, {options: {[key]: value}}));
		}

		setSharedOption(featureId, key, value) {
			this.setOption(featureId, key, value);
		}

		reset() {
			this.commit(createDefaultSettings());
		}

		exportJson() {
			const snippets = new SnippetStore(this.store).exportData();
			return JSON.stringify({...this.settings, ...(snippets && {snippets})}, null, "\t");
		}

		importJson(text) {
			let parsed;
			try {
				parsed = JSON.parse(text);
			} catch {
				return false;
			}
			if (!isSettingsBackup(parsed)) return false;
			this.commit(parseSettings(parsed));
			new SnippetStore(this.store).importData(parsed.snippets);
			return true;
		}

		subscribe(listener) {
			this.listeners.add(listener);
		}

		commit(settings) {
			this.store.set(STORAGE_KEY2, settings);
			this.replace(settings);
		}

		replace(settings) {
			this.settings = settings;
			for (const listener of this.listeners) listener();
		}
	}

	// ../shared/src/tab-lock.ts
	async function withTabLock(name, task, signal) {
		signal?.throwIfAborted();
		let started = false;
		try {
			if (globalThis.navigator?.locks) {
				return await navigator.locks.request(name, signal ? {signal} : {}, () => {
					started = true;
					signal?.throwIfAborted();
					return task();
				});
			}
		} catch (error) {
			if (started || signal?.aborted) throw error;
		}
		return task();
	}

	class SharedDeadline {
		key;
		local = 0;

		constructor(key) {
			this.key = key;
		}

		read() {
			try {
				const value = Number(localStorage.getItem(this.key));
				if (Number.isFinite(value)) return Math.max(this.local, value);
			} catch {
			}
			return this.local;
		}

		save(time) {
			this.local = time;
			try {
				localStorage.setItem(this.key, String(time));
				return true;
			} catch {
				return false;
			}
		}
	}

	// CpToolkit/src/domain/update/version.ts
	function isVersion(text) {
		return parseVersion(text) !== null;
	}

	function isNewerVersion(latest, current) {
		const left = parseVersion(latest);
		const right = parseVersion(current);
		if (left === null || right === null) return false;
		return compareVersionNumbers(left, right) > 0;
	}

	function readMetadataValue(metadata, key) {
		for (const line of metadata.split(`
`)) {
			const match = /^\s*\/\/\s*@(\S+)\s+(.*?)\s*$/.exec(line);
			if (match && match[1] === key && match[2] !== "") return match[2];
		}
		return null;
	}

	function changelogAnchor(version) {
		return version.replaceAll(".", "");
	}

	function httpsHostOf(url) {
		return /^https:\/\/([^/:?#@]+)(?=[/:?#]|$)/i.exec(url)?.[1]?.toLowerCase() ?? null;
	}

	// CpToolkit/src/application/update/update-checker.ts
	var STATE_KEY = "update:state";
	var CLAIM_KEY = "update:claim";
	var LOCK_NAME = "cp-toolkit:update";
	var HOUR_MS = 60 * 60 * 1000;
	var REQUEST_TIMEOUT_MS = 1e4;
	var HEADER_RANGE = "bytes=0-8191";
	var isStored = isObjectOf({latest: isString, checkedAt: isNumber, notified: isString});
	var EMPTY = {latest: "", checkedAt: 0, notified: ""};

	class UpdateChecker {
		dependencies;
		listeners = new Set();

		constructor(dependencies) {
			this.dependencies = dependencies;
		}

		status() {
			const {host} = this.dependencies;
			const {latest} = this.stored();
			const newer = isNewerVersion(latest, host.version);
			return {
				current: host.version,
				latest: newer ? latest : null,
				downloadUrl: newer ? host.downloadUrl : null,
			};
		}

		subscribe(listener) {
			this.listeners.add(listener);
			this.dependencies.state.subscribeRemote(STATE_KEY, listener);
		}

		async check(now) {
			const url = this.checkUrl();
			if (url === null || !this.isDue(now) || !(await withTabLock(LOCK_NAME, () => this.claim(now))))
				return this.result("skipped");
			try {
				const response = await this.dependencies.http.send({
					url,
					headers: {Range: HEADER_RANGE},
					timeoutMs: REQUEST_TIMEOUT_MS,
				});
				const version =
					response.status === 200 || response.status === 206
						? readMetadataValue(response.text, "version")
						: null;
				if (version === null || !isVersion(version)) return this.result("failed");
				this.save({...this.stored(), latest: version});
				return this.result("checked");
			} catch {
				return this.result("failed");
			}
		}

		claimNotification() {
			const {latest} = this.status();
			const stored = this.stored();
			if (latest === null || stored.notified === latest) return false;
			this.save({...stored, notified: latest});
			return true;
		}

		isDue(now) {
			return now - this.stored().checkedAt >= this.dependencies.intervalHours * HOUR_MS;
		}

		async claim(now) {
			if (!this.isDue(now)) return false;
			const {state, settle} = this.dependencies;
			const mark = `${now}:${Math.random()}`;
			state.set(CLAIM_KEY, mark);
			await settle();
			if (state.get(CLAIM_KEY) !== mark || !this.isDue(now)) return false;
			this.save({...this.stored(), checkedAt: now});
			return true;
		}

		result(outcome) {
			return {...this.status(), outcome};
		}

		checkUrl() {
			const {host, allowedHosts} = this.dependencies;
			const url = host.updateUrl ?? host.downloadUrl;
			if (url === null) return null;
			const urlHost = httpsHostOf(url);
			return urlHost !== null && allowedHosts.includes(urlHost) ? url : null;
		}

		stored() {
			return readStored(this.dependencies.state, STATE_KEY, isStored, EMPTY);
		}

		save(value) {
			this.dependencies.state.set(STATE_KEY, value);
			for (const listener of this.listeners) listener();
		}
	}

	// CpToolkit/src/adapters/console-logger.ts
	var METHODS = {debug: "debug", info: "info", warn: "warn", error: "error", fatal: "error"};

	function consoleHandler(prefix, minLevel) {
		return {
			minLevel,
			write({level, message, error}) {
				console[METHODS[level]](`[${prefix}] ${message}`, ...(error === undefined ? [] : [error]));
			},
		};
	}

	// CpToolkit/src/adapters/page/document-lifecycle.ts
	function waitForEvent(target, eventName) {
		return new Promise((resolve) => target.addEventListener(eventName, () => resolve(), {once: true}));
	}

	class DocumentLifecycle {
		async reach(phase) {
			if ((phase === "parsed" || phase === "ready") && document.readyState === "loading") {
				await waitForEvent(document, "DOMContentLoaded");
				if (phase === "ready") await sleep(0);
			}
			if (phase === "load" && document.readyState !== "complete") {
				await waitForEvent(window, "load");
			}
		}
	}

	// CpToolkit/src/adapters/page/local-storage-legacy-inbox.ts
	var KEY_PREFIX = "cp-toolkit:legacy:";

	class LocalStorageLegacyInbox {
		take(scriptId) {
			const key = KEY_PREFIX + scriptId;
			const value = localStorage.getItem(key);
			if (value === null) return;
			localStorage.removeItem(key);
			return safeJsonParse(value, undefined);
		}
	}

	// CpToolkit/src/adapters/userscript/gm-key-value-store.ts
	class GmKeyValueStore {
		get(key) {
			return GM_getValue(key);
		}

		set(key, value) {
			GM_setValue(key, value);
		}

		subscribeRemote(key, listener) {
			const id = GM_addValueChangeListener(key, (_name, _oldValue, newValue, remote) => {
				if (remote) listener(newValue);
			});
			return () => GM_removeValueChangeListener(id);
		}
	}

	// CpToolkit/src/adapters/userscript/gm-script-host.ts
	function metadataUrl(direct, key) {
		return direct || readMetadataValue(GM_info.scriptMetaStr ?? "", key);
	}

	class GmScriptHost {
		name = GM_info.script.name;
		version = GM_info.script.version;
		updateUrl = metadataUrl(GM_info.script.updateURL, "updateURL");
		downloadUrl = metadataUrl(GM_info.script.downloadURL, "downloadURL");

		registerCommand(label, action) {
			GM_registerMenuCommand(label, action);
		}
	}

	// ../shared/src/notification-image.ts
	var SIZE = 256;
	var RADIUS = 40;
	var BAND_HEIGHT = 92;
	var ICON_MARGIN = 12;
	var BAND_FONT_SIZE = 64;
	var PLAIN_FONT_SIZE = 128;
	var MAX_TEXT_WIDTH = SIZE - 32;
	var ATCODER_CREST_RATIO = 216 / 280;
	var ICON_TIMEOUT_MS = 1000;

	function loadIcon() {
		return new Promise((resolve) => {
			const image = new Image();
			setTimeout(() => resolve(null), ICON_TIMEOUT_MS);
			image.onload = () => resolve(image);
			image.onerror = () => resolve(null);
			image.src = new URL("/favicon.ico", location.origin).href;
		});
	}

	function draw({text, color, shine, ink = "#ffffff"}, icon) {
		const canvas = document.createElement("canvas");
		canvas.width = SIZE;
		canvas.height = SIZE;
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Canvas is not available.");
		context.beginPath();
		context.roundRect(0, 0, SIZE, SIZE, RADIUS);
		context.clip();
		const top = icon ? SIZE - BAND_HEIGHT : 0;
		if (icon) {
			context.fillStyle = "#ffffff";
			context.fillRect(0, 0, SIZE, SIZE);
			const width = icon.naturalWidth;
			const height = icon.naturalHeight * (location.hostname === "atcoder.jp" ? ATCODER_CREST_RATIO : 1);
			const scale = Math.min((SIZE - ICON_MARGIN * 2) / width, (top - ICON_MARGIN * 2) / height);
			context.imageSmoothingQuality = "high";
			context.drawImage(
				icon,
				0,
				0,
				width,
				height,
				(SIZE - width * scale) / 2,
				(top - height * scale) / 2,
				width * scale,
				height * scale,
			);
		}
		const band = context.createLinearGradient(0, top, SIZE, SIZE);
		band.addColorStop(0.1, color);
		band.addColorStop(0.5, shine ?? color);
		band.addColorStop(0.9, color);
		context.fillStyle = band;
		context.fillRect(0, top, SIZE, SIZE - top);
		const setFontSize = (size) => {
			context.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
		};
		const fontSize = icon ? BAND_FONT_SIZE : PLAIN_FONT_SIZE;
		setFontSize(fontSize);
		setFontSize(fontSize * Math.min(1, MAX_TEXT_WIDTH / context.measureText(text).width));
		context.fillStyle = ink;
		context.textAlign = "center";
		const {actualBoundingBoxAscent, actualBoundingBoxDescent} = context.measureText(text);
		context.fillText(text, SIZE / 2, (top + SIZE + actualBoundingBoxAscent - actualBoundingBoxDescent) / 2);
		return canvas.toDataURL("image/png");
	}

	async function createNotificationImage(badge) {
		const icon = await loadIcon();
		for (const candidate of icon ? [icon, null] : [null]) {
			try {
				return draw(badge, candidate);
			} catch {
			}
		}
		return;
	}

	// CpToolkit/src/application/ports/request-failure.ts
	var RATE_LIMITED = "RATE_LIMITED";
	var TIMED_OUT = "TIMED_OUT";

	function httpFailure(message, status) {
		return new AppError("external", message, {code: status === 429 ? RATE_LIMITED : undefined});
	}

	function timeoutFailure(message, cause) {
		return new AppError("external", message, {code: TIMED_OUT, cause});
	}

	function cannotRetry(error) {
		return (
			error instanceof AppError &&
			(error.code === RATE_LIMITED || error.code === TIMED_OUT || cannotRetry(error.cause))
		);
	}

	// CpToolkit/src/application/ports/services.ts
	class RequestStoppedError extends Error {
		constructor() {
			super("Request stopped.");
		}
	}

	// CpToolkit/src/adapters/userscript/gm-services.ts
	class GmClipboard {
		write(text) {
			GM_setClipboard(text);
		}
	}

	var NOTIFICATION_TIMEOUT_MS = 1e4;

	class GmNotifier {
		notify(notification) {
			this.show(notification);
		}

		async show({title, text, badge, url, tag}) {
			const image = await createNotificationImage(badge);
			GM_notification({
				title,
				text,
				...(image !== undefined && {image}),
				timeout: NOTIFICATION_TIMEOUT_MS,
				...(tag !== undefined && {tag}),
				...(url !== undefined && {onclick: () => GM_openInTab(url, {active: true})}),
			});
		}
	}

	class GmHttpClient {
		send({url, method = "GET", headers, body, timeoutMs, onStop}) {
			let unsubscribe;
			return new Promise((resolve, reject) => {
				const request = GM_xmlhttpRequest({
					url,
					method,
					anonymous: true,
					...(headers && {headers: {...headers}}),
					...(body !== undefined && {data: body}),
					...(timeoutMs !== undefined && {timeout: timeoutMs}),
					onload: ({status, responseText}) => resolve({status, text: responseText}),
					onerror: ({error}) =>
						reject(new AppError("external", `Request failed: ${url}${error ? ` (${error})` : ""}`)),
					ontimeout: () => reject(timeoutFailure(`Request timed out: ${url}`)),
				});
				unsubscribe = onStop?.(() => {
					reject(new RequestStoppedError());
					request.abort();
				});
			}).finally(() => unsubscribe?.());
		}
	}

	// CpToolkit/src/ui/element.ts
	function h(tagName, props, ...children) {
		const element = document.createElement(tagName);
		Object.assign(element, props);
		element.append(...children);
		return element;
	}

	function injectStyle(css) {
		const style = h("style", {textContent: css});
		(document.head ?? document.documentElement).append(style);
		return style;
	}

	// CpToolkit/src/ui/shortcuts.ts
	var EDITOR_ELEMENTS = ".ace_editor, .monaco-editor, #editor, #editor-div";
	var POSITIONAL_SYMBOLS = {Comma: ",", Period: "."};
	var SHIFTED_SYMBOLS = {"{": "[", "}": "]"};
	var IS_MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);
	var shortcuts = new Map();
	var listening = false;
	var suspensions = 0;

	function keyOf(event) {
		if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
		if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
		const symbol = POSITIONAL_SYMBOLS[event.code] ?? (event.shiftKey ? SHIFTED_SYMBOLS[event.key] : undefined);
		if (symbol) return symbol;
		return event.key.length === 1 ? event.key.toUpperCase() : event.key;
	}

	function modifiersOf(event) {
		return [
			event.ctrlKey && "Ctrl",
			event.shiftKey && "Shift",
			event.altKey && "Alt",
			event.metaKey && "Cmd",
		].filter((name) => name !== false);
	}

	function comboOf(event) {
		return [...modifiersOf(event), keyOf(event)].join("+");
	}

	function isAltGraphInput(event) {
		return !IS_MAC && event.ctrlKey && event.altKey && event.getModifierState("AltGraph");
	}

	function isTextField(target) {
		if (!(target instanceof HTMLElement)) return false;
		const isEditable = target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
		return isEditable && target.closest(EDITOR_ELEMENTS) === null;
	}

	function onKeyDown(event) {
		if (suspensions > 0 || isAltGraphInput(event)) return;
		const shortcut = shortcuts.get(comboOf(event));
		if (!shortcut || (!shortcut.inTextFields && isTextField(event.target))) return;
		if (!shortcut.handler()) return;
		event.preventDefault();
		event.stopPropagation();
	}

	function registerShortcut(combo, handler, {inTextFields = false} = {}) {
		if (!listening) {
			document.addEventListener("keydown", onKeyDown, true);
			listening = true;
		}
		const shortcut = {handler, inTextFields};
		shortcuts.set(combo, shortcut);
		return () => {
			if (shortcuts.get(combo) === shortcut) shortcuts.delete(combo);
		};
	}

	function suspendShortcuts() {
		suspensions++;
		let resumed = false;
		return () => {
			if (resumed) return;
			resumed = true;
			suspensions = Math.max(0, suspensions - 1);
		};
	}

	// CpToolkit/src/ui/theme.css
	var theme_default = `:host {
	/* チェックボックスやスクロールバーなど、ブラウザが描く部品も明暗に合わせる */
	color-scheme: light dark;
	--cp-surface: #ffffff;
	--cp-surface-muted: #f6f8fa;
	--cp-text: #1f2328;
	--cp-text-muted: #59636e;
	--cp-border: #d0d7de;
	--cp-accent: #0969da;
	--cp-on-accent: #ffffff;
	--cp-success: #1a7f37;
	--cp-danger: #cf222e;
	--cp-warning: #b45f06;
	--cp-notice-surface: #fff8c5;
	--cp-notice-text: #6c5400;
	font: 14px/1.5 system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Yu Gothic UI", sans-serif;
	color: var(--cp-text);
}

@media (prefers-color-scheme: dark) {
	:host {
		--cp-surface: #1c2128;
		--cp-surface-muted: #262c36;
		--cp-text: #e6edf3;
		--cp-text-muted: #9198a1;
		--cp-border: #3d444d;
		--cp-accent: #4493f8;
		--cp-on-accent: #0d1117;
		--cp-success: #3fb950;
		--cp-danger: #f85149;
		--cp-warning: #f0883e;
		--cp-notice-surface: #3a2f0b;
		--cp-notice-text: #e3b341;
	}
}

*, *::before, *::after {
	box-sizing: border-box;
}

/* display を指定した要素でも hidden を優先する */
[hidden] {
	display: none !important;
}

button {
	padding: 4px 12px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface-muted);
	color: var(--cp-text);
	font: inherit;
	cursor: pointer;
}

button:hover {
	border-color: var(--cp-text-muted);
}

:focus-visible {
	outline: 2px solid var(--cp-accent);
	outline-offset: 1px;
}
`;

	// CpToolkit/src/ui/toast/open-menus.ts
	function watchMenuOverlap(list, selector, setBehind) {
		const menus = document.querySelectorAll(selector);
		if (!menus.length)
			return () => {
				return;
			};
		const open = new Set();
		const update = () => {
			const a = list.getBoundingClientRect();
			for (const menu of open) {
				const b = menu.getBoundingClientRect();
				if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
					setBehind(true);
					return;
				}
			}
			setBehind(false);
		};
		const stopListening = () => {
			window.removeEventListener("scroll", update);
			window.removeEventListener("resize", update);
		};
		const observer = new ResizeObserver((entries) => {
			const wasOpen = open.size > 0;
			for (const {target, contentRect} of entries) {
				if (target === list) continue;
				if (contentRect.width && contentRect.height) open.add(target);
				else open.delete(target);
			}
			if (!open.size) {
				if (wasOpen) stopListening();
				setBehind(false);
				return;
			}
			if (!wasOpen) {
				window.addEventListener("scroll", update);
				window.addEventListener("resize", update);
			}
			update();
		});
		for (const menu of menus) observer.observe(menu);
		observer.observe(list);
		return () => {
			observer.disconnect();
			stopListening();
		};
	}

	// CpToolkit/src/ui/toast/sound.ts
	var audio;

	async function playToastSound(tone) {
		if (typeof AudioContext === "undefined") return;
		try {
			if (navigator.userActivation?.hasBeenActive === false && audio?.state !== "running") return;
			const context = (audio ??= new AudioContext());
			if (context.state !== "running") {
				const requestedAt = performance.now();
				await context.resume();
				if (performance.now() - requestedAt > 500) return;
			}
			const oscillator = context.createOscillator();
			const volume = context.createGain();
			const start = context.currentTime;
			const frequencies = tone === "success" ? [620, 930] : [930, 620];
			const noteDuration = 0.1;
			for (const [index, frequency] of frequencies.entries()) {
				const noteStart = start + index * noteDuration;
				oscillator.frequency.setValueAtTime(frequency, noteStart);
				volume.gain.setValueAtTime(0, noteStart);
				volume.gain.linearRampToValueAtTime(0.14, noteStart + 0.02);
				volume.gain.linearRampToValueAtTime(0, noteStart + noteDuration);
			}
			oscillator.connect(volume).connect(context.destination);
			oscillator.addEventListener(
				"ended",
				() => {
					oscillator.disconnect();
					volume.disconnect();
				},
				{once: true},
			);
			oscillator.start(start);
			oscillator.stop(start + frequencies.length * noteDuration);
		} catch {
		}
	}

	// CpToolkit/src/ui/toast/toast.css
	var toast_default = `/* popover の既定の見た目（中央寄せ、枠、背景）を打ち消し、画面の隅に固定する */
:host {
	position: fixed;
	z-index: 2147483000;
	width: max-content;
	max-width: calc(100vw - 40px);
	height: auto;
	margin: 0;
	padding: 0;
	border: 0;
	background: transparent;
	overflow: visible;
}

:host([data-position="top-left"]) {
	inset: 120px auto auto 20px;
}

:host([data-position="top-right"]) {
	inset: 120px 20px auto auto;
}

:host([data-position="bottom-left"]) {
	inset: auto auto 20px 20px;
}

:host([data-position="bottom-right"]) {
	inset: auto 20px 20px auto;
}

.toasts {
	display: grid;
	justify-items: start;
	gap: 8px;
}

:host([data-position$="right"]) .toasts {
	justify-items: end;
}

/* 大きさは機能ごとに選べるので、領域ではなく通知ごとに決める */
.toast {
	--toast-width: 400px;
	--toast-title-size: 16px;
	--toast-detail-size: 14px;
	width: min(var(--toast-width), calc(100vw - 40px));
	box-sizing: border-box;
	position: relative;
	display: flex;
	align-items: flex-start;
	gap: 10px;
	padding: 12px 36px 12px 12px;
	overflow: hidden;
	border: 1px solid var(--cp-border);
	border-radius: 8px;
	background: var(--cp-surface);
	box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
	color: var(--cp-text);
	cursor: pointer;
	animation: toast-in 150ms ease-out;
}

/* 重なったときだけ、メニュー（z-index: 1000）の後ろに出す */
:host([data-behind]) {
	z-index: 999;
}

.toast[data-size="small"] {
	--toast-width: 360px;
	--toast-title-size: 14px;
	--toast-detail-size: 13px;
}

.toast[data-size="large"] {
	--toast-width: 460px;
	--toast-title-size: 18px;
	--toast-detail-size: 16px;
}

.toast[data-tone="success"] {
	--toast-tone: var(--cp-success);
}

.toast[data-tone="warning"] {
	--toast-tone: var(--cp-danger);
}

.toast[data-tone="info"] {
	--toast-tone: var(--cp-accent);
}

.toast-mark {
	display: flex;
	flex: none;
	align-items: center;
	justify-content: center;
	width: 22px;
	height: 22px;
	border-radius: 50%;
	background: var(--toast-tone);
	color: var(--cp-on-accent);
	font-size: 13px;
	font-weight: 700;
}

.toast-body {
	flex: 1;
	min-width: 0;
}

.toast-title {
	font-size: var(--toast-title-size);
	overflow-wrap: anywhere;
	font-weight: 600;
}

.toast-detail {
	color: var(--cp-text-muted);
	font-size: var(--toast-detail-size);
	white-space: pre-wrap;
	overflow-wrap: anywhere;
}

.toast-more {
	margin-top: 4px;
	font-size: 12px;
	cursor: auto;
}

.toast-more summary {
	color: var(--cp-accent);
	cursor: pointer;
}

.toast-more pre {
	max-height: 200px;
	margin: 4px 0 0;
	padding: 6px 8px;
	overflow: auto;
	border-radius: 4px;
	background: var(--cp-surface-muted);
	color: var(--cp-text);
	font-size: 12px;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
}

.toast a {
	color: var(--cp-accent);
	text-decoration: none;
}

.toast a:hover {
	text-decoration: underline;
}

.toast-close {
	position: absolute;
	top: 4px;
	right: 4px;
	width: 24px;
	height: 24px;
	padding: 0;
	border: 0;
	border-radius: 4px;
	background: transparent;
	color: var(--cp-text-muted);
	font-size: 16px;
	line-height: 1;
	cursor: pointer;
}

.toast-close:hover,
.toast-close:focus-visible {
	background: var(--cp-surface-muted);
	color: var(--cp-text);
}

@keyframes toast-in {
	from {
		opacity: 0;
		transform: translateY(-4px);
	}
}

@media (prefers-reduced-motion: reduce) {
	.toast {
		animation: none;
	}
}
`;

	// CpToolkit/src/ui/toast/verdict.css
	var verdict_default = `/* 提出の判定の通知。要素は共通で、data-design ごとに並べ方だけを変える */
.toast[data-design][data-tone="warning"] {
	--toast-tone: var(--cp-warning);
}

.toast[data-design][data-tone="neutral"] {
	--toast-tone: var(--cp-text-muted);
}

.toast[data-design] .toast-mark {
	width: auto;
	height: auto;
}

/* 長い問題名は2行までにして、通知が縦に伸びないようにする */
.toast[data-design] .toast-title {
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.toast[data-design] .toast-title a {
	color: inherit;
}

/* タイル：判定を左の全高の区画に出す */
.toast[data-design="tile"] {
	align-items: stretch;
	gap: 0;
	padding: 0;
}

.toast[data-design="tile"] .toast-mark {
	min-width: 68px;
	padding: 0 8px;
	border-radius: 0;
	font-size: calc(var(--toast-title-size) + 6px);
}

.toast[data-design="tile"] .toast-body {
	padding: 10px 36px 10px 14px;
}

/* バッジ：判定を問題名の前に置き、時間とメモリは下の行に出す */
.toast[data-design="badge"] {
	display: grid;
	grid-template-columns: auto 1fr;
	align-items: center;
	gap: 0 8px;
}

.toast[data-design="badge"] .toast-mark {
	padding: 0 8px;
	border-radius: 4px;
	font-size: var(--toast-detail-size);
}

.toast[data-design="badge"] .toast-body {
	display: contents;
}

.toast[data-design="badge"] .toast-detail {
	grid-column: 1 / -1;
	margin-top: 4px;
}

/* CE のように時間とメモリが無い判定では、空の行を作らない */
.toast[data-design="badge"] .toast-detail:empty {
	display: none;
}

/* 帯：判定を上端の帯に出す */
.toast[data-design="band"] {
	display: block;
	padding: 0;
}

.toast[data-design="band"] .toast-mark {
	justify-content: flex-start;
	padding: 4px 14px;
	border-radius: 0;
	font-size: calc(var(--toast-title-size) + 2px);
}

.toast[data-design="band"] .toast-body {
	padding: 8px 14px 10px;
}

.toast[data-design="band"] .toast-close {
	color: var(--cp-on-accent);
}

.toast[data-design="band"] .toast-close:hover,
.toast[data-design="band"] .toast-close:focus-visible {
	color: var(--cp-text);
}
`;

	// CpToolkit/src/ui/toast/toast.ts
	function showActionWarning(warning) {
		showToast({...warning, tone: "warning", duration: "long"});
	}

	var BRIEF_DURATION_MS = 2000;

	function durationMs(duration, seconds) {
		if (duration === "brief") return BRIEF_DURATION_MS;
		return (duration === "long" ? 2 : 1) * seconds * 1000;
	}

	var TONE_ICONS = {success: "✓", warning: "!", neutral: "-", info: "i"};
	var DEFAULT_CONFIGURATION = {
		region: "Notifications",
		close: () => "Close",
		settings: () => ({
			place: "top-left",
			size: "normal",
			durationSeconds: 5,
			successSound: false,
			errorSound: false,
		}),
	};
	var configuration = DEFAULT_CONFIGURATION;
	var regions = new Map();
	var blockers = new Set();
	var waiting = [];

	function configureToasts(next) {
		configuration = next;
	}

	function ensureRegion(position) {
		const current = regions.get(position);
		if (current?.list.isConnected) return current;
		const list = h("div", {className: "toasts"});
		list.setAttribute("role", "region");
		const element = h("div");
		element.dataset.position = position;
		if (typeof element.showPopover === "function") element.setAttribute("popover", "manual");
		element.attachShadow({mode: "open"}).append(
			h("style", {
				textContent: `${theme_default}
${toast_default}
${verdict_default}`,
			}),
			list,
		);
		document.body.append(element);
		const region = {host: element, list};
		regions.set(position, region);
		return region;
	}

	function setBehind(region, behind) {
		const {host} = region;
		if (host.hasAttribute("data-behind") === behind) return;
		host.toggleAttribute("data-behind", behind);
		if (typeof host.showPopover !== "function") return;
		if (behind) {
			if (host.matches(":popover-open")) host.hidePopover();
			host.removeAttribute("popover");
		} else {
			host.setAttribute("popover", "manual");
			syncVisibility(region);
		}
	}

	function syncVisibility({host, list}) {
		if (!host.hasAttribute("popover")) return;
		const open = host.matches(":popover-open");
		const needed = list.childElementCount > 0;
		if (needed && !open) host.showPopover();
		if (!needed && open) host.hidePopover();
	}

	function moreElement({label, text}) {
		return h(
			"details",
			{className: "toast-more"},
			h("summary", {textContent: label}),
			h("pre", {textContent: text}),
		);
	}

	function markElement({tone, verdict}) {
		const mark = h("span", {className: "toast-mark", textContent: verdict?.status ?? TONE_ICONS[tone]});
		if (!verdict) mark.setAttribute("aria-hidden", "true");
		return mark;
	}

	function present(placed) {
		const {tone, urgent, duration, more, place, verdict} = placed;
		const settings = configuration.settings();
		const titleElement = h("div", {className: "toast-title"});
		const detailElement = h("div", {className: "toast-detail"});
		const render = ({title, detail, href}) => {
			titleElement.replaceChildren(
				href ? h("a", {href, target: "_blank", rel: "noopener", textContent: title}) : title,
			);
			if (verdict) titleElement.title = title;
			detailElement.textContent = detail;
		};
		render(placed);
		const closeButton = h("button", {type: "button", className: "toast-close", textContent: "×"});
		closeButton.setAttribute("aria-label", configuration.close());
		const toast = h(
			"div",
			{className: "toast"},
			markElement(placed),
			h("div", {className: "toast-body"}, titleElement, detailElement, ...(more ? [moreElement(more)] : [])),
			closeButton,
		);
		toast.dataset.tone = tone;
		toast.dataset.size = placed.size === undefined || placed.size === "inherit" ? settings.size : placed.size;
		if (verdict) toast.dataset.design = verdict.design;
		toast.setAttribute("role", tone === "warning" || tone === "neutral" || urgent ? "alert" : "status");
		let remainingMs = durationMs(duration, settings.durationSeconds);
		let startedAt = 0;
		let timer;
		let holds = 0;
		const region = ensureRegion(place);
		const dismiss = () => {
			clearTimeout(timer);
			toast.remove();
			syncVisibility(region);
			if (!region.list.childElementCount && region.stopWatching) {
				region.stopWatching();
				delete region.stopWatching;
				setBehind(region, false);
			}
		};
		const start = () => {
			startedAt = Date.now();
			timer = setTimeout(dismiss, remainingMs);
		};
		const hold = () => {
			if (holds++ > 0) return;
			clearTimeout(timer);
			remainingMs = Math.max(0, remainingMs - (Date.now() - startedAt));
		};
		const release = () => {
			if (holds > 0 && --holds === 0) start();
		};
		toast.addEventListener("pointerenter", hold);
		toast.addEventListener("pointerleave", release);
		toast.addEventListener("focusin", hold);
		toast.addEventListener("focusout", release);
		toast.addEventListener("click", (event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (target?.closest(".toast-more")) return;
			const link = titleElement.querySelector("a");
			if (link && !target?.closest("a, .toast-close")) link.click();
			else dismiss();
		});
		toast.addEventListener("mousedown", (event) => {
			if (event.button === 1) event.preventDefault();
		});
		toast.addEventListener("auxclick", (event) => {
			if (event.button !== 1) return;
			event.preventDefault();
			dismiss();
		});
		region.list.setAttribute("aria-label", configuration.region);
		region.list.append(toast);
		syncVisibility(region);
		if (configuration.menuSelector) {
			region.stopWatching ??= watchMenuOverlap(region.list, configuration.menuSelector, (behind) =>
				setBehind(region, behind),
			);
		}
		start();
		if (tone !== "info" && (tone === "success" ? settings.successSound : settings.errorSound)) {
			playToastSound(tone === "success" ? "success" : "warning");
		}
		return render;
	}

	function isHeld() {
		for (const isBlocking of blockers) {
			if (isBlocking()) return true;
			blockers.delete(isBlocking);
		}
		return false;
	}

	function flush() {
		if (isHeld()) return;
		for (const entry of waiting.splice(0)) entry.rewrite = present(entry.placed);
	}

	function holdToastsWhile(isBlocking) {
		blockers.add(isBlocking);
		return () => {
			blockers.delete(isBlocking);
			flush();
		};
	}

	function resolveToastPlace(place) {
		return place === "inherit" ? configuration.settings().place : place;
	}

	function showToast(toast) {
		const place = resolveToastPlace(toast.place);
		if (place === "off")
			return {
				update: () => {
					return;
				},
			};
		const entry = {placed: {...toast, place}, rewrite: null};
		waiting.push(entry);
		flush();
		return {
			update(changes) {
				entry.placed = {...entry.placed, ...changes};
				entry.rewrite?.(entry.placed);
			},
		};
	}

	// CpToolkit/src/ui/dialog/modal.css
	var modal_default = `dialog {
	width: min(640px, calc(100vw - 32px));
	max-height: calc(100vh - 64px);
	padding: 0;
	border: 1px solid var(--cp-border);
	border-radius: 12px;
	background: var(--cp-surface);
	color: var(--cp-text);
	overflow: hidden;
}

dialog[open] {
	display: flex;
	flex-direction: column;
}

/* ダイアログの端までスクロールしても、背景のページを動かさない */
dialog:modal {
	overscroll-behavior: contain;
}

dialog::backdrop {
	background: rgb(0 0 0 / 45%);
	overflow: hidden;
	overscroll-behavior: contain;
}

.modal-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	padding: 12px 16px;
	border-bottom: 1px solid var(--cp-border);
}

.modal-header h2 {
	margin: 0;
	font-size: 16px;
	font-weight: 600;
}

.modal-body {
	flex: 1;
	min-height: 0;
	padding: 16px;
	overflow-y: auto;
}

.modal-footer {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	padding: 12px 16px;
	border-top: 1px solid var(--cp-border);
}
`;

	// CpToolkit/src/ui/dialog/modal.ts
	var TITLE_ID = "modal-title";

	function createModal({title, closeLabel, css}) {
		const body = h("div", {className: "modal-body"});
		const footer = h("footer", {className: "modal-footer"});
		const closeButton = closeLabel === undefined ? null : h("button", {type: "button", textContent: closeLabel});
		const dialog = h(
			"dialog",
			{},
			h(
				"header",
				{className: "modal-header"},
				h("h2", {id: TITLE_ID, textContent: title}),
				...(closeButton ? [closeButton] : []),
			),
			body,
			footer,
		);
		dialog.setAttribute("aria-labelledby", TITLE_ID);
		closeButton?.addEventListener("click", () => dialog.close());
		if ("closedBy" in HTMLDialogElement.prototype) {
			dialog.setAttribute("closedby", "any");
		} else {
			let pressedOutside = false;
			dialog.addEventListener("pointerdown", (event) => {
				pressedOutside = event.target === dialog;
			});
			dialog.addEventListener("click", (event) => {
				if (pressedOutside && event.target === dialog) dialog.close();
				pressedOutside = false;
			});
		}
		let resumeToasts = null;
		let resumeShortcuts = null;
		dialog.addEventListener("close", () => {
			resumeToasts?.();
			resumeToasts = null;
			if (dialog.open) return;
			resumeShortcuts?.();
			resumeShortcuts = null;
		});
		const host = h("div");
		host.attachShadow({mode: "open"}).append(
			h("style", {
				textContent: `${theme_default}
${modal_default}
${css}`,
			}),
			dialog,
		);
		return {
			element: dialog,
			body,
			footer,
			open() {
				if (!host.isConnected) document.body.append(host);
				if (dialog.open) return;
				resumeToasts = holdToastsWhile(() => dialog.open && dialog.isConnected);
				resumeShortcuts ??= suspendShortcuts();
				dialog.showModal();
			},
			close: () => dialog.close(),
		};
	}

	// CpToolkit/src/ui/form/form.css
	var form_default = `.switch {
	position: relative;
	display: inline-flex;
	flex: none;
	width: 44px;
	height: 24px;
}

.switch input {
	position: absolute;
	inset: 0;
	margin: 0;
	opacity: 0;
	cursor: pointer;
}

.switch span {
	width: 100%;
	border-radius: 12px;
	background: var(--cp-border);
	transition: background 120ms;
}

.switch span::after {
	content: "";
	position: absolute;
	top: 2px;
	left: 2px;
	width: 20px;
	height: 20px;
	border-radius: 50%;
	background: var(--cp-surface);
	transition: transform 120ms;
}

.switch input:checked + span {
	background: var(--cp-accent);
}

.switch input:checked + span::after {
	transform: translateX(20px);
}

.switch input:focus-visible + span {
	outline: 2px solid var(--cp-accent);
	outline-offset: 2px;
}

.field {
	display: grid;
	gap: 4px;
}

.field-label {
	color: var(--cp-text-muted);
	font-size: 13px;
}

.field input:not([type="checkbox"], [type="color"]),
.field select {
	width: 100%;
	padding: 4px 8px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface);
	color: var(--cp-text);
	font: inherit;
}

.field input[type="checkbox"] {
	flex: none;
	width: 18px;
	height: 18px;
	margin: 0;
	cursor: pointer;
}

.field input[type="color"] {
	flex: none;
	width: 44px;
	height: 28px;
	padding: 0 2px;
	cursor: pointer;
}

.field input[aria-invalid="true"] {
	border-color: var(--cp-danger);
}

.field-error {
	color: var(--cp-danger);
	font-size: 12px;
}
`;

	// CpToolkit/src/ui/tabs/site-tabs.ts
	function createSiteTabs({label, current, onSelect}) {
		const element = h("div", {className: "site-tabs", role: "tablist"});
		element.setAttribute("aria-label", label);
		return {
			element,
			render(sites, selected) {
				element.replaceChildren(
					...sites.map(({id, name}) => {
						const tab = h("button", {
							type: "button",
							role: "tab",
							textContent: name,
							onclick: () => onSelect(id),
						});
						tab.dataset.site = id;
						tab.setAttribute("aria-selected", String(id === selected));
						if (id === current) tab.setAttribute("aria-current", "page");
						return tab;
					}),
				);
			},
		};
	}

	// CpToolkit/src/ui/tabs/site-tabs.css
	var site_tabs_default = `.site-tabs {
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
	margin-bottom: 16px;
	border-bottom: 1px solid var(--cp-border);
}

.site-tabs button {
	margin-bottom: -1px;
	padding: 6px 12px;
	font-size: 13px;
	border: 1px solid transparent;
	border-radius: 6px 6px 0 0;
	background: none;
	color: var(--cp-text-muted);
	font-family: inherit;
	cursor: pointer;
}

.site-tabs button[aria-selected="true"] {
	border-color: var(--cp-border);
	border-bottom-color: var(--cp-surface);
	background: var(--cp-surface);
	color: var(--cp-text);
	font-weight: 600;
}
`;

	// CpToolkit/src/domain/execution/runner-order.ts
	var builtins = ["local", "judge", "browser", "godbolt", "judge0", "paiza", "wandbox"];
	var SERVER_NAMES = {judge0: "Judge0", godbolt: "Compiler Explorer"};
	var FALLBACK = ["local", "judge", "browser"];

	function aclSupport(kind, label) {
		if (kind === "godbolt" || kind === "wandbox" || kind.startsWith("url:godbolt:")) return "supported";
		if (kind === "judge") {
			if (!label || /^(C\+\+\d+|cLay)\b/.test(label)) return "supported";
			return /^C\+\+ IOI-Style/.test(label) ? "unsupported" : "unknown";
		}
		if (kind === "judge0" || kind === "paiza") return "unsupported";
		return "unknown";
	}

	function targetKey(target) {
		return typeof target === "string" ? target : `url:${target.api}:${target.compiler}:${target.url}`;
	}

	function validCompiler(api, compiler) {
		if (api === "judge0") return /^[1-9]\d{0,8}$/.test(compiler);
		if (api === "godbolt") return /^[a-zA-Z0-9_-]+$/.test(compiler);
		return !/[\r\n:]/.test(compiler);
	}

	function isTarget(value) {
		if (typeof value === "string") return builtins.some((kind) => value === kind);
		if (!isRecordOf(isString)(value)) return false;
		const {api, url, compiler} = value;
		return (
			(api === "local" || api === "judge0" || api === "godbolt") &&
			(value.disabled === undefined || value.disabled === "yes") &&
			!!url &&
			/^https?:\/\/[^\s?#@\\]+$/.test(url) &&
			compiler !== undefined &&
			validCompiler(api, compiler)
		);
	}

	function readOrder(value) {
		const targets = Array.isArray(value) ? value.filter(isTarget) : [];
		const unique = [...new Map(targets.map((target) => [targetKey(target), target])).values()];
		return unique.length > 0 ? unique : FALLBACK;
	}

	function readRunnerOrders(value) {
		if (typeof value !== "string") return;
		try {
			const parsed = JSON.parse(value);
			if (!isPlainObject(parsed)) return;
			return Object.fromEntries(
				Object.entries(parsed).flatMap(([id, order]) => (id === "" ? [] : [[id, readOrder(order)]])),
			);
		} catch {
			return;
		}
	}

	function runnerOrder(orders, family, defaults) {
		return family && Object.hasOwn(orders, family) ? orders[family] : defaults;
	}

	function isActive(target) {
		return typeof target === "string" || !target.disabled;
	}

	function storedOrderValue(options) {
		return options && typeof options === "object" && "runnerOrder" in options ? options.runnerOrder : "{}";
	}

	function runnerPolicy(read) {
		let previous;
		let orders;
		return () => {
			const options = read();
			const raw = storedOrderValue(options);
			if (previous !== raw) {
				previous = raw;
				orders = readRunnerOrders(raw);
			}
			return {
				orders,
				external:
					!!orders &&
					!(options && typeof options === "object" && "external" in options && options.external === false),
				retry: !(options && typeof options === "object" && "retry" in options && options.retry === false),
			};
		};
	}

	// CpToolkit/src/domain/settings/local-runner.ts
	var localRunnerSettings = {
		id: "local-runner",
		defaultEnabled: true,
		options: {
			url: sharedAcrossSites(
				option.text("http://localhost:8080", "localRunner.url", {
					validate: isHttpUrl,
					invalidMessage: "localRunner.urlInvalid",
				}),
			),
		},
	};

	// CpToolkit/src/features/settings-panel/easy-test-settings.css
	var easy_test_settings_default = `h3 {
	margin: 0 0 10px;
	font-size: 15px;
}

.order-description {
	margin: -4px 0 10px;
	color: var(--cp-text-muted);
	font-size: 13px;
}

.runner-order {
	display: grid;
	gap: 8px;
	margin-bottom: 20px;
}

.runner-order h3 {
	margin: 12px 0 0;
}

.runner-order small, .override div div {
	display: block;
	color: var(--cp-text-muted);
	font-size: 13px;
}

.scope, .runner-order li, .override {
	display: flex;
	align-items: center;
	gap: 8px;
}

.scope select, .runner-order li div, .override > div {
	flex: 1;
	min-width: 0;
	overflow-wrap: anywhere;
}

.scope select {
	height: 42px;
	padding: 6px 12px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	color: var(--cp-text);
	background: var(--cp-surface);
	font: inherit;
	font-size: 16px;
	cursor: pointer;
}

.scope button {
	min-height: 42px;
}

.editor:not([hidden]), .endpoint {
	display: grid;
	gap: 10px;
}

.endpoint > div {
	display: flex;
	gap: 8px;
}

.endpoint button {
	flex-shrink: 0;
}

.endpoint input {
	min-width: 0;
	width: 100%;
	box-sizing: border-box;
	background: var(--cp-surface);
	color: var(--cp-text);
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	font: inherit;
	padding: 8px;
}

.endpoint [role="alert"]:empty, .runner-order [hidden] {
	display: none;
}

.runner-order li.inactive {
	background: var(--cp-surface-muted);
	color: var(--cp-text-muted);
}

.runner-order ol {
	margin: 0;
	padding: 0;
	border: 1px solid var(--cp-border);
	border-radius: 8px;
}

.runner-order li, .override {
	padding: 8px 10px;
}

.runner-order li + li, .override + .override {
	border-top: 1px solid var(--cp-border);
}

.rank {
	color: var(--cp-text-muted);
	width: 22px;
	text-align: center;
}

.runner-order button {
	min-width: 36px;
	padding: 4px 10px;
}

.runner-order button:disabled {
	opacity: .45;
}

.overrides {
	background: var(--cp-surface-muted);
	border-radius: 8px;
}

.overrides > small {
	padding: 12px;
}

@media (max-width: 500px) {
	.scope, .runner-order li {
		flex-wrap: wrap;
	}
	.scope select, .runner-order li div {
		flex-basis: 65%;
	}
	.override {
		flex-wrap: wrap;
	}
	.override > div {
		flex-basis: 100%;
	}
}

.runner-order [role="alert"]:empty, .reuse:empty {
	display: none;
}

.runner-order [role="alert"] {
	color: var(--cp-danger, #cf222e);
}

.runner-order li div button, .reuse button {
	margin: 4px 6px 0 0;
	font-size: 13px;
}
`;

	// CpToolkit/src/ui/form/controls.ts
	function createSwitch(accessibleName, onChange) {
		const input = h("input", {type: "checkbox", ariaLabel: accessibleName});
		input.setAttribute("role", "switch");
		input.addEventListener("change", () => onChange(input.checked));
		return {
			element: h("label", {className: "switch"}, input, h("span")),
			setChecked(checked) {
				input.checked = checked;
			},
		};
	}

	function createToggleButtons(labels, checked, onChange) {
		const buttons = [false, true].map((value) => {
			const button = h("button", {type: "button", textContent: value ? labels.on : labels.off});
			button.setAttribute("aria-pressed", String(value === checked));
			button.addEventListener("click", () => {
				for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
				onChange(value);
			});
			return button;
		});
		const group = h("span", {className: "segmented"}, ...buttons);
		group.setAttribute("role", "group");
		return group;
	}

	function createField(label, control, errorMessage) {
		const error = h("span", {className: "field-error", textContent: errorMessage, hidden: true});
		const caption = h("span", {className: "field-label", textContent: label});
		const leading =
			control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "color");
		const grouped = control.getAttribute("role") === "group";
		if (grouped) control.setAttribute("aria-label", label);
		return {
			element: h(
				grouped ? "div" : "label",
				{className: "field"},
				...(leading ? [control, caption] : [caption, control]),
				error,
			),
			setInvalid(invalid) {
				control.setAttribute("aria-invalid", String(invalid));
				error.hidden = !invalid;
			},
		};
	}

	// CpToolkit/src/features/settings-panel/option-field.ts
	function createControl(definition, value, translate, {validate, commit}) {
		switch (definition.kind) {
			case "boolean": {
				if (definition.buttons) {
					const {off, on} = definition.buttons;
					return createToggleButtons({off: translate(off), on: translate(on)}, value === true, commit);
				}
				const input = h("input", {type: "checkbox", checked: value === true});
				input.addEventListener("change", () => commit(input.checked));
				return input;
			}
			case "number": {
				const input = h("input", {type: "number", value: String(value)});
				if (definition.min !== undefined) input.min = String(definition.min);
				if (definition.max !== undefined) input.max = String(definition.max);
				if (definition.integer) input.step = "1";
				input.addEventListener("input", () => validate(input.valueAsNumber));
				input.addEventListener("change", () => commit(input.valueAsNumber));
				return input;
			}
			case "select": {
				const select = h(
					"select",
					{},
					...definition.choices.map((choice) => {
						return h("option", {value: choice.value, textContent: translate(choice.label)});
					}),
				);
				select.value = String(value);
				select.addEventListener("change", () => commit(select.value));
				return select;
			}
			case "color":
			case "text": {
				const input = h("input", {type: definition.kind, value: String(value)});
				if (definition.kind === "text" && definition.placeholder !== undefined)
					input.placeholder = definition.placeholder;
				input.addEventListener("input", () => validate(input.value));
				input.addEventListener("change", () => commit(input.value));
				return input;
			}
		}
	}

	function createOptionField({definition, value, translate, onChange}) {
		const check = (rawValue) => {
			const normalized = definition.normalize(rawValue);
			field.setInvalid(normalized === undefined);
			return normalized;
		};
		const control = createControl(definition, value, translate, {
			validate: check,
			commit(rawValue) {
				const normalized = check(rawValue);
				if (normalized !== undefined) onChange(normalized);
			},
		});
		const invalidMessage = translate(definition.invalidMessage ?? "settings.invalidValue");
		const field = createField(translate(definition.label), control, invalidMessage);
		const layout = definition.kind === "boolean" && definition.buttons ? "select" : definition.kind;
		field.element.classList.add(`field-${layout}`);
		if (definition.kind === "text" && definition.paired) field.element.classList.add("field-paired");
		return field.element;
	}

	// CpToolkit/src/features/settings-panel/shortcut-list.ts
	function createKeyCaps(value) {
		const keys = value === "" ? [] : value.split("+");
		return h("span", {className: "shortcut-keys"}, ...keys.map((key) => h("kbd", {textContent: key})));
	}

	function createRow({definition, value, onChange}, {translate, dialog}, refreshFilter) {
		let current = value;
		let keys = createKeyCaps(current);
		const label = translate(definition.label);
		const element = h("button", {type: "button", className: "shortcut-row"}, h("span", {textContent: label}), keys);
		const edit = (event) => {
			event.preventDefault();
			dialog.edit({
				action: label,
				value: current,
				modifiersOnly: definition.suffixes !== undefined,
				onCommit(next) {
					current = next;
					const updated = createKeyCaps(current);
					keys.replaceWith(updated);
					keys = updated;
					onChange(next);
					refreshFilter();
				},
			});
		};
		element.addEventListener("dblclick", edit);
		element.addEventListener("contextmenu", edit);
		element.addEventListener("keydown", (event) => {
			if (event.key === "Enter" && !event.repeat) edit(event);
		});
		return {element, matches: (combo) => matchesShortcut(current, combo, definition.suffixes)};
	}

	function createShortcutList(params) {
		const {entries, site, translate, dialog} = params;
		let pressed = null;
		const refreshFilter = () => {
			if (pressed) filter(pressed);
		};
		const groups = [...Map.groupBy(entries, ({definition}) => definition.group)].map(([group, members]) => {
			const rows = members.map((entry) => createRow(entry, params, refreshFilter));
			return {element: createGroup(group, rows, site, translate), rows};
		});
		const searching = h("span", {className: "shortcut-searching", hidden: true});
		const noMatch = h("p", {className: "empty", textContent: translate("settings.shortcutNoMatch"), hidden: true});
		const filter = (next) => {
			pressed = next;
			let found = false;
			for (const {element, rows} of groups) {
				let visible = false;
				for (const row of rows) {
					row.element.hidden = next !== null && !row.matches(next.combo);
					visible ||= !row.element.hidden;
				}
				element.hidden = !visible;
				if (next !== null && visible) element.open = true;
				found ||= visible;
			}
			noMatch.hidden = found;
			searching.hidden = next === null;
			searching.replaceChildren(
				h("span", {textContent: translate("settings.shortcutSearching")}),
				createKeyCaps(next?.value ?? ""),
				h("button", {
					type: "button",
					textContent: translate("settings.shortcutRemove"),
					onclick: () => filter(null),
				}),
			);
		};
		const search = h("button", {
			type: "button",
			className: "shortcut-search",
			textContent: translate("settings.shortcutSearch"),
			onclick: () => dialog.search({pressed, onSearch: filter}),
		});
		return h(
			"div",
			{className: "shortcut-list"},
			h("div", {className: "shortcut-toolbar"}, searching, search),
			...groups.map(({element}) => element),
			noMatch,
		);
	}

	function createGroup(group, rows, site, translate) {
		const showNote = group.note && (site === null || group.note.sites.includes(site));
		return h(
			"details",
			{className: "shortcut-group", open: true},
			h("summary", {textContent: translate(group.title)}),
			...(showNote && group.note
				? [h("p", {className: "shortcut-note", textContent: translate(group.note.message)})]
				: []),
			...rows.map((row) => row.element),
		);
	}

	// CpToolkit/src/features/settings-panel/feature-row.ts
	var STATUS_MESSAGES = {
		disabled: "status.disabled",
		outOfScope: "status.outOfScope",
		pending: "status.pending",
		running: "status.running",
		reloadRequired: "status.reloadRequired",
		failed: "status.failed",
	};

	function createOptionsSection(params) {
		const {feature, settings, translate} = params;
		const definitions = Object.entries(feature.options).filter(([, definition]) =>
			isOptionOnSite(definition, settings.site),
		);
		if (definitions.length === 0) return null;
		const section = h(
			"details",
			{className: "feature-options"},
			h("summary", {textContent: translate("settings.options")}),
		);
		const populate = () => {
			if (!section.open) return;
			section.removeEventListener("toggle", populate);
			if (params.openDedicated) {
				section.append(
					h("button", {
						type: "button",
						textContent: translate("easyTest.settings"),
						onclick: params.openDedicated,
					}),
				);
			} else {
				section.append(createFields(params, definitions));
			}
		};
		section.addEventListener("toggle", populate);
		return section;
	}

	function createFields({feature, settings, translate, shortcutDialog}, definitions) {
		const values = {...normalizeOptions(feature.options, settings.storedOptions(feature.id))};
		const fields = [];
		const shortcuts = [];
		const conditional = [];
		const showMatching = () => {
			for (const {field, condition} of conditional) field.hidden = values[condition.key] !== condition.value;
		};
		for (const [key, definition] of definitions) {
			const onChange = (value) => {
				if (definition.shared) settings.setSharedOption(feature.id, key, value);
				else settings.setOption(feature.id, key, value);
				values[key] = value;
				showMatching();
			};
			if (definition.kind === "shortcut") {
				shortcuts.push({definition, value: String(values[key]), onChange});
				continue;
			}
			const field = createOptionField({definition, value: values[key], translate, onChange});
			if (definition.shownWhen) conditional.push({field, condition: definition.shownWhen});
			fields.push(field);
		}
		showMatching();
		if (shortcuts.length > 0) {
			fields.push(
				createShortcutList({entries: shortcuts, site: settings.site, translate, dialog: shortcutDialog}),
			);
		}
		return h("div", {className: "feature-fields"}, ...fields);
	}

	function createFeatureRow(params) {
		const {feature, settings, runtime, translate, showStatus} = params;
		const title = translate(feature.title);
		const toggle = createSwitch(title, (enabled) => settings.setEnabled(feature.id, enabled));
		const statusLabel = h("span", {className: "status", hidden: !showStatus});
		const summary = h(
			"div",
			{className: "feature-summary"},
			h(
				"div",
				{className: "feature-text"},
				h("div", {className: "feature-title", textContent: title}),
				h("div", {
					className: "feature-description",
					textContent: translate(feature.description),
				}),
			),
			statusLabel,
			toggle.element,
		);
		const optionsSection = createOptionsSection(params);
		const element = h("article", {className: "feature"}, summary);
		if (optionsSection) element.append(optionsSection);
		const status = () => runtime.statusOf(feature.id);
		return {
			element,
			status,
			refresh() {
				const current = status();
				statusLabel.textContent = translate(STATUS_MESSAGES[current.state]);
				statusLabel.dataset.state = current.state;
				statusLabel.title = current.state === "failed" ? current.message : "";
				toggle.setChecked(settings.isEnabled(feature.id, feature.defaultEnabled));
			},
		};
	}

	// CpToolkit/src/application/execution/runner-versions.ts
	function browserLanguage(family) {
		if (family === "python3") return {name: runnerCatalog.pyodide.name, engine: "Pyodide"};
		const languages = runnerCatalog.browser;
		return Object.hasOwn(languages, family) ? languages[family] : undefined;
	}

	function publicServerAt({api, url}) {
		return runnerCatalog.servers.find((server) => server.api === api && server.url === url.replace(/\/$/, ""));
	}

	function endpointVersion(target, family) {
		const server = publicServerAt(target);
		return server?.compilers[family] === target.compiler ? server.names[family] : undefined;
	}

	// CpToolkit/src/features/settings-panel/endpoint.ts
	function parseEndpoint(raw) {
		const value = raw.trim();
		const address = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(value) ? "http://" + value : value;
		if (!/^https?:\/\/[^\s?#@\\]+$/i.test(address) || !URL.canParse(address)) return;
		const url = new URL(address);
		const match = url.pathname.match(/\/(languages\/([^/]+)|api\/compiler\/([^/]+)\/compile)\/?$/);
		if (!match) return {api: "local", url: url.href, compiler: ""};
		const api = match[2] ? "judge0" : "godbolt";
		const compiler = match[2] ?? match[3];
		if (!validCompiler(api, compiler)) return;
		return {api, compiler, url: url.origin + url.pathname.slice(0, match.index)};
	}

	function endpointForm(t, add, editing = false) {
		const url = h("input", {
			type: "text",
			ariaLabel: "URL",
			placeholder: "http://localhost:8081",
			autocomplete: "off",
		});
		const error = h("small", {role: "alert"});
		const register = h("button", {
			type: "button",
			textContent: t(editing ? "easyTest.saveUrl" : "easyTest.register"),
			onclick() {
				const target = parseEndpoint(url.value);
				if (!target || !add(target)) {
					error.textContent = t(target ? "easyTest.duplicate" : "easyTest.invalidUrl");
					url.focus();
					return;
				}
				error.textContent = url.value = "";
			},
		});
		url.onkeydown = (event) => {
			if (event.key !== "Enter" || event.isComposing) return;
			event.preventDefault();
			register.click();
		};
		return h(
			"div",
			{className: "endpoint"},
			h("strong", {textContent: t(editing ? "easyTest.editUrl" : "easyTest.addUrl")}),
			h("div", {}, url, register),
			error,
			h("small", {textContent: t("easyTest.apiNote")}),
		);
	}

	// CpToolkit/src/features/settings-panel/runner-order.ts
	function createRunnerOrder(value, translate, commit, targets) {
		let orders = readRunnerOrders(value) ?? {};
		let baseline = {...orders};
		const warning = h("small", {role: "alert"});
		if (!readRunnerOrders(value)) {
			return h(
				"div",
				{className: "runner-order"},
				h("p", {role: "alert", textContent: translate("easyTest.damaged")}),
				h("button", {
					type: "button",
					textContent: translate("easyTest.restoreOrder"),
					onclick(event) {
						if ((targets.latest?.() ?? value) !== value) return;
						commit("{}");
						event.currentTarget.parentElement?.replaceWith(
							createRunnerOrder("{}", translate, commit, targets),
						);
					},
				}),
			);
		}
		const languages = languageCatalog.families.toSorted((a, b) => a.name.localeCompare(b.name));
		const language = h(
			"select",
			{ariaLabel: translate("easyTest.orderLanguage")},
			h("option", {value: "", textContent: translate("easyTest.chooseLanguage")}),
			...languages.map(({id, name}) => h("option", {value: id, textContent: name})),
		);
		const reset = h("button", {type: "button"});
		const list = h("ol");
		const overrides = h("div", {className: "overrides"});
		const note = h("small", {textContent: translate("easyTest.orderNote")});
		const editor = h("div", {className: "editor"});

		function enabled({api, compiler, url}) {
			return {api, compiler, url};
		}

		function endpointAddress(item) {
			if (item.api === "local") return item.url;
			return (
				item.url +
				(item.api === "judge0" ? "/languages/" + item.compiler : "/api/compiler/" + item.compiler + "/compile")
			);
		}

		function linked(target) {
			return (
				target.api === "local" &&
				!target.compiler &&
				targets.enabled &&
				!!targets.url &&
				URL.canParse(targets.url) &&
				new URL(targets.url).href === target.url
			);
		}

		function populate(key) {
			language.value = key;
			const reuse = h("div", {className: "reuse"});
			editor.replaceChildren(
				note,
				list,
				endpointForm(translate, (target) => {
					const current = orderOf(key);
					if (current.some((item) => targetKey(item) === targetKey(target))) return false;
					if (linked(target)) return false;
					orders[key] = [...current, target];
					save();
					return true;
				}),
				reuse,
			);
			render();
		}

		const control = h(
			"div",
			{className: "runner-order"},
			h("div", {className: "scope"}, language, reset),
			warning,
			editor,
			h("h3", {textContent: translate("easyTest.overrides")}),
			overrides,
		);

		function orderOf(key) {
			return runnerOrder(orders, key, defaultRunnerOrder(key, targets.site));
		}

		function nameOf(kind, key) {
			if (typeof kind !== "string") {
				const address = kind.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
				if (kind.api === "local") return address + (kind.compiler ? " · " + kind.compiler : "");
				return SERVER_NAMES[kind.api] + " · " + address + " · " + kind.compiler;
			}
			if (kind === "godbolt" || kind === "judge0") return SERVER_NAMES[kind];
			if (kind === "paiza") return "PaizaIO";
			if (kind === "wandbox") return "Wandbox";
			if (kind === "local") return targets.host + (targets.enabled ? "" : " (OFF)");
			if (kind === "judge") return targets.judge ?? "";
			if (key === "text") return "Text";
			return browserLanguage(key)?.engine ?? "Browser";
		}

		function versionOf(kind, key) {
			if (typeof kind !== "string") return endpointVersion(kind, key);
			if (kind === "godbolt" || kind === "judge0")
				return runnerCatalog.servers.find(({api}) => api === kind)?.names[key];
			if (kind === "paiza") return runnerCatalog.paiza.languages.find((entry) => entry.family === key)?.label;
			return kind === "browser" ? browserLanguage(key)?.name : undefined;
		}

		function visible(key, kinds = orderOf(key)) {
			return kinds.filter((kind) => {
				if (kind === "judge") return targets.judge !== null;
				if (kind === "godbolt" || kind === "judge0") {
					return runnerCatalog.servers.some(
						({api, compilers}) => api === kind && compilers[key] !== undefined,
					);
				}
				if (kind === "paiza") return runnerCatalog.paiza.languages.some((entry) => entry.family === key);
				if (kind === "wandbox") return runnerCatalog.wandbox.families.includes(key);
				if (kind === "browser") return key === "text" || browserLanguage(key) !== undefined;
				return true;
			});
		}

		function save(key = language.value) {
			const latest = targets.latest ? readRunnerOrders(targets.latest()) : baseline;
			if (!latest || JSON.stringify(baseline[key]) !== JSON.stringify(latest[key])) {
				orders = {...(latest ?? baseline)};
				warning.textContent = translate("easyTest.conflict");
			} else {
				const changed = orders[key];
				orders = {...latest};
				if (changed) orders[key] = changed;
				else delete orders[key];
				commit(JSON.stringify(orders));
				warning.textContent = "";
			}
			baseline = {...orders};
			render();
		}

		function inherit(key) {
			delete orders[key];
			save(key);
			language.focus();
		}

		function renderOverrides() {
			const rows = languages
				.filter(({id}) => orders[id])
				.map(({id, name}) => {
					const order = visible(id)
						.filter(isActive)
						.map((kind) => nameOf(kind, id))
						.join(" → ");
					const edit = h("button", {
						type: "button",
						textContent: translate("easyTest.editOrder"),
						onclick() {
							populate(id);
							language.focus();
						},
					});
					const remove = h("button", {
						type: "button",
						textContent: translate("easyTest.inherit"),
						onclick: () => inherit(id),
					});
					return h(
						"div",
						{className: "override"},
						h("div", {}, h("strong", {textContent: name}), h("div", {textContent: order})),
						edit,
						remove,
					);
				});
			overrides.replaceChildren(
				...(rows.length ? rows : [h("small", {textContent: translate("easyTest.noOverrides")})]),
			);
		}

		function render() {
			const key = language.value;
			const order = visible(key).filter(isActive);
			const reuse = editor.querySelector(".reuse");
			const known = new Set(orderOf(key).map(targetKey));
			reuse.replaceChildren();
			for (const item of Object.values(orders).flat()) {
				if (
					typeof item === "string" ||
					item.api !== "local" ||
					item.compiler ||
					linked(item) ||
					known.has(targetKey(item))
				)
					continue;
				known.add(targetKey(item));
				reuse.append(
					h("button", {
						type: "button",
						textContent: "+ " + nameOf(item, key),
						onclick() {
							orders[key] = [...orderOf(key), enabled(item)];
							save();
						},
					}),
				);
			}
			reset.textContent = translate("easyTest.inherit");
			reset.hidden = !orders[key];
			reset.onclick = () => inherit(key);
			editor.hidden = !key;
			const unused = visible(key, [...builtins, ...orderOf(key).filter((item) => !isActive(item))]).filter(
				(kind) => !order.some((item) => targetKey(item) === targetKey(kind)),
			);
			list.replaceChildren(
				...[...order, ...unused].map((kind, index) => {
					const name = nameOf(kind, key);
					const move = (delta) => {
						const target = index + delta;
						const other = order[target];
						const action = translate(delta < 0 ? "easyTest.up" : "easyTest.down");
						return h("button", {
							type: "button",
							disabled: !other,
							textContent: delta < 0 ? "↑" : "↓",
							title: action,
							ariaLabel: name + " " + action,
							onclick() {
								if (!other) return;
								orders[key] = orderOf(key).map((item) =>
									item === kind ? other : item === other ? kind : item,
								);
								save();
								const buttons = list.children[target]?.querySelectorAll(":scope > button");
								const button = buttons?.[delta < 0 ? 0 : 1];
								(button?.disabled ? buttons?.[delta < 0 ? 1 : 0] : button)?.focus();
							},
						});
					};
					const detail =
						typeof kind !== "string"
							? kind.api === "local"
								? translate("easyTest.addedServer")
								: kind.url
							: kind === "local"
								? translate("easyTest.linkedServer")
								: kind === "judge"
									? translate("easyTest.customTest")
									: kind === "browser"
										? translate("easyTest.onDevice")
										: translate("easyTest.external");
					const info = h(
						"div",
						{},
						h("strong", {textContent: name}),
						h("small", {
							textContent: [
								versionOf(kind, key),
								detail,
								key === "cpp" && translate(`easyTest.acl.${aclSupport(targetKey(kind))}`),
							]
								.filter(Boolean)
								.join(" · "),
						}),
					);
					if (typeof kind !== "string") {
						const edit = h("button", {
							type: "button",
							textContent: translate("easyTest.editOrder"),
							onclick() {
								const form = endpointForm(
									translate,
									(target) => {
										if (
											linked(target) ||
											orderOf(key).some(
												(item) => item !== kind && targetKey(item) === targetKey(target),
											)
										)
											return false;
										orders[key] = orderOf(key).map((item) =>
											item === kind
												? kind.disabled
													? {...target, disabled: "yes"}
													: target
												: item,
										);
										save();
										return true;
									},
									true,
								);
								info.replaceChildren(form);
								const input = form.querySelector("input");
								input.value = endpointAddress(kind);
								input.focus();
							},
						});
						const del = h("button", {
							type: "button",
							textContent: translate("easyTest.deleteUrl"),
							disabled: isActive(kind) && order.length < 2,
							onclick() {
								orders[key] = orderOf(key).filter((item) => item !== kind);
								save();
							},
						});
						info.append(edit, del);
						if (kind.api === "local" && targets.check) {
							const check = targets.check;
							const status = h("small", {role: "status"});
							const probe = h("button", {
								type: "button",
								textContent: translate("easyTest.checkUrl"),
								async onclick() {
									probe.disabled = true;
									status.textContent = translate("easyTest.pending");
									try {
										status.textContent =
											(await check(kind, key)) ?? translate("easyTest.unavailable");
									} catch {
										status.textContent = translate("easyTest.connectFailed");
									} finally {
										probe.disabled = false;
									}
								},
							});
							info.append(probe, status);
						}
					}
					if (index >= order.length) {
						const enable = translate("easyTest.enableRunner");
						return h(
							"li",
							{className: "inactive"},
							h("span", {className: "rank", textContent: "–"}),
							info,
							h("button", {
								type: "button",
								textContent: enable,
								ariaLabel: name + " " + enable,
								onclick() {
									orders[key] = [
										...orderOf(key).filter((item) => item !== kind),
										typeof kind === "string" ? kind : enabled(kind),
									];
									save();
								},
							}),
						);
					}
					const remove = h("button", {
						type: "button",
						disabled: order.length < 2,
						textContent: translate("easyTest.exclude"),
						ariaLabel: name + " " + translate("easyTest.exclude"),
						onclick() {
							orders[key] =
								typeof kind === "string"
									? orderOf(key).filter((item) => item !== kind)
									: orderOf(key).map((item) => (item === kind ? {...kind, disabled: "yes"} : item));
							save();
						},
					});
					return h(
						"li",
						{},
						h("span", {className: "rank", textContent: String(index + 1)}),
						info,
						move(-1),
						move(1),
						remove,
					);
				}),
			);
			renderOverrides();
		}

		language.onchange = () => populate(language.value);
		populate("");
		return control;
	}

	// CpToolkit/src/features/settings-panel/settings-panel.css
	var settings_panel_default = `/* 押しやすいように、この画面のボタンは高くする */
button {
	min-height: 36px;
	padding: 6px 16px;
}

/* 足元の再読み込みボタンの横に出す。[hidden] が display に負けないよう、表示するときだけ指定する */
.notice:not([hidden]) {
	display: inline-block;
	padding: 6px 12px;
	border-radius: 8px;
	background: var(--cp-notice-surface);
	color: var(--cp-notice-text);
	font-size: 13px;
}

.error {
	margin: 0 0 16px;
	color: var(--cp-danger);
}

.empty {
	margin: 0;
	color: var(--cp-text-muted);
}

.category + .category {
	margin-top: 20px;
}

.category h3 {
	margin: 0 0 8px;
	color: var(--cp-text-muted);
	font-size: 13px;
	font-weight: 600;
}

.feature {
	border: 1px solid var(--cp-border);
	border-radius: 8px;
}

.feature + .feature {
	margin-top: 8px;
}

.feature-summary {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 10px 12px;
}

.feature-text {
	flex: 1;
	min-width: 0;
}

.feature-title {
	font-weight: 600;
}

.feature-description {
	color: var(--cp-text-muted);
	font-size: 13px;
}

.status {
	flex: none;
	color: var(--cp-text-muted);
	font-size: 12px;
}

.status[data-state="running"] {
	color: var(--cp-success);
}

.status[data-state="failed"] {
	color: var(--cp-danger);
}

.status[data-state="reloadRequired"] {
	color: var(--cp-notice-text);
}

.feature-options {
	padding: 0 12px 4px;
}

.feature-options summary {
	color: var(--cp-text-muted);
	font-size: 13px;
	cursor: pointer;
}

/* 「詳細設定」の見出しは、上下の余白まで押せるようにする */
.feature-options > summary {
	padding: 6px 0;
}

/* 長い項目名が折り返さないよう、ほかの画面より広くする */
dialog {
	width: min(720px, calc(100vw - 32px));
}

/* 詳細設定が縦に長くならないよう、小さな項目は横に並べる */
.feature-fields {
	display: flex;
	flex-wrap: wrap;
	gap: 8px 16px;
	padding: 4px 0 8px;
}

.toast-fields {
	display: flex;
	flex-wrap: wrap;
	gap: 8px 16px;
}

.toast-fields > :is(.field-select, .field-number) {
	flex: 0 0 100%;
	min-width: 0;
}

.toast-fields > .field-boolean {
	flex: 1 1 215px;
	min-width: 0;
}

.feature-fields > * {
	flex: 0 0 100%;
	min-width: 0;
}

/* 半分の幅に収まるものは2つ並べる。相手がいないか、収まらないものは、右の端まで使う */
.feature-fields > :is(.field-boolean, .field-color, .field-paired) {
	flex: 1 0 auto;
	min-width: calc(50% - 8px);
	max-width: 100%;
}

/* チェックボックスと色は、見出しを右に添える */
.field.field-boolean,
.field.field-color {
	display: flex;
	align-items: center;
	gap: 8px;
	min-height: 32px;
	cursor: pointer;
}

.field-boolean .field-label,
.field-color .field-label {
	color: var(--cp-text);
}

/* そのほかの項目は、見出しの右に入力欄を置く。見出しが長ければ、入力欄を次の行の右端に送る */
.field.field-text,
.field.field-number,
.field.field-select {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 4px 16px;
}

:is(.field-text, .field-number, .field-select) > .field-label {
	flex: 1 1 auto;
}

:is(.field-text, .field-number, .field-select) > :is(input, select, .segmented) {
	flex: 0 0 240px;
	max-width: 100%;
	margin-left: auto;
}

/* 2つの状態をつなげて並べ、選んでいる方を塗る */
.segmented {
	display: flex;
}

.segmented > button {
	flex: 1;
	border-radius: 0;
}

.segmented > button:first-child {
	border-radius: 6px 0 0 6px;
}

.segmented > button:last-child {
	margin-left: -1px;
	border-radius: 0 6px 6px 0;
}

.segmented > button[aria-pressed="true"] {
	border-color: var(--cp-accent);
	background: var(--cp-accent);
	color: var(--cp-on-accent);
}

/* 組で使う文字の欄は、入力欄が残りの幅を使う */
.field.field-paired {
	flex-wrap: nowrap;
	gap: 8px;
}

.field-paired > .field-label {
	flex: none;
}

.field.field-paired > input {
	flex: 1 1 80px;
	min-width: 80px;
}

.field-error {
	flex-basis: 100%;
}

.backup-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.update-feedback {
	display: flex;
	flex: 0 0 100%;
	justify-content: flex-end;
	align-items: center;
	gap: 8px;
	min-height: 36px;
	color: var(--cp-text-muted);
	font-size: 12px;
	overflow-wrap: anywhere;
}

.footer-version {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-left: auto;
	color: var(--cp-text-muted);
	font-size: 12px;
}

/* リンクも、ほかのボタンと同じ見た目にして、押せることが分かるようにする */
.button-link {
	display: inline-flex;
	align-items: center;
	min-height: 36px;
	padding: 6px 16px;
	box-sizing: border-box;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface-muted);
	color: var(--cp-text);
	text-decoration: none;
	cursor: pointer;
}

.button-link:hover {
	border-color: var(--cp-text-muted);
}

/* 更新するボタンは、ほかより目立たせる */
.button-link.primary {
	border-color: var(--cp-accent);
	background: var(--cp-accent);
	color: var(--cp-on-accent);
	font-weight: 600;
}
`;

	// CpToolkit/src/features/settings-panel/easy-test-settings.ts
	function openEasyTestSettings(params, siteName, runners) {
		const {feature, settings, translate, showStatus, runtime} = params;
		const modal = createModal({
			title: [translate("easyTest.settings"), siteName].filter(Boolean).join(" · "),
			closeLabel: translate("settings.close"),
			css: [form_default, settings_panel_default, easy_test_settings_default].join(`
`),
		});
		const {url} = normalizeOptions(localRunnerSettings.options, settings.storedOptions(localRunnerSettings.id));
		const latest = () => storedOrderValue(settings.storedOptions(feature.id));
		const editor = createRunnerOrder(
			latest(),
			translate,
			(value) => settings.setOption(feature.id, "runnerOrder", value),
			{
				...(runners && {check: runners.checkEndpoint.bind(runners)}),
				latest,
				url: String(url),
				host: URL.canParse(String(url)) ? new URL(String(url)).host : translate("settings.invalidValue"),
				enabled: settings.isEnabled(localRunnerSettings.id, localRunnerSettings.defaultEnabled),
				judge: settings.site === "atcoder" ? siteName || "AtCoder" : null,
				site: settings.site,
			},
		);
		const others = Object.entries(feature.options).filter(
			([key, option]) => key !== "runnerOrder" && isOptionOnSite(option, settings.site),
		);
		modal.body.append(
			h("h3", {textContent: translate("easyTest.order")}),
			h("p", {className: "order-description", textContent: translate("easyTest.orderDescription")}),
			editor,
			h("h3", {textContent: translate("easyTest.otherSettings")}),
			createFields(params, others),
		);
		const notice = h("span", {className: "notice", textContent: translate("settings.reloadNotice")});
		const refresh = () => {
			notice.hidden = runtime.statusOf(feature.id).state !== "reloadRequired";
		};
		if (showStatus) {
			modal.footer.append(
				h("button", {
					type: "button",
					textContent: translate("settings.reload"),
					onclick: () => location.reload(),
				}),
				notice,
			);
			modal.body.addEventListener("click", refresh);
			modal.body.addEventListener("change", refresh);
			refresh();
		} else {
			modal.footer.hidden = true;
		}
		modal.element.addEventListener(
			"close",
			() => {
				const root = modal.element.getRootNode();
				if (root instanceof ShadowRoot) root.host.remove();
			},
			{once: true},
		);
		modal.open();
	}

	// CpToolkit/src/features/settings-panel/shortcut-dialog.css
	var shortcut_dialog_default = `dialog {
	width: min(360px, calc(100vw - 32px));
}

.shortcut-action {
	margin: 0 0 8px;
}

.shortcut-input {
	width: 100%;
	padding: 6px 8px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface);
	color: var(--cp-text);
	font: inherit;
}

.shortcut-prompt {
	margin: 8px 0 0;
	color: var(--cp-text-muted);
	font-size: 12px;
}

.modal-footer {
	justify-content: flex-end;
}
`;

	// CpToolkit/src/features/settings-panel/shortcut-dialog.ts
	function readModifiers2(event) {
		const value = readModifierSetting(modifiersOf(event).join("+"));
		return value ? {value, combo: value} : null;
	}

	function readCombo(event) {
		const combo = comboOf(event);
		const value = readShortcutSetting(combo);
		return value ? {value, combo} : null;
	}

	function createShortcutDialog(translate) {
		let modal = null;
		let session = null;
		const action = h("p", {className: "shortcut-action"});
		const field = h("input", {type: "text", readOnly: true, className: "shortcut-input"});
		const prompt = h("p", {className: "shortcut-prompt"});
		field.addEventListener("keydown", (event) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				modal?.close();
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			if (!session || event.repeat || event.isComposing || isAltGraphInput(event)) return;
			const pressed = session.read(event);
			if (!pressed) return;
			field.value = pressed.value;
			session.onPress(pressed);
		});
		const create = () => {
			const created = createModal({title: translate("settings.shortcutTitle"), css: shortcut_dialog_default});
			field.setAttribute("aria-label", translate("settings.shortcutTitle"));
			created.body.append(action, field, prompt);
			return created;
		};
		const open = (next) => {
			modal ??= create();
			session = next;
			action.textContent = next.action;
			action.hidden = next.action === "";
			prompt.textContent = translate(next.prompt);
			field.value = next.value;
			modal.footer.replaceChildren(
				...next.buttons.map(([label, run]) =>
					h("button", {
						type: "button",
						textContent: translate(label),
						onclick: () => {
							run();
							modal?.close();
						},
					}),
				),
			);
			modal.open();
			field.focus();
		};
		return {
			edit({action: name, value, modifiersOnly, onCommit}) {
				open({
					prompt: modifiersOnly ? "settings.shortcutModifierPrompt" : "settings.shortcutPrompt",
					action: name,
					value,
					read: modifiersOnly ? readModifiers2 : readCombo,
					onPress: () => {
					},
					buttons: [
						["settings.shortcutRemove", () => onCommit("")],
						["settings.shortcutCancel", () => {
						}],
						["settings.shortcutOk", () => onCommit(field.value)],
					],
				});
			},
			search({pressed, onSearch}) {
				open({
					prompt: "settings.shortcutSearchPrompt",
					action: translate("settings.shortcutSearch"),
					value: pressed?.value ?? "",
					read: (event) => readCombo(event) ?? readModifiers2(event),
					onPress: onSearch,
					buttons: [
						["settings.shortcutRemove", () => onSearch(null)],
						["settings.shortcutOk", () => {
						}],
					],
				});
			},
		};
	}

	// CpToolkit/src/features/settings-panel/shortcut-list.css
	var shortcut_list_default = `.shortcut-toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: flex-end;
	gap: 8px;
}

.shortcut-searching {
	display: inline-flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-right: auto;
	color: var(--cp-text-muted);
	font-size: 13px;
}

.shortcut-group {
	margin-top: 8px;
}

.shortcut-group summary {
	font-weight: 600;
	font-size: 13px;
	cursor: pointer;
}

.shortcut-note {
	margin: 4px 0;
	color: var(--cp-text-muted);
	font-size: 12px;
}

.shortcut-row {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 4px 12px;
	width: 100%;
	min-height: 30px;
	padding: 3px 8px 3px 16px;
	border: 1px solid transparent;
	background: none;
	text-align: left;
	/* ダブルクリックで文字が選択されないようにする */
	user-select: none;
	cursor: default;
}

.shortcut-row:hover {
	border-color: transparent;
	background: var(--cp-surface-muted);
}

.shortcut-keys {
	display: inline-flex;
	gap: 3px;
	margin-left: auto;
}

.shortcut-keys kbd {
	min-width: 24px;
	padding: 0 6px;
	border: 1px solid var(--cp-border);
	border-radius: 5px;
	color: var(--cp-text-muted);
	font: 12px/20px system-ui, -apple-system, "Segoe UI", sans-serif;
	text-align: center;
}
`;

	// CpToolkit/src/features/settings-panel/version-status.ts
	function createVersionStatus(updates, translate) {
		const link = (className, href, textContent) => {
			return h("a", {
				className: `button-link ${className}`,
				href,
				target: "_blank",
				rel: "noopener",
				textContent,
			});
		};
		const changelogUrl = (version) => `${translate("update.changelogUrl")}#${changelogAnchor(version)}`;
		const {current} = updates.status();
		const feedback = h("div", {className: "update-feedback", role: "status"});
		const refresh = () => {
			const {latest, downloadUrl} = updates.status();
			feedback.hidden = latest === null;
			feedback.replaceChildren(...(latest === null ? [] : [`${translate("update.available")} v${latest}`]));
			if (latest === null || downloadUrl === null) return;
			feedback.append(
				link("primary", downloadUrl, translate("update.install")),
				link("changes-link", changelogUrl(latest), translate("update.changes")),
			);
		};
		updates.subscribe(refresh);
		const controls = h(
			"span",
			{className: "footer-version"},
			h("span", {className: "version-text", textContent: `v${current}`}),
			link("changelog-link", changelogUrl(current), translate("update.changelog")),
		);
		return {feedback, controls, refresh};
	}

	// CpToolkit/src/features/settings-panel/index.ts
	function downloadText(fileName, text) {
		const url = URL.createObjectURL(new Blob([text], {type: "application/json"}));
		h("a", {href: url, download: fileName}).click();
		URL.revokeObjectURL(url);
	}

	function createSettingsPanel(dependencies) {
		let view = null;
		return {
			open(target) {
				view ??= createPanelView(dependencies);
				view.open(target);
			},
		};
	}

	function createPanelView(dependencies) {
		const {features, settings, runtime, translate, updates, sites = [], currentSite = null} = dependencies;
		const siteOf = (route) => route.slice(0, route.indexOf(":"));
		const tabSites = sites.filter(({id}) =>
			features.some(({routes}) => routes.some((route) => siteOf(route) === id)),
		);
		let selectedSite = tabSites.find(({id}) => id === currentSite)?.id ?? tabSites[0]?.id ?? null;
		const tabs = createSiteTabs({
			label: translate("settings.sites"),
			current: currentSite,
			onSelect(id) {
				selectedSite = id;
				render();
			},
		});
		tabs.element.hidden = tabSites.length === 0;
		const notice = h("span", {
			className: "notice",
			role: "status",
			textContent: translate("settings.reloadNotice"),
			hidden: true,
		});
		const importError = h("p", {className: "error", textContent: translate("settings.importFailed"), hidden: true});
		const content = h("div");
		let rows = [];
		let modal = null;
		const shortcutDialog = createShortcutDialog(translate);
		const versionStatus = createVersionStatus(updates, translate);
		const refresh = () => {
			for (const row of rows) row.refresh();
			notice.hidden =
				selectedSite !== currentSite || !rows.some((row) => row.status().state === "reloadRequired");
		};
		const rowParams = (feature, site) => {
			const params = {
				feature,
				settings: settings.forSite(site),
				runtime,
				translate,
				showStatus: site === currentSite,
				shortcutDialog,
			};
			if (feature.id !== "easy-test") return params;
			const name = sites.find((item) => item.id === site)?.name ?? "";
			return {...params, openDedicated: () => openEasyTestSettings(params, name, dependencies.runners)};
		};
		const render = () => {
			rows = [];
			tabs.render(tabSites, selectedSite);
			const store = settings.forSite(selectedSite);
			const visible =
				selectedSite === null
					? features
					: features.filter(({routes}) => routes.some((route) => siteOf(route) === selectedSite));
			const sections = [...Map.groupBy(visible, ({category}) => category)].map(([category, members]) => {
				const memberRows = members.map((feature) => createFeatureRow(rowParams(feature, selectedSite)));
				rows.push(...memberRows);
				return h(
					"section",
					{className: "category"},
					h("h3", {textContent: translate(category)}),
					...memberRows.map((row) => row.element),
				);
			});
			content.replaceChildren(...sections);
			if (visible.length === 0) {
				content.append(h("p", {className: "empty", textContent: translate("settings.empty")}));
			}
			content.append(createToastSection(store), backup);
			refresh();
		};
		const createToastSection = (store) => {
			const values = readToastSettings(store.storedOptions(TOAST_SETTINGS_ID));
			const fields = Object.entries(toastSettingsOptions).map(([key, definition]) =>
				createOptionField({
					definition,
					value: values[key],
					translate,
					onChange: (value) => store.setOption(TOAST_SETTINGS_ID, key, value),
				}),
			);
			return h(
				"section",
				{className: "category toast-settings"},
				h("h3", {textContent: translate("category.notification")}),
				h("div", {className: "toast-fields"}, ...fields),
			);
		};
		const importFile = async (file) => {
			const imported = settings.importJson(await file.text());
			importError.hidden = imported;
			if (imported) render();
		};
		const createBackupSection = () => {
			const fileInput = h("input", {type: "file", accept: "application/json,.json", hidden: true});
			fileInput.addEventListener("change", () => {
				const file = fileInput.files?.[0];
				fileInput.value = "";
				if (file) importFile(file);
			});
			const button = (label, onclick) => {
				return h("button", {type: "button", textContent: translate(label), onclick});
			};
			return h(
				"section",
				{className: "category backup"},
				h("h3", {textContent: translate("settings.backup")}),
				importError,
				h(
					"div",
					{className: "backup-actions"},
					button("settings.export", () => downloadText("cp-toolkit-settings.json", settings.exportJson())),
					button("settings.import", () => fileInput.click()),
					button("settings.reset", () => {
						if (!window.confirm(translate("settings.resetConfirm"))) return;
						settings.reset();
						importError.hidden = true;
						render();
					}),
					fileInput,
				),
			);
		};
		const backup = createBackupSection();
		const createFooter = () => {
			return [
				versionStatus.feedback,
				h("button", {
					type: "button",
					textContent: translate("settings.reload"),
					onclick: () => location.reload(),
				}),
				notice,
				versionStatus.controls,
			];
		};
		const createPanelModal = () => {
			const created = createModal({
				title: translate("settings.title"),
				closeLabel: translate("settings.close"),
				css: `${form_default}
${site_tabs_default}
${settings_panel_default}
${shortcut_list_default}`,
			});
			created.body.append(tabs.element, content);
			created.footer.append(...createFooter());
			settings.subscribe(refresh);
			runtime.subscribe(refresh);
			return created;
		};
		return {
			open(target) {
				if (target) {
					const feature = features.find((item) => item.id === target);
					if (feature) return rowParams(feature, currentSite).openDedicated?.();
				}
				modal ??= createPanelModal();
				render();
				versionStatus.refresh();
				modal.open();
			},
		};
	}

	// CpToolkit/src/ui/icon/gear.css
	var gear_default = `/* 歯車は文字より少し小さくし、1px 下げて文字と揃える。
   8枚の歯は、円周を8等分する破線で描く。ずらして、上下左右に歯が向くようにする。
   形だけを mask で切り抜き、色は文字と同じにする */
.cp-gear {
	display: inline-block;
	width: 11px;
	height: 11px;
	vertical-align: -1px;
	background: currentColor;
	-webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='3.2'%3E%3Ccircle cx='8' cy='8' r='6' stroke-dasharray='2.5 2.212' stroke-dashoffset='1.25'/%3E%3Ccircle cx='8' cy='8' r='3.8'/%3E%3C/svg%3E") center / contain no-repeat;
	mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='3.2'%3E%3Ccircle cx='8' cy='8' r='6' stroke-dasharray='2.5 2.212' stroke-dashoffset='1.25'/%3E%3Ccircle cx='8' cy='8' r='3.8'/%3E%3C/svg%3E") center / contain no-repeat;
}
`;

	// CpToolkit/src/ui/icon/gear.ts
	function gearIcon() {
		injectStyle(gear_default);
		return h("span", {className: "cp-gear"});
	}

	// CpToolkit/src/features/settings-panel/navigation-entry.css
	var navigation_entry_default = `/* サイトのメニューに紛れないよう、黒と白のどちらのヘッダーでも目立つ色にする。
   ヘッダーの高さを変えないよう、文字の行の高さ（20px）に収める */
.cp-settings-entry {
	display: inline-block;
	padding: 0 8px;
	border-radius: 999px;
	background: #0969da;
	color: #fff !important;
	font-size: 12px;
	font-weight: 600;
	line-height: 20px;
	vertical-align: top;
	white-space: nowrap;
}

.cp-settings-entry > .cp-gear {
	margin-right: 4px;
}

a:hover > .cp-settings-entry,
a:focus > .cp-settings-entry {
	background: #0550ae;
}

/* コンテストのページのヘッダーは、項目を足すと幅の狭い画面で2段になり、固定されたヘッダーが本文のメニューを隠す。
   1段に保つため、足りない幅はコンテスト名を省略して詰める */
@media (min-width: 768px) {
	#navbar-collapse.collapse {
		display: flex !important;
	}

	#navbar-collapse > .navbar-nav {
		display: flex;
		float: none;
		flex-shrink: 0;
	}

	#navbar-collapse > .navbar-nav:not(.navbar-right) {
		flex-shrink: 1;
		min-width: 0;
	}

	#navbar-collapse > .navbar-nav > li {
		float: none;
		flex-shrink: 0;
	}

	#navbar-collapse > .navbar-nav > li > a {
		white-space: nowrap;
	}

	#navbar-collapse > .navbar-nav > li:has(> .contest-title) {
		flex-shrink: 1;
		min-width: 0;
	}

	#navbar-collapse .contest-title {
		max-width: 100%;
	}

	#navbar-collapse > .navbar-right {
		margin-left: auto;
	}
}

/* トップページなどのヘッダーは、幅 1023px 以下で文字と項目の幅が画面幅に比例し、タブレットほどの幅では大きくなりすぎる。
   文字に上限を設け、項目の幅は中身に合わせて1行に収める */
@media (min-width: 640px) and (max-width: 1023px) {
	#header .header-sub_page li a {
		width: auto;
		padding-right: 10px;
		padding-left: 10px;
		font-size: min(3vw, 16px);
		white-space: nowrap;
	}
}
`;

	// CpToolkit/src/features/settings-panel/navigation-entry.ts
	function addNavigationEntry(listSelectors, label, onOpen) {
		const list = listSelectors
			.map((selector) => document.querySelector(selector))
			.find((element) => element !== null);
		if (!list) return;
		injectStyle(navigation_entry_default);
		const link = h("a", {href: "#"}, h("span", {className: "cp-settings-entry"}, gearIcon(), label));
		link.addEventListener("click", (event) => {
			event.preventDefault();
			onOpen();
		});
		list.append(h("li", {}, link));
	}

	// CpToolkit/src/features/settings-panel/update-notice.ts
	function notifyUpdate(scriptName, status, translate) {
		if (status.latest === null || status.downloadUrl === null) return;
		showToast({
			place: "inherit",
			title: `${scriptName} v${status.latest}`,
			detail: translate("update.notice"),
			tone: "info",
			href: status.downloadUrl,
			duration: "long",
		});
	}

	// CpToolkit/src/ui/button/page-button-places.css
	var page_button_places_default = `/* 置く場所ごとの大きさと並べ方。見た目は page-button.css が決める。 */

/* AtCoder: 提出の行、エディタの左の列、タイトルの行 */
.form-code-submit .cp-row {
	--cp-height: 34px;
	--cp-radius: 3px;
}

/* エディタの左の列は、サイトのボタンと区切り線で分ける。ボタンの間は、サイトのボタンの間隔にそろえる */
.editor-buttons > [data-cp-code-group]:not(:empty) {
	margin-top: 8px;
}

/*
 * 線は欄の幅ではなく、上に並ぶサイトのボタンの幅にする。欄の幅で1〜4列に変わるので、
 * ボタン（幅 128px、間隔 3px）が入る数の幅にする。サイトのボタンは4つなので、4列が上限
 */
.editor-buttons > [data-cp-code-group]:not(:empty)::before {
	content: "";
	display: block;
	width: min(521px, max(128px, round(down, 100% + 3px, 131px) - 3px));
	margin: 0 0 3px auto;
	border-top: 1px solid #ddd;
}

.editor-buttons .cp-button {
	--cp-height: 30px;
	--cp-radius: 2px;
	--cp-margin: 5px 0 0 3px;
}

.editor-buttons .cp-button:first-child {
	--cp-margin: 5px 0 0;
}

.h2 .cp-button {
	--cp-height: 30px;
	--cp-radius: 2px;
}

.btn-group > .cp-button {
	--cp-margin: 0;
}

.btn-group > .cp-button:not(:first-child) {
	--cp-margin: 0 0 0 -1px;
}

.btn-group > .cp-button:first-child:not(:last-child) {
	--cp-radius: 2px 0 0 2px;
}

.btn-group > .cp-button:last-child:not(:first-child) {
	--cp-radius: 0 2px 2px 0;
}

.btn-group > .cp-button:not(:first-child, :last-child) {
	--cp-radius: 0;
}

/*
 * AtCoder のレーティンググラフの下のボタン。同じ行の Rating / Rating分布 と高さをそろえ、右端はグラフの枠にそろえる。
 * グラフは幅 640px で、枠は右端の 10px 内側にある。
 */
.cp-graph-controls {
	float: right;
	display: flex;
	gap: 10px;
	margin-right: max(0px, 100% - 630px);
}

.cp-graph-controls .cp-button {
	--cp-height: 30px;
	--cp-radius: 3px;
	--cp-margin: 0;
}

.cp-graph-controls .btn-group > .cp-button:not(:first-child) {
	--cp-margin: 0 0 0 -1px;
}

/* 選んでいる方の枠が、隣の枠の下に隠れないようにする */
.cp-graph-controls .btn-group > .cp-button.btn-success {
	z-index: 1;
}

/* AtCoder の入出力例は見出しにも Copy があるので、枠の右上の Copy は出さない */
#task-statement section:has(> h3 > .btn-copy) > .div-btn-copy {
	display: none;
}

/* Codeforces と Library Checker: エディタの前に足す行。提出の行と同じ大きさにする */
[data-cp-code-tools] > .cp-button {
	--cp-height: 32px;
	--cp-padding: 0 12px;
	--cp-font-size: 13px;
}

/* Library Checker: 提出のボタンが大きいので、同じ行のボタンの高さ、角丸、文字の大きさを合わせる */
:has(> .MuiButton-root[type="submit"]) > .cp-row {
	--cp-height: 53.5px;
	--cp-padding: 0 20px;
	--cp-radius: 4px;
	--cp-font-size: 15px;
	--cp-margin: 0 0 0 8px;
}

/* yukicoder: 提出の行と、エディタの切り替えの行 */
#submit_form .cp-row,
:has(> #toggle_source_editor) > .cp-button {
	--cp-height: 38px;
	--cp-radius: 6px;
}

/* yukicoder のコードを扱うボタンは、上の「エディタの切り替え」と左端をそろえ、文字の大きさを近づける */
:has(> #toggle_source_editor) > .cp-button {
	--cp-font-size: 14px;
	--cp-margin: 6px 6px 0 0;
}

/* yukicoder の入力サンプルのコピーは、見出しの横の Copy に置き換える */
.sample:has(.cp-sample-copy) .copy-sample-input {
	display: none;
}

/* Codeforces のサイトのコピーは、押すと通知が出るので、見出しの Copy に置き換える */
.sample-test .title:has(.cp-sample-copy) .input-output-copier {
	display: none;
}

/* Codeforces の入力の見出しは低いので、高くしないように右へ寄せる */
.sample-test .title .cp-button {
	float: right;
	--cp-height: 24px;
	--cp-margin: -3px 6px -3px 0;
}

/* AOJ: エディタの上下の欄 */
.editorwrapper > :is(.editorHaeder, .editorFooter) > .cp-button {
	--cp-height: 36px;
	--cp-radius: 4px;
}

/* AOJ: 下の欄は、上の余白を付けるとサイトのボタンより下がる */
.editorwrapper > .editorFooter > .cp-button {
	--cp-margin: 0 0 3px 6px;
}

/* AOJ はエディタの上下の欄の高さを固定してはみ出しを隠すので、ボタンが折り返すと押せなくなる。欄を中身に合わせて広げる */
.editorwrapper > :is(.editorHaeder, .editorFooter):has(> .cp-button) {
	display: flow-root;
	height: auto !important;
	min-height: 58px;
}

/* 狭い幅では小さくして、欄が広がる量を抑える */
@media (max-width: 767px) {
	.editorwrapper > :is(.editorHaeder, .editorFooter) > button.cp-button.cp-button {
		--cp-height: 26px;
		--cp-padding: 0 8px;
		--cp-font-size: 11px;
		--cp-margin: 3px 0 3px 4px;
	}
}
`;

	// CpToolkit/src/ui/button/page-button.css
	var page_button_default = `/* ページに置くボタンの見た目。どのサイトでも、白地と細い枠にする。塗りのボタンはサイトの提出ボタンだけに残す。
   AtCoder の問題文の見出しの Copy は、隣に Run を置くので同じ見た目にする。
   サイトのボタンのスタイル（Bootstrap 3 の状態の指定など）に勝つように、ID の付く指定で詳細度を上げる。
   :is() でまとめると、ブラウザがページの全要素に当てて調べるので、並べて書く。
   大きさと余白は変数にしてあるので、場所ごとの指定は変数だけを変える。cp-site-size の付くボタンは、大きさをサイトに任せる */
.cp-button.cp-button:not(#cp-none),
#task-statement .btn-copy.btn {
	box-sizing: border-box;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	/* flex の行で、高いサイトのボタンと並んでも上に寄せない */
	align-self: center;
	gap: 5px;
	vertical-align: middle;
	border: 1px solid #d0d7de;
	background: #fff;
	box-shadow: none;
	color: #1f2328;
	font-family: system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Yu Gothic UI", sans-serif;
	font-weight: 500;
	letter-spacing: normal;
	text-shadow: none;
	text-transform: none;
	white-space: nowrap;
	cursor: pointer;
}

.cp-button.cp-button:not(#cp-none):not(.cp-site-size),
#task-statement .btn-copy.btn:not(.cp-site-size) {
	height: var(--cp-height, 26px);
	padding: var(--cp-padding, 0 9px);
	border-radius: var(--cp-radius, 6px);
	font-size: var(--cp-font-size, 12px);
	line-height: 1;
}

/* サイトのボタン（btn-copy）の余白は変えない。btn-group のつなぎ目の指定にも負ける強さにする */
.cp-button.cp-button {
	margin: var(--cp-margin, 3px 0 3px 6px);
}

.cp-button.cp-button:not(#cp-none):hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn:hover:not(.disabled, :disabled) {
	border-color: #afb8c1;
	background: #f3f4f6;
}

.cp-button.cp-button:not(#cp-none):active:not(.disabled, :disabled),
#task-statement .btn-copy.btn:active:not(.disabled, :disabled) {
	background: #e8eaed;
}

.cp-button.cp-button:not(#cp-none):focus,
#task-statement .btn-copy.btn:focus {
	outline: none;
}

/* AtCoder はフォーカスの枠を !important で消すので、キーボードで位置が分かるように !important で出す */
.cp-button.cp-button:not(#cp-none):focus-visible,
#task-statement .btn-copy.btn:focus-visible {
	outline: 2px solid #0969da !important;
	outline-offset: 2px;
}

/* 色の意味は Bootstrap のクラスで決める。Run（primary）、Test & Submit と内容のある入力欄（info）、
   選択中の言語（success）、提出の中止（warning）、コードを書き換える操作（danger） */
.cp-button.cp-button:not(#cp-none).btn-info,
#task-statement .btn-copy.btn.btn-info {
	border-color: #0969da;
	color: #0969da;
	font-weight: 600;
}

.cp-button.cp-button:not(#cp-none).btn-info:hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn.btn-info:hover:not(.disabled, :disabled) {
	border-color: #0969da;
	background: #eef5fd;
}

/* 主な操作の Run（primary）と Test & Submit（提出の行の info）は、薄い青の地で目立たせる */
.cp-button.cp-button:not(#cp-none):is(.btn-primary, .btn-info.cp-row),
#task-statement .btn-copy.btn:is(.btn-primary, .btn-info.cp-row) {
	border-color: #0969da;
	background: #ddf0ff;
	color: #0550ae;
}

.cp-button.cp-button:not(#cp-none):is(.btn-primary, .btn-info.cp-row):hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn:is(.btn-primary, .btn-info.cp-row):hover:not(.disabled, :disabled) {
	border-color: #0969da;
	background: #cce6ff;
}

.cp-button.cp-button:not(#cp-none):is(.btn-primary, .btn-info.cp-row):active:not(.disabled, :disabled),
#task-statement .btn-copy.btn:is(.btn-primary, .btn-info.cp-row):active:not(.disabled, :disabled) {
	background: #b6ddff;
}

.cp-button.cp-button:not(#cp-none).btn-success,
#task-statement .btn-copy.btn.btn-success,
.cp-button.cp-button:not(#cp-none).btn-success:hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn.btn-success:hover:not(.disabled, :disabled) {
	border-color: #0969da;
	background: #ddf0ff;
	color: #0550ae;
	font-weight: 600;
}

.cp-button.cp-button:not(#cp-none).btn-warning,
#task-statement .btn-copy.btn.btn-warning {
	border-color: #9a6700;
	color: #8a5300;
	font-weight: 600;
}

.cp-button.cp-button:not(#cp-none).btn-warning:hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn.btn-warning:hover:not(.disabled, :disabled) {
	border-color: #9a6700;
	background: #fff8e5;
}

/* たまに使う操作なので、重ねたときだけ赤くする */
.cp-button.cp-button:not(#cp-none).btn-danger:hover:not(.disabled, :disabled),
#task-statement .btn-copy.btn.btn-danger:hover:not(.disabled, :disabled) {
	border-color: #cf222e;
	background: #fff1f1;
	color: #cf222e;
}

/* テンプレートなどを開くボタンは、重ねたときに橙にする。内容を付ける状態（info）より後に書いて上書きする */
.cp-button.cp-button:not(#cp-none).cp-template:hover:not(.disabled, :disabled) {
	border-color: #bc4c00;
	background: #fff4e8;
	color: #bc4c00;
}

.cp-button.cp-button:not(#cp-none):is(.disabled, :disabled),
#task-statement .btn-copy.btn:is(.disabled, :disabled) {
	opacity: 0.45;
	cursor: not-allowed;
}

/* 記号は歯車と同じく mask で描き、色は文字と同じにする */
.cp-run.cp-button:not(#cp-none)::before,
.cp-copy.cp-button:not(#cp-none)::before,
.cp-restore.cp-button:not(#cp-none)::before,
#task-statement .btn-copy.btn::before {
	content: "";
	flex: none;
	width: 11px;
	height: 11px;
	background: currentColor;
	-webkit-mask: var(--cp-icon) center / contain no-repeat;
	mask: var(--cp-icon) center / contain no-repeat;
}

.cp-run {
	--cp-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 2.5v11l9-5.5z'/%3E%3C/svg%3E");
}

.cp-copy, #task-statement .btn-copy.btn {
	--cp-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6'%3E%3Crect x='5.5' y='5.5' width='8' height='8.5' rx='1.5'/%3E%3Cpath d='M10.5 3v-.2c0-.7-.6-1.3-1.3-1.3H3.8c-.7 0-1.3.6-1.3 1.3v6.4c0 .7.6 1.3 1.3 1.3H4'/%3E%3C/svg%3E");
}

/* コピーした直後はチェックにする。AtCoder の Copy は押している間の目印が aria-describedby になる */
.cp-copy.cp-copied, .btn-copy[aria-describedby], #task-statement .btn-copy[aria-describedby] {
	--cp-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M2.5 8.5l3.5 3.5 7.5-8'/%3E%3C/svg%3E");
}

/* AtCoder の Copy が出す吹き出しは隠し、ほかの Copy と同じくチェックで示す */
.btn-copy[data-toggle="tooltip"] + .tooltip {
	display: none !important;
}

/* 記号の無い枠の右上の Copy は、押した直後だけチェックを前に足す */
.btn-copy.btn-pre[aria-describedby]::before {
	content: "";
	display: inline-block;
	width: 11px;
	height: 11px;
	margin-right: 4px;
	background: currentColor;
	-webkit-mask: var(--cp-icon) center / contain no-repeat;
	mask: var(--cp-icon) center / contain no-repeat;
}

.cp-restore {
	--cp-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6'%3E%3Cpath d='M5.5 2.5l-3 3 3 3M2.5 5.5h7a4 4 0 010 8H6'/%3E%3C/svg%3E");
}

/* 提出の行のボタンは大きくする。サイトのボタンと同じ行では、高さと角丸をサイトに合わせる */
.cp-row {
	--cp-height: 32px;
	--cp-padding: 0 12px;
	--cp-font-size: 13px;
	--cp-margin: 3px 0 3px 8px;
}
`;

	// CpToolkit/src/ui/button/page-button.ts
	var PAGE_BUTTON_CLASS = "cp-button";
	var COPIED_MARK_MS = 1500;

	function showCopied(button) {
		button.classList.add("cp-copied");
		setTimeout(() => button.classList.remove("cp-copied"), COPIED_MARK_MS);
	}

	function installPageButtonStyle() {
		const style = document.createElement("style");
		style.textContent = `${page_button_default}
${page_button_places_default}`;
		document.head.append(style);
	}

	// CpToolkit/data/judges/aoj.yaml
	var aoj_default = {
		id: "aoj",
		name: "AIZU ONLINE JUDGE",
		matches: ["https://onlinejudge.u-aizu.ac.jp/*"],
		connect: ["judgedat.u-aizu.ac.jp"],
		routes: {
			page: "^/",
		},
		variables: ["url", "task", "contest", "title", "date"],
		navigationLists: [],
		submission: {
			problemTitle: ".problemBody > h1",
			editor: "ace",
			replacesEditor: true,
			codeTools: {
				selector: "#editorTop:has(.el-select)",
			},
			editorElements: ["#editorTop:has(.el-select) ~ #editor", "#editor-div"],
			submitButtons: [".editorFooter .submitBtn", "#submit_button"],
		},
	};
	// CpToolkit/data/judges/atcoder.yaml
	var atcoder_default = {
		id: "atcoder",
		name: "AtCoder",
		matches: ["https://atcoder.jp/*"],
		routes: {
			page: "^/[^?]",
			home: "^/(\\?|$)",
			contests: "^/contests/?(\\?|$)",
			contest: "^/contests/(?!archive)[^/?#]+",
			tasks: "^/contests/[^/]+/tasks/?(\\?|$)",
			task: "^/contests/[^/]+/tasks/[^/?#]+",
			tasksPrint: "^/contests/[^/]+/tasks_print",
			tessokuTasks: "^/contests/tessoku-book/tasks/?(\\?|$)",
			submit: "^/contests/[^/]+/submit",
			customTest: "^/contests/[^/]+/custom_test",
			submissions: "^/contests/[^/]+/submissions(/me)?/?(\\?|$)",
			submissionDetail: "^/contests/[^/]+/submissions/\\d+",
			editorial: "^/contests/[^/]+/(tasks/[^/?#]+/)?editorial/?(\\?|$)",
			standings: "^/contests/[^/]+/standings(/virtual)?/?(\\?|$)",
			virtual: "^/contests/[^/]+/virtual/?(\\?|$)",
			user: "^/users/[^/?#]+/?(\\?(?!.*graph=(rank|dist)).*)?$",
		},
		variables: ["url", "task", "contest", "title", "date"],
		navigationLists: ["#navbar-collapse .navbar-right", "#header .header-page"],
		menuSelector: ".dropdown-menu, .cp-latest-menu",
		submission: {
			problemTitle: "#main-container span.h2",
			editor: "ace",
			editorElements: ["#editor"],
			textarea: "#plain-textarea",
			codeTools: {
				selector: ".editor-buttons",
				divided: true,
			},
			taskSelect: "#select-task",
			submitButtons: ["#submit"],
		},
		samples: [
			{
				selector: "p+pre.literal-block",
				container: ".section",
			},
			{
				selector: "pre.source-code-for-copy",
				container: ".part",
			},
			{
				selector: ".div-btn-copy+pre",
				container: ".part",
			},
			{
				selector: ":scope>.part pre.linenums",
				container: ".part",
			},
			{
				selector: ":scope>.part section>pre",
				container: ".part",
			},
			{
				selector: ":scope>.part:not(.io-style)>h3+section>pre",
				container: ".part",
			},
			{
				selector: "pre",
				container: ".part",
			},
			{
				selector: ".div-btn-copy+pre",
				container: ".part",
				insideIoStyle: true,
			},
		],
	};
	// CpToolkit/data/judges/codeforces.yaml
	var codeforces_default = {
		id: "codeforces",
		name: "Codeforces",
		matches: [
			"https://codeforces.com/*",
			"https://*.contest.codeforces.com/*",
			"https://m1.codeforces.com/*",
			"https://m2.codeforces.com/*",
			"https://m3.codeforces.com/*",
		],
		routes: {
			page: "^/",
			problem:
				"^/(contest/[^/]+/problem|gym/[^/]+/problem|problemset/problem|group/[^/]+/contest/[^/]+/problem)/",
		},
		variables: ["url", "task", "contest", "title", "date"],
		navigationLists: [],
		submission: {
			problemTitle: ".problem-statement .title",
			editor: "ace",
			editorElements: ["#editor"],
			textarea:
				'.submit-form textarea[name="source"], .submitForm textarea[name="source"], form._SubmitPage_submitForm textarea[name="source"], textarea[data-cp-easy-test-source]',
			codeTools: {
				selector: '#editor, textarea[name="source"], textarea[data-cp-easy-test-source]',
				before: true,
			},
			taskSelect: '[name="submittedProblemIndex"], [name="problemIndex"], [name="submittedProblemCode"]',
			submitButtons: [
				".submit-form .submit",
				".submitForm .submit",
				'input[type="submit"].submit',
				'form._SubmitPage_submitForm button[type="submit"]',
			],
		},
	};
	// CpToolkit/data/judges/library-checker.yaml
	var library_checker_default = {
		id: "libraryChecker",
		name: "Library Checker",
		matches: ["https://judge.yosupo.jp/*"],
		connect: ["v3.api.judge.yosupo.jp"],
		routes: {
			page: "^/",
			submission: "^/submission/\\d+",
		},
		variables: ["url", "task", "title", "date"],
		navigationLists: [],
		submission: {
			problemTitle: "h2.MuiTypography-h2",
			editor: "monaco",
			replacesEditor: true,
			codeTools: {
				selector: "form div:has(> section > div > .monaco-editor)",
				before: true,
			},
			editorElements: [],
			submitButtons: [],
			labeledSubmit: {
				selector: 'form button[type="submit"], form input[type="submit"]',
				labels: ["提出", "submit"],
			},
		},
	};
	// CpToolkit/data/judges/paiza.yaml
	var paiza_default = {
		id: "paiza",
		name: "paiza",
		matches: ["https://paiza.jp/*"],
		routes: {
			page: "^/",
		},
		navigationLists: [],
		submission: {
			editor: "ace",
			editorElements: ["#editor-div", "#editor"],
			submitButtons: ["#handin", '[onclick*="hand_in_code"]'],
			labeledSubmit: {
				selector: 'a, button, input[type="button"], input[type="submit"]',
				labels: ["コードを提出する", "提出する", "提出"],
			},
		},
		languageSelect: {
			selects: ["#language_id", 'select[name="language[id]"]'],
			hiddenFields: ["programming_language_id", "submit_programming_language_id"],
		},
	};
	// CpToolkit/data/judges/yukicoder.yaml
	var yukicoder_default = {
		id: "yukicoder",
		name: "yukicoder",
		matches: ["https://yukicoder.me/*"],
		routes: {
			page: "^/",
			problem: "^/problems/",
		},
		variables: ["url", "task", "title", "date"],
		navigationLists: [],
		submission: {
			problemTitle: "#content h3 > span",
			editor: "codemirror",
			editorElements: [".cm-source-editor .cm-content"],
			textarea: "#source",
			codeTools: {
				selector: "#toggle_source_editor",
			},
			submitButtons: ['#submit_form input[type="submit"]'],
		},
	};

	// CpToolkit/src/catalog/judges.ts
	var judges = [
		atcoder_default,
		codeforces_default,
		yukicoder_default,
		aoj_default,
		library_checker_default,
		paiza_default,
	];
	var atcoderSampleSelectors = atcoder_default.samples;
	var paizaLanguageSelect = paiza_default.languageSelect;

	// CpToolkit/data/i18n/en.yaml
	var en_default = {
		"settings.open": "Open settings",
		"settings.title": "CP Toolkit settings",
		"settings.close": "Close",
		"settings.empty": "No features are available.",
		"settings.options": "Options",
		"settings.sites": "Sites",
		"settings.invalidValue": "This value is not valid.",
		"settings.reloadNotice": "Reload the page to apply your changes.",
		"settings.reload": "Reload page",
		"settings.backup": "Backup",
		"settings.export": "Back up settings to a file",
		"settings.import": "Restore settings from a file",
		"settings.importFailed":
			"The settings file could not be read. Choose the JSON file saved with “Back up settings to a file”.",
		"settings.reset": "Reset to defaults",
		"settings.resetConfirm": "The settings of all sites will be reset to their defaults. Continue?",
		"settings.shortcutTitle": "Keyboard shortcut",
		"settings.shortcutPrompt": "Press the keys to assign. Esc closes this.",
		"settings.shortcutModifierPrompt": "Press modifier keys. Esc closes this.",
		"settings.shortcutSearch": "Find by shortcut",
		"settings.shortcutSearchPrompt": "Press the keys to look for. Esc closes this.",
		"settings.shortcutSearching": "Searching",
		"settings.shortcutNoMatch": "No action uses this shortcut.",
		"settings.shortcutRemove": "Remove",
		"settings.shortcutCancel": "Cancel",
		"settings.shortcutOk": "OK",
		"update.install": "Update",
		"update.available": "Update available",
		"update.notice": "A new version is available. Click this notification to open the update page.",
		"update.changes": "What's new",
		"update.changelog": "Open the changelog",
		"update.changelogUrl":
			"https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/CHANGELOG.en.md",
		"status.disabled": "Off",
		"status.outOfScope": "Not on this page",
		"status.pending": "Waiting",
		"status.running": "Running",
		"status.reloadRequired": "Reload to apply",
		"status.failed": "Failed to start",
		"category.layout": "Layout",
		"category.statement": "Statement",
		"category.submission": "Submissions",
		"category.contest": "Contest",
		"category.rating": "Results",
		"category.execution": "Testing and submission tools",
		"category.notification": "Notifications",
		"toast.place": "Notification position",
		"toast.inherit": "Use the common setting",
		"toast.topLeft": "Show at top left",
		"toast.topRight": "Show at top right",
		"toast.bottomLeft": "Show at bottom left",
		"toast.bottomRight": "Show at bottom right",
		"toast.off": "Do not show",
		"toast.keepSite": "Keep the site's notification",
		"toast.size": "Notification size",
		"toast.small": "Small",
		"toast.normal": "Standard",
		"toast.large": "Large",
		"toast.duration":
			"Notification duration in seconds (1–60, doubled for transform errors, updates and clarifications)",
		"toast.successSound": "Play a notification sound on success",
		"toast.errorSound": "Play a notification sound on error",
		"wideLayout.title": "Wider page",
		"wideLayout.description": "Set the width of the main content column.",
		"wideLayout.width": "Content width (e.g. 75% or 1200px, blank for the default)",
		"hoverMenu.title": "Open dropdowns on hover",
		"hoverMenu.description":
			"Hover over your username, the language selector or the Results tab to open its dropdown.",
		"statementHighlight.title": "Statement highlighting",
		"statementHighlight.description":
			"Highlight numbers, variables, and the time and memory limits in a task statement.",
		"statementHighlight.numberColor": "Number color",
		"statementHighlight.variableColor": "Variable color",
		"statementHighlight.timeColor": "Time limit color",
		"statementHighlight.memoryColor": "Memory limit color",
		"statementHighlight.alwaysEmphasizeLimits": "Also emphasize limits of 2 sec and 1024 MiB",
		"sampleCopy.title": "Copy samples",
		"sampleCopy.description":
			"Adds buttons that copy the sample inputs and outputs on AOJ, Library Checker, and Codeforces, and the sample inputs on yukicoder.",
		"sampleCopy.input": "Copy input",
		"sampleCopy.output": "Copy output",
		"statementCopy.title": "Copy statement",
		"statementCopy.description": "Copy sections such as the statement and constraints individually or together.",
		"statementCopy.format": "Copy format",
		"statementCopy.formatMarkdown": "Markdown",
		"statementCopy.formatPlain": "Plain text",
		"statementCopy.copy": "Copy",
		"statementCopy.copyAll": "Copy All",
		"statementCopy.defaultTitle": "Task",
		"stringCopy.title": "Copy strings, numbers, and variables",
		"stringCopy.description":
			"Show inline code with wrappers and click code, numbers, or variables in formulas to copy them.",
		"stringCopy.numberStyle": "Wrapper for numbers in inline code",
		"stringCopy.mathNumbers": "Copy numbers in formulas",
		"stringCopy.mathVariables": "Copy variables in formulas",
		"stringCopy.mathNumberFormat": "Format for numbers in formulas",
		"stringCopy.otherPowerFormat": "Format for powers with a base other than 10",
		"stringCopy.mathOriginal": "Formula notation (a^b)",
		"stringCopy.mathOperator": "Exponentiation operator (a**b)",
		"stringCopy.mathDecimal": "Decimal (1000000000)",
		"stringCopy.mathGrouped": "Grouped digits (1_000_000_000)",
		"stringCopy.mathScientific": "Scientific notation (1e9)",
		"stringCopy.mathPow": "Power function (pow(a, b))",
		"stringCopy.mathQualifiedPow": "Power function (Math.pow(a, b))",
		"stringCopy.mathStdPow": "Power function (std::pow(a, b))",
		"stringCopy.largeIntegerSuffix": "Suffix for integers outside the signed 32-bit range",
		"stringCopy.characterStyle": "Wrapper for single characters",
		"stringCopy.stringStyle": "Wrapper for other strings",
		"stringCopy.none": "None",
		"stringCopy.single": "Single quotes (')",
		"stringCopy.double": 'Double quotes (")',
		"stringCopy.mixed": `One digit ('7'), otherwise ("42")`,
		"stringCopy.custom": "Custom",
		"stringCopy.customBefore": "Prefix",
		"stringCopy.customAfter": "Suffix",
		"stringCopy.hint": "Click to copy",
		"stringCopy.copied": "Copied to clipboard",
		"efficientLayout.title": "Side-by-side samples",
		"efficientLayout.description":
			"Show samples side by side, with each pair's width fitted to its contents automatically.",
		"efficientLayout.widthMode": "How to size each sample pair",
		"efficientLayout.widthModeAuto": "Automatic (fit to content)",
		"efficientLayout.widthModeFixed": "Fixed",
		"efficientLayout.sampleWidth": "Fixed width (% of the window width)",
		"efficientLayout.maxSampleWidth": "Maximum width in auto mode (% of the window width)",
		"efficientLayout.samples": "Samples",
		"efficientLayout.ioFormat": "Input and output",
		"submissionQuery.title": "Keep submission filters",
		"submissionQuery.description": "Keep search filters when switching between All Submissions and My Submissions.",
		"submissionShortcuts.title": "AC submission buttons",
		"submissionShortcuts.description":
			"Open accepted submissions for a task sorted by runtime, code size, submission time or memory.",
		"submissionShortcuts.language": "Language (empty for all)",
		"submissionShortcuts.label": "AC submissions",
		"submissionShortcuts.time": "Runtime",
		"submissionShortcuts.length": "Code size",
		"submissionShortcuts.created": "Submission time",
		"submissionShortcuts.memory": "Memory",
		"submissionShortcuts.byTime": "Show the button sorted by runtime",
		"submissionShortcuts.byLength": "Show the button sorted by code size",
		"submissionShortcuts.byCreated": "Show the button sorted by submission time",
		"submissionShortcuts.byMemory": "Show the button sorted by memory",
		"resultNotifier.title": "Submission notifications",
		"resultNotifier.description": "Receive a notification when judging finishes.",
		"notificationDesign.title": "Submission notification design",
		"notificationDesign.description":
			"Replace the verdict notification the site itself shows with the CP Toolkit design.",
		"resultNotifier.desktop": "Use desktop notifications while you are away from the site",
		"resultNotifier.design": "Notification design",
		"resultNotifier.designTile": "Tile",
		"resultNotifier.designBadge": "Badge",
		"resultNotifier.designBand": "Band",
		"clarNotifier.title": "Clarification notifications",
		"clarNotifier.description": "Receive a notification when the organizers post a clarification during a contest.",
		"clarNotifier.desktop": "Use desktop notifications while you are away from AtCoder",
		"clarNotifier.arrived": "{count} new clarification(s)",
		"clarNotifier.badge": "Clar",
		"averageResult.title": "Test case averages",
		"averageResult.description":
			"Show average runtime and memory usage across test cases on the submission details page.",
		"averageResult.average": "Average",
		"submissionTimer.title": "Delayed submission",
		"submissionTimer.description": "Submit the code in the editor after a delay you specify.",
		"submissionTimer.minutes": "Minutes until submission",
		"submissionTimer.set": "Schedule",
		"submissionTimer.cancel": "Cancel",
		"submissionTimer.canceled": "The timer was canceled.",
		"submissionTimer.scheduled": "Your code will be submitted around {time}.",
		"submissionTimer.remaining": "Submitting in",
		"submissionTimer.caution": "Do not close this tab or put the computer to sleep until the scheduled time.",
		"submissionTimer.missed": "The scheduled time had passed, so your code was not submitted.",
		"languageButtons.title": "Language switch buttons",
		"languageButtons.description":
			"Pin frequently used submission languages and switch between them with one click.",
		"languageButtons.configure": "Choose languages for the buttons",
		"languageButtons.hint": "Buttons for the checked languages appear below the language selector.",
		"sourceComments.title": "Templates, header and footer",
		"sourceComments.description":
			"Insert your saved templates, and add your saved header and footer when you paste a complete solution.",
		"sourceComments.runnerHeader": "Where to put the linked server header",
		"sourceComments.runnerHeaderAbove": "Above the task header",
		"sourceComments.runnerHeaderBelow": "Below the task header",
		"sourceComments.runnerHeaderNone": "Do not add it",
		"sourceComments.runnerHeaderName": "Linked server header name (empty for the language default)",
		"sourceComments.runnerHeaderNameInvalid":
			"Use a name that starts with a letter or digit and contains only letters, digits, _ and - (the same rule as lr setheader in Local Runner).",
		"sourceComments.runnerHeaderFailed": "Could not read the linked server header",
		"sourceComments.placeholder": "e.g. reference URLs",
		"sourceComments.format": "Comment",
		"sourceComments.formatLine": "Comment each line",
		"sourceComments.formatBlock": "One block comment",
		"sourceComments.formatNone": "No comment (insert as written)",
		"sourceComments.formatSymbols": "{format} ({symbols})",
		"sourceComments.autoInsert": "Fill in the template when you open a problem on {site}",
		"sourceComments.autoInsertNote": "Only when the editor is empty.",
		"sourceComments.site": "Used on",
		"sourceComments.allSites": "All sites",
		"sourceComments.siteOnly": "This site",
		"sourceComments.panel": "Template",
		"sourceComments.tabTemplate": "Templates",
		"sourceComments.tabHeader": "Header",
		"sourceComments.tabFooter": "Footer",
		"sourceComments.allLanguages": "All languages",
		"sourceComments.language": "Language",
		"sourceComments.name": "Name",
		"sourceComments.untitled": "Untitled",
		"sourceComments.new": "+ New",
		"sourceComments.used": "In use",
		"sourceComments.use": "Use this one",
		"sourceComments.duplicate": "Duplicate",
		"sourceComments.remove": "Delete",
		"sourceComments.removeConfirm": "Delete this entry?",
		"sourceComments.override": "Use different text for this task",
		"sourceComments.overrideEntry": "This task only",
		"sourceComments.overrideNote": "You are editing the text for this task only. The shared text does not change.",
		"sourceComments.revert": "Back to the shared text",
		"sourceComments.revertConfirm": "Delete the text for this task and go back to the shared text?",
		"sourceComments.templatePlaceholder": "Code to start from",
		"sourceComments.insert": "Insert into the editor",
		"sourceComments.insertConfirm": "Replace the code in the editor with this template?",
		"sourceComments.insertHint": "Ctrl+Enter to insert, Ctrl+S to save",
		"sourceComments.applyHint": "Ctrl+Enter to apply, Ctrl+S to save",
		"sourceComments.saved": "Saved",
		"sourceComments.savedCopy": "Saved as a separate item",
		"sourceComments.conflict":
			"The original item was changed or deleted while you were editing it. Your edits were saved with “Use this one” turned off.",
		"sourceComments.unsaved": "Not saved",
		"sourceComments.apply": "Apply to the code",
		"sourceComments.variables": "Variables replaced on {site}: {list}",
		"sourceComments.variableSeparator": ", ",
		"sourceComments.variableUrl": "{url} (problem URL)",
		"sourceComments.variableTask": "{task} (problem ID)",
		"sourceComments.variableTaskNumber": "{task} (problem number)",
		"sourceComments.variableContest": "{contest} (contest ID)",
		"sourceComments.variableCourse": "{contest} (course ID; empty for numbered problems)",
		"sourceComments.variableTitle": "{title} (problem name)",
		"sourceComments.variableDate": "{date} (today)",
		"sourceComments.notInserted": "Comments were not inserted",
		"sourceComments.unsupported": "Nothing was inserted because the comment syntax of this language is unknown.",
		"taskStatus.title": "Task status colors",
		"taskStatus.description":
			"Color tasks in the task list and the Tasks dropdown according to your submission results.",
		"taskStatus.acceptedColor": "Color for tasks with an AC or a positive score",
		"taskStatus.rejectedColor": "Color for attempted tasks with no AC or positive score",
		"taskDropdown.title": "Tasks dropdown",
		"taskDropdown.description": "Open a task from the Tasks tab, or open several tasks at once.",
		"taskDropdown.newTab": "Open in a new tab",
		"taskDropdown.taskTable": "Task table",
		"taskDropdown.openAtOnce": "Open multiple tasks",
		"taskDropdown.loadFailed": "(Failed to load)",
		"taskDropdown.all": "All",
		"taskDropdown.range": "Range",
		"taskDropdown.reverse": "Open in reverse order",
		"taskDropdown.cancel": "Cancel",
		"taskDropdown.tabCount": "{count} tabs will open. If pop-ups are blocked, please allow them.",
		"taskDropdown.tabLimit": "Note: up to {count} tabs can be opened at once.",
		"editorialList.title": "All editorials",
		"editorialList.description": "Read editorials directly below their links on the editorials page.",
		"editorialDropdown.title": "Editorial dropdown",
		"editorialDropdown.description":
			"Open the editorial page of a task that has editorials from the Editorial tab.",
		"editorialDropdown.all": "All editorials",
		"editorialDropdown.loading": "Loading...",
		"editorialDropdown.loadFailed": "(Failed to load)",
		"firstTaskButton.title": "First task button",
		"firstTaskButton.description":
			"Add a button that opens the first task to the popup shown when a contest starts.",
		"firstTaskButton.open": "Open the first task",
		"firstTaskButton.failed": "Could not open the task",
		"taskTitle.title": "Contest name in the tab title",
		"taskTitle.description": 'Prefix task page titles with a contest name such as "ABC486".',
		"taskTitle.series": "Contests (comma-separated contest ID prefixes)",
		"standingsLap.title": "Lap times in standings",
		"standingsLap.description":
			"Show the time since the previous AC beside or below each solve time in the standings.",
		"standingsLap.placement": "Lap time position",
		"standingsLap.placementBeside": "Beside the solve time",
		"standingsLap.placementBelow": "Below the solve time",
		"variableHover.title": "Highlight hovered variables and numbers",
		"variableHover.description":
			"Hover over a variable or number in a formula to highlight matches in the same task.",
		"variableHover.variables": "Highlight variables",
		"variableHover.numbers": "Highlight numbers",
		"latestContests.title": "Current and next contests",
		"latestContests.description": "Open current and upcoming contests from the header.",
		"latestContests.menu": "Now & next",
		"latestContests.running": "Ongoing",
		"latestContests.loading": "Loading...",
		"latestContests.failed": "Could not load the list",
		"contestCalendar.title": "Add to calendar",
		"contestCalendar.description": "Open a Google Calendar event form with the contest name and times filled in.",
		"contestCalendar.add": "Add to calendar",
		"virtualTimer.title": "Virtual contest timer",
		"virtualTimer.description":
			"See the time until your virtual contest starts and the time remaining once it begins.",
		"virtualTimer.untilStart": "Starts in",
		"virtualTimer.remaining": "Time left",
		"topLinks.title": "Contest links on the top page",
		"topLinks.description": "Open the ABC, ARC, AGC and AHC contest archives from the home page.",
		"tessokuDifficulty.title": "Tessoku difficulty",
		"tessokuDifficulty.description": "Show the difficulty ratings from the book on the Tessoku task list.",
		"tessokuDifficulty.sortByDifficulty": "Sort by difficulty",
		"tessokuDifficulty.sortById": "Sort by task number",
		"ratingGraph.title": "Performance on the rating graph",
		"ratingGraph.description": "Overlay performance from rated contests on a user's rating graph.",
		"ratingGraph.recentByDefault": "Default view",
		"ratingGraph.recentRange": "Recent range (e.g. 20 for the last 20 contests, 50% for the latest half)",
		"ratingGraph.recentRangeInvalid": "Enter a whole number of 1 or more, or a percentage from 1% to 100%.",
		"ratingGraph.togglePerformance": "Toggle performance",
		"ratingGraph.showAll": "all",
		"ratingGraph.showRecent": "recent",
		"localRunner.title": "Linked server",
		"localRunner.description":
			"Choose the server used to transform submissions, get headers and run Easy Test+. Use Local Runner or a server with the same API.",
		"localRunner.url": "Server URL",
		"localRunner.urlInvalid": "Enter a URL that starts with http:// or https:// (e.g. http://localhost:8080).",
		"localRunner.connectionLost":
			"The connection to the linked server was lost. Check that the server is running, then try again.",
		"localRunner.urlChanged": "The linked server URL changed while the code was being prepared. Try again.",
		"localRunner.invalidResponse": "The response of the linked server could not be read. Check the server URL.",
		"localRunner.unsupportedVersion":
			"The linked server is too old to prepare submissions and attach headers. Update it to 2.0.0 or later.",
		"submissionHelper.submitChanged": "Submission canceled because the code could not be prepared",
		"submissionHelper.submitAgain": "Check the code in the editor, then submit again.",
		"submissionHelper.fallbackFailed": "The browser could not safely transform this source.",
		"keyboardShortcuts.title": "Keyboard shortcuts",
		"keyboardShortcuts.description":
			"Submit, copy samples, switch tasks, open pages and more with keys you choose. Double-click or right-click an action in the options to change its key.",
		"keyboardShortcuts.openSettings": "Open the CP Toolkit settings",
		"keyboardShortcuts.submit": "Submit",
		"keyboardShortcuts.fold": "Fold the block at the cursor",
		"keyboardShortcuts.unfold": "Unfold the fold on the cursor line",
		"keyboardShortcuts.testAndSubmit": "Test with Easy Test+, then submit",
		"keyboardShortcuts.testAll": "Test all samples with Easy Test+",
		"keyboardShortcuts.toggleEasyTest": "Open or close the Easy Test+ panel",
		"keyboardShortcuts.copyInput": "Copy a sample input (these modifiers and a number from 1 to 9)",
		"keyboardShortcuts.copyOutput": "Copy a sample output (these modifiers and a number from 1 to 9)",
		"keyboardShortcuts.copyStatement": "Copy the whole statement",
		"keyboardShortcuts.previousTask": "Open the previous task",
		"keyboardShortcuts.nextTask": "Open the next task",
		"keyboardShortcuts.openTask":
			"Open a task (these modifiers and A to Z: A, B, C… from the top of the task list)",
		"keyboardShortcuts.openTasks": "Open the task list",
		"keyboardShortcuts.openMySubmissions": "Open my submissions",
		"keyboardShortcuts.openStandings": "Open the standings",
		"keyboardShortcuts.openEditorial": "Open the editorial",
		"keyboardShortcuts.openCustomTest": "Open the custom test",
		"keyboardShortcuts.acByTime": "Open AC submissions by execution time",
		"keyboardShortcuts.acByLength": "Open AC submissions by code length",
		"keyboardShortcuts.acByCreated": "Open AC submissions by submission time",
		"keyboardShortcuts.acByMemory": "Open AC submissions by memory",
		"keyboardShortcuts.share": "Open a post to X for the current page",
		"keyboardShortcuts.groupGlobal": "Global",
		"keyboardShortcuts.groupEditor": "Submission & Editor",
		"keyboardShortcuts.groupProblem": "Problem Page",
		"keyboardShortcuts.groupProblemNote": "Easy Test+ and sample copying also work on the AtCoder submit page.",
		"keyboardShortcuts.groupContest": "Contest Pages",
		"keyboardShortcuts.sampleInput": "Sample input {number}",
		"keyboardShortcuts.sampleOutput": "Sample output {number}",
		"keyboardShortcuts.sampleCopied": "Copied {sample}",
		"keyboardShortcuts.sampleMissing": "{sample} was not found",
		"submissionHelper.title": "Submission helper",
		"submissionHelper.description":
			"Prepare pasted code for submission. Without a linked server, the browser's basic transform is used.",
		"submissionHelper.localRunnerRequired": "Expanding {package}.* needs a linked server",
		"submissionHelper.localRunnerGuide":
			"Could not connect to the linked server, so only the basic transform was applied. Submitting this code will cause a compile error. See the link for setup instructions.",
		"submissionHelper.unresolvedImports": "Some imports could not be found",
		"submissionHelper.transformFailed": "The linked server could not transform the code",
		"submissionHelper.diagnostics": "Full diagnostics",
		"submissionHelper.renameMain":
			"In the basic transform, remove the Java package declaration and rename the class to Main",
		"submissionHelper.debugFlag": "Debug variable to set to false in the basic transform (empty to keep it)",
		"submissionHelper.debugFlagInvalid":
			"Use a name that starts with a letter or _ and contains only letters, digits and _ (for example, DEBUG).",
		"submissionHelper.libraryPackage":
			"Java library package to warn about on import, since the basic transform cannot expand it (empty to disable)",
		"submissionHelper.libraryPackageInvalid": "Write a Java package name (for example, mylib or mylib.io).",
		"submissionHelper.foldOnPaste": "Fold the outermost blocks and comments after pasting",
		"easyTest.submitChanged":
			"Submission canceled because the code, task, language or environment changed during the test. The test results are still available.",
		"easyTest.title": "Easy Test+",
		"easyTest.description": "Run samples or your own input on the task page and submit when all samples pass.",
		"easyTest.externalEnabled": "Allow code to be sent to public services and added URLs",
		"easyTest.retry": "Try another automatic runner after an internal error",
		"easyTest.conflict": "Settings changed elsewhere. Check the latest order and try again.",
		"easyTest.damaged": "Invalid runner settings. Public services and added URLs are blocked.",
		"easyTest.restoreOrder": "Restore defaults including external services",
		"easyTest.deleteUrl": "Delete",
		"easyTest.stop": "Stop tests",
		"easyTest.later": "Deprioritized after failure (~{minutes} min left)",
		"easyTest.skipped": "Skipped runners missing required libraries.",
		"easyTest.blocked": "Public services and added URLs are blocked.",
		"easyTest.preferred": "Selected by priority",
		"easyTest.manual": "Manual",
		"easyTest.pending": "Not loaded",
		"easyTest.connected": "Connected",
		"easyTest.editUrl": "Edit URL",
		"easyTest.saveUrl": "Save",
		"easyTest.checkUrl": "Check connection",
		"easyTest.connectFailed": "Could not connect. Check that the server is running and that the URL is correct.",
		"easyTest.unavailable": "Unavailable",
		"easyTest.order": "Runner order for “Automatic”",
		"easyTest.orderDescription":
			"When the environment is “Automatic”, the place that runs your code (Compiler Explorer, Judge0 and so on) is chosen from the top of each language’s order.",
		"easyTest.orderLanguage": "Language",
		"easyTest.enableRunner": "Enable for automatic runs",
		"easyTest.exclude": "Remove",
		"easyTest.settings": "Easy Test+ settings",
		"easyTest.linkedServer": "Linked server",
		"easyTest.addedServer": "Added execution server",
		"easyTest.customTest": "Custom test",
		"easyTest.onDevice": "Run on this device",
		"easyTest.overrides": "Language overrides",
		"easyTest.noOverrides": "Languages with custom priorities appear here.",
		"easyTest.editOrder": "Edit",
		"easyTest.otherSettings": "Tests and results",
		"easyTest.inherit": "Use defaults",
		"easyTest.up": "Move up",
		"easyTest.down": "Move down",
		"easyTest.orderNote":
			"Numbered runners are used from the top. The initial order puts versions close to the judge site’s first and includes external services (Compiler Explorer, Judge0, PaizaIO, Wandbox). Using them sends your code and input to those services. Remove only stops a runner from being chosen automatically. A service you chose manually still receives them.",
		"easyTest.chooseLanguage": "Select a language",
		"easyTest.addUrl": "Add your own execution server",
		"easyTest.apiNote":
			"Enter a server URL supporting list and run. The compiler for this language is selected automatically.",
		"easyTest.register": "Add",
		"easyTest.invalidUrl": "Enter an HTTP or HTTPS URL without credentials, query or fragment.",
		"easyTest.duplicate": "This runner is already listed.",
		"easyTest.external": "External service",
		"easyTest.switched":
			"Submission canceled because a retry used another runner. Run again to use the working runner first.",
		"easyTest.refresh": "Refresh runners",
		"easyTest.loadWandbox": "Load Wandbox compilers",
		"easyTest.precompile": "Precompile edited code on the linked server",
		"easyTest.savedCodeLimit": "Number of tasks to keep code for",
		"easyTest.allowableError": "Allowed error",
		"easyTest.invalidAllowableError":
			"Write the allowed error as a positive number such as 1e-6 or 0.001. Forms such as 10^-6 are not accepted.",
		"easyTest.run": "Run",
		"easyTest.inputTab": "Custom input",
		"easyTest.runInput": "Run with this input",
		"easyTest.inputPlaceholder": "Type any input to run your code with it",
		"easyTest.expectedPlaceholder": "Optional. If filled in, the output is checked against it",
		"easyTest.sourceInput": "Code to test and submit with Easy Test+ (choosing a file fills it in)",
		"easyTest.testAndSubmit": "Test & Submit",
		"easyTest.cancelSubmit": "Cancel Submission",
		"easyTest.testAll": "Test All Samples",
		"easyTest.restore": "Restore Last Code",
		"easyTest.autoRunner": "Automatic",
		"easyTest.environment": "Environment",
		"easyTest.noEnvironment": "No environment available",
		"easyTest.environmentNotFound":
			"No usable environment was found. To use a linked server such as Local Runner, start it and then choose “Refresh runners”.",
		"easyTest.standardInput": "Standard input",
		"easyTest.standardOutput": "Standard output",
		"easyTest.standardError": "Standard error",
		"easyTest.expectedOutput": "Expected output",
		"easyTest.verdict": "Verdict",
		"easyTest.exitCode": "Exit code",
		"easyTest.execTime": "Time",
		"easyTest.memory": "Memory",
		"easyTest.allocated": "allocated in total",
		"easyTest.noSavedCode": "No saved code was found for this task.",
		"easyTest.noSamples": "No samples were found. Nothing was tested or submitted.",
		"easyTest.noSource": "The source code is empty, so nothing was run.",
		"easyTest.acl.supported": "ACL supported",
		"easyTest.acl.unsupported": "No ACL",
		"easyTest.acl.unknown": "ACL unknown",
		"easyTest.aclError":
			"This runner does not support AtCoder Library (ACL). Choose a runner marked “ACL supported”.",
		"easyTest.noDiagnostic": "Compilation failed. The runner returned no diagnostic message.",
		"easyTest.internalError":
			"The code could not be run because the environment failed. Wait a moment and try again, or choose another environment.",
		"easyTest.lineOffset": "Source transformation on the server shifted error line numbers by {lines} lines.",
		"easyTest.restoreConfirm": "Your current code will be replaced. Continue?",
		"paizaLanguage.title": "paiza language selection",
		"paizaLanguage.description": "Automatically select your preferred language on paiza submission pages.",
		"paizaLanguage.language": "Language (e.g. c++, java, python3)",
	};

	// CpToolkit/data/i18n/ja.yaml
	var ja_default = {
		"settings.open": "設定を開く",
		"settings.title": "CP Toolkit の設定",
		"settings.close": "閉じる",
		"settings.empty": "設定できる機能はありません。",
		"settings.options": "詳細設定",
		"settings.sites": "サイト",
		"settings.invalidValue": "値の形式が正しくありません。",
		"settings.reloadNotice": "変更を反映するには再読み込みしてください。",
		"settings.reload": "ページを再読み込み",
		"settings.backup": "設定のバックアップ",
		"settings.export": "設定をファイルにバックアップ",
		"settings.import": "ファイルから設定を復元",
		"settings.importFailed":
			"設定ファイルを読み込めませんでした。「設定をファイルにバックアップ」で保存した JSON ファイルを選んでください。",
		"settings.reset": "初期設定に戻す",
		"settings.resetConfirm": "すべてのサイトの設定を初期設定に戻します。よろしいですか?",
		"settings.shortcutTitle": "ショートカットキー",
		"settings.shortcutPrompt": "割り当てるキーを押してください。Esc で閉じます。",
		"settings.shortcutModifierPrompt": "修飾キーを押してください。Esc で閉じます。",
		"settings.shortcutSearch": "キーで検索",
		"settings.shortcutSearchPrompt": "探すキーを押してください。Esc で閉じます。",
		"settings.shortcutSearching": "検索中",
		"settings.shortcutNoMatch": "このキーを割り当てた操作はありません。",
		"settings.shortcutRemove": "削除",
		"settings.shortcutCancel": "キャンセル",
		"settings.shortcutOk": "OK",
		"update.install": "更新する",
		"update.available": "更新があります",
		"update.notice": "新しいバージョンがあります。この通知を押すと、更新の画面が開きます。",
		"update.changes": "変更内容",
		"update.changelog": "変更履歴を開く",
		"update.changelogUrl":
			"https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/CHANGELOG.md",
		"status.disabled": "無効",
		"status.outOfScope": "このページは対象外",
		"status.pending": "待機中",
		"status.running": "動作中",
		"status.reloadRequired": "再読み込みで反映",
		"status.failed": "起動に失敗",
		"category.layout": "表示",
		"category.statement": "問題文",
		"category.submission": "提出",
		"category.contest": "コンテスト",
		"category.rating": "成績",
		"category.execution": "実行・提出の補助",
		"category.notification": "通知",
		"toast.place": "通知の表示位置",
		"toast.inherit": "共通の設定に従う",
		"toast.topLeft": "左上に表示",
		"toast.topRight": "右上に表示",
		"toast.bottomLeft": "左下に表示",
		"toast.bottomRight": "右下に表示",
		"toast.off": "表示しない",
		"toast.keepSite": "サイトの通知のまま",
		"toast.size": "通知のサイズ",
		"toast.small": "小",
		"toast.normal": "標準",
		"toast.large": "大",
		"toast.duration": "通知の表示秒数（1〜60秒。変換エラーや更新通知、Clar などは2倍）",
		"toast.successSound": "成功時に通知音を鳴らす",
		"toast.errorSound": "エラー時に通知音を鳴らす",
		"wideLayout.title": "ページ幅の拡張",
		"wideLayout.description": "ページ本文の表示幅を指定できます。",
		"wideLayout.width": "表示幅（例：75%、1200px。空欄で標準の幅）",
		"hoverMenu.title": "ドロップダウンをホバーで開く",
		"hoverMenu.description": "ユーザー名や表示言語、「提出結果」にマウスカーソルを重ねると、選択肢が開きます。",
		"statementHighlight.title": "問題文の強調表示",
		"statementHighlight.description": "問題文の数値や変数、実行時間制限とメモリ制限を強調します。",
		"statementHighlight.numberColor": "数字の色",
		"statementHighlight.variableColor": "変数の色",
		"statementHighlight.timeColor": "実行時間制限の色",
		"statementHighlight.memoryColor": "メモリ制限の色",
		"statementHighlight.alwaysEmphasizeLimits": "2 秒と 1024 MiB の制限も強調する",
		"sampleCopy.title": "入出力例のコピー",
		"sampleCopy.description":
			"AOJ、Library Checker、Codeforces の入出力例と、yukicoder の入力例に、内容をコピーするボタンを置きます。",
		"sampleCopy.input": "Copy input",
		"sampleCopy.output": "Copy output",
		"statementCopy.title": "問題文のコピー",
		"statementCopy.description": "問題文や制約などを項目ごとに、またはまとめてコピーできます。",
		"statementCopy.format": "コピーする形式",
		"statementCopy.formatMarkdown": "Markdown",
		"statementCopy.formatPlain": "プレーンテキスト",
		"statementCopy.copy": "Copy",
		"statementCopy.copyAll": "Copy All",
		"statementCopy.defaultTitle": "問題",
		"stringCopy.title": "文字列・数値・変数のコピー",
		"stringCopy.description":
			"問題文のインラインコードを囲んで表示し、コードや数式の数値・変数をクリックでコピーできるようにします。",
		"stringCopy.numberStyle": "インラインコードの数値の囲み方",
		"stringCopy.mathNumbers": "数式の数値をコピーする",
		"stringCopy.mathVariables": "数式の変数をコピーする",
		"stringCopy.mathNumberFormat": "数式内の数値のコピー形式",
		"stringCopy.otherPowerFormat": "底が10以外の累乗のコピー形式",
		"stringCopy.mathOriginal": "数式の表記（a^b）",
		"stringCopy.mathOperator": "累乗演算子（a**b）",
		"stringCopy.mathDecimal": "十進数（1000000000）",
		"stringCopy.mathGrouped": "3桁区切り（1_000_000_000）",
		"stringCopy.mathScientific": "指数表記（1e9）",
		"stringCopy.mathPow": "累乗関数（pow(a, b)）",
		"stringCopy.mathQualifiedPow": "累乗関数（Math.pow(a, b)）",
		"stringCopy.mathStdPow": "累乗関数（std::pow(a, b)）",
		"stringCopy.largeIntegerSuffix": "符号付き32ビットの範囲外の整数に付ける接尾辞",
		"stringCopy.characterStyle": "1文字の囲み方",
		"stringCopy.stringStyle": "そのほかの文字列の囲み方",
		"stringCopy.none": "そのまま",
		"stringCopy.single": "シングルクォーテーション（'）",
		"stringCopy.double": 'ダブルクォーテーション（"）',
		"stringCopy.mixed": `1桁（'7'）、それ以外（"42"）`,
		"stringCopy.custom": "カスタム",
		"stringCopy.customBefore": "前に付ける文字列",
		"stringCopy.customAfter": "後ろに付ける文字列",
		"stringCopy.hint": "クリックでコピー",
		"stringCopy.copied": "コピーしました",
		"efficientLayout.title": "サンプルの横並び",
		"efficientLayout.description": "入出力例を横に並べ、幅は内容に合わせて自動で決めます。",
		"efficientLayout.widthMode": "サンプル1組の幅の決め方",
		"efficientLayout.widthModeAuto": "自動（内容に合わせる）",
		"efficientLayout.widthModeFixed": "固定",
		"efficientLayout.sampleWidth": "固定時の幅（画面幅に対する %）",
		"efficientLayout.maxSampleWidth": "自動のときの上限（画面幅に対する %）",
		"efficientLayout.samples": "入出力例",
		"efficientLayout.ioFormat": "入出力形式",
		"submissionQuery.title": "提出一覧の検索条件の保持",
		"submissionQuery.description": "「すべての提出」と「自分の提出」を切り替えても、検索条件を引き継ぎます。",
		"submissionShortcuts.title": "AC 提出へのボタン",
		"submissionShortcuts.description": "問題ページから、実行時間順やコード長順などで AC 提出の一覧を開けます。",
		"submissionShortcuts.language": "言語（空欄ならすべて）",
		"submissionShortcuts.label": "AC 提出",
		"submissionShortcuts.time": "実行時間",
		"submissionShortcuts.length": "コード長",
		"submissionShortcuts.created": "提出日時",
		"submissionShortcuts.memory": "メモリ",
		"submissionShortcuts.byTime": "実行時間順のボタンを出す",
		"submissionShortcuts.byLength": "コード長順のボタンを出す",
		"submissionShortcuts.byCreated": "提出日時順のボタンを出す",
		"submissionShortcuts.byMemory": "メモリ順のボタンを出す",
		"resultNotifier.title": "提出結果の通知",
		"resultNotifier.description": "判定が終わると、提出結果を通知します。",
		"notificationDesign.title": "提出結果の通知デザイン",
		"notificationDesign.description": "サイトがもともと出す判定の通知を、CP Toolkit のデザインに置き換えます。",
		"resultNotifier.desktop": "このサイトを操作していないときはデスクトップ通知も出す",
		"resultNotifier.design": "通知のデザイン",
		"resultNotifier.designTile": "タイル",
		"resultNotifier.designBadge": "バッジ",
		"resultNotifier.designBand": "帯",
		"clarNotifier.title": "Clar の通知",
		"clarNotifier.description": "コンテスト中に運営からの回答や訂正が届くと通知します。",
		"clarNotifier.desktop": "AtCoder を操作していないときはデスクトップ通知も出す",
		"clarNotifier.arrived": "新しい Clar が {count} 件あります",
		"clarNotifier.badge": "質問",
		"averageResult.title": "テストケースの平均",
		"averageResult.description": "提出の詳細に、テストケースの平均実行時間と平均メモリ使用量を表示します。",
		"averageResult.average": "平均",
		"submissionTimer.title": "提出の予約",
		"submissionTimer.description": "指定した時間後に、エディタにあるコードを提出します。",
		"submissionTimer.minutes": "何分後に提出するか",
		"submissionTimer.set": "予約する",
		"submissionTimer.cancel": "取り消す",
		"submissionTimer.canceled": "タイマーを取り消しました。",
		"submissionTimer.scheduled": "{time} ごろに提出します。",
		"submissionTimer.remaining": "提出まで",
		"submissionTimer.caution": "予約の時間まで PC をスリープしたり、タブを消したりしないでください。",
		"submissionTimer.missed": "予定の時刻を過ぎたため、提出しませんでした。",
		"languageButtons.title": "言語の切り替えボタン",
		"languageButtons.description": "よく使う提出言語を登録し、ボタンひとつで切り替えられます。",
		"languageButtons.configure": "ボタンにする言語を選ぶ",
		"languageButtons.hint": "チェックした言語のボタンを選択欄の下に表示します。",
		"sourceComments.title": "テンプレートとヘッダー・フッター",
		"sourceComments.description":
			"登録したテンプレートを挿入し、貼り付けたコードの先頭と末尾に登録した文を追加します。",
		"sourceComments.runnerHeader": "連携サーバーのヘッダーの置き場所",
		"sourceComments.runnerHeaderAbove": "問題ごとのヘッダーの上",
		"sourceComments.runnerHeaderBelow": "問題ごとのヘッダーの下",
		"sourceComments.runnerHeaderNone": "付けない",
		"sourceComments.runnerHeaderName": "連携サーバーのヘッダーの名前（空欄なら言語の既定）",
		"sourceComments.runnerHeaderNameInvalid":
			"英数字で始まり、英数字、_、- だけを使う名前を書いてください（Local Runner の lr setheader と同じ規則）。",
		"sourceComments.runnerHeaderFailed": "連携サーバーのヘッダーを読めませんでした",
		"sourceComments.placeholder": "参照元の URL など",
		"sourceComments.format": "コメント",
		"sourceComments.formatLine": "行ごとにコメント",
		"sourceComments.formatBlock": "全体をまとめてコメント",
		"sourceComments.formatNone": "コメントにしない（書いたまま）",
		"sourceComments.formatSymbols": "{format}（{symbols}）",
		"sourceComments.autoInsert": "{site} で問題を開いたら、テンプレートを自動で入力する",
		"sourceComments.autoInsertNote": "エディタが空のときだけ入力します。",
		"sourceComments.site": "使うサイト",
		"sourceComments.allSites": "すべてのサイト",
		"sourceComments.siteOnly": "専用",
		"sourceComments.panel": "Template",
		"sourceComments.tabTemplate": "テンプレート",
		"sourceComments.tabHeader": "ヘッダー",
		"sourceComments.tabFooter": "フッター",
		"sourceComments.allLanguages": "すべての言語",
		"sourceComments.language": "言語",
		"sourceComments.name": "名前",
		"sourceComments.untitled": "名称未設定",
		"sourceComments.new": "＋ 新規",
		"sourceComments.used": "使用中",
		"sourceComments.use": "この内容を使う",
		"sourceComments.duplicate": "複製",
		"sourceComments.remove": "削除",
		"sourceComments.removeConfirm": "この内容を削除します。よろしいですか?",
		"sourceComments.override": "この問題だけ別の内容にする",
		"sourceComments.overrideEntry": "この問題だけの内容",
		"sourceComments.overrideNote": "この問題だけの内容を編集しています。共通の内容は変わりません。",
		"sourceComments.revert": "共通に戻す",
		"sourceComments.revertConfirm": "この問題だけの内容を削除して、共通の内容に戻します。よろしいですか?",
		"sourceComments.templatePlaceholder": "書き始めるコード",
		"sourceComments.insert": "エディタに挿入",
		"sourceComments.insertConfirm": "エディタの内容をテンプレートに置き換えます。よろしいですか?",
		"sourceComments.insertHint": "Ctrl+Enter で挿入、Ctrl+S で保存",
		"sourceComments.applyHint": "Ctrl+Enter で反映、Ctrl+S で保存",
		"sourceComments.saved": "保存済み",
		"sourceComments.savedCopy": "別の項目として保存しました",
		"sourceComments.conflict":
			"編集中に元の項目が変更または削除されました。入力した内容は「この内容を使う」を外して保存しました。",
		"sourceComments.unsaved": "未保存",
		"sourceComments.apply": "コードへ反映",
		"sourceComments.variables": "{site} で置き換える変数: {list}",
		"sourceComments.variableSeparator": "、",
		"sourceComments.variableUrl": "{url}（問題の URL）",
		"sourceComments.variableTask": "{task}（問題の ID）",
		"sourceComments.variableTaskNumber": "{task}（問題の No）",
		"sourceComments.variableContest": "{contest}（コンテストの ID）",
		"sourceComments.variableCourse": "{contest}（コースの ID。番号の問題では空）",
		"sourceComments.variableTitle": "{title}（問題名）",
		"sourceComments.variableDate": "{date}（今日の日付）",
		"sourceComments.notInserted": "コメントを挿入していません",
		"sourceComments.unsupported": "この言語はコメントの書き方が分からないので、挿入していません。",
		"taskStatus.title": "提出結果による問題の色分け",
		"taskStatus.description": "自分の提出結果に応じて、問題一覧と「問題」タブのドロップダウンを色分けします。",
		"taskStatus.acceptedColor": "AC または得点のある問題の色",
		"taskStatus.rejectedColor": "AC も得点もない提出済みの問題の色",
		"taskDropdown.title": "問題のドロップダウン",
		"taskDropdown.description": "「問題」タブから各問題へ移動したり、複数の問題をまとめて開いたりできます。",
		"taskDropdown.newTab": "新しいタブで開く",
		"taskDropdown.taskTable": "問題一覧",
		"taskDropdown.openAtOnce": "まとめて開く",
		"taskDropdown.loadFailed": "（読み込み失敗）",
		"taskDropdown.all": "すべて",
		"taskDropdown.range": "範囲を指定",
		"taskDropdown.reverse": "逆順で開く",
		"taskDropdown.cancel": "キャンセル",
		"taskDropdown.tabCount": "{count} 個のタブが開きます。ブロックされた場合はポップアップを許可してください。",
		"taskDropdown.tabLimit": "※一度に開けるタブは {count} 個までです。",
		"editorialList.title": "解説の一覧表示",
		"editorialList.description": "解説一覧で、各解説の本文をリンクの下に展開します。",
		"editorialDropdown.title": "解説のドロップダウン",
		"editorialDropdown.description": "「解説」タブから、解説のある問題の解説ページへ移動できます。",
		"editorialDropdown.all": "解説一覧",
		"editorialDropdown.loading": "読み込み中...",
		"editorialDropdown.loadFailed": "（読み込み失敗）",
		"firstTaskButton.title": "最初の問題へのボタン",
		"firstTaskButton.description": "コンテスト開始時のポップアップに、最初の問題を開くボタンを追加します。",
		"firstTaskButton.open": "最初の問題を開く",
		"firstTaskButton.failed": "問題を開けませんでした",
		"taskTitle.title": "タブのタイトルにコンテスト名",
		"taskTitle.description": "問題ページのタイトルの先頭に、「ABC486」などのコンテスト名を追加します。",
		"taskTitle.series": "対象のコンテスト（コンテスト ID の先頭をカンマで区切る）",
		"standingsLap.title": "順位表のラップタイム",
		"standingsLap.description": "順位表の解いた時刻の横または下に、直前の AC からの時間を表示します。",
		"standingsLap.placement": "ラップタイムの表示位置",
		"standingsLap.placementBeside": "解いた時刻の横",
		"standingsLap.placementBelow": "解いた時刻の下",
		"variableHover.title": "ホバーした変数と数値の強調",
		"variableHover.description":
			"数式の変数や数値にマウスカーソルを重ねると、同じ問題内の同じ変数・数値を強調します。",
		"variableHover.variables": "変数を強調する",
		"variableHover.numbers": "数値を強調する",
		"latestContests.title": "開催中・次回のコンテスト",
		"latestContests.description": "ヘッダーから開催中と次回のコンテストを開けます。",
		"latestContests.menu": "開催中・次回",
		"latestContests.running": "開催中",
		"latestContests.loading": "読み込み中...",
		"latestContests.failed": "取得できませんでした",
		"contestCalendar.title": "カレンダーへの登録",
		"contestCalendar.description": "コンテスト名と開催日時を入力した Google カレンダーの予定作成画面を開けます。",
		"contestCalendar.add": "カレンダーに追加",
		"virtualTimer.title": "バーチャル参加のタイマー",
		"virtualTimer.description": "バーチャル参加の開始までの時間と、競技中の残り時間を表示します。",
		"virtualTimer.untilStart": "開始まであと",
		"virtualTimer.remaining": "残り時間",
		"topLinks.title": "トップページのコンテスト一覧",
		"topLinks.description": "トップページから、ABC・ARC・AGC・AHC の過去のコンテスト一覧を開けます。",
		"tessokuDifficulty.title": "鉄則本の難易度表示",
		"tessokuDifficulty.description": "『競技プログラミングの鉄則』の問題一覧に、書籍の難易度を表示します。",
		"tessokuDifficulty.sortByDifficulty": "難易度順で並べ替え",
		"tessokuDifficulty.sortById": "問題番号順で並べ替え",
		"ratingGraph.title": "レーティンググラフにパフォーマンスを表示",
		"ratingGraph.description":
			"ユーザーページのレーティンググラフに、Rated 参加時のパフォーマンスを重ねて表示します。",
		"ratingGraph.recentByDefault": "デフォルトの表示",
		"ratingGraph.recentRange": "直近の結果の範囲（例：20 で直近20回、50% で直近の半分）",
		"ratingGraph.recentRangeInvalid": "1 以上の整数か、1% から 100% の割合を入力してください。",
		"ratingGraph.togglePerformance": "パフォーマンスの ON/OFF",
		"ratingGraph.showAll": "all",
		"ratingGraph.showRecent": "recent",
		"localRunner.title": "連携サーバー",
		"localRunner.description":
			"提出用の変換、ヘッダーの取得、Easy Test+ で使うサーバーを指定します。Local Runner か、同じ API に対応するサーバーを使えます。",
		"localRunner.url": "接続先の URL",
		"localRunner.urlInvalid": "http:// か https:// で始まる URL を入力してください（例：http://localhost:8080）。",
		"localRunner.connectionLost":
			"連携サーバーとの通信が途中で切れました。サーバーが動いているかを確かめて、もう一度試してください。",
		"localRunner.urlChanged": "処理の間に、連携サーバーの URL が変わりました。もう一度試してください。",
		"localRunner.invalidResponse":
			"連携サーバーの応答を読めませんでした。接続先の URL が正しいかを確かめてください。",
		"localRunner.unsupportedVersion":
			"連携サーバーのバージョンが古いため、提出用の変換とヘッダーを使えません。2.0.0 以降に更新してください。",
		"submissionHelper.submitChanged": "提出の準備が終わらなかったため、提出を取り消しました",
		"submissionHelper.submitAgain": "エディタのコードを確かめて、もう一度提出してください。",
		"submissionHelper.fallbackFailed": "ブラウザで安全に変換できませんでした。",
		"keyboardShortcuts.title": "ショートカットキー",
		"keyboardShortcuts.description":
			"提出、入出力例のコピー、問題の切り替え、ページを開く操作などを、好きなキーで行えます。キーは詳細設定の操作をダブルクリックか右クリックして変更します。",
		"keyboardShortcuts.openSettings": "CP Toolkit の設定を開く",
		"keyboardShortcuts.submit": "提出する",
		"keyboardShortcuts.fold": "カーソルのあるブロックを折りたたむ",
		"keyboardShortcuts.unfold": "カーソルの行の折りたたみを開く",
		"keyboardShortcuts.testAndSubmit": "Easy Test+ でテストしてから提出する",
		"keyboardShortcuts.testAll": "Easy Test+ ですべての入出力例をテストする",
		"keyboardShortcuts.toggleEasyTest": "Easy Test+ の画面を開閉する",
		"keyboardShortcuts.copyInput": "入力例をコピーする（この修飾キーと番号の 1〜9）",
		"keyboardShortcuts.copyOutput": "出力例をコピーする（この修飾キーと番号の 1〜9）",
		"keyboardShortcuts.copyStatement": "問題文をすべてコピーする",
		"keyboardShortcuts.previousTask": "前の問題を開く",
		"keyboardShortcuts.nextTask": "次の問題を開く",
		"keyboardShortcuts.openTask": "問題を開く（この修飾キーと A〜Z。一覧の上から順に A、B、C…）",
		"keyboardShortcuts.openTasks": "問題の一覧を開く",
		"keyboardShortcuts.openMySubmissions": "自分の提出を開く",
		"keyboardShortcuts.openStandings": "順位表を開く",
		"keyboardShortcuts.openEditorial": "解説を開く",
		"keyboardShortcuts.openCustomTest": "コードテストを開く",
		"keyboardShortcuts.acByTime": "AC の提出を実行時間順に開く",
		"keyboardShortcuts.acByLength": "AC の提出をコード長順に開く",
		"keyboardShortcuts.acByCreated": "AC の提出を提出日時順に開く",
		"keyboardShortcuts.acByMemory": "AC の提出をメモリ順に開く",
		"keyboardShortcuts.share": "表示中のページを X に投稿する画面を開く",
		"keyboardShortcuts.groupGlobal": "全ページ共通",
		"keyboardShortcuts.groupEditor": "提出欄とエディタ",
		"keyboardShortcuts.groupProblem": "問題ページ",
		"keyboardShortcuts.groupProblemNote": "Easy Test+ と入出力例のコピーは、AtCoder の提出ページでも動きます。",
		"keyboardShortcuts.groupContest": "コンテストのページ",
		"keyboardShortcuts.sampleInput": "入力例 {number}",
		"keyboardShortcuts.sampleOutput": "出力例 {number}",
		"keyboardShortcuts.sampleCopied": "{sample} をコピーしました",
		"keyboardShortcuts.sampleMissing": "{sample} が見つかりません",
		"submissionHelper.title": "提出補助",
		"submissionHelper.description":
			"貼り付けたコードを提出用に変換します。連携サーバーがないときは、ブラウザ内の簡易変換を使います。",
		"submissionHelper.localRunnerRequired": "{package}.* の展開には連携サーバーが必要です",
		"submissionHelper.localRunnerGuide":
			"連携サーバーに接続できなかったので、簡易変換だけを行いました。このまま提出するとコンパイルエラーになります。リンクから導入方法を確認できます。",
		"submissionHelper.unresolvedImports": "見つからない import があります",
		"submissionHelper.transformFailed": "連携サーバーで変換できませんでした",
		"submissionHelper.diagnostics": "診断の全文",
		"submissionHelper.renameMain": "簡易変換で、Java の package 宣言を削除し、クラス名を Main にする",
		"submissionHelper.debugFlag": "簡易変換で false にするデバッグ用の変数の名前（空欄なら変えない）",
		"submissionHelper.debugFlagInvalid":
			"英字か _ で始まり、英数字と _ だけを使う名前を書いてください（例：DEBUG）。",
		"submissionHelper.libraryPackage":
			"簡易変換では展開できないため、import があれば警告する Java のライブラリのパッケージ（空欄なら警告しない）",
		"submissionHelper.libraryPackageInvalid": "Java のパッケージ名を書いてください（例：mylib、mylib.io）。",
		"submissionHelper.foldOnPaste": "貼り付け後に、いちばん外側のブロックとコメントを折りたたむ",
		"easyTest.submitChanged":
			"テスト中にコード、問題、言語、実行環境のどれかが変わったため、提出を取り消しました。結果はテスト欄で確認できます。",
		"easyTest.title": "Easy Test+",
		"easyTest.description":
			"問題ページでサンプルや自分の入力を実行し、サンプルがすべて通ったらそのまま提出できます。",
		"easyTest.externalEnabled": "公開サービスと追加 URL へのコード送信を許可する",
		"easyTest.retry": "自動選択で内部エラーになったら別の実行先を試す",
		"easyTest.conflict": "ほかの画面で設定が変更されました。最新の設定を確認してやり直してください。",
		"easyTest.damaged": "優先順を読み込めないため、公開サービスと追加 URL を停止しました。",
		"easyTest.restoreOrder": "外部サービスを含む既定の順に戻す",
		"easyTest.deleteUrl": "削除",
		"easyTest.stop": "テストを中止",
		"easyTest.later": "失敗のため後回し（残り約 {minutes} 分）",
		"easyTest.skipped": "必要なライブラリがないため候補を飛ばしました。",
		"easyTest.blocked": "公開サービスと追加 URL への送信は停止中です。",
		"easyTest.preferred": "優先順で選択",
		"easyTest.manual": "手動指定",
		"easyTest.pending": "未取得",
		"easyTest.connected": "接続済み",
		"easyTest.editUrl": "URL を編集",
		"easyTest.saveUrl": "保存",
		"easyTest.checkUrl": "接続確認",
		"easyTest.connectFailed": "接続できませんでした。サーバーが起動しているか、URL が正しいかを確かめてください。",
		"easyTest.unavailable": "利用不可",
		"easyTest.order": "「自動」で使う実行先の順番",
		"easyTest.orderDescription":
			"実行環境が「自動」のとき、コードを実行する場所（Compiler Explorer、Judge0 など）を、言語ごとの順番で上から選びます。",
		"easyTest.orderLanguage": "対象の言語",
		"easyTest.enableRunner": "自動で使う",
		"easyTest.exclude": "外す",
		"easyTest.settings": "Easy Test+ の設定",
		"easyTest.linkedServer": "連携サーバー",
		"easyTest.addedServer": "追加した実行サーバー",
		"easyTest.customTest": "コードテスト",
		"easyTest.onDevice": "この端末で実行",
		"easyTest.overrides": "言語別の設定",
		"easyTest.noOverrides": "変更した言語はここに表示されます。",
		"easyTest.editOrder": "編集",
		"easyTest.otherSettings": "テストと結果表示",
		"easyTest.inherit": "既定に戻す",
		"easyTest.up": "上へ",
		"easyTest.down": "下へ",
		"easyTest.orderNote":
			"番号のある実行先を上から順に使います。最初の順は提出先のサイトとバージョンが近い実行先が先で、外部サービス（Compiler Explorer、Judge0、PaizaIO、Wandbox）も含みます。外部サービスを使うと、コードと入力がそのサービスに送られます。「外す」を押すと自動では選ばなくなりますが、手動で選んだサービスには送ります。",
		"easyTest.chooseLanguage": "言語を選択",
		"easyTest.addUrl": "自分の実行サーバーを追加",
		"easyTest.apiNote":
			"この言語に対応する処理系をサーバーから自動で選びます。list と run に対応したサーバーの URL を指定してください。",
		"easyTest.register": "追加",
		"easyTest.invalidUrl": "認証情報、クエリ、# を含まない HTTP / HTTPS の URL を入力してください。",
		"easyTest.duplicate": "同じ実行先が登録されています。",
		"easyTest.external": "外部サービス",
		"easyTest.switched":
			"再試行で実行先が変わったため、提出を中止しました。もう一度実行すると、動いた実行先を先に使います。",
		"easyTest.refresh": "実行環境を再取得",
		"easyTest.loadWandbox": "Wandbox の候補を読み込む",
		"easyTest.precompile": "連携サーバーで編集中のコードを事前にコンパイルする",
		"easyTest.savedCodeLimit": "コードを保存する問題数",
		"easyTest.allowableError": "許容誤差",
		"easyTest.invalidAllowableError":
			"許容誤差は 1e-6 や 0.001 のような正の数で書いてください。10^-6 のような書き方は使えません。",
		"easyTest.run": "Run",
		"easyTest.inputTab": "入力して実行",
		"easyTest.runInput": "この入力で実行",
		"easyTest.inputPlaceholder": "好きな入力を書くと、その入力でコードを実行できます",
		"easyTest.expectedPlaceholder": "任意。書くと、出力と比べて判定します",
		"easyTest.sourceInput": "Easy Test+ で実行して提出するコード（ファイルを選ぶと、その内容が入ります）",
		"easyTest.testAndSubmit": "Test & Submit",
		"easyTest.cancelSubmit": "提出を中止",
		"easyTest.testAll": "Test All Samples",
		"easyTest.restore": "Restore Last Code",
		"easyTest.autoRunner": "自動",
		"easyTest.environment": "実行環境",
		"easyTest.noEnvironment": "実行環境がありません",
		"easyTest.environmentNotFound":
			"使える実行環境が見つかりません。Local Runner などの連携サーバーを使うときは、起動してから「実行環境を再取得」を選んでください。",
		"easyTest.standardInput": "標準入力",
		"easyTest.standardOutput": "標準出力",
		"easyTest.standardError": "標準エラー出力",
		"easyTest.expectedOutput": "期待する出力",
		"easyTest.verdict": "判定",
		"easyTest.exitCode": "終了コード",
		"easyTest.execTime": "実行時間",
		"easyTest.memory": "メモリ",
		"easyTest.allocated": "累積メモリの割り当て量",
		"easyTest.noSavedCode": "この問題の保存済みコードはありません。",
		"easyTest.noSamples": "サンプルが見つかりませんでした。テストと提出は行っていません。",
		"easyTest.noSource": "ソースコードが空なので、実行していません。",
		"easyTest.acl.supported": "ACL 対応",
		"easyTest.acl.unsupported": "ACL 非対応",
		"easyTest.acl.unknown": "ACL 不明",
		"easyTest.aclError":
			"この実行環境は AtCoder Library（ACL）に対応していません。実行環境の一覧から「ACL 対応」の環境を選び直してください。",
		"easyTest.noDiagnostic": "コンパイルに失敗しました。実行先から診断メッセージが返りませんでした。",
		"easyTest.internalError":
			"実行環境でエラーが起きたので、コードを実行できませんでした。少し待ってやり直すか、実行環境を選び直してください。",
		"easyTest.lineOffset": "実行先でコードを変換したため、エラーの行番号はエディタより {lines} 行ずれています。",
		"easyTest.restoreConfirm": "現在のコードを置き換えます。よろしいですか?",
		"paizaLanguage.title": "paiza の言語選択",
		"paizaLanguage.description": "paiza の提出ページで、あらかじめ指定した言語を自動選択します。",
		"paizaLanguage.language": "言語（例：c++、java、python3）",
	};

	// CpToolkit/src/catalog/messages.ts
	var MESSAGES = {ja: ja_default, en: en_default};

	function createTranslator(getLocale) {
		return (key) => MESSAGES[getLocale()][key];
	}

	// CpToolkit/src/domain/contest/pages.ts
	var ATCODER_CONTEST = /^\/contests\/([^/?#]+)/;
	var ATCODER_TASK = /^\/contests\/[^/]+\/tasks\/([^/?#]+)/;
	var CODEFORCES_CONTEST = /^\/(?:group\/[^/]+\/)?(?:contest|gym)\/\d+/;
	var CODEFORCES_PROBLEMSET = /^\/problemset\/problem\/(\d+)\//;

	function contestPagesOf(judgeId, pathname) {
		if (judgeId === "atcoder") {
			const contest = ATCODER_CONTEST.exec(pathname)?.[1];
			if (!contest || contest === "archive") return null;
			const base = `/contests/${contest}`;
			const task = ATCODER_TASK.exec(pathname)?.[1];
			return {
				tasks: `${base}/tasks`,
				mySubmissions: `${base}/submissions/me`,
				standings: `${base}/standings`,
				editorial: task ? `${base}/tasks/${task}/editorial` : `${base}/editorial`,
				customTest: `${base}/custom_test`,
			};
		}
		if (judgeId === "codeforces") {
			const problemset = CODEFORCES_PROBLEMSET.exec(pathname)?.[1];
			const base = problemset ? `/contest/${problemset}` : CODEFORCES_CONTEST.exec(pathname)?.[0];
			if (!base) return null;
			return {
				tasks: base,
				mySubmissions: `${base}/my`,
				standings: `${base}/standings`,
				editorial: null,
				customTest: `${base}/customtest`,
			};
		}
		return null;
	}

	var TASK_PATHS = [
		/^\/contests\/([^/]+)\/tasks\/([^/?#]+)/,
		/^\/(?:group\/[^/]+\/)?(?:contest|gym)\/(\d+)\/problem\/([^/?#]+)/,
		/^\/problemset\/problem\/(\d+)\/([^/?#]+)/,
	];

	function taskKeyOf(pathname) {
		for (const pattern of TASK_PATHS) {
			const match = pattern.exec(pathname);
			if (match) return `${match[1]}/${match[2]?.toLowerCase()}`;
		}
		return null;
	}

	var ORIGIN = /^[a-z]+:\/\/[^/]+/i;

	function neighborTask(tasks, pathname, offset) {
		const current = taskKeyOf(pathname);
		if (current === null) return null;
		const index = tasks.findIndex((task) => taskKeyOf(task.url.replace(ORIGIN, "")) === current);
		if (index < 0) return null;
		return tasks[index + offset] ?? null;
	}

	// CpToolkit/src/application/contest/task-list.ts
	var isCacheEntry = isObjectOf({
		tasks: isArrayOf(isObjectOf({url: isString, label: isString, name: isString})),
		lastAccess: isNumber,
		locale: isString,
	});
	var CACHE_KEY = "task-dropdown:tasks";
	var DAY_MS = 24 * 60 * 60 * 1000;

	async function loadContestTasks(contestId, {site, state, parse, cacheDays, locale, readCurrent}) {
		const cache = readStored(state, CACHE_KEY, isRecordOf(isCacheEntry), {});
		const now = Date.now();
		const fresh = Object.fromEntries(
			Object.entries(cache).filter(([, entry]) => now - entry.lastAccess < cacheDays * DAY_MS),
		);
		const stored = fresh[contestId];
		let tasks = (stored?.locale === locale ? stored.tasks : undefined) ?? readCurrent?.();
		if (!tasks?.length) {
			const response = await site.send({url: `/contests/${contestId}/tasks`});
			if (response.status !== 200) return null;
			tasks = parse(response.text);
		}
		if (tasks.length > 0) fresh[contestId] = {tasks, lastAccess: now, locale};
		state.set(CACHE_KEY, fresh);
		return tasks;
	}

	// CpToolkit/src/domain/execution/language.ts
	var compiledCatalogs = new WeakMap();

	function compile(catalog) {
		const cached = compiledCatalogs.get(catalog);
		if (cached) return cached;
		const compiled = catalog.families.map(({id, match}) => {
			return {id, patterns: match.map((pattern) => new RegExp(pattern))};
		});
		compiledCatalogs.set(catalog, compiled);
		return compiled;
	}

	function resolveFamily(catalog, label) {
		return compile(catalog).find(({patterns}) => patterns.some((pattern) => pattern.test(label)))?.id ?? null;
	}

	function commentSyntaxOf(catalog, familyId) {
		const comment = catalog.families.find(({id}) => id === familyId)?.comment;
		return comment === undefined ? null : (catalog.comments[comment] ?? null);
	}

	function labelDistance(a, b) {
		let previous = new Float64Array(b.length + 1);
		let current = new Float64Array(b.length + 1);
		for (let i = 0; i < a.length; i++) {
			current.fill(0);
			const code = a.charCodeAt(i);
			for (let j = 0; j < b.length; j++) {
				const cost = (code - b.charCodeAt(j)) ** 2;
				current[j + 1] = Math.min(
					(previous[j] ?? 0) + cost,
					(previous[j + 1] ?? 0) + cost * 0.25,
					(current[j] ?? 0) + cost * 0.25,
				);
			}
			[previous, current] = [current, previous];
		}
		return previous[b.length] ?? 0;
	}

	var JAVASCRIPT_PREFIX = "javascript";

	function isLanguageOption(optionLabel, target) {
		const label = optionLabel.trim().replace(/\s+/g, " ").toLowerCase();
		if (!label || (label.startsWith(JAVASCRIPT_PREFIX) && target !== JAVASCRIPT_PREFIX)) return false;
		return label === target || label.startsWith(`${target} `) || label.startsWith(`${target}(`);
	}

	// CpToolkit/src/application/execution/local-languages.ts
	function orderLocalCompilers(compilers, {family, label}) {
		const sameFamily = compilers.filter((compiler) => {
			return (compiler.family ?? resolveFamily(languageCatalog, compiler.language)) === family;
		});
		if (!sameFamily.some(({match}) => match !== undefined)) return sameFamily;
		const pageLabel = label.toLowerCase();
		const matches = ({match}) => {
			return (match ?? []).some((word) => pageLabel.includes(word.toLowerCase()));
		};
		return [...sameFamily.filter(matches), ...sameFamily.filter((compiler) => !matches(compiler))];
	}

	// CpToolkit/src/application/execution/local-runner-error.ts
	var MESSAGES2 = {
		UNREACHABLE: null,
		CONNECTION_LOST: "localRunner.connectionLost",
		URL_CHANGED: "localRunner.urlChanged",
		INVALID_RESPONSE: "localRunner.invalidResponse",
		UNSUPPORTED_VERSION: "localRunner.unsupportedVersion",
	};

	class LocalRunnerError extends AppError {
		notify;

		constructor(kind, message, {notify = true, ...options} = {}) {
			super(kind, message, options);
			this.notify = notify;
		}
	}

	function isUnreachable(error) {
		return error instanceof LocalRunnerError && error.code === "UNREACHABLE";
	}

	function localRunnerErrorText(error, translate) {
		const key = error.code && MESSAGES2[error.code];
		return key ? translate(key) : errorText(error);
	}

	// CpToolkit/src/application/execution/local-runner.ts
	var METADATA_TIMEOUT_MS = 3000;
	var VERSION_CACHE_MS = 1e4;
	var TRANSFORM_TIMEOUT_MS = 30000;

	function strings(value) {
		return Array.isArray(value) && value.every((item) => typeof item === "string");
	}

	function compiler(value) {
		return (
			isPlainObject(value) &&
			typeof value.language === "string" &&
			typeof value.compilerName === "string" &&
			typeof value.label === "string" &&
			(value.family === undefined || typeof value.family === "string") &&
			(value.match === undefined || strings(value.match))
		);
	}

	function diagnostic(value) {
		return (
			isPlainObject(value) &&
			typeof value.kind === "string" &&
			typeof value.line === "number" &&
			typeof value.column === "number" &&
			typeof value.code === "string" &&
			typeof value.message === "string" &&
			(value.importName === undefined || typeof value.importName === "string")
		);
	}

	function refusal({status, text}) {
		const body = safeJsonParse(text, null);
		const cause = httpFailure(`The server returned ${status}.`, status);
		const {kind, message, hint} =
			fromErrorInfo(body?.error) ??
			new AppError("external", typeof body?.stderr === "string" && body.stderr ? body.stderr : cause.message);
		return new LocalRunnerError(kind, message, {hint, cause});
	}

	class LocalRunnerClient {
		http;
		endpoint;
		compilers = null;
		version = null;
		warnedVersion = "";

		constructor(http, endpoint) {
			this.http = http;
			this.endpoint = endpoint;
		}

		get endpointUrl() {
			return this.endpoint();
		}

		isAvailable() {
			return this.endpoint() !== null;
		}

		list(refresh = false) {
			const url = this.endpoint();
			if (this.compilers?.url === url && (!refresh || !this.compilers.settled)) return this.compilers.list;
			const list = this.post({mode: "list"}, METADATA_TIMEOUT_MS).then((value) => {
				if (!Array.isArray(value) || !value.every(compiler))
					throw new LocalRunnerError("external", "Invalid compiler list from the server.", {
						code: "INVALID_RESPONSE",
					});
				return value;
			});
			if (url !== null) {
				const cached = {url, list, settled: false};
				this.compilers = cached;
				list.then(
					() => {
						cached.settled = true;
					},
					() => {
						if (this.compilers === cached) this.compilers = null;
					},
				);
			}
			return list;
		}

		async compilerFor(language) {
			return orderLocalCompilers(await this.list(), language)[0]?.compilerName ?? null;
		}

		async transform(sourceCode, compilerName) {
			await this.requireSubmissionApi();
			const request = {
				mode: "transform",
				sourceCode,
				...(compilerName !== undefined && {compilerName}),
				debug: false,
				validate: true,
				header: false,
			};
			const response = await this.post(request, TRANSFORM_TIMEOUT_MS);
			if (
				!isPlainObject(response) ||
				(response.status !== "success" && response.status !== "compileError") ||
				typeof response.sourceCode !== "string" ||
				typeof response.diagnostics !== "string" ||
				!Array.isArray(response.diagnosticItems) ||
				!response.diagnosticItems.every(diagnostic) ||
				!strings(response.inlinedClasses)
			)
				throw new LocalRunnerError("external", "Invalid transform response from the server.", {
					code: "INVALID_RESPONSE",
				});
			return {
				status: response.status,
				sourceCode: response.sourceCode,
				diagnostics: response.diagnostics,
				diagnosticItems: response.diagnosticItems,
				inlinedClasses: response.inlinedClasses,
			};
		}

		async header(compilerName, header) {
			await this.requireSubmissionApi();
			const response = await this.post(
				{mode: "header", ...(compilerName !== undefined && {compilerName}), header},
				METADATA_TIMEOUT_MS,
			);
			if (
				!isPlainObject(response) ||
				response.status !== "success" ||
				(response.header !== null && typeof response.header !== "string")
			) {
				throw new LocalRunnerError("external", "Invalid header response from the server.", {
					code: "INVALID_RESPONSE",
				});
			}
			return response.header;
		}

		async precompile(sourceCode, compilerName) {
			await this.post(
				{mode: "precompile", sourceCode, ...(compilerName !== undefined && {compilerName}), debug: true},
				90000,
			);
		}

		run(sourceCode, input, compilerName, onStop) {
			return this.post(
				{mode: "run", sourceCode, ...(compilerName !== undefined && {compilerName}), stdin: input, debug: true},
				90000,
				onStop,
			);
		}

		requireUrl() {
			const url = this.endpoint();
			if (url === null)
				throw new LocalRunnerError("environment", "The linked server URL is not set.", {code: "UNREACHABLE"});
			return url;
		}

		forget(url) {
			if (this.compilers?.url === url) this.compilers = null;
			if (this.version?.url === url) this.version = null;
		}

		async requireSubmissionApi() {
			const url = this.requireUrl();
			if (this.version?.url !== url || Date.now() >= this.version.expires) {
				const value = this.post({mode: "status"}, METADATA_TIMEOUT_MS).then((info) => {
					if (
						!isPlainObject(info) ||
						info.status !== "running" ||
						typeof info.version !== "string" ||
						!/^\d+\.\d+\.\d+$/.test(info.version)
					) {
						throw new LocalRunnerError("external", "Invalid version response from the server.", {
							code: "INVALID_RESPONSE",
						});
					}
					return info.version;
				});
				const cached = {url, expires: Date.now() + VERSION_CACHE_MS, value};
				this.version = cached;
				value.catch(() => {
					if (this.version === cached) this.version = null;
				});
			}
			const version = await this.version.value;
			if (url !== this.endpoint())
				throw new LocalRunnerError("environment", "The server URL changed.", {code: "URL_CHANGED"});
			if (Number(version.split(".")[0]) < 2) {
				const key = url + "/" + version;
				const notify = this.warnedVersion !== key;
				this.warnedVersion = key;
				throw new LocalRunnerError(
					"environment",
					`The linked server is version ${version}. Update it to 2.0.0 or later to prepare submissions and attach headers.`,
					{
						code: "UNSUPPORTED_VERSION",
						notify,
					},
				);
			}
			this.warnedVersion = "";
		}

		async post(request, timeoutMs, onStop) {
			const url = this.requireUrl();
			const code = request.mode === "transform" || request.mode === "header" ? "CONNECTION_LOST" : "UNREACHABLE";
			let response;
			try {
				response = await this.http.send({
					url,
					method: "POST",
					headers: {"Content-Type": "application/json"},
					body: JSON.stringify(request),
					timeoutMs,
					...(onStop && {onStop}),
				});
			} catch (error) {
				if (error instanceof RequestStoppedError) throw error;
				this.forget(url);
				throw new LocalRunnerError("environment", errorMessage(error), {code, cause: error});
			}
			if (response.status < 200 || response.status >= 300) {
				this.forget(url);
				throw response.status === 0
					? new LocalRunnerError("environment", "The server did not respond.", {code})
					: refusal(response);
			}
			try {
				return JSON.parse(response.text);
			} catch {
				throw new LocalRunnerError("external", "Invalid JSON from the server.", {code: "INVALID_RESPONSE"});
			}
		}
	}

	// CpToolkit/src/domain/execution/cpp-libraries.ts
	var ACL_INCLUDE = /^\s*#\s*include\s*[<"]atcoder\/([^>"]+)[>"]/gm;
	var BOOST_INCLUDE = /^\s*#\s*include\s*[<"]boost\//m;

	function usesAcl(source) {
		return source.search(ACL_INCLUDE) >= 0;
	}

	function aclPaths(source) {
		return [...source.matchAll(ACL_INCLUDE)].map((match) => "atcoder/" + match[1]);
	}

	function usesBoost(source) {
		return BOOST_INCLUDE.test(source);
	}

	// CpToolkit/src/domain/execution/result.ts
	function parseAllowableError(text) {
		if (!/^\s*(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?\s*$/.test(text)) return null;
		const value = Number(text.trim());
		return Number.isFinite(value) && value > 0 ? value : null;
	}

	function judgeResult(result, expected, options) {
		if (expected === null) return result;
		if (result.status !== "OK") return {...result, expectedOutput: expected};
		const judged = evaluateEasyTestOutput({status: result.status, output: result.output ?? ""}, expected, options);
		return {...result, ...judged};
	}

	// CpToolkit/src/application/execution/runner-failures.ts
	var FAILURES_KEY = "easy-test:failed-runners";
	var RETRY_AFTER_MS = 10 * 60000;

	function memoryStore() {
		const values = new Map();
		return {get: (key) => values.get(key), set: (key, value) => void values.set(key, value)};
	}

	class RunnerFailures {
		store;
		now;

		constructor(store = memoryStore(), now = Date.now) {
			this.store = store;
			this.now = now;
		}

		snapshot() {
			const now = this.now();
			const delays = new Map();
			for (const [key, until] of Object.entries(this.read())) {
				if (until > now) delays.set(key, until - now);
			}
			return delays;
		}

		add(key) {
			this.store.set(FAILURES_KEY, {...this.read(), [key]: this.now() + RETRY_AFTER_MS});
		}

		delete(key) {
			const next = {...this.read()};
			if (next[key] === undefined) return;
			delete next[key];
			this.store.set(FAILURES_KEY, next);
		}

		clear() {
			this.store.set(FAILURES_KEY, {});
		}

		read() {
			const value = this.store.get(FAILURES_KEY);
			return isRecordOf(isNumber)(value) ? value : {};
		}
	}

	// CpToolkit/src/application/execution/sample-batch.ts
	function failedRun(input, error) {
		const text = error instanceof AppError ? errorText(error) : String(error);
		return {status: "IE", input, error: text, ...(cannotRetry(error) && {cannotRetry: true})};
	}

	class RunnerQueue {
		lanes = new Map();

		async run(runner, options, cancel, execute) {
			if (runner.kind === "local") return execute();
			const limit = runner.kind === "browser" || runner.kind === "judge" ? 1 : 2;
			const key = runner.kind === "browser" ? runner.id : runner.kind;
			const lane = this.lanes.get(key) ?? {running: 0, waiting: new Set()};
			this.lanes.set(key, lane);
			if (lane.running >= limit) {
				const ticket = Promise.withResolvers();
				const start = () => ticket.resolve(true);
				lane.waiting.add(start);
				const unsubscribe = options.onStop?.(() => {
					if (lane.waiting.delete(start)) ticket.resolve(false);
				});
				const acquired = await ticket.promise;
				unsubscribe?.();
				if (!acquired) return cancel;
			} else lane.running++;
			try {
				return options.cancelled?.() ? cancel : await execute();
			} finally {
				const next = lane.waiting.values().next().value;
				if (next) {
					lane.waiting.delete(next);
					next();
				} else if (--lane.running === 0) this.lanes.delete(key);
			}
		}
	}

	class SampleBatch {
		failures = new Map();
		stopped = Promise.withResolvers();
		listeners = new Set();
		cancelled = false;

		get isStopped() {
			return this.cancelled;
		}

		onStop(listener) {
			if (this.cancelled) listener();
			else this.listeners.add(listener);
			return () => this.listeners.delete(listener);
		}

		waitForRunner(loading) {
			return Promise.race([
				loading,
				this.stopped.promise.then(() => {
					return;
				}),
			]);
		}

		stop() {
			this.cancelled = true;
			for (const listener of this.listeners) listener();
			this.listeners.clear();
			this.stopped.resolve();
		}

		run(queue, runner, code, input, options, shareInternalError) {
			const cancel = {status: "CANCEL", input};
			const work = queue.run(runner, options, cancel, async () => {
				const failure = this.failures.get(runner.id);
				if (failure) return {...failure, input};
				let result;
				try {
					result = await runner.run(code, input, options);
				} catch (error) {
					result = failedRun(input, error);
				}
				if (
					(result.status === "CE" && !runner.guessesCompileError) ||
					(result.status === "IE" && (shareInternalError || result.cannotRetry))
				) {
					this.failures.set(runner.id, result);
				}
				return result;
			});
			return Promise.race([work, this.stopped.promise.then(() => cancel)]);
		}
	}

	// CpToolkit/src/application/execution/runner-catalog.ts
	var NO_COMPILER = "The server has no compiler for this language.";
	var ENVIRONMENT_SUFFIX = /\s*\[[^\]]*\]$/;

	function rankRunners(items, language, order) {
		return items
			.map((runner) => ({
				runner,
				rank: order.indexOf(runner.kind),
				distance: labelDistance(runner.label.replace(ENVIRONMENT_SUFFIX, ""), language.label),
			}))
			.toSorted(
				(a, b) =>
					a.rank - b.rank ||
					(a.runner.preference ?? 0) - (b.runner.preference ?? 0) ||
					a.distance - b.distance,
			)
			.map((item) => item.runner);
	}

	var failureKey = ({kind, id}) => (kind === "browser" ? id : kind);

	class RunnerCatalogService {
		queue = new RunnerQueue();
		providers;
		order;
		maxRetry;
		createEndpoint;
		defaults;
		failures;
		logger;

		constructor(
			providers,
			order,
			maxRetry,
			createEndpoint,
			defaults = () => order,
			failures = new RunnerFailures(),
			logger = new Logger(),
		) {
			this.providers = providers;
			this.order = order;
			this.maxRetry = maxRetry;
			this.createEndpoint = createEndpoint;
			this.defaults = defaults;
			this.failures = failures;
			this.logger = logger;
		}

		defaultOrder({family}) {
			return this.defaults(family);
		}

		async checkEndpoint(target, family) {
			if (target.api !== "local") return;
			return (await this.createEndpoint?.(target, {id: family, label: family, family}))?.label;
		}

		recover() {
			this.failures.clear();
		}

		automatic(candidates, priority, remaining = this.failureDelays()) {
			return priority
				.flatMap((target) => candidates.find((runner) => runner.kind === targetKey(target)) ?? [])
				.toSorted((a, b) => Number(remaining(a) > 0) - Number(remaining(b) > 0));
		}

		failureDelays() {
			const delays = this.failures.snapshot();
			return (runner) => delays.get(failureKey(runner)) ?? 0;
		}

		async candidates(language, priority = [], includeDeferred = true, manual) {
			const keys = priority.map(targetKey);
			const order = [...new Set([...keys, ...this.order])];
			const providers = this.providers();
			const skip = (error) => {
				this.logger.debug("Could not list the runners of a server", error);
				return [];
			};
			const candidates = (
				await Promise.all(
					providers
						.filter((provider) => !provider.deferred && !provider.background)
						.map((provider) => provider.runnersFor(language).catch(skip)),
				)
			).flat();
			const rank = (kind) => (keys.includes(kind) ? keys.indexOf(kind) : Infinity);
			const pending = [];
			const schedule = (kind, label, load, force, supports = (_source) => true) => {
				if (!force && candidates.some((item) => rank(item.kind) < rank(kind))) {
					if (!keys.includes(kind) && kind !== "local") return;
					const ranked = async () => rankRunners(await load(), language, order);
					const backgroundList = kind === "local" ? ranked().catch(skip) : undefined;
					let loading = backgroundList;
					const resolve = async () =>
						(
							await (loading ??= ranked().catch((error) => {
								loading = undefined;
								throw error;
							}))
						)[0];
					candidates.push({
						kind,
						id: kind,
						label,
						supports,
						resolve,
						...(backgroundList && {backgroundList}),
						run: async (source, input, options) => {
							const runner = await resolve();
							if (!runner) throw new AppError("environment", NO_COMPILER);
							return runner.run(source, input, options);
						},
					});
					return;
				}
				pending.push(
					load()
						.catch(skip)
						.then((items) => {
							candidates.push(...items);
						}),
				);
			};
			for (const provider of providers) {
				if (provider.background && provider.address !== null) {
					schedule(
						provider.background,
						language.label + (provider.address ? ` [${provider.address}]` : ""),
						() => provider.runnersFor(language),
						includeDeferred || !!manual?.startsWith("local:"),
					);
				}
			}
			for (const target of priority) {
				const create = this.createEndpoint;
				if (typeof target === "string" || !create) continue;
				const kind = targetKey(target);
				schedule(
					kind,
					language.label + " [" + target.url + "]",
					async () => {
						const runner = await create(target, language);
						return runner ? [runner] : [];
					},
					includeDeferred || manual === kind || target.api !== "local",
				);
			}
			await Promise.all(pending);
			for (const provider of providers) {
				if (!provider.deferred || (!includeDeferred && !keys.includes(provider.deferred))) continue;
				schedule(
					provider.deferred,
					language.label + " [Wandbox]",
					() => provider.runnersFor(language),
					includeDeferred,
					(source) => provider.compatible?.(language, source) !== false,
				);
			}
			await Promise.all(pending);
			return rankRunners(candidates, language, order);
		}

		async test(candidates, firstRunnerId, sourceCode, testCase, options, batch = new SampleBatch()) {
			const start = candidates.findIndex(({id}) => id === firstRunnerId);
			const untried = start < 0 ? [] : [...candidates.slice(start), ...candidates.slice(0, start)];
			const single = untried.length === 1 ? untried[0] : undefined;
			const attempts = single ? this.maxRetry : untried.length;
			const errors = [];
			let result = {status: "IE", input: testCase.input};
			for (let retry = 0; retry < attempts; retry++) {
				const runner = single ?? untried.shift();
				if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
				let label = runner.label;
				try {
					const loading = runner.resolve?.();
					const actual = loading ? await batch.waitForRunner(loading) : runner;
					if (batch.isStopped) return {status: "CANCEL", input: testCase.input};
					if (!actual) throw new AppError("environment", NO_COMPILER);
					if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
					label = actual.label;
					result = await batch.run(this.queue, actual, sourceCode, testCase.input, options, !single);
				} catch (error) {
					result = failedRun(testCase.input, error);
				}
				const missingAcl =
					result.status === "CE" &&
					aclSupport(runner.kind, runner.label) === "unsupported" &&
					usesAcl(sourceCode);
				result = {
					...result,
					runnerLabel: label,
					switched: runner.id !== firstRunnerId,
					...(missingAcl && {aclUnsupported: true}),
				};
				if (options.cancelled?.()) return {status: "CANCEL", input: testCase.input};
				if (result.status === "CANCEL") return result;
				if (result.status !== "IE") {
					this.failures.delete(failureKey(runner));
					return judgeResult(result, testCase.output, options);
				}
				this.failures.add(failureKey(runner));
				errors.push(`${runner.label}: ${result.error ?? "IE"}`);
				if (single && result.cannotRetry) break;
			}
			return !single && errors.length > 0
				? {
						...result,
						error: errors.join(`
`),
					}
				: result;
		}
	}

	// CpToolkit/src/application/shortcuts/shortcut-actions.ts
	class ShortcutActions {
		actions = new Map();
		keys = new Map();

		register(id, action) {
			this.actions.set(id, action);
			return () => {
				if (this.actions.get(id) === action) this.actions.delete(id);
			};
		}

		run(id) {
			return this.actions.get(id)?.() ?? false;
		}

		assign(id, key) {
			if (key === null) this.keys.delete(id);
			else this.keys.set(id, key);
		}

		keyOf(id) {
			return this.keys.get(id) ?? null;
		}
	}

	var SHORTCUT_ACTIONS = {
		testAndSubmit: "easy-test.testAndSubmit",
		testAll: "easy-test.testAll",
		toggleEasyTest: "easy-test.togglePanel",
		acByTime: "submission-shortcuts.byTime",
		acByLength: "submission-shortcuts.byLength",
		acByCreated: "submission-shortcuts.byCreated",
		acByMemory: "submission-shortcuts.byMemory",
		copyStatement: "statement-copy.copyAll",
	};

	// CpToolkit/src/application/source/paste-pipeline.ts
	function submitCanceled(translate) {
		return {title: translate("submissionHelper.submitChanged"), detail: translate("submissionHelper.submitAgain")};
	}

	class PastePipeline {
		steps = [];
		watching = false;
		editors;
		logger;
		generation = 0;
		pending = null;

		constructor(editors, logger = new Logger()) {
			this.editors = editors;
			this.logger = logger;
		}

		get busy() {
			return this.pending !== null;
		}

		settled() {
			return this.pending ?? Promise.resolve(true);
		}

		add(target, lookup, step) {
			this.steps.push(step);
			this.steps.sort((a, b) => a.order - b.order);
			if (this.watching) return;
			this.watching = true;
			this.editors.locate(target, lookup).then((editor) => {
				if (editor) editor.onPaste((pasted, inserted) => void this.start(editor, pasted, this.steps, inserted));
				else this.watching = false;
			});
		}

		apply(editor, step) {
			return this.start(editor, editor.getValue(), [step]);
		}

		start(editor, pasted, steps, inserted) {
			const generation = ++this.generation;
			steps = [...steps];
			const model = editor.identity?.();
			const keys = steps.map((step) => step.contextKey?.(editor));
			const run = async () => {
				if (inserted) await inserted;
				const original = editor.getValue();
				const originalLF = normalizeNewlines(original);
				const isCurrent = () =>
					generation === this.generation &&
					normalizeNewlines(editor.getValue()) === originalLF &&
					editor.identity?.() === model &&
					steps.every((step, index) => step.contextKey?.(editor) === keys[index]);
				const committed = [];
				let code = original;
				for (const step of steps) {
					if (!isCurrent()) return false;
					const next = await step.transform(code, {
						editor,
						pasted,
						original,
						isCurrent,
						onCommit: (action) => committed.push(action),
					});
					if (next !== code && step.applied) committed.push(() => step.applied?.(editor));
					code = next;
				}
				if (!isCurrent()) return false;
				if (code !== original) editor.setValue(normalizeNewlines(code));
				for (const action of committed) action();
				return true;
			};
			const pending = run()
				.catch((error) => {
					this.logger.log(errorLevel(error), "Could not process the code in the editor", error);
					return false;
				})
				.finally(() => {
					if (generation === this.generation) this.pending = null;
				});
			this.pending = pending;
			return pending;
		}
	}

	// CpToolkit/src/domain/rating/history.ts
	var RECENT_RANGE_PATTERN = /^(\d+)\s*(%?)$/;
	var MAX_PERCENT = 100;

	function parseRecentRange(text) {
		const [, digits, percent] = RECENT_RANGE_PATTERN.exec(text.normalize("NFKC").trim()) ?? [];
		const value = Number(digits);
		const unit = percent ? "percent" : "count";
		if (!Number.isSafeInteger(value) || value < 1 || (unit === "percent" && value > MAX_PERCENT)) return null;
		return {unit, value};
	}

	function recentCount({unit, value}, total) {
		const count = unit === "percent" ? Math.ceil((total * value) / MAX_PERCENT) : value;
		return Math.min(count, total);
	}

	function ratedPerformances(history) {
		return history.filter((entry) => entry.IsRated).map((entry) => Math.max(0, entry.Performance ?? 0));
	}

	// CpToolkit/src/domain/rating/scale.ts
	var UNRATED_TIER = {
		min: -1,
		color: "#000000",
		alpha: 0.1,
		className: "user-unrated",
	};

	function tierOf(scale, value) {
		return scale.tiers.findLast((tier) => value >= tier.min) ?? UNRATED_TIER;
	}

	function tierProgress(scale, value) {
		const step = scale.tiers[1]?.min ?? 400;
		const current = tierOf(scale, value);
		if (current.min < 0) return 0;
		const next = scale.tiers.find((tier) => tier.min > current.min)?.min ?? current.min + step;
		return (value - current.min) / (next - current.min);
	}

	// CpToolkit/src/adapters/page/globals.ts
	function pageGlobals() {
		return unsafeWindow;
	}

	// CpToolkit/src/adapters/atcoder/rating-graph.ts
	var MARGIN_X = 86400 * 30;
	var MARGIN_Y_LOW = 100;
	var MARGIN_Y_HIGH = 300;
	var OFFSET_X = 50;
	var OFFSET_Y = 5;
	var DEFAULT_WIDTH = 640;
	var HIGHEST_WIDTH = 115;
	var HIGHEST_HEIGHT = 20;
	var LABEL_FONT = "12px Lato";
	var START_YEAR = 2010;
	var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
	var YEAR_SECONDS = 86400 * 365;
	var STEP_SIZE = 400;
	var VERTEX_STROKE_WIDTH = 0.5;
	var PARTICLE_MIN = 3;
	var PARTICLE_MAX = 20;
	var PARTICLE_LIFE = 30;
	var READY_TIMEOUT_MS = 1e4;
	var READY_INTERVAL_MS = 50;
	var ORDINAL_SUFFIXES = ["th", "st", "nd", "rd"];
	var ratio = (value, low, high) => (value - low) / (high - low);

	function ordinal(value) {
		const tail = value % 100;
		return `${value}${ORDINAL_SUFFIXES[(tail - 20) % 10] ?? ORDINAL_SUFFIXES[tail] ?? ORDINAL_SUFFIXES[0]}`;
	}

	function signed(value) {
		return `${value === 0 ? "±" : value < 0 ? "-" : "+"}${Math.abs(value)}`;
	}

	function findDependencies() {
		const {createjs: cj, rating_history: history} = pageGlobals();
		const hasCanvases = document.getElementById("ratingGraph") && document.getElementById("ratingStatus");
		return cj && Array.isArray(history) && hasCanvases ? {cj, history} : null;
	}

	function replaceCanvas(id) {
		const canvas = document.getElementById(id);
		if (!(canvas instanceof HTMLCanvasElement)) return null;
		const clone = canvas.cloneNode(false);
		canvas.replaceWith(clone);
		return clone;
	}

	function scaleStage(stage, canvas) {
		const rect = canvas.getBoundingClientRect();
		const width = Math.round(rect.width || canvas.clientWidth || canvas.width || DEFAULT_WIDTH);
		const height = Math.round(rect.height || canvas.clientHeight || canvas.height);
		const pixelRatio = window.devicePixelRatio || 1;
		canvas.width = Math.round(width * pixelRatio);
		canvas.height = Math.round(height * pixelRatio);
		stage.scaleX = stage.scaleY = pixelRatio;
		Object.assign(canvas.style, {
			width: `${width}px`,
			height: `${height}px`,
			maxWidth: `${width}px`,
			maxHeight: `${height}px`,
		});
		return {width, height};
	}

	class CreateJsRatingGraph {
		prepared = null;

		async prepare(performances) {
			const deadline = Date.now() + READY_TIMEOUT_MS;
			let dependencies = findDependencies();
			while (!dependencies) {
				if (Date.now() > deadline) return false;
				await sleep(READY_INTERVAL_MS);
				dependencies = findDependencies();
			}
			const {cj, history} = dependencies;
			cj.Ticker.removeAllEventListeners("tick");
			const graphCanvas = replaceCanvas("ratingGraph");
			const statusCanvas = replaceCanvas("ratingStatus");
			if (!graphCanvas || !statusCanvas) return false;
			const stageGraph = new cj.Stage(graphCanvas);
			const stageStatus = new cj.Stage(statusCanvas);
			stageGraph.enableMouseOver();
			stageStatus.enableMouseOver();
			document.fonts?.addEventListener("loadingdone", () => {
				stageGraph.update();
				stageStatus.update();
			});
			this.prepared = {cj, history, performances, graphCanvas, statusCanvas, stageGraph, stageStatus};
			return history.length > 0;
		}

		draw({showPerformance, recent}) {
			if (!this.prepared) return;
			const {cj, graphCanvas, statusCanvas, stageGraph, stageStatus} = this.prepared;
			const total = this.prepared.history.length;
			const shown = recent ? recentCount(recent, total) : total;
			const history = this.prepared.history.slice(-shown);
			const performances = this.prepared.performances.slice(-shown);
			const count = history.length;
			if (count === 0) return;
			stageGraph.removeAllChildren();
			stageStatus.removeAllChildren();
			const graphSize = scaleStage(stageGraph, graphCanvas);
			const statusSize = scaleStage(stageStatus, statusCanvas);
			const panelWidth = graphSize.width - OFFSET_X - 10;
			const panelHeight = graphSize.height - OFFSET_Y - 30;
			const statusWidth = statusSize.width - OFFSET_X - 10;
			const statusHeight = statusSize.height - OFFSET_Y - 5;
			const times = history.map((entry) => entry.EndTime);
			const xMin = Math.min(...times) - MARGIN_X;
			const xMax = Math.max(...times) + MARGIN_X;
			const shownValues = [...history.map((entry) => entry.NewRating), ...(showPerformance ? performances : [])];
			const yMin = Math.min(1500, Math.max(0, Math.min(...shownValues) - MARGIN_Y_LOW));
			const yMax = Math.max(...shownValues) + MARGIN_Y_HIGH;
			const pointX = (time) => OFFSET_X + panelWidth * ratio(time, xMin, xMax);
			const pointY = (value) => OFFSET_Y + (panelHeight - panelHeight * ratio(value, yMin, yMax));
			const newShape = (parent) => {
				const shape = new cj.Shape();
				parent.addChild(shape);
				return shape;
			};
			const newText = (parent, x, y, font) => {
				const text = new cj.Text("", font, "#000");
				Object.assign(text, {x, y, textAlign: "center", textBaseline: "middle"});
				parent.addChild(text);
				return text;
			};
			const drawBackground = () => {
				const panel = newShape(stageGraph);
				Object.assign(panel, {x: OFFSET_X, y: OFFSET_Y, alpha: 0.3});
				const border = newShape(stageGraph);
				Object.assign(border, {x: OFFSET_X, y: OFFSET_Y});
				const addLabel = (text, x, y, align) => {
					const label = new cj.Text(text, LABEL_FONT, "#000");
					Object.assign(label, {x, y, ...align});
					stageGraph.addChild(label);
				};
				let top = 0;
				for (const tier of ratingScale.tiers.toReversed()) {
					const bottom = panelHeight - panelHeight * ratio(tier.min, yMin, yMax);
					if (bottom > 0 && top < panelHeight) {
						top = Math.max(top, 0);
						panel.graphics
							.beginFill(tier.color)
							.rect(0, top, panelWidth, Math.min(bottom, panelHeight) - top);
					}
					top = bottom;
				}
				for (let value = 0; value <= yMax; value += STEP_SIZE) {
					if (value < yMin) continue;
					const y = panelHeight - panelHeight * ratio(value, yMin, yMax);
					addLabel(String(value), OFFSET_X - 10, OFFSET_Y + y, {textAlign: "right", textBaseline: "middle"});
					border.graphics.beginStroke(value === 2000 ? "#000" : "#FFF").setStrokeStyle(0.5);
					border.graphics.moveTo(0, y).lineTo(panelWidth, y);
				}
				border.graphics.beginStroke("#FFF").setStrokeStyle(0.5);
				let monthStep = 6;
				for (let years = 3; years >= 1; years--) {
					if (xMax - xMin <= YEAR_SECONDS * years + MARGIN_X * 2) monthStep = years;
				}
				const axisLabel = {textAlign: "center", textBaseline: "top"};
				for (let year = START_YEAR, isFirst = true; year < 3000; year++) {
					let finished = false;
					for (let month = 0; month < 12; month += monthStep) {
						const paddedMonth = String(month + 1).padStart(2, "0");
						const unix = Date.parse(`${year}-${paddedMonth}-01T00:00:00`) / 1000;
						if (xMin < unix && unix < xMax) {
							const x = panelWidth * ratio(unix, xMin, xMax);
							addLabel(MONTH_NAMES[month] ?? "", OFFSET_X + x, OFFSET_Y + panelHeight + 2, axisLabel);
							if (month === 0 || isFirst) {
								addLabel(String(year), OFFSET_X + x, OFFSET_Y + panelHeight + 15, axisLabel);
								isFirst = false;
							}
							border.graphics.mt(x, 0).lt(x, panelHeight);
						}
						if (unix > xMax) {
							finished = true;
							break;
						}
					}
					if (finished) break;
				}
				border.graphics.s("#888").ss(1.5).rr(0, 0, panelWidth, panelHeight, 2);
			};
			const middle = OFFSET_Y + statusHeight / 2;
			const border = newShape(stageStatus);
			const ratingText = newText(stageStatus, OFFSET_X + 75, middle, "48px 'Squada One'");
			const performanceText = newText(stageStatus, OFFSET_X + 75, middle + 25, "16px 'Squada One'");
			const placeText = newText(stageStatus, OFFSET_X + 160, OFFSET_Y + statusHeight / 2.7, "16px Lato");
			const diffText = newText(stageStatus, OFFSET_X + 160, OFFSET_Y + statusHeight / 1.5, "11px Lato");
			const dateText = newText(stageStatus, OFFSET_X + 200, OFFSET_Y + statusHeight / 4, "14px Lato");
			const contestText = newText(stageStatus, OFFSET_X + 200, OFFSET_Y + statusHeight / 1.6, "20px Lato");
			const contestWidth = statusWidth - 200 - 10;
			let standingsUrl = "";
			diffText.color = "#888";
			dateText.textAlign = contestText.textAlign = "left";
			contestText.maxWidth = contestWidth;
			const contestHitArea = new cj.Shape();
			contestHitArea.graphics.f("#000").r(0, -12, contestWidth, 24);
			contestText.hitArea = contestHitArea;
			contestText.cursor = "pointer";
			contestText.addEventListener("click", () => {
				location.href = standingsUrl;
			});
			const particles = Array.from({length: PARTICLE_MAX}, () => {
				const text = newText(stageStatus, 0, 0, "64px Lato");
				text.visible = false;
				return {text, vx: 0, vy: 0, rotationSpeed: 0, life: 0};
			});
			const burstParticles = (rating, color, alpha) => {
				const progress = tierProgress(ratingScale, rating);
				const active = Math.floor(progress ** 2 * (PARTICLE_MAX - PARTICLE_MIN) + PARTICLE_MIN);
				particles.forEach((particle, index) => {
					const isActive = index < active;
					particle.text.visible = isActive;
					particle.life = isActive ? PARTICLE_LIFE : 0;
					if (!isActive) return;
					const angle = Math.random() * Math.PI * 2;
					const speed = Math.random() * 4 + 4;
					particle.vx = Math.cos(angle) * speed;
					particle.vy = Math.sin(angle) * speed;
					particle.rotationSpeed = Math.random() * 20 + 10;
					Object.assign(particle.text, {
						x: ratingText.x,
						y: ratingText.y,
						color,
						text: rating >= ratingScale.crownMin ? "★" : "@",
						alpha,
					});
				});
				cj.Ticker.addEventListener("tick", onTick);
			};
			const updateStatus = (index, withParticles) => {
				const entry = history[index];
				if (!entry) return;
				const {color, alpha} = tierOf(ratingScale, entry.NewRating);
				border.graphics.c().s(color).ss(1).rr(OFFSET_X, OFFSET_Y, statusWidth, statusHeight, 2);
				ratingText.text = entry.NewRating;
				ratingText.color = color;
				performanceText.text = showPerformance ? `perf: ${performances[index] ?? "-"}` : "";
				placeText.text = ordinal(entry.Place);
				diffText.text = signed(entry.NewRating - entry.OldRating);
				dateText.text = new Date(entry.EndTime * 1000).toLocaleDateString();
				contestText.text = entry.ContestName;
				standingsUrl = entry.StandingsUrl;
				if (withParticles) burstParticles(entry.NewRating, color, alpha);
				stageGraph.update();
			};
			const drawSeries = (values, style) => {
				const {lineColor, highestLabel, radius, highestVertex} = style;
				const container = new cj.Container();
				stageGraph.addChild(container);
				container.shadow = new cj.Shadow("rgba(0,0,0,0.3)", 1, 2, 3);
				const line = newShape(container);
				const highestShape = newShape(container);
				const highestIndex = values.indexOf(Math.max(...values));
				const emphasizeOnHover = (target, vertex, index) => {
					target.addEventListener("mouseover", () => {
						vertex.scaleX = vertex.scaleY = 1.2;
						stageGraph.update();
						updateStatus(index, true);
					});
					target.addEventListener("mouseout", () => {
						vertex.scaleX = vertex.scaleY = 1;
						stageGraph.update();
					});
				};
				const vertices = values.map((value, index) => {
					const isHighest = index === highestIndex;
					const vertex = newShape(container);
					vertex.graphics.beginStroke(isHighest ? "#000" : "#FFF");
					vertex.graphics.setStrokeStyle((isHighest && highestVertex?.strokeWidth) || VERTEX_STROKE_WIDTH);
					vertex.graphics.beginFill(tierOf(ratingScale, value).color);
					vertex.graphics.dc(0, 0, (isHighest && highestVertex?.radius) || radius);
					vertex.x = pointX(history[index]?.EndTime ?? 0);
					vertex.y = pointY(value);
					const hitArea = new cj.Shape();
					hitArea.graphics.f("#000").dc(1.5, 1.5, 6);
					vertex.hitArea = hitArea;
					emphasizeOnHover(vertex, vertex, index);
					return vertex;
				});
				const highest = vertices[highestIndex];
				const first = vertices[0];
				if (!highest || !first) return;
				const x = highest.x + ((xMin + xMax) / 2 < (history[highestIndex]?.EndTime ?? 0) ? -80 : 80);
				const y = highest.y - 16;
				highestShape.graphics.s("#FFF").mt(highest.x, highest.y).lt(x, y);
				const [boxX, boxY] = [x - HIGHEST_WIDTH / 2, y - HIGHEST_HEIGHT / 2];
				highestShape.graphics.s("#888").f("#FFF").rr(boxX, boxY, HIGHEST_WIDTH, HIGHEST_HEIGHT, 2);
				newText(stageGraph, x, y, LABEL_FONT).text = `${highestLabel}: ${values[highestIndex]}`;
				emphasizeOnHover(highestShape, highest, highestIndex);
				line.graphics.s("#AAA").ss(2).mt(first.x, first.y);
				for (const vertex of vertices) line.graphics.lt(vertex.x, vertex.y);
				line.graphics.s(lineColor).ss(0.5).mt(first.x, first.y);
				for (const vertex of vertices) line.graphics.lt(vertex.x, vertex.y);
			};
			const onTick = () => {
				for (const particle of particles) {
					const {text} = particle;
					if (particle.life <= 0) {
						text.visible = false;
						continue;
					}
					text.x += particle.vx;
					particle.vx *= 0.9;
					text.y += particle.vy;
					particle.vy *= 0.9;
					particle.life--;
					text.scaleX = text.scaleY = particle.life / PARTICLE_LIFE;
					text.rotation += particle.rotationSpeed;
				}
				stageStatus.update();
				if (particles.every(({text}) => !text.visible)) cj.Ticker.removeAllEventListeners("tick");
			};
			drawBackground();
			drawSeries(
				history.map((entry) => entry.NewRating),
				{
					lineColor: "#000",
					highestLabel: "Highest(Rate)",
					radius: 3.5,
				},
			);
			if (showPerformance && performances.length > 0) {
				drawSeries(performances, {
					lineColor: "#F00",
					highestLabel: "Highest(Perf)",
					radius: 2.8,
					highestVertex: {radius: 2.5, strokeWidth: 1},
				});
			}
			updateStatus(count - 1, false);
			stageGraph.update();
			stageStatus.update();
			cj.Ticker.removeAllEventListeners("tick");
			cj.Ticker.setFPS(60);
		}
	}

	// CpToolkit/src/adapters/page/dom-changes.ts
	var listeners = new Set();
	var observer = null;
	var frame = null;

	function notify() {
		frame = null;
		for (const listener of [...listeners]) {
			if (!listeners.has(listener)) continue;
			try {
				listener();
			} catch (error) {
				queueMicrotask(() => {
					throw error;
				});
			}
		}
	}

	function stopObserving() {
		observer?.disconnect();
		observer = null;
		if (frame !== null) cancelAnimationFrame(frame);
		frame = null;
	}

	function watchDomChanges(listener, signal) {
		if (signal?.aborted) return () => {
		};
		const wrapped = () => listener();
		listeners.add(wrapped);
		if (!observer) {
			observer = new MutationObserver(() => {
				frame ??= requestAnimationFrame(notify);
			});
			observer.observe(document.body, {childList: true, subtree: true});
		}
		const stop = () => {
			signal?.removeEventListener("abort", stop);
			listeners.delete(wrapped);
			if (listeners.size === 0) stopObserving();
		};
		signal?.addEventListener("abort", stop, {once: true});
		return stop;
	}

	// CpToolkit/src/adapters/judges/single-page-site.ts
	function nextPre(element) {
		let next = element.nextElementSibling;
		while (next && next.tagName !== "PRE" && !/^H\d$/.test(next.tagName)) next = next.nextElementSibling;
		return next?.tagName === "PRE" ? next : null;
	}

	function headingText(heading) {
		return [...heading.childNodes]
			.filter((node) => node.nodeName !== "BUTTON")
			.map((node) => node.textContent)
			.join("")
			.trim();
	}

	function samplesAfter(inputHeadings, outputOf) {
		const samples = [];
		for (const heading of inputHeadings) {
			const input = nextPre(heading);
			const output = input && outputOf(input);
			if (!input || !output) return [];
			samples.push({
				title: `Sample ${samples.length + 1}`,
				input: input.textContent ?? "",
				output: output.textContent ?? "",
				anchors: [heading],
			});
		}
		return samples;
	}

	class SinglePageSite {
		buttonsInHeading = true;

		taskUri() {
			return location.href;
		}

		language() {
			const selected = this.selectedLanguage();
			return selected && {...selected, family: resolveFamily(languageCatalog, selected.label)};
		}

		languages() {
			const language = this.language();
			return language ? [language] : [];
		}

		selectLanguage(_id) {
		}

		onLanguageChange(listener) {
			document.addEventListener(
				"click",
				(event) => {
					if (event.target instanceof Element && event.target.closest(this.languageOption))
						setTimeout(listener);
				},
				true,
			);
		}

		onSourceChange(listener) {
			for (const type of ["input", "keyup", "paste", "cut"]) {
				document.addEventListener(
					type,
					(event) => {
						if (event.target instanceof Element && event.target.closest(this.editorElement)) listener();
					},
					true,
				);
			}
		}

		onViewChange(listener) {
			let current = [];
			const check = () => {
				const next = this.viewElements();
				if (next.length === current.length && next.every((value, index) => value === current[index])) return;
				current = next;
				listener();
			};
			watchDomChanges(check);
			check();
		}
	}

	// CpToolkit/src/adapters/judges/aoj.ts
	var SAMPLE_API_URL = "https://judgedat.u-aizu.ac.jp/testcases/samples/";
	var PROBLEM_ID_PATTERN = /\/(\d{4}|[A-Z]+\d*_\d+_[A-Z])\/?$/;
	var EDITOR_TOP = "#editorTop:has(.el-select)";
	var EDITOR = `${EDITOR_TOP} ~ #editor`;
	var FOOTER = `${EDITOR_TOP} ~ .editorFooter`;
	var LANGUAGE_INPUT = "#editorTop .el-select input";
	var LANGUAGE_LABELS = {JAVA: "Java", Python: "Python 2"};

	function sampleHeadings() {
		return [...document.querySelectorAll(".problemBody h2, .problemBody h3")].filter((heading) => {
			const text = headingText(heading);
			return /sample|example|例|サンプル/i.test(text) && /input|入力/i.test(text) && !/output|出力/i.test(text);
		});
	}

	function outputHeadingAfter(input) {
		let next = input.nextElementSibling;
		while (next && !/^H\d$/.test(next.tagName)) next = next.nextElementSibling;
		return next && /output|出力/i.test(headingText(next)) ? next : null;
	}

	function outputAfter(input) {
		const heading = outputHeadingAfter(input);
		return heading && nextPre(heading);
	}

	function aojSampleBlocks() {
		return sampleHeadings().flatMap((heading) => {
			const input = nextPre(heading);
			if (!input) return [];
			const outputHeading = outputHeadingAfter(input);
			const output = outputHeading && nextPre(outputHeading);
			const blocks = [{heading, block: input, part: "input"}];
			if (outputHeading && output) blocks.push({heading: outputHeading, block: output, part: "output"});
			return blocks;
		});
	}

	function aojProblemName() {
		return document.querySelector(".problemBody h1")?.textContent?.trim() ?? "";
	}

	function aojSubmitButton() {
		const buttons = [...document.querySelectorAll(`${FOOTER} .submitBtn`)];
		return buttons.find((button) => button.textContent?.trim() === "Submit") ?? null;
	}

	class AojSite extends SinglePageSite {
		id = "aoj";
		languageOption = ".el-select-dropdown__item";
		editorElement = EDITOR;
		http;
		cache = new Map();

		constructor(http) {
			super();
			this.http = http;
		}

		get mounts() {
			const footer = document.querySelector(FOOTER);
			return {
				testButtons: footer,
				results: footer?.parentElement ?? null,
			};
		}

		get editor() {
			const element = pageGlobals().document?.querySelector(EDITOR);
			return element ? (pageGlobals().ace?.edit(element) ?? null) : null;
		}

		onLanguageChange(listener) {
			let previous = this.selectedLanguage()?.id;
			const check = () => {
				const current = this.selectedLanguage()?.id;
				if (current === previous) return;
				previous = current;
				if (current) listener();
			};
			super.onLanguageChange(check);
			watchDomChanges(check);
		}

		sourceCode() {
			return this.editor?.getValue() ?? "";
		}

		setSourceCode(code) {
			this.editor?.getSession().setValue(code);
		}

		submit() {
			aojSubmitButton()?.click();
		}

		async samples() {
			const problemId = PROBLEM_ID_PATTERN.exec(location.pathname)?.[1];
			if (!problemId) return [];
			const samples = await this.fetchSamples(problemId).catch(() => []);
			const headings = sampleHeadings();
			if (samples.length === 0) return samplesAfter(headings, outputAfter);
			return samples.map((sample, index) => {
				const heading = headings.length === samples.length ? headings[index] : undefined;
				return {
					title: `Sample ${index + 1}`,
					input: sample.in,
					output: sample.out,
					anchors: heading ? [heading] : [],
				};
			});
		}

		selectedLanguage() {
			const value = document.querySelector(LANGUAGE_INPUT)?.value;
			return value ? {id: value, label: LANGUAGE_LABELS[value] ?? value} : null;
		}

		viewElements() {
			const footer = document.querySelector(FOOTER);
			return footer ? [location.pathname, footer, ...sampleHeadings()] : [];
		}

		fetchSamples(problemId) {
			let samples = this.cache.get(problemId);
			if (!samples) {
				samples = this.http.send({url: `${SAMPLE_API_URL}${problemId}`}).then(({status, text}) => {
					const list = safeJsonParse(text, null);
					if (status !== 200 || !Array.isArray(list))
						throw new Error(`Samples are not available: ${problemId}`);
					return list.toSorted((a, b) => a.serial - b.serial);
				});
				this.cache.set(problemId, samples);
				samples.catch(() => this.cache.delete(problemId));
			}
			return samples;
		}
	}

	// CpToolkit/src/adapters/page/pre-text.ts
	function preText(node, render = () => null) {
		if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
		if (node.nodeType !== Node.ELEMENT_NODE) return "";
		const element = node;
		const rendered = render(element);
		if (rendered !== null) return rendered;
		if (element.tagName === "BR")
			return `
`;
		const lines = element.tagName === "OL" && element.classList.contains("linenums");
		const parts = [...(lines ? element.children : element.childNodes)].map((child) => preText(child, render));
		return lines
			? `${parts.join(`
`)}
`
			: parts.join("");
	}

	// CpToolkit/src/adapters/judges/languages.ts
	function toLanguage({value, text}) {
		const label = text.trim();
		return {id: value, label, family: resolveFamily(languageCatalog, label)};
	}

	function languagesOf(select) {
		return [...(select?.options ?? [])].filter(({value}) => value !== "").map(toLanguage);
	}

	function selectedLanguageOf(select) {
		const option = select?.selectedOptions[0];
		return option?.value ? toLanguage(option) : null;
	}

	// CpToolkit/src/adapters/judges/site-base.ts
	class JudgeSiteBase {
		bridge;

		constructor(bridge) {
			this.bridge = bridge;
		}

		taskUri() {
			return location.href;
		}

		languages() {
			return languagesOf(this.languageSelect);
		}

		language() {
			return selectedLanguageOf(this.languageSelect);
		}

		selectLanguage(id) {
			const select = this.languageSelect;
			if (!select) return;
			select.value = id;
			this.bridge.triggerChange(select);
		}

		onLanguageChange(listener) {
			if (this.languageSelect) this.bridge.onChange(this.languageSelect, listener);
		}

		onSourceChange(_listener) {
		}
	}

	// CpToolkit/src/adapters/judges/atcoder.ts
	function sample(index, input, output, anchor) {
		return {title: `Sample ${index + 1}`, input: preText(input), output: preText(output), anchors: [anchor]};
	}

	function parseSamplesIn(root) {
		const samples = [];
		const nodes = [...root.querySelectorAll("h1,h2,h3,h4,h5,h6,pre")];
		let input;
		for (const [index, node] of nodes.entries()) {
			if (node.tagName === "PRE") continue;
			const title = node.cloneNode(true);
			for (const control of title.querySelectorAll("button,.btn-copy,.cp-title-control")) control.remove();
			const heading = atCoderSampleHeading(title.textContent ?? "");
			if (!heading) continue;
			const pre = nodes[index + 1];
			if (pre?.tagName !== "PRE") return null;
			if (heading.input) {
				if (input) return null;
				input = {
					pre,
					anchor: node.closest(".part, .section")?.querySelector(".btn-copy") ?? node,
					number: heading.number,
				};
			} else {
				if (!input || input.number !== heading.number) return null;
				samples.push(sample(samples.length, input.pre, pre, input.anchor));
				input = undefined;
			}
		}
		if (input) return null;
		if (samples.length) return samples;
		if (root.querySelector(".part") && !root.querySelector(".io-style")) return samples;
		for (const {selector, container, insideIoStyle} of atcoderSampleSelectors) {
			const elements = [...root.querySelectorAll(selector)].filter((element) => {
				if (insideIoStyle) return element.childElementCount === 0;
				return !element.closest(".io-style") && !element.querySelector("var");
			});
			if (elements.length === 0) continue;
			if (elements.length % 2 !== 0) return null;
			for (let i = 0; i < elements.length; i += 2) {
				const pre = elements[i];
				const parent = pre.closest(container) ?? pre.parentElement;
				samples.push(
					sample(
						samples.length,
						pre,
						elements[i + 1],
						parent?.querySelector(".btn-copy") ?? parent?.querySelector("h1,h2,h3,h4,h5,h6") ?? pre,
					),
				);
			}
			break;
		}
		return samples;
	}

	function parseSamples(page) {
		const statement = page.getElementById("task-statement");
		if (!statement) return [];
		const languages = [...statement.querySelectorAll(".lang > .lang-ja, .lang > .lang-en")];
		const translations = [];
		for (const root of languages.length ? languages : [statement]) {
			const samples = parseSamplesIn(root);
			if (!samples) return [];
			translations.push(samples);
		}
		const [first = [], ...others] = translations.sort((a, b) => b.length - a.length);
		return first.map((sample, index) => ({
			...sample,
			anchors: [
				...sample.anchors,
				...others.flatMap((samples) => {
					const other = samples[index];
					return other?.input === sample.input && other.output === sample.output ? other.anchors : [];
				}),
			],
		}));
	}

	class AtCoderSite extends JudgeSiteBase {
		id = "atcoder";
		samplesByTask = new Map();
		site;

		constructor(bridge, site) {
			super(bridge);
			this.site = site;
		}

		get mounts() {
			return {
				testButtons: document.querySelector("#submit")?.parentElement ?? null,
				results: document.querySelector(".form-code-submit"),
			};
		}

		get languageSelect() {
			return document.querySelector("#select-lang select.current");
		}

		get taskSelect() {
			return document.querySelector("#select-task");
		}

		taskUri() {
			const task = this.taskSelect?.value;
			if (!task) return `${location.origin}${location.pathname}`;
			return `${location.origin}/contests/${pageGlobals().contestScreenName}/tasks/${task}`;
		}

		onLanguageChange(listener) {
			for (const select of document.querySelectorAll("#select-lang select"))
				this.bridge.onChange(select, listener);
		}

		onSourceChange(listener) {
			const element = document.querySelector("#editor");
			const ace = pageGlobals().ace;
			if (ace && element) ace.edit(element).getSession().on("change", listener);
		}

		sourceCode() {
			const page = pageGlobals();
			const element = document.querySelector("#editor");
			if (!page.ace || !element) return page.getSourceCode?.() ?? "";
			const isPlainText = document.querySelector(".btn-toggle-editor")?.classList.contains("active");
			if (isPlainText) return document.querySelector("#plain-textarea")?.value ?? "";
			return page.ace.edit(element).getValue();
		}

		setSourceCode(code) {
			const element = document.querySelector("#editor");
			if (element) pageGlobals().ace?.edit(element).setValue(code, -1);
			const textarea = document.querySelector("#plain-textarea");
			if (textarea) textarea.value = code;
		}

		submit() {
			document.querySelector("#submit")?.click();
		}

		samples() {
			const taskUri = this.taskUri();
			const cached = this.samplesByTask.get(taskUri);
			if (cached) return cached;
			const isTaskPage = /^\/contests\/[^/]+\/tasks\//.test(location.pathname);
			const samples = isTaskPage ? Promise.resolve(parseSamples(document)) : this.fetchSamples(taskUri);
			this.samplesByTask.set(taskUri, samples);
			const forget = () => this.samplesByTask.delete(taskUri);
			samples.then((result) => {
				if (!result.length) forget();
			}, forget);
			return samples;
		}

		async fetchSamples(taskUri) {
			const response = await this.site.send({url: taskUri});
			if (response.status !== 200) throw new Error(`Failed to fetch ${taskUri}: ${response.status}`);
			const samples = parseSamples(new DOMParser().parseFromString(response.text, "text/html"));
			return samples.map((sample) => ({...sample, anchors: []}));
		}
	}

	// CpToolkit/src/adapters/judges/codeforces.ts
	var CODEFORCES_LANGUAGE_SELECT = "select[name='programTypeId']";

	function readSampleBlock(pre) {
		const lines = pre.querySelectorAll(".test-example-line");
		if (lines.length > 0)
			return [...lines].map((line) => line.textContent ?? "").join(`
`);
		return [...pre.childNodes]
			.map((node) => {
				const isLineBreak = node instanceof HTMLElement && (node.tagName === "DIV" || node.tagName === "BR");
				return (
					(node.textContent ?? "") +
					(isLineBreak
						? `
`
						: "")
				);
			})
			.join("");
	}

	function codeforcesSampleBlocks() {
		return [...document.querySelectorAll(".sample-test :is(.input, .output)")].flatMap((section) => {
			const heading = section.querySelector(".title");
			const block = section.querySelector("pre");
			if (!heading?.querySelector(".input-output-copier") || !block) return [];
			const part = section.classList.contains("input") ? "input" : "output";
			return [{heading, block, part, read: () => readSampleBlock(block), newlineAtEnd: true}];
		});
	}

	function readCodeforcesSamples(root = document, mobile = false) {
		const pre = mobile ? "pre.content" : "pre";
		const samples = [];
		for (const block of root.querySelectorAll(".sample-test")) {
			const inputs = block.querySelectorAll(".input");
			const outputs = block.querySelectorAll(".output");
			if (!inputs.length || inputs.length !== outputs.length) return [];
			for (const [index, section] of inputs.entries()) {
				const input = section.querySelector(pre);
				const output = outputs[index]?.querySelector(pre);
				if (!input || !output) return [];
				const anchor = mobile
					? (section.querySelector(".title") ?? block)
					: section.querySelector(".title .input-output-copier");
				samples.push({
					title: `Sample ${samples.length + 1}`,
					input: mobile ? (input.textContent ?? "") : readSampleBlock(input),
					output: mobile ? (output.textContent ?? "") : readSampleBlock(output),
					anchors: anchor ? [anchor] : [],
				});
			}
		}
		return samples;
	}

	class CodeforcesSite extends JudgeSiteBase {
		id = "codeforces";
		buttons = document.createElement("span");
		textarea = document.createElement("textarea");

		constructor(bridge) {
			super(bridge);
			this.textarea.dataset.cpEasyTestSource = "";
			Object.assign(this.textarea.style, {
				fontFamily: "monospace",
				width: "100%",
				minHeight: "5em",
				boxSizing: "border-box",
			});
			Object.assign(this.buttons.style, {
				display: "flex",
				flexWrap: "wrap",
				justifyContent: "center",
				paddingTop: "4px",
			});
			document.querySelector(".submitForm")?.append(this.buttons);
			if (!this.fastSubmitEditor) document.getElementById("pageContent")?.append(this.textarea);
			const input = this.fileInput;
			if (input) {
				this.textarea.addEventListener("input", () => this.attachFile(this.textarea.value, input));
				input.addEventListener("change", () => {
					const file = input.files?.[0];
					this.textarea.value = "";
					if (file)
						file.text()
							.then((text) => {
								if (input.files?.[0] === file) this.textarea.value = text;
							})
							.catch(() => {
								return;
							});
				});
			}
		}

		get mounts() {
			return {testButtons: this.buttons, results: document.getElementById("pageContent")};
		}

		get languageSelect() {
			return document.querySelector(CODEFORCES_LANGUAGE_SELECT);
		}

		get fileInput() {
			return document.querySelector('.submitForm input[name="sourceFile"]');
		}

		get fastSubmitEditor() {
			const element = document.getElementById("editor");
			return element ? pageGlobals().ace?.edit(element) : undefined;
		}

		labelSourceInput(label) {
			this.textarea.placeholder = label;
			this.textarea.setAttribute("aria-label", label);
		}

		sourceCode() {
			return this.fastSubmitEditor?.getValue() ?? this.textarea.value;
		}

		setSourceCode(code) {
			this.textarea.value = code;
			this.fastSubmitEditor?.setValue(code);
			const input = this.fileInput;
			if (input) this.attachFile(code, input);
		}

		submit() {
			this.setSourceCode(this.sourceCode());
			document.querySelector(".submitForm .submit")?.click();
		}

		async samples() {
			return readCodeforcesSamples();
		}

		attachFile(code, input) {
			const files = new DataTransfer();
			if (code) files.items.add(new File([code], "prog.txt", {type: "text/plain"}));
			input.files = files.files;
		}
	}

	class CodeforcesMobileSite extends JudgeSiteBase {
		id = "codeforces";
		main;
		form;

		constructor(bridge, main, form) {
			super(bridge);
			this.main = main;
			this.form = form;
		}

		get mounts() {
			return {testButtons: this.main, results: this.main};
		}

		get languageSelect() {
			return this.form.elements.namedItem("programTypeId");
		}

		get source() {
			return this.form.elements.namedItem("source");
		}

		static async create(bridge) {
			const main = document.querySelector("main");
			const url = /\/contest\/(\d+)\/problem\/([^/]+)/.exec(location.pathname);
			if (!main || !url) return null;
			const frame = document.createElement("iframe");
			frame.src = `/contest/${url[1]}/submit`;
			frame.style.display = "none";
			const loaded = await new Promise((resolve) => {
				const timer = setTimeout(() => resolve(false), 1e4);
				frame.addEventListener(
					"load",
					() => {
						clearTimeout(timer);
						resolve(true);
					},
					{once: true},
				);
				frame.addEventListener(
					"error",
					() => {
						clearTimeout(timer);
						resolve(false);
					},
					{once: true},
				);
				document.body.append(frame);
			});
			const form = loaded && frame.contentDocument?.querySelector("._SubmitPage_submitForm");
			if (!form) {
				frame.remove();
				return null;
			}
			const problem = form.elements.namedItem("problemIndex");
			if (problem) {
				problem.value = url[2] ?? "";
				problem.readOnly = true;
			}
			main.append(form);
			return new CodeforcesMobileSite(bridge, main, form);
		}

		sourceCode() {
			return this.source?.value ?? "";
		}

		setSourceCode(code) {
			if (this.source) this.source.value = code;
		}

		submit() {
			this.form.requestSubmit();
		}

		async samples() {
			return readCodeforcesSamples(document, true);
		}
	}

	// CpToolkit/src/adapters/judges/library-checker.ts
	function submitForm() {
		return document.querySelector("form .monaco-editor")?.closest("form") ?? null;
	}

	function submitButton() {
		return submitForm()?.querySelector('button[type="submit"]') ?? null;
	}

	function sampleHeadings2() {
		return [...document.querySelectorAll("h3")].filter((heading) => /^#\d+$/.test(headingText(heading)));
	}

	function libraryCheckerSampleBlocks() {
		return sampleHeadings2().flatMap((heading) => {
			const input = nextPre(heading);
			if (!input) return [];
			const output = nextPre(input);
			const blocks = [{heading, block: input, part: "input"}];
			if (output) blocks.push({heading, block: output, part: "output"});
			return blocks;
		});
	}

	class LibraryCheckerSite extends SinglePageSite {
		id = "libraryChecker";
		languageOption = '[role="option"]';
		editorElement = ".monaco-editor";

		get mounts() {
			return {
				testButtons: submitButton()?.parentElement ?? null,
				results: submitForm()?.parentElement ?? null,
			};
		}

		get editor() {
			const editors = pageGlobals().monaco?.editor.getEditors() ?? [];
			return (
				editors.find(
					(editor) =>
						editor.getModel() &&
						!editor.getRawOptions?.().readOnly &&
						editor.getDomNode?.()?.closest("form"),
				) ?? null
			);
		}

		sourceCode() {
			return this.editor?.getModel()?.getValue() ?? "";
		}

		setSourceCode(code) {
			this.editor?.getModel()?.setValue(code);
		}

		submit() {
			submitButton()?.click();
		}

		async samples() {
			return samplesAfter(sampleHeadings2(), nextPre);
		}

		selectedLanguage() {
			const selected = submitForm()?.querySelector('[role="combobox"]');
			const id = selected?.parentElement?.querySelector("input")?.value;
			const label = selected?.textContent?.trim();
			return id && label ? {id, label} : null;
		}

		viewElements() {
			const button = submitButton();
			return button ? [location.pathname, button, ...sampleHeadings2()] : [];
		}
	}

	// CpToolkit/src/adapters/page/problem-heading.ts
	function headingText2(selector) {
		const heading = document.querySelector(selector);
		if (!heading) return "";
		return [...heading.childNodes]
			.filter((node) => node.nodeType === Node.TEXT_NODE)
			.map((node) => node.textContent ?? "")
			.join("")
			.trim();
	}

	function problemHeading(headingSelector, taskSelector) {
		const control = taskSelector ? document.querySelector(taskSelector) : null;
		if (control instanceof HTMLSelectElement)
			return control.value ? (control.selectedOptions[0]?.textContent ?? "") : "";
		return headingSelector ? headingText2(headingSelector) : "";
	}

	// CpToolkit/src/adapters/judges/yukicoder.ts
	var EDITOR_CONTENT = ".cm-source-editor .cm-content";

	function yukicoderSampleBlocks() {
		return [...document.querySelectorAll(".sample")].flatMap((sample) => {
			const heading = sample.querySelector(":scope > h5");
			const block = sample.querySelector("pre");
			return heading && block ? [{heading, block, part: "input", newlineAtEnd: true}] : [];
		});
	}

	class YukicoderSite extends JudgeSiteBase {
		id = "yukicoder";
		buttonsInHeading = true;

		constructor(bridge) {
			super(bridge);
		}

		get mounts() {
			return {
				testButtons: document.querySelector("#submit_form"),
				results: document.querySelector("#content"),
			};
		}

		get languageSelect() {
			return document.querySelector("#lang");
		}

		get textarea() {
			return document.querySelector("#source");
		}

		get editor() {
			const content = pageGlobals().document?.querySelector(EDITOR_CONTENT);
			return content?.cmTile?.view ?? null;
		}

		taskUri() {
			const number = /^No\.(\d+)/.exec(headingText2("#content h3"))?.[1];
			if (!number || !/^\/problems\/(?:no\/)?\d+\/?$/.test(location.pathname)) return location.href;
			return `${location.origin}/problems/no/${number}`;
		}

		onSourceChange(listener) {
			const watch = () => {
				const content = document.querySelector(EDITOR_CONTENT);
				if (!content) return false;
				new MutationObserver(listener).observe(content, {childList: true, subtree: true, characterData: true});
				return true;
			};
			const host = document.querySelector("#rich_source")?.parentElement;
			if (watch() || !host) return;
			const waiting = new MutationObserver(() => {
				if (watch()) waiting.disconnect();
			});
			waiting.observe(host, {childList: true, subtree: true});
		}

		sourceCode() {
			const textarea = this.textarea;
			if (textarea && textarea.offsetParent !== null) return textarea.value;
			return this.editor?.state.doc.toString() ?? "";
		}

		setSourceCode(code) {
			if (this.textarea) this.textarea.value = code;
			const editor = this.editor;
			editor?.dispatch({changes: {from: 0, to: editor.state.doc.length, insert: code}});
		}

		submit() {
			document.querySelector('#submit_form input[type="submit"]')?.click();
		}

		async samples() {
			const samples = [];
			for (const sample of document.querySelectorAll(".sample")) {
				const [input, output] = sample.querySelectorAll("pre");
				if (!input || !output) return [];
				samples.push({
					title: `Sample ${samples.length + 1}`,
					input: input.textContent ?? "",
					output: output.textContent ?? "",
					anchors: [sample.querySelector(":scope > h5") ?? sample],
				});
			}
			return samples;
		}
	}

	// CpToolkit/src/adapters/judges/index.ts
	var CODEFORCES_MOBILE_HOST = /^m[1-3]\.codeforces\.com$/;

	async function createJudgeSite(judgeId, bridge, site, http) {
		switch (judgeId) {
			case "aoj":
				return new AojSite(http);
			case "libraryChecker":
				return new LibraryCheckerSite();
			case "atcoder":
				return new AtCoderSite(bridge, site);
			case "yukicoder":
				return new YukicoderSite(bridge);
			case "codeforces":
				if (CODEFORCES_MOBILE_HOST.test(location.host)) return CodeforcesMobileSite.create(bridge);
				return new CodeforcesSite(bridge);
			default:
				return null;
		}
	}

	async function readPageSamples(judgeId, judgeSite) {
		if (judgeId === "codeforces") {
			return readCodeforcesSamples(document, CODEFORCES_MOBILE_HOST.test(location.host));
		}
		const site = await judgeSite();
		return site ? await site.samples() : [];
	}

	var SAMPLE_BLOCKS = {
		aoj: aojSampleBlocks,
		libraryChecker: libraryCheckerSampleBlocks,
		yukicoder: yukicoderSampleBlocks,
		codeforces: codeforcesSampleBlocks,
	};

	function watchSampleBlocks(judgeId, listener) {
		const read = judgeId === undefined ? undefined : SAMPLE_BLOCKS[judgeId];
		if (!read) return () => {
		};
		const stop = watchDomChanges(() => listener(read()));
		listener(read());
		return stop;
	}

	// CpToolkit/src/adapters/judges/language-pickers.ts
	function nativeSelect(selector) {
		const watched = new WeakSet();
		let notify = () => {
		};
		return {
			find(bridge) {
				const select = document.querySelector(selector);
				if (!select) return null;
				if (!watched.has(select)) {
					watched.add(select);
					bridge.onChange(select, () => notify());
				}
				return {
					anchor: select,
					languages: () => languagesOf(select),
					selectedId: () => select.value || null,
					select(id) {
						select.value = id;
						bridge.triggerChange(select);
						notify();
					},
				};
			},
			listen(report) {
				notify = report;
				return () => {
					notify = () => {
					};
				};
			},
		};
	}

	function onOptionClick(option) {
		return (report) => {
			const listener = (event) => {
				if (event.target instanceof Element && event.target.closest(option)) setTimeout(report);
			};
			document.addEventListener("click", listener, true);
			return () => document.removeEventListener("click", listener, true);
		};
	}

	var aoj = {
		find() {
			const element = pageGlobals().document?.querySelector("#editorTop .el-select");
			const vue = element?.__vue__;
			const header = element?.closest(".editorHaeder");
			if (!element || !vue || !header) return null;
			return {
				anchor: header,
				inside: true,
				languages: () => vue.options.map(({value, currentLabel}) => ({id: value, label: currentLabel})),
				selectedId() {
					const shown = element.querySelector("input")?.value;
					return vue.options.find(({currentLabel}) => currentLabel === shown)?.value ?? null;
				},
				select(id) {
					const option = vue.options.find(({value}) => value === id);
					if (option) vue.handleOptionSelect(option, true);
				},
			};
		},
		listen: onOptionClick(".el-select-dropdown__item"),
	};

	function reactSelectProps(element) {
		const key = Object.keys(element).find((name) => name.startsWith("__reactFiber"));
		for (let fiber = key ? element[key] : null; fiber; fiber = fiber.return) {
			const props = fiber.memoizedProps;
			if (props?.onChange && props.children) return props;
		}
		return null;
	}

	var libraryChecker = {
		find() {
			const combobox = pageGlobals().document?.querySelector('form [role="combobox"]');
			const control = combobox?.closest(".MuiFormControl-root");
			if (!combobox || !control) return null;
			const items = [reactSelectProps(combobox)?.children].flat(2);
			return {
				anchor: control,
				languages: () =>
					items.flatMap((item) => {
						const {value, children} = item?.props ?? {};
						return typeof value === "string" && value && typeof children === "string"
							? [{id: value, label: children}]
							: [];
					}),
				selectedId: () => combobox.parentElement?.querySelector("input")?.value || null,
				select(id) {
					reactSelectProps(combobox)?.onChange?.({target: {value: id}}, null);
				},
			};
		},
		listen: onOptionClick('[role="option"]'),
	};
	var FINDERS = {
		aoj: () => aoj,
		libraryChecker: () => libraryChecker,
		codeforces: () => nativeSelect(CODEFORCES_LANGUAGE_SELECT),
		yukicoder: () => nativeSelect("#lang"),
	};

	function watchLanguagePicker(judgeId, bridge, listener) {
		const finder = judgeId === undefined ? undefined : FINDERS[judgeId]?.();
		if (!finder) return () => {
		};
		const report = () => {
			const picker = finder.find(bridge);
			if (picker) listener(picker);
		};
		const stopListening = finder.listen?.(report);
		const stopWatching = watchDomChanges(report);
		report();
		return () => {
			stopListening?.();
			stopWatching();
		};
	}

	// CpToolkit/src/adapters/notices/observe.ts
	var HIDDEN_ATTRIBUTE = "data-cp-replaced-notice";
	var TAKEN_ATTRIBUTE = "data-cp-taken-notice";
	var DETAIL_TIMEOUT_MS = 8000;

	function withFallback(detail, summary) {
		return {
			summary,
			detail: new Promise((resolve) => {
				const timer = setTimeout(() => resolve(summary), DETAIL_TIMEOUT_MS);
				detail
					.catch(() => null)
					.then((result) => {
						clearTimeout(timer);
						resolve(result ?? summary);
					});
			}),
		};
	}

	function watchNotices(selector, read, found, replaces) {
		const style = document.createElement("style");
		style.textContent = `[${HIDDEN_ATTRIBUTE}] { display: none !important; }`;
		document.head.append(style);
		const seen = new WeakSet();
		const take = (notice) => {
			if (seen.has(notice)) return;
			seen.add(notice);
			if (notice.hasAttribute(TAKEN_ATTRIBUTE)) return;
			const result = read(notice);
			if (!result) return;
			notice.setAttribute(TAKEN_ATTRIBUTE, "");
			if (replaces()) notice.setAttribute(HIDDEN_ATTRIBUTE, "");
			found(result);
		};
		const scan = (root) => {
			if (root.matches(selector)) take(root);
			root.querySelectorAll(selector).forEach(take);
		};
		const observer = new MutationObserver((records) => {
			for (const {addedNodes} of records) {
				for (const node of addedNodes) if (node instanceof Element) scan(node);
			}
		});
		observer.observe(document.body, {childList: true, subtree: true});
		scan(document.body);
		return () => {
			observer.disconnect();
			style.remove();
		};
	}

	// CpToolkit/src/adapters/notices/codeforces.ts
	var NOTICE_TEXTS = [
		[/^(?:accepted|perfect result|happy new year|pretests passed)/i, "AC"],
		[/^(?:partial|\d+ points?\b)/i, "PT"],
		[/^wrong answer/i, "WA"],
		[/^time limit exceeded/i, "TLE"],
		[/^memory limit exceeded/i, "MLE"],
		[/^runtime error/i, "RE"],
		[/^compilation error/i, "CE"],
		[/^idleness limit exceeded/i, "ILE"],
		[/^presentation error/i, "PE"],
		[/^hacked/i, "HACK"],
		[/^skipped/i, "SKIP"],
		[/^rejected/i, "REJ"],
		[/^security violated/i, "SV"],
	];
	var VERDICTS = {
		OK: "AC",
		WRONG_ANSWER: "WA",
		TIME_LIMIT_EXCEEDED: "TLE",
		MEMORY_LIMIT_EXCEEDED: "MLE",
		RUNTIME_ERROR: "RE",
		COMPILATION_ERROR: "CE",
		IDLENESS_LIMIT_EXCEEDED: "ILE",
		PRESENTATION_ERROR: "PE",
		PARTIAL: "PT",
		CHALLENGED: "HACK",
		SKIPPED: "SKIP",
		REJECTED: "REJ",
		SECURITY_VIOLATED: "SV",
	};
	var PENDING_VERDICTS = new Set(["TESTING", "SUBMITTED"]);
	var RETRY_DELAYS_MS = [0, 1500, 3000];
	var RECENT_ROWS = 5;

	function currentHandle() {
		const href = document.querySelector('.lang-chooser a[href^="/profile/"]')?.getAttribute("href");
		return href ? href.slice("/profile/".length) : null;
	}

	function noteOf(notice) {
		const test = /on (pre)?test (\d+)/i.exec(notice);
		if (test) return `${test[1] ? "pretest" : "test"} ${test[2]}`;
		if (/^pretests passed/i.test(notice)) return "pretests";
		return /\d+ points?/i.exec(notice)?.[0] ?? "";
	}

	function textOf(row, selector) {
		return row.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
	}

	function findRow(page, verdict, note, used) {
		const notePattern = note ? new RegExp(`\\b${note}\\b`, "i") : null;
		for (const row of [...page.querySelectorAll("tr[data-submission-id]")].slice(0, RECENT_ROWS)) {
			const wrapper = row.querySelector(".submissionVerdictWrapper");
			const code = wrapper?.getAttribute("submissionverdict");
			if (!code || PENDING_VERDICTS.has(code)) return null;
			if (used.has(row.getAttribute("data-submission-id") ?? "") || (VERDICTS[code] ?? code) !== verdict)
				continue;
			if (!notePattern || notePattern.test(wrapper?.textContent ?? "")) return row;
		}
		return null;
	}

	class CodeforcesNoticeSource {
		http;
		retryDelays;
		used = new Set();

		constructor(http, retryDelays = RETRY_DELAYS_MS) {
			this.http = http;
			this.retryDelays = retryDelays;
		}

		watch(found, replaces) {
			return watchNotices(
				".jGrowl-notification",
				(notice) => {
					const text = notice.querySelector(".message")?.textContent?.trim() ?? "";
					const verdict = NOTICE_TEXTS.find(([pattern]) => pattern.test(text))?.[1];
					if (!verdict) return null;
					const handle = currentHandle();
					const fallback = {
						verdict,
						title: text,
						metrics: [],
						url: `${location.origin}/submissions/${handle ?? ""}`,
					};
					return withFallback(
						handle ? this.read(handle, verdict, noteOf(text)) : Promise.resolve(null),
						fallback,
					);
				},
				found,
				replaces,
			);
		}

		async read(handle, verdict, note) {
			const url = `${location.origin}/submissions/${encodeURIComponent(handle)}`;
			for (const delay of this.retryDelays) {
				if (delay > 0) await sleep(delay);
				const response = await this.http.send({url});
				if (response.status !== 200) continue;
				const row = findRow(
					new DOMParser().parseFromString(response.text, "text/html"),
					verdict,
					note,
					this.used,
				);
				if (!row) continue;
				this.used.add(row.getAttribute("data-submission-id") ?? "");
				const link = row.querySelector(".id-cell a")?.getAttribute("href");
				return {
					verdict,
					title: textOf(row, "td[data-problemid]"),
					metrics: [note, textOf(row, ".time-consumed-cell"), textOf(row, ".memory-consumed-cell")].filter(
						Boolean,
					),
					url: link ? new URL(link, location.origin).href : url,
				};
			}
			return null;
		}
	}

	// CpToolkit/src/adapters/notices/yukicoder.ts
	var SUBMISSION_LINK = 'a[href^="/submissions/"]';

	function cellOf(page, label) {
		for (const row of page.querySelectorAll("#content table tr")) {
			if (row.cells[0]?.textContent?.trim() === label) return row.cells[1]?.textContent?.trim() ?? "";
		}
		return "";
	}

	class YukicoderNoticeSource {
		http;

		constructor(http) {
			this.http = http;
		}

		watch(found, replaces) {
			return watchNotices(
				".noty_bar",
				(notice) => {
					const body = notice.querySelector(".noty_body");
					const href = body?.querySelector(SUBMISSION_LINK)?.getAttribute("href");
					if (!body || !href) return null;
					const [name = "", ...rest] = [...body.childNodes]
						.filter((node) => node.nodeName !== "BR")
						.map((node) => node.textContent?.trim() ?? "");
					const verdict = rest.at(-1);
					if (!verdict) return null;
					const url = new URL(href, location.origin).href;
					return withFallback(this.read(url, verdict), {verdict, title: name, metrics: [], url});
				},
				found,
				replaces,
			);
		}

		async read(url, verdict) {
			const response = await this.http.send({url});
			if (response.status !== 200) return null;
			const page = new DOMParser().parseFromString(response.text, "text/html");
			const title = cellOf(page, "問題");
			if (!title) return null;
			const time = cellOf(page, "実行時間").split("/")[0]?.trim() ?? "";
			return {
				verdict,
				title,
				metrics: [time, cellOf(page, "実行使用メモリ")].filter((value) => value && value !== "-"),
				url,
			};
		}
	}

	// CpToolkit/src/adapters/notices/index.ts
	function createSiteNoticeSource(judgeId, site) {
		switch (judgeId) {
			case "codeforces":
				return new CodeforcesNoticeSource(site);
			case "yukicoder":
				return new YukicoderNoticeSource(site);
			default:
				return null;
		}
	}

	// CpToolkit/src/adapters/page/live-editor.ts
	function liveEditor(current, events) {
		return {
			getValue: () => current()?.getValue() ?? "",
			setValue: (value) => current()?.setValue(value),
			isJava: () => current()?.isJava() ?? false,
			languageFamily: () => current()?.languageFamily?.() ?? null,
			commentFamily: () => current()?.commentFamily?.() ?? null,
			identity: () => current()?.identity?.() ?? null,
			isReadOnly: () => current()?.isReadOnly() ?? true,
			setWritable: () => current()?.setWritable(),
			foldTopLevel: () => current()?.foldTopLevel(),
			foldAtCursor: () => current()?.foldAtCursor?.() ?? false,
			unfoldAtCursor: () => current()?.unfoldAtCursor?.() ?? false,
			...events,
		};
	}

	function followingEditor(current, signal) {
		if (!current()) return null;
		const follow = (attach) => {
			const attached = new WeakSet();
			const check = () => {
				const editor = current();
				if (!editor || attached.has(editor.source)) return;
				attached.add(editor.source);
				attach(editor);
			};
			check();
			watchDomChanges(check, signal);
		};
		return liveEditor(current, {
			onLanguageChange: (listener) => follow((editor) => editor.onLanguageChange?.(listener)),
			onChange: (listener) => follow((editor) => editor.onChange(listener)),
			onPaste: (listener) => follow((editor) => editor.onPaste(listener)),
		});
	}

	// CpToolkit/src/adapters/page/code-editors.ts
	var EDITOR_FAMILIES = {
		python: "python3",
		csharp: "csharp",
		sh: "bash",
		shell: "bash",
		golang: "go",
		kotlin: "kotlin",
		java: "java",
		cpp: "cpp",
		c: "c",
		javascript: "javascript",
		typescript: "typescript",
		rust: "rust",
		ruby: "ruby",
		php: "php",
		swift: "swift",
		scala: "scala",
		haskell: "haskell",
		ocaml: "ocaml",
	};
	var DEFAULT_TIMEOUT_MS = 30000;
	var MIN_PASTED_LENGTH = 30;

	class AceCodeEditor {
		editor;

		constructor(editor) {
			this.editor = editor;
		}

		get source() {
			return this.editor;
		}

		getValue() {
			return this.editor.getValue();
		}

		setValue(value) {
			this.editor.getSession().setValue(value);
		}

		isJava() {
			return this.languageFamily() === "java";
		}

		languageFamily() {
			const mode = this.editor.getSession().getMode().$id?.split("/").at(-1) ?? "";
			return EDITOR_FAMILIES[mode] ?? null;
		}

		commentFamily() {
			return this.editor.getSession().getMode().$id === "ace/mode/c_cpp" ? "cpp" : this.languageFamily();
		}

		identity() {
			return this.editor.getSession();
		}

		onLanguageChange(listener) {
			this.editor.getSession().on("changeMode", listener);
		}

		isReadOnly() {
			return this.editor.getReadOnly();
		}

		setWritable() {
			this.editor.setReadOnly(false);
		}

		onPaste(listener) {
			this.editor.on("paste", ({text}) => listener(text, sleep(0)));
		}

		onChange(listener) {
			this.editor.getSession().on("change", listener);
		}

		foldTopLevel() {
			const session = this.editor.getSession();
			const rows = session.getLength();
			for (let row = 0; row < rows; row++) {
				if (session.getFoldWidget(row) !== "start") continue;
				const range = session.getFoldWidgetRange(row);
				if (!range || range.end.row <= row) continue;
				try {
					session.addFold("...", range);
				} catch {
				}
				row = range.end.row;
			}
		}

		foldAtCursor() {
			const session = this.editor.getSession();
			const row = this.editor.getCursorPosition().row;
			const folded = new Set(session.getAllFolds().map((fold) => fold.start.row));
			for (let start = row; start >= 0; start--) {
				if (folded.has(start) || session.getFoldWidget(start) !== "start") continue;
				const range = session.getFoldWidgetRange(start);
				if (!range || range.end.row < row) continue;
				try {
					session.addFold("...", range);
					break;
				} catch {
				}
			}
			return true;
		}

		unfoldAtCursor() {
			const session = this.editor.getSession();
			const row = this.editor.getCursorPosition().row;
			const folds = session.getAllFolds().filter((fold) => fold.start.row <= row && row <= fold.end.row);
			const innermost = folds.reduce(
				(inner, fold) => (!inner || fold.start.row > inner.start.row ? fold : inner),
				null,
			);
			if (innermost) session.expandFold(innermost);
			return true;
		}
	}

	class MonacoCodeEditor {
		editor;

		constructor(editor) {
			this.editor = editor;
		}

		get source() {
			return this.editor;
		}

		get model() {
			const model = this.editor.getModel();
			if (!model) throw new Error("Monaco model is not available.");
			return model;
		}

		getValue() {
			return this.model.getValue();
		}

		setValue(value) {
			this.model.setValue(value);
		}

		isJava() {
			return this.model.getLanguageId() === "java";
		}

		languageFamily() {
			return EDITOR_FAMILIES[this.model.getLanguageId()] ?? null;
		}

		isReadOnly() {
			return this.editor.getRawOptions?.().readOnly ?? false;
		}

		identity() {
			return this.editor.getModel();
		}

		onLanguageChange(listener) {
			this.editor.onDidChangeModelLanguage?.(listener);
		}

		setWritable() {
		}

		onPaste(listener) {
			try {
				this.editor.onDidPaste(({range}) => listener(this.model.getValueInRange(range)));
			} catch {
				this.model.onDidChangeContent(({isFlush, changes}) => {
					const text = changes[0]?.text ?? "";
					if (!isFlush && changes.length === 1 && text.length >= MIN_PASTED_LENGTH) listener(text);
				});
			}
		}

		onChange(listener) {
			this.model.onDidChangeContent(listener);
		}

		foldTopLevel() {
			this.runAction("editor.foldLevel1");
		}

		foldAtCursor() {
			return this.runAction("editor.fold");
		}

		unfoldAtCursor() {
			return this.runAction("editor.unfold");
		}

		runAction(id) {
			const action = this.editor.getAction(id);
			if (!action) return false;
			action.run().catch(() => {
				return;
			});
			return true;
		}
	}

	function richEditor(target) {
		const page = pageGlobals();
		if (target.editor === "monaco") {
			const writable = (page.monaco?.editor.getEditors() ?? []).filter(
				(editor) => editor.getModel() && !editor.getRawOptions?.().readOnly,
			);
			const editor =
				writable.find((candidate) => candidate.getDomNode?.()?.closest("form")) ??
				(writable.length === 1 ? writable[0] : null);
			return editor?.getModel() ? new MonacoCodeEditor(editor) : null;
		}
		const element = target.editorElements
			.map((selector) => document.querySelector(selector))
			.find((found) => found);
		if (target.editor === "codemirror") {
			const content = page.document?.querySelector(target.editorElements.join(","));
			const view = content?.cmTile?.view;
			return view ? new NativeSourceEditor(content, view) : null;
		}
		if (!page.ace || !element) return null;
		try {
			return new AceCodeEditor(page.ace.edit(element));
		} catch {
			return null;
		}
	}

	class NativeSourceEditor {
		element;
		view;

		constructor(element, view) {
			this.element = element;
			this.view = view;
		}

		get source() {
			return this.view ?? this.element;
		}

		getValue() {
			return this.view?.state.doc.toString() ?? this.element.value;
		}

		setValue(value) {
			if (this.view) this.view.dispatch({changes: {from: 0, to: this.view.state.doc.length, insert: value}});
			else {
				this.element.value = value;
				this.element.dispatchEvent(new Event("input", {bubbles: true}));
			}
		}

		isJava() {
			return false;
		}

		identity() {
			return this.view ?? this.element;
		}

		isReadOnly() {
			return this.element instanceof HTMLTextAreaElement && (this.element.readOnly || this.element.disabled);
		}

		setWritable() {
			if (this.element instanceof HTMLTextAreaElement) this.element.readOnly = false;
		}

		foldTopLevel() {
		}

		onChange(listener) {
			this.element.addEventListener("input", listener);
		}

		onPaste(listener) {
			this.element.addEventListener("paste", (event) => {
				if (event instanceof ClipboardEvent && event.clipboardData)
					listener(event.clipboardData.getData("text/plain"), sleep(0));
			});
		}
	}

	function findEditor(target, signal) {
		if (target.replacesEditor) return followingEditor(() => richEditor(target), signal);
		if (!target.textarea) return richEditor(target);
		const textareaSelector = target.textarea;
		const selector = [...target.editorElements, textareaSelector].join(",");
		const current = () => {
			const plain = document.querySelector(textareaSelector);
			if (
				plain &&
				(plain === document.activeElement ||
					plain.offsetParent !== null ||
					document.querySelector(".btn-toggle-editor.active"))
			)
				return new NativeSourceEditor(plain);
			return richEditor(target) ?? (plain && new NativeSourceEditor(plain));
		};
		if (!current()) return null;
		return liveEditor(current, {
			onLanguageChange: (listener) => richEditor(target)?.onLanguageChange?.(listener),
			onChange: (listener) => current()?.onChange(listener),
			onPaste(listener) {
				document.addEventListener(
					"paste",
					(event) => {
						if (event.target instanceof Element && event.target.closest(selector) && event.clipboardData) {
							listener(event.clipboardData.getData("text/plain"), sleep(0));
						}
					},
					true,
				);
			},
		});
	}

	class PageCodeEditorLocator {
		judgeId;
		lookups = new Map();
		disposal = new AbortController();

		constructor(judgeId) {
			this.judgeId = judgeId;
		}

		locate(target, {timeoutMs = DEFAULT_TIMEOUT_MS, delayMs = 0} = {}) {
			if (this.judgeId === "atcoder" && pageGlobals().userScreenName === "") return Promise.resolve(null);
			const key = JSON.stringify([target, timeoutMs, delayMs]);
			const shared = this.lookups.get(key);
			if (shared) return shared;
			const pending = this.search(target, timeoutMs, delayMs);
			this.lookups.set(key, pending);
			pending.then((editor) => {
				if (!editor) this.lookups.delete(key);
			});
			return pending;
		}

		dispose() {
			this.disposal.abort();
		}

		async search(target, timeoutMs, delayMs) {
			if (delayMs > 0) await sleep(delayMs);
			const {signal} = this.disposal;
			const find = () => (signal.aborted ? null : findEditor(target, signal));
			const editor = find();
			if (editor || signal.aborted) return editor;
			const {promise, resolve} = Promise.withResolvers();
			const stop = watchDomChanges(() => {
				const found = find();
				if (found) resolve(found);
			}, signal);
			const abort = () => resolve(null);
			signal.addEventListener("abort", abort, {once: true});
			const timer = target.replacesEditor ? undefined : setTimeout(() => resolve(find()), timeoutMs);
			const found = await promise;
			stop();
			signal.removeEventListener("abort", abort);
			clearTimeout(timer);
			return found;
		}
	}

	// CpToolkit/src/adapters/page/contest-tasks.ts
	function parseAtCoderTaskPage(source) {
		const page = typeof source === "string" ? new DOMParser().parseFromString(source, "text/html") : source;
		return [...page.querySelectorAll("#contest-nav-tabs + .col-sm-12 tbody tr")].flatMap((row) => {
			const [labelCell, nameCell] = row.querySelectorAll("td");
			const link = labelCell?.querySelector("a");
			const url = link?.getAttribute("href");
			if (!link || !url) return [];
			return [{url, label: link.textContent ?? "", name: nameCell?.textContent?.trim() ?? ""}];
		});
	}

	function parseCodeforcesContestPage(html) {
		const page = new DOMParser().parseFromString(html, "text/html");
		return [...page.querySelectorAll("table.problems tr")].flatMap((row) => {
			const link = row.querySelector("td.id a");
			const url = link?.getAttribute("href");
			if (!link || !url) return [];
			const name = row.querySelectorAll("td")[1]?.querySelector("a")?.textContent?.trim() ?? "";
			return [{url, label: link.textContent?.trim() ?? "", name}];
		});
	}

	// CpToolkit/src/adapters/page/element-script-loader.ts
	function waitForLoad(element, url) {
		return new Promise((resolve, reject) => {
			element.addEventListener("load", () => resolve(), {once: true});
			element.addEventListener("error", () => reject(new Error(`Failed to load ${url}`)), {once: true});
			document.head.append(element);
		});
	}

	class ElementScriptLoader {
		loadScript({url, integrity}) {
			const script = Object.assign(document.createElement("script"), {
				src: url,
				integrity,
				crossOrigin: "anonymous",
			});
			return waitForLoad(script, url);
		}

		loadStylesheet({url, integrity}) {
			const link = Object.assign(document.createElement("link"), {
				rel: "stylesheet",
				href: url,
				integrity,
				crossOrigin: "anonymous",
			});
			return waitForLoad(link, url);
		}
	}

	// CpToolkit/src/adapters/page/locale.ts
	function detectLocale() {
		const meta = document.querySelector('meta[http-equiv="Content-Language"]');
		return (meta?.content || navigator.language).startsWith("ja") ? "ja" : "en";
	}

	// CpToolkit/src/adapters/page/page-bridge.ts
	var MATH_OPTIONS = {
		delimiters: [
			{left: "$$", right: "$$", display: true},
			{left: "$", right: "$", display: false},
			{left: "\\(", right: "\\)", display: false},
			{left: "\\[", right: "\\]", display: true},
		],
		ignoredTags: ["script", "noscript", "style", "textarea", "code", "option"],
		ignoredClasses: ["prettyprint", "source-code-for-copy"],
		throwOnError: false,
	};

	function toElement(target) {
		if (target instanceof Element) return target;
		throw new TypeError("A page element is required.");
	}

	class UnsafeWindowPageBridge {
		onChange(element, listener) {
			const jQuery = pageGlobals().jQuery;
			if (jQuery) jQuery(element).on("change", listener);
			else toElement(element).addEventListener("change", listener);
		}

		triggerChange(element) {
			const target = toElement(element);
			target.dispatchEvent(new Event("input", {bubbles: true}));
			target.dispatchEvent(new Event("change", {bubbles: true}));
			pageGlobals().jQuery?.(element).trigger("change");
		}

		renderMath(target) {
			pageGlobals().renderMathInElement?.(toElement(target), MATH_OPTIONS);
		}

		highlightCode() {
			pageGlobals().PR?.prettyPrint();
		}

		contestPeriod() {
			const {startTime, endTime} = pageGlobals();
			return startTime && endTime ? {startMs: startTime.valueOf(), endMs: endTime.valueOf()} : null;
		}

		serverNow() {
			return pageGlobals().getServerTime?.().valueOf() ?? Date.now();
		}

		isLoggedIn() {
			return Boolean(pageGlobals().userScreenName);
		}
	}

	// CpToolkit/src/adapters/page/same-origin-http-client.ts
	class SameOriginHttpClient {
		async send({url, method = "GET", headers, body, timeoutMs}) {
			if (new URL(url, location.href).origin !== location.origin) throw new Error(`Cross-origin request: ${url}`);
			const signal = timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined;
			try {
				const response = await fetch(url, {
					method,
					credentials: "include",
					...(signal && {signal}),
					...(headers && {headers: {...headers}}),
					...(body !== undefined && {body}),
				});
				return {status: response.status, text: await response.text()};
			} catch (error) {
				if (signal?.aborted) throw timeoutFailure(`Request timed out: ${url}`, error);
				throw new AppError("external", `Request failed: ${url} (${errorMessage(error)})`, {cause: error});
			}
		}
	}

	// CpToolkit/src/adapters/page/submission-form.ts
	function findSubmitButton({submitButtons, labeledSubmit}) {
		for (const selector of submitButtons) {
			const button = document.querySelector(selector);
			if (button) return button;
		}
		if (!labeledSubmit) return null;
		const candidates = [...document.querySelectorAll(labeledSubmit.selector)];
		for (const label of labeledSubmit.labels) {
			const button = candidates.find((candidate) => {
				const text = candidate instanceof HTMLInputElement ? candidate.value : candidate.textContent;
				return text?.trim().toLowerCase().includes(label);
			});
			if (button) return button;
		}
		return null;
	}

	function codeforcesTaskUri(selected) {
		if (/\/problem\/(?:\d+\/)?[a-z]\d*\/?$/i.test(location.pathname)) return location.href.split("#")[0];
		const code = /^(\d+)([a-z]\d*)$/i.exec(selected);
		if (code) return `${location.origin}/problemset/problem/${code[1]}/${code[2].toUpperCase()}`;
		if (!/^[a-z]\d*$/i.test(selected)) return null;
		const contest = /^(.*\/(?:contest|gym)\/\d+)\/submit\/?$/.exec(location.pathname);
		return contest ? `${location.origin}${contest[1]}/problem/${selected}` : null;
	}

	async function createSubmissionForm(target, {judgeId, bridge, judgeSite}) {
		const site = judgeId === "atcoder" || judgeId === "yukicoder" ? await judgeSite() : null;
		const codeforcesLanguage = () => {
			return judgeId === "codeforces" ? document.querySelector(CODEFORCES_LANGUAGE_SELECT) : null;
		};
		const taskControl = () => (target.taskSelect ? document.querySelector(target.taskSelect) : null);
		const task = () => {
			if (site) return site.taskUri();
			const selected = taskControl()?.value;
			if (!selected) return location.href;
			return (
				(judgeId === "codeforces" ? codeforcesTaskUri(selected) : null) ??
				`${location.href.split("#")[0]}#${encodeURIComponent(selected)}`
			);
		};
		const language = (editor) => {
			if (site) return site.language();
			const select = codeforcesLanguage();
			if (select) return selectedLanguageOf(select);
			const family = editor.languageFamily?.() ?? (editor.isJava() ? "java" : null);
			return family ? {id: family, label: family, family} : null;
		};
		let changes = 0;
		const listeners = new Set();
		const observed = new WeakSet();
		const changed = () => {
			changes++;
			for (const listener of listeners) listener();
		};
		window.addEventListener("popstate", changed);
		window.addEventListener("hashchange", changed);
		site?.onLanguageChange(changed);
		if (target.replacesEditor) (await judgeSite())?.onViewChange?.(changed);
		for (const element of [
			codeforcesLanguage(),
			...(target.taskSelect ? document.querySelectorAll(target.taskSelect) : []),
		]) {
			if (element) bridge.onChange(element, changed);
		}
		let holding = false;
		return {
			task,
			title: () => problemHeading(target.problemTitle, target.taskSelect),
			language,
			contextKey(editor) {
				const selected = language(editor);
				return JSON.stringify([changes, task(), selected?.id, selected?.family]);
			},
			observe(editor, listener) {
				if (listener) listeners.add(listener);
				if (!site && !codeforcesLanguage() && !observed.has(editor)) {
					observed.add(editor);
					editor.onLanguageChange?.(changed);
				}
			},
			submitButton: () => findSubmitButton(target),
			holdSubmitWhile(work, onCanceled) {
				if (holding) return;
				holding = true;
				let waiting = false;
				const defer = (event, resume) => {
					event.preventDefault();
					event.stopImmediatePropagation();
					if (waiting) return;
					waiting = true;
					work.settled().then((success) => {
						waiting = false;
						if (success) resume();
						else onCanceled();
					});
				};
				document.addEventListener(
					"click",
					(event) => {
						if (!work.busy || !(event.target instanceof Element)) return;
						const button = findSubmitButton(target);
						if (button?.contains(event.target))
							defer(event, () => {
								if (button.isConnected) button.click();
							});
					},
					true,
				);
				document.addEventListener(
					"submit",
					(event) => {
						if (!work.busy || !(event.target instanceof HTMLFormElement)) return;
						const form = event.target;
						if (findSubmitButton(target)?.closest("form") !== form) return;
						const submitter = event.submitter;
						defer(event, () => {
							if (form.isConnected && (!submitter || submitter.isConnected))
								form.requestSubmit(submitter);
						});
					},
					true,
				);
			},
		};
	}

	// CpToolkit/src/adapters/page/worker-ticker.ts
	var WORKER_SOURCE = "onmessage = ({data}) => setInterval(() => postMessage(0), data);";

	function tickOnPage(intervalMs, listener) {
		const timer = setInterval(listener, intervalMs);
		return () => clearInterval(timer);
	}

	class WorkerTicker {
		start(intervalMs, listener) {
			let worker;
			let url;
			let stop = () => {
				if (worker) {
					worker.onerror = null;
					worker.terminate();
				}
				if (url) URL.revokeObjectURL(url);
				worker = undefined;
				url = undefined;
			};
			const fallBack = () => {
				stop();
				stop = tickOnPage(intervalMs, listener);
			};
			try {
				url = URL.createObjectURL(new Blob([WORKER_SOURCE], {type: "text/javascript"}));
				worker = new Worker(url);
				worker.onmessage = () => listener();
				worker.onerror = fallBack;
				worker.postMessage(intervalMs);
			} catch {
				fallBack();
			}
			return () => stop();
		}
	}

	// CpToolkit/src/adapters/results/submit-click.ts
	function onSubmitClick(isSubmit, listener) {
		const handle = (event) => {
			if (event.target instanceof Element && isSubmit(event.target)) listener();
		};
		document.addEventListener("click", handle, true);
		return () => document.removeEventListener("click", handle, true);
	}

	// CpToolkit/src/adapters/results/after-submit.ts
	var PREFIX = "after:";
	var SAME_SUBMIT_MS = 5000;
	var CLOCK_SKEW_MS = 1e4;
	var GIVE_UP_MS = 3 * 60 * 1000;
	var REMEMBERED_COUNT = 20;

	function watchSubmits(isSubmit, found, taskName = () => "") {
		let lastClick = 0;
		return onSubmitClick(isSubmit, () => {
			const now = Date.now();
			if (now - lastClick < SAME_SUBMIT_MS) return;
			lastClick = now;
			found([{id: `${PREFIX}${now}`, contestId: "", taskName: taskName(), addedAt: now}]);
		});
	}

	class SubmissionMatcher {
		state;
		notifiedKey;

		constructor(state, site) {
			this.state = state;
			this.notifiedKey = `result-notifier:${site}:notified`;
		}

		settle(submissions, records, resultOf) {
			const {matched, dropped} = this.match(submissions, records);
			const finished = new Map();
			const judged = [];
			for (const [id, record] of matched) {
				const result = resultOf(record);
				if (!result) continue;
				finished.set(id, result);
				judged.push(record);
			}
			this.remember(judged);
			return {finished, dropped, ok: true};
		}

		match(submissions, records) {
			const oldestFirst = records.toSorted((a, b) => a.id - b.id);
			const matched = new Map();
			const used = new Set(this.notified());
			const dropped = [];
			for (const {id, addedAt} of submissions.toSorted((a, b) => a.addedAt - b.addedAt)) {
				const record = oldestFirst.find(
					(candidate) => !used.has(candidate.id) && candidate.submittedAt >= addedAt - CLOCK_SKEW_MS,
				);
				if (!record) {
					if (Date.now() - addedAt > GIVE_UP_MS) dropped.push(id);
					continue;
				}
				used.add(record.id);
				matched.set(id, record);
			}
			return {matched, dropped};
		}

		notified() {
			return readStored(this.state, this.notifiedKey, isArrayOf(isNumber), []);
		}

		remember(records) {
			if (!records.length) return;
			this.state.set(
				this.notifiedKey,
				[...this.notified(), ...records.map(({id}) => id)].slice(-REMEMBERED_COUNT),
			);
		}
	}

	// CpToolkit/src/adapters/results/aoj.ts
	var VERDICTS2 = {0: "CE", 1: "WA", 2: "TLE", 3: "MLE", 4: "AC", 6: "OLE", 7: "RE", 8: "PE"};
	var RECENT_COUNT = 10;

	class AojResultSource {
		site = "aoj";
		intervalMs = 2000;
		http;
		matcher;
		userId = null;

		constructor(http, state) {
			this.http = http;
			this.matcher = new SubmissionMatcher(state, "aoj");
		}

		watch(found) {
			return watchSubmits((clicked) => aojSubmitButton()?.contains(clicked) === true, found, aojProblemName);
		}

		async check(submissions) {
			const unread = {finished: new Map(), ok: false};
			const userId = await this.loadUserId();
			if (!userId) return unread;
			const response = await this.http.send({
				url: `${location.origin}/api/submission_records/users/${encodeURIComponent(userId)}?page=0&size=${RECENT_COUNT}`,
			});
			const records = safeJsonParse(response.text, null);
			if (response.status !== 200 || !Array.isArray(records)) return unread;
			const found = records.map((record) => ({id: record.judgeId, submittedAt: record.submissionDate, record}));
			return this.matcher.settle(submissions, found, ({record}) => {
				const verdict = VERDICTS2[record.status];
				return verdict ? this.toResult(record, verdict, userId) : null;
			});
		}

		toResult(record, verdict, userId) {
			const {judgeId, problemId, language, cpuTime, memory, accuracy} = record;
			const cases = verdict !== "AC" && accuracy ? [accuracy] : [];
			const path = [userId, "submissions", "1", problemId, "judge", judgeId, language]
				.map((part) => encodeURIComponent(part))
				.join("/");
			return {
				verdict,
				title: problemId,
				metrics: [...cases, `${cpuTime * 10} ms`, `${memory} KiB`],
				url: `${location.origin}/status/users/${path}`,
			};
		}

		async loadUserId() {
			if (this.userId) return this.userId;
			const response = await this.http.send({url: `${location.origin}/api/self`});
			const {id} = safeJsonParse(response.text, {});
			this.userId = response.status === 200 && typeof id === "string" ? id : null;
			return this.userId;
		}
	}

	// CpToolkit/src/domain/submission/status.ts
	var JUDGING_PROGRESS_PATTERN = /^\d+\s*\/\s*\d+/;

	function isJudging(status) {
		return status === "" || status === "WJ" || status === "WR" || JUDGING_PROGRESS_PATTERN.test(status);
	}

	function summarizeJudgeCases(cases) {
		const total = cases.length;
		const sum = (select) => {
			return cases.reduce((value, item) => value + select(item), 0);
		};
		return {
			accepted: cases.filter(({status}) => status === "AC").length,
			total,
			averageTimeMs: Math.round((sum(({timeMs}) => timeMs) / total) * 10) / 10,
			averageMemoryKb: Math.round(sum(({memoryKb}) => memoryKb) / total),
			timeIsLowerBound: cases.some(({status}) => status === "TLE"),
		};
	}

	// CpToolkit/src/adapters/results/read-all.ts
	async function readAll(items, read) {
		const checks = await Promise.allSettled(items.map((item) => read(item)));
		return checks.every((result) => result.status === "fulfilled" && result.value);
	}

	// CpToolkit/src/adapters/results/atcoder.ts
	var SUBMISSION_ID_PATTERN = /\/submissions\/(\d+)/;

	function parseStatus(html) {
		const page = new DOMParser().parseFromString(`<table><tr>${html}</tr></table>`, "text/html");
		const status = page.querySelector(".label")?.textContent?.trim() ?? "";
		const metrics = [...page.querySelectorAll("td")].slice(1).map((cell) => cell.textContent?.trim() ?? "");
		return {status, metrics};
	}

	function collectPending(contestId, now) {
		return [...document.querySelectorAll(".table-responsive > table > tbody > tr")].flatMap((row) => {
			const status = row.querySelector(".label")?.textContent?.trim() ?? "";
			const id = [...row.querySelectorAll("a")]
				.map((link) => SUBMISSION_ID_PATTERN.exec(link.href)?.[1])
				.find(Boolean);
			if (!id || !isJudging(status)) return [];
			return [{id, contestId, taskName: row.querySelectorAll("td")[1]?.textContent?.trim() ?? "", addedAt: now}];
		});
	}

	class AtCoderResultSource {
		site = "atcoder";
		intervalMs = 1000;
		http;
		onSubmissionList;

		constructor(http, onSubmissionList) {
			this.http = http;
			this.onSubmissionList = onSubmissionList;
		}

		watch(found) {
			const contestId = contestIdOf(location.pathname);
			if (contestId && this.onSubmissionList() && location.pathname.includes("/submissions/me")) {
				found(collectPending(contestId, Date.now()));
			}
			return () => {
				return;
			};
		}

		async check(submissions) {
			const finished = new Map();
			let nextIntervalMs;
			const checkContest = async (contestId, waiting) => {
				const url = buildAtCoderSubmissionStatusJsonUrl(
					contestId,
					waiting.map((submission) => submission.id),
				);
				const response = await this.http.send({url});
				const {Result: results, Interval: interval} = safeJsonParse(response.text, {});
				if (response.status !== 200 || !results) return false;
				for (const {id} of waiting) {
					const html = results[id]?.Html;
					const result = html === undefined ? null : parseStatus(html);
					if (!result || isJudging(result.status)) continue;
					finished.set(id, {
						verdict: result.status,
						metrics: result.metrics,
						url: buildAtCoderSubmissionUrl(contestId, id),
					});
				}
				if (typeof interval === "number") nextIntervalMs = Math.max(nextIntervalMs ?? 0, interval);
				return waiting.every((submission) => results[submission.id] !== undefined);
			};
			const groups = Map.groupBy(submissions, (submission) => submission.contestId);
			const ok = await readAll([...groups], ([contestId, waiting]) => checkContest(contestId, waiting));
			return {finished, ok, nextIntervalMs};
		}
	}

	// CpToolkit/src/adapters/results/library-checker.ts
	var API_URL = "https://v3.api.judge.yosupo.jp";
	var SUBMISSION_PATH = /^\/submission\/(\d+)\/?$/;
	var FINAL_STATUSES = new Set(["AC", "WA", "RE", "TLE", "MLE", "PE", "Fail", "CE", "ICE", "IE", "ITLE", "Unknown"]);
	var URL_CHECK_INTERVAL_MS = 500;
	var NAVIGATION_TIMEOUT_MS = 60000;

	class LibraryCheckerResultSource {
		site = "libraryChecker";
		intervalMs = 2000;
		http;
		ticker;
		target;

		constructor(http, ticker, target) {
			this.http = http;
			this.ticker = ticker;
			this.target = target;
		}

		watch(found) {
			let stopWaiting = null;
			const stop = () => {
				stopWaiting?.();
				stopWaiting = null;
			};
			const unsubscribe = onSubmitClick(
				(clicked) => findSubmitButton(this.target)?.contains(clicked) === true,
				() => {
					stop();
					const clickedAt = Date.now();
					stopWaiting = this.ticker.start(URL_CHECK_INTERVAL_MS, () => {
						const id = SUBMISSION_PATH.exec(location.pathname)?.[1];
						if (id) found([{id, contestId: "", taskName: "", addedAt: Date.now()}]);
						if (id || Date.now() - clickedAt > NAVIGATION_TIMEOUT_MS) stop();
					});
				},
			);
			return () => {
				unsubscribe();
				stop();
			};
		}

		async check(submissions) {
			const finished = new Map();
			const checkOne = async ({id}) => {
				const response = await this.http.send({url: `${API_URL}/submissions/${encodeURIComponent(id)}`});
				const {overview} = safeJsonParse(response.text, {});
				if (response.status !== 200 || !overview) return false;
				const {status = "", problem_title: title, time, memory} = overview;
				if (!FINAL_STATUSES.has(status)) return true;
				finished.set(id, {
					verdict: status,
					...(title !== undefined && {title}),
					metrics: [
						...(time !== undefined && time >= 0 ? [`${Math.round(time * 1000)} ms`] : []),
						...(memory !== undefined && memory >= 0 ? [`${Math.round(memory / 1024)} KiB`] : []),
					],
					url: `https://judge.yosupo.jp/submission/${encodeURIComponent(id)}`,
				});
				return true;
			};
			return {finished, ok: await readAll(submissions, checkOne)};
		}
	}

	// CpToolkit/src/adapters/results/index.ts
	function createResultSource(judge, dependencies) {
		const {site, http, state, ticker, onAtCoderSubmissionList} = dependencies;
		const target = judge?.submission;
		switch (judge?.id) {
			case "atcoder":
				return new AtCoderResultSource(site, onAtCoderSubmissionList);
			case "aoj":
				return new AojResultSource(site, state);
			case "libraryChecker":
				return target ? new LibraryCheckerResultSource(http, ticker(), target) : null;
			default:
				return null;
		}
	}

	// CpToolkit/src/adapters/runners/serial-queue.ts
	class SerialQueue {
		last = Promise.resolve();

		run(task) {
			const result = this.last.then(task);
			this.last = result.catch(() => {
				return;
			});
			return result;
		}
	}

	class CrossTabQueue {
		queue = new SerialQueue();
		lockName;

		constructor(lockName) {
			this.lockName = lockName;
		}

		run(task) {
			if (!navigator.locks) return this.queue.run(task);
			return navigator.locks.request(this.lockName, task);
		}
	}

	// CpToolkit/src/adapters/runners/atcoder-custom-test.ts
	var LOCK_NAME2 = "cp-toolkit:atcoder-custom-test";
	var MAX_POLLS = 300;
	var MAX_SUBMITS = 3;
	var POLL_INTERVAL_MS = 1000;

	class CustomTestQueue {
		queue = new CrossTabQueue(LOCK_NAME2);
		site;

		constructor(site) {
			this.site = site;
		}

		get baseUrl() {
			return location.href.replace(/\/(tasks\/.+|submit.*)$/, "/custom_test");
		}

		run(languageId, sourceCode, input, options) {
			return this.queue.run(() => this.execute(languageId, sourceCode, input, options));
		}

		async execute(languageId, sourceCode, input, {cancelled}) {
			if (cancelled?.()) return {status: "CANCEL", input};
			if (!(await this.submit(languageId, sourceCode, input, cancelled))) return {status: "CANCEL", input};
			for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
				await sleep(POLL_INTERVAL_MS / 10);
				const data = await this.fetchStatus();
				const {Result: result} = data;
				if (!result || data.Interval !== undefined) {
					await sleep(data.Interval ?? POLL_INTERVAL_MS);
					continue;
				}
				const compileFailed = String(result.TimeConsumption).startsWith("-");
				const status = result.ExitCode === 0 ? "OK" : compileFailed ? "CE" : "RE";
				return {
					status,
					exitCode: result.ExitCode,
					execTime: Number.parseInt(String(result.TimeConsumption), 10),
					memory: Number.parseInt(String(result.MemoryConsumption), 10),
					input,
					output: data.Stdout ?? "",
					error: data.Stderr ?? "",
				};
			}
			return {status: "TLE", input, error: "Test timed out"};
		}

		async submit(languageId, sourceCode, input, cancelled) {
			const body = buildQueryString({
				"data.LanguageId": languageId,
				sourceCode,
				input,
				csrf_token: pageGlobals().csrfToken,
			});
			let rejection = "";
			for (let attempt = 0; attempt < MAX_SUBMITS; attempt++) {
				if (cancelled?.()) return false;
				const {text, status} = await this.site.send({
					timeoutMs: 30000,
					url: `${this.baseUrl}/submit/json`,
					method: "POST",
					headers: {"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"},
					body,
				});
				if (status !== 200) throw httpFailure(`AtCoder HTTP ${status}`, status);
				if (!text) return true;
				rejection = text;
				await this.waitUntilFinished();
			}
			throw new AppError("external", rejection);
		}

		async waitUntilFinished() {
			for (let attempt = 0; attempt < MAX_POLLS; attempt++) {
				const {Interval: interval} = await this.fetchStatus();
				if (interval === undefined) return;
				await sleep(interval);
			}
		}

		async fetchStatus() {
			const response = await this.site.send({timeoutMs: 30000, url: `${this.baseUrl}/json?reload=true`});
			if (response.status !== 200) throw httpFailure(`AtCoder HTTP ${response.status}`, response.status);
			return JSON.parse(response.text);
		}
	}

	class AtCoderRunner {
		kind = "judge";
		id;
		label;
		queue;
		language;

		constructor(queue, language) {
			this.queue = queue;
			this.language = language;
			this.id = `atcoder:${language.id}`;
			this.label = `${language.label} [AtCoder]`;
		}

		run(sourceCode, input, options) {
			return this.queue.run(this.language.id, sourceCode, input, options);
		}
	}

	class AtCoderRunnerProvider {
		queue;
		judge;

		constructor(site, judge) {
			this.judge = judge;
			this.queue = new CustomTestQueue(site);
		}

		async runnersFor(language) {
			const judge = await this.judge();
			if (judge?.id !== "atcoder") return [];
			const sameFamily = judge.languages().filter(({id, family}) => {
				return id === language.id || (family !== null && family === language.family);
			});
			return sameFamily.map((candidate) => new AtCoderRunner(this.queue, candidate));
		}
	}

	// CpToolkit/src/adapters/runners/cpp-libraries.ts
	var loaded = new WeakMap();

	function header(http, path) {
		const cache = loaded.get(http) ?? new Map();
		loaded.set(http, cache);
		let request = cache.get(path);
		if (!request) {
			request = http.send({url: runnerCatalog.wandbox.aclBaseUrl + path, timeoutMs: 15000}).then((response) => {
				if (response.status >= 300) throw httpFailure(`HTTP ${response.status}: ${path}`, response.status);
				return response.text;
			});
			cache.set(path, request);
			request.catch(() => cache.delete(path));
		}
		return request;
	}

	async function collectAclFiles(http, source, files = new Map()) {
		const paths = aclPaths(source);
		const missing = paths.filter((path) => !files.has(path));
		const found = await Promise.all(missing.map(async (path) => [path, await header(http, path)]));
		for (const [path, code] of found) files.set(path, code);
		for (const [, code] of found) await collectAclFiles(http, code, files);
		return files;
	}

	// CpToolkit/src/adapters/runners/simple-runners.ts
	var PAIZA_STATUS_INTERVAL_MS = 1000;
	var PAIZA_MAX_STATUS_CHECKS = 60;

	class PaizaRunner {
		kind = "paiza";
		id;
		label;
		http;
		language;

		constructor(http, language, label) {
			this.http = http;
			this.language = language;
			this.id = `paiza:${language}`;
			this.label = `${label} [PaizaIO]`;
		}

		supports(sourceCode) {
			return this.language !== "cpp" || (!usesAcl(sourceCode) && !usesBoost(sourceCode));
		}

		async run(sourceCode, input, options) {
			let {id, status} = await this.request(
				"create",
				{
					source_code: sourceCode,
					language: this.language,
					input,
					longpoll: "true",
					longpoll_timeout: "10",
				},
				"POST",
			);
			if (typeof id !== "string" || !id) throw new AppError("external", "Invalid PaizaIO run ID");
			for (let check = 0; status === "running"; check++) {
				if (check === PAIZA_MAX_STATUS_CHECKS) throw timeoutFailure("PaizaIO timed out.");
				await sleep(PAIZA_STATUS_INTERVAL_MS);
				if (options.cancelled?.()) return {status: "CANCEL", input};
				({status} = await this.request("get_status", {id}));
			}
			if (options.cancelled?.()) return {status: "CANCEL", input};
			if (status !== "completed") throw new AppError("external", "Invalid PaizaIO status");
			const details = await this.request("get_details", {id});
			const measured = {
				input,
				...(Number.isFinite(Number(details.time)) && {execTime: Number(details.time) * 1000}),
				...(Number.isFinite(Number(details.memory)) && {memory: Number(details.memory) / 1000}),
			};
			if (details.build_result === "failure") {
				return {
					...measured,
					status: "CE",
					exitCode: details.build_exit_code,
					output: details.build_stdout,
					error: details.build_stderr,
				};
			}
			const result = details.result;
			if (result !== "success" && result !== "timeout" && result !== "failure")
				throw new AppError("external", "Invalid PaizaIO result");
			if (
				result === "success" &&
				(String(details.exit_code) !== "0" ||
					typeof details.stdout !== "string" ||
					(details.build_result != null && details.build_result !== "success"))
			) {
				throw new AppError("external", "Inconsistent PaizaIO success response");
			}
			return {
				...measured,
				status: result === "success" ? "OK" : result === "timeout" ? "TLE" : "RE",
				exitCode: details.exit_code,
				output: details.stdout,
				error: details.stderr,
			};
		}

		async request(path, query, method = "GET") {
			const base = `${runnerCatalog.paiza.apiBase}/${path}`;
			const data = buildQueryString({...query, api_key: "guest"});
			const response = await this.http.send(
				method === "POST"
					? {
							url: base,
							method,
							timeoutMs: 20000,
							headers: {"Content-Type": "application/x-www-form-urlencoded"},
							body: data,
						}
					: {url: base + "?" + data, method, timeoutMs: 1e4},
			);
			if (response.status !== 200) throw httpFailure(`PaizaIO HTTP ${response.status}`, response.status);
			return JSON.parse(response.text);
		}
	}

	class PaizaRunnerProvider {
		http;

		constructor(http) {
			this.http = http;
		}

		async runnersFor({family}) {
			return runnerCatalog.paiza.languages
				.filter((entry) => entry.family === family)
				.map(({language, label}) => new PaizaRunner(this.http, language, label));
		}
	}

	function lineOffsetOf({lineOffset}) {
		if (!lineOffset || lineOffset.transform === null) return {};
		const lines = lineOffset.header + lineOffset.transform;
		return lines === 0 ? {} : {lineOffset: lines};
	}

	class LocalCodeRunner {
		kind = "local";
		id;
		label;
		preference;
		client;
		compilerName;

		constructor(client, compilerName, label, preference) {
			this.client = client;
			this.compilerName = compilerName;
			this.id = `local:${compilerName}`;
			const url = client.endpointUrl;
			this.label = url && URL.canParse(url) ? `${label} [${new URL(url).host}]` : label;
			if (preference !== undefined) this.preference = preference;
		}

		prepare(sourceCode) {
			return this.client.precompile(sourceCode, this.compilerName);
		}

		async run(sourceCode, input, options) {
			let response;
			try {
				response = await this.client.run(sourceCode, input, this.compilerName, options.onStop);
			} catch (error) {
				if (error instanceof RequestStoppedError) return {status: "CANCEL", input};
				throw error;
			}
			if (response.status === "compileError") {
				return {
					status: "CE",
					input,
					error: response.stderr || "Compilation failed.",
					...lineOffsetOf(response),
				};
			}
			return {
				status: toEasyTestStatus(response.status, response.exitCode, response.stdoutTruncated),
				exitCode: String(response.exitCode),
				execTime: Number(response.time),
				...(response.memory > 0 ? {allocatedMemory: Number(response.memory)} : {}),
				...(response.peakMemory !== undefined && response.peakMemory > 0
					? {memory: Number(response.peakMemory)}
					: {}),
				input,
				output: response.stdout ?? "",
				error: response.stderr ?? "",
				...lineOffsetOf(response),
			};
		}
	}

	class LocalRunnerProvider {
		background = "local";
		client;

		constructor(client) {
			this.client = client;
		}

		get address() {
			const url = this.client.endpointUrl;
			return url && URL.canParse(url) ? new URL(url).host : null;
		}

		async runnersFor(language) {
			if (!this.client.isAvailable()) return [];
			const ordered = orderLocalCompilers(await this.client.list(true), language);
			const ranked = ordered.some(({match}) => match !== undefined);
			return ordered.map(
				({compilerName, label}, index) =>
					new LocalCodeRunner(this.client, compilerName, label, ranked ? index : undefined),
			);
		}
	}

	class TextRunner {
		kind = "browser";
		id = "browser:text";
		label = "Text";

		async run(sourceCode, input, _options) {
			return {status: "OK", exitCode: "0", input, output: sourceCode};
		}
	}

	class TextRunnerProvider {
		async runnersFor({family}) {
			return family === "text" ? [new TextRunner()] : [];
		}
	}

	// CpToolkit/src/adapters/runners/endpoint.ts
	var TIMEOUT = 30000;

	function compilerOptions(api, {family}) {
		return runnerCatalog.servers.find((server) => server.api === api)?.options[family ?? ""];
	}

	async function request(http, server, url, data) {
		const response = await http.send({
			url,
			method: data ? "POST" : "GET",
			timeoutMs: TIMEOUT,
			headers: {Accept: "application/json", "Content-Type": "application/json"},
			...(data && {body: JSON.stringify(data)}),
		});
		if (response.status < 200 || response.status >= 300)
			throw httpFailure(`${server} HTTP ${response.status}`, response.status);
		const result = safeJsonParse(response.text, null);
		if (!isPlainObject(result)) throw new AppError("external", `${server} returned an invalid response.`);
		return result;
	}

	function toBase64(text) {
		return btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));
	}

	function fromBase64(value) {
		if (typeof value !== "string") return "";
		return new TextDecoder().decode(Uint8Array.from(atob(value.replace(/\s/g, "")), (char) => char.charCodeAt(0)));
	}

	async function judge0(http, target, language, source, input, runOptions) {
		const base = target.url + "/submissions";
		const options = compilerOptions("judge0", language);
		const {token} = await request(http, SERVER_NAMES.judge0, base + "?base64_encoded=true&wait=false", {
			language_id: Number(target.compiler),
			source_code: toBase64(source),
			stdin: toBase64(input),
			...(options !== undefined && {compiler_options: options}),
		});
		if (typeof token !== "string" || !/^[\w-]+$/.test(token))
			throw new AppError("external", "Judge0 returned an invalid response.");
		const deadline = Date.now() + 60000;
		for (let attempt = 0; Date.now() < deadline; attempt++) {
			await sleep(attempt === 0 ? 200 : Math.min(300 + 150 * attempt, 1500));
			if (runOptions.cancelled?.()) return {status: "CANCEL", input};
			const result = await request(http, SERVER_NAMES.judge0, base + "/" + token + "?base64_encoded=true");
			const status = result.status;
			if (!status || typeof status !== "object" || !("id" in status) || typeof status.id !== "number")
				throw new AppError("external", "Judge0 returned an invalid response.");
			const id = status.id;
			if (id === 1 || id === 2) continue;
			if (id === 3 && ((result.exit_code != null && String(result.exit_code) !== "0") || result.exit_signal)) {
				throw new AppError("external", "Judge0 reported success, but the program exited with an error.");
			}
			return {
				input,
				status: id === 3 ? "OK" : id === 5 ? "TLE" : id === 6 ? "CE" : id >= 7 && id <= 12 ? "RE" : "IE",
				output: fromBase64(result.stdout),
				error:
					id === 6
						? fromBase64(result.compile_output)
						: fromBase64(result.stderr) || fromBase64(result.message),
				...(typeof result.memory === "number" && {memory: result.memory}),
				...(result.time != null &&
					Number.isFinite(Number(result.time)) && {execTime: Number(result.time) * 1000}),
				...(typeof result.exit_code === "number" && {exitCode: result.exit_code}),
			};
		}
		throw timeoutFailure("Judge0 timed out. The server may be busy.");
	}

	var ANSI_ESCAPE = /\u001b\[[0-9;]*[A-Za-z]/g;

	function lines(value) {
		if (!Array.isArray(value)) return "";
		return value.map((line) => String(line.text ?? "")).join(`
`);
	}

	async function godbolt(http, target, language, source, input, runOptions) {
		const java = language.family === "java";
		const acl = language.family === "cpp" && usesAcl(source) ? await collectAclFiles(http, source) : null;
		if (runOptions.cancelled?.()) return {status: "CANCEL", input};
		const options = compilerOptions("godbolt", language) ?? "";
		const result = await request(
			http,
			SERVER_NAMES.godbolt,
			target.url + "/api/compiler/" + target.compiler + "/compile",
			{
				...(java ? {source: "// Main.java", files: [{filename: "Main.java", contents: source}]} : {source}),
				...(acl && {files: [...acl].map(([filename, contents]) => ({filename, contents}))}),
				compiler: target.compiler,
				allowStoreCodeDebug: false,
				options: {
					userArguments: java ? "Main.java" : acl ? `${options} -I.` : options,
					executeParameters: {args: [], stdin: input},
					compilerOptions: {executorRequest: true},
					filters: {execute: true},
				},
			},
		);
		const {code, didExecute, timedOut, truncated, execTime, buildResult} = result;
		if (typeof code !== "number" || typeof didExecute !== "boolean")
			throw new AppError("external", "Compiler Explorer returned an invalid response.");
		const build =
			!didExecute && buildResult && typeof buildResult === "object" && "stderr" in buildResult
				? lines(buildResult.stderr)
				: "";
		return {
			input,
			status:
				timedOut === true ? "TLE" : !didExecute ? "CE" : truncated === true ? "OLE" : code === 0 ? "OK" : "RE",
			exitCode: code,
			output: lines(result.stdout),
			error: (build || lines(result.stderr)).replace(ANSI_ESCAPE, ""),
			...(execTime != null && Number.isFinite(Number(execTime)) && {execTime: Number(execTime)}),
		};
	}

	function serverRunner(http, target, language, kind, label) {
		const run = target.api === "judge0" ? judge0 : godbolt;
		const supports = (source) =>
			language.family !== "cpp" ||
			!publicServerAt(target) ||
			(!usesBoost(source) && (target.api === "godbolt" || !usesAcl(source)));
		return {
			id: kind,
			kind,
			label,
			supports,
			run: (source, input, options) => run(http, target, language, source, input, options),
		};
	}

	class PublicServerRunnerProvider {
		http;
		server;

		constructor(http, server) {
			this.http = http;
			this.server = server;
		}

		async runnersFor(language) {
			const {api, url, compilers, names} = this.server;
			const compiler = compilers[language.family ?? ""];
			if (!compiler) return [];
			const name = names[language.family ?? ""] ?? language.label;
			return [serverRunner(this.http, {api, url, compiler}, language, api, `${name} [${SERVER_NAMES[api]}]`)];
		}
	}

	async function createEndpointRunner(http, target, language) {
		const key = targetKey(target);
		const {api} = target;
		if (api !== "local") {
			const address = target.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
			const name = endpointVersion(target, language.family ?? "");
			const label = name
				? `${name} [${SERVER_NAMES[api]} ${address}]`
				: `${SERVER_NAMES[api]} ${target.compiler} [${address}]`;
			return serverRunner(http, {...target, api}, language, key, label);
		}
		const runners = await new LocalRunnerProvider(new LocalRunnerClient(http, () => target.url)).runnersFor(
			language,
		);
		const runner = target.compiler ? runners.find((item) => item.id === "local:" + target.compiler) : runners[0];
		if (!runner) return null;
		return {
			id: key,
			kind: key,
			label: runner.label,
			run: (source, input, options) => runner.run(source, input, options),
		};
	}

	// CpToolkit/src/adapters/runners/pyodide-worker.ts
	var PYODIDE_WORKER_SOURCE = `
let pyodide;
self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const response = await fetch(data.baseUrl + "pyodide.js", {integrity: data.integrity});
			const url = URL.createObjectURL(await response.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			pyodide = await self.loadPyodide({indexURL: data.baseUrl});
			await pyodide.runPythonAsync(data.setup);
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		pyodide.globals.set("__stdin", data.input);
		pyodide.globals.set("__source", data.source);
		await pyodide.loadPackagesFromImports(data.source);
		self.postMessage({type: "started"});
		const startedAt = Date.now();
		pyodide.runPython("__run(__source)");
		const execTime = Date.now() - startedAt;
		const code = pyodide.globals.get("__code");
		self.postMessage({
			type: "result",
			status: typeof code === "number" && code !== 0 ? "RE" : "OK",
			exitCode: String(code ?? 0),
			execTime,
			output: pyodide.globals.get("__output"),
			error: pyodide.globals.get("__error"),
		});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "-1", error: error.message ?? String(error)});
	}
};
`;

	// CpToolkit/src/adapters/runners/worker-runner.ts
	var WORKER_TIME_LIMIT_MS = 1e4;

	function startWorker(source) {
		const url = URL.createObjectURL(new Blob([source], {type: "text/javascript"}));
		try {
			return new Worker(url);
		} finally {
			URL.revokeObjectURL(url);
		}
	}

	class WorkerThread {
		worker = null;
		options;

		constructor(options) {
			this.options = options;
		}

		preload() {
			const loading = (this.worker ??= this.load().catch((error) => {
				if (this.worker === loading) this.worker = null;
				throw error;
			}));
			return loading;
		}

		discard() {
			this.worker?.then(
				(worker) => worker.terminate(),
				() => {
					return;
				},
			);
			this.worker = null;
		}

		async run(source, input, options) {
			if (options?.cancelled?.()) return {status: "CANCEL", input};
			const worker = await this.preload();
			if (options?.cancelled?.()) return {status: "CANCEL", input};
			const {timeLimitMs} = this.options;
			let timer;
			let timeout;
			const timedOut = new Promise((resolve) => void (timeout = resolve));
			const finished = this.exchange(
				worker,
				{type: "run", source, input},
				() => {
					timer = setTimeout(() => {
						this.discard();
						this.preload().catch(() => {
							return;
						});
						timeout({status: "TLE", input, execTime: timeLimitMs});
					}, timeLimitMs);
				},
				options,
			)
				.then((response) => {
					if (response.type !== "result") throw new Error("Invalid worker response");
					const {type: _type, ...result} = response;
					return {...result, input};
				})
				.catch((error) => {
					this.discard();
					if (options?.cancelled?.()) return {status: "CANCEL", input};
					throw error;
				});
			try {
				return await Promise.race([finished, timedOut]);
			} finally {
				clearTimeout(timer);
			}
		}

		async load() {
			const worker = this.options.create();
			try {
				await this.exchange(worker, this.options.load);
			} catch (error) {
				worker.terminate();
				throw error;
			}
			return worker;
		}

		exchange(worker, request, onStarted, options) {
			let timer;
			let unsubscribe;
			return new Promise((resolve, reject) => {
				unsubscribe = options?.onStop?.(() => reject(new Error("Cancelled")));
				timer = setTimeout(
					() => reject(timeoutFailure("Worker setup timed out")),
					this.options.setupLimitMs ?? 30000,
				);
				let started = false;
				worker.onerror = ({message}) => reject(new Error(message ?? "Worker failed"));
				worker.onmessage = ({data}) => {
					if (data.type === "started") {
						if (!started && onStarted) {
							started = true;
							clearTimeout(timer);
							onStarted();
						}
					} else if (data.type === "failed") reject(new Error(data.error));
					else resolve(data);
				};
				worker.postMessage(request);
			}).finally(() => {
				clearTimeout(timer);
				unsubscribe?.();
				worker.onmessage = worker.onerror = null;
			});
		}
	}

	class BrowserRunner {
		kind = "browser";
		id;
		label;
		queue = new SerialQueue();
		execute;
		prepareThread;

		constructor(id, label, execute, preload) {
			this.id = id;
			this.label = label;
			this.execute = execute;
			this.prepareThread = preload;
		}

		run(sourceCode, input, options = {}) {
			return this.queue.run(() => this.execute(sourceCode, input, options));
		}

		preload() {
			return this.prepareThread();
		}
	}

	// CpToolkit/src/adapters/runners/pyodide.ts
	var SETUP_CODE = `
import contextlib, gc, os, platform, sys

for __name in ("stdin", "stdout", "stderr"):
  os.remove(f"/dev/{__name}")
  os.symlink(f"/tmp/{__name}", f"/dev/{__name}")

def __connect(path, flags, target):
  descriptor = os.open(path, flags)
  if descriptor != target:
    os.dup2(descriptor, target)
    os.close(descriptor)

@contextlib.contextmanager
def __redirect(text):
  # 前の実行の open(0) などは、回収されるときに fd を閉じる。実行の途中で閉じられないように先に回収して、つなぎ直す
  gc.collect()
  with open("/tmp/stdin", "wb") as file:
    file.write(text.encode())
  __connect("/tmp/stdin", os.O_RDONLY, 0)
  for path, target in (("/tmp/stdout", 1), ("/tmp/stderr", 2)):
    __connect(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_APPEND, target)
  previous = sys.stdin, sys.stdout, sys.stderr
  sys.stdin = open(0, encoding="utf-8", closefd=False)
  sys.stdout = stdout = open(1, "w", encoding="utf-8", closefd=False)
  sys.stderr = stderr = open(2, "w", buffering=1, encoding="utf-8", errors="backslashreplace", closefd=False)
  try:
    yield
  finally:
    # 提出が sys.stdout を包み直すと、書き残しは包んだ側にある。閉じられていて flush できない分は飛ばす
    for stream in (sys.stdout, stdout, sys.stderr, stderr):
      with contextlib.suppress(Exception):
        stream.flush()
    sys.stdin, sys.stdout, sys.stderr = previous

def __read(path):
  with open(path, encoding="utf-8", errors="replace", newline="") as file:
    return file.read()

# 提出のソースは書き換えずにコンパイルし、実行ごとに新しいモジュールの名前空間で動かす。
# 関数の本体へ埋め込むと、from __future__ や複数行の文字列の中身が変わってしまう。
# __code は Python 側で初期化する。JS の null は Pyodide 0.28 から None ではなく jsnull になる
def __run(source):
  global __output, __error, __code
  __code = None
  namespace = {"__name__": "__main__", "__builtins__": __builtins__}
  with __redirect(__stdin):
    try:
      exec(compile(source, "Main.py", "exec", dont_inherit=True), namespace)
    except SystemExit as e:
      # python コマンドと同じく、数値でない値は標準エラーに出して、終了コードを 1 にする
      if isinstance(e.code, int):
        __code = int(e.code)
      elif e.code is not None:
        print(e.code, file=sys.stderr)
        __code = 1
  # 提出が閉じ忘れた open(1, "w") の書き残しを、読む前に出させる
  namespace.clear()
  __output, __error = __read("/tmp/stdout"), __read("/tmp/stderr")
`;

	class PyodideRunnerProvider {
		runner;

		constructor(createWorker = () => startWorker(PYODIDE_WORKER_SOURCE), timeLimitMs = WORKER_TIME_LIMIT_MS) {
			const {name, baseUrl, integrity} = runnerCatalog.pyodide;
			const thread = new WorkerThread({
				create: createWorker,
				load: {type: "load", baseUrl, integrity, setup: SETUP_CODE},
				timeLimitMs,
			});
			this.runner = new BrowserRunner(
				"browser:pyodide",
				`${name} [Pyodide]`,
				(source, input, options) => thread.run(source, input, options),
				() => thread.preload(),
			);
		}

		async runnersFor({family}) {
			return family === "python3" ? [this.runner] : [];
		}
	}

	// CpToolkit/src/adapters/runners/javascript-worker.ts
	var JAVASCRIPT_WORKER_SOURCE = String.raw`
const realSetTimeout = self.setTimeout.bind(self);
const realClearTimeout = self.clearTimeout.bind(self);
const channel = new MessageChannel();
let wake = null;
/** ほかの処理に順番を譲る。setTimeout は連続すると遅くなるので使わない */
const tick = () => new Promise(resolve => { wake = resolve; channel.port2.postMessage(0); });

class Exit {}

/** Node.js の console.log に近い書き方で値を文字にする */
function inspect(value, depth, seen) {
	if (typeof value === "string") return depth ? "'" + value.replace(/'/g, "\\'") + "'" : value;
	if (typeof value === "bigint") return value + "n";
	if (Object.is(value, -0)) return "-0";
	if (typeof value === "function") return "[Function: " + (value.name || "(anonymous)") + "]";
	if (typeof value !== "object" || value === null) return String(value);
	if (value instanceof Error) return value.stack || String(value);
	if (seen.has(value)) return "[Circular *1]";
	if (depth > 2) return Array.isArray(value) ? "[Array]" : "[Object]";
	seen.add(value);
	const item = child => inspect(child, depth + 1, seen);
	const wrap = (open, items, close) => items.length ? open + " " + items.join(", ") + " " + close : open + close;
	let text;
	if (Array.isArray(value)) text = wrap("[", value.map(item), "]");
	else if (ArrayBuffer.isView(value)) text = value.constructor.name + "(" + value.length + ") " + wrap("[", Array.from(value, item), "]");
	else if (value instanceof Set) text = "Set(" + value.size + ") " + wrap("{", Array.from(value, item), "}");
	else if (value instanceof Map) text = "Map(" + value.size + ") " + wrap("{", Array.from(value, ([key, child]) => item(key) + " => " + item(child)), "}");
	else text = wrap("{", Object.keys(value).map(key => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : "'" + key + "'") + ": " + item(value[key])), "}");
	seen.delete(value);
	return text;
}

function format(args) {
	let rest = args;
	if (typeof args[0] === "string" && args[0].includes("%") && args.length > 1) {
		let index = 1;
		const head = args[0].replace(/%([sdifoOj%])/g, (match, type) => {
			if (type === "%") return "%";
			if (index >= args.length) return match;
			const value = args[index++];
			if (type === "s") return typeof value === "string" ? value : inspect(value, 1, new Set());
			if (type === "d" || type === "i") return typeof value === "bigint" ? value + "n" : String(type === "i" ? Math.trunc(Number(value)) : Number(value));
			if (type === "f") return String(Number(value));
			return inspect(value, 1, new Set());
		});
		rest = [head, ...args.slice(index)];
	}
	return rest.map(value => inspect(value, 0, new Set())).join(" ");
}

function emitter(call) {
	const map = {};
	return {
		on(event, listener) { (map[event] ??= []).push(listener); return this; },
		once(event, listener) {
			const wrapped = (...args) => { map[event] = map[event].filter(item => item !== wrapped); listener(...args); };
			return this.on(event, wrapped);
		},
		emit(event, ...args) { for (const listener of [...(map[event] ?? [])]) call(listener, ...args); },
		has(event) { return (map[event]?.length ?? 0) > 0; },
	};
}

async function execute(source, input) {
	let out = "";
	let err = "";
	let exited = false;
	let failure = null;
	const timers = new Set();
	const interfaces = [];
	const fail = error => {
		if (!(error instanceof Exit)) failure ??= {error};
		exited = true;
	};
	const call = (listener, ...args) => {
		if (exited) return;
		try {
			listener(...args);
		} catch (error) {
			fail(error);
		}
	};
	self.onunhandledrejection = event => {
		event.preventDefault();
		fail(event.reason);
	};

	const write = text => { out += text; return true; };
	const output = (chunk, encoding, done) => {
		write(typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk));
		if (typeof encoding === "function") encoding();
		else done?.();
		return true;
	};
	const stdin = emitter(call);
	let consumed = false;
	let delivered = false;
	Object.assign(stdin, {
		fd: 0, isTTY: false,
		setEncoding() { return this; }, resume() { return this; }, pause() { return this; },
		read() {
			if (consumed || !input) return null;
			consumed = true;
			return input;
		},
		async *[Symbol.asyncIterator]() {
			delivered = true;
			if (input) yield input;
		},
	});

	const process = {
		stdin,
		stdout: {write: output, on() { return this; }, once() { return this; }},
		stderr: {write(chunk) { err += chunk; return true; }, on() { return this; }},
		argv: ["node", "Main.js"],
		env: {},
		exitCode: undefined,
		exit(code) { if (code !== undefined) process.exitCode = code; exited = true; throw new Exit(); },
		on() { return process; },
		once() { return process; },
		nextTick(listener, ...args) { queueMicrotask(() => call(listener, ...args)); },
		hrtime: {bigint: () => BigInt(Math.round(performance.now() * 1e6))},
		memoryUsage: () => ({rss: 0, heapUsed: 0, heapTotal: 0, external: 0}),
	};

	const lines = () => {
		const list = input.split("\n").map(line => line.replace(/\r$/, ""));
		if (list.at(-1) === "") list.pop();
		return list;
	};
	const readline = {
		createInterface() {
			const rl = Object.assign(emitter(call), {
				lines: lines(), questions: [], iterating: false, closed: false,
				question(prompt, options, listener) {
					write(prompt);
					rl.questions.push(listener ?? options);
				},
				close() {
					if (rl.closed) return;
					rl.closed = true;
					rl.emit("close");
				},
				setPrompt() {}, prompt() {}, resume() { return rl; }, pause() { return rl; },
				async *[Symbol.asyncIterator]() {
					rl.iterating = true;
					while (rl.lines.length) yield rl.lines.shift();
					rl.iterating = false;
					rl.close();
				},
			});
			interfaces.push(rl);
			return rl;
		},
	};

	const missing = path => Object.assign(new Error("ENOENT: no such file or directory, open '" + path + "'"), {code: "ENOENT"});
	const fs = {
		readFileSync(path) {
			if (path === 0 || path === "/dev/stdin") return input;
			throw missing(path);
		},
		writeFileSync(path, data) {
			if (path !== 1 && path !== "/dev/stdout") throw missing(path);
			write(data);
		},
		writeSync(fd, data) {
			if (fd === 2) err += data;
			else write(data);
			return data.length;
		},
	};
	const util = {format: (...args) => format(args), inspect: value => inspect(value, 1, new Set())};
	const modules = {fs, readline, util, process};
	const require = name => {
		const key = String(name).replace(/^node:/, "");
		if (Object.hasOwn(modules, key)) return modules[key];
		throw Object.assign(new Error("Cannot find module '" + name + "'"), {code: "MODULE_NOT_FOUND"});
	};

	const log = (...args) => write(format(args) + "\n");
	const warn = (...args) => { err += format(args) + "\n"; };
	const console = {log, info: log, debug: log, dir: log, table: log, trace: warn, warn, error: warn};

	const later = (listener, delay, args, repeat) => {
		const timer = {};
		const fire = () => {
			if (!repeat) timers.delete(timer);
			call(listener, ...args);
			if (repeat && timers.has(timer)) timer.id = realSetTimeout(fire, delay);
		};
		timers.add(timer);
		timer.id = realSetTimeout(fire, delay);
		return timer;
	};
	const cancel = timer => {
		if (timers.delete(timer)) realClearTimeout(timer.id);
	};
	const module = {exports: {}};
	const scope = {
		require, process, console, module, exports: module.exports,
		setTimeout: (listener, delay, ...args) => later(listener, delay, args, false),
		setInterval: (listener, delay, ...args) => later(listener, delay, args, true),
		setImmediate: (listener, ...args) => later(listener, 0, args, false),
		clearTimeout: cancel, clearInterval: cancel, clearImmediate: cancel,
	};

	let main;
	try {
		// 提出は内側の関数に置く。Node.js と同じく、const process = require("process") のように同じ名前を宣言できる
		main = new Function(...Object.keys(scope), "return (function () {\n" + source + "\n}).call(exports);");
	} catch (error) {
		return {status: "CE", exitCode: "1", error: String(error)};
	}
	self.postMessage({type: "started"});
	const startedAt = performance.now();
	call(main, ...Object.values(scope));

	/** 入力を待っている相手に届ける。何か届けたら true */
	const deliver = () => {
		let progressed = false;
		if (!delivered && (stdin.has("data") || stdin.has("end") || stdin.has("readable"))) {
			delivered = true;
			progressed = true;
			if (stdin.has("readable")) stdin.emit("readable");
			if (input && !consumed) stdin.emit("data", input);
			stdin.emit("end");
			stdin.emit("close");
		}
		for (const rl of interfaces) {
			if (rl.closed || rl.iterating) continue;
			if (rl.lines.length && rl.has("line")) {
				while (rl.lines.length && !rl.closed && !exited) rl.emit("line", rl.lines.shift());
			} else if (rl.lines.length && rl.questions.length) {
				call(rl.questions.shift(), rl.lines.shift());
			} else {
				rl.close();
			}
			progressed = true;
		}
		return progressed;
	};

	channel.port1.onmessage = () => wake();
	for (let idle = 0; !exited && idle < 3;) {
		await tick();
		if (exited) break;
		if (deliver()) idle = 0;
		else if (timers.size) {
			idle = 0;
			await new Promise(resolve => realSetTimeout(resolve, 1));
		} else idle++;
	}
	for (const timer of timers) realClearTimeout(timer.id);
	channel.port1.onmessage = null;

	const code = failure ? 1 : Number(process.exitCode ?? 0);
	if (failure) err += (failure.error?.stack ?? String(failure.error)) + "\n";
	return {status: code === 0 ? "OK" : "RE", exitCode: String(code), execTime: Math.round(performance.now() - startedAt), output: out, error: err};
}

self.onmessage = async ({data}) => {
	if (data.type === "load") {
		// ページの制限で文字列からコードを作れないときは、ほかの実行先に任せる
		try {
			new Function("");
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		self.postMessage({type: "result", ...await execute(data.source, data.input)});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "1", error: String(error)});
	}
};
`;

	// CpToolkit/src/adapters/runners/ruby-worker.ts
	var RUBY_WORKER_SOURCE = String.raw`
let module;
let spare = null;

async function createVm() {
	const {vm} = await self["ruby-wasm-wasi"].DefaultRubyVM(module, {consolePrint: false});
	vm.eval('require "stringio"');
	const run = vm.eval([
		"lambda do |source, input|",
		"  $stdin = StringIO.new(input.to_s)",
		"  $stdout = StringIO.new",
		"  $stderr = StringIO.new",
		"  Object.send(:remove_const, :STDIN); Object.const_set(:STDIN, $stdin)",
		"  Object.send(:remove_const, :STDOUT); Object.const_set(:STDOUT, $stdout)",
		"  status = 0",
		"  begin",
		"    eval(source.to_s, TOPLEVEL_BINDING.dup, 'Main.rb')",
		"  rescue SystemExit => e",
		"    status = e.status",
		"  rescue Exception => e",
		"    status = 1",
		"    $stderr.puts e.full_message(highlight: false)",
		"  end",
		"  [status, $stdout.string, $stderr.string]",
		"end",
	].join("\n"));
	return {vm, run};
}

self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const script = await fetch(data.scriptUrl, {integrity: data.scriptIntegrity});
			const url = URL.createObjectURL(await script.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			const wasm = await fetch(data.wasmUrl, {integrity: data.wasmIntegrity});
			module = await WebAssembly.compile(await wasm.arrayBuffer());
			spare = createVm();
			await spare;
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		const {vm, run} = await (spare ?? createVm());
		spare = null;
		self.postMessage({type: "started"});
		const startedAt = performance.now();
		const result = run.call("call", vm.wrap(data.source), vm.wrap(data.input));
		const at = index => result.call("[]", vm.eval(String(index))).toString();
		const code = Number(at(0));
		self.postMessage({
			type: "result",
			status: code === 0 ? "OK" : "RE",
			exitCode: String(code),
			execTime: Math.round(performance.now() - startedAt),
			output: at(1),
			error: at(2),
		});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "1", error: String(error)});
	}
	// 次の指示は、この VM ができるのを待つ
	spare = createVm();
	spare.catch(() => { spare = null; });
};
`;

	// CpToolkit/src/adapters/runners/typescript-worker.ts
	var TYPESCRIPT_WORKER_SOURCE = String.raw`
self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const response = await fetch(data.url, {integrity: data.integrity});
			const url = URL.createObjectURL(await response.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		const {outputText, diagnostics = []} = ts.transpileModule(data.source, {
			compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
			fileName: "Main.ts",
			reportDiagnostics: true,
		});
		const errors = diagnostics.map(({file, start, messageText}) => {
			const line = file ? "Main.ts(" + (file.getLineAndCharacterOfPosition(start).line + 1) + "): " : "";
			return line + ts.flattenDiagnosticMessageText(messageText, "\n");
		});
		self.postMessage(errors.length
			? {type: "result", status: "CE", exitCode: "1", error: errors.join("\n")}
			: {type: "result", status: "OK", exitCode: "0", output: outputText, error: ""});
	} catch (error) {
		self.postMessage({type: "result", status: "CE", exitCode: "1", error: String(error)});
	}
};
`;

	// CpToolkit/src/adapters/runners/script-runners.ts
	class ScriptRunnerProvider {
		runners;

		constructor(create = startWorker, timeLimitMs = WORKER_TIME_LIMIT_MS) {
			const thread = (source, load) => new WorkerThread({create: () => create(source), load, timeLimitMs});
			const {javascript, typescript, ruby} = runnerCatalog.browser;
			const script = thread(JAVASCRIPT_WORKER_SOURCE, {type: "load"});
			const scripts = new SerialQueue();
			const runScript = (source, input, options) =>
				scripts.run(async () => {
					try {
						return await script.run(source, input, options);
					} finally {
						script.discard();
						script.preload().catch(() => {
							return;
						});
					}
				});
			const compiler = thread(TYPESCRIPT_WORKER_SOURCE, {
				type: "load",
				url: typescript.url,
				integrity: typescript.integrity,
			});
			const interpreter = thread(RUBY_WORKER_SOURCE, {
				type: "load",
				scriptUrl: ruby.scriptUrl,
				scriptIntegrity: ruby.scriptIntegrity,
				wasmUrl: ruby.wasmUrl,
				wasmIntegrity: ruby.wasmIntegrity,
			});
			let last;
			const compile = (source) => {
				if (last?.source === source) return last.result;
				const result = compiler.run(source, "");
				last = {source, result};
				const clear = () => {
					if (last?.result === result) last = undefined;
				};
				result.then((value) => {
					if (value.status !== "OK") clear();
				}, clear);
				return result;
			};
			this.runners = new Map([
				[
					"javascript",
					new BrowserRunner(
						"browser:javascript",
						`${javascript.name} [${javascript.engine}]`,
						runScript,
						() => script.preload(),
					),
				],
				[
					"typescript",
					new BrowserRunner(
						"browser:typescript",
						`${typescript.name} [${typescript.engine}]`,
						async (source, input, options) => {
							const compiled = await compile(source);
							return compiled.status === "OK"
								? runScript(compiled.output ?? "", input, options)
								: {...compiled, input};
						},
						() => compiler.preload(),
					),
				],
				[
					"ruby",
					new BrowserRunner(
						"browser:ruby",
						`${ruby.name} [${ruby.engine}]`,
						(source, input, options) => interpreter.run(source, input, options),
						() => interpreter.preload(),
					),
				],
			]);
		}

		async runnersFor({family}) {
			const runner = family ? this.runners.get(family) : undefined;
			return runner ? [runner] : [];
		}
	}

	// CpToolkit/src/domain/source/java-public.ts
	var TYPE_KEYWORDS2 = new Set(["class", "interface", "enum", "record"]);
	var TYPE_MODIFIERS = new Set(["abstract", "final", "sealed", "non", "-", "strictfp", "static"]);

	function typeKeywordAfter(tokens, index) {
		let i = index + 1;
		for (let token = tokens[i]; token; token = tokens[i]) {
			const {text} = token;
			if (TYPE_MODIFIERS.has(text)) {
				i++;
			} else if (text === "@" && tokens[i + 1]?.text !== "interface") {
				i += 2;
				while (tokens[i]?.text === "." && tokens[i + 1]) i += 2;
				const open = tokens[i];
				if (open?.text === "(" && open.pair > i) i = open.pair + 1;
			} else break;
		}
		if (TYPE_KEYWORDS2.has(tokens[i]?.text ?? "")) return i;
		return tokens[i]?.text === "@" && tokens[i + 1]?.text === "interface" ? i + 1 : -1;
	}

	function withoutPublicTypes(source) {
		const {text, offsets} = decodeUnicodeEscapes(source);
		const {tokens, complete} = scanJava(text, true);
		if (!complete) return source;
		const parts = [];
		let cursor = 0;
		let skipTo = 0;
		for (const [i, token] of tokens.entries()) {
			if (i < skipTo) continue;
			if (token.text === "public" && typeKeywordAfter(tokens, i) >= 0) {
				const start = offsets[token.start];
				let end = offsets[token.end];
				while (source[end] === " " || source[end] === "\t") end++;
				parts.push(source.slice(cursor, start));
				cursor = end;
			}
			if (token.pair > i) skipTo = token.pair;
		}
		parts.push(source.slice(cursor));
		return parts.join("");
	}

	// CpToolkit/src/adapters/runners/wandbox.ts
	var isSwitches = (value) => Array.isArray(value);
	var isCompilerCache = isObjectOf({
		compilers: isArrayOf(
			isObjectOf({
				name: isString,
				language: isString,
				version: isString,
				switches: isSwitches,
			}),
		),
		fetchedAt: isNumber,
	});
	var CACHE_KEY2 = "easy-test:wandbox-compilers";
	var HOUR_MS2 = 60 * 60 * 1000;

	class WandboxRunner {
		kind = "wandbox";
		id;
		label;
		preference;
		guessesCompileError = true;
		cppOptions;
		optimization;
		http;
		compiler;

		constructor(http, compiler, label) {
			this.http = http;
			this.compiler = compiler;
			const isCpp = compiler.language === "C++";
			const wanted = /\b(gcc|clang)\s*(\d+)/i.exec(label);
			const actual = /^(gcc|clang)-(\d+|head)/i.exec(compiler.name);
			const family = actual?.[1]?.toLowerCase();
			const major = Number(actual?.[2]);
			this.preference = !isCpp
				? 0
				: !Number.isFinite(major)
					? 1e4
					: wanted
						? (wanted[1].toLowerCase() === family ? 0 : 1000) + Math.abs(Number(wanted[2]) - major)
						: -major;
			if (isCpp) {
				const supported = actual?.[2] === "head" || major >= (family === "gcc" ? 11 : 13);
				this.cppOptions = supported
					? `${runnerCatalog.wandbox.cppStandard}
-I.`
					: "-I.";
			}
			this.id = `wandbox:${compiler.name}`;
			this.label = `${compiler.language} ${compiler.name}${isCpp ? " + ACL" : ""} [Wandbox]`;
			this.optimization = compiler.switches.find((item) => item["display-name"] === "Optimization")?.name;
		}

		supports(sourceCode) {
			return this.compiler.language !== "C++" || !usesBoost(sourceCode);
		}

		async run(sourceCode, input, options) {
			const files = this.cppOptions ? await collectAclFiles(this.http, sourceCode) : null;
			const code = this.compiler.language === "Java" ? withoutPublicTypes(sourceCode) : sourceCode;
			const startedAt = Date.now();
			if (options.cancelled?.()) return {status: "CANCEL", input};
			const response = await this.http.send({
				url: runnerCatalog.wandbox.compileUrl,
				timeoutMs: 75000,
				method: "POST",
				headers: {"Content-Type": "application/json"},
				body: JSON.stringify({
					compiler: this.compiler.name,
					code,
					stdin: input,
					options: this.optimization,
					...(files
						? {
								"compiler-option-raw": this.cppOptions,
								codes: [...files].map(([file, code]) => ({file, code})),
							}
						: {}),
				}),
			});
			const execTime = Date.now() - startedAt;
			if (response.status < 200 || response.status >= 300)
				throw httpFailure(`Wandbox HTTP ${response.status}`, response.status);
			const body = JSON.parse(response.text);
			if (
				typeof body?.status !== "number" &&
				typeof body?.status !== "string" &&
				!body?.signal &&
				!body?.compiler_error
			) {
				throw new AppError("external", "Invalid Wandbox response");
			}
			const output = body.program_output ?? "";
			const error = body.program_error ?? "";
			if (String(body.status) === "0" && !body.signal)
				return {status: "OK", exitCode: "0", execTime, input, output, error};
			const compileFailed = !body.signal && !output && !error && !!(body.compiler_output || body.compiler_error);
			return {
				status: compileFailed ? "CE" : "RE",
				exitCode: `${body.status ?? ""}${body.signal ? ` (${body.signal})` : ""}`,
				execTime,
				input,
				output: (body.compiler_output ?? "") + output,
				error: (body.compiler_error ?? "") + error,
			};
		}
	}

	class WandboxRunnerProvider {
		deferred = "wandbox";
		http;
		state;

		constructor(http, state) {
			this.http = http;
			this.state = state;
		}

		compatible(language, source) {
			return language.family !== "cpp" || !usesBoost(source);
		}

		async runnersFor({family, label}) {
			const compilers = await this.compilers();
			return compilers
				.filter(({language, version}) => resolveFamily(languageCatalog, `${language} ${version}`) === family)
				.map((compiler) => new WandboxRunner(this.http, compiler, label));
		}

		async compilers() {
			const cached = readStored(this.state, CACHE_KEY2, isCompilerCache, null);
			if (cached && Date.now() - cached.fetchedAt < runnerCatalog.wandbox.cacheHours * HOUR_MS2)
				return cached.compilers;
			const response = await this.http.send({url: runnerCatalog.wandbox.listUrl, timeoutMs: 5000});
			if (response.status !== 200) throw httpFailure(`Wandbox HTTP ${response.status}`, response.status);
			const data = {compilers: JSON.parse(response.text), fetchedAt: Date.now()};
			if (!isCompilerCache(data)) throw new AppError("external", "Invalid Wandbox compiler list");
			this.state.set(CACHE_KEY2, data);
			return data.compilers;
		}
	}

	// ../node_modules/.bun/turndown@7.2.5/node_modules/turndown/lib/turndown.browser.es.js
	function extend(destination) {
		for (var i = 1; i < arguments.length; i++) {
			var source = arguments[i];
			for (var key in source) {
				if (Object.prototype.hasOwnProperty.call(source, key)) destination[key] = source[key];
			}
		}
		return destination;
	}

	function repeat(character, count) {
		return Array(count + 1).join(character);
	}

	function trimLeadingNewlines(string) {
		return string.replace(/^\n*/, "");
	}

	function trimTrailingNewlines(string) {
		var indexEnd = string.length;
		while (
			indexEnd > 0 &&
			string[indexEnd - 1] ===
				`
`
		)
			indexEnd--;
		return string.substring(0, indexEnd);
	}

	function trimNewlines(string) {
		return trimTrailingNewlines(trimLeadingNewlines(string));
	}

	var blockElements = [
		"ADDRESS",
		"ARTICLE",
		"ASIDE",
		"AUDIO",
		"BLOCKQUOTE",
		"BODY",
		"CANVAS",
		"CENTER",
		"DD",
		"DIR",
		"DIV",
		"DL",
		"DT",
		"FIELDSET",
		"FIGCAPTION",
		"FIGURE",
		"FOOTER",
		"FORM",
		"FRAMESET",
		"H1",
		"H2",
		"H3",
		"H4",
		"H5",
		"H6",
		"HEADER",
		"HGROUP",
		"HR",
		"HTML",
		"ISINDEX",
		"LI",
		"MAIN",
		"MENU",
		"NAV",
		"NOFRAMES",
		"NOSCRIPT",
		"OL",
		"OUTPUT",
		"P",
		"PRE",
		"SECTION",
		"TABLE",
		"TBODY",
		"TD",
		"TFOOT",
		"TH",
		"THEAD",
		"TR",
		"UL",
	];

	function isBlock(node) {
		return is(node, blockElements);
	}

	var voidElements = [
		"AREA",
		"BASE",
		"BR",
		"COL",
		"COMMAND",
		"EMBED",
		"HR",
		"IMG",
		"INPUT",
		"KEYGEN",
		"LINK",
		"META",
		"PARAM",
		"SOURCE",
		"TRACK",
		"WBR",
	];

	function isVoid(node) {
		return is(node, voidElements);
	}

	function hasVoid(node) {
		return has(node, voidElements);
	}

	var meaningfulWhenBlankElements = [
		"A",
		"TABLE",
		"THEAD",
		"TBODY",
		"TFOOT",
		"TH",
		"TD",
		"IFRAME",
		"SCRIPT",
		"AUDIO",
		"VIDEO",
	];

	function isMeaningfulWhenBlank(node) {
		return is(node, meaningfulWhenBlankElements);
	}

	function hasMeaningfulWhenBlank(node) {
		return has(node, meaningfulWhenBlankElements);
	}

	function is(node, tagNames) {
		return tagNames.indexOf(node.nodeName) >= 0;
	}

	function has(node, tagNames) {
		return (
			node.getElementsByTagName &&
			tagNames.some(function (tagName) {
				return node.getElementsByTagName(tagName).length;
			})
		);
	}

	var markdownEscapes = [
		[/\\/g, "\\\\"],
		[/\*/g, "\\*"],
		[/^-/g, "\\-"],
		[/^\+ /g, "\\+ "],
		[/^(=+)/g, "\\$1"],
		[/^(#{1,6}) /g, "\\$1 "],
		[/`/g, "\\`"],
		[/^~~~/g, "\\~~~"],
		[/\[/g, "\\["],
		[/\]/g, "\\]"],
		[/^>/g, "\\>"],
		[/_/g, "\\_"],
		[/^(\d+)\. /g, "$1\\. "],
	];

	function escapeMarkdown(string) {
		return markdownEscapes.reduce(function (accumulator, escape) {
			return accumulator.replace(escape[0], escape[1]);
		}, string);
	}

	var rules = {};
	rules.paragraph = {
		filter: "p",
		replacement: function (content) {
			return (
				`

` +
				content +
				`

`
			);
		},
	};
	rules.lineBreak = {
		filter: "br",
		replacement: function (content, node, options) {
			return (
				options.br +
				`
`
			);
		},
	};
	rules.heading = {
		filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
		replacement: function (content, node, options) {
			var hLevel = Number(node.nodeName.charAt(1));
			if (options.headingStyle === "setext" && hLevel < 3) {
				var underline = repeat(hLevel === 1 ? "=" : "-", content.length);
				return (
					`

` +
					content +
					`
` +
					underline +
					`

`
				);
			} else {
				return (
					`

` +
					repeat("#", hLevel) +
					" " +
					content +
					`

`
				);
			}
		},
	};
	rules.blockquote = {
		filter: "blockquote",
		replacement: function (content) {
			content = trimNewlines(content).replace(/^/gm, "> ");
			return (
				`

` +
				content +
				`

`
			);
		},
	};
	rules.list = {
		filter: ["ul", "ol"],
		replacement: function (content, node) {
			var parent = node.parentNode;
			if (parent.nodeName === "LI" && parent.lastElementChild === node) {
				return (
					`
` + content
				);
			} else {
				return (
					`

` +
					content +
					`

`
				);
			}
		},
	};
	rules.listItem = {
		filter: "li",
		replacement: function (content, node, options) {
			var prefix = options.bulletListMarker + "   ";
			var parent = node.parentNode;
			if (parent.nodeName === "OL") {
				var start = parent.getAttribute("start");
				var index = Array.prototype.indexOf.call(parent.children, node);
				prefix = (start ? Number(start) + index : index + 1) + ".  ";
			}
			var isParagraph = /\n$/.test(content);
			content =
				trimNewlines(content) +
				(isParagraph
					? `
`
					: "");
			content = content.replace(
				/\n/gm,
				`
` + " ".repeat(prefix.length),
			);
			return (
				prefix +
				content +
				(node.nextSibling
					? `
`
					: "")
			);
		},
	};
	rules.indentedCodeBlock = {
		filter: function (node, options) {
			return (
				options.codeBlockStyle === "indented" &&
				node.nodeName === "PRE" &&
				node.firstChild &&
				node.firstChild.nodeName === "CODE"
			);
		},
		replacement: function (content, node, options) {
			return (
				`

    ` +
				node.firstChild.textContent.replace(
					/\n/g,
					`
    `,
				) +
				`

`
			);
		},
	};
	rules.fencedCodeBlock = {
		filter: function (node, options) {
			return (
				options.codeBlockStyle === "fenced" &&
				node.nodeName === "PRE" &&
				node.firstChild &&
				node.firstChild.nodeName === "CODE"
			);
		},
		replacement: function (content, node, options) {
			var className = node.firstChild.getAttribute("class") || "";
			var language = (className.match(/language-(\S+)/) || [null, ""])[1];
			var code = node.firstChild.textContent;
			var fenceChar = options.fence.charAt(0);
			var fenceSize = 3;
			var fenceInCodeRegex = new RegExp("^" + fenceChar + "{3,}", "gm");
			var match;
			while ((match = fenceInCodeRegex.exec(code))) {
				if (match[0].length >= fenceSize) {
					fenceSize = match[0].length + 1;
				}
			}
			var fence = repeat(fenceChar, fenceSize);
			return (
				`

` +
				fence +
				language +
				`
` +
				code.replace(/\n$/, "") +
				`
` +
				fence +
				`

`
			);
		},
	};
	rules.horizontalRule = {
		filter: "hr",
		replacement: function (content, node, options) {
			return (
				`

` +
				options.hr +
				`

`
			);
		},
	};
	rules.inlineLink = {
		filter: function (node, options) {
			return options.linkStyle === "inlined" && node.nodeName === "A" && node.getAttribute("href");
		},
		replacement: function (content, node) {
			var href = escapeLinkDestination(node.getAttribute("href"));
			var title = escapeLinkTitle(cleanAttribute(node.getAttribute("title")));
			var titlePart = title ? ' "' + title + '"' : "";
			return "[" + content + "](" + href + titlePart + ")";
		},
	};
	rules.referenceLink = {
		filter: function (node, options) {
			return options.linkStyle === "referenced" && node.nodeName === "A" && node.getAttribute("href");
		},
		replacement: function (content, node, options) {
			var href = escapeLinkDestination(node.getAttribute("href"));
			var title = cleanAttribute(node.getAttribute("title"));
			if (title) title = ' "' + escapeLinkTitle(title) + '"';
			var replacement;
			var reference;
			switch (options.linkReferenceStyle) {
				case "collapsed":
					replacement = "[" + content + "][]";
					reference = "[" + content + "]: " + href + title;
					break;
				case "shortcut":
					replacement = "[" + content + "]";
					reference = "[" + content + "]: " + href + title;
					break;
				default:
					var id = this.references.length + 1;
					replacement = "[" + content + "][" + id + "]";
					reference = "[" + id + "]: " + href + title;
			}
			this.references.push(reference);
			return replacement;
		},
		references: [],
		append: function (options) {
			var references = "";
			if (this.references.length) {
				references =
					`

` +
					this.references.join(`
`) +
					`

`;
				this.references = [];
			}
			return references;
		},
	};
	rules.emphasis = {
		filter: ["em", "i"],
		replacement: function (content, node, options) {
			if (!content.trim()) return "";
			return options.emDelimiter + content + options.emDelimiter;
		},
	};
	rules.strong = {
		filter: ["strong", "b"],
		replacement: function (content, node, options) {
			if (!content.trim()) return "";
			return options.strongDelimiter + content + options.strongDelimiter;
		},
	};
	rules.code = {
		filter: function (node) {
			var hasSiblings = node.previousSibling || node.nextSibling;
			var isCodeBlock = node.parentNode.nodeName === "PRE" && !hasSiblings;
			return node.nodeName === "CODE" && !isCodeBlock;
		},
		replacement: function (content) {
			if (!content) return "";
			content = content.replace(/\r?\n|\r/g, " ");
			var extraSpace = /^`|^ .*?[^ ].* $|`$/.test(content) ? " " : "";
			var delimiter = "`";
			var matches = content.match(/`+/gm) || [];
			while (matches.indexOf(delimiter) !== -1) delimiter = delimiter + "`";
			return delimiter + extraSpace + content + extraSpace + delimiter;
		},
	};
	rules.image = {
		filter: "img",
		replacement: function (content, node) {
			var alt = escapeMarkdown(cleanAttribute(node.getAttribute("alt")));
			var src = escapeLinkDestination(node.getAttribute("src") || "");
			var title = cleanAttribute(node.getAttribute("title"));
			var titlePart = title ? ' "' + escapeLinkTitle(title) + '"' : "";
			return src ? "![" + alt + "]" + "(" + src + titlePart + ")" : "";
		},
	};

	function cleanAttribute(attribute) {
		return attribute
			? attribute.replace(
					/(\n+\s*)+/g,
					`
`,
				)
			: "";
	}

	function escapeLinkDestination(destination) {
		var escaped = destination.replace(/([<>()])/g, "\\$1");
		return escaped.indexOf(" ") >= 0 ? "<" + escaped + ">" : escaped;
	}

	function escapeLinkTitle(title) {
		return title.replace(/"/g, '\\"');
	}

	function Rules(options) {
		this.options = options;
		this._keep = [];
		this._remove = [];
		this.blankRule = {
			replacement: options.blankReplacement,
		};
		this.keepReplacement = options.keepReplacement;
		this.defaultRule = {
			replacement: options.defaultReplacement,
		};
		this.array = [];
		for (var key in options.rules) this.array.push(options.rules[key]);
	}

	Rules.prototype = {
		add: function (key, rule) {
			this.array.unshift(rule);
		},
		keep: function (filter) {
			this._keep.unshift({
				filter,
				replacement: this.keepReplacement,
			});
		},
		remove: function (filter) {
			this._remove.unshift({
				filter,
				replacement: function () {
					return "";
				},
			});
		},
		forNode: function (node) {
			if (node.isBlank) return this.blankRule;
			var rule;
			if ((rule = findRule(this.array, node, this.options))) return rule;
			if ((rule = findRule(this._keep, node, this.options))) return rule;
			if ((rule = findRule(this._remove, node, this.options))) return rule;
			return this.defaultRule;
		},
		forEach: function (fn) {
			for (var i = 0; i < this.array.length; i++) fn(this.array[i], i);
		},
	};

	function findRule(rules, node, options) {
		for (var i = 0; i < rules.length; i++) {
			var rule = rules[i];
			if (filterValue(rule, node, options)) return rule;
		}
		return;
	}

	function filterValue(rule, node, options) {
		var filter = rule.filter;
		if (typeof filter === "string") {
			if (filter === node.nodeName.toLowerCase()) return true;
		} else if (Array.isArray(filter)) {
			if (filter.indexOf(node.nodeName.toLowerCase()) > -1) return true;
		} else if (typeof filter === "function") {
			if (filter.call(rule, node, options)) return true;
		} else {
			throw new TypeError("`filter` needs to be a string, array, or function");
		}
	}

	function collapseWhitespace(options) {
		var element = options.element;
		var isBlock = options.isBlock;
		var isVoid = options.isVoid;
		var isPre =
			options.isPre ||
			function (node) {
				return node.nodeName === "PRE";
			};
		if (!element.firstChild || isPre(element)) return;
		var prevText = null;
		var keepLeadingWs = false;
		var prev = null;
		var node = next(prev, element, isPre);
		while (node !== element) {
			if (node.nodeType === 3 || node.nodeType === 4) {
				var text = node.data.replace(/[ \r\n\t]+/g, " ");
				if ((!prevText || / $/.test(prevText.data)) && !keepLeadingWs && text[0] === " ") {
					text = text.substr(1);
				}
				if (!text) {
					node = remove(node);
					continue;
				}
				node.data = text;
				prevText = node;
			} else if (node.nodeType === 1) {
				if (isBlock(node) || node.nodeName === "BR") {
					if (prevText) {
						prevText.data = prevText.data.replace(/ $/, "");
					}
					prevText = null;
					keepLeadingWs = false;
				} else if (isVoid(node) || isPre(node)) {
					prevText = null;
					keepLeadingWs = true;
				} else if (prevText) {
					keepLeadingWs = false;
				}
			} else {
				node = remove(node);
				continue;
			}
			var nextNode = next(prev, node, isPre);
			prev = node;
			node = nextNode;
		}
		if (prevText) {
			prevText.data = prevText.data.replace(/ $/, "");
			if (!prevText.data) {
				remove(prevText);
			}
		}
	}

	function remove(node) {
		var next = node.nextSibling || node.parentNode;
		node.parentNode.removeChild(node);
		return next;
	}

	function next(prev, current, isPre) {
		if ((prev && prev.parentNode === current) || isPre(current)) {
			return current.nextSibling || current.parentNode;
		}
		return current.firstChild || current.nextSibling || current.parentNode;
	}

	var root = typeof window !== "undefined" ? window : {};

	function canParseHTMLNatively() {
		var Parser = root.DOMParser;
		var canParse = false;
		try {
			if (new Parser().parseFromString("", "text/html")) {
				canParse = true;
			}
		} catch (e) {
		}
		return canParse;
	}

	function createHTMLParser() {
		var Parser = function () {
		};
		{
			if (shouldUseActiveX()) {
				Parser.prototype.parseFromString = function (string) {
					var doc = new window.ActiveXObject("htmlfile");
					doc.designMode = "on";
					doc.open();
					doc.write(string);
					doc.close();
					return doc;
				};
			} else {
				Parser.prototype.parseFromString = function (string) {
					var doc = document.implementation.createHTMLDocument("");
					doc.open();
					doc.write(string);
					doc.close();
					return doc;
				};
			}
		}
		return Parser;
	}

	function shouldUseActiveX() {
		var useActiveX = false;
		try {
			document.implementation.createHTMLDocument("").open();
		} catch (e) {
			if (root.ActiveXObject) useActiveX = true;
		}
		return useActiveX;
	}

	var HTMLParser = canParseHTMLNatively() ? root.DOMParser : createHTMLParser();

	function RootNode(input, options) {
		var root;
		if (typeof input === "string") {
			var doc = htmlParser().parseFromString(
				'<x-turndown id="turndown-root">' + input + "</x-turndown>",
				"text/html",
			);
			root = doc.getElementById("turndown-root");
		} else {
			root = input.cloneNode(true);
		}
		collapseWhitespace({
			element: root,
			isBlock,
			isVoid,
			isPre: options.preformattedCode ? isPreOrCode : null,
		});
		return root;
	}

	var _htmlParser;

	function htmlParser() {
		_htmlParser = _htmlParser || new HTMLParser();
		return _htmlParser;
	}

	function isPreOrCode(node) {
		return node.nodeName === "PRE" || node.nodeName === "CODE";
	}

	function Node2(node, options) {
		node.isBlock = isBlock(node);
		node.isCode = node.nodeName === "CODE" || node.parentNode.isCode;
		node.isBlank = isBlank(node);
		node.flankingWhitespace = flankingWhitespace(node, options);
		return node;
	}

	function isBlank(node) {
		return (
			!isVoid(node) &&
			!isMeaningfulWhenBlank(node) &&
			/^\s*$/i.test(node.textContent) &&
			!hasVoid(node) &&
			!hasMeaningfulWhenBlank(node)
		);
	}

	function flankingWhitespace(node, options) {
		if (node.isBlock || (options.preformattedCode && node.isCode)) {
			return {
				leading: "",
				trailing: "",
			};
		}
		var edges = edgeWhitespace(node.textContent);
		if (edges.leadingAscii && isFlankedByWhitespace("left", node, options)) {
			edges.leading = edges.leadingNonAscii;
		}
		if (edges.trailingAscii && isFlankedByWhitespace("right", node, options)) {
			edges.trailing = edges.trailingNonAscii;
		}
		return {
			leading: edges.leading,
			trailing: edges.trailing,
		};
	}

	function edgeWhitespace(string) {
		var m = string.match(/^(([ \t\r\n]*)(\s*))(?:(?=\S)[\s\S]*\S)?((\s*?)([ \t\r\n]*))$/);
		return {
			leading: m[1],
			leadingAscii: m[2],
			leadingNonAscii: m[3],
			trailing: m[4],
			trailingNonAscii: m[5],
			trailingAscii: m[6],
		};
	}

	function isFlankedByWhitespace(side, node, options) {
		var sibling;
		var regExp;
		var isFlanked;
		if (side === "left") {
			sibling = node.previousSibling;
			regExp = / $/;
		} else {
			sibling = node.nextSibling;
			regExp = /^ /;
		}
		if (sibling) {
			if (sibling.nodeType === 3) {
				isFlanked = regExp.test(sibling.nodeValue);
			} else if (options.preformattedCode && sibling.nodeName === "CODE") {
				isFlanked = false;
			} else if (sibling.nodeType === 1 && !isBlock(sibling)) {
				isFlanked = regExp.test(sibling.textContent);
			}
		}
		return isFlanked;
	}

	var reduce = Array.prototype.reduce;

	function TurndownService(options) {
		if (!(this instanceof TurndownService)) return new TurndownService(options);
		var defaults = {
			rules,
			headingStyle: "setext",
			hr: "* * *",
			bulletListMarker: "*",
			codeBlockStyle: "indented",
			fence: "```",
			emDelimiter: "_",
			strongDelimiter: "**",
			linkStyle: "inlined",
			linkReferenceStyle: "full",
			br: "  ",
			preformattedCode: false,
			blankReplacement: function (content, node) {
				return node.isBlock
					? `

`
					: "";
			},
			keepReplacement: function (content, node) {
				return node.isBlock
					? `

` +
							node.outerHTML +
							`

`
					: node.outerHTML;
			},
			defaultReplacement: function (content, node) {
				return node.isBlock
					? `

` +
							content +
							`

`
					: content;
			},
		};
		this.options = extend({}, defaults, options);
		this.rules = new Rules(this.options);
	}

	TurndownService.prototype = {
		turndown: function (input) {
			if (!canConvert(input)) {
				throw new TypeError(input + " is not a string, or an element/document/fragment node.");
			}
			if (input === "") return "";
			var output = process.call(this, new RootNode(input, this.options));
			return postProcess.call(this, output);
		},
		use: function (plugin) {
			if (Array.isArray(plugin)) {
				for (var i = 0; i < plugin.length; i++) this.use(plugin[i]);
			} else if (typeof plugin === "function") {
				plugin(this);
			} else {
				throw new TypeError("plugin must be a Function or an Array of Functions");
			}
			return this;
		},
		addRule: function (key, rule) {
			this.rules.add(key, rule);
			return this;
		},
		keep: function (filter) {
			this.rules.keep(filter);
			return this;
		},
		remove: function (filter) {
			this.rules.remove(filter);
			return this;
		},
		escape: function (string) {
			return escapeMarkdown(string);
		},
	};

	function process(parentNode) {
		var self = this;
		return reduce.call(
			parentNode.childNodes,
			function (output, node) {
				node = new Node2(node, self.options);
				var replacement = "";
				if (node.nodeType === 3) {
					replacement = node.isCode ? node.nodeValue : self.escape(node.nodeValue);
				} else if (node.nodeType === 1) {
					replacement = replacementForNode.call(self, node);
				}
				join(output, replacement);
				return output;
			},
			[],
		);
	}

	function postProcess(output) {
		var self = this;
		this.rules.forEach(function (rule) {
			if (typeof rule.append === "function") {
				join(output, rule.append(self.options));
			}
		});
		return output
			.join("")
			.replace(/^[\t\r\n]+/, "")
			.replace(/[\t\r\n\s]+$/, "");
	}

	function replacementForNode(node) {
		var rule = this.rules.forNode(node);
		var content = process.call(this, node).join("");
		var whitespace = node.flankingWhitespace;
		if (whitespace.leading || whitespace.trailing) content = content.trim();
		return whitespace.leading + rule.replacement(content, node, this.options) + whitespace.trailing;
	}

	function join(output, replacement) {
		var tail = output.pop() || "";
		var s1 = trimTrailingNewlines(tail);
		var s2 = trimLeadingNewlines(replacement);
		var nls = Math.max(tail.length - s1.length, replacement.length - s2.length);
		var separator = `

`.substring(0, nls);
		if (s1) output.push(s1);
		if (separator) output.push(separator);
		if (s2) output.push(s2);
	}

	function canConvert(input) {
		return (
			input != null &&
			(typeof input === "string" ||
				(input.nodeType && (input.nodeType === 1 || input.nodeType === 9 || input.nodeType === 11)))
		);
	}

	// ../node_modules/.bun/turndown-plugin-gfm@1.0.2/node_modules/turndown-plugin-gfm/lib/turndown-plugin-gfm.es.js
	var highlightRegExp = /highlight-(?:text|source)-([a-z0-9]+)/;

	function highlightedCodeBlock(turndownService) {
		turndownService.addRule("highlightedCodeBlock", {
			filter: function (node) {
				var firstChild = node.firstChild;
				return (
					node.nodeName === "DIV" &&
					highlightRegExp.test(node.className) &&
					firstChild &&
					firstChild.nodeName === "PRE"
				);
			},
			replacement: function (content, node, options) {
				var className = node.className || "";
				var language = (className.match(highlightRegExp) || [null, ""])[1];
				return (
					`

` +
					options.fence +
					language +
					`
` +
					node.firstChild.textContent +
					`
` +
					options.fence +
					`

`
				);
			},
		});
	}

	function strikethrough(turndownService) {
		turndownService.addRule("strikethrough", {
			filter: ["del", "s", "strike"],
			replacement: function (content) {
				return "~" + content + "~";
			},
		});
	}

	var indexOf = Array.prototype.indexOf;
	var every = Array.prototype.every;
	var rules2 = {};
	rules2.tableCell = {
		filter: ["th", "td"],
		replacement: function (content, node) {
			return cell(content, node);
		},
	};
	rules2.tableRow = {
		filter: "tr",
		replacement: function (content, node) {
			var borderCells = "";
			var alignMap = {left: ":--", right: "--:", center: ":-:"};
			if (isHeadingRow(node)) {
				for (var i = 0; i < node.childNodes.length; i++) {
					var border = "---";
					var align = (node.childNodes[i].getAttribute("align") || "").toLowerCase();
					if (align) border = alignMap[align] || border;
					borderCells += cell(border, node.childNodes[i]);
				}
			}
			return (
				`
` +
				content +
				(borderCells
					? `
` + borderCells
					: "")
			);
		},
	};
	rules2.table = {
		filter: function (node) {
			return node.nodeName === "TABLE" && isHeadingRow(node.rows[0]);
		},
		replacement: function (content) {
			content = content.replace(
				`

`,
				`
`,
			);
			return (
				`

` +
				content +
				`

`
			);
		},
	};
	rules2.tableSection = {
		filter: ["thead", "tbody", "tfoot"],
		replacement: function (content) {
			return content;
		},
	};

	function isHeadingRow(tr) {
		var parentNode = tr.parentNode;
		return (
			parentNode.nodeName === "THEAD" ||
			(parentNode.firstChild === tr &&
				(parentNode.nodeName === "TABLE" || isFirstTbody(parentNode)) &&
				every.call(tr.childNodes, function (n) {
					return n.nodeName === "TH";
				}))
		);
	}

	function isFirstTbody(element) {
		var previousSibling = element.previousSibling;
		return (
			element.nodeName === "TBODY" &&
			(!previousSibling || (previousSibling.nodeName === "THEAD" && /^\s*$/i.test(previousSibling.textContent)))
		);
	}

	function cell(content, node) {
		var index = indexOf.call(node.parentNode.childNodes, node);
		var prefix = " ";
		if (index === 0) prefix = "| ";
		return prefix + content + " |";
	}

	function tables(turndownService) {
		turndownService.keep(function (node) {
			return node.nodeName === "TABLE" && !isHeadingRow(node.rows[0]);
		});
		for (var key in rules2) turndownService.addRule(key, rules2[key]);
	}

	function taskListItems(turndownService) {
		turndownService.addRule("taskListItems", {
			filter: function (node) {
				return node.type === "checkbox" && node.parentNode.nodeName === "LI";
			},
			replacement: function (content, node) {
				return (node.checked ? "[x]" : "[ ]") + " ";
			},
		});
	}

	function gfm(turndownService) {
		turndownService.use([highlightedCodeBlock, strikethrough, tables, taskListItems]);
	}

	// CpToolkit/src/adapters/statement/statement-converter.ts
	var isElement = (node) => node.nodeType === Node.ELEMENT_NODE;

	function texOf(element, fallback) {
		const annotation = element.querySelector('annotation[encoding="application/x-tex"]');
		const attribute = element.getAttribute("data-tex") ?? element.getAttribute("aria-label");
		return (annotation?.textContent ?? attribute ?? fallback).trim();
	}

	function inlineMath(element, fallback) {
		return `$${texOf(element, fallback)}$`;
	}

	function displayMath(element) {
		return `$$
${texOf(element, "")}
$$`;
	}

	function codeOf(pre) {
		return preText(pre, (element) => {
			if (element.classList.contains("katex-display")) return displayMath(element);
			if (element.tagName !== "VAR" && !element.classList.contains("katex")) return null;
			return inlineMath(element, element.textContent ?? "");
		}).trim();
	}

	function hasClass(node, className) {
		return isElement(node) && node.classList.contains(className);
	}

	function createTurndown() {
		const service = new TurndownService({headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-"});
		service.use(gfm);
		service.remove(["script", "style", "noscript"]);
		service.addRule("math", {
			filter: (node) => node.nodeName === "VAR" || hasClass(node, "katex"),
			replacement: (content, node) => (isElement(node) ? inlineMath(node, content) : content),
		});
		service.addRule("displayMath", {
			filter: (node) => hasClass(node, "katex-display"),
			replacement: (content, node) =>
				isElement(node)
					? `

${displayMath(node)}

`
					: content,
		});
		service.addRule("pre", {
			filter: "pre",
			replacement: (_content, node) => `
\`\`\`text
${codeOf(node)}
\`\`\`
`,
		});
		service.addRule("listItem", {
			filter: "li",
			replacement(content, node, options) {
				const body = content
					.replace(/^\n+/, "")
					.replace(
						/\n+$/,
						`
`,
					)
					.replace(
						/\n/gm,
						`
  `,
					);
				const parent = node.parentElement;
				let prefix = `${options.bulletListMarker} `;
				if (parent?.nodeName === "OL" && isElement(node)) {
					const start = Number(parent.getAttribute("start") ?? 1);
					prefix = `${start + [...parent.children].indexOf(node)}. `;
				}
				return (
					prefix +
					body +
					(node.nextSibling &&
					!body.endsWith(`
`)
						? `
`
						: "")
				);
			},
		});
		return service;
	}

	var BLOCK_TAGS = new Set(["P", "DIV", "UL", "OL", "SECTION"]);
	var IGNORED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT"]);

	function plainTextOf(node) {
		if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
		if (!isElement(node)) return "";
		const tag = node.tagName;
		if (IGNORED_TAGS.has(tag)) return "";
		if (tag === "BR")
			return `
`;
		if (hasClass(node, "katex-display"))
			return `
${displayMath(node)}
`;
		if (tag === "VAR" || hasClass(node, "katex")) return inlineMath(node, node.textContent ?? "");
		if (tag === "CODE") return `\`${node.textContent ?? ""}\``;
		if (tag === "PRE")
			return `
${codeOf(node)}
`;
		const inner = [...node.childNodes].map(plainTextOf).join("");
		if (tag === "H3")
			return `【${inner.trim()}】
`;
		if (tag === "LI")
			return `
- ${inner.trim()}
`;
		return BLOCK_TAGS.has(tag)
			? `
${inner}
`
			: inner;
	}

	function toHtmlElement(target) {
		if (target instanceof HTMLElement) return target;
		throw new TypeError("A page element is required.");
	}

	class TurndownStatementConverter {
		turndown = createTurndown();

		toMarkdown(element) {
			return this.turndown.turndown(toHtmlElement(element));
		}

		toPlainText(element) {
			return [...toHtmlElement(element).childNodes]
				.map(plainTextOf)
				.join("")
				.replace(
					/\n{3,}/g,
					`

`,
				)
				.trim();
		}
	}

	// CpToolkit/src/application/feature/definition.ts
	function defineFeature(definition) {
		return {
			id: definition.id,
			title: definition.title,
			description: definition.description,
			category: definition.category,
			defaultEnabled: definition.defaultEnabled,
			routes: definition.routes,
			phase: definition.phase,
			options: definition.options,
			liveOptions: definition.liveOptions ?? [],
			preload: definition.preload,
			live: definition.live === true,
			async run(storedOptions, services) {
				const options = normalizeOptions(definition.options, storedOptions);
				const context = Object.assign(Object.create(services), {options});
				return (await definition.start(context)) ?? undefined;
			},
		};
	}

	// CpToolkit/src/features/local-runner/index.ts
	var localRunner = defineFeature({
		...localRunnerSettings,
		title: "localRunner.title",
		description: "localRunner.description",
		category: "category.execution",
		routes: [
			"atcoder:contest",
			"codeforces:page",
			"yukicoder:problem",
			"aoj:page",
			"libraryChecker:page",
			"paiza:page",
		],
		phase: "ready",
		live: true,
		start() {
			return () => {
				return;
			};
		},
	});

	// CpToolkit/src/app/container.ts
	function createTranslate() {
		return createTranslator(detectLocale);
	}

	function createServices(page, settings, logger, openSettings) {
		const state = new GmKeyValueStore();
		const http = new GmHttpClient();
		const site = new SameOriginHttpClient();
		const scripts = new ElementScriptLoader();
		const bridge = new UnsafeWindowPageBridge();
		const editors = new PageCodeEditorLocator(page?.judge.id);
		const localRunnerEndpoint = () => {
			const {id, defaultEnabled, options} = localRunner;
			if (!settings.isEnabled(id, defaultEnabled)) return null;
			return String(normalizeOptions(options, settings.storedOptions(id)).url);
		};
		const localRunner2 = new LocalRunnerClient(http, localRunnerEndpoint);
		let judgeSite = null;
		const getJudgeSite = () => {
			judgeSite ??= createJudgeSite(page?.judge.id, bridge, site, http);
			return judgeSite;
		};
		const forms = new Map();
		const getSubmissionForm = (target) => {
			let form = forms.get(target);
			if (!form) {
				form = createSubmissionForm(target, {judgeId: page?.judge.id, bridge, judgeSite: getJudgeSite});
				forms.set(target, form);
			}
			return form;
		};
		let contestTasks = null;
		const loadTasks = async () => {
			const judgeId = page?.judge.id;
			const contestId = contestIdOf(location.pathname);
			if (judgeId === "atcoder" && contestId) {
				return loadContestTasks(contestId, {
					site,
					state,
					parse: parseAtCoderTaskPage,
					cacheDays: contestCatalog.taskCacheDays,
					locale: detectLocale(),
					...(page?.routeIds.has("atcoder:tasks") && {readCurrent: () => parseAtCoderTaskPage(document)}),
				});
			}
			const contestPage = contestPagesOf(judgeId, location.pathname)?.tasks;
			if (judgeId !== "codeforces" || !contestPage) return null;
			const response = await site.send({url: contestPage});
			return response.status === 200 ? parseCodeforcesContestPage(response.text) : null;
		};
		const getContestTasks = () => {
			contestTasks ??= loadTasks().catch((error) => {
				logger.debug("Could not load the tasks of the contest", error);
				return null;
			});
			contestTasks.then((tasks) => {
				if (!tasks?.length) contestTasks = null;
			});
			return contestTasks;
		};
		let providers = null;
		const getProviders = () => {
			providers ??= [
				new LocalRunnerProvider(localRunner2),
				new AtCoderRunnerProvider(site, getJudgeSite),
				new TextRunnerProvider(),
				new PyodideRunnerProvider(),
				new ScriptRunnerProvider(),
				...runnerCatalog.servers.map((server) => new PublicServerRunnerProvider(http, server)),
				new PaizaRunnerProvider(http),
				new WandboxRunnerProvider(http, state),
			];
			return providers;
		};
		let converter = null;
		let graph = null;
		const ticker = new WorkerTicker();
		const resultSource = () =>
			createResultSource(page?.judge ?? null, {
				site,
				http,
				state,
				ticker: () => ticker,
				onAtCoderSubmissionList: () => page?.routeIds.has("atcoder:submissions") ?? false,
			});
		return {
			translate: createTranslate(),
			locale: detectLocale,
			isOnRoute: (route) => page?.routeIds.has(route) ?? false,
			judge: page?.judge ?? null,
			logger,
			state,
			clipboard: new GmClipboard(),
			notifier: new GmNotifier(),
			ticker,
			http,
			site,
			scripts,
			page: bridge,
			editors,
			paste: new PastePipeline(editors, logger),
			localRunner: localRunner2,
			runners: new RunnerCatalogService(
				getProviders,
				runnerCatalog.order,
				runnerCatalog.maxRetry,
				(target, language) => createEndpointRunner(http, target, language),
				(family) => defaultRunnerOrder(family, page?.judge.id),
				new RunnerFailures(state),
				logger,
			),
			storedOptions: (featureId) => settings.storedOptions(featureId),
			judgeSite: getJudgeSite,
			submissionForm: getSubmissionForm,
			resultSource,
			siteNotice: () => createSiteNoticeSource(page?.judge.id, site),
			shortcuts: new ShortcutActions(),
			samples: () =>
				readPageSamples(page?.judge.id, getJudgeSite).catch((error) => {
					logger.debug("Could not read the samples", error);
					return [];
				}),
			watchSampleBlocks: (listener) => watchSampleBlocks(page?.judge.id, listener),
			watchLanguagePicker: (listener) => watchLanguagePicker(page?.judge.id, bridge, listener),
			contestTasks: getContestTasks,
			openSettings,
			get statementConverter() {
				converter ??= new TurndownStatementConverter();
				return converter;
			},
			get ratingGraph() {
				graph ??= new CreateJsRatingGraph();
				return graph;
			},
		};
	}

	// CpToolkit/src/features/average-result/index.ts
	var COLUMN_COUNT = 4;
	var MIN_TABLES_WITH_CASES = 5;
	var MIN_CASES = 2;

	function readCase(row) {
		const [, status, time, memory] = row.querySelectorAll("td");
		return {
			status: status?.textContent?.trim() ?? "",
			timeMs: Number.parseInt(time?.textContent ?? "", 10) || 0,
			memoryKb: Number.parseInt(memory?.textContent ?? "", 10) || 0,
		};
	}

	var averageResult = defineFeature({
		id: "average-result",
		title: "averageResult.title",
		description: "averageResult.description",
		category: "category.submission",
		defaultEnabled: true,
		routes: ["atcoder:submissionDetail"],
		phase: "ready",
		options: {},
		live: true,
		start({translate}) {
			const tables = [...document.querySelectorAll("table")];
			const body = tables.at(-1)?.querySelector("tbody");
			const rows = [...(body?.querySelectorAll("tr") ?? [])];
			const isCaseTable = rows.every((row) => row.querySelectorAll("td").length === COLUMN_COUNT);
			const hasCases = tables.length >= MIN_TABLES_WITH_CASES && rows.length >= MIN_CASES && isCaseTable;
			if (!body || !hasCases)
				return () => {
					return;
				};
			const {accepted, total, averageTimeMs, averageMemoryKb, timeIsLowerBound} = summarizeJudgeCases(
				rows.map(readCase),
			);
			const allAccepted = accepted === total;
			const row = h(
				"tr",
				{},
				h("td", {className: "text-center"}, h("b", {textContent: translate("averageResult.average")})),
				h(
					"td",
					{className: "text-center"},
					h("span", {
						className: `label ${allAccepted ? "label-success" : "label-warning"}`,
						textContent: `${accepted}/${total}`,
					}),
				),
				h("td", {className: "text-right", textContent: `${averageTimeMs}${timeIsLowerBound ? "+" : ""} ms`}),
				h("td", {className: "text-right", textContent: `${averageMemoryKb} KiB`}),
			);
			body.prepend(row);
			return () => row.remove();
		},
	});

	// CpToolkit/src/domain/contest/permanent.ts
	var MAX_CONTEST_MS = 30 * 24 * 60 * 60 * 1000;

	function isPermanentContest({startMs, endMs}) {
		return endMs - startMs > MAX_CONTEST_MS;
	}

	// CpToolkit/src/application/contest/clarification-counter.ts
	var SEEN_KEY = "clar-notifier:seen";
	var isSeenCounts = isRecordOf(isNumber);

	class ClarificationCounter {
		state;

		constructor(state) {
			this.state = state;
		}

		update(contestId, count) {
			const seen = readStored(this.state, SEEN_KEY, isSeenCounts, {});
			const previous = seen[contestId] ?? 0;
			if (count !== previous) this.state.set(SEEN_KEY, {...seen, [contestId]: count});
			return Math.max(count - previous, 0);
		}
	}

	// CpToolkit/src/application/polling/poll-reservation.ts
	class PollReservation {
		name;
		deadline;

		constructor(feature) {
			this.name = `cp-toolkit:${feature}:nextPoll`;
			this.deadline = new SharedDeadline(this.name);
		}

		isDue(now) {
			return now >= this.deadline.read();
		}

		claim(now, intervalMs, canStart) {
			return withTabLock(this.name, () => {
				const time = now();
				if (!this.isDue(time) || !canStart()) return false;
				this.deadline.save(time + intervalMs);
				return true;
			});
		}

		postpone(until) {
			if (until > this.deadline.read()) this.deadline.save(until);
		}
	}

	// CpToolkit/src/features/clar-notifier/index.ts
	var POLL_INTERVAL_MS2 = 60 * 1000;
	var TICK_INTERVAL_MS = 5000;
	var START_DELAY_MS = 5 * 60 * 1000;
	var START_SPREAD_MS = 60 * 1000;
	var BAND_COLOR = "#337ab7";
	var clarNotifier = defineFeature({
		id: "clar-notifier",
		title: "clarNotifier.title",
		description: "clarNotifier.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {
			desktop: option.boolean(true, "clarNotifier.desktop"),
			notification: featureToastPlaceOption,
		},
		live: true,
		start({options, logger, notifier, page, site, state, ticker, translate}) {
			const contestId = contestIdOf(location.pathname);
			const period = page.contestPeriod();
			const hasBadge = document.querySelector("#clar-badge") !== null;
			const ended = !period || page.serverNow() >= period.endMs;
			if (!contestId || ended || !hasBadge || isPermanentContest(period)) {
				return () => {
					return;
				};
			}
			const counter = new ClarificationCounter(state);
			const reservation = new PollReservation("clar-notifier");
			let stopped = false;
			const beginAt = period.startMs + START_DELAY_MS + Math.random() * START_SPREAD_MS;
			const check = async () => {
				if (
					!(await reservation.claim(
						() => page.serverNow(),
						POLL_INTERVAL_MS2,
						() => !stopped,
					))
				)
					return;
				const response = await site.send({url: buildAtCoderClarificationCountUrl(contestId, period.startMs)});
				const count = safeJsonParse(response.text, null);
				if (response.status !== 200 || typeof count !== "number") return;
				const added = counter.update(contestId, count);
				if (added === 0) return;
				const url = buildAtCoderClarificationsUrl(contestId);
				const title = translate("clarNotifier.arrived").replace("{count}", String(added));
				const text = document.querySelector(".contest-title")?.textContent?.trim() ?? contestId;
				showToast({
					place: options.notification,
					title,
					detail: text,
					tone: "info",
					urgent: true,
					href: url,
					duration: "long",
				});
				if (options.desktop && !document.hasFocus()) {
					const badge = {text: translate("clarNotifier.badge"), color: BAND_COLOR};
					notifier.notify({title, text, badge, url, tag: `clar-notifier:${contestId}:${count}`});
				}
			};
			const stopTicker = ticker.start(TICK_INTERVAL_MS, () => {
				const now = page.serverNow();
				if (now >= period.endMs) stop();
				else if (now >= beginAt && reservation.isDue(now))
					check().catch((error) => logger.debug("Could not check the clarifications", error));
			});
			const stop = () => {
				stopped = true;
				stopTicker();
			};
			return stop;
		},
	});

	// CpToolkit/src/domain/contest/calendar.ts
	var GOOGLE_CALENDAR_URL = "https://calendar.google.com/calendar/render";

	function toCalendarTime(timeMs) {
		return new Date(timeMs).toISOString().replace(/[-:]|\.\d{3}/g, "");
	}

	function buildCalendarUrl({title, startMs, endMs, location: location2}) {
		const query = buildQueryString({
			action: "TEMPLATE",
			text: title,
			dates: `${toCalendarTime(startMs)}/${toCalendarTime(endMs)}`,
			location: location2,
		});
		return `${GOOGLE_CALENDAR_URL}?${query}`;
	}

	// CpToolkit/src/features/contest-calendar/contest-calendar.css
	var contest_calendar_default = `.cp-calendar-link {
	--cp-margin: 0 0 0 8px;
}
`;

	// CpToolkit/src/features/contest-calendar/index.ts
	var contestCalendar = defineFeature({
		id: "contest-calendar",
		title: "contestCalendar.title",
		description: "contestCalendar.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {},
		live: true,
		start({page, translate}) {
			const period = page.contestPeriod();
			const duration = document.querySelector("small.contest-duration");
			const contestLink = document.querySelector("a.contest-title");
			if (!period || !duration || !contestLink || page.serverNow() >= period.endMs)
				return () => {
					return;
				};
			const title = contestLink.textContent?.trim() ?? "";
			const icon = h("span", {className: "glyphicon glyphicon-calendar", ariaHidden: "true"});
			const link = h(
				"a",
				{
					className: `btn btn-default btn-xs cp-calendar-link cp-site-size ${PAGE_BUTTON_CLASS}`,
					href: buildCalendarUrl({title, ...period, location: contestLink.href}),
					target: "_blank",
					rel: "noopener noreferrer",
				},
				icon,
				` ${translate("contestCalendar.add")}`,
			);
			const style = injectStyle(contest_calendar_default);
			duration.append(link);
			return () => {
				link.remove();
				style.remove();
			};
		},
	});

	// CpToolkit/src/application/execution/runner-selection.ts
	var RUNNER_SELECTION_KEY = "easy-test:runner-selection";
	var PORTABLE_SELECTION = /^(local|atcoder|browser):/;

	class RunnerSelection {
		language;
		runners;
		state;
		settings;
		current = [];
		refreshing = Promise.resolve();
		requested;
		loaded = false;
		generation = 0;

		constructor(language, runners, state, settings = {}) {
			this.language = language;
			this.runners = runners;
			this.state = state;
			this.settings = settings;
		}

		get candidates() {
			return this.settings.external?.() === false
				? this.current.filter((runner) => this.allowed(runner.kind))
				: this.current;
		}

		get external() {
			return this.settings.external?.() !== false;
		}

		get retry() {
			return this.settings.retry?.() !== false;
		}

		get explicit() {
			const language = this.language();
			if (!language) return;
			const selections = this.selections();
			const legacy = selections[language.id];
			const saved =
				selections[this.key(language)] ?? (legacy && PORTABLE_SELECTION.test(legacy) ? legacy : undefined);
			if (saved?.startsWith("url:") && !this.order(language).some((target) => targetKey(target) === saved))
				return;
			if (saved && !this.allowed(saved.split(":")[0] === "atcoder" ? "judge" : saved.split(":")[0])) return;
			return saved;
		}

		get automatic() {
			return this.supported(this.settings.source?.() ?? "")[0];
		}

		get stale() {
			return this.requested !== this.signature();
		}

		supported(source, all = this.ordered()) {
			const supported = all.filter((runner) => runner.supports?.(source) !== false);
			return supported.length ? supported : all;
		}

		local() {
			const selected = this.explicit ?? this.automatic?.id;
			return this.current.find((runner) => runner.kind === "local" && runner.id === selected);
		}

		settled() {
			return this.refreshing;
		}

		ready(view) {
			if (this.requested !== this.signature()) return this.refresh(view);
			return this.refreshing.then(() => {
				if (this.loaded) this.select(view);
			});
		}

		refresh(view, includeWandbox = false) {
			const language = this.language();
			this.loaded = false;
			this.requested = this.signature();
			const generation = ++this.generation;
			this.refreshing = this.load(language, view, generation, includeWandbox);
			return this.refreshing;
		}

		async recheck(view, busy) {
			const language = this.language();
			if (!language || !this.loaded || this.requested !== this.signature() || this.explicit || busy()) return;
			const generation = ++this.generation;
			const candidates = await this.runners.candidates(language, this.order(language), false);
			if (generation !== this.generation || this.language()?.id !== language.id || this.explicit || busy())
				return;
			const expanded = this.current.filter((item) => item.kind === "wandbox" && !item.resolve);
			this.current =
				expanded.length && this.external
					? [...candidates.filter((item) => item.kind !== "wandbox"), ...expanded]
					: candidates;
			this.completeList(view, generation);
			this.select(view);
		}

		select(view) {
			const remaining = this.runners.failureDelays();
			const all = this.ordered(remaining);
			const automatic = this.supported(this.settings.source?.() ?? "", all)[0];
			const explicit = this.explicit;
			const selected = explicit ?? automatic?.id;
			view.show(this.candidates, selected, {
				explicit,
				automatic,
				skipped: all[0]?.id !== automatic?.id,
				remaining,
			});
			const runner = this.current.find((candidate) => candidate.id === selected);
			runner?.preload?.().catch(() => {
				return;
			});
		}

		remember(runnerId) {
			const language = this.language();
			if (!language) return;
			const next = {...this.selections()};
			delete next[language.id];
			if (runnerId) next[this.key(language)] = runnerId;
			else delete next[this.key(language)];
			this.state.set(RUNNER_SELECTION_KEY, next);
		}

		guard() {
			const initial = this.requested;
			return () => initial !== this.signature();
		}

		allowed(kind) {
			return this.settings.external?.() !== false || FALLBACK.some((item) => item === kind);
		}

		ordered(remaining = this.runners.failureDelays()) {
			const language = this.language();
			return language ? this.runners.automatic(this.current, this.order(language), remaining) : [];
		}

		key({id}) {
			return `${this.settings.site ?? ""}:${id}`;
		}

		order(language) {
			return (this.settings.priority?.(language) ?? this.runners.defaultOrder(language)).filter(
				(target) => isActive(target) && this.allowed(targetKey(target)),
			);
		}

		completeList(view, generation) {
			for (const candidate of this.current) {
				candidate.backgroundList?.then((items) => {
					if (generation !== this.generation || this.requested !== this.signature()) return;
					this.current = this.current.flatMap((item) => (item === candidate ? items : [item]));
					this.select(view);
				});
			}
		}

		signature() {
			const language = this.language();
			return language
				? JSON.stringify([
						language.id,
						this.order(language),
						this.settings.linkedServer?.(),
						this.settings.external?.(),
						this.retry,
					])
				: undefined;
		}

		selections() {
			return readStored(this.state, RUNNER_SELECTION_KEY, isRecordOf(isString), {});
		}

		async load(language, view, generation, includeWandbox) {
			const deferred =
				this.allowed("wandbox") && (includeWandbox || this.explicit?.startsWith("wandbox:") === true);
			const candidates = language
				? await this.runners.candidates(language, this.order(language), deferred, this.explicit)
				: [];
			if (generation !== this.generation || this.language()?.id !== language?.id) return;
			this.current = candidates;
			this.loaded = true;
			this.completeList(view, generation);
			this.select(view);
		}
	}

	// CpToolkit/src/application/execution/test-session.ts
	class TestSession {
		runners;
		selection;
		listener;
		pendingSubmit = null;
		testRuns = new Set();
		count = 0;
		active = 0;
		groups = new Map();

		constructor(runners, selection, listener) {
			this.runners = runners;
			this.selection = selection;
			this.listener = listener;
		}

		get busy() {
			return this.active > 0;
		}

		get submitPending() {
			return this.pendingSubmit !== null;
		}

		get testPending() {
			return this.testRuns.size > 0;
		}

		stop(id) {
			this.groups.get(id)?.batch.stop();
		}

		nextNumber() {
			return ++this.count;
		}

		start(testCase, code, runnerId, allowableError, extra) {
			this.active++;
			this.listener.onBusyChange();
			const options = {
				trim: true,
				split: true,
				...(allowableError === undefined ? {} : {allowableError}),
				...extra,
			};
			const id = options.runGroupId;
			let group = id ? this.groups.get(id) : undefined;
			if (!group) {
				const manual = this.selection.explicit;
				const available = manual
					? this.selection.candidates.filter((item) => item.id === runnerId)
					: this.selection.supported(code);
				const firstId = available.some((item) => item.id === runnerId)
					? runnerId
					: (available[0]?.id ?? runnerId);
				const candidates = this.selection.retry ? available : available.filter((item) => item.id === firstId);
				group = {batch: new SampleBatch(), changed: this.selection.guard(), candidates, firstId, pending: 0};
				if (id) this.groups.set(id, group);
			}
			const current = group;
			current.pending++;
			return this.runners
				.test(
					group.candidates,
					group.firstId,
					code,
					testCase,
					{
						...options,
						onStop: (listener) => current.batch.onStop(listener),
						cancelled: () => current.batch.isStopped || current.changed() || !!extra.cancelled?.(),
					},
					group.batch,
				)
				.finally(() => {
					if (--current.pending === 0 && id) this.groups.delete(id);
					if (--this.active === 0) this.listener.onBusyChange();
				});
		}

		async testAll(runSamples) {
			const run = new SampleBatch();
			this.testRuns.add(run);
			this.listener.onPendingChange();
			try {
				await runSamples(run);
			} finally {
				if (this.testRuns.delete(run)) this.listener.onPendingChange();
			}
		}

		cancelTests() {
			for (const run of this.testRuns) run.stop();
			this.testRuns.clear();
			this.listener.onPendingChange();
		}

		cancelSubmit() {
			this.pendingSubmit?.stop();
			this.setPendingSubmit(null);
		}

		async testAndSubmit(runSamples, submit) {
			if (this.pendingSubmit) return;
			const pending = new SampleBatch();
			const withdraw = () => {
				if (this.pendingSubmit === pending) this.setPendingSubmit(null);
			};
			this.setPendingSubmit(pending);
			try {
				const passed = await runSamples(pending, withdraw);
				if (passed && this.pendingSubmit === pending) submit();
			} finally {
				withdraw();
			}
		}

		setPendingSubmit(pending) {
			this.pendingSubmit = pending;
			this.listener.onPendingChange();
		}
	}

	// CpToolkit/src/ui/dock/dock.css
	var dock_default = `/* 開閉ボタンがページの末尾のボタンに重ならないように、同じ高さの余白をページに足す */
:host {
	display: block;
	height: 36px;
}

/* 閉じている間はパネルの高さだけ画面の下へ送る。開閉ボタンは枠の外に置くので、上端に残る */
.dock {
	position: fixed;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 2147482000;
	pointer-events: none;
	transition: translate 0.2s ease-out;
}

.dock[data-open="false"] {
	translate: 0 100%;
}

/* 閉じたパネルは、滑り終えてから隠して、キーボードと読み上げの対象から外す */
.dock[data-open="false"] .dock-panel {
	visibility: hidden;
	transition: visibility 0s 0.2s;
}

@media (prefers-reduced-motion: reduce) {
	.dock,
	.dock[data-open="false"] .dock-panel {
		transition: none;
	}
}

.dock-toggle {
	position: absolute;
	right: 0;
	bottom: 100%;
	left: 0;
	width: max-content;
	margin: 0 auto;
	padding: 10px 3em;
	border: 0;
	border-radius: 5px 5px 0 0;
	background: #000;
	color: #fff;
	line-height: 1;
	opacity: 0.5;
	pointer-events: auto;
}

.dock-toggle::before {
	content: "\\25B2";
}

.dock[data-open="true"] .dock-toggle::before {
	content: "\\25BC";
}

@media (max-width: 767px) {
	.dock-toggle {
		opacity: 0.25;
	}
}

.dock-panel {
	width: 100%;
	background: rgb(0 0 0 / 80%);
	color: #fff;
	pointer-events: auto;
}

.dock-tabs {
	display: flex;
	flex-wrap: wrap;
	gap: 2px;
	padding: 3px 0 0 10px;
	border-bottom: 1px solid #ddd;
	cursor: n-resize;
}

.dock-tab {
	display: inline-flex;
	margin-bottom: -1px;
	border: 1px solid #ccc;
	border-radius: 4px 4px 0 0;
	background: rgb(255 255 255 / 18%);
	color: #fff;
	line-height: 1.43;
	cursor: pointer;
}

.dock-tab:hover {
	background: rgb(255 255 255 / 30%);
}

/* 判定の色が付いたタブは、明るい地に暗い文字で、非選択のときは少し沈める */
.dock-tab[data-tone] {
	color: #333;
	filter: brightness(0.8);
}

.dock-tab[data-tone]:hover {
	filter: brightness(0.9);
}

.dock-tab[data-tone="success"] {
	background: #dff0d8;
}

.dock-tab[data-tone="warning"] {
	background: #fcf8e3;
}

.dock-tab[data-active="true"] {
	border-bottom-color: transparent;
	background-color: #eee;
	color: #333;
	filter: none;
}

.dock-tab[data-active="true"][data-tone="success"] {
	background-color: #dff0d8;
}

.dock-tab[data-active="true"][data-tone="warning"] {
	background-color: #fcf8e3;
}

/* 見た目はタブのまま。共通のボタンの指定を打ち消し、タブ全体を押せる大きさにする */
.dock-tab-label {
	padding: 10px 15px;
	border: 0;
	background: none;
	color: inherit;
	line-height: inherit;
}

.dock-tab-label:has(+ .dock-tab-close) {
	padding-right: 0;
}

.dock-tab-close {
	min-width: 24px;
	padding: 0 9px 0 6px;
	border: 0;
	background: none;
	color: inherit;
	font-size: 8pt;
	line-height: 1;
}

.dock-content {
	max-height: 50vh;
	padding: 5px 15px;
	overflow-y: auto;
}

.dock-footer {
	display: flex;
	padding: 0 15px 10px;
}
`;

	// CpToolkit/src/ui/dock/dock.ts
	function createDock({css, toggleLabel, closeLabel, footer}) {
		const tabs = h("div", {className: "dock-tabs"});
		const content = h("div", {className: "dock-content"});
		const panel = h("div", {className: "dock-panel"}, tabs, content);
		if (footer) panel.append(h("div", {className: "dock-footer"}, footer));
		const setOpen = (open) => {
			dock.dataset.open = String(open);
		};
		const toggle = () => setOpen(dock.dataset.open !== "true");
		const toggleButton = h("button", {
			type: "button",
			className: "dock-toggle",
			title: toggleLabel,
			ariaLabel: toggleLabel,
			onclick: toggle,
		});
		const dock = h("div", {className: "dock"}, toggleButton, panel);
		setOpen(false);
		const host = h("div");
		host.attachShadow({mode: "open"}).append(
			h("style", {
				textContent: `${theme_default}
${dock_default}
${css}`,
			}),
			dock,
		);
		document.body.append(host);
		tabs.addEventListener("pointerdown", (event) => {
			if (event.target !== tabs) return;
			const startY = event.clientY;
			const startHeight = content.getBoundingClientRect().height;
			const onMove = ({clientY}) => {
				content.style.height = `${startHeight - (clientY - startY)}px`;
			};
			tabs.setPointerCapture(event.pointerId);
			tabs.addEventListener("pointermove", onMove);
			tabs.addEventListener("lostpointercapture", () => tabs.removeEventListener("pointermove", onMove), {
				once: true,
			});
		});
		const entries = new Set();
		let active;
		const activate = (next) => {
			active = next;
			next?.onSelect?.();
			for (const entry of entries) {
				entry.tab.dataset.active = String(entry === next);
				entry.pane.hidden = entry !== next;
			}
		};
		return {
			addTab(label, pane, {closable = false, onSelect} = {}) {
				const tab = h(
					"div",
					{className: "dock-tab"},
					h("button", {type: "button", className: "dock-tab-label", textContent: label}),
				);
				const entry = {tab, pane, onSelect};
				const select = () => activate(entry);
				const show = () => {
					setOpen(true);
					select();
				};
				const close = () => {
					entries.delete(entry);
					tab.remove();
					pane.remove();
					if (active === entry) activate(entries.values().next().value);
				};
				tab.addEventListener("click", show);
				if (closable) {
					tab.addEventListener("mousedown", (event) => {
						if (event.button === 1) event.preventDefault();
					});
					tab.addEventListener("auxclick", (event) => {
						if (event.button !== 1) return;
						event.preventDefault();
						close();
					});
					tab.append(
						h("button", {
							type: "button",
							className: "dock-tab-close",
							textContent: "×",
							ariaLabel: closeLabel,
							onclick(event) {
								event.stopPropagation();
								close();
							},
						}),
					);
				}
				entries.add(entry);
				pane.hidden = active !== undefined;
				tabs.append(tab);
				content.append(pane);
				if (!active) select();
				return {
					select,
					show,
					close,
					setTone(tone) {
						tab.dataset.tone = tone;
					},
				};
			},
			toggle,
			setHidden(hidden) {
				host.style.display = hidden ? "none" : "";
			},
			remove: () => host.remove(),
		};
	}

	// CpToolkit/src/features/easy-test/easy-test.css
	var easy_test_default = `select,
textarea,
input[type="text"] {
	display: block;
	width: 100%;
	padding: 6px 12px;
	border: 1px solid #ccc;
	border-radius: 4px;
	background: #fff;
	color: #555;
	font: inherit;
}

input:disabled {
	background: #eee;
}

input[aria-invalid="true"] {
	border-color: var(--cp-danger, #cf222e);
}

/* 結果のタブと同じ幅で中央に寄せ、欄の名前を上に置く */
.test-form {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 0 30px;
	max-width: 1170px;
	margin: 0 auto;
	padding-top: 10px;
}

.test-form > :first-child,
.test-run {
	grid-column: 1 / -1;
}

@media (max-width: 767px) {
	.test-form {
		grid-template-columns: minmax(0, 1fr);
	}
}

.form-row {
	display: block;
	margin-bottom: 15px;
}

.form-row-label {
	display: block;
	font-weight: 700;
}

.allowable-row {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 10px;
	margin-bottom: 15px;
}

.allowable-row input[type="text"] {
	width: 8em;
}

.environment {
	border: 0;
	background: transparent;
	color: #fff;
}

.environment option {
	color: #333;
}

.input-group {
	display: flex;
}

.input-group-addon {
	display: flex;
	align-items: center;
	padding: 6px 12px;
	border: 1px solid #ccc;
	border-right: 0;
	border-radius: 4px 0 0 4px;
	background: #eee;
}

.input-group input[type="text"] {
	border-radius: 0 4px 4px 0;
}

.test-run {
	display: flex;
	justify-content: center;
	margin-bottom: 10px;
}

/* ページのボタンと同じ見た目で、パネルでは一回り大きくする */
.run-button,
.settings-button {
	--cp-height: 36px;
	--cp-padding: 0 18px;
	--cp-font-size: 14px;
	--cp-margin: 0;
}

.settings-button .cp-gear {
	width: 14px;
	height: 14px;
}

/* 広い画面では、中央の内容の左の余白に重ねて、実行ボタンと同じ高さにそろえる */
@media (min-width: 1600px) {
	.dock-footer {
		position: absolute;
		bottom: 0;
		left: 0;
	}
}

.result {
	max-width: 1170px;
	margin: 0 auto;
	padding-top: 10px;
}

.result textarea {
	background: #eee;
	font-family: monospace;
	font-weight: normal;
}

.result textarea[data-tone="success"] {
	background: #dff0d8;
}

.result textarea[data-tone="warning"] {
	background: #fcf8e3;
}

.result-field {
	display: block;
	margin-bottom: 15px;
	font-weight: 700;
}

.result-inputs,
.result-outputs {
	display: flex;
	gap: 0 30px;
}

.result-inputs {
	flex-direction: row-reverse;
}

.result-inputs > *,
.result-outputs > * {
	flex: 1 1 0;
	min-width: 0;
}

@media (max-width: 767px) {
	.result-inputs {
		flex-direction: column;
	}
}

@media (max-width: 991px) {
	.result-outputs {
		flex-direction: column;
	}
}

.result-stats {
	width: 50%;
	margin: 0 auto 20px;
	overflow: hidden;
	border: 1px solid #ddd;
	border-radius: 4px;
	border-spacing: 0;
	background: #fff;
	color: #333;
	text-align: center;
}

.result-stats th,
.result-stats td {
	padding: 5px;
	border-top: 1px solid #ddd;
}

.result-stats td[data-tone="success"] {
	background: #dff0d8;
}

.result-stats td[data-tone="warning"] {
	background: #fcf8e3;
}

.result-stats td[data-tone="danger"] {
	background: #f2dede;
}

.environment, .environment option {
	font-family: Consolas, monospace;
}

@supports (appearance: base-select) {
	.environment, .environment::picker(select) {
		appearance: base-select;
		font-family: inherit;
	}
	.environment {
		display: flex;
		min-width: 0;
		align-items: center;
		background: #292d34;
		border: 1px solid #606772;
		border-radius: 5px;
	}
	.environment::picker(select) {
		background: #fff;
		border: 1px solid #bdc6d0;
		border-radius: 6px;
		max-height: 48vh;
		overflow: auto;
		box-shadow: 0 6px 20px #0002;
	}
	.environment option {
		font-family: inherit;
		padding: 7px 12px;
		color: #243447;
		cursor: pointer;
	}
	.environment option::checkmark {
		display: none;
	}
	.environment {
		position: relative;
	}
	.environment::picker-icon {
		position: absolute;
		right: 8px;
	}
	.environment selectedcontent {
		color: #fff;
		flex: 1;
		min-width: 0;
	}
	.environment selectedcontent span:last-child {
		padding-right: 12px;
	}
	.environment selectedcontent span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.environment selectedcontent, .environment .runner-choice {
		display: grid;
		grid-template-columns: 5.5em minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 8px;
		align-items: center;
		white-space: normal;
		overflow-wrap: anywhere;
	}
	:is(.runner-choice, selectedcontent) span:first-child, :is(.runner-choice, selectedcontent) span:nth-child(4) {
		font-weight: 600;
	}
	:is(.runner-choice, selectedcontent) span:last-child {
		font-size: .85em;
	}
	.environment option:hover, .environment option:focus-visible {
		background: #e5f0ff;
		color: #153e75;
	}
	.environment option:checked {
		color: white;
		background: #1965bd;
	}
	.runner-choice + option:not(.runner-choice) {
		border-top: 1px solid #d5dce4;
	}
	@media (max-width: 700px) {
		.environment {
			padding-inline: 6px;
		}
		.environment selectedcontent, .environment .runner-choice {
			grid-template-columns: 5.5em repeat(3, minmax(0, 1fr));
			font-size: 12px;
			gap: 4px;
		}
		.environment .runner-choice {
			padding: 6px;
		}
		.environment {
			height: auto;
		}
		.environment selectedcontent span:nth-child(4) {
			padding-right: 16px;
		}
		:is(.runner-choice, selectedcontent) span:last-child:not(:empty) {
			grid-column: 2 / -1;
		}
		:is(.runner-choice, selectedcontent) span:last-child:empty {
			display: none;
		}
	}
}
`;

	// CpToolkit/src/features/easy-test/environment.ts
	function environmentColumns(label) {
		const suffix = /\s+\[(.+)\]$/.exec(label);
		const body = suffix ? label.slice(0, suffix.index) : label;
		const version =
			/^(.+?)\s+\((.+)\)$/.exec(body) ??
			/^([^()]+)\((.+)\)$/.exec(body) ??
			/^(.+?)\s+(\d.*)$/.exec(body) ??
			(suffix?.[1] === "Wandbox" ? /^(\S+)\s+(.+)$/.exec(body) : null);
		return [version?.[1]?.trim() || body, version?.[2] ?? "", suffix?.[1] ?? ""];
	}

	function replaceEnvironments(select, options) {
		if (typeof CSS !== "undefined" && CSS.supports?.("appearance", "base-select")) {
			select.replaceChildren(
				h("button", {type: "button"}, document.createElement("selectedcontent")),
				...options,
			);
		} else select.replaceChildren(...options);
	}

	function environmentOption(value, label, mode = "", status = "") {
		const [language, version, host] = environmentColumns(label);
		const title = [mode, label, status].filter(Boolean).join(" · ");
		const option = h("option", {value, className: "runner-choice", title, ariaLabel: title});
		if (typeof CSS !== "undefined" && CSS.supports?.("appearance", "base-select")) {
			for (const textContent of [mode, language, version, host, status])
				option.append(h("span", {textContent: textContent && textContent + " "}));
		} else {
			const pad = (text, size) =>
				text + " ".repeat(Math.max(1, size - text.replace(/[^\x20-\x7e]/g, "xx").length));
			option.textContent =
				pad(mode, 7) + pad(language, 24) + pad(version, 30) + host + (status ? " · " + status : "");
		}
		return option;
	}

	// CpToolkit/src/features/easy-test/result-row.css
	var result_row_default = `/* サイトの Bootstrap の有無に左右されないよう、提出欄の下の行は専用のクラスで表示する */
.cp-et-row {
	position: relative;
	margin-bottom: 20px;
	padding: 15px 35px 15px 15px;
	border: 1px solid transparent;
	border-radius: 4px;
	color: #333;
}

.cp-et-row[data-tone="success"] {
	border-color: #d6e9c6;
	background: #dff0d8;
	color: #3c763d;
}

.cp-et-row[data-tone="warning"] {
	border-color: #faebcc;
	background: #fcf8e3;
	color: #8a6d3b;
}

.cp-et-close {
	position: absolute;
	top: 13px;
	right: 14px;
	padding: 0;
	border: 0;
	background: transparent;
	color: inherit;
	font-size: 21px;
	font-weight: 700;
	line-height: 1;
	opacity: 0.2;
	cursor: pointer;
}

.cp-et-close:hover {
	opacity: 0.5;
}

.cp-et-progress {
	height: 20px;
	margin-bottom: 20px;
	overflow: hidden;
	border-radius: 4px;
	background: #f5f5f5;
}

.cp-et-progress-bar {
	width: 0;
	height: 100%;
	background: #337ab7;
	color: #fff;
	font-size: 12px;
	line-height: 20px;
	text-align: center;
	transition: width 0.6s ease;
}

.cp-et-time {
	float: right;
	font-family: monospace;
	text-align: right;
}

.cp-et-label {
	display: inline-block;
	margin: 3px;
	padding: 0.2em 0.6em 0.3em;
	border: 0;
	border-radius: 0.25em;
	background: #777;
	color: #fff;
	font-family: inherit;
	font-size: 75%;
	font-weight: 700;
	line-height: 1;
	cursor: pointer;
}

.cp-et-label[data-tone="success"] {
	background: #5cb85c;
}

.cp-et-label[data-tone="warning"] {
	background: #f0ad4e;
}

.cp-et-label[data-tone="danger"] {
	background: #d9534f;
}
`;

	// CpToolkit/src/features/easy-test/saved-code.ts
	var SAVED_CODE_KEY = "easy-test:saved-code";
	var originOf = (path) => new URL(path, location.href).origin;
	var isSavedCodes = isArrayOf(isObjectOf({path: isString, code: isString}));

	class SavedCodes {
		state;
		limit;

		constructor(state, limit) {
			this.state = state;
			this.limit = limit;
		}

		save(path, code) {
			const codes = [...this.list().filter((saved) => saved.path !== path), {path, code}];
			const site = originOf(path);
			const own = codes.filter((saved) => originOf(saved.path) === site);
			const dropped = new Set(own.slice(0, Math.max(0, own.length - this.limit)));
			this.state.set(
				SAVED_CODE_KEY,
				codes.filter((saved) => !dropped.has(saved)),
			);
		}

		find(path) {
			return this.list().find((saved) => saved.path === path)?.code ?? null;
		}

		list() {
			return readStored(this.state, SAVED_CODE_KEY, isSavedCodes, []);
		}
	}

	// CpToolkit/src/ui/button/code-tools.ts
	var DEFAULT_PLACE = {selector: ".editor-buttons"};
	var ROW_ATTRIBUTE = "data-cp-code-tools";
	var GROUP_ATTRIBUTE = "data-cp-code-group";
	var LAST_ATTRIBUTE = "data-cp-code-tool-last";

	function codeToolAnchor(place = DEFAULT_PLACE) {
		return document.querySelector(place.selector);
	}

	function placeCodeTool(button, place = DEFAULT_PLACE, {last = false} = {}) {
		const anchor = codeToolAnchor(place);
		if (!anchor) return false;
		const beside = !place.before && anchor.matches("button, input, a, select, textarea, label");
		const container = place.before
			? rowBefore(anchor)
			: beside
				? anchor.parentElement
				: place.divided
					? groupIn(anchor)
					: anchor;
		if (!container) return false;
		const end = container.querySelector(`:scope > [${LAST_ATTRIBUTE}]`);
		if (last) {
			button.setAttribute(LAST_ATTRIBUTE, "");
			container.append(button);
		} else if (beside) anchor.after(button);
		else if (end) end.before(button);
		else container.append(button);
		return true;
	}

	function groupIn(anchor) {
		const existing = anchor.querySelector(`:scope > [${GROUP_ATTRIBUTE}]`);
		if (existing) return existing;
		const group = document.createElement("div");
		group.setAttribute(GROUP_ATTRIBUTE, "");
		anchor.append(group);
		return group;
	}

	function rowBefore(anchor) {
		const previous = anchor.previousElementSibling;
		if (previous?.hasAttribute(ROW_ATTRIBUTE)) return previous;
		const row = document.createElement("div");
		row.setAttribute(ROW_ATTRIBUTE, "");
		anchor.before(row);
		return row;
	}

	// CpToolkit/src/ui/button/sample-buttons.ts
	var LAST_ATTRIBUTE2 = "data-cp-sample-button-last";

	function placeSampleButton(heading, button, {last = false} = {}) {
		button.style.verticalAlign = "middle";
		const end = heading.querySelector(`:scope > [${LAST_ATTRIBUTE2}]`);
		if (last) button.setAttribute(LAST_ATTRIBUTE2, "");
		if (!last && end) end.before(button);
		else heading.append(button);
	}

	// CpToolkit/src/ui/tooltip/tooltip.css
	var tooltip_default = `.tooltip {
	position: fixed;
	z-index: 2147483000;
	padding: 3px 8px;
	border: 1px solid var(--cp-border);
	border-radius: 4px;
	background: var(--cp-text);
	box-shadow: 0 2px 6px rgb(0 0 0 / 30%);
	color: var(--cp-surface);
	font-size: 12px;
	white-space: nowrap;
	pointer-events: none;
	transform: translateX(-50%);
}
`;

	// CpToolkit/src/ui/tooltip/tooltip.ts
	var GAP_PX = 6;
	var tooltips = [];
	var bubble = null;
	var listening2 = false;
	var hovered = null;

	function ensureBubble() {
		if (bubble?.isConnected) return bubble;
		const element = h("div", {className: "tooltip", hidden: true});
		const host = h("div");
		host.attachShadow({mode: "open"}).append(
			h("style", {
				textContent: `${theme_default}
${tooltip_default}`,
			}),
			element,
		);
		document.body.append(host);
		bubble = element;
		return element;
	}

	function place(element, anchor) {
		const {left, top, bottom, width} = anchor.getBoundingClientRect();
		const above = top - element.offsetHeight - GAP_PX;
		element.style.left = `${left + width / 2}px`;
		element.style.top = `${above >= 0 ? above : bottom + GAP_PX}px`;
	}

	function refresh() {
		for (const {anchor, text} of tooltips) {
			const element = anchor();
			const label = element?.contains(hovered) ? text() : null;
			if (!element || label === null) continue;
			const target = ensureBubble();
			target.textContent = label;
			target.hidden = false;
			place(target, element);
			return;
		}
		if (bubble) bubble.hidden = true;
	}

	function onPointerMove({target}) {
		hovered = target instanceof Node ? target : null;
		refresh();
	}

	function addTooltip(anchor, text) {
		if (!listening2) {
			document.addEventListener("mouseover", onPointerMove);
			document.addEventListener("click", refresh);
			listening2 = true;
		}
		tooltips.push({anchor, text});
	}

	// CpToolkit/src/features/easy-test/site-buttons.ts
	class SiteButtons {
		options;
		placed = [];
		runButtons = [];
		submitButton;
		testAllButton;
		generation = 0;
		runnable = false;

		constructor(options) {
			this.options = options;
		}

		place() {
			for (const element of this.placed.splice(0)) element.remove();
			this.runButtons.length = 0;
			this.submitButton = undefined;
			this.testAllButton = undefined;
			this.placeTestButtons();
			this.placeRestoreButton();
		}

		setRunnable(runnable) {
			this.runnable = runnable;
			for (const button of this.runButtons) button.classList.toggle("disabled", !runnable);
			this.showPendingState();
		}

		showPendingState() {
			const {submitPending, testPending} = this.options;
			this.showState(
				this.submitButton,
				submitPending(),
				"easyTest.testAndSubmit",
				"easyTest.cancelSubmit",
				"btn-info",
			);
			this.showState(this.testAllButton, testPending(), "easyTest.testAll", "easyTest.stop", "btn-default");
		}

		placeSampleButtons() {
			const {site, samples, translate, actions} = this.options;
			const generation = ++this.generation;
			samples().then((read) => {
				if (generation !== this.generation) return;
				const label = translate("easyTest.run");
				for (const sample of read) {
					for (const anchor of sample.anchors) {
						if (!(anchor instanceof Element)) continue;
						const button = this.createButton(label, "btn-primary btn-sm cp-run", () =>
							actions.runSample(sample),
						);
						if (site.buttonsInHeading) placeSampleButton(anchor, button, {last: true});
						else anchor.after(button);
						this.placed.push(button);
					}
				}
			});
		}

		showState(button, pending, label, cancelLabel, className) {
			if (!button) return;
			button.textContent = this.options.translate(pending ? cancelLabel : label);
			button.classList.toggle(className, !pending);
			button.classList.toggle("btn-warning", pending);
			button.classList.toggle("disabled", !pending && !this.runnable);
		}

		createButton(label, className, onClick) {
			const button = h("button", {
				type: "button",
				className: `btn ${className} ${PAGE_BUTTON_CLASS}`,
				textContent: label,
				onclick: onClick,
			});
			button.classList.toggle("disabled", !this.runnable);
			this.runButtons.push(button);
			return button;
		}

		createTestButton(label, className, shortcut, onClick) {
			const button = this.createButton(this.options.translate(label), `${className} cp-row`, onClick);
			addTooltip(() => button, shortcut);
			return button;
		}

		placeTestButtons() {
			const {site, actions, shortcuts, submitPending, testPending} = this.options;
			const {testButtons} = site.mounts;
			if (!(testButtons instanceof Element)) return;
			const submitKey = () => (submitPending() ? null : shortcuts.keyOf(SHORTCUT_ACTIONS.testAndSubmit));
			this.submitButton = this.createTestButton("easyTest.testAndSubmit", "btn-info", submitKey, () => {
				if (submitPending()) actions.cancelSubmit();
				else actions.testAndSubmit();
			});
			const testKey = () => (testPending() ? null : shortcuts.keyOf(SHORTCUT_ACTIONS.testAll));
			this.testAllButton = this.createTestButton("easyTest.testAll", "btn-default", testKey, () => {
				if (testPending()) actions.cancelTests();
				else actions.testAll();
			});
			testButtons.append(this.submitButton, this.testAllButton);
			this.placed.push(this.submitButton, this.testAllButton);
			this.showPendingState();
		}

		placeRestoreButton() {
			const {target, translate, actions} = this.options;
			if (!target) return;
			const button = h("button", {
				type: "button",
				className: `btn btn-danger btn-sm cp-restore ${PAGE_BUTTON_CLASS}`,
				textContent: translate("easyTest.restore"),
				onclick: () => actions.restore(),
			});
			if (placeCodeTool(button, target.codeTools, {last: true})) this.placed.push(button);
		}
	}

	// CpToolkit/src/features/easy-test/views.ts
	function toneOf(status) {
		if (status === "AC") return "success";
		return status === "OK" ? null : "warning";
	}

	function resultField(label, rows) {
		const textarea = h("textarea", {rows, readOnly: true});
		return {textarea, element: h("label", {className: "result-field"}, label, textarea)};
	}

	function createResultView(translate) {
		const input = resultField(translate("easyTest.standardInput"), 3);
		const expected = resultField(translate("easyTest.expectedOutput"), 3);
		const output = resultField(translate("easyTest.standardOutput"), 5);
		const error = resultField(translate("easyTest.standardError"), 5);
		expected.element.hidden = true;
		error.element.hidden = true;
		const runner = h("div", {hidden: true});
		const verdict = h("td");
		const exitCode = h("td");
		const execTime = h("td");
		const memory = h("td");
		const element = h(
			"div",
			{className: "result"},
			runner,
			h("div", {className: "result-inputs"}, input.element, expected.element),
			h(
				"table",
				{className: "result-stats"},
				h(
					"tbody",
					{},
					h(
						"tr",
						{},
						h("th", {textContent: translate("easyTest.verdict")}),
						h("th", {textContent: translate("easyTest.exitCode")}),
						h("th", {textContent: translate("easyTest.execTime")}),
						h("th", {textContent: translate("easyTest.memory")}),
					),
					h("tr", {}, verdict, exitCode, execTime, memory),
				),
			),
			h("div", {className: "result-outputs"}, output.element, error.element),
		);
		return {
			element,
			show(result) {
				runner.hidden = !result.runnerLabel;
				runner.textContent = result.runnerLabel ?? "";
				const tone = toneOf(result.status);
				if (tone) output.textarea.dataset.tone = tone;
				verdict.textContent = result.status;
				const verdictTone = result.status === "IE" ? "danger" : tone;
				if (verdictTone) verdict.dataset.tone = verdictTone;
				input.textarea.value = result.input;
				output.textarea.value = result.output ?? "";
				if (result.expectedOutput !== undefined) {
					expected.textarea.value = result.expectedOutput;
					expected.element.hidden = false;
				}
				const internalError = result.status === "IE" ? translate("easyTest.internalError") : "";
				const lineOffset =
					result.error && result.lineOffset
						? translate("easyTest.lineOffset").replace(
								"{lines}",
								result.lineOffset > 0 ? `+${result.lineOffset}` : String(result.lineOffset),
							)
						: "";
				const acl = result.aclUnsupported ? translate("easyTest.aclError") : "";
				const diagnostic =
					result.status === "CE" && !result.error?.trim() && !result.output?.trim()
						? translate("easyTest.noDiagnostic")
						: result.error;
				const errorText = [internalError, acl, lineOffset, diagnostic].filter(Boolean).join(`
`);
				if (errorText) {
					error.textarea.value = errorText;
					error.element.hidden = false;
				}
				exitCode.textContent = String(result.exitCode ?? "");
				exitCode.dataset.tone = String(result.exitCode) === "0" ? "success" : "danger";
				execTime.textContent = result.execTime === undefined ? "" : `${result.execTime} ms`;
				if (result.allocatedMemory !== undefined) {
					memory.textContent = `${result.allocatedMemory} KB (${translate("easyTest.allocated")})`;
				} else {
					memory.textContent = result.memory === undefined ? "" : `${result.memory} KB`;
				}
			},
		};
	}

	function createResultRow(knownCount, translate, onClose) {
		const time = h("div", {className: "cp-et-time", textContent: new Date().toTimeString().slice(0, 8)});
		const bar = h("div", {className: "cp-et-progress-bar", textContent: knownCount ? `0 / ${knownCount}` : ""});
		let closeTabs;
		const waiting = h("span");
		if (!knownCount) waiting.textContent = translate("status.pending");
		for (let i = 0; i < knownCount; i++) waiting.append(h("span", {className: "cp-et-label", textContent: "WJ"}));
		const element = h(
			"div",
			{className: "cp-et-row"},
			h("button", {
				type: "button",
				className: "cp-et-close",
				textContent: "×",
				ariaLabel: translate("settings.close"),
				onclick() {
					element.remove();
					onClose();
					closeTabs?.();
				},
			}),
			h("div", {className: "cp-et-progress"}, bar),
			time,
			waiting,
		);
		let total = 0;
		let finished = 0;
		let accepted = 0;
		return {
			element,
			removeWaiting() {
				if (!total) element.remove();
			},
			start(count, close) {
				closeTabs = close;
				total = count;
				waiting.remove();
				bar.textContent = `0 / ${total}`;
			},
			showElapsed(milliseconds) {
				time.prepend(`${Math.round(milliseconds)} ms · `);
			},
			track(result, onShow) {
				const label = h("button", {
					type: "button",
					className: "cp-et-label",
					textContent: "WJ",
					onclick: onShow,
				});
				element.append(label);
				result.then(({status}) => {
					label.textContent = status;
					const tone = status === "IE" ? "danger" : toneOf(status);
					if (tone) label.dataset.tone = tone;
					finished++;
					if (status === "AC") accepted++;
					bar.textContent = `${finished} / ${total}`;
					bar.style.width = `${(100 * finished) / total}%`;
					if (finished === total) element.dataset.tone = accepted === total ? "success" : "warning";
				});
			},
		};
	}

	function formRow(name, control) {
		return h(
			"label",
			{className: "form-row"},
			h("span", {className: "form-row-label", textContent: name}),
			control,
		);
	}

	function createSettingsButton(translate, onClick) {
		return h(
			"button",
			{type: "button", className: `${PAGE_BUTTON_CLASS} cp-row settings-button`, onclick: onClick},
			gearIcon(),
			translate("easyTest.settings"),
		);
	}

	function createTestPanel(translate, allowableError, {onRun}) {
		const environment = h("select", {className: "environment"});
		const input = h("textarea", {rows: 3, placeholder: translate("easyTest.inputPlaceholder")});
		const expected = h("textarea", {rows: 3, placeholder: translate("easyTest.expectedPlaceholder")});
		const allowable = h("input", {type: "text", value: allowableError});
		const markAllowable = () => {
			const invalid = useAllowable.checked && parseAllowableError(allowable.value) === null;
			allowable.setAttribute("aria-invalid", String(invalid));
			allowable.title = invalid ? translate("easyTest.invalidAllowableError") : "";
		};
		allowable.addEventListener("input", markAllowable);
		const useAllowable = h("input", {
			type: "checkbox",
			checked: true,
			onchange() {
				allowable.disabled = !useAllowable.checked;
				markAllowable();
			},
		});
		markAllowable();
		const allowableName = translate("easyTest.allowableError");
		useAllowable.ariaLabel = allowableName;
		allowable.ariaLabel = allowableName;
		const allowableRow = h(
			"div",
			{className: "allowable-row"},
			h("span", {className: "form-row-label", textContent: allowableName}),
			h("div", {className: "input-group"}, h("span", {className: "input-group-addon"}, useAllowable), allowable),
		);
		const runButton = h("button", {
			type: "button",
			className: `${PAGE_BUTTON_CLASS} btn-primary cp-run cp-row run-button`,
			textContent: translate("easyTest.runInput"),
			onclick: onRun,
		});
		const element = h(
			"div",
			{className: "test-form"},
			formRow(translate("easyTest.environment"), environment),
			h("div", {}, formRow(translate("easyTest.standardInput"), input)),
			h("div", {}, formRow(translate("easyTest.expectedOutput"), expected), allowableRow),
			h("div", {className: "test-run"}, runButton),
		);
		return {
			element,
			environment,
			input,
			expected,
			allowableError() {
				return useAllowable.checked ? parseAllowableError(allowable.value) : undefined;
			},
			setAllowableErrorLocked(locked) {
				useAllowable.disabled = locked;
				allowable.disabled = locked || !useAllowable.checked;
			},
			setRunnable(runnable) {
				runButton.disabled = !runnable;
			},
			fieldFocused() {
				const root = element.getRootNode();
				const focused = root instanceof ShadowRoot ? root.activeElement : null;
				return element.contains(focused) && !!focused?.matches("textarea, input, select");
			},
			run() {
				runButton.click();
			},
		};
	}

	// CpToolkit/src/features/easy-test/index.ts
	var PRECOMPILE_DELAY_MS = 180;
	var featureOptions2 = {
		runnerOrder: option.text("{}", "easyTest.order"),
		external: option.boolean(true, "easyTest.externalEnabled"),
		retry: option.boolean(true, "easyTest.retry"),
		precompile: option.boolean(true, "easyTest.precompile"),
		savedCodeLimit: option.number(10, "easyTest.savedCodeLimit", {min: 0, integer: true}),
		allowableError: option.text("1e-6", "easyTest.allowableError", {
			validate: (value) => parseAllowableError(value) !== null,
			invalidMessage: "easyTest.invalidAllowableError",
		}),
		notification: featureToastPlaceOption,
	};

	class EasyTest {
		dock;
		panel;
		savedCodes;
		siteButtons;
		resultList = h("div", {className: "row"});
		selection;
		session;
		environmentView = {
			show: (candidates, selected, state) => this.showEnvironment(candidates, selected, state),
		};
		task = "";
		sampleCount;
		activeRuns = 0;
		currentRunner = "";
		panelKeyHeld = false;
		site;
		context;

		constructor(site, context) {
			this.site = site;
			this.context = context;
			const {options, state, translate, openSettings, runners} = context;
			const policy = runnerPolicy(() => context.storedOptions("easy-test"));
			this.selection = new RunnerSelection(() => site.language(), runners, state, {
				site: context.judge?.id ?? "",
				external: () => policy().external,
				retry: () => policy().retry,
				source: () => site.sourceCode(),
				linkedServer: () => context.localRunner.endpointUrl,
				priority: ({family}) => {
					const {orders} = policy();
					if (!orders) return ["local", "judge", "browser"];
					return family !== null && Object.hasOwn(orders, family) ? orders[family] : undefined;
				},
			});
			this.session = new TestSession(runners, this.selection, {
				onBusyChange: () => this.updateRunnable(),
				onPendingChange: () => this.siteButtons.showPendingState(),
			});
			this.siteButtons = new SiteButtons({
				site,
				translate,
				shortcuts: context.shortcuts,
				target: context.judge?.submission,
				submitPending: () => this.session.submitPending,
				testPending: () => this.session.testPending,
				samples: () => this.readSamples(),
				actions: {
					testAndSubmit: () => void this.testAndSubmit(),
					cancelSubmit: () => this.session.cancelSubmit(),
					testAll: () => void this.testAll(),
					cancelTests: () => this.session.cancelTests(),
					restore: () => this.restore(),
					runSample: (sample) => void this.runSample(sample),
				},
			});
			this.savedCodes = new SavedCodes(state, options.savedCodeLimit);
			this.dock = createDock({
				css: [page_button_default, gear_default, easy_test_default].join(`
`),
				toggleLabel: "Easy Test+",
				closeLabel: translate("settings.close"),
				footer: createSettingsButton(translate, () => openSettings("easy-test")),
			});
			this.panel = createTestPanel(translate, options.allowableError, {onRun: () => void this.runPanel()});
			this.dock.addTab(translate("easyTest.inputTab"), this.panel.element);
		}

		start() {
			injectStyle(result_row_default);
			this.panel.environment.addEventListener("change", () => {
				const value = this.panel.environment.value;
				if (value === "refresh" || value === "load-wandbox") {
					this.panel.environment.value = this.selection.explicit ?? "";
					if (value === "refresh") this.context.runners.recover();
					this.selection.refresh(this.environmentView, value === "load-wandbox");
					return;
				}
				this.selection.remember(value);
				this.selection.select(this.environmentView);
			});
			window.addEventListener("focus", () => {
				this.selection.recheck(this.environmentView, () => this.activeRuns > 0);
			});
			this.site.onLanguageChange(() => void this.refreshEnvironment());
			this.refreshEnvironment();
			this.site.labelSourceInput?.(this.context.translate("easyTest.sourceInput"));
			this.mount();
			this.watchSource();
			this.registerShortcuts();
		}

		remount() {
			const visible = this.site.mounts.testButtons !== null;
			this.dock.setHidden(!visible);
			this.mount();
			if (visible) this.selection.ready(this.environmentView);
		}

		mount() {
			this.resultList.remove();
			const task = this.site.taskUri();
			if (task !== this.task) this.resultList.replaceChildren();
			this.task = task;
			this.siteButtons.place();
			const {results} = this.site.mounts;
			if (results instanceof Element) results.append(this.resultList);
			this.siteButtons.placeSampleButtons();
		}

		watchSource() {
			let timer;
			const prepare = () => {
				const code = this.site.sourceCode();
				if (this.selection.stale) return;
				if (!this.activeRuns) this.selection.select(this.environmentView);
				if (!this.context.options.precompile) return;
				const runner = this.selection.local();
				if (code)
					runner?.prepare?.(code)?.catch(() => {
						return;
					});
			};
			const schedule = () => {
				clearTimeout(timer);
				timer = setTimeout(() => void this.selection.settled().then(prepare), PRECOMPILE_DELAY_MS);
			};
			this.site.onSourceChange(schedule);
			schedule();
		}

		registerShortcuts() {
			const {shortcuts} = this.context;
			const handled = (action) => () => {
				if (this.site.onViewChange && this.site.mounts.testButtons === null) return false;
				action();
				return true;
			};
			shortcuts.register(
				SHORTCUT_ACTIONS.testAndSubmit,
				handled(() => this.submitKey()),
			);
			shortcuts.register(
				SHORTCUT_ACTIONS.testAll,
				handled(() => void this.testAll()),
			);
			shortcuts.register(
				SHORTCUT_ACTIONS.toggleEasyTest,
				handled(() => this.dock.toggle()),
			);
		}

		submitKey() {
			if (this.panelKeyHeld) return;
			if (!this.panel.fieldFocused()) {
				this.testAndSubmit();
				return;
			}
			this.panelKeyHeld = true;
			window.addEventListener(
				"keyup",
				() => {
					this.panelKeyHeld = false;
				},
				{once: true, capture: true},
			);
			this.panel.run();
		}

		refreshEnvironment() {
			return this.selection.refresh(this.environmentView);
		}

		showEnvironment(candidates, selected, state) {
			const {environment} = this.panel;
			const {explicit, automatic, skipped} = state;
			const t = this.context.translate;
			const reason = explicit ? t("easyTest.manual") : skipped ? t("easyTest.skipped") : t("easyTest.preferred");
			const cpp = this.site.language()?.family === "cpp";
			const acl = (runner) => (cpp ? t(`easyTest.acl.${aclSupport(runner.kind, runner.label)}`) : "");
			const options = candidates
				.filter((item) => !item.backgroundList && !(item.resolve && item.kind === "wandbox"))
				.map((item) => {
					const remaining = state.remaining(item);
					const status =
						remaining > 0
							? t("easyTest.later").replace("{minutes}", String(Math.ceil(remaining / 60000)))
							: item.resolve
								? t("easyTest.pending")
								: item.kind === "local"
									? t("easyTest.connected")
									: "";
					return environmentOption(item.id, item.label, "", [acl(item), status].filter(Boolean).join(" · "));
				});
			if (automatic)
				options.unshift(
					environmentOption(
						"",
						automatic.label,
						t("easyTest.autoRunner"),
						acl(automatic) || (skipped ? t("easyTest.skipped") : ""),
					),
				);
			else options.push(h("option", {value: "", textContent: this.context.translate("easyTest.noEnvironment")}));
			if (explicit && !candidates.some(({id}) => id === explicit)) {
				options.push(
					h("option", {
						value: explicit,
						textContent: explicit + " — " + this.context.translate("easyTest.noEnvironment"),
					}),
				);
			}
			if (
				this.selection.external &&
				!candidates.some((candidate) => candidate.kind === "wandbox" && !candidate.resolve)
			) {
				options.push(
					h("option", {value: "load-wandbox", textContent: this.context.translate("easyTest.loadWandbox")}),
				);
			}
			options.push(h("option", {value: "refresh", textContent: this.context.translate("easyTest.refresh")}));
			environment.title = [reason, !this.selection.external && t("easyTest.blocked")].filter(Boolean).join(" · ");
			if (
				environment.options.length !== options.length ||
				options.some(
					(item, i) =>
						item.value !== environment.options[i]?.value ||
						item.title !== environment.options[i]?.title ||
						item.textContent !== environment.options[i]?.textContent,
				)
			) {
				replaceEnvironments(environment, options);
			}
			environment.value = explicit ?? "";
			this.currentRunner = selected ?? "";
			this.updateRunnable();
		}

		updateRunnable() {
			const runnable = this.site.language() !== null && !this.session.busy;
			this.panel.setRunnable(runnable);
			this.siteButtons.setRunnable(runnable);
		}

		snapshot(allowableError) {
			const explicit = this.selection.explicit;
			return {
				source: this.site.sourceCode(),
				task: this.site.taskUri(),
				language: this.site.language()?.id,
				runner: this.currentRunner,
				explicit,
				allowableError,
			};
		}

		matches(snapshot, checkRunner = true) {
			const current = this.snapshot();
			return (
				current.source === snapshot.source &&
				current.task === snapshot.task &&
				current.language === snapshot.language &&
				current.explicit === snapshot.explicit &&
				(!checkRunner || current.runner === snapshot.runner)
			);
		}

		warn(detail) {
			showActionWarning({
				place: this.context.options.notification,
				title: this.context.translate("easyTest.title"),
				detail: this.context.translate(detail),
			});
		}

		changed() {
			this.warn("easyTest.submitChanged");
		}

		async withPreparedRun(run) {
			const startedAt = performance.now();
			this.activeRuns++;
			this.panel.setAllowableErrorLocked(true);
			try {
				const allowableError = this.panel.allowableError();
				if (allowableError === null) {
					this.warn("easyTest.invalidAllowableError");
					return false;
				}
				if (!(await this.context.paste.settled()) || !this.hasSource()) return false;
				const before = this.snapshot();
				await this.selection.ready(this.environmentView);
				if (!this.matches(before, false)) {
					this.changed();
					return false;
				}
				if (!this.selection.candidates.some(({id}) => id === this.currentRunner)) {
					this.warn("easyTest.environmentNotFound");
					return false;
				}
				return await run(this.snapshot(allowableError), startedAt);
			} finally {
				if (--this.activeRuns === 0) this.panel.setAllowableErrorLocked(false);
			}
		}

		createResultTab(title, result) {
			const pane = h("div");
			let view;
			let completed;
			const tab = this.dock.addTab(`#${this.session.nextNumber()} ${title}`, pane, {
				closable: true,
				onSelect: () => {
					if (view) return;
					view = createResultView(this.context.translate);
					pane.append(view.element);
					if (completed) view.show(completed);
				},
			});
			result.then((value) => {
				if (!value) return tab.close();
				if (value.switched || value.status === "IE") this.selection.select(this.environmentView);
				completed = value;
				view?.show(value);
				const tone = toneOf(value.status);
				if (tone) tab.setTone(tone);
			});
			return tab;
		}

		execute(testCase, snapshot, options = {}) {
			if (!options.runGroupId) this.savedCodes.save(snapshot.task, snapshot.source);
			return this.session.start(testCase, snapshot.source, snapshot.runner, snapshot.allowableError, options);
		}

		hasSource() {
			if (this.site.sourceCode()) return true;
			this.warn("easyTest.noSource");
			return false;
		}

		runPanel() {
			const {input, expected} = this.panel;
			return this.runSample({title: "Run", input: input.value, output: expected.value || null});
		}

		runSample(sample) {
			const result = this.withPreparedRun((snapshot) => this.execute(sample, snapshot));
			this.createResultTab(sample.title, result).show();
		}

		async readSamples() {
			const task = this.site.taskUri();
			const samples = await this.site.samples().catch((error) => {
				this.context.logger.debug("Could not read the samples", error);
				return [];
			});
			if (task === this.site.taskUri()) this.sampleCount = {task, count: samples.length};
			return samples;
		}

		prepareSamples(batch, withdraw) {
			const count = this.sampleCount?.task === this.site.taskUri() ? this.sampleCount.count : 0;
			const row = createResultRow(count, this.context.translate, () => {
				batch.stop();
				withdraw?.();
			});
			this.resultList.prepend(row.element);
			batch.onStop(row.removeWaiting);
			return this.withPreparedRun((snapshot, startedAt) =>
				this.runSamples(snapshot, startedAt, batch, row, !!withdraw),
			).finally(row.removeWaiting);
		}

		async runSamples(snapshot, startedAt, batch, row, submitting) {
			if (batch.isStopped) return false;
			const samples = await this.readSamples();
			if (batch.isStopped) return false;
			if (samples.length === 0) {
				this.warn("easyTest.noSamples");
				return false;
			}
			if (!this.matches(snapshot)) {
				this.changed();
				return false;
			}
			this.savedCodes.save(snapshot.task, snapshot.source);
			const runGroupId = crypto.randomUUID();
			const executions = samples.map((sample) => {
				const result = this.execute(sample, snapshot, {runGroupId});
				return {result, tab: this.createResultTab(sample.title, result)};
			});
			batch.onStop(() => this.session.stop(runGroupId));
			executions[0]?.tab.select();
			row.start(samples.length, () => {
				for (const {tab} of executions) tab.close();
			});
			row.element.getBoundingClientRect();
			for (const {result, tab} of executions) row.track(result, () => tab.show());
			const results = await Promise.all(executions.map(({result}) => result));
			row.showElapsed(performance.now() - startedAt);
			if (submitting && results.some((result) => result.switched)) {
				this.warn("easyTest.switched");
				return false;
			}
			return results.every(({status}) => status === "AC") ? snapshot : false;
		}

		testAll() {
			return this.session.testAll((batch) => this.prepareSamples(batch));
		}

		async testAndSubmit() {
			let tested = false;
			await this.session.testAndSubmit(
				async (batch, withdraw) => {
					tested = await this.prepareSamples(batch, withdraw);
					return !!tested && (await this.context.paste.settled());
				},
				() => {
					if (tested && this.matches(tested)) this.site.submit();
					else this.changed();
				},
			);
		}

		restore() {
			const {translate} = this.context;
			const code = this.savedCodes.find(this.site.taskUri());
			if (code === null) {
				this.warn("easyTest.noSavedCode");
			} else if (!this.site.sourceCode() || window.confirm(translate("easyTest.restoreConfirm"))) {
				this.site.setSourceCode(code);
			}
		}
	}

	var easyTest = defineFeature({
		id: "easy-test",
		title: "easyTest.title",
		description: "easyTest.description",
		category: "category.execution",
		defaultEnabled: false,
		routes: [
			"atcoder:task",
			"atcoder:submit",
			"yukicoder:problem",
			"codeforces:problem",
			"aoj:page",
			"libraryChecker:page",
			"libraryChecker:submission",
		],
		phase: "ready",
		options: featureOptions2,
		liveOptions: ["runnerOrder", "external", "retry"],
		async start(context) {
			const site = await context.judgeSite();
			if (!site) return;
			if (!site.onViewChange) {
				new EasyTest(site, context).start();
				return;
			}
			let easyTest = null;
			site.onViewChange(() => {
				if (easyTest) {
					easyTest.remount();
				} else if (site.mounts.testButtons !== null) {
					easyTest = new EasyTest(site, context);
					easyTest.start();
				}
			});
		},
	});

	// CpToolkit/src/ui/dropdown/tab-menu.css
	var tab_menu_default = `.cp-tab-menu {
	max-height: 70vh;
	overflow: visible auto;
}
`;

	// CpToolkit/src/ui/dropdown/tab-menu.ts
	var style = null;

	function attachTabMenu(tab, menuClass) {
		if (!style?.isConnected) style = injectStyle(tab_menu_default);
		tab.append(h("span", {className: "caret"}));
		const menu = h("ul", {className: `dropdown-menu cp-tab-menu ${menuClass}`});
		const item = tab.parentElement;
		item?.classList.add("dropdown");
		item?.append(menu);
		item?.addEventListener("mouseenter", () => item.classList.add("open"));
		item?.addEventListener("mouseleave", () => item.classList.remove("open"));
		return menu;
	}

	// CpToolkit/src/features/editorial-dropdown/editorial-index.ts
	var TASK_HEADINGS = "#main-container > div.row > div:nth-child(2) > h3";

	function parseEditorialIndex(html) {
		const page = new DOMParser().parseFromString(html, "text/html");
		return [...page.querySelectorAll(TASK_HEADINGS)].flatMap((heading) => {
			const href = heading.querySelector('a[href*="/tasks/"]')?.getAttribute("href");
			const taskId = href?.split("?")[0]?.split("/").at(-1);
			if (!taskId || !heading.nextElementSibling?.querySelector("li")) return [];
			return [{taskId, title: heading.textContent?.trim() || taskId}];
		});
	}

	// CpToolkit/src/features/editorial-dropdown/index.ts
	var LANGUAGE_PARAMETERS = ["lang", "editorialLang"];

	function languageQuery() {
		const current = new URLSearchParams(location.search);
		const query = new URLSearchParams(
			LANGUAGE_PARAMETERS.flatMap((name) => {
				const value = current.get(name);
				return value === null ? [] : [[name, value]];
			}),
		).toString();
		return query === "" ? "" : `?${query}`;
	}

	function menuLink(href, text) {
		return h("li", {}, h("a", {href, textContent: text}));
	}

	var editorialDropdown = defineFeature({
		id: "editorial-dropdown",
		title: "editorialDropdown.title",
		description: "editorialDropdown.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {},
		start({logger, site, translate}) {
			const contestId = contestIdOf(location.pathname);
			const editorialPath = `/contests/${contestId}/editorial`;
			const tab = [
				...document.querySelectorAll("#contest-nav-tabs > li > a, #contest-nav-tabs > ul > li > a"),
			].find((link) => link.getAttribute("href")?.split("?")[0]?.endsWith(editorialPath));
			if (!contestId || !tab) return;
			const query = languageQuery();
			const menu = attachTabMenu(tab, "cp-editorial-menu");
			const status = h("li", {className: "dropdown-header"});
			menu.append(menuLink(`${editorialPath}${query}`, translate("editorialDropdown.all")), status);
			const load = async () => {
				const response = await site.send({url: `${editorialPath}${query}`});
				if (response.status !== 200) throw new Error(`Failed to load ${editorialPath}`);
				const tasks = parseEditorialIndex(response.text);
				status.remove();
				if (tasks.length === 0) return;
				menu.append(
					h("li", {className: "divider"}),
					...tasks.map(({taskId, title}) => {
						return menuLink(`/contests/${contestId}/tasks/${taskId}/editorial${query}`, title);
					}),
				);
			};
			let requested = false;
			tab.parentElement?.addEventListener("mouseenter", () => {
				if (requested) return;
				requested = true;
				status.textContent = translate("editorialDropdown.loading");
				load().catch((error) => {
					logger.debug("Could not load the editorials", error);
					status.textContent = translate("editorialDropdown.loadFailed");
					requested = false;
				});
			});
		},
	});

	// CpToolkit/src/features/editorial-list/index.ts
	var EDITORIAL_LINK_PATTERN = /\/contests\/[^/]+\/editorial\/\d+$/;
	var EDITORIAL_BODY = "#main-container > div.row > div:nth-child(2)";
	var LOAD_INTERVAL_MS = 500;
	var css = `.cp-editorial {margin-top: 0.3em; font-size: smaller;}
${EDITORIAL_BODY} > ul > li {font-size: larger;}
pre code {tab-size: 4;}`;

	async function loadLibraries({scripts}) {
		await Promise.all([
			scripts.loadStylesheet(libraries.katexStylesheet),
			scripts.loadStylesheet(libraries.prettifyStylesheet),
		]);
		await scripts.loadScript(libraries.katexScript);
		await Promise.all([scripts.loadScript(libraries.katexAutoRender), scripts.loadScript(libraries.prettify)]);
	}

	async function loadEditorial(link, {site, page}) {
		const response = await site.send({url: link.href});
		if (response.status !== 200) throw new Error(`Failed to load ${link.href}`);
		const parsed = new DOMParser().parseFromString(response.text, "text/html");
		const content = parsed.querySelector(`${EDITORIAL_BODY} > div:nth-of-type(1)`);
		if (!content) throw new Error(`Editorial was not found in ${link.href}`);
		const history = parsed.querySelector(`${EDITORIAL_BODY} > div:nth-of-type(2)`);
		const container = h("div", {className: "cp-editorial"}, content);
		if (history) container.append(history);
		link.parentElement?.append(container);
		page.renderMath(container);
		page.highlightCode();
	}

	var editorialList = defineFeature({
		id: "editorial-list",
		title: "editorialList.title",
		description: "editorialList.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:editorial"],
		phase: "ready",
		options: {},
		async start(context) {
			const links = [...document.querySelectorAll("a")].filter((link) => {
				const isOwnEditorial = link.origin === location.origin && EDITORIAL_LINK_PATTERN.test(link.pathname);
				return isOwnEditorial && !link.classList.contains("spoiler");
			});
			if (links.length === 0) return;
			injectStyle(css);
			await loadLibraries(context);
			const queue = new Set();
			let timer;
			const loadNext = () => {
				const [link] = queue;
				if (!link) {
					clearInterval(timer);
					timer = undefined;
					return;
				}
				queue.delete(link);
				observer.unobserve(link);
				loadEditorial(link, context).catch((error) =>
					context.logger.warn("Could not load an editorial", error),
				);
			};
			const observer = new IntersectionObserver((entries) => {
				for (const {target, isIntersecting} of entries) {
					if (!(target instanceof HTMLAnchorElement)) continue;
					if (isIntersecting) queue.add(target);
					else queue.delete(target);
				}
				timer ??= setInterval(loadNext, LOAD_INTERVAL_MS);
			});
			for (const link of links) observer.observe(link);
		},
	});

	// CpToolkit/src/domain/statement/sample.ts
	function isSampleTitle(sampleHeadings, title) {
		return sampleHeadings.some((heading) => title.includes(heading));
	}

	// CpToolkit/src/features/efficient-layout/efficient-layout.css
	var efficient_layout_default = `.io-style {
	display: flex;
	justify-content: space-between;
}

.io-style > * {
	width: 100%;
}

/* 先頭の3項目を最大3列に並べ、残りは1項目ずつ横幅いっぱいの段にする。1列に 22em を取れない幅では列を減らす */
.io-style.cp-io-wrapped {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, max(22em, 30%)), 1fr));
	column-gap: 2em;
}

.cp-io-wrapped > :nth-child(n + 4) {
	grid-column: 1 / -1;
}

/* KaTeX の非表示の MathML は absolute なので、基準を置かないと枠で切られずページごと横に広がる */
.cp-samples-container {
	position: relative;
	width: 100%;
	overflow-x: auto;
	container-type: inline-size;
}

.cp-samples-row {
	display: flex;
}

.cp-samples-row > * {
	margin: 0 1em;
}

.cp-samples-row[data-width="fixed"] > * {
	width: var(--cp-sample-width);
}

/* 中身の最長行に合わせ、下限と上限の間に収める。画面に収まるときは余白を分け合う。
   組が少ないときに上限で折り返さないように、画面を組数で割った幅までは上限を超えて広げる */
.cp-samples-row[data-width="auto"] {
	width: max-content;
	min-width: 100%;
}

.cp-samples-row[data-width="auto"] > * {
	flex: 1 0 auto;
	width: max-content;
	min-width: 15vw;
	max-width: max(var(--cp-sample-max-width), calc(100cqw / var(--cp-sample-count) - 2em));
}

/* 上限を超える長い行は、その例の中で横にスクロールする */
.cp-samples-row[data-width="auto"] pre {
	overflow-x: auto;
}
`;

	// CpToolkit/src/features/efficient-layout/index.ts
	function createDetails(summary) {
		return h("details", {open: true}, h("summary", {textContent: summary}));
	}

	function createSampleRow(parent, translate) {
		const existing = parent.querySelector(".cp-samples-row");
		if (existing) return existing;
		const container = createDetails(translate("efficientLayout.samples"));
		container.className = "cp-samples-container";
		const row = h("div", {className: "cp-samples-row"});
		container.append(row);
		parent.append(container);
		return row;
	}

	function isSamplePart(element) {
		if (!element.classList.contains("part")) return false;
		return isSampleTitle(statementCatalog.sampleHeadings, element.querySelector("h3")?.textContent ?? "");
	}

	function hasToolSection(ioStyle) {
		if (ioStyle.children.length < 4) return false;
		return [...ioStyle.querySelectorAll("h3")].some((heading) => {
			const title = heading.textContent.trim();
			return statementCatalog.toolHeadings.some((toolHeading) => title.startsWith(toolHeading));
		});
	}

	function arrangeSamples(ioStyle, translate) {
		const parent = ioStyle.parentElement;
		if (!parent) return;
		const siblings = [...parent.children];
		const following = siblings.slice(siblings.indexOf(ioStyle) + 1);
		for (const element of following) {
			if (element.tagName === "HR") element.remove();
		}
		const samples = following.filter(isSamplePart);
		const groupSize = samples.length % 2 === 0 ? 2 : 1;
		for (let index = 0; index < samples.length; index += groupSize) {
			const group = samples.slice(index, index + groupSize);
			createSampleRow(parent, translate).append(...(groupSize === 2 ? [h("div", {}, ...group)] : group));
		}
	}

	var efficientLayout = defineFeature({
		id: "efficient-layout",
		title: "efficientLayout.title",
		description: "efficientLayout.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["atcoder:task", "atcoder:tasksPrint"],
		phase: "ready",
		options: {
			widthMode: option.select("auto", "efficientLayout.widthMode", [
				{value: "auto", label: "efficientLayout.widthModeAuto"},
				{value: "fixed", label: "efficientLayout.widthModeFixed"},
			]),
			sampleWidth: shownWhen(
				option.number(23, "efficientLayout.sampleWidth", {min: 10, max: 100}),
				"widthMode",
				"fixed",
			),
			maxSampleWidth: shownWhen(
				option.number(40, "efficientLayout.maxSampleWidth", {min: 10, max: 100}),
				"widthMode",
				"auto",
			),
		},
		start({options, translate}) {
			for (const ioStyle of document.querySelectorAll(".io-style")) {
				arrangeSamples(ioStyle, translate);
				ioStyle.classList.toggle("cp-io-wrapped", hasToolSection(ioStyle));
				const details = createDetails(translate("efficientLayout.ioFormat"));
				ioStyle.before(details);
				details.append(ioStyle);
			}
			injectStyle(`:root {--cp-sample-width: ${options.sampleWidth}vw; --cp-sample-max-width: ${options.maxSampleWidth}vw;}
${efficient_layout_default}`);
			for (const row of document.querySelectorAll(".cp-samples-row")) {
				row.dataset.width = options.widthMode;
				if (options.widthMode === "fixed")
					row.style.width = `calc(var(--cp-sample-width) * ${row.children.length})`;
				else row.style.setProperty("--cp-sample-count", String(row.children.length));
			}
		},
	});

	// CpToolkit/src/features/first-task-button/first-task-button.css
	var first_task_button_default = `/* AC の色の仲間で、白い文字が読める濃い緑にする（コントラスト比 5.1:1） */
.cp-first-task.btn-success {
	border-color: #2e7d32;
	background-color: #2e7d32;
}

.cp-first-task.btn-success:hover,
.cp-first-task.btn-success:focus,
.cp-first-task.btn-success:active {
	border-color: #1b5e20;
	background-color: #1b5e20;
}

.cp-first-task-failure {
	margin-right: 10px;
	color: #a94442;
}
`;

	// CpToolkit/src/features/first-task-button/index.ts
	var START_FOOTER = "#modal-contest-start .modal-footer";
	var USER_MENU_LINKS = "#navbar-collapse .navbar-right > li > a";
	var GUEST_PATTERN = /\(Guest\)\s*$/;

	function isGuest() {
		return [...document.querySelectorAll(USER_MENU_LINKS)].some((link) =>
			GUEST_PATTERN.test(link.textContent ?? ""),
		);
	}

	var firstTaskButton = defineFeature({
		id: "first-task-button",
		title: "firstTaskButton.title",
		description: "firstTaskButton.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {},
		live: true,
		start({contestTasks, page, translate}) {
			const footer = document.querySelector(START_FOOTER);
			if (!footer || !page.isLoggedIn() || isGuest())
				return () => {
					return;
				};
			const style = injectStyle(first_task_button_default);
			const failure = h("span", {
				className: "cp-first-task-failure",
				textContent: translate("firstTaskButton.failed"),
				hidden: true,
			});
			const button = h("button", {
				type: "button",
				className: "btn btn-success cp-first-task",
				textContent: translate("firstTaskButton.open"),
			});
			const open = async () => {
				button.disabled = true;
				failure.hidden = true;
				const first = (await contestTasks())?.[0];
				button.disabled = false;
				if (first) location.assign(first.url);
				else failure.hidden = false;
			};
			button.addEventListener("click", () => void open());
			footer.prepend(failure);
			footer.append(button);
			return () => {
				failure.remove();
				button.remove();
				style.remove();
			};
		},
	});

	// CpToolkit/src/features/hover-menu/index.ts
	var OPEN_CLASS = "open";
	var ACTIVE_CLASS = "active";

	function keepOpenOnPress(menu, toggle, isOpen, signal) {
		menu.addEventListener(
			"click",
			(event) => {
				if (!(event instanceof MouseEvent) || event.detail === 0 || !isOpen()) return;
				if (!(event.target instanceof Element) || !event.target.closest(toggle)) return;
				event.preventDefault();
				event.stopPropagation();
			},
			{capture: true, signal},
		);
	}

	var hoverMenu = defineFeature({
		id: "hover-menu",
		title: "hoverMenu.title",
		description: "hoverMenu.description",
		category: "category.layout",
		defaultEnabled: true,
		routes: ["atcoder:page"],
		phase: "ready",
		options: {},
		live: true,
		start() {
			const controller = new AbortController();
			const {signal} = controller;
			for (const item of document.querySelectorAll(".nav > li:not(.pull-right)")) {
				item.addEventListener("mouseenter", () => item.classList.add(OPEN_CLASS), {signal});
				item.addEventListener("mouseleave", () => item.classList.remove(OPEN_CLASS), {signal});
				keepOpenOnPress(item, '[data-toggle="dropdown"]', () => item.classList.contains(OPEN_CLASS), signal);
			}
			for (const wrapper of document.querySelectorAll(".j-dropdown_mypage")) {
				const button = wrapper.querySelector(".header-mypage_btn");
				if (!button) continue;
				wrapper.addEventListener(
					"mouseenter",
					() => {
						if (!button.classList.contains(ACTIVE_CLASS)) button.click();
					},
					{signal},
				);
				wrapper.addEventListener(
					"mouseleave",
					() => {
						if (button.classList.contains(ACTIVE_CLASS)) button.click();
					},
					{signal},
				);
				keepOpenOnPress(wrapper, ".header-mypage_btn", () => button.classList.contains(ACTIVE_CLASS), signal);
			}
			return () => controller.abort();
		},
	});

	// CpToolkit/src/application/ports/code-editor.ts
	var EDITOR_SETUP_DELAY_MS = 500;

	// CpToolkit/src/features/keyboard-shortcuts/index.ts
	var SHARE_URL = "https://x.com/intent/post";
	var SAMPLE_NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
	var TASK_LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
	var SAMPLE_ROUTES = ["atcoder:task", "atcoder:submit", "codeforces:problem", "yukicoder:problem"];
	var GLOBAL = {title: "keyboardShortcuts.groupGlobal"};
	var EDITOR2 = {title: "keyboardShortcuts.groupEditor"};
	var PROBLEM = {
		title: "keyboardShortcuts.groupProblem",
		note: {message: "keyboardShortcuts.groupProblemNote", sites: ["atcoder"]},
	};
	var CONTEST = {title: "keyboardShortcuts.groupContest"};
	var shortcutOption = (defaultValue, label, group) => {
		return option.shortcut(defaultValue, label, {group});
	};
	var modifierOption = (defaultValue, label, group, suffixes) => {
		return option.shortcut(defaultValue, label, {group, suffixes});
	};
	var PAGE_KEYS = {
		openTasks: "tasks",
		openMySubmissions: "mySubmissions",
		openStandings: "standings",
		openEditorial: "editorial",
		openCustomTest: "customTest",
	};
	var NOT_YUKICODER = ["atcoder", "codeforces", "aoj", "libraryChecker", "paiza"];
	var SAMPLE_SITES = ["atcoder", "codeforces", "yukicoder"];
	var EASY_TEST_SITES = [...SAMPLE_SITES, "aoj", "libraryChecker"];
	var ATCODER = ["atcoder"];
	var CONTEST_SITES = ["atcoder", "codeforces"];
	var featureOptions3 = {
		openSettings: shortcutOption("Ctrl+I", "keyboardShortcuts.openSettings", GLOBAL),
		submit: shortcutOption("Ctrl+Shift+Enter", "keyboardShortcuts.submit", EDITOR2),
		fold: onSites(shortcutOption("Ctrl+Shift+[", "keyboardShortcuts.fold", EDITOR2), NOT_YUKICODER),
		unfold: onSites(shortcutOption("Ctrl+Shift+]", "keyboardShortcuts.unfold", EDITOR2), NOT_YUKICODER),
		testAndSubmit: onSites(
			shortcutOption("Ctrl+Enter", "keyboardShortcuts.testAndSubmit", PROBLEM),
			EASY_TEST_SITES,
		),
		testAll: onSites(shortcutOption("Alt+Enter", "keyboardShortcuts.testAll", PROBLEM), EASY_TEST_SITES),
		toggleEasyTest: onSites(
			shortcutOption("Ctrl+Shift+Alt+D", "keyboardShortcuts.toggleEasyTest", PROBLEM),
			EASY_TEST_SITES,
		),
		copyInput: onSites(
			modifierOption("Ctrl+Alt", "keyboardShortcuts.copyInput", PROBLEM, SAMPLE_NUMBERS),
			SAMPLE_SITES,
		),
		copyOutput: onSites(
			modifierOption("Ctrl+Shift+Alt", "keyboardShortcuts.copyOutput", PROBLEM, SAMPLE_NUMBERS),
			SAMPLE_SITES,
		),
		copyStatement: onSites(shortcutOption("Ctrl+Shift+Alt+P", "keyboardShortcuts.copyStatement", PROBLEM), ATCODER),
		previousTask: onSites(
			shortcutOption("Ctrl+Shift+Alt+Left", "keyboardShortcuts.previousTask", PROBLEM),
			CONTEST_SITES,
		),
		nextTask: onSites(shortcutOption("Ctrl+Shift+Alt+Right", "keyboardShortcuts.nextTask", PROBLEM), CONTEST_SITES),
		openTask: onSites(
			modifierOption("Ctrl+Alt", "keyboardShortcuts.openTask", CONTEST, TASK_LETTERS),
			CONTEST_SITES,
		),
		openTasks: onSites(shortcutOption("Ctrl+Shift+Alt+T", "keyboardShortcuts.openTasks", CONTEST), CONTEST_SITES),
		openMySubmissions: onSites(
			shortcutOption("Ctrl+Shift+Alt+S", "keyboardShortcuts.openMySubmissions", CONTEST),
			CONTEST_SITES,
		),
		openStandings: onSites(
			shortcutOption("Ctrl+Shift+Alt+R", "keyboardShortcuts.openStandings", CONTEST),
			CONTEST_SITES,
		),
		openEditorial: onSites(shortcutOption("Ctrl+Shift+Alt+E", "keyboardShortcuts.openEditorial", CONTEST), ATCODER),
		openCustomTest: onSites(
			shortcutOption("Ctrl+Shift+Alt+C", "keyboardShortcuts.openCustomTest", CONTEST),
			CONTEST_SITES,
		),
		acByTime: onSites(shortcutOption("Ctrl+Shift+Alt+F", "keyboardShortcuts.acByTime", PROBLEM), ATCODER),
		acByLength: onSites(shortcutOption("Ctrl+Shift+Alt+L", "keyboardShortcuts.acByLength", PROBLEM), ATCODER),
		acByCreated: onSites(shortcutOption("Ctrl+Shift+Alt+N", "keyboardShortcuts.acByCreated", PROBLEM), ATCODER),
		acByMemory: onSites(shortcutOption("Ctrl+Shift+Alt+M", "keyboardShortcuts.acByMemory", PROBLEM), ATCODER),
		share: shortcutOption("Ctrl+Shift+Alt+X", "keyboardShortcuts.share", GLOBAL),
	};
	var keyboardShortcuts = defineFeature({
		id: "keyboard-shortcuts",
		title: "keyboardShortcuts.title",
		description: "keyboardShortcuts.description",
		category: "category.execution",
		defaultEnabled: true,
		routes: [
			"atcoder:page",
			"atcoder:home",
			"codeforces:page",
			"aoj:page",
			"libraryChecker:page",
			"paiza:page",
			"yukicoder:problem",
		],
		phase: "ready",
		options: {...featureOptions3, notification: featureToastPlaceOption},
		start(services) {
			const {options, judge, openSettings, shortcuts, isOnRoute, translate} = services;
			const notice = (title, tone) => {
				showToast({place: options.notification, title, detail: "", tone, duration: "brief"});
			};
			const handlers = {};
			const prefixHandlers = {};
			const hasSamples = SAMPLE_ROUTES.some((route) => isOnRoute(route));
			const copySample = (number, part) => {
				if (!hasSamples) return false;
				services.samples().then((samples) => {
					const sample = samples[Number(number) - 1];
					const text = part === "input" ? sample?.input : sample?.output;
					const label = translate(
						part === "input" ? "keyboardShortcuts.sampleInput" : "keyboardShortcuts.sampleOutput",
					).replace("{number}", number);
					if (text === undefined || text === null) {
						notice(translate("keyboardShortcuts.sampleMissing").replace("{sample}", label), "warning");
						return;
					}
					services.clipboard.write(text);
					notice(translate("keyboardShortcuts.sampleCopied").replace("{sample}", label), "success");
				});
				return true;
			};
			prefixHandlers.copyInput = {keys: SAMPLE_NUMBERS, handler: (number) => copySample(number, "input")};
			prefixHandlers.copyOutput = {keys: SAMPLE_NUMBERS, handler: (number) => copySample(number, "output")};
			const pages = contestPagesOf(judge?.id, location.pathname);
			const goToTask = (pick) => {
				if (!pages) return false;
				services.contestTasks().then((tasks) => {
					const task = tasks ? pick(tasks) : null;
					if (task) location.assign(task.url);
				});
				return true;
			};
			prefixHandlers.openTask = {
				keys: TASK_LETTERS,
				handler: (letter) => goToTask((tasks) => tasks[TASK_LETTERS.indexOf(letter)]),
			};
			handlers.previousTask = () => goToTask((tasks) => neighborTask(tasks, location.pathname, -1));
			handlers.nextTask = () => goToTask((tasks) => neighborTask(tasks, location.pathname, 1));
			for (const [name, page] of Object.entries(PAGE_KEYS)) {
				handlers[name] = () => {
					const url = pages?.[page];
					if (!url) return false;
					window.open(url, "_blank", "noopener");
					return true;
				};
			}
			for (const [name, id] of Object.entries(SHORTCUT_ACTIONS)) {
				shortcuts.assign(id, normalizeShortcut(options[name]));
				handlers[name] = () => shortcuts.run(id);
			}
			handlers.openSettings = () => {
				openSettings();
				return true;
			};
			handlers.share = () => {
				const url = `${SHARE_URL}?text=${encodeURIComponent(document.title)}&url=${encodeURIComponent(location.href)}`;
				window.open(url, "_blank", "noopener");
				return true;
			};
			const target = SUBMISSION_ROUTES.some((route) => isOnRoute(route)) ? judge?.submission : undefined;
			if (target) {
				let form = null;
				let editor = null;
				services.submissionForm(target).then((ready) => {
					form = ready;
				});
				const submitKey = normalizeShortcut(options.submit);
				if (submitKey)
					addTooltip(
						() => form?.submitButton() ?? null,
						() => submitKey,
					);
				handlers.submit = () => {
					const button = form?.submitButton() ?? null;
					button?.click();
					return button !== null;
				};
				if (normalizeShortcut(options.fold) || normalizeShortcut(options.unfold)) {
					services.editors.locate(target, {delayMs: EDITOR_SETUP_DELAY_MS}).then((located) => {
						editor = located;
					});
				}
				handlers.fold = () => editor?.foldAtCursor?.() ?? false;
				handlers.unfold = () => editor?.unfoldAtCursor?.() ?? false;
			}
			const byKey = new Map();
			const bind = (key, handler) => {
				byKey.set(key, [handler, ...(byKey.get(key) ?? [])]);
			};
			for (const name of Object.keys(featureOptions3)) {
				if (name === "copyInput" || name === "copyOutput" || name === "openTask") {
					const modifiers = normalizeModifiers(options[name]);
					const prefix = prefixHandlers[name];
					if (modifiers && prefix)
						for (const key of prefix.keys) bind(`${modifiers}+${key}`, () => prefix.handler(key));
					continue;
				}
				const key = normalizeShortcut(options[name]);
				const handler = handlers[name];
				if (key && handler) bind(key, handler);
			}
			for (const [key, list] of byKey)
				registerShortcut(key, () => list.some((handler) => handler()), {inTextFields: true});
		},
	});

	// CpToolkit/src/application/execution/pinned-languages.ts
	var PINNED_KEY = "language-buttons:pinned";
	var isPinned = isArrayOf(isString);

	class PinnedLanguages {
		state;
		key;

		constructor(state, judgeId = "atcoder") {
			this.state = state;
			this.key = judgeId === "atcoder" ? PINNED_KEY : `${PINNED_KEY}:${judgeId}`;
		}

		ids() {
			return new Set(readStored(this.state, this.key, isPinned, []));
		}

		set(id, pinned) {
			const ids = new Set(this.ids());
			if (pinned) ids.add(id);
			else ids.delete(id);
			this.state.set(this.key, [...ids]);
		}
	}

	// CpToolkit/src/features/language-buttons/language-bar.css
	var language_bar_default = `/* サイトは選択欄の幅を作成時のピクセルで固定するので、画面の大きさを変えても列に合わせる */
#select-lang .select2-container {
	width: 100% !important;
}

.cp-language-bar {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 4px;
}

/* page-button.css の余白を消して、間隔は並べる側で決める */
.cp-language-bar > button.cp-button {
	--cp-margin: 0;
}

/* AOJ では灰色の見出しの欄の中の、最後の行に置く。欄は高さが固定なので、中身に合わせて広げる。
   整形などのボタンは後から欄に足されるので、順番は order で決める */
.editorwrapper > div.editorHaeder:has(> .cp-language-bar) {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	height: auto !important;
}

.editorHaeder > .cp-language-bar {
	order: 1;
	flex-basis: 100%;
	margin-top: 8px;
}
`;

	// CpToolkit/src/features/language-buttons/language-buttons.css
	var language_buttons_default = `.language-hint {
	margin: 0 0 12px;
	color: var(--cp-text-muted);
	font-size: 13px;
}

.language-list {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
	gap: 4px 16px;
}

.language-option {
	display: flex;
	align-items: center;
	gap: 8px;
}

.modal-footer:empty {
	display: none;
}
`;

	// CpToolkit/src/features/language-buttons/index.ts
	var AOJ_LANGUAGE = "language-buttons:last:aoj";

	function fitToRow(bar, column) {
		const row = column.closest(".form-group") ?? column.parentElement;
		if (!row) return;
		new ResizeObserver(() => {
			const right = row.getBoundingClientRect().right - (parseFloat(getComputedStyle(column).paddingRight) || 0);
			const width = Math.floor(right - bar.getBoundingClientRect().left);
			bar.style.width = width > 0 ? `${width}px` : "";
		}).observe(row);
	}

	var languageButtons = defineFeature({
		id: "language-buttons",
		title: "languageButtons.title",
		description: "languageButtons.description",
		category: "category.submission",
		defaultEnabled: true,
		routes: [
			"atcoder:task",
			"atcoder:submit",
			"atcoder:customTest",
			"codeforces:page",
			"yukicoder:problem",
			"aoj:page",
			"libraryChecker:page",
		],
		phase: "ready",
		options: {},
		async start(context) {
			const {judge, state, translate} = context;
			const onAtCoder = !judge || judge.id === "atcoder";
			const pinned = new PinnedLanguages(state, judge?.id);
			const bar = h("span", {className: "cp-language-bar"});
			let picker = null;
			let previous = null;
			const remember = (id) => {
				if (judge?.id !== "aoj") return;
				previous = id;
				state.set(AOJ_LANGUAGE, id);
			};
			const render = () => {
				if (!picker) return;
				const pinnedIds = pinned.ids();
				const currentId = picker.selectedId();
				bar.replaceChildren(
					...picker
						.languages()
						.filter(({id}) => pinnedIds.has(id))
						.map(({id, label}) =>
							h("button", {
								type: "button",
								className: `btn btn-sm ${id === currentId ? "btn-success" : "btn-default"} ${PAGE_BUTTON_CLASS}`,
								textContent: label,
								onclick: () => {
									picker?.select(id);
									remember(id);
								},
							}),
						),
					configButton,
				);
			};
			const modal = createModal({
				title: translate("languageButtons.title"),
				closeLabel: translate("settings.close"),
				css: language_buttons_default,
			});
			const openConfig = () => {
				const pinnedIds = pinned.ids();
				const options = (picker?.languages() ?? []).map(({id, label}) => {
					const checkbox = h("input", {type: "checkbox", checked: pinnedIds.has(id)});
					checkbox.addEventListener("change", () => {
						pinned.set(id, checkbox.checked);
						render();
					});
					return h("label", {className: "language-option"}, checkbox, label);
				});
				modal.body.replaceChildren(
					h("p", {className: "language-hint", textContent: translate("languageButtons.hint")}),
					h("div", {className: "language-list"}, ...options),
				);
				modal.open();
			};
			const configButton = h(
				"button",
				{
					type: "button",
					className: `btn btn-default btn-sm ${PAGE_BUTTON_CLASS}`,
					title: translate("languageButtons.configure"),
					ariaLabel: translate("languageButtons.configure"),
					onclick: openConfig,
				},
				gearIcon(),
			);
			injectStyle(language_bar_default);
			if (onAtCoder) {
				const container = document.querySelector("#select-lang");
				const site = await context.judgeSite();
				if (!container || !site) return;
				picker = {
					anchor: container,
					languages: () => site.languages(),
					selectedId: () => site.language()?.id ?? null,
					select: (id) => site.selectLanguage(id),
				};
				container.append(bar);
				fitToRow(bar, container);
				render();
				site.onLanguageChange(render);
				return;
			}
			let shown = "";
			let anchor = null;
			context.watchLanguagePicker((found) => {
				picker = found;
				const moved = !bar.isConnected || found.anchor !== anchor;
				if (found.anchor !== anchor) previous = null;
				anchor = found.anchor;
				if (moved) {
					const element = found.anchor;
					if (found.inside) element.append(bar);
					else element.after(bar);
				}
				const current = found.selectedId();
				const ids = found.languages().map(({id}) => id);
				const next = JSON.stringify([current, ids]);
				if (!moved && next === shown) return;
				shown = next;
				render();
				if (judge?.id !== "aoj" || !current || current === previous) return;
				if (previous !== null) return remember(current);
				const saved = state.get(AOJ_LANGUAGE);
				previous = typeof saved === "string" && ids.includes(saved) ? saved : current;
				if (previous !== current) found.select(previous);
			});
		},
	});

	// CpToolkit/src/domain/contest/latest.ts
	function splitByTime({next, schedule}, now) {
		const started = new Map(schedule.filter(({startMs}) => startMs <= now).map((contest) => [contest.id, contest]));
		return {
			running: [...started.values()].filter(({endMs}) => now < endMs),
			next: next.filter(({id}) => !started.has(id)),
		};
	}

	// CpToolkit/src/application/contest/latest-contests.ts
	var CACHE_KEY3 = "latest-contests:cache";
	var HOME_URL = "/home";
	var CONTESTS_URL = "/contests/";
	var MINUTE_MS = 60 * 1000;
	var contestFields = {
		id: isString,
		name: isString,
		marks: isArrayOf(isObjectOf({text: isString, className: isString, title: isString})),
	};
	var isCache = isObjectOf({
		fetchedAt: isNumber,
		locale: isString,
		next: isArrayOf(isObjectOf(contestFields)),
		schedule: isArrayOf(isObjectOf({...contestFields, startMs: isNumber, endMs: isNumber})),
	});

	async function loadLatestContests(cacheMinutes, {site, state, logger, parseNext, parseSchedule, now, locale}) {
		const cache = readStored(state, CACHE_KEY3, isCache, null);
		if (cache?.locale === locale && now - cache.fetchedAt < cacheMinutes * MINUTE_MS) return cache;
		const load = async (url, parse) => {
			try {
				const response = await site.send({url});
				if (response.status !== 200) throw new Error(`Failed to load ${url}`);
				return parse(response.text);
			} catch (error) {
				logger.debug("Could not load the contests", error);
				return [];
			}
		};
		const [next, schedule] = await Promise.all([load(HOME_URL, parseNext), load(CONTESTS_URL, parseSchedule)]);
		if (next.length > 0 && schedule.length > 0) state.set(CACHE_KEY3, {fetchedAt: now, locale, next, schedule});
		return {next, schedule};
	}

	// CpToolkit/src/features/latest-contests/latest-contests.css
	var latest_contests_default = `.cp-latest {
	position: relative;
}

/* トップページなどのヘッダーは、項目を1つ足すと幅 1024px 前後で2段に折り返すので、項目の間隔を画面幅に合わせて詰める */
@media (min-width: 1024px) {
	#header .header-sub_page:has(> .cp-latest) > li {
		padding-right: min(22px, 1.4vw);
		padding-left: min(22px, 1.4vw);
	}
}

.cp-latest-menu {
	display: none;
	position: absolute;
	top: 100%;
	left: 0;
	z-index: 1000;
	min-width: 120px;
	max-width: min(480px, 90vw);
	width: max-content;
	margin: 0;
	padding: 5px 0;
	border: 1px solid rgba(0, 0, 0, .15);
	border-radius: 4px;
	background: #fff;
	box-shadow: 0 6px 12px rgba(0, 0, 0, .175);
	list-style: none;
}

.cp-latest:hover > .cp-latest-menu,
.cp-latest:focus-within > .cp-latest-menu {
	display: block;
}

/* ヘッダーのメニューの指定を打ち消す */
.cp-latest-menu > li {
	display: block !important;
	float: none !important;
	margin: 0 !important;
	padding: 0 !important;
	border: 0 !important;
}

#header .cp-latest-menu > li > a,
.cp-latest-menu > li > a {
	display: block !important;
	padding: 3px 20px !important;
	border: 0 !important;
	overflow: hidden;
	color: #333 !important;
	font-size: 14px !important;
	line-height: 1.6 !important;
	white-space: nowrap;
	text-overflow: ellipsis;
}

#header .cp-latest-menu > li > a:hover,
.cp-latest-menu > li > a:hover {
	background: #f5f5f5;
	color: #262626 !important;
	text-decoration: none;
}

.cp-latest-name {
	color: #337ab7;
}

.cp-latest-menu a:hover .cp-latest-name {
	color: #23527c;
}

.cp-latest-menu .label {
	margin-right: 4px;
}

.cp-latest-message {
	padding: 3px 20px !important;
	color: #777;
	font-size: 14px;
	white-space: nowrap;
}
`;

	// CpToolkit/src/features/latest-contests/index.ts
	var CONTEST_LIST_PATH = "/contests/";
	var SCHEDULE_ROWS = ["action", "upcoming", "daily"].map((name) => `#contest-table-${name} tbody tr`).join();
	var MINUTE_MS2 = 60 * 1000;

	function marksBefore(link) {
		const marks = [];
		for (let mark = link.previousElementSibling; mark?.tagName === "SPAN"; mark = mark.previousElementSibling) {
			marks.unshift({
				text: mark.textContent ?? "",
				className: mark.className,
				title: mark.getAttribute("title") ?? "",
			});
		}
		return marks;
	}

	function parseContests(row) {
		return [...row.querySelectorAll('a[href^="/contests/"]')].flatMap((link) => {
			const id = link.getAttribute("href")?.split("/")[2];
			return id ? [{id, name: link.textContent?.trim() ?? id, marks: marksBefore(link)}] : [];
		});
	}

	function parseNextContests(html) {
		const page = new DOMParser().parseFromString(html, "text/html");
		return [...page.querySelectorAll("tbody tr")]
			.filter((row) => row.firstElementChild?.tagName === "TH")
			.flatMap(parseContests);
	}

	function parseSchedule(html) {
		const page = new DOMParser().parseFromString(html, "text/html");
		return [...page.querySelectorAll(SCHEDULE_ROWS)].flatMap((row) => {
			const startMs = Date.parse(row.querySelector("time")?.textContent ?? "");
			const [, hours, minutes] = /^(\d+):(\d\d)$/.exec(row.children[2]?.textContent?.trim() ?? "") ?? [];
			if (Number.isNaN(startMs) || !hours || !minutes) return [];
			const endMs = startMs + (Number(hours) * 60 + Number(minutes)) * MINUTE_MS2;
			return parseContests(row).map((contest) => ({...contest, startMs, endMs}));
		});
	}

	function createContestItem({id, name, marks}) {
		return h(
			"li",
			{},
			h(
				"a",
				{href: `${CONTEST_LIST_PATH}${id}`},
				...marks.map(({text, className, title}) => h("span", {textContent: text, className, title})),
				" ",
				h("span", {className: "cp-latest-name", textContent: name}),
			),
		);
	}

	function markRunning(contest, text) {
		if (contest.marks.some(({className}) => className.split(" ").includes("label"))) return contest;
		return {...contest, marks: [{text, className: "label label-success", title: ""}, ...contest.marks]};
	}

	function createMessage(text) {
		return h("li", {className: "cp-latest-message", textContent: text});
	}

	var latestContests = defineFeature({
		id: "latest-contests",
		title: "latestContests.title",
		description: "latestContests.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:page", "atcoder:home"],
		phase: "ready",
		options: {},
		live: true,
		start({logger, site, state, translate, locale}) {
			const {menuTargets, cacheMinutes} = contestCatalog.latest;
			const target = menuTargets.map((selector) => document.querySelector(selector)).find(Boolean);
			if (!target)
				return () => {
					return;
				};
			const style = injectStyle(latest_contests_default);
			const toggle = h(
				"a",
				{href: CONTEST_LIST_PATH},
				h("span", {textContent: translate("latestContests.menu")}),
			);
			const menu = h("ul", {className: "cp-latest-menu"}, createMessage(translate("latestContests.loading")));
			const item = h("li", {className: "cp-latest"}, toggle, menu);
			target.append(item);
			let loading = false;
			const resolve = async () => {
				loading = true;
				menu.replaceChildren(createMessage(translate("latestContests.loading")));
				const lists = await loadLatestContests(cacheMinutes, {
					site,
					state,
					logger,
					parseNext: parseNextContests,
					parseSchedule,
					now: Date.now(),
					locale: locale(),
				});
				const {running, next} = splitByTime(lists, Date.now());
				const items = [
					...running.map((contest) => markRunning(contest, translate("latestContests.running"))),
					...next,
				];
				menu.replaceChildren(
					...(items.length > 0
						? items.map(createContestItem)
						: [createMessage(translate("latestContests.failed"))]),
				);
				loading = false;
			};
			item.addEventListener("mouseenter", () => {
				if (!loading) resolve();
			});
			return () => {
				item.remove();
				style.remove();
			};
		},
	});

	// CpToolkit/src/features/paiza-language/index.ts
	var RETRY_COUNT = 30;
	var RETRY_INTERVAL_MS = 150;
	var AFTER_SELECTION_DELAY_MS = 600;
	var EDITOR_TIMEOUT_MS = 8000;
	var UNLOCK_DURATION_MS = 4000;
	var UNLOCK_INTERVAL_MS = 120;
	var OBSERVE_DURATION_MS = 5000;

	function findLanguageSelect() {
		for (const selector of paizaLanguageSelect.selects) {
			const select = document.querySelector(selector);
			if (select) return select;
		}
		return null;
	}

	function applyOption(select, value, page) {
		select.value = value;
		page.triggerChange(select);
		for (const id of paizaLanguageSelect.hiddenFields) {
			const field = document.getElementById(id);
			if (!(field instanceof HTMLInputElement)) continue;
			field.value = value;
			field.dispatchEvent(new Event("change", {bubbles: true}));
		}
	}

	function selectLanguage(target, page) {
		const select = findLanguageSelect();
		if (!select || select.disabled) return false;
		const option2 = [...select.options].find(({text}) => isLanguageOption(text, target));
		if (!option2) return false;
		const placeholder = [...select.options].find(({value}) => value === "");
		if (placeholder) applyOption(select, placeholder.value, page);
		applyOption(select, option2.value, page);
		return select.value === option2.value;
	}

	function unlockTextInputs() {
		for (const input of document.querySelectorAll(".ace_text-input")) {
			input.removeAttribute("readonly");
			input.disabled = false;
			if (input.tabIndex < 0) input.tabIndex = 0;
		}
	}

	async function unlockEditor({editors, judge}) {
		const target = judge?.submission;
		const editor = target ? await editors.locate(target, {timeoutMs: EDITOR_TIMEOUT_MS}) : null;
		const deadline = Date.now() + UNLOCK_DURATION_MS;
		while (editor?.isReadOnly() && Date.now() < deadline) {
			editor.setWritable();
			unlockTextInputs();
			await sleep(UNLOCK_INTERVAL_MS);
		}
	}

	var paizaLanguage = defineFeature({
		id: "paiza-language",
		title: "paizaLanguage.title",
		description: "paizaLanguage.description",
		category: "category.execution",
		defaultEnabled: true,
		routes: ["paiza:page"],
		phase: "ready",
		options: {
			language: option.text("", "paizaLanguage.language"),
		},
		async start(context) {
			const target = context.options.language.trim().toLowerCase();
			if (!target) return;
			for (let attempt = 0; attempt < RETRY_COUNT; attempt++) {
				if (selectLanguage(target, context.page)) break;
				await sleep(RETRY_INTERVAL_MS);
			}
			await sleep(AFTER_SELECTION_DELAY_MS);
			await unlockEditor(context);
			const observer = new MutationObserver(() => {
				if (!selectLanguage(target, context.page)) return;
				observer.disconnect();
				sleep(AFTER_SELECTION_DELAY_MS).then(() => unlockEditor(context));
			});
			observer.observe(document.body, {childList: true, subtree: true});
			setTimeout(() => observer.disconnect(), OBSERVE_DURATION_MS);
		},
	});

	// CpToolkit/src/features/rating-graph/index.ts
	function createGraphButton(textContent, onClick) {
		return h("button", {
			className: `btn btn-default ${PAGE_BUTTON_CLASS}`,
			type: "button",
			textContent,
			onclick: onClick,
		});
	}

	var ratingGraph = defineFeature({
		id: "rating-graph",
		title: "ratingGraph.title",
		description: "ratingGraph.description",
		category: "category.rating",
		defaultEnabled: true,
		routes: ["atcoder:user"],
		phase: "load",
		options: {
			recentByDefault: asButtons(option.boolean(true, "ratingGraph.recentByDefault"), {
				off: "ratingGraph.showAll",
				on: "ratingGraph.showRecent",
			}),
			recentRange: option.text("20", "ratingGraph.recentRange", {
				validate: (value) => parseRecentRange(value) !== null,
				invalidMessage: "ratingGraph.recentRangeInvalid",
			}),
		},
		async start({options, ratingGraph: graph, site, translate}) {
			const userName = /^\/users\/([^/?#]+)/.exec(location.pathname)?.[1];
			const buttonGroup = [...document.querySelectorAll(".btn-text-group")].at(-1);
			if (!userName || !buttonGroup) return;
			const heuristic = new URLSearchParams(location.search).get("contestType") === "heuristic";
			const url = `/users/${userName}/history/json${heuristic ? "?contestType=heuristic" : ""}`;
			const response = await site.send({url});
			const history = safeJsonParse(response.text, []);
			if (!(await graph.prepare(ratedPerformances(history)))) return;
			const recentRange = parseRecentRange(options.recentRange);
			const view = {showPerformance: true, recentOnly: options.recentByDefault};
			const redraw = () => {
				for (const {button, recentOnly} of periods) {
					const selected = view.recentOnly === recentOnly;
					button.classList.toggle("btn-success", selected);
					button.setAttribute("aria-pressed", String(selected));
				}
				graph.draw({showPerformance: view.showPerformance, recent: view.recentOnly ? recentRange : null});
			};
			const periods = [false, true].map((recentOnly) => ({
				recentOnly,
				button: createGraphButton(
					translate(recentOnly ? "ratingGraph.showRecent" : "ratingGraph.showAll"),
					() => {
						view.recentOnly = recentOnly;
						redraw();
					},
				),
			}));
			const performanceButton = createGraphButton(translate("ratingGraph.togglePerformance"), () => {
				view.showPerformance = !view.showPerformance;
				redraw();
			});
			const periodGroup = h("div", {className: "btn-group"}, ...periods.map(({button}) => button));
			periodGroup.setAttribute("role", "group");
			const tabs = document.querySelector("#ratingGraph")?.parentElement?.querySelector(".btn-group");
			(tabs?.parentElement ?? buttonGroup).append(
				h("span", {className: "cp-graph-controls"}, performanceButton, periodGroup),
			);
			redraw();
		},
	});

	// CpToolkit/src/domain/submission/verdict.ts
	var REJECTED = new Set(["WA", "TLE", "MLE", "RE", "CE", "OLE", "QLE", "PE", "ILE", "J_TLE", "NoOut"]);

	function verdictKind(code) {
		if (code === "AC") return "accepted";
		return REJECTED.has(code) ? "rejected" : "other";
	}

	// CpToolkit/src/features/result-notifier/announce.ts
	var TONES = {accepted: "success", rejected: "warning", other: "neutral"};
	var BAND_COLORS = {accepted: "#5cb85c", rejected: "#f0ad4e", other: "#777777"};
	var announceOptions = {
		desktop: option.boolean(true, "resultNotifier.desktop"),
		notification: featureToastPlaceOption,
		size: featureToastSizeOption,
		design: option.select("badge", "resultNotifier.design", [
			{value: "badge", label: "resultNotifier.designBadge"},
			{value: "tile", label: "resultNotifier.designTile"},
			{value: "band", label: "resultNotifier.designBand"},
		]),
	};

	function toastContent({title = "", metrics, url}) {
		return {title, detail: metrics.filter(Boolean).join(" · "), href: url};
	}

	function showResultToast(result, options) {
		const toast = showToast({
			place: options.notification,
			size: options.size,
			...toastContent(result),
			tone: TONES[verdictKind(result.verdict)],
			verdict: {status: result.verdict, design: options.design},
			duration: "normal",
		});
		return (next) => toast.update(toastContent(next));
	}

	function notifyDesktop({verdict, title = "", metrics, url}, options, notifier, tag) {
		if (options.desktop && !document.hasFocus()) {
			notifier.notify({
				title: `${verdict}: ${title}`,
				text: metrics.join("  "),
				badge: {text: verdict, color: BAND_COLORS[verdictKind(verdict)]},
				url,
				tag,
			});
		}
	}

	function announceResult(result, options, notifier, tag) {
		showResultToast(result, options);
		notifyDesktop(result, options, notifier, tag);
	}

	// CpToolkit/src/features/result-notifier/design.ts
	var notificationDesign = defineFeature({
		id: "notification-design",
		title: "notificationDesign.title",
		description: "notificationDesign.description",
		category: "category.submission",
		defaultEnabled: false,
		routes: ["codeforces:page", "yukicoder:page"],
		phase: "ready",
		options: {...announceOptions, notification: replacedToastPlaceOption},
		live: true,
		start({options, notifier, siteNotice}) {
			const source = siteNotice();
			if (!source)
				return () => {
					return;
				};
			let active = true;
			const stop = source.watch(
				({summary, detail}) => {
					if (!active) return;
					const rewrite = showResultToast(summary, options);
					detail.then((result) => {
						if (!active) return;
						rewrite(result);
						notifyDesktop(result, options, notifier, `notification-design:${result.url}`);
					});
				},
				() => resolveToastPlace(options.notification) !== "off",
			);
			return () => {
				active = false;
				stop();
			};
		},
	});

	// CpToolkit/src/application/submission/pending-submissions.ts
	var isPendingList = isArrayOf(
		isObjectOf({
			id: isString,
			contestId: isString,
			taskName: isString,
			addedAt: isNumber,
		}),
	);
	var PENDING_LIFETIME_MS = 30 * 60 * 1000;
	var FOCUS_REFRESH_MS = 1000;
	var FOCUS_TIMEOUT_MS = 3000;

	class PendingSubmissions {
		state;
		pendingKey;
		lastFocusKey;

		constructor(state, site = "atcoder") {
			this.state = state;
			const prefix = site === "atcoder" ? "result-notifier" : `result-notifier:${site}`;
			this.pendingKey = `${prefix}:pending`;
			this.lastFocusKey = `${prefix}:lastFocus`;
		}

		list(now) {
			const pending = readStored(this.state, this.pendingKey, isPendingList, []);
			return pending.filter(({addedAt}) => now - addedAt < PENDING_LIFETIME_MS);
		}

		add(submissions, now) {
			const current = this.list(now);
			const known = new Set(current.map(({id}) => id));
			this.state.set(this.pendingKey, [...current, ...submissions.filter(({id}) => !known.has(id))]);
		}

		remove(ids, now) {
			const removed = new Set(ids);
			this.state.set(
				this.pendingKey,
				this.list(now).filter(({id}) => !removed.has(id)),
			);
		}

		subscribe(listener) {
			return this.state.subscribeRemote(this.pendingKey, listener);
		}

		markFocused(now) {
			if (now - this.lastFocus() >= FOCUS_REFRESH_MS) this.state.set(this.lastFocusKey, now);
		}

		clearFocus() {
			this.state.set(this.lastFocusKey, 0);
		}

		isFocusedElsewhere(now) {
			return now - this.lastFocus() < FOCUS_TIMEOUT_MS;
		}

		lastFocus() {
			return readStored(this.state, this.lastFocusKey, isNumber, 0);
		}
	}

	// CpToolkit/src/features/result-notifier/index.ts
	var TICK_INTERVAL_MS2 = 100;
	var FIRST_BACKOFF_MS = 5000;
	var MAX_BACKOFF_MS = 60000;
	var resultNotifier = defineFeature({
		id: "result-notifier",
		title: "resultNotifier.title",
		description: "resultNotifier.description",
		category: "category.submission",
		defaultEnabled: ["atcoder"],
		routes: ["atcoder:page", "atcoder:home", "aoj:page", "libraryChecker:page", "libraryChecker:submission"],
		phase: "ready",
		options: announceOptions,
		live: true,
		start({options, logger, notifier, resultSource, state, ticker}) {
			const source = resultSource();
			if (!source)
				return () => {
					return;
				};
			const pending = new PendingSubmissions(state, source.site);
			const reservation = new PollReservation("result-notifier");
			const notify = (submission, result) => {
				announceResult(
					{...result, title: submission.taskName || (result.title ?? "")},
					options,
					notifier,
					`result-notifier:${submission.id}`,
				);
			};
			const report = (submissions, {finished, dropped = [], nextIntervalMs}) => {
				const now = Date.now();
				const waiting = new Set(pending.list(now).map((submission) => submission.id));
				const notified = submissions.flatMap((submission) => {
					const result = finished.get(submission.id);
					if (!result || !waiting.has(submission.id)) return [];
					notify(submission, result);
					return [submission.id];
				});
				pending.remove([...notified, ...dropped], now);
				if (nextIntervalMs !== undefined) reservation.postpone(now + nextIntervalMs);
			};
			let checking = false;
			let failures = 0;
			let stopTicker = null;
			const claim = async () => {
				let submissions = [];
				const claimed = await reservation.claim(Date.now, source.intervalMs, () => {
					const now = Date.now();
					if (controller.signal.aborted || (!document.hasFocus() && pending.isFocusedElsewhere(now)))
						return false;
					submissions = pending.list(now);
					return submissions.length > 0;
				});
				return claimed ? submissions : [];
			};
			const check = async () => {
				checking = true;
				try {
					const submissions = await claim();
					if (submissions.length === 0) return;
					const outcome = await source.check(submissions);
					if (controller.signal.aborted) return;
					report(submissions, outcome);
					if (outcome.ok) {
						failures = 0;
						return;
					}
				} catch (error) {
					logger.debug("Could not check the results", error);
				} finally {
					checking = false;
				}
				if (controller.signal.aborted) return;
				failures += 1;
				reservation.postpone(Date.now() + Math.min(FIRST_BACKOFF_MS * 2 ** (failures - 1), MAX_BACKOFF_MS));
			};
			const poll = () => {
				if (controller.signal.aborted) return;
				const now = Date.now();
				const submissions = pending.list(now);
				if (submissions.length === 0) {
					stopTicker?.();
					stopTicker = null;
					return;
				}
				stopTicker ??= ticker.start(TICK_INTERVAL_MS2, poll);
				if (document.hasFocus()) pending.markFocused(now);
				else if (pending.isFocusedElsewhere(now)) return;
				if (!checking && reservation.isDue(now)) check();
			};
			const controller = new AbortController();
			window.addEventListener("blur", () => pending.clearFocus(), {signal: controller.signal});
			const unsubscribe = pending.subscribe(poll);
			const stopWatching = source.watch((submissions) => {
				if (controller.signal.aborted || submissions.length === 0) return;
				pending.add(submissions, Date.now());
				poll();
			});
			if (!stopTicker) poll();
			return () => {
				controller.abort();
				unsubscribe();
				stopWatching();
				stopTicker?.();
				stopTicker = null;
			};
		},
	});

	// CpToolkit/src/features/sample-copy/index.ts
	var sampleCopy = defineFeature({
		id: "sample-copy",
		title: "sampleCopy.title",
		description: "sampleCopy.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["aoj:page", "libraryChecker:page", "yukicoder:problem", "codeforces:problem"],
		phase: "ready",
		options: {},
		live: true,
		start({clipboard, translate, watchSampleBlocks}) {
			const buttons = new Map();
			const createButton = ({block, read, newlineAtEnd}, label) => {
				const button = h("button", {
					type: "button",
					className: `btn btn-default btn-sm cp-sample-copy cp-copy ${PAGE_BUTTON_CLASS}`,
					textContent: label,
				});
				button.addEventListener("click", (event) => {
					event.preventDefault();
					const text = read ? read() : (block.textContent ?? "");
					clipboard.write(
						newlineAtEnd &&
							!text.endsWith(`
`)
							? `${text}
`
							: text,
					);
					showCopied(button);
				});
				return button;
			};
			const stop = watchSampleBlocks((found) => {
				const blocks = new Set(found.map(({block}) => block));
				for (const [block, button] of buttons) {
					if (blocks.has(block) && button.isConnected) continue;
					button.remove();
					buttons.delete(block);
				}
				for (const ref of found) {
					const {heading, block, part} = ref;
					if (buttons.has(block)) continue;
					const shared = found.filter((other) => other.heading === heading).length > 1;
					const key = !shared
						? "statementCopy.copy"
						: part === "input"
							? "sampleCopy.input"
							: "sampleCopy.output";
					const button = createButton(ref, translate(key));
					placeSampleButton(heading, button);
					buttons.set(block, button);
				}
			});
			return () => {
				stop();
				for (const button of buttons.values()) button.remove();
			};
		},
	});

	// CpToolkit/src/domain/source/comment.ts
	var SHEBANG_PATTERN = /^#![^\n]*\n/;
	var VARIABLE_PATTERN = /\{(\w+)\}/g;

	function fillVariables(text, values) {
		return text.replace(VARIABLE_PATTERN, (match, name) =>
			Object.hasOwn(values, name) ? (values[name] ?? match) : match,
		);
	}

	function toComment(text, {line, open, close}, style) {
		const lines = text.split(`
`);
		const canUseBlock = open !== undefined && close !== undefined && !text.includes(close);
		if (canUseBlock && style === "block")
			return [open, ...lines, close].join(`
`);
		if (line !== undefined)
			return lines.map((item) => (item ? `${line} ${item}` : line)).join(`
`);
		return canUseBlock
			? lines.map((item) => `${open} ${item} ${close}`).join(`
`)
			: null;
	}

	function isWholeCode(code, pasted) {
		return normalizeNewlines(code).trim() === normalizeNewlines(pasted).trim();
	}

	function headerOffset(code, {preamble}) {
		const head = SHEBANG_PATTERN.exec(code) ?? (preamble === undefined ? null : new RegExp(preamble).exec(code));
		return head?.[0].length ?? 0;
	}

	function insertHeader(code, block, syntax) {
		const offset = headerOffset(code, syntax);
		return `${code.slice(0, offset)}${block}${code.slice(offset)}`;
	}

	function footerOffset(code, {trailer}) {
		return (trailer === undefined ? null : new RegExp(trailer).exec(code))?.index ?? code.length;
	}

	function insertFooter(code, block, syntax) {
		const end = footerOffset(code, syntax);
		const body = code.slice(0, end).trimEnd();
		return `${body}${
			body
				? `
`
				: ""
		}${block}${code.slice(end)}`;
	}

	function replaceBlock(code, current, next, fromEnd, syntax = {}) {
		const index = fromEnd ? footerOffset(code, syntax) - current.length : headerOffset(code, syntax);
		if (
			index < 0 ||
			!current ||
			!code.startsWith(current, index) ||
			(index > 0 &&
				code[index - 1] !==
					`
`)
		)
			return null;
		return `${code.slice(0, index)}${next}${code.slice(index + current.length)}`;
	}

	// CpToolkit/src/application/source/runner-header.ts
	async function loadRunnerHeader(localRunner, language, name = "") {
		if (!language?.family || !localRunner.isAvailable()) return "";
		try {
			const compiler = await localRunner.compilerFor(language);
			if (!compiler) return "";
			const header = (await localRunner.header(compiler, name.trim() || true))?.trimEnd();
			return header
				? `${normalizeNewlines(header)}

`
				: "";
		} catch (error) {
			if (isUnreachable(error)) return "";
			throw error;
		}
	}

	function runnerHeaderFailure(error, translate) {
		if (!(error instanceof LocalRunnerError) || !error.notify) return null;
		return {title: translate("sourceComments.runnerHeaderFailed"), detail: localRunnerErrorText(error, translate)};
	}

	function withRunnerHeader(code, block, syntax) {
		const body = normalizeNewlines(code);
		if (includesSubmissionHeader(body, block.trimEnd(), headerOffset(body, syntax))) return code;
		return insertHeader(body, block, syntax);
	}

	// CpToolkit/src/features/source-comments/blocks.ts
	function createBlockComposer({order, onUnsupported}) {
		let inserted = {};
		let previousSyntax = {};
		let applied = false;
		const compose = (source, runner, refresh, {syntax, render}) => {
			const active = new Set();
			const original = normalizeNewlines(source);
			if (refresh && !original.trim()) return {code: source, commit() {
			}};
			let body = original;
			const lost = {};
			for (const slot of order) {
				const old = inserted[slot];
				if (!refresh || old === undefined) continue;
				if (old === "") {
					active.add(slot);
					continue;
				}
				const rest = replaceBlock(body, old, "", slot === "footer", previousSyntax);
				if (rest !== null) {
					active.add(slot);
					body = rest;
				} else lost[slot] = old;
			}
			const blocks = {};
			const variants = {};
			let unsupported = false;
			for (const slot of order) {
				if (refresh && !active.has(slot) && !(slot === "runner" && !inserted.runner && applied)) continue;
				let block = runner;
				if (slot !== "runner") {
					const content = render(slot);
					block = content.block;
					variants[slot] = content.variants;
				}
				if (block === null) {
					unsupported = true;
					block = refresh ? (inserted[slot] ?? "") : "";
				}
				if (block || active.has(slot)) blocks[slot] = block;
			}
			for (const slot of order) {
				if (refresh && inserted[slot] !== "") continue;
				const block = blocks[slot];
				if (!block) continue;
				const target = slot === "footer" ? insertFooter(body, "", syntax) : body;
				let rest = null;
				for (const candidate of [block, ...(variants[slot] ?? [])]) {
					rest = replaceBlock(target, candidate, "", slot === "footer", syntax);
					if (rest !== null) break;
				}
				if (rest !== null) body = rest;
				else if (slot === "runner") {
					const offset = headerOffset(body, syntax);
					const header = block.trimEnd();
					if (includesSubmissionHeader(body, header, offset)) {
						const end = offset + header.length;
						body =
							body.slice(0, offset) +
							body.slice(
								end +
									(body[end] ===
									`
`
										? 1
										: 0),
							);
					}
				}
			}
			const head = order
				.filter((slot) => slot !== "footer")
				.map((slot) => blocks[slot] ?? "")
				.join("");
			if (head) body = insertHeader(body, head, syntax);
			if (blocks.footer) body = insertFooter(body, blocks.footer, syntax);
			const code = body === original ? source : body;
			return {
				code,
				commit() {
					inserted = {...lost, ...blocks};
					previousSyntax = syntax;
					onUnsupported(unsupported);
				},
			};
		};
		return {
			compose,
			markApplied() {
				applied = true;
			},
			get applied() {
				return applied;
			},
			get runner() {
				return inserted.runner ?? "";
			},
			reset() {
				inserted = {};
				applied = false;
			},
		};
	}

	// CpToolkit/src/features/source-comments/comment-format.ts
	function commentFormatOf({commentOut, multiline}) {
		if (!commentOut) return "none";
		return multiline ? "block" : "line";
	}

	function commentFields(format) {
		return {commentOut: format !== "none", multiline: format === "block"};
	}

	function commentChoices(translate, family) {
		const syntax = family === null ? null : commentSyntaxOf(languageCatalog, family);
		const block =
			syntax?.open !== undefined && syntax.close !== undefined ? `${syntax.open} ${syntax.close}` : null;
		const withSymbols = (label, symbols) => {
			return symbols
				? translate("sourceComments.formatSymbols")
						.replace("{format}", label)
						.replace("{symbols}", () => symbols)
				: label;
		};
		return [
			{value: "line", label: withSymbols(translate("sourceComments.formatLine"), syntax?.line ?? block)},
			...(syntax && block === null
				? []
				: [{value: "block", label: withSymbols(translate("sourceComments.formatBlock"), block)}]),
			{value: "none", label: translate("sourceComments.formatNone")},
		];
	}

	// CpToolkit/src/features/source-comments/snippet-editor.ts
	var ALL_SITES2 = "all";
	var PLACEHOLDERS = {
		template: "sourceComments.templatePlaceholder",
		header: "sourceComments.placeholder",
		footer: "sourceComments.placeholder",
	};

	function insertTab(textarea, event) {
		if (event.key !== "Tab" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
		event.preventDefault();
		if (document.execCommand?.("insertText", false, "\t")) return;
		textarea.setRangeText("\t", textarea.selectionStart, textarea.selectionEnd, "end");
		textarea.dispatchEvent(new Event("input"));
	}

	function createSnippetEditor(options) {
		const {translate, onInput, onCommit} = options;
		const name = h("input", {
			type: "text",
			className: "snippet-name",
			placeholder: translate("sourceComments.name"),
			spellcheck: false,
		});
		name.setAttribute("aria-label", translate("sourceComments.name"));
		const language = h("select", {className: "snippet-language"});
		language.setAttribute("aria-label", translate("sourceComments.language"));
		const site = h("select", {className: "snippet-site"});
		site.setAttribute("aria-label", translate("sourceComments.site"));
		site.append(
			h("option", {value: ALL_SITES2, textContent: translate("sourceComments.allSites")}),
			...options.sites.map(({id, name: textContent}) => h("option", {value: id, textContent})),
		);
		const textarea = h("textarea", {className: "snippet-text", spellcheck: false, wrap: "off"});
		textarea.addEventListener("keydown", (event) => insertTab(textarea, event));
		const checkbox = (className, label, onChange) => {
			const input = h("input", {type: "checkbox", className, onchange: () => onChange(input.checked)});
			return {element: h("label", {}, input, translate(label)), input};
		};
		const use = checkbox("snippet-use", "sourceComments.use", options.onUse);
		const format = h("select", {className: "snippet-format"});
		const formatField = h("label", {}, translate("sourceComments.format"), format);
		let chosen = "line";
		format.addEventListener("input", () => {
			chosen = format.value;
		});
		for (const field of [name, textarea, language, site, format]) {
			field.addEventListener("input", onInput);
		}
		for (const field of [name, textarea, language, site, format]) field.addEventListener("change", onCommit);
		const button = (className, label, onclick) => {
			return h("button", {type: "button", className, textContent: translate(label), onclick});
		};
		const duplicate = button("snippet-duplicate", "sourceComments.duplicate", options.onDuplicate);
		const remove = button("snippet-delete", "sourceComments.remove", options.onDelete);
		const override = button("snippet-override", "sourceComments.override", options.onOverride);
		const revert = button("snippet-revert", "sourceComments.revert", options.onRevert);
		const note = h("p", {className: "snippet-note", textContent: translate("sourceComments.overrideNote")});
		const header = h("div", {className: "snippet-row snippet-header"}, name, language, site);
		const checks = h("div", {className: "snippet-row"}, use.element, formatField);
		const actions = h("div", {className: "snippet-row"}, duplicate, remove, override, revert);
		const variables = h("p", {className: "snippet-help"});
		let formatFamily;
		const setFormats = (family) => {
			if (formatFamily !== family) {
				const choices = commentChoices(translate, family === ALL_LANGUAGES ? null : family);
				format.replaceChildren(...choices.map(({value, label}) => h("option", {value, textContent: label})));
				formatFamily = family;
			}
			format.value = chosen;
			if (!format.value) format.value = "line";
		};
		language.addEventListener("input", () => setFormats(language.value));
		let hasAllLanguages;
		const setLanguages = (kind) => {
			if (hasAllLanguages === (kind !== "template")) return;
			hasAllLanguages = kind !== "template";
			const choices = languageCatalog.families.map(({id, name}) => h("option", {value: id, textContent: name}));
			if (hasAllLanguages)
				choices.unshift(
					h("option", {value: ALL_LANGUAGES, textContent: translate("sourceComments.allLanguages")}),
				);
			language.replaceChildren(...choices);
		};
		return {
			element: h("div", {className: "snippet-editor"}, note, header, textarea, checks, actions, variables),
			show(view) {
				setLanguages(view.kind);
				name.value = view.name;
				language.value = view.language;
				site.value = view.site;
				textarea.value = view.text;
				textarea.placeholder = translate(PLACEHOLDERS[view.kind]);
				chosen = commentFormatOf(view);
				setFormats(view.language);
				this.showControls(view);
			},
			showControls({kind, type, used, canOverride}) {
				const isOverride = type === "override";
				note.hidden = !isOverride;
				header.hidden = isOverride;
				use.element.hidden = type !== "item";
				use.input.checked = used;
				formatField.hidden = kind === "template";
				duplicate.hidden = type !== "item";
				remove.hidden = type !== "item";
				override.hidden = !canOverride;
				revert.hidden = !isOverride;
			},
			read() {
				return {
					name: name.value.trim(),
					language: language.value,
					site: site.value,
					text: textarea.value,
					...commentFields(chosen),
				};
			},
			focus: () => textarea.focus(),
			clear() {
				name.value = "";
				textarea.value = "";
			},
			setVariables(text) {
				variables.textContent = text;
			},
		};
	}

	// CpToolkit/src/features/source-comments/session.ts
	function initialSelection(snippets, kind, language, site, override) {
		if (override) return {type: "override"};
		const items = snippets.items.filter((item) => item.kind === kind && (!item.site || item.site === site));
		const fallback =
			kind === "template" && language !== null ? items.find((item) => item.language === language) : items[0];
		const item = selectedSnippet(snippets, kind, language, site) ?? fallback;
		return item ? {type: "item", id: item.id} : {type: "draft"};
	}

	function createSnippetSession({store, task, language, onWrite, currentSite}, first) {
		let kind = first;
		let site = currentSite;
		let selection = {type: "draft"};
		let displayed;
		const write = (change) => {
			const next = store.update(change);
			onWrite(next);
			return next;
		};
		const add = (snippets, draft, selectIfVacant = true) => {
			const id = crypto.randomUUID();
			selection = {type: "item", id};
			return addSnippet(snippets, {...draft, id}, selectIfVacant);
		};
		const currentItem = (snippets) => {
			const current = selection;
			return current.type === "item" ? snippets.items.find((item) => item.id === current.id) : undefined;
		};
		const reset = (next, snippets = store.read()) => {
			kind = next;
			const override =
				kind !== "template" && site === currentSite && snippets.overrides[kind][task()] !== undefined;
			selection = initialSelection(snippets, kind, language(), site, override);
			return snippets;
		};
		return {
			get kind() {
				return kind;
			},
			get site() {
				return site;
			},
			get selection() {
				return selection;
			},
			showTab: reset,
			reload() {
				site = currentSite;
				return reset(kind);
			},
			showSite(next, snippets) {
				site = next;
				return reset(kind, snippets);
			},
			setAutoInsert(enabled) {
				write((snippets) => setAutoInsert(snippets, site, enabled));
			},
			select(next) {
				selection = next;
			},
			endEdit() {
				displayed = undefined;
			},
			view(snippets) {
				const item = currentItem(snippets);
				displayed = item;
				const override =
					kind !== "template" && selection.type === "override" ? snippets.overrides[kind][task()] : undefined;
				const body = override ?? item;
				return {
					kind,
					type: selection.type,
					name: item?.name ?? "",
					language: item?.language ?? (kind === "template" ? (language() ?? "cpp") : ALL_LANGUAGES),
					text: body?.text ?? "",
					commentOut: body?.commentOut ?? true,
					...(body?.multiline !== undefined && {multiline: body.multiline}),
					site: item ? (item.site ?? ALL_SITES2) : site,
					used: item !== undefined && isUsed(snippets, item),
					canOverride:
						kind !== "template" &&
						site === currentSite &&
						selection.type !== "override" &&
						snippets.overrides[kind][task()] === undefined,
				};
			},
			save({name, language: target, site: owner, ...body}) {
				const slot = kind;
				const siteId = owner === ALL_SITES2 ? undefined : owner;
				if (slot !== "template" && selection.type === "override") {
					return {snippets: write((snippets) => setOverride(snippets, slot, task(), body)), conflict: false};
				}
				if (selection.type === "draft" && !body.text.trim() && !name) return null;
				let conflict = false;
				const saved = write((snippets) => {
					if (selection.type === "item") {
						const current = currentItem(snippets);
						if (current && displayed && sameSnippet(current, displayed)) {
							return updateSnippet(snippets, current.id, {name, language: target, site: siteId, ...body});
						}
						conflict = true;
					}
					return add(
						snippets,
						{kind, name, language: target, ...(siteId && {site: siteId}), ...body},
						!conflict,
					);
				});
				if (siteId) site = siteId;
				return {snippets: saved, conflict};
			},
			use(used) {
				const current = selection;
				return write((snippets) =>
					current.type === "item" ? useSnippet(snippets, current.id, used) : snippets,
				);
			},
			duplicate(untitled) {
				return write((snippets) => {
					const item = currentItem(snippets);
					if (!item) return snippets;
					const {id: _id, ...draft} = item;
					return add(snippets, {...draft, name: `${item.name || untitled} (2)`});
				});
			},
			remove() {
				const current = selection;
				return reset(
					kind,
					write((snippets) => (current.type === "item" ? removeSnippet(snippets, current.id) : snippets)),
				);
			},
			override({name: _name, language: _language, site: _site, ...body}) {
				const slot = kind;
				if (slot === "template") return store.read();
				selection = {type: "override"};
				return write((snippets) => setOverride(snippets, slot, task(), body));
			},
			revert() {
				const slot = kind;
				if (slot === "template") return store.read();
				return reset(
					kind,
					write((snippets) => setOverride(snippets, slot, task(), null)),
				);
			},
		};
	}

	// CpToolkit/src/features/source-comments/snippet-list.ts
	function rowsOf({snippets, kind, site, current, task}, translate) {
		const groups = new Map();
		for (const item of snippets.items) {
			if (item.kind !== kind || (item.site && item.site !== site)) continue;
			const group = groups.get(item.language);
			if (group) group.push(item);
			else groups.set(item.language, [item]);
		}
		const rows = [];
		if (kind !== "template" && current && snippets.overrides[kind][task]) {
			rows.push({
				id: null,
				heading: null,
				label: translate("sourceComments.overrideEntry"),
				used: true,
				siteOnly: false,
			});
		}
		const append = (language, heading) => {
			const group = groups.get(language);
			if (!group) return;
			const used = selectedSnippetId(snippets, kind, language, site);
			for (const item of group) {
				rows.push({
					id: item.id,
					heading: item === group[0] ? heading : null,
					label: item.name || translate("sourceComments.untitled"),
					used: used === item.id,
					siteOnly: item.site !== undefined,
				});
			}
		};
		append(ALL_LANGUAGES, translate("sourceComments.allLanguages"));
		for (const {id, name} of languageCatalog.families) append(id, name);
		return rows;
	}

	function sameRow(a, b) {
		return (
			a.id === b.id &&
			a.heading === b.heading &&
			a.label === b.label &&
			a.used === b.used &&
			a.siteOnly === b.siteOnly
		);
	}

	function createSnippetList({translate, onSelect}) {
		const element = h("nav", {className: "snippet-list"});
		let previous = [];
		const buttons = new Map();
		let selected;
		const entry = ({id, label, used, siteOnly}) => {
			const selection = id === null ? {type: "override"} : {type: "item", id};
			const button = h(
				"button",
				{type: "button", className: "snippet-entry", onclick: () => onSelect(selection)},
				h("span", {className: "snippet-entry-name", textContent: label}),
				...(siteOnly
					? [h("span", {className: "snippet-site-only", textContent: translate("sourceComments.siteOnly")})]
					: []),
				...(used
					? [h("span", {className: "snippet-used", textContent: translate("sourceComments.used")})]
					: []),
			);
			button.setAttribute("aria-current", "false");
			if (id !== null) button.dataset.id = id;
			buttons.set(id, button);
			return button;
		};
		const add = h("button", {
			type: "button",
			className: "snippet-new",
			textContent: translate("sourceComments.new"),
			title: "Alt+N",
			onclick: () => onSelect({type: "draft"}),
		});
		element.append(add);
		const rebuild = (rows) => {
			buttons.clear();
			selected = undefined;
			const children = [];
			for (const row of rows) {
				if (row.heading !== null) children.push(h("h4", {textContent: row.heading}));
				children.push(entry(row));
			}
			element.replaceChildren(...children, add);
			previous = rows;
		};
		return {
			element,
			clear: () => rebuild([]),
			render(view) {
				const rows = rowsOf(view, translate);
				if (rows.length !== previous.length || rows.some((row, i) => !sameRow(row, previous[i]))) rebuild(rows);
				const {selection} = view;
				const next =
					selection.type === "draft"
						? undefined
						: buttons.get(selection.type === "item" ? selection.id : null);
				if (next === selected) return;
				selected?.setAttribute("aria-current", "false");
				next?.setAttribute("aria-current", "true");
				selected = next;
			},
		};
	}

	// CpToolkit/src/features/source-comments/source-comments.css
	var source_comments_default = `/* 長いコードを編集できる広さにする。開くたびや内容を選び直すたびに大きさが変わらないよう、高さも決める */
dialog {
	width: min(1120px, calc(100vw - 32px));
	height: min(960px, calc(100vh - 64px));
}

.modal-body {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.site-tabs {
	margin-bottom: 0;
}

.snippet-auto {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 4px 12px;
	font-size: 13px;
}

.snippet-auto label {
	display: inline-flex;
	align-items: center;
	gap: 6px;
}

.snippet-tabs {
	display: flex;
	gap: 4px;
}

.snippet-tabs button {
	border-color: transparent;
	background: transparent;
	color: var(--cp-text-muted);
}

.snippet-tabs button[aria-selected="true"] {
	border-color: var(--cp-accent);
	color: var(--cp-text);
	font-weight: 600;
}

.snippet-layout {
	display: grid;
	grid-template-columns: 200px minmax(0, 1fr);
	gap: 16px;
	flex: 1 0 auto;
	min-height: 360px;
}

.snippet-list {
	display: flex;
	flex-direction: column;
	gap: 2px;
	/* 一覧の長さで画面の中身が伸びないようにし、エディタの欄の高さに合わせる */
	height: 0;
	min-height: 100%;
	padding-right: 8px;
	border-right: 1px solid var(--cp-border);
	overflow-y: auto;
}

.snippet-list h4 {
	margin: 8px 0 2px;
	color: var(--cp-text-muted);
	font-size: 12px;
	font-weight: 600;
}

.snippet-list button {
	display: flex;
	flex-shrink: 0;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	border-color: transparent;
	background: transparent;
	text-align: left;
}

.snippet-list button[aria-current="true"] {
	background: var(--cp-surface-muted);
	font-weight: 600;
}

.snippet-entry-name {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.snippet-used {
	flex-shrink: 0;
	color: var(--cp-accent);
	font-size: 11px;
}

.snippet-site-only {
	flex-shrink: 0;
	margin-left: auto;
	color: var(--cp-text-muted);
	font-size: 11px;
}

.snippet-list .snippet-new {
	justify-content: flex-start;
	margin-top: 8px;
	color: var(--cp-accent);
}

.snippet-editor {
	display: flex;
	flex-direction: column;
	gap: 8px;
	min-width: 0;
}

.snippet-row {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px 16px;
}

.snippet-row label {
	display: inline-flex;
	align-items: center;
	gap: 4px;
}

.snippet-header {
	gap: 8px;
}

.snippet-name,
.snippet-language,
.snippet-site,
.snippet-format,
.snippet-text {
	padding: 4px 8px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface);
	color: var(--cp-text);
	font: inherit;
}

.snippet-name {
	flex: 1 1 160px;
	min-width: 0;
}

.snippet-text {
	flex: 1 0 auto;
	width: 100%;
	min-height: 240px;
	padding: 8px;
	font: 13px/1.5 Consolas, Monaco, "Courier New", monospace;
	tab-size: 4;
	resize: vertical;
}

.snippet-note {
	margin: 0;
	padding: 6px 10px;
	border-radius: 6px;
	background: var(--cp-notice-surface);
	color: var(--cp-notice-text);
	font-size: 13px;
}

.snippet-help {
	margin: 0;
	color: var(--cp-text-muted);
	font-size: 12px;
}

.snippet-status,
.snippet-hint {
	color: var(--cp-text-muted);
	font-size: 12px;
}

.comment-warning {
	color: var(--cp-danger);
	font-size: 13px;
}

.comment-spacer {
	margin-left: auto;
}

.modal-footer .primary {
	border-color: var(--cp-accent);
	background: var(--cp-accent);
	color: var(--cp-on-accent);
}

@media (max-width: 640px) {
	.snippet-layout {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto 1fr;
	}

	.snippet-list {
		height: auto;
		min-height: 0;
		max-height: 160px;
		padding-right: 0;
		padding-bottom: 8px;
		border-right: 0;
		border-bottom: 1px solid var(--cp-border);
	}
}
`;

	// CpToolkit/src/domain/source/variables.ts
	var PROBLEM_URL_PATTERNS = {
		atcoder: /\/contests\/(?<contest>[^/]+)\/tasks\/(?<task>[^/]+)\/?$/,
		codeforces: /\/(?:contest|gym|problemset\/problem)\/(?<contest>\d+)(?:\/problem)?\/(?<task>[A-Za-z]\d*)\/?$/,
		yukicoder: /\/problems\/(?:no\/)?(?<task>\d+)\/?$/,
		aoj: /\/(?<task>(?:(?<contest>[A-Z]+\d*)_\d+_[A-Z])|\d{4})\/?$/,
		libraryChecker: /\/problem\/(?<task>[^/]+)\/?$/,
	};

	function problemIds(judgeId, pathname) {
		const pattern = PROBLEM_URL_PATTERNS[judgeId];
		const groups = pattern?.exec(pathname)?.groups;
		return {task: groups?.["task"] ?? "", contest: groups?.["contest"] ?? ""};
	}

	var TITLE_PREFIXES = {
		atcoder: /^\S+\s+-\s+/,
		codeforces: /^[A-Z]\d*(?:\.| -)\s+/,
	};

	function problemTitle(judgeId, heading) {
		const text = heading.replace(/\s+/g, " ").trim();
		const prefix = TITLE_PREFIXES[judgeId];
		return prefix ? text.replace(prefix, "") : text;
	}

	function localDate(now) {
		const pad = (value) => String(value).padStart(2, "0");
		return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
	}

	// CpToolkit/src/features/source-comments/variables.ts
	var snippetSites = judges.filter(usesSnippets);

	function problemVariables(judge, url, heading) {
		const ids = () => problemIds(judge.id, new URL(url, location.href).pathname);
		const values = {
			url: () => url,
			task: () => ids().task,
			contest: () => ids().contest,
			title: () => problemTitle(judge.id, heading),
			date: () => localDate(new Date()),
		};
		return Object.fromEntries((judge.variables ?? []).map((name) => [name, values[name]()]));
	}

	var LABELS = {
		url: "sourceComments.variableUrl",
		task: "sourceComments.variableTask",
		contest: "sourceComments.variableContest",
		title: "sourceComments.variableTitle",
		date: "sourceComments.variableDate",
	};
	var SITE_LABELS = {
		yukicoder: {task: "sourceComments.variableTaskNumber"},
		aoj: {contest: "sourceComments.variableCourse"},
	};

	function describeVariables(translate, {id, name, variables = []}) {
		const list = variables.map((variable) => translate(SITE_LABELS[id]?.[variable] ?? LABELS[variable]));
		return translate("sourceComments.variables")
			.replace("{site}", name)
			.replace("{list}", () => list.join(translate("sourceComments.variableSeparator")));
	}

	// CpToolkit/src/features/source-comments/panel.ts
	var TAB_LABELS = {
		template: "sourceComments.tabTemplate",
		header: "sourceComments.tabHeader",
		footer: "sourceComments.tabFooter",
	};

	function createCommentPanel(options) {
		const {translate, task, site: currentSite} = options;
		const warning = h("span", {
			className: "comment-warning",
			textContent: translate("sourceComments.unsupported"),
			hidden: true,
		});
		let open;
		const button = h("button", {
			type: "button",
			className: `btn btn-default btn-sm cp-template ${PAGE_BUTTON_CLASS}`,
			textContent: translate("sourceComments.panel"),
			onclick() {
				open ??= createDialog(options, warning, updateButton);
				open();
			},
		});
		const updateButton = (snippets) => {
			const language = options.language();
			const url = task();
			const filled = ["header", "footer"].some((slot) =>
				effectiveAffix(snippets, slot, url, language, currentSite)?.text.trim(),
			);
			button.classList.toggle("btn-info", filled);
			button.classList.toggle("btn-default", !filled);
		};
		return {
			button,
			reload: updateButton,
			setUnsupported(unsupported) {
				if (unsupported && warning.hidden) {
					showToast({
						place: options.notification,
						title: translate("sourceComments.notInserted"),
						detail: translate("sourceComments.unsupported"),
						tone: "warning",
						duration: "normal",
					});
				}
				warning.hidden = !unsupported;
			},
		};
	}

	function createDialog(options, warning, updateButton) {
		const {store, translate, task, site: currentSite, onChange} = options;
		const modal = createModal({
			title: translate("sourceComments.panel"),
			closeLabel: translate("settings.close"),
			css: `${site_tabs_default}
${source_comments_default}`,
		});
		let dirty = false;
		const status = h("span", {className: "snippet-status"});
		status.setAttribute("role", "status");
		const setStatus = (key) => {
			status.textContent = key === null ? "" : translate(key);
		};
		const hint = h("span", {className: "snippet-hint"});
		const primary = h("button", {type: "button", className: "primary", onclick: () => run()});
		const tabs = SNIPPET_KINDS.map((value) => {
			const tab = h("button", {
				type: "button",
				textContent: translate(TAB_LABELS[value]),
				onclick: () => showTab(value),
			});
			tab.dataset.tab = value;
			return tab;
		});
		const session = createSnippetSession(
			{
				store,
				task,
				language: options.language,
				currentSite,
				onWrite(snippets) {
					setStatus("sourceComments.saved");
					updateButton(snippets);
					onChange(snippets);
				},
			},
			"template",
		);
		const siteTabs = createSiteTabs({
			label: translate("settings.sites"),
			current: currentSite,
			onSelect: (id) => showSite(id),
		});
		const autoInsert = h("input", {
			type: "checkbox",
			className: "snippet-auto-insert",
			onchange: () => session.setAutoInsert(autoInsert.checked),
		});
		const autoInsertLabel = h("span");
		const autoInsertRow = h(
			"div",
			{className: "snippet-auto"},
			h("label", {}, autoInsert, autoInsertLabel),
			h("span", {className: "snippet-hint", textContent: translate("sourceComments.autoInsertNote")}),
		);
		let lastSite;
		let lastKind;
		const renderAround = (snippets) => {
			const {kind, site, selection} = session;
			list.render({snippets, kind, site, current: site === currentSite, task: task(), selection});
			autoInsert.checked = isAutoInsert(snippets, site);
			if (lastSite === site && lastKind === kind) return;
			if (lastSite !== site) siteTabs.render(snippetSites, site);
			lastSite = site;
			lastKind = kind;
			const isTemplate = kind === "template";
			for (const tab of tabs) tab.setAttribute("aria-selected", String(tab.dataset.tab === kind));
			autoInsertRow.hidden = !isTemplate;
			const judge = snippetSites.find(({id}) => id === site);
			autoInsertLabel.textContent = translate("sourceComments.autoInsert").replace("{site}", judge.name);
			editor.setVariables(describeVariables(translate, judge));
			primary.hidden = !isTemplate && site !== currentSite;
			hint.hidden = primary.hidden;
			primary.textContent = translate(isTemplate ? "sourceComments.insert" : "sourceComments.apply");
			hint.textContent = translate(isTemplate ? "sourceComments.insertHint" : "sourceComments.applyHint");
		};
		const show = (snippets) => {
			renderAround(snippets);
			editor.show(session.view(snippets));
			dirty = false;
		};
		const commit = (redraw = true) => {
			if (!dirty) return;
			dirty = false;
			const result = session.save(editor.read());
			if (!result) {
				setStatus(null);
				return;
			}
			if (result.conflict) {
				setStatus("sourceComments.savedCopy");
				showToast({
					place: options.notification,
					title: translate("sourceComments.savedCopy"),
					detail: translate("sourceComments.conflict"),
					tone: "warning",
					duration: "normal",
				});
			}
			const {snippets} = result;
			if (redraw) {
				renderAround(snippets);
				editor.showControls(session.view(snippets));
			}
			return snippets;
		};
		const select = (next) => {
			const snippets = commit(false) ?? store.read();
			session.select(next);
			show(snippets);
			if (next.type === "draft") editor.focus();
		};
		const showTab = (next) => {
			show(session.showTab(next, commit(false)));
		};
		const showSite = (next) => {
			show(session.showSite(next, commit(false)));
		};
		const list = createSnippetList({translate, onSelect: select});
		const editor = createSnippetEditor({
			translate,
			sites: snippetSites,
			onInput() {
				dirty = true;
				setStatus("sourceComments.unsaved");
			},
			onCommit: () => commit(),
			onUse(used) {
				commit();
				show(session.use(used));
			},
			onDuplicate() {
				commit();
				show(session.duplicate(translate("sourceComments.untitled")));
			},
			onDelete() {
				if (editor.read().text.trim() && !window.confirm(translate("sourceComments.removeConfirm"))) return;
				show(session.remove());
			},
			onOverride() {
				show(session.override(editor.read()));
			},
			onRevert() {
				if (editor.read().text.trim() && !window.confirm(translate("sourceComments.revertConfirm"))) return;
				show(session.revert());
			},
		});
		const run = () => {
			commit();
			if (session.kind !== "template") {
				if (session.site !== currentSite) return;
				options.onApply();
				modal.close();
				return;
			}
			const {text} = editor.read();
			if (!text.trim()) return;
			modal.close();
			options.onInsertTemplate(text);
		};
		modal.body.append(
			siteTabs.element,
			h("div", {className: "snippet-tabs", role: "tablist"}, ...tabs),
			autoInsertRow,
			h("div", {className: "snippet-layout"}, list.element, editor.element),
		);
		modal.footer.append(status, warning, h("span", {className: "comment-spacer"}), hint, primary);
		modal.element.addEventListener("mousedown", (event) => {
			if (event.target instanceof Element && event.target.closest("button")) event.preventDefault();
		});
		modal.element.addEventListener("keydown", (event) => {
			event.stopPropagation();
			if (event.isComposing) return;
			const combo = comboOf(event).replace(/^Cmd\+/, "Ctrl+");
			const tab = /^Alt\+([1-3])$/.exec(combo);
			if (combo === "Ctrl+Enter") run();
			else if (combo === "Ctrl+S") commit();
			else if (combo === "Alt+N") select({type: "draft"});
			else if (tab) {
				const next = SNIPPET_KINDS[Number(tab[1]) - 1];
				if (next) showTab(next);
			} else return;
			event.preventDefault();
		});
		modal.element.addEventListener("close", () => {
			if (modal.element.open) return;
			commit(false);
			list.clear();
			editor.clear();
			session.endEdit();
		});
		return () => {
			if (modal.element.open) return;
			setStatus(null);
			show(session.reload());
			modal.open();
		};
	}

	// CpToolkit/src/features/source-comments/index.ts
	var sourceComments = defineFeature({
		id: "source-comments",
		title: "sourceComments.title",
		description: "sourceComments.description",
		category: "category.submission",
		defaultEnabled: true,
		routes: SUBMISSION_ROUTES.filter((route) => snippetSites.some(({id}) => route.startsWith(`${id}:`))),
		phase: "ready",
		options: {
			runnerHeader: option.select("above", "sourceComments.runnerHeader", [
				{value: "above", label: "sourceComments.runnerHeaderAbove"},
				{value: "below", label: "sourceComments.runnerHeaderBelow"},
				{value: "none", label: "sourceComments.runnerHeaderNone"},
			]),
			runnerHeaderName: sharedAcrossSites(
				option.text("", "sourceComments.runnerHeaderName", {
					validate: (value) => value === "" || /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(value),
					invalidMessage: "sourceComments.runnerHeaderNameInvalid",
				}),
			),
			notification: featureToastPlaceOption,
		},
		async start(services) {
			const {options, judge, localRunner, editors, paste, state, translate, submissionForm} = services;
			const target = judge?.submission;
			if (!target || !usesSnippets(judge)) return;
			const site = judge.id;
			const form = await submissionForm(target);
			const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
			const editor = await editors.locate(target, lookup);
			if (!editor || editor.isReadOnly()) return;
			const submitButton = () => form.submitButton();
			if (!target.replacesEditor && !codeToolAnchor(target.codeTools) && !submitButton()) return;
			form.holdSubmitWhile(paste, () =>
				showActionWarning({place: options.notification, ...submitCanceled(translate)}),
			);
			const store = new SnippetStore(state);
			let contentRevision = 0;
			let autoInserted = null;
			const familyOf = () => form.language(editor)?.family ?? editor.commentFamily?.() ?? null;
			const fill = (text) => fillVariables(text, problemVariables(judge, form.task(), form.title()));
			const order =
				options.runnerHeader === "above" ? ["runner", "header", "footer"] : ["header", "runner", "footer"];
			const blocks = createBlockComposer({
				order,
				onUnsupported: (unsupported) => panel.setUnsupported(unsupported),
			});
			const compose = (code, runner, refresh, snippets) => {
				const family = familyOf();
				const syntax = family ? commentSyntaxOf(languageCatalog, family) : null;
				const url = form.task();
				let variables;
				const render = (slot) => {
					const body = effectiveAffix(snippets, slot, url, family, site);
					if (!body) return {block: "", variants: []};
					const text = body.text.trimEnd();
					const filled = text.includes("{")
						? fillVariables(text, (variables ??= problemVariables(judge, url, form.title())))
						: text;
					if (!filled) return {block: "", variants: []};
					const commented = (style) => {
						const comment = syntax && toComment(filled, syntax, style);
						return comment === null
							? null
							: `${comment}
`;
					};
					const style = body.multiline ? "block" : "line";
					const block = body.commentOut
						? commented(style)
						: `${filled}
`;
					const variants = [];
					if (!refresh && block) {
						for (const other of ["line", "block"]) {
							if (body.commentOut && other === style) continue;
							const candidate = commented(other);
							if (candidate && candidate !== block) variants.push(candidate);
						}
					}
					return {block, variants};
				};
				return blocks.compose(code, runner, refresh, {syntax: syntax ?? {}, render});
			};
			const isUntouched = (code) => autoInserted !== null && normalizeNewlines(code) === autoInserted;
			const process = async (code, context, mode, snippets) => {
				let runner = "";
				try {
					if (options.runnerHeader !== "none" && localRunner.isAvailable()) {
						snippets = undefined;
						runner = await loadRunnerHeader(localRunner, form.language(editor), options.runnerHeaderName);
					}
				} catch (error) {
					const failure = runnerHeaderFailure(error, translate);
					if (failure && context.isCurrent()) showActionWarning({place: options.notification, ...failure});
					throw error;
				}
				if (!context.isCurrent()) return code;
				const result = compose(code, runner, mode === "refresh", snippets ?? store.read());
				const trackTemplate = mode === "auto" || (mode !== "replace" && isUntouched(code));
				context.onCommit(() => {
					autoInserted = trackTemplate ? normalizeNewlines(result.code) : null;
					blocks.markApplied();
					result.commit();
				});
				return result.code;
			};
			const key = () => JSON.stringify([form.contextKey(editor), contentRevision]);
			const manual = {order: 20, contextKey: key, transform: (code, ctx) => process(code, ctx, "apply")};
			const refresh = (snippets) => {
				contentRevision++;
				const code = editor.getValue();
				const result = compose(code, blocks.runner, true, snippets);
				if (result.code !== code) editor.setValue(result.code);
				autoInserted = isUntouched(code) ? normalizeNewlines(result.code) : null;
				result.commit();
			};
			const insertTemplate = (text, mode, snippets) =>
				paste.apply(editor, {
					...manual,
					transform: (_code, ctx) =>
						process(
							fill(
								text.endsWith(`
`)
									? text
									: `${text}
`,
							),
							ctx,
							mode,
							snippets,
						),
				});
			const autoInsert = (snippets) => {
				if (!isAutoInsert(snippets, site)) return false;
				const code = editor.getValue();
				if (code.trim() && !isUntouched(code)) return false;
				const family = familyOf();
				const template = family === null ? null : selectedSnippet(snippets, "template", family, site);
				if (!template?.text.trim()) return false;
				insertTemplate(template.text, "auto", snippets);
				return true;
			};
			const panel = createCommentPanel({
				store,
				translate,
				task: form.task,
				language: familyOf,
				site,
				notification: options.notification,
				onChange: refresh,
				onApply: () => {
					paste.apply(editor, manual);
				},
				onInsertTemplate(text) {
					const code = editor.getValue();
					const replaces = code.trim() !== "" && !isUntouched(code);
					if (replaces && !window.confirm(translate("sourceComments.insertConfirm"))) return;
					insertTemplate(text, "replace");
				},
			});
			const attach = () => {
				if (!placeCodeTool(panel.button, target.codeTools)) submitButton()?.after(panel.button);
			};
			attach();
			let task = form.task();
			form.observe(editor, () => {
				if (!panel.button.isConnected) attach();
				const snippets = store.read();
				panel.reload(snippets);
				if (target.replacesEditor && form.task() !== task) {
					task = form.task();
					blocks.reset();
					autoInserted = null;
					autoInsert(snippets);
					return;
				}
				if (autoInsert(snippets)) return;
				if (!editor.getValue().trim()) return;
				if (blocks.applied && options.runnerHeader !== "none") {
					paste.apply(editor, {...manual, transform: (code, ctx) => process(code, ctx, "refresh", snippets)});
				} else refresh(snippets);
			});
			paste.add(target, lookup, {
				...manual,
				transform: (code, ctx) =>
					isWholeCode(ctx.original, ctx.pasted) ? process(code, ctx, "replace") : code,
			});
			const initial = store.read();
			panel.reload(initial);
			autoInsert(initial);
		},
	});

	// CpToolkit/src/domain/contest/laps.ts
	var ELAPSED_PATTERN = /^(\d+):(\d{2})$/;

	function parseElapsed(text) {
		const match = ELAPSED_PATTERN.exec(text);
		return match ? Number(match[1]) * 60 + Number(match[2]) : null;
	}

	// CpToolkit/src/features/standings-lap/standings-lap.css
	var standings_lap_default = `/* 順位表の列がラップの分だけ広がると、最速正解者と正解者数の段落は、サイト側が指定した幅のまま左に寄る。中央に戻す */
#standings-tbody tr.standings-fa td p,
#standings-tbody tr.standings-statistics td p {
	margin-left: auto;
	margin-right: auto;
}

.cp-lap {
	margin-left: 4px;
	color: #777;
	font-weight: normal;
	white-space: nowrap;
}

/* 解いた時刻の下の行に出す。列は広がらない */
.cp-lap.cp-lap-below {
	display: block;
	margin-left: 0;
}
`;

	// CpToolkit/src/features/standings-lap/index.ts
	var ROWS = "#standings-tbody tr:not(.standings-fa):not(.standings-statistics)";
	var LAP_CLASS = "cp-lap";
	var BELOW_CLASS = "cp-lap-below";
	var UPDATE_DELAY_MS = 100;

	function timeParagraphs(row) {
		return [...row.querySelectorAll("td.standings-result")].slice(1).flatMap((cell) => {
			const paragraph = [...cell.querySelectorAll("p")].at(-1);
			return paragraph ? [paragraph] : [];
		});
	}

	function solvedAt(paragraph) {
		const texts = [...paragraph.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
		return parseElapsed(
			texts
				.map((node) => node.textContent ?? "")
				.join("")
				.trim(),
		);
	}

	function showLap(paragraph, lap, below) {
		const shown = paragraph.querySelector(`.${LAP_CLASS}`);
		if (lap === null) {
			shown?.remove();
			return;
		}
		const text = `(${formatElapsed(lap)})`;
		if (!shown)
			paragraph.append(
				h("span", {className: below ? `${LAP_CLASS} ${BELOW_CLASS}` : LAP_CLASS, textContent: text}),
			);
		else if (shown.textContent !== text) shown.textContent = text;
	}

	function showLaps(below) {
		for (const row of document.querySelectorAll(ROWS)) {
			const paragraphs = timeParagraphs(row);
			const laps = lapTimes(paragraphs.map(solvedAt));
			paragraphs.forEach((paragraph, index) => showLap(paragraph, laps[index] ?? null, below));
		}
	}

	var standingsLap = defineFeature({
		id: "standings-lap",
		title: "standingsLap.title",
		description: "standingsLap.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:standings"],
		phase: "ready",
		options: {
			placement: option.select("beside", "standingsLap.placement", [
				{value: "beside", label: "standingsLap.placementBeside"},
				{value: "below", label: "standingsLap.placementBelow"},
			]),
		},
		live: true,
		start({options}) {
			const below = options.placement === "below";
			const contestId = contestIdOf(location.pathname);
			const excluded = contestCatalog.lapExcludedPrefixes.some((prefix) => contestId?.startsWith(prefix));
			if (excluded)
				return () => {
					return;
				};
			const style = injectStyle(standings_lap_default);
			let timer;
			const schedule = () => {
				if (timer !== undefined) return;
				timer = setTimeout(() => {
					timer = undefined;
					showLaps(below);
					observer.takeRecords();
				}, UPDATE_DELAY_MS);
			};
			let body = document.getElementById("standings-tbody");
			const observer = new MutationObserver((records) => {
				const next = document.getElementById("standings-tbody");
				if (next && (next !== body || records.some(({target}) => next.contains(target)))) schedule();
				body = next;
			});
			observer.observe(document.getElementById("main-container") ?? document.body, {
				childList: true,
				subtree: true,
				characterData: true,
			});
			schedule();
			return () => {
				observer.disconnect();
				clearTimeout(timer);
				for (const lap of document.querySelectorAll(`.${LAP_CLASS}`)) lap.remove();
				style.remove();
			};
		},
	});

	// CpToolkit/src/features/statement-copy/index.ts
	var EXCLUDED_FROM_COPY =
		".btn, .btn-copy, .btn-pre, .div-btn-copy, .source-code-for-copy, .pull-right, .cp-title-control";

	function isSampleHeading(section) {
		return isSampleTitle(statementCatalog.sampleHeadings, section.querySelector("h3")?.textContent ?? "");
	}

	function withoutControls(element) {
		const clone = element.cloneNode(true);
		for (const control of clone.querySelectorAll(EXCLUDED_FROM_COPY)) control.remove();
		return clone;
	}

	function findVisibleStatement(container) {
		const languages = [...container.querySelectorAll(".lang-ja, .lang-en")];
		return languages.find((element) => getComputedStyle(element).display !== "none") ?? container;
	}

	function partsToCopy(statement) {
		const sections = [...statement.querySelectorAll(".part section")];
		const firstSample = sections.findIndex(isSampleHeading);
		if (firstSample >= 0) return sections.slice(0, firstSample);
		return statement.querySelector(".io-style") ? sections : [statement];
	}

	var statementCopy = defineFeature({
		id: "statement-copy",
		title: "statementCopy.title",
		description: "statementCopy.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {
			format: option.select("markdown", "statementCopy.format", [
				{value: "markdown", label: "statementCopy.formatMarkdown"},
				{value: "plain", label: "statementCopy.formatPlain"},
			]),
		},
		live: true,
		start({options, clipboard, statementConverter, translate, shortcuts}) {
			const added = [];
			const disposers = [];
			const container = document.getElementById("task-statement");
			if (!container)
				return () => {
					return;
				};
			const convert = (element) => {
				const statement = withoutControls(element);
				return options.format === "plain"
					? statementConverter.toPlainText(statement)
					: statementConverter.toMarkdown(statement);
			};
			const createButton = (label, getText) => {
				const button = h("button", {
					type: "button",
					className: `btn btn-default btn-sm cp-copy ${PAGE_BUTTON_CLASS}`,
					textContent: label,
				});
				button.style.marginLeft = "10px";
				button.addEventListener("click", (event) => {
					event.preventDefault();
					clipboard.write(getText());
					showCopied(button);
				});
				added.push(button);
				return button;
			};
			for (const section of container.querySelectorAll(".part section")) {
				if (isSampleHeading(section)) continue;
				section
					.querySelector("h3")
					?.append(createButton(translate("statementCopy.copy"), () => convert(section)));
			}
			const title = document.querySelector(".h2") ?? document.querySelector("h2");
			if (title) {
				const copyAll = () => {
					const heading =
						withoutControls(title).textContent?.trim() || translate("statementCopy.defaultTitle");
					const body = partsToCopy(findVisibleStatement(container)).map(convert).join(`

`);
					const prefix = options.format === "plain" ? heading : `# ${heading}`;
					return `${prefix}

URL: ${location.href}

${body}`.trim();
				};
				const copyAllButton = createButton(translate("statementCopy.copyAll"), copyAll);
				const wrapper = h("span", {className: "pull-right"}, copyAllButton);
				wrapper.style.fontSize = "14px";
				title.append(wrapper);
				added.push(wrapper);
				addTooltip(
					() => copyAllButton,
					() => shortcuts.keyOf(SHORTCUT_ACTIONS.copyStatement),
				);
				const unregister = shortcuts.register(SHORTCUT_ACTIONS.copyStatement, () => {
					copyAllButton.click();
					return true;
				});
				disposers.push(unregister);
			}
			return () => {
				for (const element of added) element.remove();
				for (const dispose of disposers) dispose();
			};
		},
	});

	// CpToolkit/src/domain/statement/tokens.ts
	var NUMBER_PATTERN2 = /(^|\W)([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?)/gi;
	var PURE_NUMBER_PATTERN = /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/i;

	function isPureNumber(text) {
		return PURE_NUMBER_PATTERN.test(text.trim());
	}

	function splitNumbers(text) {
		const segments = [];
		let position = 0;
		for (const match of text.matchAll(NUMBER_PATTERN2)) {
			const prefix = match[1] ?? "";
			const value = match[2] ?? "";
			const start = match.index + prefix.length;
			if (start > position) segments.push({text: text.slice(position, start), emphasized: false});
			segments.push({text: value, emphasized: true});
			position = start + value.length;
		}
		if (position < text.length) segments.push({text: text.slice(position), emphasized: false});
		return segments;
	}

	function splitLimitValue(text, keyword, ignoredValue) {
		const pattern = new RegExp(`${keyword}\\s*[:：]\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)`, "g");
		const segments = [];
		let position = 0;
		for (const match of text.matchAll(pattern)) {
			const value = match[1] ?? "";
			if (Number(value.replaceAll(",", "")) === ignoredValue) continue;
			const valueStart = match.index + match[0].length - value.length;
			segments.push({text: text.slice(position, valueStart), emphasized: false});
			segments.push({text: value, emphasized: true});
			position = valueStart + value.length;
		}
		if (position === 0) return null;
		if (position < text.length) segments.push({text: text.slice(position), emphasized: false});
		return segments;
	}

	// CpToolkit/src/features/statement-highlight/bold-fonts.ts
	var BOLD_FACES = new Set(["KaTeX_Main normal", "KaTeX_Math italic"]);

	function preloadBoldMathFonts() {
		for (const face of document.fonts ?? []) {
			const isBold = face.weight === "bold" || face.weight === "700";
			const name = `${face.family.replace(/["']/g, "")} ${face.style}`;
			if (isBold && BOLD_FACES.has(name))
				face.load().catch(() => {
					return;
				});
		}
	}

	// CpToolkit/src/features/statement-highlight/statement-highlight.css
	var statement_highlight_default = `.cp-statement-target .katex .mathnormal,
.cp-statement-target .cp-number {
	font-weight: 800 !important;
}

.cp-statement-target .katex .mathnormal {
	color: var(--cp-variable-color) !important;
}

.cp-statement-target .cp-number {
	color: var(--cp-number-color) !important;
}

.cp-time-limit {
	color: var(--cp-time-color);
	font-size: 2em;
}

.cp-memory-limit {
	color: var(--cp-memory-color);
	font-size: 2em;
}
`;

	// CpToolkit/src/features/statement-highlight/index.ts
	var NUMBER_CLASS = "cp-number";
	var TARGET_CLASS = "cp-statement-target";
	var TIME_CLASS = "cp-time-limit";
	var MEMORY_CLASS = "cp-memory-limit";
	var SKIPPED_ANCESTORS = [
		...statementCatalog.skipTags.map((tag) => tag.toLowerCase()),
		".katex",
		`.${NUMBER_CLASS}`,
		`.${TIME_CLASS}`,
		`.${MEMORY_CLASS}`,
	].join(", ");
	var HIGHLIGHT_DELAY_MS = 100;

	function collectTextNodes(root, accepts) {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		const nodes = [];
		while (walker.nextNode()) {
			const node = walker.currentNode;
			if (!(node instanceof Text) || !accepts(node.data)) continue;
			const parent = node.parentElement;
			if (!parent || parent.closest(SKIPPED_ANCESTORS)) continue;
			nodes.push(node);
		}
		return nodes;
	}

	function renderSegments(segments, className) {
		return segments.map(({text, emphasized}) => (emphasized ? h("span", {className, textContent: text}) : text));
	}

	function markTargetSections() {
		for (const section of document.querySelectorAll("#task-statement section")) {
			const title = section.querySelector("h3")?.textContent ?? "";
			const isTarget = statementCatalog.targetHeadings.some((heading) => title.includes(heading));
			if (isTarget) section.classList.add(TARGET_CLASS);
		}
	}

	function highlightNumbers() {
		for (const scope of document.querySelectorAll(`.${TARGET_CLASS}`)) {
			for (const element of scope.querySelectorAll(".katex .mord, .katex .text")) {
				if (!element.classList.contains("mathnormal") && isPureNumber(element.textContent ?? "")) {
					element.classList.add(NUMBER_CLASS);
				}
			}
			for (const node of collectTextNodes(scope, (text) => /\d/.test(text))) {
				node.replaceWith(...renderSegments(splitNumbers(node.data), NUMBER_CLASS));
			}
		}
	}

	function emphasizeLimits(always) {
		const root = document.getElementById("main-container");
		if (!root) return;
		const {timeLimitKeywords, memoryLimitKeywords, commonTimeLimit, commonMemoryLimit} = statementCatalog;
		const keywords = [...timeLimitKeywords, ...memoryLimitKeywords];
		for (const node of collectTextNodes(root, (text) => keywords.some((key) => text.includes(key)))) {
			let parts = [node.data];
			for (const key of keywords) {
				if (!node.data.includes(key)) continue;
				const time = timeLimitKeywords.includes(key);
				const className = time ? TIME_CLASS : MEMORY_CLASS;
				const common = time ? commonTimeLimit : commonMemoryLimit;
				parts = parts.flatMap((part) => {
					if (typeof part !== "string") return [part];
					const segments = splitLimitValue(part, key, always ? undefined : common);
					return segments ? renderSegments(segments, className) : [part];
				});
			}
			if (parts.length > 1) node.replaceWith(...parts);
		}
	}

	var statementHighlight = defineFeature({
		id: "statement-highlight",
		title: "statementHighlight.title",
		description: "statementHighlight.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {
			numberColor: option.color("#0033b3", "statementHighlight.numberColor"),
			variableColor: option.color("#9e2927", "statementHighlight.variableColor"),
			timeColor: option.color("#b3542a", "statementHighlight.timeColor"),
			memoryColor: option.color("#1d643b", "statementHighlight.memoryColor"),
			alwaysEmphasizeLimits: option.boolean(false, "statementHighlight.alwaysEmphasizeLimits"),
		},
		live: true,
		preload: preloadBoldMathFonts,
		start({options}) {
			const style = injectStyle(`:root {
	--cp-number-color: ${options.numberColor};
	--cp-variable-color: ${options.variableColor};
	--cp-time-color: ${options.timeColor};
	--cp-memory-color: ${options.memoryColor};
}
${statement_highlight_default}`);
			let timer;
			const schedule = () => {
				if (timer !== undefined) return;
				timer = setTimeout(() => {
					timer = undefined;
					markTargetSections();
					highlightNumbers();
					emphasizeLimits(options.alwaysEmphasizeLimits);
					observer.takeRecords();
				}, HIGHLIGHT_DELAY_MS);
			};
			schedule();
			const observer = new MutationObserver((records) => {
				if (
					records.some(({target}) => {
						const element = target instanceof Element ? target : target.parentElement;
						return !element?.closest("pre, code");
					})
				)
					schedule();
			});
			observer.observe(document.getElementById("task-statement") ?? document.body, {
				childList: true,
				subtree: true,
				characterData: true,
			});
			return () => {
				observer.disconnect();
				clearTimeout(timer);
				style.remove();
			};
		},
	});

	// CpToolkit/src/domain/statement/numeric-copy.ts
	var POWER_FUNCTIONS = {
		pow: "pow",
		mathPow: "Math.pow",
		stdPow: "std::pow",
	};

	function scientificNotation(text) {
		const sign = text.startsWith("-") ? "-" : "";
		const [whole = "", fraction = ""] = text.replace(/^[+-]/, "").split(".");
		const digits = whole + fraction;
		const first = digits.search(/[1-9]/);
		if (first < 0) return sign + "0e0";
		const significant = digits.slice(first).replace(/0+$/, "");
		const mantissa = significant.length === 1 ? significant : significant[0] + "." + significant.slice(1);
		return sign + mantissa + "e" + (whole.length - first - 1);
	}

	function formatMathNumber(text, style, largeIntegerSuffix, otherPowerStyle = "math") {
		let result = text;
		if (text.includes("^")) {
			const power = /^([+-]?)(\d+(?:\.\d+)?)\^([+-]?\d+)$/.exec(text);
			if (!power) return text;
			const sign = power[1];
			const base = power[2];
			const exponentText = power[3];
			const powerStyle = base === "10" ? style : otherPowerStyle;
			if (powerStyle === "math") return text;
			if (powerStyle === "operator") {
				const operation = `${base}**${exponentText}`;
				return sign ? `${sign}(${operation})` : operation;
			}
			if (powerStyle === "pow" || powerStyle === "mathPow" || powerStyle === "stdPow") {
				return `${sign}${POWER_FUNCTIONS[powerStyle]}(${base}, ${exponentText})`;
			}
			if (powerStyle === "scientific") return sign + "1e" + BigInt(exponentText);
			const exponent = Number(exponentText);
			if (Math.abs(exponent) > 100) return text;
			result = exponent < 0 ? `${sign}0.${"0".repeat(-exponent - 1)}1` : `${sign}1${"0".repeat(exponent)}`;
		}
		if (style === "scientific" && /^[+-]?\d+(?:\.\d+)?$/.test(result)) return scientificNotation(result);
		if (!/^[+-]?\d+$/.test(result)) return result;
		const value = BigInt(result);
		const suffix = value < -2147483648n || value > 2147483647n ? largeIntegerSuffix : "";
		if (style === "grouped") {
			const sign = /^[+-]/.test(result) ? result[0] : "";
			const digits = sign ? result.slice(1) : result;
			result = sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, "_");
		}
		return result + suffix;
	}

	// CpToolkit/src/domain/statement/quote.ts
	var NUMBER_PATTERN3 = /^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/;
	var NONE = {before: "", after: ""};
	var SINGLE = {before: "'", after: "'"};
	var DOUBLE = {before: '"', after: '"'};

	function textKindOf(text) {
		if (NUMBER_PATTERN3.test(text)) return "number";
		return text.length === 1 && text.charCodeAt(0) < 128 ? "character" : "string";
	}

	function wrapperOf(text, rules) {
		const {style, custom} = rules[textKindOf(text)];
		switch (style) {
			case "none":
				return NONE;
			case "single":
				return SINGLE;
			case "double":
				return DOUBLE;
			case "mixed":
				return /^\d$/.test(text) ? SINGLE : DOUBLE;
			case "custom":
				return custom;
		}
	}

	// CpToolkit/src/ui/statement/math-tokens.ts
	var VARIABLES = ".katex-html .mathnormal";
	var LEAVES = ".katex-html .mord";
	var NUMBER_PATTERN4 = /^\d+(\.\d+)?$/;

	function isPlainLeaf(element) {
		return (
			element !== null &&
			element.classList.contains("mord") &&
			element.childElementCount === 0 &&
			!element.classList.contains("mathnormal")
		);
	}

	function isNumberLeaf(element) {
		return isPlainLeaf(element) && NUMBER_PATTERN4.test(element.textContent ?? "");
	}

	function containerOf(leaf) {
		const parent = leaf.parentElement;
		const wrapped =
			parent?.classList.contains("mord") &&
			parent.firstElementChild === leaf &&
			leaf.nextElementSibling?.classList.contains("msupsub");
		return wrapped && parent ? parent : leaf;
	}

	function numberLeafAt(element) {
		if (!element || isNumberLeaf(element)) return element;
		const first = element.firstElementChild;
		return first && isNumberLeaf(first) && containerOf(first) === element ? first : null;
	}

	function collectNumbers(statement) {
		const tokens = [];
		const consumed = new Set();
		for (const leaf of statement.querySelectorAll(LEAVES)) {
			if (consumed.has(leaf) || !isNumberLeaf(leaf)) continue;
			let unit = containerOf(leaf);
			const previous = unit.previousElementSibling;
			const leadingPoint = isPlainLeaf(previous) && previous.textContent === "." ? previous : null;
			const preceding = (leadingPoint ?? unit).previousElementSibling;
			const sign = preceding?.textContent?.replaceAll("−", "-") ?? "";
			const unary =
				(sign === "-" || sign === "+") &&
				preceding &&
				(!preceding.previousElementSibling ||
					preceding.previousElementSibling.matches(".strut, .mopen, .mrel, .mpunct, .mbin"));
			const elements = [...(unary ? [preceding] : []), ...(leadingPoint ? [leadingPoint] : []), leaf];
			let text = (unary ? sign : "") + (leadingPoint ? "0." : "") + (leaf.textContent ?? "");
			while (unit === elements.at(-1)) {
				let next = unit.nextElementSibling;
				const point = isPlainLeaf(next) && next.textContent === "." ? next : null;
				if (point) next = point.nextElementSibling;
				const following = numberLeafAt(next);
				if (!following) break;
				if (point) {
					elements.push(point);
					text += ".";
				}
				elements.push(following);
				consumed.add(following);
				text += following.textContent ?? "";
				unit = containerOf(following);
			}
			const scripts = unit === elements.at(-1) ? null : unit.querySelector(":scope > .msupsub");
			if (scripts && !scripts.querySelector(":scope > .vlist-t2")) {
				const exponent = (scripts.textContent ?? "").replace(/[\s​]/g, "").replaceAll("−", "-");
				if (/^[-+]?\d+$/.test(exponent)) {
					for (const inner of scripts.querySelectorAll(LEAVES)) consumed.add(inner);
					text += `^${exponent}`;
					elements[elements.length - 1] = unit;
				}
			}
			tokens.push({kind: "number", text, key: `number:${text}`, elements});
		}
		return tokens;
	}

	function collectMathTokens(statement, targets) {
		const tokens = [];
		if (targets.variables) {
			for (const element of statement.querySelectorAll(VARIABLES)) {
				const text = element.textContent ?? "";
				if (text) tokens.push({kind: "variable", text, key: `variable:${text}`, elements: [element]});
			}
		}
		if (targets.numbers) tokens.push(...collectNumbers(statement));
		return tokens;
	}

	// CpToolkit/src/features/string-copy/string-copy.css
	var string_copy_default = `.cp-string::before {
	content: attr(data-cp-before);
}

.cp-string::after {
	content: attr(data-cp-after);
}

.cp-string {
	cursor: pointer;
}

.cp-string:hover {
	outline: 1px dashed rgba(0, 0, 0, .35);
	outline-offset: 2px;
}

.cp-string-copied,
.cp-string-copied:hover {
	outline: 2px solid #2e7d32;
	outline-offset: 2px;
}

.cp-math-copied {
	position: fixed;
	pointer-events: none;
	border-radius: 2px;
}

/* 根号の横線などの装飾が、下にある数字や変数へのクリックを遮らないようにする。 */
.cp-math-copy .katex-html .sqrt :is(svg, .hide-tail, .vlist > span:has(> .hide-tail)) {
	pointer-events: none;
}
`;

	// CpToolkit/src/features/string-copy/index.ts
	var CODES = "#task-statement code";
	var CLASS = "cp-string";
	var COPIED_CLASS = "cp-string-copied";
	var COPIED_MS = 500;
	var CHOICES = [
		{value: "none", label: "stringCopy.none"},
		{value: "single", label: "stringCopy.single"},
		{value: "double", label: "stringCopy.double"},
		{value: "custom", label: "stringCopy.custom"},
	];
	var POWER_CHOICES = [
		{value: "math", label: "stringCopy.mathOriginal"},
		{value: "operator", label: "stringCopy.mathOperator"},
		{value: "pow", label: "stringCopy.mathPow"},
		{value: "mathPow", label: "stringCopy.mathQualifiedPow"},
		{value: "stdPow", label: "stringCopy.mathStdPow"},
	];
	var MATH_NUMBER_CHOICES = [
		{value: "decimal", label: "stringCopy.mathDecimal"},
		{value: "grouped", label: "stringCopy.mathGrouped"},
		{value: "scientific", label: "stringCopy.mathScientific"},
		...POWER_CHOICES,
	];
	var NUMBER_CHOICES = [...CHOICES, {value: "mixed", label: "stringCopy.mixed"}];
	var CUSTOM_WRAPPERS = {
		before: option.text("", "stringCopy.customBefore", {paired: true}),
		after: option.text("", "stringCopy.customAfter", {paired: true}),
	};

	function isInlineText(code) {
		return !code.closest("pre") && !code.querySelector(".katex, var") && (code.textContent ?? "") !== "";
	}

	var stringCopy = defineFeature({
		id: "string-copy",
		title: "stringCopy.title",
		description: "stringCopy.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {
			numberStyle: option.select("none", "stringCopy.numberStyle", NUMBER_CHOICES),
			numberBefore: shownWhen(CUSTOM_WRAPPERS.before, "numberStyle", "custom"),
			numberAfter: shownWhen(CUSTOM_WRAPPERS.after, "numberStyle", "custom"),
			characterStyle: option.select("single", "stringCopy.characterStyle", CHOICES),
			characterBefore: shownWhen(CUSTOM_WRAPPERS.before, "characterStyle", "custom"),
			characterAfter: shownWhen(CUSTOM_WRAPPERS.after, "characterStyle", "custom"),
			stringStyle: option.select("double", "stringCopy.stringStyle", CHOICES),
			stringBefore: shownWhen(CUSTOM_WRAPPERS.before, "stringStyle", "custom"),
			stringAfter: shownWhen(CUSTOM_WRAPPERS.after, "stringStyle", "custom"),
			mathNumbers: option.boolean(true, "stringCopy.mathNumbers"),
			mathVariables: option.boolean(true, "stringCopy.mathVariables"),
			mathNumberFormat: shownWhen(
				option.select("decimal", "stringCopy.mathNumberFormat", MATH_NUMBER_CHOICES),
				"mathNumbers",
				true,
			),
			otherPowerFormat: shownWhen(
				option.select("math", "stringCopy.otherPowerFormat", POWER_CHOICES),
				"mathNumbers",
				true,
			),
			largeIntegerSuffix: shownWhen(option.text("", "stringCopy.largeIntegerSuffix"), "mathNumbers", true),
			notification: {...featureToastPlaceOption, defaultValue: "off"},
		},
		live: true,
		start({options, clipboard, translate}) {
			const style = injectStyle(string_copy_default);
			const controller = new AbortController();
			const copy = (text) => {
				clipboard.write(text);
				showToast({
					place: options.notification,
					title: translate("stringCopy.copied"),
					detail: text,
					tone: "success",
					duration: "brief",
				});
			};
			const rules = {
				number: {
					style: options.numberStyle,
					custom: {before: options.numberBefore, after: options.numberAfter},
				},
				character: {
					style: options.characterStyle,
					custom: {before: options.characterBefore, after: options.characterAfter},
				},
				string: {
					style: options.stringStyle,
					custom: {before: options.stringBefore, after: options.stringAfter},
				},
			};
			const codes = [...document.querySelectorAll(CODES)].filter(isInlineText);
			for (const code of codes) {
				const {before, after} = wrapperOf(code.textContent ?? "", rules);
				code.classList.add(CLASS);
				code.dataset["cpBefore"] = before;
				code.dataset["cpAfter"] = after;
				code.title = translate("stringCopy.hint");
				code.addEventListener(
					"click",
					(event) => {
						if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
						if (getSelection()?.isCollapsed === false) return;
						copy(`${before}${code.textContent ?? ""}${after}`);
						code.classList.add(COPIED_CLASS);
						setTimeout(() => code.classList.remove(COPIED_CLASS), COPIED_MS);
					},
					{signal: controller.signal},
				);
			}
			let mathFrame;
			let mathFrameTimer;
			const clearMathFrame = () => {
				clearTimeout(mathFrameTimer);
				mathFrame?.remove();
				mathFrame = undefined;
			};
			const mathTargets = {numbers: options.mathNumbers, variables: options.mathVariables};
			const mathStatements =
				mathTargets.numbers || mathTargets.variables ? [...document.querySelectorAll("#task-statement")] : [];
			if (mathStatements.length > 0) {
				window.addEventListener("scroll", clearMathFrame, {
					capture: true,
					passive: true,
					signal: controller.signal,
				});
				window.addEventListener("resize", clearMathFrame, {signal: controller.signal});
				for (const statement of mathStatements) {
					statement.classList.add("cp-math-copy");
					statement.addEventListener(
						"click",
						(event) => {
							if (
								!(event instanceof MouseEvent) ||
								event.shiftKey ||
								event.ctrlKey ||
								event.altKey ||
								event.metaKey
							)
								return;
							const target = event.target;
							if (!(target instanceof Element)) return;
							const formula = target.closest(".katex-html");
							if (!formula || target.closest("pre, a") || getSelection()?.isCollapsed === false) return;
							const token = collectMathTokens(formula.parentElement ?? formula, mathTargets).find(
								({elements}) => elements.some((element) => element.contains(target)),
							);
							if (!token) return;
							copy(
								token.kind === "number"
									? formatMathNumber(
											token.text,
											options.mathNumberFormat,
											options.largeIntegerSuffix,
											options.otherPowerFormat,
										)
									: token.text,
							);
							clearMathFrame();
							const bounds = token.elements.map((element) => element.getBoundingClientRect());
							const left = Math.min(...bounds.map((rect) => rect.left));
							const top = Math.min(...bounds.map((rect) => rect.top));
							const right = Math.max(...bounds.map((rect) => rect.right));
							const bottom = Math.max(...bounds.map((rect) => rect.bottom));
							mathFrame = document.createElement("span");
							mathFrame.classList.add("cp-math-copied", COPIED_CLASS);
							mathFrame.setAttribute("aria-hidden", "true");
							mathFrame.style.left = left + "px";
							mathFrame.style.top = top + "px";
							mathFrame.style.width = right - left + "px";
							mathFrame.style.height = bottom - top + "px";
							document.body.append(mathFrame);
							mathFrameTimer = setTimeout(clearMathFrame, COPIED_MS);
						},
						{signal: controller.signal},
					);
				}
			}
			return () => {
				clearMathFrame();
				controller.abort();
				for (const statement of mathStatements) statement.classList.remove("cp-math-copy");
				for (const code of codes) {
					code.removeAttribute("title");
					code.classList.remove(CLASS, COPIED_CLASS);
					delete code.dataset["cpBefore"];
					delete code.dataset["cpAfter"];
				}
				style.remove();
			};
		},
	});

	// CpToolkit/src/application/source/submission-transform.ts
	var debugFlagSupport = (family) => ({
		fallback(code, {debugFlag}) {
			if (debugFlag === "") return {sourceCode: code, issue: null};
			const sourceCode = rewriteDebugFlag(code, debugFlag, false, family);
			return sourceCode === null ? {sourceCode: code, issue: "ambiguousDebugFlag"} : {sourceCode, issue: null};
		},
	});
	var LANGUAGE_SUPPORT = {
		...Object.fromEntries(DEBUG_FLAG_FAMILIES.map((family) => [family, debugFlagSupport(family)])),
		java: {
			fallback: (code, {debugFlag, renameMain}) => transformJavaForSubmission(code, {debugFlag, renameMain}),
			needsLocalRunner: (code, {libraryPackage}) => libraryPackage !== "" && importsPackage(code, libraryPackage),
			unresolvedImports,
		},
	};

	function languageSupport(family) {
		return LANGUAGE_SUPPORT[family] ?? {};
	}

	async function transformSubmission(code, language, localRunner, options) {
		if (localRunner.isAvailable()) {
			try {
				const compilerName = await localRunner.compilerFor(language);
				if (compilerName !== null) {
					const transformed = await localRunner.transform(code, compilerName);
					if (transformed.status === "success")
						return {sourceCode: transformed.sourceCode, via: "localRunner", failure: null};
					return {
						sourceCode: code,
						via: "localRunner",
						failure: {
							diagnostics: transformed.diagnostics,
							items: transformed.diagnosticItems,
							diagnosticSource: transformed.sourceCode,
						},
					};
				}
			} catch (error) {
				if (!isUnreachable(error)) {
					return {
						sourceCode: code,
						via: "localRunner",
						failure: {
							diagnostics: errorText(error),
							items: [],
							error,
						},
					};
				}
			}
		}
		const fallback = languageSupport(language.family).fallback;
		if (!fallback) return {sourceCode: code, via: "none", failure: null};
		const {sourceCode, issue} = fallback(code, options);
		const reasons = {
			ambiguousDebugFlag: "More than one declaration of the debug flag was found outside blocks.",
			mainNotFound: "No supported Java main method was found.",
			ambiguousMain: "More than one Java entry point was found.",
			nameCollision: "Renaming the entry class would cause a name collision.",
			ambiguousReference: "The browser cannot reliably resolve references to the entry class.",
			unsupportedSyntax: "This Java syntax requires a linked server for a safe transform.",
		};
		return {sourceCode, via: "fallback", failure: issue ? {diagnostics: reasons[issue], items: []} : null};
	}

	// CpToolkit/src/features/submission-helper/index.ts
	var FOLD_DELAY_MS = 100;
	var PASTE_ORDER = 10;
	var LOCAL_RUNNER_GUIDE_URL = "https://github.com/nsubaru11/competitive-programming-tools/tree/main/local-runner";

	function notifyTransformProblem(code, {family}, {failure, via}, options, translate, place) {
		const support = languageSupport(family);
		if (failure) {
			const {error} = failure;
			if (error instanceof LocalRunnerError && !error.notify) return;
			const imports = support.unresolvedImports?.(failure.diagnosticSource ?? code, failure.items) ?? [];
			const reason =
				error instanceof LocalRunnerError
					? localRunnerErrorText(error, translate)
					: failure.items.find((item) => item.kind === "ERROR")?.message;
			showActionWarning({
				place,
				title: translate(
					via === "fallback"
						? "submissionHelper.fallbackFailed"
						: imports.length > 0
							? "submissionHelper.unresolvedImports"
							: "submissionHelper.transformFailed",
				),
				detail:
					imports.length > 0
						? imports.join(`
`)
						: (reason ??
							failure.diagnostics.split(
								`
`,
								1,
							)[0] ??
							""),
				...(failure.diagnostics && {
					more: {label: translate("submissionHelper.diagnostics"), text: failure.diagnostics},
				}),
			});
		} else if (via !== "localRunner" && support.needsLocalRunner?.(code, options)) {
			showActionWarning({
				place,
				title: translate("submissionHelper.localRunnerRequired").replace("{package}", options.libraryPackage),
				detail: translate("submissionHelper.localRunnerGuide"),
				href: LOCAL_RUNNER_GUIDE_URL,
			});
		}
	}

	var submissionHelper = defineFeature({
		id: "submission-helper",
		title: "submissionHelper.title",
		description: "submissionHelper.description",
		category: "category.execution",
		defaultEnabled: false,
		routes: SUBMISSION_ROUTES,
		phase: "ready",
		options: {
			foldOnPaste: option.boolean(false, "submissionHelper.foldOnPaste"),
			debugFlag: sharedAcrossSites(
				option.text("", "submissionHelper.debugFlag", {
					validate: (value) => value === "" || isIdentifier(value),
					invalidMessage: "submissionHelper.debugFlagInvalid",
					placeholder: "DEBUG",
				}),
			),
			renameMain: sharedAcrossSites(option.boolean(true, "submissionHelper.renameMain")),
			libraryPackage: sharedAcrossSites(
				option.text("", "submissionHelper.libraryPackage", {
					validate: (value) => value === "" || isJavaQualifiedName(value),
					invalidMessage: "submissionHelper.libraryPackageInvalid",
					placeholder: "mylib",
				}),
			),
			notification: featureToastPlaceOption,
		},
		async start(services) {
			const {options, judge, editors, localRunner, paste, translate, submissionForm} = services;
			const target = judge?.submission;
			if (!judge || !target) return;
			const form = await submissionForm(target);
			form.holdSubmitWhile(paste, () =>
				showActionWarning({place: options.notification, ...submitCanceled(translate)}),
			);
			const languageOf = (editor) => {
				const language = form.language(editor);
				return language?.family ? {...language, family: language.family} : null;
			};
			const lookup = {delayMs: EDITOR_SETUP_DELAY_MS};
			editors.locate(target, lookup).then((editor) => {
				if (editor) form.observe(editor);
			});
			paste.add(target, lookup, {
				order: PASTE_ORDER,
				contextKey: form.contextKey,
				async transform(code, {editor, pasted, original, isCurrent}) {
					if (!isWholeCode(original, pasted)) return code;
					const language = languageOf(editor);
					if (!language) return code;
					const result = await transformSubmission(code, language, localRunner, options);
					if (!isCurrent()) return code;
					notifyTransformProblem(code, language, result, options, translate, options.notification);
					if (result.failure) throw result.failure.error ?? new AppError("input", result.failure.diagnostics);
					if (usesSnippets(judge)) return result.sourceCode;
					let header;
					try {
						header = await loadRunnerHeader(localRunner, language);
					} catch (error) {
						const failure = runnerHeaderFailure(error, translate);
						if (failure && isCurrent()) showActionWarning({place: options.notification, ...failure});
						throw error;
					}
					return isCurrent()
						? withRunnerHeader(
								result.sourceCode,
								header,
								commentSyntaxOf(languageCatalog, language.family) ?? {},
							)
						: code;
				},
				applied(editor) {
					if (!options.foldOnPaste) return;
					const key = form.contextKey(editor);
					const code = editor.getValue();
					setTimeout(() => {
						if (key === form.contextKey(editor) && editor.getValue() === code) editor.foldTopLevel();
					}, FOLD_DELAY_MS);
				},
			});
		},
	});

	// CpToolkit/src/features/submission-query/index.ts
	var SUBMISSION_PAGE_TABS = "#main-container > div.row > div:nth-child(2) > ul > li > a";
	var LANGUAGE_SELECT = 'select[name="f.LanguageName"]';

	function selectQueriedLanguage(page) {
		const language = new URLSearchParams(location.search).get("f.LanguageName");
		const select = document.querySelector(LANGUAGE_SELECT);
		if (!language || !select || select.value) return;
		const option = [...select.options].find(({value}) => value.toLowerCase() === language.toLowerCase());
		if (!option) return;
		select.value = option.value;
		page().triggerChange(select);
	}

	var submissionQuery = defineFeature({
		id: "submission-query",
		title: "submissionQuery.title",
		description: "submissionQuery.description",
		category: "category.submission",
		defaultEnabled: true,
		routes: ["atcoder:submissions"],
		phase: "ready",
		options: {},
		start(services) {
			for (const tab of [...document.querySelectorAll(SUBMISSION_PAGE_TABS)].slice(0, 2)) {
				const url = new URL(tab.getAttribute("href") ?? "", location.origin);
				url.search = location.search;
				tab.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
			}
			selectQueriedLanguage(() => services.page);
		},
	});

	// CpToolkit/src/features/submission-shortcuts/index.ts
	var ORDERS = [
		{
			option: "byTime",
			orderBy: "time_consumption",
			label: "submissionShortcuts.time",
			action: SHORTCUT_ACTIONS.acByTime,
		},
		{
			option: "byLength",
			orderBy: "source_length",
			label: "submissionShortcuts.length",
			action: SHORTCUT_ACTIONS.acByLength,
		},
		{
			option: "byCreated",
			orderBy: "created",
			label: "submissionShortcuts.created",
			action: SHORTCUT_ACTIONS.acByCreated,
		},
		{
			option: "byMemory",
			orderBy: "memory_consumption",
			label: "submissionShortcuts.memory",
			action: SHORTCUT_ACTIONS.acByMemory,
		},
	];
	var submissionShortcuts = defineFeature({
		id: "submission-shortcuts",
		title: "submissionShortcuts.title",
		description: "submissionShortcuts.description",
		category: "category.submission",
		defaultEnabled: true,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {
			language: option.text("", "submissionShortcuts.language"),
			byTime: option.boolean(true, "submissionShortcuts.byTime"),
			byLength: option.boolean(true, "submissionShortcuts.byLength"),
			byCreated: option.boolean(true, "submissionShortcuts.byCreated"),
			byMemory: option.boolean(true, "submissionShortcuts.byMemory"),
		},
		live: true,
		start({options, page, translate, shortcuts}) {
			const task = parseAtCoderTaskUrl(location.href);
			const title = document.querySelector(".h2");
			const period = page.contestPeriod();
			if (period && page.serverNow() < period.endMs && !isPermanentContest(period))
				return () => {
					return;
				};
			if (!task)
				return () => {
					return;
				};
			const urlOf = (orderBy) => {
				const query = buildAtCoderSubmissionsQuery({
					language: options.language || undefined,
					status: "AC",
					orderBy,
					task: task.taskId,
				});
				return `/contests/${task.contestId}/submissions?${query}`;
			};
			const unregister = ORDERS.map(({orderBy, action}) =>
				shortcuts.register(action, () => {
					window.open(urlOf(orderBy), "_blank", "noopener");
					return true;
				}),
			);
			const dispose = () => {
				for (const remove of unregister) remove();
			};
			const orders = ORDERS.filter((order) => options[order.option]);
			if (!title || orders.length === 0) return dispose;
			const createLink = (label, orderBy, action) => {
				const link = h("a", {
					className: `btn btn-default btn-sm ${PAGE_BUTTON_CLASS}`,
					href: urlOf(orderBy),
					textContent: label,
				});
				addTooltip(
					() => link,
					() => shortcuts.keyOf(action),
				);
				return link;
			};
			const label = h("span", {textContent: `${translate("submissionShortcuts.label")}:`});
			label.style.marginRight = "6px";
			const wrapper = h(
				"span",
				{className: "cp-title-control"},
				label,
				h(
					"span",
					{className: "btn-group"},
					...orders.map(({orderBy, label, action}) => createLink(translate(label), orderBy, action)),
				),
			);
			Object.assign(wrapper.style, {
				marginLeft: "16px",
				fontSize: "14px",
				fontWeight: "normal",
				verticalAlign: "middle",
				whiteSpace: "nowrap",
			});
			title.append(wrapper);
			return () => {
				wrapper.remove();
				dispose();
			};
		},
	});

	// CpToolkit/src/domain/contest/virtual.ts
	function virtualClock(now, startMs, durationMs) {
		if (now < startMs) return {phase: "before", remainingMs: startMs - now};
		const remainingMs = startMs + durationMs - now;
		return remainingMs > 0 ? {phase: "running", remainingMs} : {phase: "finished"};
	}

	function formatClock(remainingMs) {
		const seconds = Math.ceil(remainingMs / 1000);
		return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
			.map((value) => String(value).padStart(2, "0"))
			.join(":");
	}

	// CpToolkit/src/features/submission-timer/submission-timer.css
	var submission_timer_default = `/* サイトの時計（幅 160px、高さ 80px）のすぐ上に、同じ見た目で並べる */
.cp-submission-reservation {
	position: fixed;
	right: 10px;
	bottom: 80px;
	z-index: 50;
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 160px;
	padding: 6px 0;
	border: 7px solid #333338;
	border-radius: 8px;
	background: #b9beb8;
	color: #333;
	font-size: 15px;
	line-height: 20px;
	white-space: nowrap;
}

.cp-submission-reservation[hidden] {
	display: none;
}
`;

	// CpToolkit/src/features/submission-timer/index.ts
	var MINUTE_MS3 = 60000;
	var MAX_TIMEOUT_MS = 24 * 60 * MINUTE_MS3;
	var DISPLAY_INTERVAL_MS = 200;
	var LATE_LIMIT_MS = MINUTE_MS3;
	var submissionTimer = defineFeature({
		id: "submission-timer",
		title: "submissionTimer.title",
		description: "submissionTimer.description",
		category: "category.submission",
		defaultEnabled: false,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {},
		start({translate}) {
			const submitButton = document.querySelector("#submit");
			if (!submitButton) return;
			let timer;
			let display;
			const modal = createModal({
				title: translate("submissionTimer.title"),
				closeLabel: translate("settings.close"),
				css: form_default,
			});
			const minutes = h("input", {type: "number", min: "1"});
			const info = h("p");
			injectStyle(submission_timer_default);
			const remaining = h("span");
			const reservation = h(
				"button",
				{type: "button", className: "cp-submission-reservation", hidden: true, onclick: () => modal.open()},
				h("span", {textContent: translate("submissionTimer.remaining")}),
				remaining,
			);
			document.body.append(reservation);
			const stop = () => {
				clearTimeout(timer);
				clearInterval(display);
				reservation.hidden = true;
			};
			const cancel = () => {
				stop();
				info.textContent = translate("submissionTimer.canceled");
			};
			const finishIfDue = (dueAt) => {
				const late = Date.now() - dueAt;
				if (late < 0) return false;
				stop();
				if (late < LATE_LIMIT_MS) {
					submitButton.click();
					return true;
				}
				const detail = translate("submissionTimer.missed");
				info.textContent = detail;
				const warn = () =>
					showActionWarning({place: "inherit", title: translate("submissionTimer.title"), detail});
				if (document.hidden) document.addEventListener("visibilitychange", warn, {once: true});
				else warn();
				return true;
			};
			const waitUntil = (dueAt) => {
				timer = setTimeout(
					() => {
						if (!finishIfDue(dueAt)) waitUntil(dueAt);
					},
					Math.min(dueAt - Date.now(), MAX_TIMEOUT_MS),
				);
			};
			const showRemaining = (dueAt) => {
				const text = formatClock(dueAt - Date.now());
				if (remaining.textContent !== text) remaining.textContent = text;
			};
			const schedule = () => {
				const value = minutes.valueAsNumber;
				const dueAt = Date.now() + value * MINUTE_MS3;
				const due = new Date(dueAt);
				if (!(value > 0) || Number.isNaN(due.getTime())) {
					cancel();
					return;
				}
				stop();
				waitUntil(dueAt);
				showRemaining(dueAt);
				display = setInterval(() => {
					if (!finishIfDue(dueAt)) showRemaining(dueAt);
				}, DISPLAY_INTERVAL_MS);
				const at =
					due.toDateString() === new Date().toDateString() ? due.toLocaleTimeString() : due.toLocaleString();
				info.textContent = translate("submissionTimer.scheduled").replace("{time}", at);
				reservation.hidden = false;
			};
			modal.body.append(
				h(
					"label",
					{className: "field"},
					h("span", {
						className: "field-label",
						textContent: translate("submissionTimer.minutes"),
					}),
					minutes,
				),
				h("p", {textContent: translate("submissionTimer.caution")}),
				info,
			);
			modal.footer.append(
				h("button", {type: "button", textContent: translate("submissionTimer.set"), onclick: schedule}),
				h("button", {type: "button", textContent: translate("submissionTimer.cancel"), onclick: cancel}),
			);
			const openButton = h("button", {
				type: "button",
				className: `btn btn-default cp-row ${PAGE_BUTTON_CLASS}`,
				textContent: translate("submissionTimer.title"),
				onclick: () => modal.open(),
			});
			submitButton.after(openButton);
		},
	});

	// CpToolkit/src/domain/contest/category.ts
	var isTaskRange = isObjectOf({begin: isNumber, end: isNumber});

	function contestCategory(catalog, contestId, taskCount) {
		const regular = catalog.regularPrefixes.find((prefix) => contestId.startsWith(prefix));
		if (regular) return `${regular}-${taskCount}`;
		return catalog.permanentPrefixes.find((prefix) => contestId.startsWith(prefix)) ?? "other";
	}

	function defaultRange(taskCount, maxTabs) {
		return {begin: 0, end: Math.min(maxTabs, taskCount) - 1};
	}

	function adjustRange(range, changed, maxTabs) {
		const {begin, end} = range;
		if (changed === "begin") {
			if (end < begin) return {begin, end: begin};
			return {begin, end: Math.min(end, begin + maxTabs - 1)};
		}
		if (begin > end) return {begin: end, end};
		return {begin: Math.max(begin, end - maxTabs + 1), end};
	}

	function rangeIndices({begin, end}, reverse) {
		const indices = Array.from({length: end - begin + 1}, (_, index) => begin + index);
		return reverse ? indices.toReversed() : indices;
	}

	// CpToolkit/src/features/task-dropdown/open-tasks-modal.css
	var open_tasks_modal_default = `.open-tasks-row {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-bottom: 12px;
}

.open-tasks-row select {
	min-width: 120px;
	padding: 4px;
	border: 1px solid var(--cp-border);
	border-radius: 6px;
	background: var(--cp-surface);
	color: var(--cp-text);
	font: inherit;
}

.open-tasks-caution {
	color: var(--cp-danger);
	font-size: 13px;
}

.open-tasks-info {
	margin: 0;
	color: var(--cp-text-muted);
}

.open-tasks-spacer {
	margin-left: auto;
}

button.primary {
	border-color: var(--cp-accent);
	background: var(--cp-accent);
	color: var(--cp-on-accent);
}
`;

	// CpToolkit/src/features/task-dropdown/open-tasks-modal.ts
	function isValidRange(range, taskCount, maxTabs) {
		if (!range) return false;
		return (
			range.begin >= 0 && range.begin <= range.end && range.end < taskCount && range.end - range.begin < maxTabs
		);
	}

	function createTaskSelect(tasks) {
		return h(
			"select",
			{},
			...tasks.map((task, index) => {
				return h("option", {value: String(index), textContent: `${task.label} - ${task.name}`});
			}),
		);
	}

	function createOpenTasksModal(params) {
		const {tasks, maxTabs, savedRange, savedReverse, translate, onOpen} = params;
		const canOpenAll = tasks.length <= maxTabs;
		const initial = isValidRange(savedRange, tasks.length, maxTabs)
			? savedRange
			: defaultRange(tasks.length, maxTabs);
		let range = initial;
		const modal = createModal({
			title: translate("taskDropdown.openAtOnce"),
			closeLabel: translate("settings.close"),
			css: open_tasks_modal_default,
		});
		const allRadio = h("input", {type: "radio", name: "open-type", disabled: !canOpenAll});
		const rangeRadio = h("input", {type: "radio", name: "open-type"});
		const beginSelect = createTaskSelect(tasks);
		const endSelect = createTaskSelect(tasks);
		const reverse = h("input", {type: "checkbox", checked: savedReverse});
		const info = h("p", {className: "open-tasks-info"});
		const isAll = () => allRadio.checked;
		const selectedRange = () => (isAll() ? {begin: 0, end: tasks.length - 1} : range);
		const refresh = () => {
			beginSelect.value = String(range.begin);
			endSelect.value = String(range.end);
			beginSelect.disabled = endSelect.disabled = isAll();
			const {begin, end} = selectedRange();
			info.textContent = translate("taskDropdown.tabCount").replace("{count}", String(end - begin + 1));
		};
		const changeRange = (changed) => {
			range = adjustRange({begin: Number(beginSelect.value), end: Number(endSelect.value)}, changed, maxTabs);
			refresh();
		};
		allRadio.checked = canOpenAll && initial.begin === 0 && initial.end === tasks.length - 1;
		rangeRadio.checked = !allRadio.checked;
		allRadio.addEventListener("change", refresh);
		rangeRadio.addEventListener("change", refresh);
		beginSelect.addEventListener("change", () => changeRange("begin"));
		endSelect.addEventListener("change", () => changeRange("end"));
		const row = (...children) => h("div", {className: "open-tasks-row"}, ...children);
		modal.body.append(
			row(
				h("label", {}, allRadio, ` ${translate("taskDropdown.all")}`),
				canOpenAll
					? ""
					: h("span", {
							className: "open-tasks-caution",
							textContent: translate("taskDropdown.tabLimit").replace("{count}", String(maxTabs)),
						}),
			),
			row(h("label", {}, rangeRadio, ` ${translate("taskDropdown.range")}`), beginSelect, "-", endSelect),
			row(h("label", {}, reverse, ` ${translate("taskDropdown.reverse")}`)),
			info,
		);
		modal.footer.append(
			h("span", {className: "open-tasks-spacer"}),
			h("button", {type: "button", textContent: translate("taskDropdown.cancel"), onclick: () => modal.close()}),
			h("button", {
				type: "button",
				className: "primary",
				textContent: translate("taskDropdown.openAtOnce"),
				onclick() {
					onOpen(selectedRange(), reverse.checked);
					const placeholder = window.open("about:blank");
					for (const index of rangeIndices(selectedRange(), reverse.checked)) {
						const task = tasks[index];
						if (task) window.open(task.url, "_blank", "noopener,noreferrer");
					}
					placeholder?.close();
					modal.close();
				},
			}),
		);
		return {
			open() {
				refresh();
				modal.open();
			},
		};
	}

	// CpToolkit/src/features/task-dropdown/task-dropdown.css
	var task_dropdown_default = `.cp-task-menu label {
	width: 100%;
	margin: 0;
	padding: 3px 20px;
	font-weight: normal;
	white-space: nowrap;
	cursor: pointer;
}

.cp-task-menu label:hover {
	background-color: #f5f5f5;
}

.cp-task-menu input {
	margin: 0 4px 0 0;
	vertical-align: middle;
}
`;

	// CpToolkit/src/features/task-dropdown/index.ts
	var NEW_TAB_KEY = "task-dropdown:newTab";
	var REVERSE_KEY = "task-dropdown:reverse";
	var RANGES_KEY = "task-dropdown:ranges";

	function turnIntoDropdown(tab) {
		tab.className = "dropdown-toggle";
		tab.href = "#";
		tab.setAttribute("data-toggle", "dropdown");
		tab.setAttribute("role", "button");
		tab.setAttribute("aria-haspopup", "true");
		tab.setAttribute("aria-expanded", "false");
		return attachTabMenu(tab, "cp-task-menu");
	}

	function createNewTabToggle(state, translate) {
		const checkbox = h("input", {type: "checkbox", checked: state.get(NEW_TAB_KEY) === true});
		checkbox.addEventListener("change", () => state.set(NEW_TAB_KEY, checkbox.checked));
		const label = h("label", {}, checkbox, translate("taskDropdown.newTab"));
		label.addEventListener("click", (event) => event.stopPropagation());
		return h("li", {}, label);
	}

	function withIcon(link, icon) {
		link.prepend(h("span", {className: `glyphicon ${icon}`, ariaHidden: "true"}), " ");
		return link;
	}

	function createTaskLink(href, text, state, icon) {
		const link = h("a", {href, textContent: text});
		if (icon) withIcon(link, icon);
		link.addEventListener("click", () => {
			const newTab = state.get(NEW_TAB_KEY) === true;
			link.target = newTab ? "_blank" : "_self";
			link.rel = newTab ? "noopener noreferrer" : "";
		});
		return h("li", {}, link);
	}

	var taskDropdown = defineFeature({
		id: "task-dropdown",
		title: "taskDropdown.title",
		description: "taskDropdown.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {},
		async start({contestTasks, state, translate}) {
			const tab = document.querySelector('#contest-nav-tabs a[href$="tasks"]');
			const contestId = contestIdOf(location.pathname);
			if (!tab || !contestId) return;
			injectStyle(task_dropdown_default);
			const taskTableUrl = tab.href;
			const menu = turnIntoDropdown(tab);
			menu.append(
				createNewTabToggle(state, translate),
				createTaskLink(taskTableUrl, translate("taskDropdown.taskTable"), state, "glyphicon-list"),
			);
			const tasks = await contestTasks();
			if (!tasks) {
				const failure = h("a", {textContent: translate("taskDropdown.loadFailed")});
				menu.append(h("li", {className: "divider"}), h("li", {}, failure));
				return;
			}
			const category = contestCategory(contestCatalog, contestId, tasks.length);
			const ranges = readStored(state, RANGES_KEY, isRecordOf(isTaskRange), {});
			const createModal = () =>
				createOpenTasksModal({
					tasks,
					maxTabs: contestCatalog.maxTabsAtOnce,
					savedRange: ranges[category] ?? null,
					savedReverse: state.get(REVERSE_KEY) === true,
					translate,
					onOpen(range, reverse) {
						state.set(REVERSE_KEY, reverse);
						if (category !== "other") state.set(RANGES_KEY, {...ranges, [category]: range});
					},
				});
			const openAtOnce = withIcon(
				h("a", {
					href: "#",
					textContent: `${translate("taskDropdown.openAtOnce")}...`,
				}),
				"glyphicon-sort-by-attributes-alt",
			);
			let modal;
			openAtOnce.addEventListener("click", (event) => {
				event.preventDefault();
				modal ??= createModal();
				modal.open();
			});
			menu.append(h("li", {}, openAtOnce), h("li", {className: "divider"}));
			menu.append(...tasks.map((task) => createTaskLink(task.url, `${task.label} - ${task.name}`, state)));
		},
	});

	// CpToolkit/src/features/task-status/task-status.css
	var task_status_default = `tr.cp-task-accepted > td,
li.cp-task-accepted > a {
	background-color: var(--cp-task-accepted) !important;
}

tr.cp-task-rejected > td,
li.cp-task-rejected > a {
	background-color: var(--cp-task-rejected) !important;
}

li.cp-task-accepted > a:is(:hover, :focus) {
	background-color: color-mix(in srgb, var(--cp-task-accepted) 80%, #000) !important;
}

li.cp-task-rejected > a:is(:hover, :focus) {
	background-color: color-mix(in srgb, var(--cp-task-rejected) 80%, #000) !important;
}
`;

	// CpToolkit/src/features/task-status/index.ts
	var TASK_TABLE_LINKS = '#main-container tbody a[href*="/tasks/"]';
	var TASK_MENU_LINKS = '.cp-task-menu a[href*="/tasks/"]';
	var ACCEPTED_CLASS = "cp-task-accepted";
	var REJECTED_CLASS = "cp-task-rejected";
	var PAGE_PATTERN = /[?&]page=(\d+)/;
	var START_QUIET_MS = 5 * 60 * 1000;

	function taskIdOf(link) {
		return link?.getAttribute("href")?.split("/").at(-1);
	}

	function parseSubmissionPage(html) {
		const page = new DOMParser().parseFromString(html, "text/html");
		const results = [...page.querySelectorAll(".table-responsive > table > tbody > tr")].flatMap((row) => {
			const id = taskIdOf(row.querySelector('a[href*="/tasks/"]'));
			const status = row.querySelector(".label")?.textContent?.trim() ?? "";
			if (!id || isJudging(status)) return [];
			return [[id, status === "AC" || Number(row.querySelector(".submission-score")?.textContent) > 0]];
		});
		const pages = [...page.querySelectorAll(".pagination a, .pager a")].map((link) =>
			Number(PAGE_PATTERN.exec(link.getAttribute("href") ?? "")?.[1] ?? 1),
		);
		return {results, lastPage: Math.max(1, ...pages)};
	}

	async function loadStatuses(site, contestId) {
		const accepted = new Map();
		let complete = true;
		for (let page = 1, lastPage = 1; page <= lastPage; page++) {
			const response = await site.send({url: `/contests/${contestId}/submissions/me?page=${page}`});
			if (response.status !== 200) {
				complete = false;
				break;
			}
			const parsed = parseSubmissionPage(response.text);
			for (const [id, ok] of parsed.results) accepted.set(id, (accepted.get(id) ?? false) || ok);
			lastPage = parsed.lastPage;
		}
		const known = [...accepted].filter(([, ok]) => ok || complete);
		return new Map(known.map(([id, ok]) => [id, ok ? ACCEPTED_CLASS : REJECTED_CLASS]));
	}

	function paint(statuses, links) {
		for (const link of document.querySelectorAll(links)) {
			const status = statuses.get(taskIdOf(link) ?? "");
			if (status) link.closest("tr, li")?.classList.add(status);
		}
	}

	var taskStatus = defineFeature({
		id: "task-status",
		title: "taskStatus.title",
		description: "taskStatus.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {
			acceptedColor: option.color("#c3e6cb", "taskStatus.acceptedColor"),
			rejectedColor: option.color("#f5c6cb", "taskStatus.rejectedColor"),
		},
		start({options, isOnRoute, logger, page, site}) {
			const contestId = contestIdOf(location.pathname);
			if (!contestId || !page.isLoggedIn()) return;
			const period = page.contestPeriod();
			const sinceStart = period ? page.serverNow() - period.startMs : -1;
			if (sinceStart >= 0 && sinceStart < START_QUIET_MS) return;
			injectStyle(task_status_default);
			document.documentElement.style.setProperty("--cp-task-accepted", options.acceptedColor);
			document.documentElement.style.setProperty("--cp-task-rejected", options.rejectedColor);
			let statuses = null;
			const paintResults = (links) => {
				statuses ??= loadStatuses(site, contestId).catch((error) => {
					logger.debug("Could not load the results of the tasks", error);
					return new Map();
				});
				statuses.then((loaded) => paint(loaded, links));
			};
			if (isOnRoute("atcoder:tasks")) paintResults(TASK_TABLE_LINKS);
			const tabs = document.querySelector("#contest-nav-tabs");
			const enter = (event) => {
				if (!(event.target instanceof Element)) return;
				const menu = event.target.closest(".dropdown")?.querySelector(".cp-task-menu");
				if (!menu) return;
				tabs?.removeEventListener("mouseover", enter);
				tabs?.removeEventListener("focusin", enter);
				if (menu.querySelector('a[href*="/tasks/"]')) return paintResults(TASK_MENU_LINKS);
				const observer = new MutationObserver(() => {
					observer.disconnect();
					paintResults(TASK_MENU_LINKS);
				});
				observer.observe(menu, {childList: true});
			};
			tabs?.addEventListener("mouseover", enter);
			tabs?.addEventListener("focusin", enter);
		},
	});

	// CpToolkit/src/domain/contest/title.ts
	function parseSeriesList(text) {
		return text
			.toLowerCase()
			.split(/[,、\s]+/)
			.filter((prefix) => prefix !== "");
	}

	function contestLabelOf(contestId, targets, series) {
		const id = contestId.toLowerCase();
		const prefix = targets.find((target) => id.startsWith(target));
		if (prefix === undefined) return null;
		const numbered = series.some((entry) => entry.prefix === prefix && entry.numbered);
		const number = numbered ? (/^\d*/.exec(id.slice(prefix.length))?.[0] ?? "") : "";
		return `${prefix}${number}`.toUpperCase();
	}

	// CpToolkit/src/features/task-title/index.ts
	var DEFAULT_SERIES = contestCatalog.titleSeries.map(({prefix}) => prefix).join(", ");
	var taskTitle = defineFeature({
		id: "task-title",
		title: "taskTitle.title",
		description: "taskTitle.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:task"],
		phase: "ready",
		options: {
			series: option.text(DEFAULT_SERIES, "taskTitle.series"),
		},
		live: true,
		start({options}) {
			const contestId = contestIdOf(location.pathname);
			const label = contestId
				? contestLabelOf(contestId, parseSeriesList(options.series), contestCatalog.titleSeries)
				: null;
			const original = document.title;
			if (label === null || original.startsWith(`${label} `))
				return () => {
					return;
				};
			const titled = `${label} ${original}`;
			document.title = titled;
			return () => {
				if (document.title === titled) document.title = original;
			};
		},
	});

	// CpToolkit/src/features/tessoku-difficulty/index.ts
	var TASK_LIST = "#main-container > div.row > div:nth-child(2)";
	var tessokuDifficulty = defineFeature({
		id: "tessoku-difficulty",
		title: "tessokuDifficulty.title",
		description: "tessokuDifficulty.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:tessokuTasks"],
		phase: "ready",
		options: {},
		start({translate, contestTasks}) {
			const body = document.querySelector(`${TASK_LIST} > div > table > tbody`);
			const heading = document.querySelector(`${TASK_LIST} > h2`);
			if (!body || !heading) return;
			contestTasks();
			const tasks = [...body.querySelectorAll("tr")].map((row) => {
				const id = row.querySelector("td")?.textContent?.trim() ?? "";
				return {row, id, difficulty: tessokuDifficulties[id]};
			});
			for (const {row, difficulty} of tasks) {
				const link = row.querySelector("td:nth-child(2) a");
				if (difficulty !== undefined && link) link.prepend(`【☆${difficulty}】 `);
			}
			let sortedByDifficulty = false;
			const button = h("button", {
				type: "button",
				className: `btn btn-default cp-row ${PAGE_BUTTON_CLASS}`,
				textContent: translate("tessokuDifficulty.sortByDifficulty"),
				onclick() {
					sortedByDifficulty = !sortedByDifficulty;
					const sorted = tasks.toSorted((a, b) => {
						if (!sortedByDifficulty) return a.id.localeCompare(b.id);
						return (a.difficulty ?? Number.POSITIVE_INFINITY) - (b.difficulty ?? Number.POSITIVE_INFINITY);
					});
					body.append(...sorted.map(({row}) => row));
					const nextOrder = sortedByDifficulty
						? "tessokuDifficulty.sortById"
						: "tessokuDifficulty.sortByDifficulty";
					button.textContent = translate(nextOrder);
				},
			});
			heading.after(button);
		},
	});

	// CpToolkit/src/features/top-links/index.ts
	function createLink({title, subtitle, label, labelClass, description, href}) {
		const heading = h("h4", {className: "list-group-item-heading clearfix"}, h("b", {textContent: title}));
		if (subtitle) heading.append(" ", h("small", {className: "no-break", textContent: `(${subtitle})`}));
		if (label) heading.append(h("span", {className: `label ${labelClass ?? ""} pull-right`, textContent: label}));
		return h(
			"a",
			{href, className: "list-group-item"},
			heading,
			h("p", {className: "list-group-item-text text-muted", textContent: description}),
		);
	}

	var topLinks = defineFeature({
		id: "top-links",
		title: "topLinks.title",
		description: "topLinks.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:home"],
		phase: "ready",
		options: {},
		start() {
			const lists = document.querySelectorAll(".list-group.contest-list");
			lists.forEach((list, index) => {
				const links = contestLinks[index];
				if (links) list.replaceChildren(...links.map(createLink));
			});
		},
	});

	// CpToolkit/src/features/variable-hover/variable-hover.css
	var variable_hover_default = `#task-statement .cp-variable {
	border-radius: 2px;
	background-color: rgba(255, 213, 79, .5);
	box-shadow: 0 0 0 1px rgba(255, 213, 79, .5);
}

#task-statement .cp-variable-pinned {
	background-color: rgba(255, 183, 77, .75);
	box-shadow: 0 0 0 1px rgba(255, 152, 0, .8);
}
`;

	// CpToolkit/src/features/variable-hover/index.ts
	var HIGHLIGHT_CLASS = "cp-variable";
	var PINNED_CLASS = "cp-variable-pinned";

	function isPinClick(event) {
		return (
			event instanceof MouseEvent &&
			event.button === 0 &&
			event.shiftKey &&
			!event.ctrlKey &&
			!event.altKey &&
			!event.metaKey &&
			event.target instanceof Element &&
			!event.target.closest("a")
		);
	}

	function watchStatement(statement, targets, signal) {
		let pinned = null;
		let highlighted = [];
		let cached;
		let observer;
		const invalidate = () => {
			cached = undefined;
			observer?.disconnect();
		};
		signal.addEventListener("abort", invalidate, {once: true});
		const tokenAt = (target) => {
			if (!(target instanceof Element) || !target.closest(".katex-html .mord")) return null;
			if (observer?.takeRecords().length) invalidate();
			if (!cached) {
				cached = collectMathTokens(statement, targets);
				observer ??= new MutationObserver(invalidate);
				observer.observe(statement, {
					subtree: true,
					childList: true,
					characterData: true,
					attributeFilter: ["class"],
				});
			}
			const tokens = cached;
			const token = tokens.find(({elements}) => elements.some((element) => element.contains(target)));
			return token ? {key: token.key, tokens} : null;
		};
		const highlight = (key, tokens = []) => {
			if (observer?.takeRecords().length) invalidate();
			for (const element of highlighted) element.classList.remove(HIGHLIGHT_CLASS, PINNED_CLASS);
			highlighted =
				key === null ? [] : tokens.filter((token) => token.key === key).flatMap(({elements}) => elements);
			const names = pinned === null ? [HIGHLIGHT_CLASS] : [HIGHLIGHT_CLASS, PINNED_CLASS];
			for (const element of highlighted) element.classList.add(...names);
			observer?.takeRecords();
		};
		statement.addEventListener(
			"mouseover",
			(event) => {
				if (pinned !== null) return;
				const match = tokenAt(event.target);
				if (match) highlight(match.key, match.tokens);
			},
			{signal},
		);
		statement.addEventListener(
			"mouseout",
			(event) => {
				if (pinned !== null || !(event.target instanceof Element)) return;
				const target = event.target;
				if (highlighted.some((element) => element.contains(target))) highlight(null);
			},
			{signal},
		);
		statement.addEventListener(
			"mousedown",
			(event) => {
				if (isPinClick(event) && tokenAt(event.target)) event.preventDefault();
			},
			{signal},
		);
		statement.addEventListener(
			"click",
			(event) => {
				if (!isPinClick(event)) return;
				const match = tokenAt(event.target);
				if (!match) return;
				event.preventDefault();
				pinned = match.key === pinned ? null : match.key;
				highlight(match.key, match.tokens);
			},
			{signal},
		);
		return () => {
			pinned = null;
			highlight(null);
		};
	}

	var variableHover = defineFeature({
		id: "variable-hover",
		title: "variableHover.title",
		description: "variableHover.description",
		category: "category.statement",
		defaultEnabled: true,
		routes: ["atcoder:task", "atcoder:tasksPrint"],
		phase: "ready",
		options: {
			variables: option.boolean(true, "variableHover.variables"),
			numbers: option.boolean(true, "variableHover.numbers"),
		},
		live: true,
		start({options}) {
			const statements = [...document.querySelectorAll("#task-statement")];
			if (statements.length === 0 || (!options.variables && !options.numbers))
				return () => {
					return;
				};
			const style = injectStyle(variable_hover_default);
			const controller = new AbortController();
			const {signal} = controller;
			const clearers = statements.map((statement) => watchStatement(statement, options, signal));
			const clearAll = () => {
				for (const clear of clearers) clear();
			};
			document.addEventListener(
				"keydown",
				(event) => {
					if (event.key === "Escape") clearAll();
				},
				{signal},
			);
			return () => {
				controller.abort();
				clearAll();
				style.remove();
			};
		},
	});

	// CpToolkit/src/application/contest/virtual-participation.ts
	var STARTS_KEY = "virtual-timer:starts";
	var isStarts = isRecordOf(isNumber);

	class VirtualParticipations {
		state;

		constructor(state) {
			this.state = state;
		}

		startOf(contestId) {
			return this.starts()[contestId] ?? null;
		}

		record(contestId, startMs) {
			this.state.set(STARTS_KEY, {...this.starts(), [contestId]: startMs});
		}

		forget(contestId) {
			const {[contestId]: _forgotten, ...rest} = this.starts();
			this.state.set(STARTS_KEY, rest);
		}

		starts() {
			return readStored(this.state, STARTS_KEY, isStarts, {});
		}
	}

	// CpToolkit/src/features/virtual-timer/virtual-timer.css
	var virtual_timer_default = `.cp-virtual-timer {
	position: fixed;
	right: 10px;
	bottom: 0;
	z-index: 50;
	width: 160px;
	height: 80px;
	margin: 0;
	padding: 20px 0;
	background-image: url("//img.atcoder.jp/assets/contest/digitalclock.png");
	font-size: 15px;
	line-height: 20px;
	text-align: center;
	cursor: pointer;
	user-select: none;
}

.cp-virtual-timer[hidden] {
	display: none;
}
`;

	// CpToolkit/src/features/virtual-timer/index.ts
	var UPDATE_INTERVAL_MS = 200;
	var PHASE_LABELS = {
		before: "virtualTimer.untilStart",
		running: "virtualTimer.remaining",
	};

	function readVirtualStart() {
		const startMs = Date.parse(document.querySelector("#main-container time.fixtime-second")?.textContent ?? "");
		return Number.isNaN(startMs) ? null : startMs;
	}

	var virtualTimer = defineFeature({
		id: "virtual-timer",
		title: "virtualTimer.title",
		description: "virtualTimer.description",
		category: "category.contest",
		defaultEnabled: true,
		routes: ["atcoder:contest"],
		phase: "ready",
		options: {},
		live: true,
		start({isOnRoute, page, state, translate}) {
			const contestId = contestIdOf(location.pathname);
			const period = page.contestPeriod();
			const siteTimer = document.querySelector("#fixed-server-timer");
			if (!contestId || !period || !siteTimer)
				return () => {
					return;
				};
			const participations = new VirtualParticipations(state);
			if (isOnRoute("atcoder:virtual")) {
				const recorded = readVirtualStart();
				if (recorded === null) participations.forget(contestId);
				else participations.record(contestId, recorded);
			}
			const startMs = participations.startOf(contestId);
			if (startMs === null)
				return () => {
					return;
				};
			const style = injectStyle(virtual_timer_default);
			const controller = new AbortController();
			const {signal} = controller;
			const label = h("span");
			const clock = h("span");
			const timer = h("p", {className: "contest-timer cp-virtual-timer"}, label, h("br"), clock);
			document.body.append(timer);
			const show = (virtual) => {
				timer.hidden = !virtual;
				siteTimer.style.display = virtual ? "none" : "";
			};
			timer.addEventListener("click", () => show(false), {signal});
			siteTimer.addEventListener("click", () => show(true), {signal});
			show(true);
			const update = () => {
				const clockState = virtualClock(page.serverNow(), startMs, period.endMs - period.startMs);
				if (clockState.phase === "finished") {
					participations.forget(contestId);
					stop();
					return;
				}
				label.textContent = translate(PHASE_LABELS[clockState.phase]);
				clock.textContent = formatClock(clockState.remainingMs);
			};
			const interval = setInterval(update, UPDATE_INTERVAL_MS);
			const stop = () => {
				clearInterval(interval);
				controller.abort();
				show(false);
				timer.remove();
				style.remove();
			};
			update();
			return stop;
		},
	});

	// CpToolkit/src/features/wide-layout/wide-layout.css
	var wide_layout_default = `#main-container {
	width: var(--cp-main-width) !important;
	max-width: 100% !important;
	transition: none !important;
}
`;

	// CpToolkit/src/features/wide-layout/index.ts
	var wideLayout = defineFeature({
		id: "wide-layout",
		title: "wideLayout.title",
		description: "wideLayout.description",
		category: "category.layout",
		defaultEnabled: true,
		routes: ["atcoder:page"],
		phase: "start",
		options: {
			width: option.text("", "wideLayout.width", {
				validate: (value) => value === "" || CSS.supports("width", value),
			}),
		},
		live: true,
		start({options}) {
			if (options.width === "") return () => {
			};
			const style = injectStyle(`:root {--cp-main-width: ${options.width};}
${wide_layout_default}`);
			return () => style.remove();
		},
	});

	// CpToolkit/src/app/registry.ts
	var features = [
		wideLayout,
		hoverMenu,
		efficientLayout,
		statementHighlight,
		variableHover,
		statementCopy,
		stringCopy,
		sampleCopy,
		resultNotifier,
		notificationDesign,
		languageButtons,
		sourceComments,
		submissionShortcuts,
		submissionQuery,
		averageResult,
		submissionTimer,
		taskDropdown,
		taskStatus,
		editorialList,
		editorialDropdown,
		tessokuDifficulty,
		virtualTimer,
		firstTaskButton,
		taskTitle,
		standingsLap,
		clarNotifier,
		contestCalendar,
		topLinks,
		latestContests,
		ratingGraph,
		easyTest,
		keyboardShortcuts,
		submissionHelper,
		paizaLanguage,
		localRunner,
	];

	// CpToolkit/src/app/bootstrap.ts
	var STORAGE_SETTLE_MS = 1000;

	function bootstrap() {
		const host = new GmScriptHost();
		document.documentElement.dataset.cpToolkit = host.version;
		const logger = new Logger([consoleHandler(host.name, "warn")]);
		const lifecycle = new DocumentLifecycle();
		const store = new GmKeyValueStore();
		const updates = new UpdateChecker({
			host,
			http: new GmHttpClient(),
			state: store,
			allowedHosts: updateCatalog.connect,
			intervalHours: updateCatalog.checkIntervalHours,
			settle: () => new Promise((resolve) => setTimeout(resolve, STORAGE_SETTLE_MS)),
		});
		const settings = new SettingsService(store);
		importLegacySettings(new LocalStorageLegacyInbox(), settings);
		const page = matchPage(judges, location.href);
		const siteSettings = settings.forSite(page?.judge.id ?? null);
		let panel = null;
		const services = createServices(page, siteSettings, logger, (target) => panel?.open(target));
		configureToasts({
			region: host.name,
			menuSelector: page?.judge.menuSelector ?? "",
			close: () => services.translate("settings.close"),
			settings: () => readToastSettings(siteSettings.storedOptions(TOAST_SETTINGS_ID)),
		});
		const runtime = new FeatureRuntime({
			features,
			page,
			lifecycle,
			settings: siteSettings,
			services,
			logger,
		});
		runtime.start();
		const {translate} = services;
		panel = createSettingsPanel({
			features,
			settings,
			runners: services.runners,
			sites: judges,
			currentSite: page?.judge.id ?? null,
			runtime,
			translate,
			updates,
		});
		lifecycle.reach("ready").then(() => {
			host.registerCommand(translate("settings.open"), () => panel?.open());
			if (page) {
				if (!services.isOnRoute("atcoder:home") && !services.isOnRoute("atcoder:contests"))
					installPageButtonStyle();
				addNavigationEntry(page.judge.navigationLists, host.name, () => panel?.open());
			}
			updates.check(Date.now()).then((status) => {
				if (updates.claimNotification()) notifyUpdate(host.name, status, translate);
			});
		});
	}

	// CpToolkit/src/main.ts
	bootstrap();
})();
