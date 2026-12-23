# Original example artwork

Generated with the built-in ImageGen tool and optimized for the storefront. The images depict fictional examples. The book in the hero is a product mockup. MyPawStory sells digital comics.

## Four additional book covers

The built-in ImageGen tool created each illustration using the shared prompt followed by the scene description below. The storefront supplies the localized titles and bindings.

Use case: illustration-story. Create the full-bleed portrait 4:5 front COVER ILLUSTRATION for an original premium personalized pet comic for families. This is the actual flat edge-to-edge art, no physical book, no frame, no mockup, no border. Sophisticated art direction, charming natural proportions, instantly readable at thumbnail size. Single pet, large expressive face in upper middle centered around 40% height, story action in central field. Keep the lowest 25% atmospheric with quieter details to allow a title overlay later, but absolutely no lettering, no typography, no logos, no watermarks anywhere in image.

### public/art/birthday.webp

A joyful fluffy golden retriever wearing a tiny tilted indigo polka-dot paper party hat peeks over a homemade dog birthday cake with one little warm glowing candle. An open mouth smile, bright brown eyes catching the light. Candy-colored paper bunting, suspended confetti, old rose, pale apricot and bright turquoise balloons. A warm sunlit kitchen bursting with joy. Bold, cheerful gouache and colored pencil with screenprinted shadow grain, storybook cover.

### public/art/space-explorer.webp

An intrepid silver tabby kitten with white chin and enormous, curious emerald eyes wearing a burnt orange space suit, ears visible inside a perfectly round transparent glass helmet. The kitten weightlessly reaches a paw towards a tiny golden glowing star. Majestic ringed purple planet behind one shoulder, little distant spaceship, phosphorescent specks in deep ultramarine and magenta cosmos. Retrofuturist adventure in meticulously inked graphic novel style, bold silhouette, beautiful reflected gold rim lighting, printed halftones.

### public/art/pirate-treasure.webp

A whiskered ginger-and-white cat sea captain in a dark teal pirate tricorn with a fabulous red feather and a striped cotton sailor shirt. Cat proudly holds the edge of an old parchment map (only dotted route and a red X), golden treasure sparkling from an opened chest. Over one shoulder, a wooden ship with cream sails and emerald tropical island, azure sea and puffy clouds. Classic swashbuckling print storybook with lively ink lines, saturated gouache, and irresistible character acting.

### public/art/the-day-i-found-you.webp

A young floppy-eared black and white border collie rescue puppy wearing a tiny vermilion kerchief, leaning into a gentle adult human hand that reaches down from the left, the pup looks up with sparkling affectionate eyes and lifts one white paw. In a sunny green meadow path beside an open garden gate, tall daisies and a few tiny forget-me-nots, home in the distance. Intimate, enchanting first meeting, warm afternoon rays. Beautiful luminous traditional watercolor with delicate pencil, sage green, cream and honey-gold washes on toothy paper.

## Super Milo! sample comic

The built-in ImageGen tool used `public/art/superhero.webp` as its character and style reference. The wordless artwork is in [docs/art/super-milo.webp](art/super-milo.webp). The localized captions, dialogue and preview labels live in [lib/marketing/milo.ts](../lib/marketing/milo.ts). To rebuild the 30 static pages in [public/art/super-milo](../public/art/super-milo), run `node --import tsx scripts/render-milo.ts`. The script uses the same `panelLayout` and `renderArtwork` functions as a purchased comic. The reader never needs to run a generation job.

### Illustration prompt

Use case: illustration-story. Create ONE beautifully hand-inked, wordless six-panel comic strip to serve as an illustration sheet for a family story, "Super Milo!". The reference image is our fictional pet's cover. Match its illustrated corgi, white coat markings, outfit, ink style and personality precisely.

Layout is crucial. Use a slightly tall 8:9 canvas (ideally 2048 x 2304). Divide it evenly with an invisible cross-grid into EXACTLY TWO COLUMNS and THREE ROWS. Each of the six rectangular pictures is a full-bleed 4:3 LANDSCAPE, identical in size. Abut the six pictures edge to edge without margins or gaps, no white space, no frames, no panel borders. The pictures will be used separately. No text, no lettering, no speech or thought bubbles, no marks or logos anywhere. Keep ears, snout and any important props within the inner 85% of each picture, large and readable.

Every picture features the SAME adorable red and white Pembroke Welsh corgi with upright ears, a slim white forehead blaze, short legs, smiling white muzzle, red cape with a single plain round gold clasp at the throat, no mask or other clothes. Have clear silhouettes and beautifully varied dynamic poses. Professionally printed vintage action comic style with expressive dark navy ink brush outlines, halftone shadows, warm golden light, vermilion and cool teal-blue accents. No people, no other animals. Keep his body dog-shaped, naturally on four short legs.

Top left: Striking low angle portrait. Milo stands on a brick rooftop at sunset facing right, red cape waving left, ears perked as he hears a tiny sound. Gold and orange burst of sunset over a dark indigo city skyline much like the cover. His face is large.
Top right: A joyous flying leap LEFT across the rooftops towards us, forepaws reaching out, red cape streaming to the right, dynamic perspective, teal-blue sky with little warm yellow clouds and comic speed lines.
Middle left: Milo skids to a stop at the open red front door of his own house in a cozy garden. His ears are tilted in surprise. Warm light spills outside from the doorway.
Middle right: Indoors, determined Milo in profile, nose to a patterned golden rug on the floor, looking into a dark gap under a teal sofa. A tiny yellow rubber duck with orange beak peeks out of the gap.
Bottom left: Playful close view from floor level beneath the sofa, a dog paw reaches forward and nudges the yellow rubber duck toy to safety. Milo's big curious eyes and black nose visible behind the paw.
Bottom right: A sweet comic hero portrait. Happy Milo sitting proudly on the rug with the freed yellow rubber duck toy nestled between his front paws, head tilted, tongue out, cape draped behind, warm golden sunburst like a happy ending.

## Pet movie example

These two fictional shots were made with the built-in ImageGen tool using `public/art/real-pet.webp` as reference, with this shared prompt and the two scenes below. The running portrait is the starting frame for the original running clip and the reference for Milo in the story movie.

Photorealistic pet photography for a fictional photo-movie example, vertical 4:5. Use the provided public fictional pet portrait for character reference only. Match exactly the same red and white Pembroke Welsh corgi Milo including slim white blaze, dark amber eyes, white chest, red bandana. New location and pose. No people, no other animals, no text, logos, labels, or watermarks, no frame.

### public/art/milo-run.webp

Bright outdoor editorial action photo in a summer garden, the corgi joyfully running through a trail in a field of little yellow buttercups and wild daisies towards us, slightly three-quarter angled, short front feet mid-hop, eyes tack sharp, a little motion in the background and the red bandana, grass at ground level. Low-angle action camera. Delightful, funny flying ears. Vivid sky blue above sunlit leafy green background. Keep dog's face at the center of the composition.

### public/art/milo-coast.webp

Golden hour lifestyle photograph beside the sea. The corgi sits on a sandy beach, in three-quarter profile with head turned over its shoulder back to camera, relaxed smiling face, ears up, glowing rim light on fur, bandana clearly visible. Foamy wave behind, small green headland and expansive sunset peach and pink sky. Beautiful analog film texture, shallow depth of field. The face is the main subject and close to image center.

### public/video/milo-story-{en,de,fr,pt-br,es}.mp4

*Milo’s slowest race* is the one-minute homepage and video maker example. Two ten-second [HappyWan](https://fal.ai/create/video?model=happy-wan) clips use the fictional `public/art/milo-run.webp` as the reference for Milo meeting a lost duckling in the meadow and reuniting it with its mother at the pond. The edit combines these 480p shots with the original 720p running footage and two animated trail maps. `public/art/milo-story.webp` is a frame from the meadow scene.

Each localized film is a fast-start 720 × 1280 H.264 MP4 at 24 fps with stereo AAC audio. The mix uses the original Playful and Gentle music, scene ambience and offline speech from [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) and [Thorsten](https://huggingface.co/Thorsten-Voice/Piper-Thorsten-CC0) for German. Fifteen captions are embedded in the picture. Keep the corresponding transcripts and sample paths in `lib/marketing/video-copy.ts` aligned with each export. Regenerate the five social cards with `node scripts/social-cards.mjs --video-only` after updating the poster.

### public/video/milo-30.mp4

Generated from `public/art/milo-run.webp` using the live MyPawStory endpoint, [fal Wan 2.2 Turbo](https://fal.ai/models/fal-ai/wan/v2.2-a14b/image-to-video/turbo/api), the playful run preset and 9:16 framing at 720p. Six successive renders use the last frame of each previous scene. This earlier homepage film and its poster `public/art/milo-movie.webp` remain available for existing links. The earlier five-second silent render, `public/video/milo.mp4`, remains a test fixture.

### public/music/

The accompanying playful instrumental and the alternate gentle instrumental are original synthesized compositions. `scripts/build-music.mjs` renders stereo AAC tracks with musical endings every 30 seconds and separate five-second previews. No third-party samples or music API are needed.

The pet runs playfully straight toward the camera with a smooth, rhythmic four-legged gait. Its paws push off and land on the ground, its ears bounce and fur ripples. The camera tracks backward at the pet’s eye level to keep the whole animal in frame as the scenery passes by. One continuous photorealistic shot with lifelike animal movement. Preserve the same pet’s face, markings, proportions, accessories, surroundings and lighting throughout.

## hero-book.webp

Use case: product-mockup. A landscape 3:2 overhead studio photograph for a premium personalized pet comic website. One real thick matte softcover comic book lying diagonally, slightly rotated counter-clockwise, fully visible with generous free margins, on a plain warm salmon-coral paper tabletop. Art printed on the cover is a charming original saturated hand-inked comic illustration of a copper corgi with a white stripe from forehead to muzzle, cream chest, tall ears, tiny red cape and indigo mask, facing camera with plucky expression above an American neighborhood. Bold ink and halftone dots, sunburst rays in butter yellow, warm rose, indigo and orange. Book positioned on the right half with centered print, natural shadow, texture and visible white paper edges, theatrical diagonal composition. The sole printed lettering on the comic cover, at the top, is 'THE PAWSOME HERO' in highly legible large dark navy comic display type. No other typography, no logos, no human hands, no watermark. High-end editorial product photography, warm daylight, tactile matte paper, refined restrained prop styling. The cover remains distinctly flat printed artwork on a physical book, while the coral background is real paper.

## real-pet.webp

Use case: photorealistic-natural. A portrait of Milo, an adorable real copper-red Pembroke Welsh corgi with a centered slim white stripe from forehead to muzzle, white muzzle and chest, large upright ears and dark brown eyes, relaxed happy panting expression. At home on a butter-cream fabric sofa in window light, wearing a small plain crimson red bandana. Front portrait, paws visible, eye-level camera, genuine pet owner photograph, editorial composition, soft apricot/cream background. Vertical 4:5 crop with the silhouette entirely in a centered safe area. Natural warm color, no words, no logos, no watermark.

## comic-pet.webp

Use case: illustration-story. Illustrated portrait of Milo, a copper-red Pembroke Welsh corgi with a slim centered white stripe running forehead to muzzle, white muzzle and chest, large upright ears and dark brown eyes, happy expression. Front pose on all four feet with paws visible, red superhero cape and subtle indigo mask with eyes showing. Thick navy line work, colored shapes and light vintage print grain, cinematic comic burst with butter yellow and coral, rich cobalt accents. Premium children's indie comic style, cheerful and plucky, no frightened expression. Vertical 4:5 crop with all of face and ears well inside center, no text or logos, no watermark.

## superhero.webp

Use case: illustration-story. Vertical 4:5 premium original pet comic cover art, no lettering. A plucky copper Pembroke Welsh corgi with white face stripe and tall ears, tiny red cape against a dark navy silhouette of neighborhood rooftops, standing on a rooftop parapet at sunset. Exciting original American four-color comic linework and expressive radial halftone, apricot yellow sky and deep coral, saturation balanced with ink. Beautiful graphic shapes and strong central composition. No words, no brands, no watermark.

## secret-life.webp

Use case: illustration-story. Vertical 4:5 premium original whimsical comic cover without lettering. An ink-black tuxedo cat with white paws uses a tiny flashlight and peers from a gap beside a crooked stack of cookbooks in a cozy lavender kitchen at midnight, one stolen croissant in foreground. Curiosity, mystery and mild humor, muted blueberry, lilac, butter colored light, sophisticated editorial cartoon art with hand-drawn grain, adventurous picture book styling. Readable central character, no text or watermark.

## classic.webp

Use case: illustration-story. Square demonstration tile of a classic colorful comic style. A jaunty reddish-brown dachshund with very long silky ears and teal scarf with feet on a skate board, speeding along a local park's path. Energetic graphic composition, confident black ink lines, printed halftones, warm coral and cornflower blue with pale cream. Sophisticated individual comic panel, full bleed, no text, no brands, no watermark.

## cinematic.webp

Use case: stylized-concept. Square demonstration tile of original cinematic 3D cartoon pet illustration. An adorable curious sandy Siamese cat with big blue eyes and brown markings standing in an amber sunbeam on a bookshelf, its paws beside an open book, dust motes. Detailed stylized fur, warm lamp lighting, strong depth of field, soft apricot, plum and cobalt colors. Premium family film quality with original character design. Full bleed, no visible letters, no logos, no watermark.

## watercolor.webp

Use case: illustration-story. Square demonstration tile of genuine watercolor storybook illustration. Small luminous white terrier puppy with a tan patch over one eye and floppy ears discovering a tiny butterfly in pale green grass and yellow daisies. Loose traditional watercolor washes pooled on warm paper with tiny drawn detail, soft sage, pale golden, petal pink. Sophisticated European children's book feel with white space and good legibility. No words, no frame, no logos or watermark.

### Public link previews

Run `node scripts/social-cards.mjs` in the same Chrome environment used for the browser tests. It reads the local fonts, illustrations and the existing Milo recording, with browser network access blocked. It reproduces the five localized video cards with the MyPawStory wordmark, renders the six 1200 × 630 share cards for other public pages and renders the publisher icon from the header’s paw. It does not use customer photos or generate new video. The sample poster and publication date stay unchanged.
