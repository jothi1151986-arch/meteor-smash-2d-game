import { getShipById } from '../data/ships.js';
import { getWeaponById } from '../data/weapons.js';

export const MAX_SHIP_UPGRADE_LEVEL = 5;
export const MAX_WEAPON_LEVEL = 5;

/**
 * Computes coin cost for the next ship stat upgrade level.
 * @param {number} currentLevel
 * @returns {number}
 */
export function getShipUpgradeCost(currentLevel) {
  return 100 + Math.max(0, Number(currentLevel) || 0) * 80;
}

/**
 * Computes coin and gem cost for upgrading a weapon from `currentLevel` to `currentLevel + 1`.
 * @param {number} currentLevel
 * @returns {{ coins: number, gems: number }}
 */
export function getWeaponUpgradeCost(currentLevel) {
  const lv = Math.max(1, Number(currentLevel) || 1);
  return {
    coins: 140 + (lv - 1) * 140,
    gems: lv >= 3 ? lv - 1 : 0
  };
}

/**
 * Unlocks or equips a ship for the given StorageSystem.
 */
export function unlockOrEquipShip(storage, shipId) {
  const state = storage.getState();
  const ship = getShipById(shipId);

  if (state.unlockedShips.includes(ship.id)) {
    state.selectedShipId = ship.id;
    storage.save();
    return { ok: true, action: 'equipped', ship };
  }

  if (state.currencies.coins < ship.costCoins || state.currencies.gems < ship.costGems) {
    return { ok: false, reason: 'insufficient_funds', ship };
  }

  state.currencies.coins -= ship.costCoins;
  state.currencies.gems -= ship.costGems;
  state.unlockedShips.push(ship.id);
  state.shipUpgrades[ship.id] = state.shipUpgrades[ship.id] || { hull: 0, speed: 0, shield: 0, power: 0 };
  state.selectedShipId = ship.id;
  storage.save();
  return { ok: true, action: 'unlocked', ship };
}

/**
 * Purchases one upgrade level for a ship stat ('hull' | 'speed' | 'shield' | 'power').
 */
export function upgradeShipStat(storage, shipId, statKey) {
  const state = storage.getState();
  if (!state.unlockedShips.includes(shipId)) {
    return { ok: false, reason: 'locked' };
  }
  const validStats = new Set(['hull', 'speed', 'shield', 'power']);
  if (!validStats.has(statKey)) {
    return { ok: false, reason: 'invalid_stat' };
  }

  const upg = state.shipUpgrades[shipId] || { hull: 0, speed: 0, shield: 0, power: 0 };
  const currentLevel = upg[statKey] || 0;
  if (currentLevel >= MAX_SHIP_UPGRADE_LEVEL) {
    return { ok: false, reason: 'max_level', level: currentLevel };
  }

  const cost = getShipUpgradeCost(currentLevel);
  if (state.currencies.coins < cost) {
    return { ok: false, reason: 'insufficient_funds', cost };
  }

  state.currencies.coins -= cost;
  upg[statKey] = currentLevel + 1;
  state.shipUpgrades[shipId] = upg;
  storage.save();
  return { ok: true, level: upg[statKey], cost };
}

/**
 * Unlocks or equips a weapon by ID.
 */
export function unlockOrEquipWeapon(storage, weaponId) {
  const state = storage.getState();
  const weapon = getWeaponById(weaponId);

  if (state.unlockedWeapons.includes(weapon.id)) {
    state.selectedWeaponId = weapon.id;
    storage.save();
    return { ok: true, action: 'equipped', weapon };
  }

  if (state.currencies.coins < weapon.costCoins || state.currencies.gems < weapon.costGems) {
    return { ok: false, reason: 'insufficient_funds', weapon };
  }

  state.currencies.coins -= weapon.costCoins;
  state.currencies.gems -= weapon.costGems;
  state.unlockedWeapons.push(weapon.id);
  state.weaponLevels[weapon.id] = state.weaponLevels[weapon.id] || 1;
  state.selectedWeaponId = weapon.id;
  storage.save();
  return { ok: true, action: 'unlocked', weapon };
}

/**
 * Upgrades an unlocked weapon's level (1..5).
 */
export function upgradeWeaponLevel(storage, weaponId) {
  const state = storage.getState();
  if (!state.unlockedWeapons.includes(weaponId)) {
    return { ok: false, reason: 'locked' };
  }

  const currentLevel = state.weaponLevels[weaponId] || 1;
  if (currentLevel >= MAX_WEAPON_LEVEL) {
    return { ok: false, reason: 'max_level', level: currentLevel };
  }

  const cost = getWeaponUpgradeCost(currentLevel);
  if (state.currencies.coins < cost.coins || state.currencies.gems < cost.gems) {
    return { ok: false, reason: 'insufficient_funds', cost };
  }

  state.currencies.coins -= cost.coins;
  state.currencies.gems -= cost.gems;
  state.weaponLevels[weaponId] = currentLevel + 1;
  storage.save();
  return { ok: true, level: state.weaponLevels[weaponId], cost };
}
