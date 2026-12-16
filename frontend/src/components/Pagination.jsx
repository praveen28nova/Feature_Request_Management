export default function Pagination({ pageData, onPageChange, size, onSizeChange }) {
  if (!pageData) return null;

  const currentPage = pageData.number ?? 0;
  const totalPages = pageData.totalPages ?? 0;
  const totalElements = pageData.totalElements ?? 0;
  const isFirst = pageData.first ?? currentPage <= 0;
  const isLast = pageData.last ?? currentPage >= totalPages - 1;

  return (
    <div className="pagination">
      <div className="pagination-meta muted small">
        {totalElements === 0
          ? '0 results'
          : `Showing page ${currentPage + 1} of ${Math.max(1, totalPages)} · ${totalElements} total`}
      </div>
      <div className="pagination-controls">
        {onSizeChange ? (
          <label className="size-select small muted">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={String(size || pageData.size || 20)}
              onChange={(e) => onSizeChange(Number(e.target.value))}
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
        ) : null}
        {totalPages > 1 ? (
          <div className="actions">
            <button
              type="button"
              className="btn btn-ghost btn-small"
              disabled={isFirst}
              onClick={() => onPageChange(currentPage - 1)}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              disabled={isLast}
              onClick={() => onPageChange(currentPage + 1)}
            >
              Next →
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
