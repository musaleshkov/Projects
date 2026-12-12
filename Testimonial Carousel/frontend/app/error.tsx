"use client";

type IErrorProps = Readonly<{
	error: Error;
	reset: () => void;
}>;

const Error = ({ reset }: IErrorProps) => {
	return (
		<main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
			<section className="max-w-xl text-center">
				<h1 className="text-4xl font-bold">Testimonials could not be loaded</h1>

				<p className="mt-4 text-white/60">
					Please check that WordPress is running and the testimonials API is available.
				</p>

				<button
					type="button"
					onClick={reset}
					className="mt-8 rounded-full bg-white px-6 py-3 font-semibold text-black transition hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black"
				>
					Try again
				</button>
			</section>
		</main>
	);
}

export default Error;