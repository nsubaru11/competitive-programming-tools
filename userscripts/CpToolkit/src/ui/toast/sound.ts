let audio: AudioContext | undefined;

/** ブラウザの自動再生制限で再生できない場合は、音を鳴らさず通知を表示する。 */
export async function playToastSound(tone: "success" | "warning"): Promise<void> {
	if (typeof AudioContext === "undefined") return;
	try {
		if (navigator.userActivation?.hasBeenActive === false && audio?.state !== "running") return;
		const context = audio ??= new AudioContext();
		if (context.state !== "running") {
			const requestedAt = performance.now();
			await context.resume();
			// 再生が保留された音を、後でまとめて鳴らさない。
			if (performance.now() - requestedAt > 500) return;
		}
		const oscillator = context.createOscillator();
		const volume = context.createGain();
		const start = context.currentTime;
		// 音の高さによる聞こえ方の差を抑えるため、同じ2音を逆順で鳴らす。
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
		oscillator.addEventListener("ended", () => {
			oscillator.disconnect();
			volume.disconnect();
		}, {once: true});
		oscillator.start(start);
		oscillator.stop(start + frequencies.length * noteDuration);
	} catch {
		// 音声デバイスを利用できない環境でも、画面内の通知はそのまま表示する。
	}
}
