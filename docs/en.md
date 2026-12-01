# GM (myChevrolet / OnStar)

Chevrolet Bolt, Equinox EV and other GM vehicles: battery, range, charging, doors and remote start, through the GM cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **GM (myChevrolet / OnStar)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Access token**: the bearer token of your GM (myChevrolet / OnStar) account. The integration does not log in to GM for you, and the token expires: paste a new one when the status shows the connection is refused.
- **OnStar PIN**: needed to lock, unlock and remote start. Leave it empty for read-only use.
- **Refresh interval**: how often each vehicle is read (60 s minimum, 300 s by default).

Click **Test the connection**: the vehicles of your account are listed. Then use the **Discovery** tab to add them. The integration is cloud only and works wherever GM OnStar is available.

## Usage

Each vehicle is one device: battery level, electric range, charging, plugged in, odometer, the four tire pressures, plus two switches: **Doors locked** and **Remote start (climate)**.

## Scenes and dashboards

- **Triggers**: _Charging started or stopped_ (filter by vehicle and change) and _Battery low_ (fired once when the battery drops to 20% or less).
- **Actions**: refresh a vehicle, lock the doors, unlock the doors, remote start, cancel remote start, flash the lights. Each returns `success`; _refresh_ also returns `battery_level`.
- **Widget** _Vehicle status_: battery, range and odometer, charging, plug and lock status, with Refresh / Lock / Unlock buttons. Pick the vehicle in the widget settings (the first one by default).

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-gm-mychevrolet-onstar/issues).
