# JSW Insulation — Image Prompts

## Hero image: GPT / ChatGPT prompt

Copy this into ChatGPT (or any GPT-image model) to create a JSW-style hero.

> Create a high-end, photorealistic 16:9 website hero image for a Michigan home insulation company. Scene: a bright, unfinished attic with warm honey-toned rafters and clean, organized workspaces. A professional male insulation installer in his late 30s — navy work shirt, safety glasses, light work gloves, optional white hard hat — kneels on the right side of the frame and presses a thick roll of pale pink fiberglass insulation into the open rafter cavities. Composition: the worker and the insulation action sit on the right third of the frame; the left two-thirds stays clean and uncluttered for website headline text. Lighting: crisp, airy daylight pours in from a skylight and gable vent; the image is clear and bright overall, never moody. A gentle, soft shadow on the left third fades smoothly into the bright sunlight on the right, creating a subtle dark-to-light gradient across the frame. Warm natural color grade, realistic fiber textures, shallow depth of field, editorial construction photography, ultra-detailed, no text, no logos, no watermark.

**Negative / avoid:** dark, underexposed, heavy shadows, murky or brown color cast, harsh HDR, distorted face, extra fingers, floating tools, text, logos, watermarks.

### Why this phrasing

- **Subject right / copy space left** mirrors the Ivan's Stump Grinding layout: type sits over the darker left side, the worker reads on the bright right.
- **"Clear and bright overall, never moody"** keeps the photo from going dark. The left-to-right shadow is a soft gradient, not a dark photo.
- **The website applies its own gradient overlay** (`ComingSoonBackground.astro`) so text contrast is reliable even if the generated image is brighter than expected. Generate bright; let CSS do the left-side darkening.

## Alternate hero prompts

### Spray foam in progress

> Bright 16:9 editorial photograph inside an unfinished Michigan pole barn, a professional insulation contractor in clean navy workwear and safety glasses spraying expanding white polyurethane foam between wall studs with a spray gun. Fine foam texture, clean tools, warm timber, large windows with soft daylight, bright and airy exposure, subject on the right, uncluttered left side for type, subtle dark-to-light gradient from the shaded left to the sunlit right, photorealistic, high-end construction marketing photo, no text, no logos, no watermark.

### Attic blown-in insulation

> Bright 16:9 photograph of a two-person insulation crew in a sunlit attic, one blowing loose-fill insulation across the joists with a hose while the other guides it. Warm wood beams, pale cellulose fluff, clean respirators and safety glasses, big gable vent light, optimistic and airy, subject right with copy space left, soft left-side shadow fading into bright sunlight, realistic editorial style, no text, no logos, no watermark.

## Art direction notes for the full site

- Bright, natural daylight; avoid heavy vignettes.
- Workers in clean navy/charcoal workwear with JSW orange accents where practical.
- Show real Michigan homes, pole barns, attics, and garages.
- Keep copy space to the left or top for the coming-soon typography.
- Prefer realistic documentary photography over staged studio shots.
- No text, logos, or watermarks in generated images.

## Current hero

The live hero is the client-provided photo, saved as `public/images/hero-coming-soon.webp` (1600×900 WebP) with the JPEG source in `originals/hero-client-photo.jpg`. The prompts above are kept for future marketing images, seasonal refreshes, or additional service-page photography. Keep the same 16:9 crop and filename when replacing it.
