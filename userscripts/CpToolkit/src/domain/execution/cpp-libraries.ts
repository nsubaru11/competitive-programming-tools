const ACL_INCLUDE = /^\s*#\s*include\s*[<"]atcoder\/([^>"]+)[>"]/gm;
const BOOST_INCLUDE = /^\s*#\s*include\s*[<"]boost\//m;

/** 候補の絞り込みとエラー表示は、ヘッダーの取得と同じ規則で判断する。 */
export function usesAcl(source: string): boolean {
	return source.search(ACL_INCLUDE) >= 0;
}

export function aclPaths(source: string): string[] {
	return [...source.matchAll(ACL_INCLUDE)].map(match => "atcoder/" + match[1]);
}

export function usesBoost(source: string): boolean {
	return BOOST_INCLUDE.test(source);
}
