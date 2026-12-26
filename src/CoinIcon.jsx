const files = import.meta.glob('./assets/coins/*.svg', { eager: true, query: '?url', import: 'default' });

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export default function CoinIcon({ name, size = 28 }) {
  const src = files[`./assets/coins/${slug(name)}.svg`];
  if (!src) {
    return <span className="coin-ico blank" style={{ width: size, height: size }} aria-hidden="true">{name[0]}</span>;
  }
  return <img className={`coin-ico ${slug(name)}`} src={src} width={size} height={size} alt="" draggable="false" />;
}
