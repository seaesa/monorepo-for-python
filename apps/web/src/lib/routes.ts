// Every path the app links to or redirects to, so a route is renamed here (with its folder in
// src/app) and nowhere else. typedRoutes checks each one against the pages that exist; the
// `app-route-from-map` ast-grep rule rejects a path written as a string anywhere else.
//
// A page with a parameter gets its own entry (never extend a route by hand at the call site):
//   task: (id: string) => `/tasks/${id}` as const,
// A link that carries list filters builds its query with that page's nuqs parsers:
//   createSerializer(PARSERS)(routes.tasks(), { status: 'DONE' })
// Keep `as const`: typedRoutes only checks a literal path type.
export const routes = {
  home: () => '/' as const,
  login: () => '/login' as const,
  register: () => '/register' as const,
  forgotPassword: () => '/forgot-password' as const,
  overview: () => '/overview' as const,
  tasks: () => '/tasks' as const,
};
