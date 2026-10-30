// Every path the app links to or redirects to, so a route is renamed here (with its file in
// src/app) and nowhere else. typedRoutes checks each one against the screens that exist; the
// `app-route-from-map` ast-grep rule rejects a path written as a string anywhere else.
//
// A page with a parameter gets its own entry (never extend a route by hand at the call site):
//   todo: (id: string) => `/todos/${id}` as const,
// Keep `as const`: typedRoutes only checks a literal path type.
export const routes = {
  home: () => '/' as const,
  login: () => '/login' as const,
  register: () => '/register' as const,
  forgotPassword: () => '/forgot-password' as const,
};
