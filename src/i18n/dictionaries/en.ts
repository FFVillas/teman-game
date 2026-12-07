/**
 * English copy, and **the shape every other language must match**.
 *
 * `Dictionary` is derived from this object, so `id.ts` is checked against it
 * at compile time: a missing key, a misspelled key or an interpolation that
 * takes the wrong arguments is a build error, not a half-English screen that
 * nobody notices until a participant sees it. That is the whole reason this
 * is a plain typed object rather than a `t("some.key")` lookup — a key typed
 * as a string can be wrong; a property cannot.
 *
 * Rules for adding copy here:
 *
 * - **Group by where it appears**, not by what it says.
 * - **Every value is a string.** `satisfies StringTree` below enforces it, and
 *   it is not a style rule: the root layout hands this object to a Client
 *   Component, and a function cannot cross that boundary — React fails the
 *   render with "Functions cannot be passed directly to Client Components".
 *   That is why interpolation uses `{placeholders}` and `format()` from
 *   `../format`, not `(name) => \`Hi ${name}\``.
 * - **Interpolate with a placeholder**, never by pasting strings together:
 *   word order differs between languages, and a sentence built with `+` can
 *   only ever come out in English order. A placeholder moves with the
 *   sentence; `+` cannot.
 * - **Proper nouns stay out.** Game names, rank names, role names and the
 *   personality tags are the games' own words and are the same in every
 *   language; they live in `src/data` and in the database.
 */

type StringTree = { [key: string]: string | StringTree };

export const en = {
  common: {
    save: "Save",
    cancel: "Cancel",
    back: "Back",
    close: "Close",
    tryAgain: "Try again",
    loading: "Loading…",
    search: "Search",
    language: "Language",
  },

  nav: {
    logIn: "Log in",
    signUp: "Sign up",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    notifications: "Notifications",
    notificationsUnread: "Notifications, {count} unread",
    messages: "Messages",
    messagesUnread: "Messages, {count} unread",
    lobby: "Lobby",
    yourLobby: "Your lobby: {name}",
  },

  userMenu: {
    myProfile: "My profile",
    social: "Social",
    settings: "Settings",
    support: "Support",
    adminConsole: "Admin console",
    terms: "Terms and Services",
    privacy: "Privacy Policy",
    installApp: "Install app",
    logOut: "Logout",
  },

  auth: {
    email: "Email",
    emailPlaceholder: "you@example.com",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    username: "Username",
    usernamePlaceholder: "eg. Yonziii",
    showPassword: "Show password",
    hidePassword: "Hide password",
    orLogIn: "or log in with email",
    orSignUp: "or sign up with email",

    login: {
      title: "Log in account",
      subtitle: "Enter your details to get back to your teams.",
      submit: "Log in",
      submitting: "Logging in…",
      keepLoggedIn: "Keep me logged in",
      forgotPassword: "Forgot password?",
      noAccount: "Don't have an account?",
      wrongCredentials: "Wrong email or password.",
      missingEmail: "Enter your email address.",
      missingPassword: "Enter your password.",
    },

    signup: {
      title: "Sign up account",
      subtitle: "Enter your details to create your account.",
      submit: "Create account",
      submitting: "Creating account…",
      passwordLabel: "Create a password",
      haveAccount: "Already have an account?",
      usernameTaken: "That username is already taken.",
      failed: "Couldn't create that account. Try again.",
      acceptTerms: "Accept the terms to continue.",
      passwordTooShort: "Use at least {min} characters.",
    },

    forgot: {
      title: "Forgot your password?",
      subtitle: "Enter your email and we'll send you a link to choose a new one.",
      emailHint: "Enter the email address you signed up with.",
      submit: "Send reset link",
      submitting: "Sending…",
      linkOnce: "the link works once.",
      backToLogin: "Back to log in",
      remembered: "Remembered it?",
      tooManyRequests: "Too many requests. Wait a minute, then try again.",
    },

    reset: {
      title: "Choose a new password",
      subtitle: "Pick something you don't use anywhere else.",
      checking: "Checking your link…",
      newPassword: "New password",
      repeat: "Repeat it",
      submit: "Save new password",
      submitting: "Saving…",
      changed: "Password changed",
      loggedInNow: "You're logged in with it now.",
      expired: "This link has expired or was already used. Ask for a new one.",
      sendNewLink: "Send a new link",
      mismatch: "The two don't match.",
    },

    oauth: {
      redirecting: "Redirecting…",
      unavailable: "{provider} sign-in isn't available yet. Use your email for now.",
      incompleteLink: "That sign-in link was incomplete. Try again.",
      couldNotFinish: "Couldn't finish signing you in. Try again.",
    },

    panel: {
      loginHeading: "Your squad is waiting",
      loginDescription: "Pick up right where you left off.",
      openLobbiesTitle: "Open lobbies",
      openLobbiesCaption: "Filtered to your rank",
      reputationTitle: "Your reputation",
      reputationCaption: "Rated by teammates",
      invitesTitle: "Pending invites",
      invitesCaption: "Answer in one tap",

      signupHeading: "Get started with us",
      signupDescription: "Three quick steps and you're in a lobby.",
      createAccountTitle: "Create your account",
      createAccountCaption: "About a minute",
      addGamesTitle: "Add your games and rank",
      addGamesCaption: "Sets your matches",
      joinTeamTitle: "Join your first team",
      joinTeamCaption: "Browse open lobbies",
    },
  },

  footer: {
    tagline:
      "Find teammates who play the way you do, and see how they behave before you join them.",
    games: "Games",
    company: "Company",
    socials: "Socials",
    aboutUs: "About Us",
    tournaments: "Tournaments",
    community: "Community",
    support: "Support",
    privacyPolicy: "Privacy Policy",
    termsOfService: "Terms of Service",
    cookiePolicy: "Cookie Policy",
    rights: "© {year} TemanGame. All rights reserved.",
    // Riot's required wording for products using its properties
    // (developer.riotgames.com/policies/general). Keep the meaning exact in
    // every language; this is a legal notice, not marketing copy.
    riotDisclaimer:
      "TemanGame isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.",
    independenceDisclaimer:
      "TemanGame is an independent student project and is also not affiliated with Valve, Moonton, Krafton or Garena. Their game names and artwork belong to their respective owners.",
  },

  language: {
    label: "Language",
    pick: "Choose a language",
    description: "Changes the language of the whole app on this device.",
  },
} satisfies StringTree;

export type Dictionary = typeof en;
