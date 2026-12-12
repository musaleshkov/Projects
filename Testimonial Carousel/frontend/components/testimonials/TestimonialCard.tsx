import Image from "next/image";
import type { Testimonial } from "@/types/testimonial";

type TestimonialCardProps = {
	testimonial: Testimonial;
};

const TestimonialCard = ({ testimonial }: TestimonialCardProps) => {
	return (
		<article className="relative flex h-65 w-full flex-col bg-[#505cf6] px-7 pt-6 pb-8 text-white shadow-[0_0_34px_rgba(80,92,246,0.75)] [clip-path:polygon(7%_0,100%_0,100%_100%,0_100%,0_12%)]">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute left-7 top-5 text-[56px] font-bold leading-none text-[#d6f58a]"
			>
				“
			</div>

			<div className="mt-12 grid grid-cols-[64px_1fr] gap-5">
				{testimonial.image.url ? (
					<Image
						src={testimonial?.image?.url}
						alt={testimonial?.image?.alt}
						width={64}
						height={64}
						unoptimized
						className="h-16 w-16 rounded-full border-4 border-[#8796ff] bg-white/20 object-cover"
					/>
				) : (
					<div
						aria-hidden="true"
						className="h-16 w-16 rounded-full border-4 border-[#8796ff] bg-white/20"
					/>
				)}

				<div className="min-w-0">
					<h3 className="text-lg font-medium leading-tight text-white">
						{testimonial?.headline ?? "Testimonial Headline"}
					</h3>

					<p className="mt-2 line-clamp-3 text-sm leading-5 text-white/90">
						{testimonial?.quote ?? "Testimonial quote"}
					</p>

					<p className="mt-2 text-sm text-[#d6f58a]">
						{testimonial?.authorName ?? "Testimonial Author"}
					</p>
				</div>
			</div>

			<div className="mt-auto flex justify-end pt-4">
				<div className="text-right">
					<div className="flex items-center justify-end gap-1">
						<span className="text-lg leading-none text-[#00b67a]">★</span>
						<span className="text-base leading-none text-white">
              Trustpilot
            </span>
					</div>

					<div
						className="mt-1 flex justify-end gap-0.5"
						aria-label={`${testimonial.rating} out of 5 stars`}
					>
						{Array.from({ length: 5 }).map((_: unknown, index: number) => (
							<span
								key={`testimonial: ${testimonial?.id}-${index}`}
								aria-hidden="true"
								className={[
									"flex h-4 w-4 items-center justify-center text-[10px] leading-none text-white",
									index < testimonial?.rating ? "bg-[#00b67a]" : "bg-white/25",
								].join(" ")}
							>
                ★
              </span>
						))}
					</div>
				</div>
			</div>
		</article>
	);
}

export default TestimonialCard;