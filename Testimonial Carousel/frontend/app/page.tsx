import TestimonialsSection from "@/components/testimonials/TestimonialsSection";
import { getTestimonials } from "@/lib/testimonials";
import { Testimonial } from "@/types/testimonial";

export default async function Home() {
	const testimonials: Testimonial[] = await getTestimonials();

	return (
		<main>
			<TestimonialsSection testimonials={testimonials} />
		</main>
	);
}