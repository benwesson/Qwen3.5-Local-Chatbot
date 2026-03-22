import { createFileRoute } from "@tanstack/react-router";
import { createServerFn, useServerFn } from "@tanstack/react-start";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";

const askLocalLlm = createServerFn({ method: "POST" })
	.inputValidator((data: { prompt: string }) => data)
	.handler(async ({ data }) => {
		const prompt = data.prompt?.trim();
		if (!prompt) return "Please enter a prompt.";

		// Keep OpenAI import server-only to avoid client/bundler issues.
		const { default: OpenAI } = await import("openai");

		const client = new OpenAI({
			baseURL: "http://127.0.0.1:1234/v1",
			apiKey: "not-needed",
		});

		const out = await client.chat.completions.create({
			model: "qwen3.5",
			messages: [{ role: "user", content: prompt }],
			temperature: 0.7,
		});

		console.log(out.usage);

		return (
			out.choices[0]?.message?.content?.trim() ||
			"No response text returned."
		);
	});

export const Route = createFileRoute("/")({ component: App });

function App() {
	const [prompt, setPrompt] = useState(
		"Write a short welcome message for my app.",
	);
	const [response, setResponse] = useState("");
	const [isPending, startTransition] = useTransition();

	function onSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();

		startTransition(async () => {
			const result = await askLocalLlm({ data: { prompt } });
			setResponse(result);
		});
	}

	return (
		<main className="page-wrap px-4 pb-8 pt-14">
			<section className="island-shell rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
				<div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(79,184,178,0.32),transparent_66%)]" />
				<div className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(47,106,74,0.18),transparent_66%)]" />
				<p className="island-kicker mb-3">TanStack Start + Local LLM</p>
				<h1 className="display-title mb-5 max-w-3xl text-4xl leading-[1.02] font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl">
					Ask your local model from the UI
				</h1>
				<p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg">
					This sends your prompt to LM Studio at
					<code>127.0.0.1:1234</code> via a server function, then
					shows the model response below.
				</p>

				<form onSubmit={onSubmit} className="space-y-3">
					<label className="block text-sm font-semibold text-[var(--sea-ink)]">
						Prompt
					</label>
					<textarea
						value={prompt}
						onChange={(e) => setPrompt(e.target.value)}
						rows={5}
						className="w-full rounded-xl border border-[rgba(23,58,64,0.2)] bg-white/70 p-3 text-sm text-[var(--sea-ink)] outline-none focus:border-[rgba(50,143,151,0.5)]"
						placeholder="Ask your local LLM something..."
					/>
					<button
						type="submit"
						disabled={isPending}
						className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-5 py-2.5 text-sm font-semibold text-[var(--lagoon-deep)] transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.24)] disabled:opacity-60"
					>
						{isPending ? "Thinking..." : "Send Prompt"}
					</button>
				</form>

				<div className="mt-6 rounded-xl border border-[rgba(23,58,64,0.18)] bg-white/55 p-4">
					<p className="mb-2 text-xs font-semibold tracking-wide text-[var(--sea-ink-soft)]">
						RESPONSE
					</p>
					<pre className="m-0 whitespace-pre-wrap text-sm text-[var(--sea-ink)]">
						{response || "No response yet."}
					</pre>
				</div>
			</section>
		</main>
	);
}
