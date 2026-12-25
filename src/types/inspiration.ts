import type { ID, ISODateString } from "./common";
import type { ReaderLocatorV2 } from "./library";

export type InspirationType = "plot" | "character" | "world" | "scene" | "line" | "trope" | "conflict" | "note";
export type InspirationStatus = "inbox" | "reviewing" | "usable" | "polished" | "used" | "archived";
export type InspirationVariantKind = "polish" | "expand" | "platform-style" | "conflict" | "humanize";

export interface InspirationSourceLocation {
  format?: "txt" | "md" | "epub";
  progressPercent?: number;
  excerpt?: string;
  href?: string;
  cfi?: string;
  scrollTop?: number;
  createdFrom?: "reader-selection" | "reader-note" | "manual";
}

export interface InspirationSourceSnapshot {
  bookId?: ID;
  bookTitle?: string;
  bookAuthor?: string;
  format?: "txt" | "md" | "epub";
  chapterTitle?: string;
  locationLabel?: string;
  progressPercent?: number;
  excerpt?: string;
  href?: string;
  cfi?: string;
  scrollTop?: number;
  createdFrom?: "reader-selection" | "reader-note" | "manual";
  /** 可跨阅读内核恢复的精确位置；旧位置字段继续保留。 */
  locator?: ReaderLocatorV2;
  /** Android 端同步透传的定位 JSON 字符串。 */
  locatorJson?: string;
  createdAt: ISODateString;
}

export interface InspirationVariant {
  id: ID;
  kind: InspirationVariantKind;
  content: string;
  prompt: string;
  model: string;
  createdAt: ISODateString;
}

export interface InspirationItem {
  id: ID;
  title: string;
  body: string;
  type: InspirationType;
  status: InspirationStatus;
  tags: string[];
  platformTags: string[];
  /** 灵感所属分类（与书籍分类共用同一套分类体系） */
  categoryIds?: string[];
  /** Android R5 透传字段：采用记录、摘录与合并目标。 */
  adoptions?: unknown[];
  excerpts?: unknown[];
  mergedInto?: string | null;
  source?: InspirationSourceSnapshot;
  sourceBookId?: ID;
  sourceLocation?: InspirationSourceLocation;
  variants: InspirationVariant[];
  revision: number;
  deviceId: ID;
  deletedAt?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CreateInspirationInput {
  title: string;
  body?: string;
  type?: InspirationType;
  status?: InspirationStatus;
  tags?: string[];
  platformTags?: string[];
  categoryIds?: string[];
  source?: Partial<InspirationSourceSnapshot>;
  sourceBookId?: ID;
  sourceLocation?: InspirationSourceLocation;
}

export type UpdateInspirationInput = Partial<
  Pick<InspirationItem, "title" | "body" | "type" | "status" | "tags" | "platformTags" | "categoryIds" | "source" | "sourceBookId" | "sourceLocation" | "variants">
>;

export interface AddInspirationVariantInput {
  kind: InspirationVariantKind;
  content: string;
  prompt: string;
  model: string;
}
