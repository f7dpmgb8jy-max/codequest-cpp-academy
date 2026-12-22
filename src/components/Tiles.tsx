import { href } from '../lib/router';
import { Icon, type IconName } from './Icon';

export interface Tile {
  to: string;
  icon: IconName;
  title: string;
  text: string;
}

/** Genvägar i ett jämnt rutnät. */
export function Tiles({ items }: { items: Tile[] }) {
  return (
    <ul className="tiles">
      {items.map((t) => (
        <li key={t.to + t.title}>
          <a href={href(t.to)}>
            <Icon name={t.icon} size={22} />
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
