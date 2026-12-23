export default {
  appName: "My App",
  baseUrl: process.env.BASE_URL ?? "http://localhost:5173",
  apiUrl: process.env.API_URL ?? "http://localhost:5000",
  apiProbePath: "/api/health",
  sessionProbePath: "/api/auth/me",
  titleContains: "My App",
  browserChannel: undefined,
  viewports: {
    "1280x720": { width: 1280, height: 720 },
    "1440x900": { width: 1440, height: 900 },
  },
  login: {
    path: "/login",
    emailLabel: "Email",
    passwordLabel: "Password",
    submitName: "Sign in",
  },
  accounts: {
    admin: { email: "e2e.admin@example.com", password: process.env.E2E_ADMIN_PASSWORD },
    user: { email: "e2e.user@example.com", password: process.env.E2E_USER_PASSWORD },
  },
  accessDeniedText: null,
  db: null,
  featuresDocsDir: "../docs/verification/features",
  features: [
    {
      id: "login",
      route: "/login",
      anonymous: true,
      landmark: { role: "button", name: "Sign in" },
    },
    {
      id: "home",
      route: "/",
      access: { admin: "page", user: "page" },
      landmark: { role: "heading", name: "Home" },
    },
  ],
}
