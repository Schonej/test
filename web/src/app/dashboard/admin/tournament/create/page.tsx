'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import Card from '@/components/ui/Card';
import { createTournament } from '@/lib/api/tournament/tournaments';
import type { Tournament } from '@/types/Tournament';

type StatusValue = 'DRAFT' | 'PUBLISHED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
const STATUS_OPTIONS: StatusValue[] = [
  'DRAFT',
  'PUBLISHED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

// datetime-local -> ISO (undefined if blank/invalid to keep payload lean)
const toISO = (local: string) => {
  if (!local) return undefined;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

export default function CreateTournamentPage() {
  const router = useRouter();

  // Basics
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [country, setCountry] = useState('USA');
  const [venue, setVenue] = useState('');

  // Dates
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');

  // Logistics & pricing
  const [entryFee, setEntryFee] = useState<string>('');
  const [numMats, setNumMats] = useState<string>('');
  const [maxParticipants, setMaxParticipants] = useState<string>('');

  // Status / flags
  const [status, setStatus] = useState<StatusValue>('DRAFT');
  const [isTest, setIsTest] = useState(false);

  // Weigh-In Configuration
  const [weighInMode, setWeighInMode] = useState<'ONSITE' | 'HOME' | 'HYBRID'>('ONSITE');
  const [weighInUnit, setWeighInUnit] = useState<'LBS' | 'KG'>('LBS');
  const [weighInStartAt, setWeighInStartAt] = useState(''); // datetime-local
  const [weighInEndAt, setWeighInEndAt] = useState('');     // datetime-local
  const [weighInVarianceLbs, setWeighInVarianceLbs] = useState<string>('1');
  const [weighInRequireAttestation, setWeighInRequireAttestation] = useState(false);
  const [weighInRequirePhoto, setWeighInRequirePhoto] = useState(false);
  const [weighInLocation, setWeighInLocation] = useState('');
  const [weighInNotes, setWeighInNotes] = useState('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formValid = useMemo(() => {
    if (!name.trim()) return false;
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) return false;

    if (entryFee && isNaN(Number(entryFee))) return false;
    if (numMats && (isNaN(Number(numMats)) || Number(numMats) < 1)) return false;
    if (maxParticipants && (isNaN(Number(maxParticipants)) || Number(maxParticipants) < 1)) return false;

    return true;
  }, [name, startDate, endDate, entryFee, numMats, maxParticipants]);

  const handleSubmit = async () => {
    if (!formValid) {
      setErrorMessage('Please check your inputs. Ensure required fields are filled and dates/numbers are valid.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const payload: Partial<Tournament> & {
        // explicit add so TS doesn't complain if Tournament type lags behind schema
        weigh_in_mode?: 'ONSITE' | 'HOME' | 'HYBRID';
        weigh_in_unit?: 'LBS' | 'KG';
        weigh_in_start_at?: string;
        weigh_in_end_at?: string;
        weigh_in_variance_lbs?: number;
        weigh_in_require_attestation?: boolean;
        weigh_in_require_photo?: boolean;
        weigh_in_location?: string;
        weigh_in_notes?: string;
      } = {
        // existing fields
        name: name.trim(),
        city: city.trim() || undefined,
        state: stateCode.trim() || undefined,
        country: country.trim() || undefined,
        location_venue: venue.trim() || undefined,

        date: startDate || undefined,
        end_date: endDate || undefined,
        registration_deadline: registrationDeadline || undefined,

        entry_fee: entryFee ? Number(entryFee) : undefined,
        num_mats: numMats ? Number(numMats) : undefined,
        max_participants: maxParticipants ? Number(maxParticipants) : undefined,

        status: status as unknown as Tournament['status'],
        is_test: isTest,

        // new weigh-in config
        weigh_in_mode: weighInMode,
        weigh_in_unit: weighInUnit,
        weigh_in_start_at: toISO(weighInStartAt),
        weigh_in_end_at: toISO(weighInEndAt),
        weigh_in_variance_lbs:
          weighInVarianceLbs.trim() === '' ? undefined : Number(weighInVarianceLbs),
        weigh_in_require_attestation: weighInRequireAttestation,
        weigh_in_require_photo: weighInRequirePhoto,
        weigh_in_location: weighInLocation.trim() || undefined,
        weigh_in_notes: weighInNotes.trim() || undefined,
      };

      const created = await createTournament(payload);
      router.push(`/dashboard/admin/tournament/${created.id}`);
    } catch (err) {
      console.error('Error creating tournament:', err);
      setErrorMessage('Failed to create tournament. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const weighInEndBeforeStart =
    weighInStartAt && weighInEndAt && new Date(weighInEndAt) < new Date(weighInStartAt);
  const homeOrHybrid = weighInMode === 'HOME' || weighInMode === 'HYBRID';
  const missingHomeSafeguards = homeOrHybrid && (!weighInRequireAttestation || !weighInRequirePhoto);

  return (
    <PageWrapper>
      {/* TWEAK 1: header text */}
      <SectionHeader title="New Tournament Creation" />

      {/* Basics, Location, Dates, Logistics, Status */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Identity */}
          <TextInput
            label="Tournament Name *"
            value={name}
            onChange={setName}
            placeholder="e.g. Winter Classic"
            required
          />
          {/* TWEAK 3: label wording */}
          <TextInput
            label="Tournament Location (optional)"
            value={venue}
            onChange={setVenue}
            placeholder="e.g. Sportsplex Main Arena"
          />

          {/* Location */}
          <TextInput label="City" value={city} onChange={setCity} placeholder="e.g. Memphis" />
          <div className="grid grid-cols-2 gap-4">
            <TextInput label="State" value={stateCode} onChange={setStateCode} placeholder="e.g. TN" />
            <TextInput label="Country" value={country} onChange={setCountry} placeholder="e.g. USA" />
          </div>

          {/* Dates */}
          <TextInput label="Start Date" type="date" value={startDate} onChange={setStartDate} />
          <TextInput label="End Date" type="date" value={endDate} onChange={setEndDate} />
          <TextInput
            label="Registration Deadline"
            type="date"
            value={registrationDeadline}
            onChange={setRegistrationDeadline}
          />

          {/* Logistics & Pricing */}
          <TextInput label="Entry Fee (USD)" type="number" value={entryFee} onChange={setEntryFee} placeholder="e.g. 35" />
          <TextInput label="Number of Mats" type="number" value={numMats} onChange={setNumMats} placeholder="e.g. 6" />
          <TextInput
            label="Max Participants"
            type="number"
            value={maxParticipants}
            onChange={setMaxParticipants}
            placeholder="e.g. 200"
          />

          {/* Status & Flags */}
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusValue)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 mt-6">
            <input
              id="isTest"
              type="checkbox"
              className="h-4 w-4"
              checked={isTest}
              onChange={(e) => setIsTest(e.target.checked)}
            />
            <label htmlFor="isTest" className="text-sm">
              Mark as test event
            </label>
          </div>
        </div>

        {errorMessage && <p className="text-red-600 text-sm mt-3">{errorMessage}</p>}

        {/* TWEAK 2: CTA copy + right alignment */}
        <div className="mt-6 flex justify-end">
          <ActionButton
            label={loading ? 'Creating…' : 'Save and Create Tournament'}
            onClick={handleSubmit}
            primary
            disabled={loading || !formValid}
          />
        </div>
      </Card>

      {/* Weigh-In Configuration */}
      <Card title="Weigh-In Configuration">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Mode */}
          <div>
            <label className="block text-sm font-medium mb-1">Weigh-In Mode</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={weighInMode}
              onChange={(e) => setWeighInMode(e.target.value as 'ONSITE' | 'HOME' | 'HYBRID')}
            >
              <option value="ONSITE">On-Site</option>
              <option value="HOME">Home</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </div>

          {/* Unit */}
          <div>
            <label className="block text-sm font-medium mb-1">Unit</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={weighInUnit}
              onChange={(e) => setWeighInUnit(e.target.value as 'LBS' | 'KG')}
            >
              <option value="LBS">LBS</option>
              <option value="KG">KG</option>
            </select>
          </div>

          {/* Window */}
          <TextInput
            label="Weigh-In Start (date & time)"
            type="datetime-local"
            value={weighInStartAt}
            onChange={setWeighInStartAt}
          />
          <TextInput
            label="Weigh-In End (date & time)"
            type="datetime-local"
            value={weighInEndAt}
            onChange={setWeighInEndAt}
          />

          {/* Variance */}
          <TextInput
            label="Allowed Variance (lbs)"
            type="number"
            step="0.1"
            value={weighInVarianceLbs}
            onChange={setWeighInVarianceLbs}
            placeholder="e.g. 1.0"
          />

          {/* Requirements */}
          <div className="flex items-center gap-3">
            <input
              id="attest"
              type="checkbox"
              className="h-4 w-4"
              checked={weighInRequireAttestation}
              onChange={(e) => setWeighInRequireAttestation(e.target.checked)}
            />
            <label htmlFor="attest" className="text-sm">Require Parent Attestation</label>
          </div>

          <div className="flex items-center gap-3">
            <input
              id="photo"
              type="checkbox"
              className="h-4 w-4"
              checked={weighInRequirePhoto}
              onChange={(e) => setWeighInRequirePhoto(e.target.checked)}
            />
            <label htmlFor="photo" className="text-sm">Require Photo</label>
          </div>

          {/* Location (wide) */}
          <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
            <TextInput
              label="Weigh-In Location (optional)"
              value={weighInLocation}
              onChange={setWeighInLocation}
              placeholder="e.g. Aux Gym, Team Hotel, etc."
            />
          </div>

          {/* Notes (full width) */}
          <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
            <label className="block text-sm mb-1">Notes (optional)</label>
            <textarea
              rows={3}
              className="w-full rounded border px-3 py-2"
              value={weighInNotes}
              onChange={(e) => setWeighInNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Soft, non-blocking hints */}
        {weighInEndBeforeStart && (
          <p className="mt-2 text-sm text-yellow-500">Heads up: End time is before start time.</p>
        )}
        {homeOrHybrid && missingHomeSafeguards && (
          <p className="mt-2 text-sm text-yellow-500">
            Tip: For HOME/HYBRID, consider enabling both attestation and photo.
          </p>
        )}
      </Card>
    </PageWrapper>
  );
}
