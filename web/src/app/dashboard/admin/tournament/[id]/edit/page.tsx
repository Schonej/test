'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { Tournament } from '@/types/Tournament';
import { getTournamentByIdPublic, updateTournament } from '@/lib/api/tournament/tournaments';
import { TournamentStatus } from '@/constants/enums';

// ---- types & constants ----
const STATUS_OPTIONS: TournamentStatus[] = [
  TournamentStatus.DRAFT,
  TournamentStatus.UPCOMING,
  TournamentStatus.ONGOING,
  TournamentStatus.COMPLETED,
  TournamentStatus.CANCELED,
];

type WeighInMode = 'ONSITE' | 'HOME' | 'HYBRID';
type WeighInUnit = 'LBS' | 'KG';

type WeighInPatch = {
  weigh_in_mode?: WeighInMode;
  weigh_in_unit?: WeighInUnit;
  weigh_in_start_at?: string;
  weigh_in_end_at?: string;
  weigh_in_variance_lbs?: number;
  weigh_in_require_attestation?: boolean;
  weigh_in_require_photo?: boolean;
  // allow null per Tournament interface
  weigh_in_location?: string | null | undefined;
  weigh_in_notes?: string | null | undefined;
};

// ---- helpers ----
const toLocalDate = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  // YYYY-MM-DD (local)
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toLocalDateTime = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const toISODateTime = (local: string) => {
  if (!local) return undefined;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

export default function EditTournamentPage() {
  const params = useParams<{ id: string }>();
  const tournamentId = Number(params.id);
  const router = useRouter();

  // loading/error/tournament
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Basics
  const [name, setName] = useState('');
  const [venue, setVenue] = useState(''); // maps to location_venue
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [country, setCountry] = useState('USA');

  // Dates
  const [startDate, setStartDate] = useState(''); // YYYY-MM-DD
  const [endDate, setEndDate] = useState('');     // YYYY-MM-DD
  const [registrationDeadline, setRegistrationDeadline] = useState(''); // YYYY-MM-DD

  // Logistics & pricing
  const [entryFee, setEntryFee] = useState('');          // string, will Number() on save
  const [numMats, setNumMats] = useState('');            // string
  const [maxParticipants, setMaxParticipants] = useState(''); // string

  // Status / flags
  const [status, setStatus] = useState<TournamentStatus>(TournamentStatus.DRAFT);
  const [isTest, setIsTest] = useState(false);

  // Weigh-In Configuration
  const [weighInMode, setWeighInMode] = useState<WeighInMode>('ONSITE');
  const [weighInUnit, setWeighInUnit] = useState<WeighInUnit>('LBS');
  const [weighInStartAt, setWeighInStartAt] = useState(''); // datetime-local
  const [weighInEndAt, setWeighInEndAt] = useState('');     // datetime-local
  const [weighInVarianceLbs, setWeighInVarianceLbs] = useState(''); // decimal string
  const [weighInRequireAttestation, setWeighInRequireAttestation] = useState(false);
  const [weighInRequirePhoto, setWeighInRequirePhoto] = useState(false);
  const [weighInLocation, setWeighInLocation] = useState('');
  const [weighInNotes, setWeighInNotes] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!tournamentId) return;
      setLoading(true);
      setError(null);
      try {
        const t = await getTournamentByIdPublic(tournamentId);
        if (!mounted) return;

        // Basics
        setName(t?.name ?? '');
        setVenue(t?.location_venue ?? '');
        setCity(t?.city ?? '');
        setStateCode(t?.state ?? '');
        setCountry(t?.country ?? 'USA');

        // Dates
        setStartDate(toLocalDate(t?.date ?? null));
        setEndDate(toLocalDate(t?.end_date ?? null));
        setRegistrationDeadline(toLocalDate(t?.registration_deadline ?? null));

        // Logistics & pricing
        setEntryFee(
          typeof t?.entry_fee === 'number' ? String(t.entry_fee) : (t?.entry_fee as unknown as string) || ''
        );
        setNumMats(
          typeof t?.num_mats === 'number' ? String(t.num_mats) : (t?.num_mats as unknown as string) || ''
        );
        setMaxParticipants(
          typeof t?.max_participants === 'number' ? String(t.max_participants) : (t?.max_participants as unknown as string) || ''
        );

        // Status / flags
        setStatus((t?.status as TournamentStatus) ?? 'DRAFT');
        setIsTest(!!t?.is_test);

        // Weigh-In
        setWeighInMode((t?.weigh_in_mode as WeighInMode) ?? 'ONSITE');
        setWeighInUnit((t?.weigh_in_unit as WeighInUnit) ?? 'LBS');
        setWeighInStartAt(toLocalDateTime(t?.weigh_in_start_at));
        setWeighInEndAt(toLocalDateTime(t?.weigh_in_end_at));
        setWeighInVarianceLbs(
          typeof t?.weigh_in_variance_lbs === 'number' ? String(t.weigh_in_variance_lbs) : ''
        );
        setWeighInRequireAttestation(!!t?.weigh_in_require_attestation);
        setWeighInRequirePhoto(!!t?.weigh_in_require_photo);
        setWeighInLocation(t?.weigh_in_location ?? '');
        setWeighInNotes(t?.weigh_in_notes ?? '');
      } catch (e) {
        console.error('Error fetching tournament:', e);
        setError('Failed to load tournament.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [tournamentId]);

  // validation mirrors Create page
  const formValid = useMemo(() => {
    if (!name.trim()) return false;
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) return false;

    if (entryFee && isNaN(Number(entryFee))) return false;
    if (numMats && (isNaN(Number(numMats)) || Number(numMats) < 1)) return false;
    if (maxParticipants && (isNaN(Number(maxParticipants)) || Number(maxParticipants) < 1)) return false;

    return true;
  }, [name, startDate, endDate, entryFee, numMats, maxParticipants]);

  const weighInEndBeforeStart =
    weighInStartAt && weighInEndAt && new Date(weighInEndAt) < new Date(weighInStartAt);
  const homeOrHybrid = weighInMode === 'HOME' || weighInMode === 'HYBRID';
  const missingHomeSafeguards = homeOrHybrid && (!weighInRequireAttestation || !weighInRequirePhoto);

  const handleUpdate = async () => {
    if (!formValid) {
      setError('Please check your inputs. Ensure required fields are filled and dates/numbers are valid.');
      return;
    }

    setSaving(true);
    setError(null);

    // Build payload consistent with Create page + schema
    const basicsPatch: Partial<Tournament> = {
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

      status, // TournamentStatus
      is_test: isTest,
    };

    const weighInPatch: WeighInPatch = {
      weigh_in_mode: weighInMode,
      weigh_in_unit: weighInUnit,
      weigh_in_start_at: toISODateTime(weighInStartAt),
      weigh_in_end_at: toISODateTime(weighInEndAt),
      weigh_in_variance_lbs:
        weighInVarianceLbs.trim() === '' ? undefined : Number(weighInVarianceLbs),
      weigh_in_require_attestation: weighInRequireAttestation,
      weigh_in_require_photo: weighInRequirePhoto,
      weigh_in_location: weighInLocation.trim() || undefined,
      weigh_in_notes: weighInNotes.trim() || undefined,
    };

    const payload: Partial<Tournament> & WeighInPatch = {
      ...basicsPatch,
      ...weighInPatch,
    };

    try {
      await updateTournament(tournamentId, payload);
      router.push(`/dashboard/admin/tournament/${tournamentId}`);
    } catch (e) {
      console.error('Error updating tournament:', e);
      setError('Error updating tournament.');
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <PageWrapper>
      <SectionHeader title="Edit Tournament" />

      {/* Basics */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <TextInput
            label="Tournament Name *"
            value={name}
            onChange={setName}
            placeholder="e.g. Winter Classic"
            required
          />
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
              onChange={(e) => setStatus(e.target.value as TournamentStatus)}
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
            <label htmlFor="isTest" className="text-sm">Mark as test event</label>
          </div>
        </div>

        {(!formValid || error) && (
          <p className="text-red-600 text-sm mt-3">
            {error ?? 'Please fix the highlighted issues before saving.'}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <ActionButton
            label={saving ? 'Saving…' : 'Save Changes'}
            onClick={handleUpdate}
            primary
            disabled={saving || !formValid}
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
              onChange={(e) => setWeighInMode(e.target.value as WeighInMode)}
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
              onChange={(e) => setWeighInUnit(e.target.value as WeighInUnit)}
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
