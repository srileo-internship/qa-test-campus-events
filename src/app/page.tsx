export default function HomePage() {
  return (
    <main id="main" className="container">
      <h1>Your project starts here</h1>
      <p>
        This application is the starting point of your internship project. It builds, its tests pass
        and the pipeline is green, so every change you make from now on can be checked.
      </p>

      <h2>First steps</h2>
      <ol>
        <li>
          Run <code>npm run check:env</code> and commit the environment report it writes.
        </li>
        <li>Read the client brief in the internship portal.</li>
        <li>Replace this page with the first screen of your application.</li>
      </ol>

      <h2>Health check</h2>
      <p>
        The address <a href="/health">/health</a> reports that the application is running and which
        commit it was built from.
      </p>
    </main>
  );
}
