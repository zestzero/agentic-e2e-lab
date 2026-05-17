export interface LocalSearchPageInput {
  searchTestId: string;
  resultTestId: string;
  query: string;
  resultText: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildLocalSearchPageHtml(input: LocalSearchPageInput): string {
  const query = escapeHtml(input.query);
  const resultText = escapeHtml(input.resultText);
  const searchTestId = escapeHtml(input.searchTestId);
  const resultTestId = escapeHtml(input.resultTestId);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Local Reddit-like Search</title>
  </head>
  <body>
    <main>
      <label for="search">Search Reddit</label>
      <input id="search" data-testid="${searchTestId}" value="${query}" />
      <article data-testid="${resultTestId}">
        <h1>${resultText}</h1>
      </article>
    </main>
  </body>
</html>`;
}
