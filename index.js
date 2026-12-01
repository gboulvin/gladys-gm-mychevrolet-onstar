// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration GM (myChevrolet / OnStar).
// SDK wiring only: handlers are registered BEFORE connect(); the work lives in
// src/fleet.js (vehicles, commands, triggers), src/scenes.js and src/widgets.js.
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createPoller } from './src/devices/index.js';
import { createFleet } from './src/fleet.js';
import { ACTIONS } from './src/actions.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { msg } from './src/i18n.js';

const gladys = new GladysIntegration();
const fleet = createFleet(gladys);
const pollDevice = createPoller();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// (Re)load the vehicles of the account and publish them. Idempotent upsert.
async function syncVehicles() {
  if (!fleet.configure(config)) {
    await gladys.setConnectionStatus(
      false,
      msg(
        'Set the GM access token in the configuration.',
        "Renseignez le jeton d'accès GM dans la configuration.",
        'GM-Zugriffstoken in der Konfiguration eintragen.',
        'Indique el token de acceso de GM en la configuración.',
      ),
    );
    return;
  }
  await fleet.loadVehicles();
  await gladys.publishDiscoveredDevices(fleet.buildDevices());
  await gladys.setConnectionStatus(true);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the vehicles');
  fleet.configure(config);
  await fleet.loadVehicles();
  await gladys.publishDiscoveredDevices(fleet.buildDevices());
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  const vin = fleet.vinOf(device.external_id);
  if (!vin) {
    throw new Error(`Unknown vehicle ${device.external_id}`);
  }
  await fleet.setValue(vin, feature, value);
});

gladys.onPoll(async (device) => {
  if (await pollDevice(fleet, device, config)) {
    refreshWidgets(gladys);
  }
});

for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, () => {
    fleet.configure(config);
    return handler(fleet);
  });
}

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(fleet, { fields }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, fleet }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, fleet }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await syncVehicles();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await syncVehicles();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(
        false,
        msg(
          'Could not reach GM: check the access token and the logs.',
          "Impossible de joindre GM : vérifiez le jeton d'accès et les logs.",
          'GM nicht erreichbar: Zugriffstoken und Logs prüfen.',
          'No se pudo contactar con GM: revise el token de acceso y los registros.',
        ),
      )
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the GM (myChevrolet / OnStar) integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
