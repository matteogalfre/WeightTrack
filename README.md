<div align="center">
  <img src="assets/images/icon.png" width="140" height="140" alt="WeightTrack icon">
  <h1>WeightTrack for Android</h1>
  <p>Track your weight, body measurements and cycle. Everything stays on your phone.</p>
  <p>No account, no ads, no permissions: just your numbers and clear charts.</p>

  <img alt="License" src="https://img.shields.io/github/license/matteogalfre/WeightTrack?color=7c83f2&style=flat-square">
  <img alt="Last commit" src="https://img.shields.io/github/last-commit/matteogalfre/WeightTrack?color=7c83f2&style=flat-square">
  <img alt="Android" src="https://img.shields.io/badge/platform-Android%207+-7c83f2?style=flat-square">
</div>

Most weight apps want an account, sell a subscription or send your body data to a server. WeightTrack keeps it simple: you log, it draws the curve, and nothing leaves the phone.

## Download

[<img src="https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png" alt="Get it on Obtainium" height="60">](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/matteogalfre/WeightTrack)
[<img src="https://raw.githubusercontent.com/Kunzisoft/Github-badge/main/get-it-on-github.png" alt="Get it on GitHub" height="60">](https://github.com/matteogalfre/WeightTrack/releases/latest)

Obtainium keeps the app up to date straight from this repository's releases. Android 7.0 or newer. In English and French: the app follows your phone's language, or the language you pick for WeightTrack in Android settings.

## Features

- [x] Several profiles on one phone
- [x] Weigh-ins, with the change since last time
- [x] Body measurements
- [x] Cycle tracking: phases, and how they affect your weight
- [x] Charts with variation, minimum and maximum
- [x] Tap any entry to edit its value or date, or delete it
- [x] Goal progress, trends over 7 days, 30 days and 3 months, and BMI
- [x] Export your data and restore a backup
- [x] Light and dark theme, following your phone

## Privacy

- No account, and nothing is sent anywhere: your data stays on the phone.
- The app asks for no Android permission at all.
- Backups are plain files you export and keep wherever you want.

## Run it from source

```bash
npm install
npx expo start      # Android, iOS or web
```

## Feedback and contributions

***All contributions are very welcome!*** Bug reports and feature requests go [here](https://github.com/matteogalfre/WeightTrack/issues), the forms tell you what to include. Developers: fork the project and open a pull request.

## Translation

WeightTrack speaks English and French. Want your language? All the text goes through `tr()` in [`constants/i18n.ts`](constants/i18n.ts): open an issue and we'll set it up together.

## License

WeightTrack is licensed under the [GNU General Public License v3](LICENSE): you can use, study, change and share it, as long as your version stays open too.
