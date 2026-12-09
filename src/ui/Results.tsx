import type { CheckpointReport } from '../engine/checkpoints';
import type { Recommendation } from '../engine/recommend';
import { PRIORITIES, type Lang, type Priority } from '../engine/rules';
import { explainDetail, explainReason, formatCheckValue } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';

function Checklist({ report, lang }: { report: CheckpointReport; lang: Lang }) {
  const s = STRINGS[lang];
  const name = report.id === 'stage200' ? s.stage200 : report.id;
  return (
    <div className="checklist">
      <p className="checklist-title">
        {s.checklist} {name} · <span>{s.checklistMet(report.met, report.items.length)}</span>
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col" />
            <th scope="col">{s.you}</th>
            <th scope="col">{s.target}</th>
          </tr>
        </thead>
        <tbody>
          {report.items.map((item) => (
            <tr key={item.key} className={`status-${item.status}`}>
              <th scope="row">
                <span className="dot" aria-hidden="true" />
                {s.checkItems[item.key]}
                <span className="visually-hidden">: {s.checkStatus[item.status]}</span>
              </th>
              <td>{formatCheckValue(item, 'actual', lang)}</td>
              <td>{formatCheckValue(item, 'target', lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Card({ match, lang }: { match: Recommendation; lang: Lang }) {
  const s = STRINGS[lang];
  const { rule } = match;
  const text = rule.text[lang];
  return (
    <article className={`card priority-${rule.priority}`}>
      <header className="card-head">
        <span className="rule-id">{rule.id}</span>
        <span className="area">{s.areas[rule.area]}</span>
        <span className={`confidence confidence-${rule.confidence}`} title={s.confidenceHelp[rule.confidence]}>
          {s.confidences[rule.confidence]}
        </span>
      </header>
      <p className="do">{text.do}</p>
      {match.detail && <p className="detail">{explainDetail(match.detail, lang)}</p>}
      {match.checkpoint && <Checklist report={match.checkpoint} lang={lang} />}
      {match.reasons.length > 0 ? (
        <div className="for-you">
          <p className="label">{s.forYou}</p>
          <ul>
            {match.reasons.map((reason, i) => (
              <li key={i}>{explainReason(reason, lang)}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="general">{s.general}</p>
      )}
      <details className="more">
        <summary>{s.whyItWorks}</summary>
        <p>
          <strong>{s.when}:</strong> {text.when}
        </p>
        <p>{text.why}</p>
        <p className="confidence-help">{s.confidenceHelp[rule.confidence]}</p>
        <p className="sources">
          {s.sources}:{' '}
          {rule.sources.map((source, i) => (
            <span key={source.url}>
              {i > 0 && ' · '}
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
              </a>
            </span>
          ))}
        </p>
      </details>
    </article>
  );
}

export function Results({ matches, lang, ready }: { matches: Recommendation[]; lang: Lang; ready: boolean }) {
  const s = STRINGS[lang];
  const groups = new Map<Priority, Recommendation[]>(PRIORITIES.map((p) => [p, []]));
  for (const match of matches) groups.get(match.rule.priority)?.push(match);

  return (
    <section className="results" id="results" aria-labelledby="results-title">
      <h2 id="results-title">{s.results}</h2>
      {!ready && <p className="empty">{s.resultsEmpty}</p>}
      <nav className="summary" aria-label={s.results}>
        {PRIORITIES.map((priority) => (
          <a key={priority} href={`#group-${priority}`} className={`chip priority-${priority}`}>
            {s.priorities[priority]} <strong>{groups.get(priority)?.length ?? 0}</strong>
          </a>
        ))}
      </nav>
      {PRIORITIES.map((priority) => {
        const items = groups.get(priority) ?? [];
        if (items.length === 0) return null;
        return (
          <section key={priority} id={`group-${priority}`} className="group-results">
            <h3 className={`group-title priority-${priority}`}>
              {s.priorities[priority]} <span>{items.length}</span>
            </h3>
            {items.map((match) => (
              <Card key={match.rule.id} match={match} lang={lang} />
            ))}
          </section>
        );
      })}
    </section>
  );
}
