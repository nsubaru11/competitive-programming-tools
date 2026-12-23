/**
 * 解答かライブラリが原因で変換できないことを表す。メッセージはそのまま利用者に見せる。
 */
final class SourceTransformException extends RuntimeException {
	SourceTransformException(final String message) {
		super(message);
	}
}
