import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../src/App.tsx');
const boundary = read('../src/components/common/AppErrorBoundary.tsx');

assert.match(
  app,
  /export default function App\(\)[\s\S]*?<AppErrorBoundary>[\s\S]*?<ThemeProvider>[\s\S]*?<MainApp \/>[\s\S]*?<\/AppErrorBoundary>/,
  'The root error boundary wraps the complete application provider and page tree'
);
assert.match(boundary, /static getDerivedStateFromError/, 'Render errors switch the boundary into its recovery state');
assert.match(boundary, /componentDidCatch/, 'Render failures are logged with their component stack');
assert.match(boundary, /<main[\s\S]*?role="alert"/, 'The recovery UI is accessible and never renders a blank shell');
assert.match(boundary, /This page could not be displayed/, 'The recovery UI explains that the page failed to render');
assert.match(boundary, /check your booking status before submitting again/, 'Booking recovery tells customers to verify status before retrying');
assert.doesNotMatch(boundary, /booking details were not sent/, 'Recovery copy does not make an unsafe claim about booking submission');
assert.match(boundary, /window\.location\.reload\(\)/, 'The recovery action reloads the application');

console.log('Root error-boundary recovery contract checks passed.');
