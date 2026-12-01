# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

### Added

- First version of the GM (myChevrolet / OnStar) integration: one device per vehicle (battery, range, charging, plug, odometer, tire pressures, lock and remote start), cloud only.
- Scene triggers `charging_changed` and `low_battery`, scene actions (refresh, lock, unlock, remote start, cancel remote start, flash lights) and the `vehicle_status` dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish; cover image.

### Changed

- `@gladysassistant/integration-sdk` checked: 0.16.1 is already the latest release.

### Removed

- The template demo devices, weather driver, scene trigger/action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-gm-mychevrolet-onstar/commits/main
