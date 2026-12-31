import java.io.*;
import java.nio.charset.*;
import java.nio.file.*;

public final class ProgramRunnerTest {
	private static final PrintStream ORIGINAL_OUT = System.out;
	private static final PrintStream ORIGINAL_ERR = System.err;
	private static final InputStream ORIGINAL_IN = System.in;

	public static void main(final String[] args) throws Exception {
		final Path root = Files.createTempDirectory("program-runner-test-");
		try {
			testVerifiedCompile(root);
			testSameNamesAsRunner(root);
			final ExecutionResult unjoined = run(root, "unjoined", /* language=JAVA */ """
					public class Main {
						public static void main(String[] args) {
							new Thread(null, () -> {
								try { Thread.sleep(200); } catch (InterruptedException e) {}
								System.out.println("answer");
							}, "worker", 1L << 26).start();
						}
					}
					""");
			check(text(unjoined.stdout()).trim().equals("answer"), "output of an unjoined thread was lost: " + text(unjoined.stdout()));
			check(unjoined.timeMillis() >= 200, "time ignored the unjoined thread: " + unjoined.timeMillis());
			check(!unjoined.leftoverThreads(), "finished thread was reported as leftover");

			final ExecutionResult stdin = run(root, "stdin", /* language=JAVA */ """
					import java.util.Scanner;
					public class Main {
						public static void main(String[] args) {
							new Thread(() -> System.out.println(new Scanner(System.in).nextInt() + 1)).start();
						}
					}
					""", "41\n");
			check(text(stdin.stdout()).trim().equals("42"), "unjoined thread could not read stdin: " + text(stdin.stdout()));

			final ExecutionResult failed = run(root, "failed", /* language=JAVA */ """
					public class Main {
						public static void main(String[] args) {
							new Thread(() -> { throw new IllegalStateException("boom"); }).start();
						}
					}
					""");
			check(failed.exitCode() == 1, "exception in an unjoined thread was lost");
			testStackTraces(root);

			final ExecutionResult allocated = run(root, "allocated", /* language=JAVA */ """
					public class Main {
						public static void main(String[] args) {
							new Thread(() -> System.out.println(new byte[10_000_000].length)).start();
						}
					}
					""");
			check(allocated.memoryBytes() >= 10_000_000L, "allocation of an unjoined thread was not measured: " + allocated.memoryBytes());

			final ExecutionResult daemon = run(root, "daemon", /* language=JAVA */ """
					public class Main {
						public static void main(String[] args) {
							Thread thread = new Thread(() -> {
								try { Thread.sleep(2000); } catch (InterruptedException e) {}
							});
							thread.setDaemon(true);
							thread.start();
							System.out.println("done");
						}
					}
					""");
			check(text(daemon.stdout()).trim().equals("done"), "daemon thread changed the output");
			check(daemon.leftoverThreads(), "running daemon thread was not reported");
			check(System.out != ORIGINAL_OUT, "streams were restored while a thread was left over");
			restoreStreams();

			final String parallel = /* language=JAVA */ """
					import java.util.stream.IntStream;
					public class Main {
						public static void main(String[] args) {
							System.out.println(IntStream.range(0, 1_000_000).parallel().asLongStream().sum());
						}
					}
					""";
			for (int i = 0; i < 3; i++) {
				final ExecutionResult result = run(root, "parallel" + i, parallel);
				check(text(result.stdout()).trim().equals("499999500000"), "parallel stream failed: " + text(result.stdout()));
				check(!result.leftoverThreads(), "idle common pool workers restarted the JVM");
				check(System.out == ORIGINAL_OUT, "streams were not restored");
			}

			final long runnerThreadId = Thread.currentThread().threadId();
			final ExecutionResult async = run(root, "async", /* language=JAVA */ """
					import java.util.concurrent.ForkJoinPool;
					public class Main {
						public static void main(String[] args) {
							// ワーカーをすべて埋めて、待ち行列にもタスクを残す
							for (int i = ForkJoinPool.getCommonPoolParallelism() + 2; i > 0; i--) {
								ForkJoinPool.commonPool().execute(() -> {
									System.out.println(Thread.currentThread().threadId());
									try { Thread.sleep(2000); } catch (InterruptedException e) {}
								});
							}
						}
					}
					""");
			check(async.leftoverThreads(), "running common pool task was not reported");
			check(async.timeMillis() < 1000, "runner waited for common pool tasks: " + async.timeMillis());
			check(text(async.stdout()).lines().noneMatch(Long.toString(runnerThreadId)::equals), "common pool task ran on the runner thread");
			restoreStreams();
			ORIGINAL_OUT.println("program runner smoke test: OK");
		} finally {
			restoreStreams();
			try (var files = Files.walk(root)) {
				for (final Path path : files.sorted(java.util.Comparator.reverseOrder()).toList())
					Files.deleteIfExists(path);
			}
		}
	}

	/**
	 * 解答のファイルにある型の行と、原因の例外を示す。JDK の中の行と、深い再帰の繰り返しは省く。
	 */
	private static void testStackTraces(final Path root) throws IOException {
		checkError(run(root, "helper", /* language=JAVA */ """
				public class Main {
					public static void main(String[] args) { Parser.parse("x"); }
				}
				class Parser {
					static int parse(String text) { return Integer.parseInt(text); }
				}
				"""), """
				java.lang.NumberFormatException: For input string: "x"
					at Parser.parse(Main.java:5)
					at Main.main(Main.java:2)
				""");
		checkError(run(root, "initializer", /* language=JAVA */ """
				public class Main {
					static final int VALUE = 1 / Integer.signum(0);
					public static void main(String[] args) {}
				}
				"""), """
				java.lang.ExceptionInInitializerError
				Caused by: java.lang.ArithmeticException: / by zero
					at Main.<clinit>(Main.java:2)
				""");
		checkError(run(root, "circular", /* language=JAVA */ """
				public class Main {
					public static void main(String[] args) throws Throwable {
						Exception first = new Exception("first"), second = new Exception("second", first);
						throw first.initCause(second);
					}
				}
				"""), """
				java.lang.Exception: first
					at Main.main(Main.java:3)
				Caused by: java.lang.Exception: second
					at Main.main(Main.java:3)
				""");
		final ExecutionResult deep = run(root, "deep", /* language=JAVA */ """
				public class Main {
					public static void main(String[] args) { descend(500); }
					static void descend(int depth) {
						if (depth == 0) throw new IllegalStateException("bottom");
						descend(depth - 1);
					}
				}
				""");
		check(text(deep.stderr()).startsWith("java.lang.IllegalStateException: bottom\n\tat Main.descend(Main.java:4)\n\tat Main.descend(Main.java:5)\n"), text(deep.stderr()));
		check(text(deep.stderr()).lines().count() < 50, "a deep recursion filled the output with the same line: " + text(deep.stderr()).lines().count());
	}

	private static void checkError(final ExecutionResult result, final String expected) {
		check(result.exitCode() == 1, "the exception was lost");
		check(text(result.stderr()).equals(expected), "unexpected stack trace:\n" + text(result.stderr()));
	}

	private static void testVerifiedCompile(final Path root) throws IOException {
		final Path library = Files.createDirectory(root.resolve("lib"));
		final Path source = root.resolve("Main.java");
		final var transformer = new JavaSourceTransformer();
		final var compiler = new JavaCompilerService();
		final String raw = "public class Entry { public static void main(String[] a) { System.out.print(1); } }";
		for (final boolean changed : new boolean[]{false, true}) {
			final var result = transformer.transform(raw, library, false, "", true, compiler);
			check(result.exitCode() == 0, result.diagnostics());
			Files.writeString(source, changed ? result.sourceCode().replace("print(1)", "print(2)") : result.sourceCode());
			final Path classes = root.resolve(changed ? "changed" : "verified");
			final var compiled = compiler.compile(source, classes);
			check(compiled.exitCode() == 0, compiled.diagnostics());
			final var executed = new ProgramRunner().run(classes, "Main", new byte[0]);
			check(text(executed.stdout()).equals(changed ? "2" : "1"), "compiled a different source");
		}
	}

	/** 解答の型が Local Runner の型と同じ名前でも、解答の型を使う。 */
	private static void testSameNamesAsRunner(final Path root) throws IOException {
		final ExecutionResult result = run(root, "same-names", /* language=JAVA */ """
				public class Main {
					public static void main(String[] args) {
						System.out.println(new Result(7) + " " + new Request(8) + " " + Transform.twice(9));
					}
				}
				record Result(int n) {}
				record Request(int n) {}
				class Transform {
					static int twice(int n) { return 2 * n; }
				}
				""");
		check(text(result.stdout()).trim().equals("Result[n=7] Request[n=8] 18"), "a type of the runner was used: " + text(result.stdout()) + text(result.stderr()));
	}

	private static ExecutionResult run(final Path root, final String name, final String source) throws IOException {
		return run(root, name, source, "");
	}

	private static ExecutionResult run(final Path root, final String name, final String source, final String input) throws IOException {
		final Path directory = Files.createDirectories(root.resolve(name));
		final Path sourceFile = directory.resolve("Main.java");
		Files.writeString(sourceFile, source, StandardCharsets.UTF_8);
		final Path classes = directory.resolve("classes");
		final CompileResult compiled = new JavaCompilerService().compile(sourceFile, classes);
		check(compiled.exitCode() == 0, compiled.diagnostics());
		return new ProgramRunner().run(classes, "Main", input.getBytes(StandardCharsets.UTF_8));
	}

	private static void restoreStreams() {
		System.setIn(ORIGINAL_IN);
		System.setOut(ORIGINAL_OUT);
		System.setErr(ORIGINAL_ERR);
	}

	private static String text(final byte[] bytes) {
		return new String(bytes, StandardCharsets.UTF_8);
	}

	private static void check(final boolean condition, final String message) {
		if (!condition) throw new AssertionError(message);
	}
}
