import { z } from "zod";
import type { Testimonial } from "@/types/testimonial";

const WORDPRESS_API_URL: string | undefined = process.env.WORDPRESS_API_URL;

const testimonialImageSchema = z.object({
	url: z.string().default(""),
	width: z.number().default(0),
	height: z.number().default(0),
	alt: z.string().default(""),
});

const testimonialSchema = z.object({
	id: z.number(),
	authorName: z.string(),
	headline: z.string(),
	quote: z.string(),
	rating: z.number().min(1).max(5).default(5),
	source: z.string(),
	image: testimonialImageSchema,
});

const testimonialsResponseSchema = z.object({
	items: z.array(testimonialSchema),
});

export async function getTestimonials(): Promise<Testimonial[]> {
	if (!WORDPRESS_API_URL) {
		throw new Error("WORDPRESS_API_URL is not configured");
	}

	const response: Response = await fetch(
		`${WORDPRESS_API_URL}/index.php?rest_route=/tc/v1/testimonials`,
		{
			next: {
				revalidate: 60,
			},
		}
	);

	if (!response.ok) {
		throw new Error("Failed to fetch testimonials");
	}

	const json = await response.json();
	const data = testimonialsResponseSchema.parse(json);

	return data.items;
}