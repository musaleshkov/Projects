"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { Testimonial } from "@/types/testimonial";
import TestimonialCard from "./TestimonialCard";

type Props = {
	testimonials: Testimonial[];
};

const TestimonialsCarousel = ({ testimonials }: Props) => {
	const [emblaRef, emblaApi] = useEmblaCarousel({
		align: "center",
		loop: true,
	});

	const [selectedIndex, setSelectedIndex] = useState(0);

	const onSelect: () => void = useCallback(() => {
		if (!emblaApi) return;
		setSelectedIndex(emblaApi.selectedScrollSnap());
	}, [emblaApi]);

	useEffect(() => {
		if (!emblaApi) return;

		emblaApi.on("select", onSelect);
		emblaApi.on("reInit", onSelect);

		return () => {
			emblaApi.off("select", onSelect);
			emblaApi.off("reInit", onSelect);
		};
	}, [emblaApi, onSelect]);

	function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (event.key === "ArrowLeft") emblaApi?.scrollPrev();
		if (event.key === "ArrowRight") emblaApi?.scrollNext();
	}

	return (
		<div
			className="mx-auto max-w-6xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d6f58a]"
			role="region"
			aria-roledescription="carousel"
			aria-label="Client testimonials"
			onKeyDown={handleKeyDown}
			tabIndex={0}
		>
			<div className="overflow-hidden py-16" ref={emblaRef}>
				<div className="flex">
					{testimonials?.map((testimonial: Testimonial, index: number) => (
						<div
							key={`testimonal-${index}-${testimonial?.id}`}
							className="min-w-0 flex-[0_0_86%] px-2 sm:flex-[0_0_390px] lg:flex-[0_0_390px]"
							role="group"
							aria-roledescription="slide"
							aria-label={`${index + 1} of ${testimonials?.length}`}
						>
							<div
								className={[
									"transition-all duration-300",
									index === selectedIndex
										? "z-30 scale-105 opacity-100 blur-0"
										: "z-10 scale-95 opacity-35 blur-[3px]",
								].join(" ")}
							>
								<TestimonialCard testimonial={testimonial} />
							</div>
						</div>
					))}
				</div>
			</div>

			<div className="mt-4 flex justify-center gap-2">
				{testimonials?.map((_: Testimonial, index: number) => (
					<button
						key={`testimonial-dot-${index + 1}}`}
						type="button"
						onClick={() => emblaApi?.scrollTo(index)}
						className={[
							"h-1.75 w-1.75 rounded-full transition focus:outline-none focus:ring-2 focus:ring-[#d6f58a] focus:ring-offset-2 focus:ring-offset-[#101820]",
							index === selectedIndex ? "bg-white" : "bg-[#86a1ff]",
						].join(" ")}
						aria-label={`Go to testimonial ${index + 1}`}
						aria-current={index === selectedIndex ? "true" : undefined}
					/>
				))}
			</div>
		</div>
	);
}

export default TestimonialsCarousel;