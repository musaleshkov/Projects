<?php
/**
 * Plugin Name: Testimonial Carousel
 * Description: Custom testimonials carousel plugin for WordPress.
 * Version: 1.0.0
 * Author: Musa Leshkov
 * Text Domain: testimonial-carousel
 */

if (!defined('ABSPATH')) {
    exit;
}

define('TC_POST_TYPE', 'tc_testimonial');
define('TC_PLUGIN_DIR', plugin_dir_path(__FILE__));

add_action('init', 'tc_register_testimonial_post_type');
add_action('init', 'tc_register_testimonial_meta');
add_action('add_meta_boxes', 'tc_add_testimonial_meta_box');
add_action('save_post_' . TC_POST_TYPE, 'tc_save_testimonial_meta');
add_action('rest_api_init', 'tc_register_testimonials_rest_route');

register_activation_hook(__FILE__, 'tc_activate_plugin');
register_deactivation_hook(__FILE__, 'tc_deactivate_plugin');

function tc_register_testimonial_post_type(): void
{
    register_post_type(TC_POST_TYPE, [
        'labels' => [
            'name' => __('Testimonials', 'testimonial-carousel'),
            'singular_name' => __('Testimonial', 'testimonial-carousel'),
            'add_new_item' => __('Add New Testimonial', 'testimonial-carousel'),
            'edit_item' => __('Edit Testimonial', 'testimonial-carousel'),
        ],
        'public' => false,
        'show_ui' => true,
        'show_in_menu' => true,
        'show_in_rest' => true,
        'menu_icon' => 'dashicons-format-quote',
        'supports' => ['title', 'editor', 'thumbnail', 'revisions'],
        'has_archive' => false,
        'rewrite' => false,
    ]);
}

function tc_register_testimonial_meta(): void
{
    register_post_meta(TC_POST_TYPE, 'tc_headline', [
        'type' => 'string',
        'single' => true,
        'show_in_rest' => true,
        'sanitize_callback' => 'sanitize_text_field',
        'auth_callback' => fn () => current_user_can('edit_posts'),
    ]);

    register_post_meta(TC_POST_TYPE, 'tc_rating', [
        'type' => 'integer',
        'single' => true,
        'show_in_rest' => true,
        'sanitize_callback' => 'absint',
        'auth_callback' => fn () => current_user_can('edit_posts'),
    ]);

    register_post_meta(TC_POST_TYPE, 'tc_source', [
        'type' => 'string',
        'single' => true,
        'show_in_rest' => true,
        'sanitize_callback' => 'sanitize_text_field',
        'auth_callback' => fn () => current_user_can('edit_posts'),
    ]);
}

function tc_add_testimonial_meta_box(): void
{
    add_meta_box(
        'tc_testimonial_details',
        __('Testimonial Details', 'testimonial-carousel'),
        'tc_render_testimonial_meta_box',
        TC_POST_TYPE,
        'normal',
        'high'
    );
}

function tc_render_testimonial_meta_box(WP_Post $post): void
{
    wp_nonce_field('tc_save_testimonial_meta', 'tc_testimonial_nonce');

    $headline = get_post_meta($post->ID, 'tc_headline', true);
    $rating = (int) get_post_meta($post->ID, 'tc_rating', true);
    $rating = max(1, min(5, $rating ?: 5));
    $source = get_post_meta($post->ID, 'tc_source', true);
    ?>

    <p>
        <label for="tc_headline"><strong>Short headline</strong></label><br>
        <input
            type="text"
            id="tc_headline"
            name="tc_headline"
            value="<?php echo esc_attr($headline); ?>"
            style="width: 100%;"
            placeholder="Gives me peace of mind"
        >
    </p>

    <p>
        <label for="tc_rating"><strong>Star rating</strong></label><br>
        <select id="tc_rating" name="tc_rating">
            <?php for ($i = 1; $i <= 5; $i++) : ?>
                <option value="<?php echo esc_attr($i); ?>" <?php selected((int) $rating, $i); ?>>
                    <?php echo esc_html($i); ?>
                </option>
            <?php endfor; ?>
        </select>
    </p>

    <p>
        <label for="tc_source"><strong>Source / Platform</strong></label><br>
        <input
            type="text"
            id="tc_source"
            name="tc_source"
            value="<?php echo esc_attr($source); ?>"
            style="width: 100%;"
            placeholder="Trustpilot"
        >
    </p>

    <p>
        <em>Use the title as author name, content as quote body, and featured image as author photo.</em>
    </p>

    <?php
}

function tc_save_testimonial_meta(int $post_id): void
{
    if (!isset($_POST['tc_testimonial_nonce'])) {
        return;
    }

    if (!wp_verify_nonce(
        sanitize_text_field(wp_unslash($_POST['tc_testimonial_nonce'])),
        'tc_save_testimonial_meta'
    )) {
        return;
    }

    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
        return;
    }

    if (!current_user_can('edit_post', $post_id)) {
        return;
    }

    if (isset($_POST['tc_headline'])) {
        update_post_meta(
            $post_id,
            'tc_headline',
            sanitize_text_field(wp_unslash($_POST['tc_headline']))
        );
    }

    if (isset($_POST['tc_rating'])) {
        $rating = max(1, min(5, absint($_POST['tc_rating'])));
        update_post_meta($post_id, 'tc_rating', $rating);
    }

    if (isset($_POST['tc_source'])) {
        update_post_meta(
            $post_id,
            'tc_source',
            sanitize_text_field(wp_unslash($_POST['tc_source']))
        );
    }
}

function tc_register_testimonials_rest_route(): void
{
    register_rest_route('tc/v1', '/testimonials', [
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'tc_get_testimonials',
        'permission_callback' => '__return_true',
    ]);
}

function tc_get_testimonials(WP_REST_Request $request): WP_REST_Response
{
    $query = new WP_Query([
        'post_type' => TC_POST_TYPE,
        'post_status' => 'publish',
        'posts_per_page' => 12,
        'orderby' => 'date',
        'order' => 'DESC',
    ]);

    $items = [];

    foreach ($query->posts as $post) {
        $image_id = get_post_thumbnail_id($post->ID);
        $image_src = $image_id ? wp_get_attachment_image_src($image_id, 'medium_large') : null;
        $image_alt = $image_id ? get_post_meta($image_id, '_wp_attachment_image_alt', true) : '';

        $items[] = [
            'id' => $post->ID,
            'authorName' => html_entity_decode(get_the_title($post), ENT_QUOTES, 'UTF-8'),
            'headline' => get_post_meta($post->ID, 'tc_headline', true),
            'quote' => wp_strip_all_tags($post->post_content),
            'rating' => (int) get_post_meta($post->ID, 'tc_rating', true),
            'source' => get_post_meta($post->ID, 'tc_source', true),
			'image' => [
			    'url' => $image_src ? esc_url_raw($image_src[0]) : '',
			    'width' => $image_src ? (int) $image_src[1] : 0,
			    'height' => $image_src ? (int) $image_src[2] : 0,
			    'alt' => sanitize_text_field($image_alt ?: get_the_title($post)),
			],
        ];
    }

    return rest_ensure_response([
        'items' => $items,
    ]);
}

function tc_activate_plugin(): void
{
    tc_register_testimonial_post_type();
    tc_register_testimonial_meta();
    tc_seed_testimonials();
    flush_rewrite_rules();
}

function tc_deactivate_plugin(): void
{
    flush_rewrite_rules();
}

function tc_seed_testimonials(): void
{
    if (get_option('tc_testimonials_seeded')) {
        return;
    }

    $testimonials = [
        [
            'author' => 'Emma Richardson',
            'headline' => 'Gives me peace of mind',
            'quote' => 'The platform is easy to use and gives me confidence when managing my trading activity.',
            'rating' => 5,
            'source' => 'Trustpilot',
            'image' => 'avatar-1.jpg',
        ],
        [
            'author' => 'Daniel Cohen',
            'headline' => 'Simple and reliable',
            'quote' => 'I appreciate the clean experience, clear information, and smooth navigation across devices.',
            'rating' => 5,
            'source' => 'Google Reviews',
            'image' => 'avatar-2.jpg',
        ],
        [
            'author' => 'Sophia Martinez',
            'headline' => 'Support was excellent',
            'quote' => 'The onboarding experience was fast, and the support team helped me understand the product quickly.',
            'rating' => 5,
            'source' => 'Trustpilot',
            'image' => 'avatar-3.jpg',
        ],
        [
            'author' => 'Michael Turner',
            'headline' => 'Very intuitive',
            'quote' => 'Everything feels straightforward. The interface is responsive and easy to understand.',
            'rating' => 4,
            'source' => 'App Store',
            'image' => 'avatar-4.jpg',
        ],
        [
            'author' => 'Nina Petrova',
            'headline' => 'Fast and professional',
            'quote' => 'The overall experience feels professional, stable, and carefully designed.',
            'rating' => 5,
            'source' => 'Trustpilot',
            'image' => 'avatar-5.jpg',
        ],
        [
            'author' => 'James Wilson',
            'headline' => 'Great experience',
            'quote' => 'I like how accessible the platform is. It works well on both desktop and mobile.',
            'rating' => 5,
            'source' => 'Google Reviews',
            'image' => 'avatar-6.jpg',
        ],
    ];

    foreach ($testimonials as $item) {
        $post_id = wp_insert_post([
            'post_type' => TC_POST_TYPE,
            'post_status' => 'publish',
            'post_title' => sanitize_text_field($item['author']),
            'post_content' => sanitize_textarea_field($item['quote']),
        ]);

        if (is_wp_error($post_id) || !$post_id) {
            continue;
        }

        update_post_meta($post_id, 'tc_headline', sanitize_text_field($item['headline']));
        update_post_meta($post_id, 'tc_rating', absint($item['rating']));
        update_post_meta($post_id, 'tc_source', sanitize_text_field($item['source']));

        tc_attach_seed_image($post_id, $item['image'], $item['author']);
    }

    update_option('tc_testimonials_seeded', true);
}

function tc_attach_seed_image(int $post_id, string $filename, string $alt): void
{
    $source_path = TC_PLUGIN_DIR . 'assets/seed/' . $filename;

    if (!file_exists($source_path)) {
        return;
    }

    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $tmp = wp_tempnam($filename);

    if (!$tmp) {
        return;
    }

    copy($source_path, $tmp);

    $file_array = [
        'name' => $filename,
        'tmp_name' => $tmp,
    ];

    $attachment_id = media_handle_sideload($file_array, $post_id);

    if (is_wp_error($attachment_id)) {
        @unlink($tmp);
        return;
    }

    update_post_meta($attachment_id, '_wp_attachment_image_alt', sanitize_text_field($alt));
    set_post_thumbnail($post_id, $attachment_id);
}