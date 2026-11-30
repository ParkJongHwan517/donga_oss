/**
 * Feature Flag 평가.
 *
 * 우선순위
 * 1. 환경 변수 override (FIT_FLAG_<이름>=on|off)
 * 2. enabled가 false면 꺼짐 (전체 kill switch)
 * 3. targetUsers에 포함된 사용자는 켜짐
 * 4. rollout(0~100%) 비율만큼 사용자 해시 버킷으로 켜짐
 */
import { bucketOf } from "./hash.js";

const ON_VALUES = new Set(["on", "true", "1", "yes"]);
const OFF_VALUES = new Set(["off", "false", "0", "no"]);
const ENV_PREFIX = "FIT_FLAG_";

/**
 * 환경 변수에서 플래그 override를 읽는다.
 * FIT_FLAG_SHOP_BUTTON=off → { shop_button: false }
 * @param {Record<string, string | undefined>} env
 * @returns {Record<string, boolean>}
 */
export function parseEnvOverrides(env = {}) {
  const overrides = {};
  for (const [key, raw] of Object.entries(env)) {
    if (!key.startsWith(ENV_PREFIX) || raw === undefined) {
      continue;
    }
    const value = String(raw).trim().toLowerCase();
    const name = key.slice(ENV_PREFIX.length).toLowerCase();
    if (ON_VALUES.has(value)) {
      overrides[name] = true;
    } else if (OFF_VALUES.has(value)) {
      overrides[name] = false;
    }
  }
  return overrides;
}

/**
 * 플래그 하나가 이 사용자에게 켜져 있는지 판단한다.
 * @param {string} name
 * @param {{ flags: Record<string, {enabled?: boolean, rollout?: number, targetUsers?: string[]}> }} config
 * @param {string} userId
 * @param {Record<string, boolean>} [overrides]
 * @returns {boolean}
 */
export function isEnabled(name, config, userId, overrides = {}) {
  if (Object.hasOwn(overrides, name)) {
    return overrides[name];
  }
  const flag = config.flags?.[name];
  if (!flag || flag.enabled === false) {
    return false;
  }
  if (flag.targetUsers?.includes(userId)) {
    return true;
  }
  const rollout = flag.rollout ?? 100;
  return bucketOf(`${name}:${userId}`) < rollout;
}

/**
 * 설정에 있는 모든 플래그를 평가한다.
 * @returns {Record<string, boolean>}
 */
export function evaluateFlags(config, userId, overrides = {}) {
  const result = {};
  for (const name of Object.keys(config.flags ?? {})) {
    result[name] = isEnabled(name, config, userId, overrides);
  }
  return result;
}
