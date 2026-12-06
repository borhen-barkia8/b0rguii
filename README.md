b0rguii: The Discipline Overlord

A habit tracker where you answer to an AI. Pick a task, bet credits, set a timer, then prove you did it with a photo. b0rguii, a smug AI overlord powered by Gemini, judges your evidence and mocks you either way.

Every challenge comes with a random gesture you must perform in the photo (hold a pen between your teeth, balance a fruit on your shoulder, touch a leaf), so you can't just reuse an old picture.

How it works
Pick a directive. There are 9 tasks: Study, Sport, Socialize, Dishes, Reading, Healthy Eating, Hydrate, Wake Up and Outdoors.
Bet and set a timer. Wager 10 to 100 credits and choose a limit from 5 to 120 minutes.
Lock it in. The countdown starts, and you see the success criteria and your mandatory gesture.
Submit a photo. Gemini checks it against the criteria and the gesture, and rejects photos taken before the challenge started, stock images and photos of screens.
Get judged. If you pass you win your bet back and your streak grows. If you fail or run out of time, you lose the bet and your streak resets to zero.
Economy
Event	Effect
First login	Start with 100 credits
Daily login	+10 credits
48 hours inactive	-20 credits
Challenge passed	+bet, streak +1
Challenge failed or expired	-bet, streak reset
Watch an ad	+5 credits (+10 with Marketing Maximizer)

The shop sells three upgrades: Overload Red (red UI theme), Streak Stasis and Marketing Maximizer.

The look

The interface is built around the Eye, b0rguii's face. It follows your cursor and its eyelid shows its mood: asleep on login, watching during a challenge, narrowed while it analyses your photo, bored when you pass, wide and red when you fail. The palette is a cell-block charcoal with bone text, a bone iris and blood red reserved for danger, the verification gesture and the HUD. Handjet gives b0rguii's headings a dot-matrix voice; VT323 carries anything the machine would print, down to the HUD.

Tech stack
React 19, TypeScript, Vite
Tailwind CSS v4
Zustand (state, persisted in localStorage under b0rguii-storage)
Motion for animation, lucide-react for icons
Google Gemini (@google/genai) for photo verification
Run locally

Prerequisites: Node.js 18 or newer.

bash
npm install
cp .env.example .env.local

Open .env.local and set your key:

GEMINI_API_KEY="your-gemini-api-key"

Then start the dev server:

bash
npm run dev

The app runs at http://localhost:3000.

Script	What it does
npm run dev	Start the dev server on port 3000
npm run build	Production build into dist/
npm run preview	Preview the production build
npm run lint	Type-check with tsc --noEmit
No API key?

The app still runs. Without GEMINI_API_KEY, verification falls back to a mock that randomly passes about 70% of submissions after a 2-second delay. This is for trying out the interface only.

Project structure
src/
  App.tsx                    UI: login, tutorial, dashboard, modals, the Eye
  index.css                  Theme tokens, grain/vignette, viewfinder styles
  store.ts                   Zustand store: credits, streaks, challenges, shop
  verification.ts            Per-task criteria and random gestures
  services/geminiService.ts  Builds the prompt and calls Gemini

To add a task, add it to the TaskType union in store.ts and give it an entry in verification.ts.

Known limitations
Do not deploy publicly with a real key yet. vite.config.ts inlines GEMINI_API_KEY into the browser bundle, so anyone can extract it from a deployed build. A small server proxy is the planned fix.
Everything lives in the browser. Credits and streaks are stored in localStorage and can be edited, the leaderboard is static demo data, and "Challenge logic" is a joke, not a real appeal.
A failed API call counts as a failed task. A network error or quota limit currently costs you your bet.
Photo checks are done by an AI model and are not foolproof.
Privacy

Photos are sent to the Gemini API for verification and are not stored by the app. Game state stays in your browser.

Author

Built by Borhen Barkia.