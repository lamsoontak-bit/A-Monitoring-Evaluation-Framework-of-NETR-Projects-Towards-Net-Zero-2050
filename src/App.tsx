// Placeholder shell. Layout, banner component and views arrive in T12 and T14–T16.
export function App() {
  return (
    <>
      <p role="note" className="prototype-banner">
        Illustrative capstone prototype. Not official NETR data.
      </p>
      <main>
        <h1>NETR policy outcomes dashboard</h1>
        <p>Project scaffold. Views are added in later build tickets.</p>
      </main>
      <footer className="app-footer">
        <p>
          All records are synthetic demonstration data. Build <code>{__COMMIT_SHA__}</code>
        </p>
      </footer>
    </>
  );
}
