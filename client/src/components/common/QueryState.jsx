export default function QueryState({ query, children }) {
  if (query.isPending)
    return (
      <p role="status" className="text-secondary p-3">
        Loading…
      </p>
    );
  if (query.isError)
    return (
      <div
        role="alert"
        className="alert alert-danger d-flex justify-content-between align-items-center gap-2"
      >
        {query.error.message}
        <button className="btn btn-outline-danger btn-sm" onClick={() => query.refetch()}>
          Retry
        </button>
      </div>
    );
  return children(query.data);
}
