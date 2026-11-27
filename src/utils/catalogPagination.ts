export type CatalogPageSize = 5 | 10 | 25 | 50 | 100 | 'all';

export const CATALOG_PAGE_SIZE_OPTIONS: CatalogPageSize[] = [5, 10, 25, 50, 100, 'all'];
export const DEFAULT_CATALOG_PAGE_SIZE: CatalogPageSize = 10;

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: CatalogPageSize;
  startIndex: number;
  endIndex: number;
}

export function paginateCatalogItems<T>(
  allItems: T[],
  requestedPage: number,
  pageSize: CatalogPageSize
): PaginatedResult<T> {
  const totalItems = allItems.length;
  if (totalItems === 0) {
    return {
      items: [],
      totalItems: 0,
      currentPage: 1,
      totalPages: 1,
      pageSize,
      startIndex: 0,
      endIndex: 0,
    };
  }

  if (pageSize === 'all') {
    return {
      items: allItems,
      totalItems,
      currentPage: 1,
      totalPages: 1,
      pageSize,
      startIndex: 1,
      endIndex: totalItems,
    };
  }

  const numericSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / numericSize));
  const currentPage = Math.max(1, Math.min(totalPages, Math.floor(requestedPage) || 1));
  const sliceStart = (currentPage - 1) * numericSize;
  const sliceEnd = Math.min(totalItems, sliceStart + numericSize);

  return {
    items: allItems.slice(sliceStart, sliceEnd),
    totalItems,
    currentPage,
    totalPages,
    pageSize,
    startIndex: sliceStart + 1,
    endIndex: sliceEnd,
  };
}

/**
 * Generates compact pagination buttons with ellipsis markers (-1) for large catalogs.
 */
export function buildPageNumberList(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: number[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push(-1);
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push(-1);
  pages.push(totalPages);
  return pages;
}
