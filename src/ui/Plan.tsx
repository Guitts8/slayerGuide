import type { MouseEvent, ReactNode } from 'react';
import { checkCheckpoint, isCheckpointId, type CheckItem, type CheckpointReport, type CheckStatus } from '../engine/checkpoints';
import { goldPlan, stepsFor, type GoldLayer, type Paths, type PathStep } from '../engine/guidance';
import type { Profile } from '../engine/profile';
import { nextPromotion, PROMOTIONS, promotionIndex } from '../engine/promotions';
import type { Recommendation } from '../engine/recommend';
import type { Lang, Priority, Source } from '../engine/rules';
import { explainDetail, explainReason, formatCheckValue, formatNumber } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';
import { fieldId } from './fields';

/** Opens any closed <details> around the target, then scrolls to it. */
function jump(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (node instanceof HTMLDetailsElement) node.open = true;
  }
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) target.focus({ preventScroll: true });
}

function JumpLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a href={`#${to}`} onClick={(event) => jump(event, to)}>
      {children}
    </a>
  );
}

export function PriorityLabel({ priority, lang }: { priority: Priority; lang: Lang }) {
  return (
    <span className={`prio prio-${priority}`}>
      <span className="sq" aria-hidden="true" />
      {STRINGS[lang].priorities[priority]}
    </span>
  );
}

function StatusLabel({ status, lang }: { status: CheckStatus; lang: Lang }) {
  return (
    <span className={`status status-${status}`}>
      <span className="sq" aria-hidden="true" />
      {STRINGS[lang].check[status]}
    </span>
  );
}

function SourceLinks({ sources }: { sources: readonly Source[] }) {
  return (
    <>
      {sources.map((source, i) => (
        <span key={source.url}>
          {i > 0 && ' · '}
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            {source.label}
          </a>
        </span>
      ))}
    </>
  );
}

function Refs({ refs }: { refs: readonly string[] | undefined }) {
  if (!refs || refs.length === 0) return null;
  return (
    <span className="refs">
      {refs.map((ref) => (
        <JumpLink key={ref} to={`rule-${ref}`}>
          {ref}
        </JumpLink>
      ))}
    </span>
  );
}

function SectionTitle({ number, children, id }: { number: number; children: ReactNode; id: string }) {
  return (
    <h2 className="section-title" id={id}>
      <span className="num">{number}</span>
      {children}
    </h2>
  );
}

function CheckTable({ report, lang }: { report: CheckpointReport; lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <table className="data">
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col">{s.goal.have}</th>
          <th scope="col">{s.goal.need}</th>
          <th scope="col" />
        </tr>
      </thead>
      <tbody>
        {report.items.map((item) => (
          <tr key={item.key} className={`row-${item.status}`}>
            <th scope="row">{s.checkItems[item.key]}</th>
            <td className="mono">{formatCheckValue(item, 'actual', lang)}</td>
            <td className="mono">{formatCheckValue(item, 'target', lang)}</td>
            <td>
              <StatusLabel status={item.status} lang={lang} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Step({ step, lang }: { step: PathStep; lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <li>
      <p>{step.text[lang]}</p>
      <p className="step-meta">
        <span className="mono muted">{step.id}</span>
        <Refs refs={step.refs} />
        {step.gold && (
          <JumpLink to="section-gold">
            {s.see} 3 · {s.gold.title}
          </JumpLink>
        )}
        <span className="muted">
          <SourceLinks sources={step.sources} />
        </span>
      </p>
    </li>
  );
}

function GapDetail({ item, index, profile, paths, lang }: { item: CheckItem; index: string; profile: Profile; paths: Paths; lang: Lang }) {
  const s = STRINGS[lang];
  const steps = stepsFor(item, profile, paths);
  return (
    <section className="gap">
      <h3 className="sub-title">
        <span className="num">{index}</span>
        {s.checkItems[item.key]}
        <StatusLabel status={item.status} lang={lang} />
      </h3>
      <p className="gap-values mono">
        <span className="label">{s.goal.have}</span> {formatCheckValue(item, 'actual', lang)}
        <span className="label">{s.goal.need}</span> {formatCheckValue(item, 'target', lang)}
        {item.status === 'unknown' && (
          <JumpLink to={fieldId(item.key)}>{s.goal.fillIn}</JumpLink>
        )}
      </p>
      <p className="label">{s.goal.howTo}</p>
      <ol className="steps">
        {steps.map((step) => (
          <Step key={step.id} step={step} lang={lang} />
        ))}
      </ol>
    </section>
  );
}

export function GoalSection({ profile, matches, paths, lang }: { profile: Profile; matches: Recommendation[]; paths: Paths; lang: Lang }) {
  const s = STRINGS[lang];
  const current = PROMOTIONS[promotionIndex(profile.promotion)];
  const next = nextPromotion(profile.promotion);
  const report = next && isCheckpointId(next.name) ? checkCheckpoint(next.name, profile) : null;
  const guide = matches.find((match) => match.rule.checkpoint === 'nextPromotion');
  const gaps = report?.items.filter((item) => item.status !== 'met') ?? [];

  return (
    <section className="section" aria-labelledby="section-goal">
      <SectionTitle number={1} id="section-goal">
        {s.goal.title}
        {next && <span className="title-data">{next.name}</span>}
      </SectionTitle>
      {!next || !current ? (
        <p>{s.goal.last}</p>
      ) : (
        <>
          <p className="lead">
            {s.goal.jump(current.name, next.name, `×${formatNumber(next.multiplier / current.multiplier, lang)}`)}{' '}
            {next.typical &&
              ('level' in next.typical
                ? s.goal.usually.level(formatNumber(next.typical.level, lang))
                : s.goal.usually.stage(formatNumber(next.typical.stages[1], lang)))}
          </p>
          {report ? (
            <>
              <p className="label">
                {s.goal.met(report.met, report.items.length)}
                {guide && (
                  <>
                    {' · '}
                    {s.goal.targetsFrom} <SourceLinks sources={guide.rule.sources} /> ({s.confidences[guide.rule.confidence]})
                  </>
                )}
              </p>
              <CheckTable report={report} lang={lang} />
              {gaps.map((item, i) => (
                <GapDetail key={item.key} item={item} index={`1.${i + 1}`} profile={profile} paths={paths} lang={lang} />
              ))}
            </>
          ) : (
            <p>{s.goal.noChecklist(next.name)}</p>
          )}
        </>
      )}
    </section>
  );
}

export function GoldSection({ profile, layers, lang }: { profile: Profile; layers: readonly GoldLayer[]; lang: Lang }) {
  const s = STRINGS[lang];
  const plan = goldPlan(profile, layers);
  return (
    <section className="section" aria-labelledby="section-gold">
      <SectionTitle number={3} id="section-gold">
        {s.gold.title}
      </SectionTitle>
      <p className="lead">{s.gold.intro}</p>
      <ol className="gold">
        {plan.map(({ layer, unlocked }, i) => (
          <li key={layer.id} className={unlocked ? 'open' : 'locked'}>
            <span className="num">3.{i + 1}</span>
            <div>
              <p className="gold-title">
                {layer.text[lang].title}
                <span className={`status ${unlocked ? 'status-open' : 'status-locked'}`}>
                  <span className="sq" aria-hidden="true" />
                  {unlocked ? s.gold.unlocked : s.gold.locked}
                </span>
              </p>
              <p>{layer.text[lang].do}</p>
              {!unlocked && layer.unlockHint && <p className="muted">{layer.unlockHint[lang]}</p>}
              <p className="step-meta">
                <span className="mono muted">{layer.id}</span>
                <Refs refs={layer.refs} />
                <span className="muted">
                  <SourceLinks sources={layer.sources} />
                </span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Advice({ match, index, lang }: { match: Recommendation; index: string; lang: Lang }) {
  const s = STRINGS[lang];
  const { rule } = match;
  const text = rule.text[lang];
  return (
    <article className="advice" id={`rule-${rule.id}`}>
      <p className="advice-meta">
        <span className="num">{index}</span>
        <span className="mono">{rule.id}</span>
        <PriorityLabel priority={rule.priority} lang={lang} />
        <span className="label">{s.areas[rule.area]}</span>
        <span className={`label conf conf-${rule.confidence}`} title={s.confidenceHelp[rule.confidence]}>
          {s.confidences[rule.confidence]}
        </span>
      </p>
      <p className="advice-do">{text.do}</p>
      {match.detail && <p className="note">{explainDetail(match.detail, lang)}</p>}
      {match.checkpoint && match.rule.checkpoint !== 'nextPromotion' && (
        <>
          <p className="label">{s.stage200}</p>
          <CheckTable report={match.checkpoint} lang={lang} />
        </>
      )}
      {match.reasons.length > 0 && (
        <div className="for-you">
          <p className="label">{s.forYou}</p>
          <ul>
            {match.reasons.map((reason, i) => (
              <li key={i}>{explainReason(reason, lang)}</li>
            ))}
          </ul>
        </div>
      )}
      <details className="more">
        <summary>{s.details}</summary>
        <p>
          <span className="label">{s.when}</span> {text.when}
        </p>
        <p>{text.why}</p>
        <p className="muted">{s.confidenceHelp[rule.confidence]}</p>
        <p className="muted">
          <SourceLinks sources={rule.sources} />
        </p>
      </details>
    </article>
  );
}

export function AdviceSection({ number, priority, matches, lang }: { number: number; priority: Priority; matches: Recommendation[]; lang: Lang }) {
  const s = STRINGS[lang];
  const personal = matches.filter((m) => m.reasons.length > 0);
  const general = matches.filter((m) => m.reasons.length === 0);
  return (
    <section className="section" aria-labelledby={`section-${priority}`}>
      <SectionTitle number={number} id={`section-${priority}`}>
        <PriorityLabel priority={priority} lang={lang} />
        <span className="title-count mono">{matches.length}</span>
      </SectionTitle>
      {matches.length === 0 && <p className="muted">{s.nothing}</p>}
      {personal.map((match, i) => (
        <Advice key={match.rule.id} match={match} index={`${number}.${i + 1}`} lang={lang} />
      ))}
      {general.length > 0 && (
        <details className="general">
          <summary>{s.general(general.length)}</summary>
          {general.map((match, i) => (
            <Advice key={match.rule.id} match={match} index={`${number}.${personal.length + i + 1}`} lang={lang} />
          ))}
        </details>
      )}
    </section>
  );
}

export function SourcesSection({ sources, lang }: { sources: readonly Source[]; lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <section className="section" aria-labelledby="section-sources">
      <SectionTitle number={7} id="section-sources">
        {s.sources}
      </SectionTitle>
      <p className="muted">{s.sourcesIntro}</p>
      <table className="data">
        <tbody>
          {sources.map((source) => (
            <tr key={source.url}>
              <th scope="row">{source.label}</th>
              <td className="mono">
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.url.replace(/^https:\/\//, '')}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
