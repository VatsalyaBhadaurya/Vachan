# VACHAN वचन

**Nearest is not the same as ready.** VACHAN is an AI voice agent that phones hospitals, asks what they can treat right now, and trusts each answer a little less every minute. In an emergency it recommends the hospital where treatment is expected to start soonest, and a person always confirms.

### [Open the live demo: vachan.nextgenrl.com](https://vachan.nextgenrl.com)

[![The home page: a phone is ringing, with a pointer that says Emergency call, pick up](docs/screenshots/hero.webp)](https://vachan.nextgenrl.com)

> **This is a simulated demo.** The district, the eight hospitals, their histories and every call are invented. Any match with a real name is a coincidence. No hospital is called. VACHAN does not diagnose or suggest treatment, and must not be used in a real emergency.

## What you can do

### Answer the call

You run a hospital's duty desk and VACHAN rings you. Tap the green button and talk in Hindi, English or a mix. The microphone opens by itself after each question, or you can type. VACHAN writes down only what you said: "I think so" is saved as **unknown**, never as yes or no, and nothing is saved until you confirm the read-back.

![A live call: answers appear in a record beside the phone, each with the operator's own words](docs/screenshots/call.webp)

### Choose a hospital

Two hospitals said yes to blood, one of them eight hours ago. Pick one, then drag the slider to see when the nearer hospital stops being the right choice.

![Two hospital cards comparing expected minutes to treatment](docs/screenshots/choice.webp)

### Run an emergency

VACHAN ranks all eight hospitals by expected time to treatment, rings the top three again and explains its choice. The route appears only after a person confirms.

![Ranked hospitals beside a map, with the confirmed route drawn](docs/screenshots/emergency.webp)

### Watch trust fade

Each ring on the map holds six answers. They thin and turn grey as they age, and VACHAN queues a new call when one gets too old. Run the clock at 60x to see it happen.

![The live map of a fictional district, with one hospital's answers and their confidence](docs/screenshots/map.webp)

### On a phone

![Three phone screens: the incoming call, the answer button, and the evidence section](docs/screenshots/mobile.webp)

## Main features

| Feature | What it does |
| --- | --- |
| Live AI call | A hands-free conversation that handles unsure, busy and on-call answers |
| Honest records | Every yes or no needs the operator's own words behind it. Yes, no and unknown stay separate |
| Fading trust | Each resource loses confidence at its own speed |
| Explained ranking | Travel time plus the risk of being sent on, in plain words |
| Human confirmation | The system suggests and a person decides |
| Works without AI | Scripted calls, the map and the ranking all run without a model key |
| Accessible | Text for all speech, keyboard control, reduced motion, and never colour alone |

A one-minute guided demo is built in. A strip at the end of every screen shows which of the six parts you have tried and offers the next one. The phone rings out loud from your first tap, because browsers block sound before that.

## How it fits together

```mermaid
flowchart LR
  V["Visitor's browser"] -->|"site"| P[GitHub Pages]
  V -->|"/api/call"| W[Cloudflare Worker]
  W -->|"text of the call"| G[Gemini]
  W -->|"checked record"| V
```

The map, ranking and fading trust run in the browser. The Worker holds the API key, validates each reply and applies the "unknown" rule.

## Setup

Needs Node 22 or later.

```bash
npm install
npm run dev     # app and the /api/call function, on http://localhost:5173
npm test
npm run build
```

Everything except Live AI works without a key.

## Environment variables

Copy `.env.example` to `.env.local`, or set them as Worker secrets for the live site (see Deploy).

| Name | Needed for | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | Live AI with Gemini | Create one in Google AI Studio. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.8-flash`. The model must support thinking levels. |
| `ANTHROPIC_API_KEY` | Live AI with Claude | Used only when no Gemini key is set. |
| `ANTHROPIC_MODEL` | Optional | Defaults to `claude-opus-5-6`. The model must support structured outputs and the `effort` setting. |

Set one key, not both. Only the server function reads it. Never prefix it with `VITE_`.

On Gemini's free tier, Google may use what visitors type to improve its products, and people may review it. Google also requires the paid tier for users in the EEA, Switzerland or the UK. For a public link, use a project with billing on.

## Deploy: GitHub Pages and Cloudflare

GitHub Pages serves the site. GitHub Pages cannot run code or keep a key secret, so a small Cloudflare Worker answers `vachan.nextgenrl.com/api/*`. Both share one address.

**Site.** Every push to `main` runs the tests and publishes through `.github/workflows/pages.yml`. In Cloudflare, `nextgenrl.com` > DNS needs one record:

| Type | Name | Target | Proxy |
| --- | --- | --- | --- |
| CNAME | `vachan` | `vatsalyabhadaurya.github.io` | Proxied (orange cloud) |

The Worker runs only when the record is proxied.

**Live AI.** Once, from this folder:

```bash
npx wrangler@4 login
npm run deploy:api
npx wrangler@4 secret put GEMINI_API_KEY
```

Run `npm run deploy:api` again after changing `api/`, `shared/` or `worker/`. The settings are in `wrangler.jsonc`. Until the Worker is live, the phone plays the scripted call.

## How the ranking works

```
reliability     = (correct + 4) / (checked + 5)
confidence      = reliability * 0.5 ^ (age / halfLife)
pReady          = 0.5 + (observed - 0.5) * confidence     observed: yes = 1, no = 0
pAll            = product of pReady over the needed resources
expectedMinutes = travelMinutes + (1 - pAll) * 60
```

An unknown answer, or a resource nobody asked about, has confidence 0 and pReady 0.5. The lowest expectedMinutes ranks first.

## Assumptions

All of them are illustrative, to be measured in a pilot. They live in `src/engine/config.ts`.

- Half-lives in minutes: ICU bed 60, ventilator 120, blood 240, anaesthetist 240, surgeon 240, oxygen 720.
- A failed transfer costs 60 minutes.
- A call is queued below 0.6 confidence, with at least 30 minutes between routine calls to one hospital. An emergency overrides the wait.
- Resources are independent of each other.
- Travel time is straight-line distance on the fictional map.

## Evidence

The figures and the quotation on the home page come from published sources, linked beside each one and listed in `src/data/evidence.ts`. They describe the problem, not VACHAN. There are no testimonials and no impact figures, because VACHAN has not been used in a hospital.

Photos on the site are openly licensed and credited beside each one, and in `src/data/photos.ts`. Two of them appear in the screenshots above: [an ambulance in Kolkata](https://commons.wikimedia.org/wiki/File:Kolkata_62_(24594187873).jpg) by juggadery (CC BY 2.0), and [a mother and baby in Odisha](https://commons.wikimedia.org/wiki/File:Changing_lives_Ante_and_post_natal_care_for_mums_and_babies_in_Orissa_(6835364123).jpg) by DFID (CC BY-SA 2.0). The people shown have no link to VACHAN or to the studies.

## Limits

- Someone on call counts as a yes. The arrival time is shown but not added to the expected minutes.
- Blood group is recorded but not matched to a patient.
- The resource list for each emergency is an example and needs clinician review.
- Hindi speech depends on the device. Text is always shown, and a call plays as text when no Hindi voice is installed.
- Speech input works only in some browsers, which may send audio to their own speech service.
- The rate limit (15 turns a minute and 120 an hour per visitor) is held in memory by each server instance. It slows abuse but is not a hard cap, so set a spend limit with the model provider too.

## Live AI safeguards

- The server validates the model's JSON, retries once, then shows an error.
- A yes or no without the operator's own words, or resting on a hedge such as "I think so" or "shayad", is stored as unknown.
- A record reaches the map only after the operator confirms the read-back.
- Each call is capped at 20 operator turns. What visitors type is sent to the model provider, and this app does not log it.

## Code map

```
src/engine/   confidence engine and explanation (pure functions)
src/data/     fictional hospitals, emergencies and scripts
src/state/    reducer, clock and call timers
src/screens/  home, calls, map, emergency and how it works
shared/       Live AI prompt, schema, turn logic and rate limit
api/call.ts   the Live AI handler
worker/       Cloudflare Worker that serves it
tests/        unit tests, including the required A versus B case
```

## Company, licence and privacy

**Nextgen Research Lab and Infrastructure Development Private Limited**

- CIN: U62099UP2022PTC162905
- Phone: +91 70421 83366
- Email: vatsalya@nextgenrl.com
- Website: https://nextgenrl.com

You may use VACHAN only with a visible citation, and nobody else may claim it as their own. See [LICENSE](LICENSE) and [CITATION.cff](CITATION.cff). The privacy policy is in [PRIVACY.md](PRIVACY.md).
