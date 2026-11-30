"use client";

import { useActionState } from "react";
import type { TargetProfile } from "@/core";
import { saveTargetProfile } from "../actions";
import type { SaveState } from "../actions";
import { locationSeparator, locationsAsText } from "../form-format";
import { SaveStatus } from "../save-status";

const initialState: SaveState = { status: "idle" };

const seniorityLabels = { junior: "Junior", mid: "Mid-level", senior: "Senior" };

const employerLabels = { private: "Private employers", public: "Public employers", any: "No preference" };

export function TargetProfileForm({ targetProfile }: { targetProfile: TargetProfile }) {
  const [state, save, isSaving] = useActionState(saveTargetProfile, initialState);

  return (
    <form action={save} className="settings-form">
      <label>
        Roles, one per line
        <textarea name="roles" rows={4} defaultValue={targetProfile.roles.join("\n")} />
      </label>

      <fieldset>
        <legend>Seniority</legend>
        <label>
          Preferred
          <select name="preferredSeniority" defaultValue={targetProfile.seniority.preferred}>
            {Object.entries(seniorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <input type="checkbox" name="acceptsOtherSeniority" defaultChecked={targetProfile.seniority.acceptsOthers} />
          Also other seniority levels
        </label>
      </fieldset>

      <fieldset>
        <legend>Locations</legend>
        <label>
          One per line, as “Name {locationSeparator} Platsbanken municipality ID”
          <textarea name="locations" rows={3} defaultValue={locationsAsText(targetProfile.locations)} />
        </label>
        <label className="checkbox">
          <input type="checkbox" name="includeRemote" defaultChecked={targetProfile.includeRemote} />
          Include remote jobs
        </label>
      </fieldset>

      <label>
        Employer preference
        <select name="employerPreference" defaultValue={targetProfile.employerPreference}>
          {Object.entries(employerLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <div className="form-actions">
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : "Save Target Profile"}
        </button>
        <SaveStatus state={state} />
      </div>
    </form>
  );
}
