import { httpStatus } from "@solidjs/web";
import { Meta, Title } from "@solidjs/meta";

export default function NotFound() {
  httpStatus(404);
  return (
    <main class="min-h-screen bg-cream-50 dark:bg-forest-900 flex items-center justify-center p-6">
      <Title>Page not found — Byte Forge</Title>
      <Meta name="robots" content="noindex, nofollow" />
      <div class="max-w-md text-center">
        <p class="text-sm font-semibold text-forest-600 dark:text-cream-200">404</p>
        <h1 class="text-3xl font-bold text-forest-800 dark:text-cream-50 my-4">Page not found</h1>
        <p class="text-gray-600 dark:text-gray-300">The page you requested may have moved or no longer exists.</p>
        <div class="mt-6 flex flex-wrap justify-center gap-4">
          <a href="/" class="text-forest-600 dark:text-cream-200 hover:underline">Home</a>
          <a href="/help" class="text-forest-600 dark:text-cream-200 hover:underline">Help Center</a>
        </div>
      </div>
    </main>
  );
}
