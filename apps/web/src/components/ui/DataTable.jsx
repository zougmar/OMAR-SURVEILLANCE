function cellValue(column, row) {
  return column.render ? column.render(row) : row[column.key];
}

function ignoreInteractive(event) {
  return event.target.closest('button, a, input, select, textarea, label');
}

export function DataTable({ columns, rows, rowKey, onRow }) {
  function openRow(row) {
    return (event) => {
      if (ignoreInteractive(event)) return;
      onRow(row);
    };
  }

  return (
    <>
      <div className="divide-y divide-slate-100 md:hidden">
        {rows.map((row) => (
          <article
            key={rowKey(row)}
            className={`space-y-3 p-4 ${onRow ? 'cursor-pointer active:bg-slate-50' : ''}`}
            onClick={onRow ? openRow(row) : undefined}
          >
            {columns.map((column) => (
              <div key={column.key}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{column.header}</p>
                <div className="mt-1 min-w-0 break-words text-sm text-ink">{cellValue(column, row)}</div>
              </div>
            ))}
          </article>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full border-collapse text-sm">
          <thead className="bg-slate-50 text-start text-xs uppercase tracking-wide text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-4 py-3 text-start font-semibold">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={`border-t border-slate-100 ${onRow ? 'cursor-pointer hover:bg-slate-50' : ''}`}
                onClick={onRow ? openRow(row) : undefined}
              >
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3 align-middle text-ink">
                    {cellValue(column, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
