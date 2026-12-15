# Final QA list

- **Intermittent WebKit error:** "The provided value is non-finite" appeared in two tests in one Phase 1 run and has not returned. Cause unknown. Tests log a stack trace if it does.
- **Real devices:** test on an iPhone, an iPad, an Android phone and desktop Safari.
- **Replace temporary content:** photos in `public/media` (sources in `CREDITS.md`), copy, services and projects in `src/lib/content/site.ts`.
- **Contact details:** fill in `contact` in `src/lib/content/site.ts`. The links and the email button then switch on.
- **Before launch:** remove the noindex setting in `src/app/layout.tsx` and the sample-project labels.
- **Film player:** add captions if the final showreel contains speech.
