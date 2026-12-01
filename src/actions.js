// Manifest `actions`: buttons of the Configuration screen.

import { msg } from './i18n.js';

export const ACTIONS = {
  // Lists the vehicles of the account: proves the token works.
  async test_connection(fleet) {
    const vehicles = await fleet.loadVehicles();
    const names = vehicles.map((vehicle) => vehicle.name).join(', ');
    return msg(
      `Connected: ${vehicles.length} vehicle(s) found (${names}).`,
      `Connecté : ${vehicles.length} véhicule(s) trouvé(s) (${names}).`,
      `Verbunden: ${vehicles.length} Fahrzeug(e) gefunden (${names}).`,
      `Conectado: ${vehicles.length} vehículo(s) encontrado(s) (${names}).`,
    );
  },
};
