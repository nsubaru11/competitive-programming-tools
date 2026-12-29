import {SharedDeadline, withTabLock} from "@cp-tools/shared/tab-lock";

/**
 * 同じサイトのタブのうち1つだけが、間隔を空けて確認するための予約。
 * 時刻の判定と記録をロックの中で行うので、同時に確認を始めたタブがあっても重ならない。
 */
export class PollReservation {
	private readonly name: string;
	private readonly deadline: SharedDeadline;

	constructor(feature: string) {
		this.name = `cp-toolkit:${feature}:nextPoll`;
		this.deadline = new SharedDeadline(this.name);
	}

	/** 次の確認の時刻を過ぎているか。ロックを取る前の目安に使う。 */
	isDue(now: number): boolean {
		return now >= this.deadline.read();
	}

	/**
	 * 確認してよければ次の確認の時刻を記録して true を返す。
	 * canStart はロックを取ってから呼ぶ。待つ間に状況が変わっていれば false を返し、予約しない。
	 */
	claim(now: () => number, intervalMs: number, canStart: () => boolean): Promise<boolean> {
		return withTabLock(this.name, () => {
			const time = now();
			if (!this.isDue(time) || !canStart()) return false;
			this.deadline.save(time + intervalMs);
			return true;
		});
	}

	/** 次の確認を遅らせる。早めることはしない。 */
	postpone(until: number): void {
		if (until > this.deadline.read()) this.deadline.save(until);
	}
}
