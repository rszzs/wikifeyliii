export interface WikiInfoboxRow {
  label: string;
  value: string; // Supports inline [[wiki links]]
}

export interface WikiInfobox {
  title: string;
  subtitle?: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  headerBg?: string;
  rows: WikiInfoboxRow[];
}

export interface WikiSection {
  id: string;
  title: string;
  level: 2 | 3;
  paragraphs: string[]; // Supports [[link]], [[target|label]], '''bold''', ''italic'', [1] citations
  bullets?: string[];
}

export interface WikiReference {
  id: number;
  text: string;
  author?: string;
  publisher?: string;
  year?: string;
  url?: string;
}

export interface WikiRevision {
  id: string;
  timestamp: string;
  author: string;
  summary: string;
  minor: boolean;
  isNew?: boolean;
  sizeBytes: number;
  deltaBytes: number;
  contentSnapshot: string; // Flattened wikitext for diff comparisons
}

export interface WikiTalkReply {
  id: string;
  author: string;
  timestamp: string;
  body: string;
}

export interface WikiTalkTopic {
  id: string;
  title: string;
  author: string;
  timestamp: string;
  body: string;
  replies: WikiTalkReply[];
}

export interface WikiInterwiki {
  langCode: string;
  langName: string;
  articleTitle: string;
}

export interface WikiArticle {
  slug: string;
  title: string;
  shortDescription: string;
  featuredStatus?: 'featured' | 'good' | 'standard';
  leadParagraphs: string[];
  infobox?: WikiInfobox;
  sections: WikiSection[];
  seeAlso: string[];
  references: WikiReference[];
  categories: string[];
  portals: string[];
  keywords?: string[];
  interwiki: WikiInterwiki[];
  navboxTitle?: string;
  navboxLinks?: string[];
  lastModified: string;
  revisions: WikiRevision[];
  talkTopics: WikiTalkTopic[];
}

export interface WikiCategory {
  name: string;
  description: string;
  parentCategory?: string;
  subcategories: string[];
  portalName?: string;
}

export interface WikiPortal {
  name: string;
  subtitle: string;
  description: string;
  featuredArticleSlug: string;
  categories: string[];
  highlights: string[];
}

export interface RecentChangeEntry {
  id: string;
  articleSlug: string;
  articleTitle: string;
  namespace: 'مقالة' | 'نقاش';
  timestamp: string;
  author: string;
  summary: string;
  minor: boolean;
  isNew: boolean;
  deltaBytes: number;
  sizeBytes: number;
}

export interface WikiUserAccount {
  username: string;
  passwordHash: string;
  email?: string;
  joinedAt: string;
  signature: string;
  watchlist: string[];
}

export interface AppearanceSettings {
  textSize: 'small' | 'standard' | 'large';
  width: 'standard' | 'wide';
  colorMode: 'auto' | 'light' | 'dark';
}

export type ArticleTab = 'read' | 'talk' | 'edit' | 'source' | 'history';

export type WikiRoute =
  | { view: 'main' }
  | { view: 'article'; slug: string; tab?: ArticleTab; editSectionId?: string }
  | { view: 'category'; name: string }
  | { view: 'portal'; name: string }
  | { view: 'portals_index' }
  | { view: 'categories_index' }
  | { view: 'search'; query: string }
  | { view: 'login'; returnTo?: WikiRoute }
  | { view: 'register'; returnTo?: WikiRoute }
  | { view: 'recent_changes' }
  | { view: 'watchlist' }
  | { view: 'contributions'; username?: string }
  | { view: 'preferences' }
  | { view: 'create_article'; initialTitle?: string }
  | { view: 'help' };
