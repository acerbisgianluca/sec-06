# Nostr LUD16 Finder

![GitHub deployments](https://img.shields.io/github/deployments/acerbisgianluca/sec-06/github-pages)
![GitHub License](https://img.shields.io/github/license/acerbisgianluca/sec-06)

Simple static page that subscribes to Nostr kind-0 events from chosen relays, extracts the `lud16` field from each event's content JSON, if available, and displays each address. The app stops after finding 21 unique addresses.

## See it in action

Open [GH Pages](https://acerbisgianluca.github.io/sec-06/) or click on the latest deployment on the right side of this page.

## Notes

- Two default relays are preloaded: `wss://relay.nostr.net`, `wss://relay.primal.net`.
- Add/remove relays in the sidebar; the list persists via `localStorage`.
- The app stops automatically after 21 unique `lud16` addresses.
