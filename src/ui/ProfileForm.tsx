import { useState } from 'react';
import { SCALES, scaleValue, splitScale, type ScaleKey } from '../engine/numbers';
import {
  FLAG_FIELDS,
  GRADES,
  LOSS_OPTIONS,
  RARITIES,
  SOUL_WEAPON_OPTIONS,
  STUCK_OPTIONS,
  type Gear,
  type Grade,
  type Profile,
  type Rarity,
} from '../engine/profile';
import { PROMOTIONS, type PromotionName } from '../engine/promotions';
import type { Lang } from '../engine/rules';
import { formatNumber } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';
import { CheckField, Group, NumberField, SelectField } from './fields';

interface Props {
  profile: Profile;
  lang: Lang;
  onChange: (profile: Profile) => void;
}

function GearField({
  label,
  gear,
  lang,
  onChange,
}: {
  label: string;
  gear: Gear | null;
  lang: Lang;
  onChange: (gear: Gear | null) => void;
}) {
  const s = STRINGS[lang];
  return (
    <fieldset className="pair">
      <legend>{label}</legend>
      <SelectField<Rarity>
        label={s.rarity}
        value={gear?.rarity ?? null}
        placeholder={s.rarityNone}
        options={RARITIES.map((rarity) => ({ value: rarity, label: s.rarities[rarity] }))}
        onChange={(rarity) => onChange(rarity ? { rarity, grade: gear?.grade ?? 4 } : null)}
      />
      <SelectField<`${Grade}`>
        label={s.grade}
        value={gear ? `${gear.grade}` : null}
        placeholder="—"
        disabled={gear === null}
        options={GRADES.map((grade) => ({ value: `${grade}`, label: `G${grade}` }))}
        onChange={(grade) => gear && grade && onChange({ rarity: gear.rarity, grade: Number(grade) as Grade })}
      />
    </fieldset>
  );
}

function BaseAtkField({ value, lang, onChange }: { value: number | null; lang: Lang; onChange: (value: number | null) => void }) {
  const s = STRINGS[lang];
  // The scale is kept as its own state so typing "1" does not flip
  // "quadrillion" back to a plain number while the player is still typing.
  const [scale, setScale] = useState<ScaleKey>(() => (value === null ? 'quadrillion' : splitScale(value).scale));
  const amount = value === null ? null : Number((value / scaleValue(scale)).toPrecision(6));
  return (
    <fieldset className="pair">
      <legend>{s.fields.baseAtk}</legend>
      <NumberField
        label={s.amount}
        value={amount}
        step={0.1}
        onChange={(next) => onChange(next === null ? null : next * scaleValue(scale))}
      />
      <SelectField<ScaleKey>
        label={s.scale}
        value={scale}
        options={SCALES.map((option) => ({ value: option.key, label: s.scales[option.key] }))}
        onChange={(next) => {
          if (next === null) return;
          setScale(next);
          if (amount !== null) onChange(amount * scaleValue(next));
        }}
      />
    </fieldset>
  );
}

export function ProfileForm({ profile, lang, onChange }: Props) {
  const s = STRINGS[lang];
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => onChange({ ...profile, [key]: value });
  const number = (key: keyof typeof s.fields & keyof Profile) => ({
    label: s.fields[key],
    value: profile[key] as number | null,
    onChange: (value: number | null) => set(key, value),
  });

  return (
    <form className="profile" onSubmit={(event) => event.preventDefault()}>
      <Group title={s.sections.essentials} open>
        <NumberField {...number('level')} />
        <NumberField {...number('stage')} />
        <SelectField<PromotionName>
          label={s.promotion}
          value={profile.promotion}
          options={PROMOTIONS.map((p) => ({ value: p.name, label: `${p.name} (×${formatNumber(p.multiplier, lang)})` }))}
          onChange={(name) => name && set('promotion', name)}
        />
        <SelectField
          label={s.stuck}
          value={profile.stuck}
          options={STUCK_OPTIONS.map((value) => ({ value, label: s.stuckOptions[value] }))}
          onChange={(stuck) =>
            stuck && onChange({ ...profile, stuck, promotionLoss: stuck === 'promotion' ? profile.promotionLoss : null })
          }
        />
        {profile.stuck === 'promotion' && (
          <SelectField
            label={s.promotionLoss}
            value={profile.promotionLoss}
            placeholder={s.choose}
            options={LOSS_OPTIONS.map((value) => ({ value, label: s.lossOptions[value] }))}
            onChange={(loss) => set('promotionLoss', loss)}
          />
        )}
      </Group>

      <Group title={s.sections.gear}>
        <GearField label={s.weapon} gear={profile.weapon} lang={lang} onChange={(gear) => set('weapon', gear)} />
        <NumberField {...number('weaponEnhance')} />
        <GearField label={s.accessory} gear={profile.accessory} lang={lang} onChange={(gear) => set('accessory', gear)} />
        <NumberField {...number('classGrade')} help={s.help.classGrade} />
        <SelectField
          label={s.soulWeapons}
          value={profile.soulWeapons}
          placeholder={s.choose}
          options={SOUL_WEAPON_OPTIONS.map((value) => ({ value, label: s.soulOptions[value] }))}
          onChange={(value) => set('soulWeapons', value)}
        />
      </Group>

      <Group title={s.sections.stats}>
        <NumberField {...number('atkLevel')} />
        <NumberField {...number('hpLevel')} />
        <NumberField {...number('hpRecLevel')} />
        <NumberField {...number('critChanceLevel')} />
        <BaseAtkField value={profile.baseAtk} lang={lang} onChange={(value) => set('baseAtk', value)} />
        <NumberField {...number('deathStrikePct')} step={0.1} />
      </Group>

      <Group title={s.sections.situation}>
        <NumberField {...number('bossSpiritLevel')} help={s.help.bossSpiritLevel} />
        <NumberField {...number('dice')} />
        <div className="checks">
          {FLAG_FIELDS.map((flag) => (
            <CheckField key={flag} label={s.flags[flag]} checked={profile[flag]} onChange={(checked) => set(flag, checked)} />
          ))}
        </div>
      </Group>
    </form>
  );
}
