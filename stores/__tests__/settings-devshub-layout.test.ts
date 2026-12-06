import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore, migrateSettings, adminPolicyPatch } from '../settings-store';

describe('DevsHub supported interface', () => {
  beforeEach(() => {
    useSettingsStore.getState().disableSync();
    useSettingsStore.getState().resetToDefaults();
  });
  it('starts with the Gmail-style shell and cannot select the retired shell', () => {
    expect(useSettingsStore.getState().interfaceLayout).toBe('mountain-view');
    useSettingsStore.getState().updateSetting('interfaceLayout', 'default');
    expect(useSettingsStore.getState().interfaceLayout).toBe('mountain-view');
  });
  it('migrates saved devices without losing preferences', () => {
    expect(migrateSettings({ interfaceLayout: 'default', signature: 'Keep me' }, 17))
      .toMatchObject({ interfaceLayout: 'mountain-view', signature: 'Keep me' });
  });
  it('does not restore the retired shell from imports or device sync', () => {
    expect(useSettingsStore.getState().importSettings(JSON.stringify({ interfaceLayout: 'default' }))).toBe(true);
    expect(useSettingsStore.getState().interfaceLayout).toBe('mountain-view');
  });
  it('upgrades old organisation policies even for explicit old preferences', () => {
    expect(adminPolicyPatch({ interfaceLayout: 'default', explicitSettings: ['interfaceLayout'] }, {
      defaults: { interfaceLayout: 'default' },
      restrictions: { interfaceLayout: { locked: true, value: 'default' } },
    })).toMatchObject({ interfaceLayout: 'mountain-view' });
  });
});
