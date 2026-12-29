function Pagination({
  currentPage,
  totalItems,
  perPage,
  onPageChange,
  onPerPageChange,
  perPageOptions = [10, 15, 20],
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const safePage = Math.min(currentPage, totalPages);

  if (totalItems === 0) return null;

  const start = (safePage - 1) * perPage + 1;
  const end = Math.min(safePage * perPage, totalItems);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="pagination-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '13px', color: '#64748b' }}>
          Showing <strong>{start}–{end}</strong> of <strong>{totalItems}</strong>
        </span>

        <select
          value={perPage}
          onChange={(e) => onPerPageChange(Number(e.target.value))}
          className="clay-input"
          style={{ width: 'auto', padding: '5px 10px', fontSize: '13px' }}
          aria-label="Rows per page"
        >
          {perPageOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt} / page
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage === 1}
          className="clay-btn clay-btn-secondary page-btn"
        >
          ← Prev
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`clay-btn page-btn ${
              page === safePage ? 'clay-btn-primary' : 'clay-btn-secondary'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage === totalPages}
          className="clay-btn clay-btn-secondary page-btn"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export default Pagination;
