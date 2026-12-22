// Suspense fallback for lazy-loaded routes/chunks. `fullScreen` is for the
// outermost boundary (before any layout has mounted — first visit, or
// switching between Public/Student/Instructor/Admin for the first time);
// the default (unset) sizing is for the nested Suspense inside each
// layout's content area, where the sidebar/topbar or header/footer stay
// mounted and only the page content shows this.
export default function PageLoader({ fullScreen = false }) {
  return (
    <div className={`page-loader${fullScreen ? ' page-loader--full' : ''}`} role="status" aria-live="polite">
      <span className="page-loader__mark">
        <img src="/brand/kaytech-icon-dark.svg" alt="" width="25" height="30" />
      </span>
      <span className="page-loader__label">Loading</span>
    </div>
  );
}
