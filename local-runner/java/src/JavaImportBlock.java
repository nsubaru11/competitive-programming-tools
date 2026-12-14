import java.util.*;
import java.util.function.*;
import java.util.regex.*;

import com.sun.source.tree.*;
import com.sun.source.util.*;

/**
 * 解答の import 欄を並べ直します。java、javax、その他、コメントにする行、static の順にまとめ、まとまりの間に空行を置きます。
 * まとまりの中は名前順です。解答の import に付いたコメントは、その行と一緒に動かします。
 */
final class JavaImportBlock {
	/** import の後ろの、同じ行に収まるコメント。 */
	private static final Pattern TRAILING_COMMENT = Pattern.compile("(?:[\\t ]*/\\*(?:(?!\\*/)[^\\n])*\\*/)*(?:[\\t ]*//[^\\n]*)?");

	private JavaImportBlock() {}

	/**
	 * import 欄全体を置き換える編集を作ります。解答に import が無ければ、{@code insertAt} に追加分を入れます。
	 *
	 * @param commented コメントにする解答の import
	 * @param added     解答に足す import
	 */
	static JavaSourceTransformer.Edit rewrite(final String source, final CompilationUnitTree unit, final SourcePositions positions,
											  final Predicate<ImportTree> commented, final Collection<Line> added, final int insertAt) {
		final List<Line> lines = new ArrayList<>(added);
		final Matcher trailing = TRAILING_COMMENT.matcher(source);
		int first = -1;
		int last = -1;
		for (final ImportTree imported : unit.getImports()) {
			final int start = (int) positions.getStartPosition(unit, imported);
			final int end = (int) positions.getEndPosition(unit, imported);
			// 前の import との間にあるコメントは、この import と一緒に動かす
			final String between = first < 0 ? "" : source.substring(last, start).strip();
			if (first < 0) first = start;
			trailing.region(end, source.length());
			last = trailing.lookingAt() ? trailing.end() : end;
			final boolean comment = commented.test(imported);
			String statement = source.substring(start, end);
			if (comment) statement = "// " + statement.replace("\n", "\n// ");
			final String leading = between.replace(";", "").isBlank() ? "" : between + "\n";
			lines.add(new Line(imported.getQualifiedIdentifier().toString(), imported.isStatic(), comment, leading + statement + source.substring(end, last)));
		}
		if (first < 0) return new JavaSourceTransformer.Edit(insertAt, insertAt, render(lines));
		if (last < source.length() && source.charAt(last) == '\n') last++;
		return new JavaSourceTransformer.Edit(first, last, render(lines));
	}

	private static String render(final List<Line> lines) {
		final StringBuilder block = new StringBuilder();
		int previous = -1;
		for (final Line line : lines.stream().sorted(Comparator.comparingInt(Line::group).thenComparing(Line::name)).toList()) {
			if (previous >= 0 && line.group() != previous) block.append('\n');
			block.append(line.text()).append('\n');
			previous = line.group();
		}
		return block.toString();
	}

	/** import 欄の1件。{@code text} は、書き出す文字列(コメントを含む)。 */
	record Line(String name, boolean isStatic, boolean commented, String text) {
		static Line added(final String name, final boolean isStatic) {
			return new Line(name, isStatic, false, "import " + (isStatic ? "static " : "") + name + ";");
		}

		private int group() {
			if (commented) return 3;
			final int prefix = name.startsWith("java.") ? 0 : name.startsWith("javax.") ? 1 : 2;
			return isStatic ? 4 + prefix : prefix;
		}
	}
}
