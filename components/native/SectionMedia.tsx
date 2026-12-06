// Shared section media for the native pages: the photo credit table and the
// figure used beside section copy. Photos come from the asset plan
// (lib/site-config.json), each credited as its licence asks — the Pexels
// licence requires no attribution, so the newer photos credit the source page
// instead of a photographer name.
export type Photo = { path: string; alt?: string; role?: string; sectionId?: string | null };

export const CREDITS: Record<string, string> = {
  "/images/page-margin-marked-proof.png": "Photo: kaboompics via Pexels",
  "/images/how-it-works-paste.jpg": "Photo: SHVETS production via Pexels",
  "/images/limits-false-positive.jpg": "Photo: Tara Winstead via Pexels",
  "/images/privacy-device-at-night.jpg": "Photo: Abdelrahman Ahmed via Pexels",
  "/images/study-together-homework.jpg": "Photo via Pexels (pexels.com/photo/3769981)",
  "/images/desk-laptop-and-books.jpg": "Photo via Pexels (pexels.com/photo/4050315)",
  "/images/student-behind-book-stack.jpg": "Photo via Pexels (pexels.com/photo/261909)",
  "/images/graduation-caps-celebration.jpg": "Photo via Pexels (pexels.com/photo/267885)",
  "/images/library-shelves-books.jpg": "Photo via Pexels (pexels.com/photo/256541)",
  "/images/student-laptop-notes.jpg": "Photo via Pexels (pexels.com/photo/3769021)",
  "/images/remote-lesson-desk.jpg": "Photo via Pexels (pexels.com/photo/4145153)",
  "/images/overhead-study-desk.jpg": "Photo via Pexels (pexels.com/photo/4050320)",
  "/images/students-group-books.jpg": "Photo via Pexels (pexels.com/photo/6238120)",
  "/images/document-handover-pen.jpg": "Photo via Pexels (pexels.com/photo/3760067)",
};

export function Figure({ photo, className }: { photo?: Photo; className?: string }) {
  if (!photo) return null;
  return (
    <figure className={`section-media${className ? ` ${className}` : ""}`}>
      <img src={photo.path} alt={photo.alt ?? ""} loading="lazy" />
      {CREDITS[photo.path] ? <figcaption className="img-credit">{CREDITS[photo.path]}</figcaption> : null}
    </figure>
  );
}
