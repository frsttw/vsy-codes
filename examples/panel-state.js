class PanelState {
  constructor(items = []) {
    if (!Array.isArray(items)) throw new Error('Panel items must be an array.');
    this.items = structuredClone(items);
  }

  page(page = 1, perPage = 8) {
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(perPage) || perPage < 1) {
      throw new Error('Page and page size must be positive integers.');
    }

    const totalPages = Math.max(1, Math.ceil(this.items.length / perPage));
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * perPage;

    return {
      currentPage,
      totalPages,
      items: structuredClone(this.items.slice(start, start + perPage)),
      hasPrevious: currentPage > 1,
      hasNext: currentPage < totalPages,
    };
  }
}

module.exports = { PanelState };
