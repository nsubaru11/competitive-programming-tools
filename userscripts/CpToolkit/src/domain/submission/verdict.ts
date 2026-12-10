/** 判定を、通知の色を決める3種類に分ける。 */
export type VerdictKind = "accepted" | "rejected" | "other";

/** 不正解と言える判定。部分点や内部エラーのように、どちらとも言えないものは含めない。 */
const REJECTED = new Set(["WA", "TLE", "MLE", "RE", "CE", "OLE", "QLE", "PE", "ILE", "J_TLE", "NoOut"]);

/** code は、サイトの表記を AC、WA などの短い形にそろえたもの。 */
export function verdictKind(code: string): VerdictKind {
	if (code === "AC") return "accepted";
	return REJECTED.has(code) ? "rejected" : "other";
}
