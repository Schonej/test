// File: src/app/dashboard/admin/settings/page.tsx
'use client';

import React, { useState, ChangeEvent } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import { Switch } from '@/components/ui/switch';
import Button from '@/components/ui/Button';
import { Textarea } from '@/components/ui/textarea';

const defaultSettings = {
  defaultBracketType: 'single-elimination',
  thresholdWarning: 180,
  enableLivestream: false,
  enforcePiracySoft: true,
  notificationFinalRankings:
    'Final rankings are complete for {{wrestlerName}} group, head to the Awards table.',
  notificationWeighIn: 'Weigh-in complete for {{wrestlerName}}.',
  coppaEnabled: true,
  displayTrademark: true,
  platformColor: '#1E3A8A',
};

type Settings = typeof defaultSettings;

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  const handleSave = () => {
    // TODO: integrate with your settings API
    console.log('Saving settings:', settings);
  };

  const onBracketTypeChange = (e: ChangeEvent<HTMLSelectElement>) =>
    setSettings({ ...settings, defaultBracketType: e.target.value });

  const onThresholdChange = (e: ChangeEvent<HTMLInputElement>) =>
    setSettings({ ...settings, thresholdWarning: Number(e.target.value) });

  const onNotificationFinalChange = (e: ChangeEvent<HTMLTextAreaElement>) =>
    setSettings({ ...settings, notificationFinalRankings: e.target.value });

  const onNotificationWeighInChange = (e: ChangeEvent<HTMLTextAreaElement>) =>
    setSettings({ ...settings, notificationWeighIn: e.target.value });

  const onColorChange = (e: ChangeEvent<HTMLInputElement>) =>
    setSettings({ ...settings, platformColor: e.target.value });

  return (
    <PageWrapper>
      <SectionHeader
        title="Platform Settings"
        subtitle="Configure global defaults and feature toggles for Smart Wrestler."
      />

      <div className="space-y-6">
        {/* Platform Defaults */}
        <Card>
          <div className="p-4">
            <h3 className="text-lg font-semibold">Platform Defaults</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm mb-1">Default Bracket Type</label>
                <select
                  className="border rounded p-2 w-full"
                  value={settings.defaultBracketType}
                  onChange={onBracketTypeChange}
                >
                  <option value="single-elimination">Single Elimination</option>
                  <option value="double-elimination">Double Elimination</option>
                  <option value="round-robin">Round Robin</option>
                </select>
              </div>

              <div>
                <label className="block text-sm mb-1">Wrestler Cap Warning Threshold</label>
                <input
                  type="number"
                  className="border rounded p-2 w-full"
                  value={settings.thresholdWarning}
                  onChange={onThresholdChange}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Feature Toggles */}
        <Card>
          <div className="p-4">
            <h3 className="text-lg font-semibold">Feature Toggles</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span>Enable Livestream Integration</span>
                <Switch
                  checked={settings.enableLivestream}
                  onCheckedChange={(checked: boolean) =>
                    setSettings({ ...settings, enableLivestream: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <span>Soft Piracy Enforcement</span>
                <Switch
                  checked={settings.enforcePiracySoft}
                  onCheckedChange={(checked: boolean) =>
                    setSettings({ ...settings, enforcePiracySoft: checked })
                  }
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Notification Templates */}
        <Card>
          <div className="p-4">
            <h3 className="text-lg font-semibold">Notification Templates</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm mb-1">Final Rankings Complete</label>
                <Textarea
                  className="w-full"
                  value={settings.notificationFinalRankings}
                  onChange={onNotificationFinalChange}
                />
              </div>

              <div>
                <label className="block text-sm mb-1">Weigh-In Complete</label>
                <Textarea
                  className="w-full"
                  value={settings.notificationWeighIn}
                  onChange={onNotificationWeighInChange}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Legal & Policy */}
        <Card>
          <div className="p-4">
            <h3 className="text-lg font-semibold">Legal & Policy</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span>Enable COPPA Age-Gating</span>
                <Switch
                  checked={settings.coppaEnabled}
                  onCheckedChange={(checked: boolean) =>
                    setSettings({ ...settings, coppaEnabled: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <span>Display ™ Symbol</span>
                <Switch
                  checked={settings.displayTrademark}
                  onCheckedChange={(checked: boolean) =>
                    setSettings({ ...settings, displayTrademark: checked })
                  }
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Branding */}
        <Card>
          <div className="p-4">
            <h3 className="text-lg font-semibold">Branding</h3>
            <div className="mt-4">
              <label className="block text-sm mb-1">Primary Platform Color</label>
              <input
                type="color"
                className="h-10 w-20 border-0 p-0"
                value={settings.platformColor}
                onChange={onColorChange}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <Button onClick={handleSave}>Save Settings</Button>
      </div>
    </PageWrapper>
  );
}
