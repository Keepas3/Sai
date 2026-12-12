export interface Project {
  title: string;
  description?: string;
  category?: string;
  slug: string;
  image: string;
  photos: number;
  link?: string;
  /** First line or two of the project's write-up. */
  excerpt?: string;
}
