import Fills from './Fills.jsx';

export default function History({ fills, events }) {
  return (
    <div className="page two">
      <Fills fills={fills} />
      <section className="panel">
        <h2>Bağlantı günlüğü</h2>
        <ol className="log">
          {events.length === 0 && <li><span className="info">Henüz olay yok</span></li>}
          {events.map((e, i) => (
            <li key={`${e.t}-${i}`}>
              <time>{new Date(e.t).toLocaleTimeString('tr-TR')}</time>
              <span className={e.kind}>{e.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
