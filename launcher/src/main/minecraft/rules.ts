import { Rule } from './types';

function currentOsName(): 'windows' | 'osx' | 'linux' {
  switch (process.platform) {
    case 'win32':
      return 'windows';
    case 'darwin':
      return 'osx';
    default:
      return 'linux';
  }
}

/**
 * Evaluates a Mojang-style `rules[]` array (used on libraries and on each
 * conditional jvm/game argument) against the current OS and an optional set
 * of "features" the launcher supports (e.g. is_demo_user, has_custom_resolution).
 * Defaults to allow when no rules are present, matching vanilla semantics.
 */
export function rulesAllow(rules: Rule[] | undefined, activeFeatures: Record<string, boolean> = {}): boolean {
  if (!rules || rules.length === 0) return true;

  let allowed = false;
  for (const rule of rules) {
    let matches = true;

    if (rule.os?.name && rule.os.name !== currentOsName()) matches = false;
    if (rule.features) {
      for (const [feature, expected] of Object.entries(rule.features)) {
        if (Boolean(activeFeatures[feature]) !== expected) matches = false;
      }
    }

    if (matches) allowed = rule.action === 'allow';
  }
  return allowed;
}
