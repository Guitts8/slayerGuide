import { useState } from 'react';
import { SCALES, scaleValue, splitScale, type ScaleKey } from '../engine/numbers';
import {
  formatGear,
  GRADES,
  LOSS_OPTIONS,
  parseGear,
  RARITIES,
  SOUL_WEAPON_OPTIONS,
  type FlagField,
  type Gear,
  type NumberField as NumberKey,
  type Profile,
} from '../engine/profile';
import { PROMOTIONS, type PromotionName } from '../engine/promotions';
import type { Lang } from '../engine/rules';
import { formatNumber } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';
import { CheckField, Fieldset, fieldId, NumberField, SelectField } from './fields';

interface Props {
  profile: Profile;
  lang: Lang;
  onChange: (profile: Profile) => void;
}

const SITUATION_FLAGS: readonly FlagField[] = [
  'critDamageMaxed',
  'fusionClose',
  'skillBarStalls',
  'usesTodd',
  'spareMythicG1',
  'blackOrbsUnlocked',
];

/** One select for rarity and grade together, best gear last: "Mythic G1". */
function GearField({ id, label, gear, lang, onChange }: { id: string; label: string; gear: Gear | null; lang: Lang; onChange: (gear: Gear | null) => void }) {
  const s = STRINGS[lang];
  return (
    <SelectField
      id={id}
      label={label}
      value={gear ? formatGear(gear) : null}
      placeholder={s.gearNone}
      groups={RARITIES.map((rarity) => ({
        label: s.rarities[rarity],
        options: GRADES.map((grade) => ({ value: formatGear({ rarity, grade }), label: `${s.rarities[rarity]} G${grade}` })),
      }))}
      onChange={(value) => onChange(value === null ? null : parseGear(value))}
    />
  );
}

function BaseAtkField({ value, lang, onChange }: { value: number | null; lang: Lang; onChange: (value: number | null) => void }) {
  const s = STRINGS[lang];
  // The scale is its own state so typing "1" does not flip "quadrillion" back
  // to a plain number while the player is still typing.
  const [scale, setScale] = useState<ScaleKey>(() => (value === null ? 'quadrillion' : splitScale(value).scale));
  const amount = value === null ? null : Number((value / scaleValue(scale)).toPrecision(6));
  return (
    <div className="pair-wrap">
      <div className="pair">
        <NumberField
          id={fieldId('baseAtk')}
          label={s.fields.baseAtk}
          value={amount}
          step={0.1}
          onChange={(next) => onChange(next === null ? null : next * scaleValue(scale))}
        />
        <SelectField<ScaleKey>
          id={fieldId('baseAtkScale')}
          label={s.scale}
          value={scale}
          options={SCALES.map((option) => ({ value: option.key, label: s.scales[option.key] }))}
          onChange={(next) => {
            if (next === null) return;
            setScale(next);
            if (amount !== null) onChange(amount * scaleValue(next));
          }}
        />
      </div>
      <p className="help">{s.help.baseAtk}</p>
    </div>
  );
}

export function ProfileForm({ profile, lang, onChange }: Props) {
  const s = STRINGS[lang];
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => onChange({ ...profile, [key]: value });
  const number = (key: NumberKey, extra: { help?: string; step?: number } = {}) => (
    <NumberField id={fieldId(key)} label={s.fields[key]} value={profile[key]} onChange={(value) => set(key, value)} {...extra} />
  );
  const flag = (key: FlagField, onToggle?: (checked: boolean) => void) => (
    <CheckField
      key={key}
      id={fieldId(key)}
      label={s.flags[key]}
      checked={profile[key]}
      onChange={onToggle ?? ((checked) => set(key, checked))}
    />
  );

  return (
    <form className="profile" onSubmit={(event) => event.preventDefault()} aria-label={s.profileTitle}>
      <Fieldset number="01" title={s.sections.progress}>
        <div className="pair">
          {number('level')}
          {number('stage')}
        </div>
        <SelectField<PromotionName>
          id={fieldId('promotion')}
          label={s.promotion}
          value={profile.promotion}
          options={PROMOTIONS.map((p) => ({ value: p.name, label: `${p.name}  ×${formatNumber(p.multiplier, lang)}` }))}
          onChange={(name) => name && set('promotion', name)}
        />
        <div className="checks" role="group" aria-describedby="stuck-help">
          {flag('stuckStage')}
          {flag('stuckPromotion', (checked) =>
            onChange({ ...profile, stuckPromotion: checked, promotionLoss: checked ? profile.promotionLoss : null }),
          )}
          <p className="help" id="stuck-help">
            {s.help.stuck}
          </p>
        </div>
        {profile.stuckPromotion && (
          <SelectField
            id={fieldId('promotionLoss')}
            label={s.promotionLoss}
            value={profile.promotionLoss}
            placeholder={s.choose}
            options={LOSS_OPTIONS.map((value) => ({ value, label: s.lossOptions[value] }))}
            onChange={(loss) => set('promotionLoss', loss)}
          />
        )}
      </Fieldset>

      <Fieldset number="02" title={s.sections.gear}>
        <div className="pair">
          <GearField id={fieldId('weapon')} label={s.weapon} gear={profile.weapon} lang={lang} onChange={(gear) => set('weapon', gear)} />
          {number('weaponEnhance')}
        </div>
        <div className="pair">
          <GearField
            id={fieldId('accessory')}
            label={s.accessory}
            gear={profile.accessory}
            lang={lang}
            onChange={(gear) => set('accessory', gear)}
          />
          {number('classGrade')}
        </div>
        <p className="help">{s.help.classGrade}</p>
        <SelectField
          id={fieldId('soulWeapons')}
          label={s.soulWeapons}
          value={profile.soulWeapons}
          placeholder={s.choose}
          options={SOUL_WEAPON_OPTIONS.map((value) => ({ value, label: s.soulOptions[value] }))}
          onChange={(value) => set('soulWeapons', value)}
        />
      </Fieldset>

      <Fieldset number="03" title={s.sections.stats}>
        <BaseAtkField value={profile.baseAtk} lang={lang} onChange={(value) => set('baseAtk', value)} />
        <div className="pair">
          {number('atkLevel')}
          {number('critChanceLevel')}
        </div>
        <div className="pair">
          {number('hpLevel')}
          {number('hpRecLevel')}
        </div>
        {number('deathStrikePct', { step: 0.1 })}
      </Fieldset>

      <Fieldset number="04" title={s.sections.situation}>
        <div className="pair">
          {number('bossSpiritLevel')}
          {number('dice')}
        </div>
        <p className="help">{s.help.bossSpiritLevel}</p>
        <div className="checks">{SITUATION_FLAGS.map((key) => flag(key))}</div>
      </Fieldset>
    </form>
  );
}
