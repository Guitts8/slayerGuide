import type { MouseEvent, ReactNode } from 'react';
import type { CheckItem, CheckpointReport, CheckStatus } from '../engine/checkpoints';
import { goldPlan, stepsFor, type GoldLayer, type Paths, type PathStep } from '../engine/guidance';
import type { Plan, PlanStep } from '../engine/plan';
import type { Profile } from '../engine/profile';
import { nextPromotion, PROMOTIONS, promotionIndex } from '../engine/promotions';
import type { Recommendation } from '../engine/recommend';
import type { Lang, Priority, Source } from '../engine/rules';
import { explainDetail, explainReason, formatCheckValue, formatNumber } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';
import { fieldId } from './fields';

/** How many ways to close a gap show before the rest fold away. */
const VISIBLE_PATH_STEPS = 3;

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

function SectionTitle({ number, id, children }: { number: number; id: string; children: ReactNode }) {
  return (
    <h2 className="section-title" id={id}>
      <span className="num">{number}</span>
      {children}
    </h2>
  );
}

function Reasons({ match, lang }: { match: Recommendation; lang: Lang }) {
  if (match.reasons.length === 0) return null;
  return (
    <ul className="reasons">
      {match.reasons.map((reason, i) => (
        <li key={i}>{explainReason(reason, lang)}</li>
      ))}
    </ul>
  );
}

function RuleTags({ match, lang, showPriority = true, index }: { match: Recommendation; lang: Lang; showPriority?: boolean; index?: string }) {
  const s = STRINGS[lang];
  const { rule } = match;
  return (
    <p className="tags">
      {index !== undefined && <span className="num">{index}</span>}
      {showPriority && <PriorityLabel priority={rule.priority} lang={lang} />}
      <span className="mono">{rule.id}</span>
      <span className="label">{s.areas[rule.area]}</span>
      <span className={`label conf conf-${rule.confidence}`} title={s.confidenceHelp[rule.confidence]}>
        {s.confidences[rule.confidence]}
      </span>
    </p>
  );
}

function PathList({ steps, lang }: { steps: PathStep[]; lang: Lang }) {
  const s = STRINGS[lang];
  const item = (step: PathStep) => (
    <li key={step.id}>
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
  const shown = steps.slice(0, VISIBLE_PATH_STEPS);
  const rest = steps.slice(VISIBLE_PATH_STEPS);
  return (
    <>
      <ol className="paths">{shown.map(item)}</ol>
      {rest.length > 0 && (
        <details className="more-paths">
          <summary>{s.order.more(rest.length)}</summary>
          <ol className="paths" start={VISIBLE_PATH_STEPS + 1}>
            {rest.map(item)}
          </ol>
        </details>
      )}
    </>
  );
}

function RuleStep({ match, lang }: { match: Recommendation; lang: Lang }) {
  const s = STRINGS[lang];
  const text = match.rule.text[lang];
  return (
    <>
      <RuleTags match={match} lang={lang} />
      <p className="step-do">{text.do}</p>
      {match.detail && <p className="note">{explainDetail(match.detail, lang)}</p>}
      <div className="why">
        <p className="label">{s.order.why}</p>
        <Reasons match={match} lang={lang} />
        <p>{text.why}</p>
        <p className="muted small">
          <SourceLinks sources={match.rule.sources} />
        </p>
      </div>
    </>
  );
}

function GapStep({ item, profile, paths, plan, lang }: { item: CheckItem; profile: Profile; paths: Paths; plan: Plan; lang: Lang }) {
  const s = STRINGS[lang];
  const current = PROMOTIONS[promotionIndex(profile.promotion)];
  const next = nextPromotion(profile.promotion);
  const factor = current && next ? `×${formatNumber(next.multiplier / current.multiplier, lang)}` : '';
  return (
    <>
      <p className="tags">
        <span className="prio prio-now">
          <span className="sq" aria-hidden="true" />
          {s.order.gapTag(next?.name ?? '')}
        </span>
        <span className="label">{s.checkItems[item.key]}</span>
      </p>
      <p className="step-do">
        {s.order.gapDo(s.checkItems[item.key], formatCheckValue(item, 'actual', lang), formatCheckValue(item, 'target', lang))}
      </p>
      <p className="label">{s.goal.howTo}</p>
      <PathList steps={stepsFor(item, profile, paths)} lang={lang} />
      <div className="why">
        <p className="label">{s.order.why}</p>
        <p>{s.order.gapWhy(next?.name ?? '', factor)}</p>
        {plan.checklistRule && (
          <p className="muted small">
            {s.goal.targetsFrom} <SourceLinks sources={plan.checklistRule.rule.sources} /> (
            {s.confidences[plan.checklistRule.rule.confidence]})
          </p>
        )}
      </div>
    </>
  );
}

function stepKey(step: PlanStep): string {
  return step.kind === 'rule' ? `rule-${step.match.rule.id}` : `gap-${step.item.key}`;
}

export function OrderSection({ plan, profile, paths, lang }: { plan: Plan; profile: Profile; paths: Paths; lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <section className="section" aria-labelledby="section-order">
      <SectionTitle number={1} id="section-order">
        {s.order.title}
        <span className="title-count mono">{plan.steps.length}</span>
      </SectionTitle>
      <p className="lead muted">{s.order.intro}</p>
      {plan.steps.length === 0 && <p className="note">{s.order.empty}</p>}
      <ol className="order">
        {plan.steps.map((step, i) => (
          <li key={stepKey(step)} id={stepKey(step)} className="order-step">
            <span className="order-num">{String(i + 1).padStart(2, '0')}</span>
            <div className="order-body">
              {step.kind === 'rule' ? (
                <RuleStep match={step.match} lang={lang} />
              ) : (
                <GapStep item={step.item} profile={profile} paths={paths} plan={plan} lang={lang} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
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
              {item.status === 'unknown' ? (
                <JumpLink to={fieldId(item.key)}>{s.goal.fillIn}</JumpLink>
              ) : (
                <StatusLabel status={item.status} lang={lang} />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GoalSection({ profile, plan, lang }: { profile: Profile; plan: Plan; lang: Lang }) {
  const s = STRINGS[lang];
  const current = PROMOTIONS[promotionIndex(profile.promotion)];
  const next = nextPromotion(profile.promotion);
  const report = plan.checklist;
  return (
    <section className="section" aria-labelledby="section-goal">
      <SectionTitle number={2} id="section-goal">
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
                {plan.checklistRule && (
                  <>
                    {' · '}
                    {s.goal.targetsFrom} <SourceLinks sources={plan.checklistRule.rule.sources} />
                  </>
                )}
              </p>
              <CheckTable report={report} lang={lang} />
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

function TipItem({ match, index, lang }: { match: Recommendation; index: string; lang: Lang }) {
  const s = STRINGS[lang];
  const text = match.rule.text[lang];
  return (
    <article className="tip" id={`rule-${match.rule.id}`}>
      <RuleTags match={match} lang={lang} showPriority={false} index={index} />
      <p className="step-do">{text.do}</p>
      {match.detail && <p className="note">{explainDetail(match.detail, lang)}</p>}
      {match.checkpoint && match.rule.checkpoint !== 'nextPromotion' && (
        <>
          <p className="label">{s.stage200}</p>
          <CheckTable report={match.checkpoint} lang={lang} />
        </>
      )}
      <details className="more">
        <summary>{s.order.why}</summary>
        <Reasons match={match} lang={lang} />
        <p>
          <span className="label">{s.when}</span> {text.when}
        </p>
        <p>{text.why}</p>
        <p className="muted small">
          <SourceLinks sources={match.rule.sources} />
        </p>
      </details>
    </article>
  );
}

export function TipSection({
  number,
  title,
  matches,
  lang,
  folded = false,
}: {
  number: number;
  title: ReactNode;
  matches: readonly Recommendation[];
  lang: Lang;
  folded?: boolean;
}) {
  const s = STRINGS[lang];
  const items = matches.map((match, i) => <TipItem key={match.rule.id} match={match} index={`${number}.${i + 1}`} lang={lang} />);
  return (
    <section className="section" aria-labelledby={`section-${number}`}>
      <SectionTitle number={number} id={`section-${number}`}>
        {title}
        <span className="title-count mono">{matches.length}</span>
      </SectionTitle>
      {matches.length === 0 ? (
        <p className="muted">{s.nothing}</p>
      ) : folded ? (
        <details className="general">
          <summary>{s.general(matches.length)}</summary>
          {items}
        </details>
      ) : (
        items
      )}
    </section>
  );
}

export function SourcesSection({ number, sources, lang }: { number: number; sources: readonly Source[]; lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <section className="section" aria-labelledby="section-sources">
      <SectionTitle number={number} id="section-sources">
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
