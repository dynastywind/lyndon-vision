import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/**
 * Build-time image optimisation. Originals live in src/assets/photos/ and are
 * referenced as '/photos/<file>'; only the resized WebP versions are shipped.
 */
const files = import.meta.glob<ImageMetadata>('../assets/photos/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

/** Returns undefined for anything that isn't in src/assets/photos/. */
export function findPhoto(path: string): ImageMetadata | undefined {
  return files[path.replace(/^\/photos\//, '../assets/photos/')];
}

/**
 * Reading width/height straight off the import makes Astro ship the full-size
 * original too. `clone` is the escape hatch getImage() itself uses.
 */
export function dimensions(photo: ImageMetadata): { width: number; height: number } {
  return (photo as ImageMetadata & { clone?: ImageMetadata }).clone ?? photo;
}

export function requirePhoto(path: string): ImageMetadata {
  const photo = findPhoto(path);
  if (!photo) throw new Error(`Photo not found in src/assets/photos/: ${path}`);
  return photo;
}

/** Resized WebP set; widths above the original's are dropped, never upscaled. */
export async function responsive(photo: ImageMetadata, widths: number[], quality = 80) {
  const { width, height } = dimensions(photo);
  const max = Math.min(width, Math.max(...widths));
  const usable = [...new Set([...widths.filter((w) => w < max), max])];
  const image = await getImage({ src: photo, width: max, widths: usable, format: 'webp', quality });
  return {
    src: image.src,
    srcset: image.srcSet.attribute,
    width: max,
    height: Math.round((max * height) / width),
  };
}
