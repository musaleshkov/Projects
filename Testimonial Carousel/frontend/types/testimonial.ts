export type TestimonialImage = {
	url: string;
	width: number;
	height: number;
	alt: string;
};

export type Testimonial = {
	id: number;
	authorName: string;
	headline: string;
	quote: string;
	rating: number;
	source: string;
	image: TestimonialImage;
};

export type TestimonialsResponse = {
	items: Testimonial[];
};