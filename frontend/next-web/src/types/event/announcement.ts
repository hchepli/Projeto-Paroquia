export interface Announcement {
  id: number;
  slug: string;
  title: string;
  category: string;
  image: string | null;
  publishedAt: string; // data ISO
}

export interface AnnouncementDetail extends Announcement {
  content: string;
}
