import { ReactElement } from "react";

const Loading: () => ReactElement = () => {
	return (
		<main className="min-h-screen bg-black px-6 py-24 text-white">
			<section className="mx-auto max-w-6xl text-center">
				<div className="mx-auto h-12 w-130 max-w-full animate-pulse rounded bg-white/20" />

				<div className="mx-auto mt-6 h-5 w-90 max-w-full animate-pulse rounded bg-white/10" />

				<div className="mt-20 flex justify-center gap-8">
					<div className="hidden h-72 w-80 rounded-3xl bg-white/10 lg:block" />
					<div className="h-80 w-96 rounded-3xl bg-white/20" />
					<div className="hidden h-72 w-80 rounded-3xl bg-white/10 lg:block" />
				</div>
			</section>
		</main>
	);
}

export default Loading;