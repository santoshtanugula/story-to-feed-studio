/** Where the app is published. Link previews need absolute addresses. */
export const SITE_URL = "https://story-to-feed-studio.lovable.app";

export const SITE_NAME = "LinkedIn Post Studio";

/** The image shown when a link to the app is shared. Lives in `public/`. */
export const SOCIAL_IMAGE = {
  path: "/og.png",
  width: 1200,
  height: 630,
  alt: "LinkedIn Post Studio: your story, your voice, checked. A post in the feed preview.",
} as const;

/** Meta tags that give a shared link its picture on LinkedIn, WhatsApp, X and others. */
export function socialImageMeta() {
  const url = `${SITE_URL}${SOCIAL_IMAGE.path}`;
  return [
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:url", content: `${SITE_URL}/` },
    { property: "og:image", content: url },
    { property: "og:image:width", content: String(SOCIAL_IMAGE.width) },
    { property: "og:image:height", content: String(SOCIAL_IMAGE.height) },
    { property: "og:image:alt", content: SOCIAL_IMAGE.alt },
    { name: "twitter:image", content: url },
    { name: "twitter:image:alt", content: SOCIAL_IMAGE.alt },
  ];
}
