// -----------------------------------------------------------------------------
// Dashboard widget `vehicle_status`: battery, range, odometer (live tiles),
// charge / plug status and the main commands.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, featureExternalId } from './devices/vehicle.js';
import { msg } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const VEHICLE_STATUS_WIDGET = 'vehicle_status';

// Keys of the button actions of the content.
const BUTTON = { REFRESH: 'refresh', LOCK: 'lock_doors', UNLOCK: 'unlock_doors' };

const YES = msg('Yes', 'Oui', 'Ja', 'Sí');
const NO = msg('No', 'Non', 'Nein', 'No');

const statusItem = (label, flag) => ({
  label,
  value: flag === null || flag === undefined ? '-' : flag ? YES : NO,
  color: flag ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
});

// The vehicle of the widget instance: the chosen one, else the first.
function pickVin(fleet, settings) {
  return (settings?.vehicle && fleet.vinOf(settings.vehicle)) || fleet.vehicles()[0]?.vin;
}

export const WIDGETS = {
  [VEHICLE_STATUS_WIDGET]: {
    async get(gladys, { fleet, settings }) {
      logger.debug('onWidgetGet <- vehicle_status');
      const vin = fleet.isConfigured() ? pickVin(fleet, settings) : undefined;
      if (!vin) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: msg(
                'No vehicle yet: set the GM access token in the integration configuration.',
                "Aucun véhicule : renseignez le jeton d'accès GM dans la configuration de l'intégration.",
                'Noch kein Fahrzeug: GM-Zugriffstoken in der Konfiguration der Integration eintragen.',
                'Aún no hay vehículo: indique el token de acceso de GM en la configuración de la integración.',
              ),
            },
          ],
        };
      }
      const snapshot = fleet.snapshot(vin);
      const tile = (key, label, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: featureExternalId(gladys, vin, key),
      });
      return {
        // Computed rows follow the last refresh: index.js nudges the widget.
        ttl_seconds: 300,
        components: [
          tile(FEATURE.BATTERY_LEVEL, msg('Battery', 'Batterie', 'Akku', 'Batería'), 'battery'),
          tile(FEATURE.RANGE, msg('Range', 'Autonomie', 'Reichweite', 'Autonomía'), 'navigation'),
          tile(
            FEATURE.ODOMETER,
            msg('Odometer', 'Kilométrage', 'Kilometer', 'Cuentakm.'),
            'compass',
          ),
          {
            type: 'status',
            items: [
              statusItem(msg('Charging', 'En charge', 'Lädt', 'Cargando'), snapshot?.charging),
              statusItem(
                msg('Plugged in', 'Branchée', 'Angesteckt', 'Enchufado'),
                snapshot?.plugged,
              ),
              statusItem(
                msg('Doors locked', 'Portes verrouillées', 'Türen verriegelt', 'Puertas cerradas'),
                fleet.isLocked(vin),
              ),
            ],
          },
          {
            type: 'button',
            label: msg('Refresh', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: BUTTON.REFRESH, params: { vin } },
          },
          {
            type: 'button',
            label: msg('Lock', 'Verrouiller', 'Verriegeln', 'Cerrar'),
            icon: 'lock',
            style: 'primary',
            action: { key: BUTTON.LOCK, params: { vin } },
          },
          {
            type: 'button',
            label: msg('Unlock', 'Déverrouiller', 'Entriegeln', 'Abrir'),
            icon: 'unlock',
            style: 'danger',
            action: { key: BUTTON.UNLOCK, params: { vin } },
          },
        ],
      };
    },

    // `params` are declared in the content and sent back as-is.
    async action(gladys, { fleet, actionKey, params }) {
      logger.info(`onWidgetAction <- vehicle_status.${actionKey}`);
      if (actionKey === BUTTON.REFRESH) {
        await fleet.refresh(params.vin);
        return msg('Refreshed.', 'Rafraîchi.', 'Aktualisiert.', 'Actualizado.');
      }
      if (actionKey === BUTTON.LOCK || actionKey === BUTTON.UNLOCK) {
        await fleet.run(params.vin, actionKey);
        return msg('Command sent.', 'Commande envoyée.', 'Befehl gesendet.', 'Comando enviado.');
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
