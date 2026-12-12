import type { Testimonial } from "@/types/testimonial";
import TestimonialsCarousel from "./TestimonialsCarousel";

type TestimonialsSectionProps = {
	testimonials: Testimonial[];
};

const TestimonialsSection =({ testimonials }: TestimonialsSectionProps) => {
	return (
		<section className="min-h-screen bg-[#101820] px-6 py-28 text-white">
			<div className="mx-auto max-w-5xl text-center">
				<h1 className="text-3xl font-bold tracking-tight text-[#d6f58a] md:text-5xl">
					We Let Our Clients Do The Talking
				</h1>
			</div>

			<div className="mt-10">
				<TestimonialsCarousel testimonials={testimonials} />
			</div>
		</section>
	);
}

export default TestimonialsSection;