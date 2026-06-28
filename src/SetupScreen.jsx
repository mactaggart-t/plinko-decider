import { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import styles from './SetupScreen.module.css';

function TagList({ items, onRemove }) {
  return (
    <div className={styles.tagList}>
      {items.map((item, i) => (
        <span key={item} className={styles.tag}>
          {item}
          <button className={styles.tagRemove} onClick={() => onRemove(i)} aria-label={`Remove ${item}`}>×</button>
        </span>
      ))}
    </div>
  );
}

function TagInput({ placeholder, onAdd }) {
  const [value, setValue] = useState('');

  const submit = () => {
    const v = value.trim();
    if (!v) return;
    onAdd(v);
    setValue('');
  };

  return (
    <div className={styles.tagInputRow}>
      <input
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()}
        placeholder={placeholder}
        maxLength={40}
      />
      <button className={styles.addBtn} onClick={submit}>Add</button>
    </div>
  );
}

const SPEEDS = [
  { key: 'fast',   label: 'Fast',   desc: 'Short board' },
  { key: 'normal', label: 'Normal', desc: '2× longer'   },
  { key: 'slow',   label: 'Slow',   desc: '4× longer'   },
];

export default function SetupScreen({ people, setPeople, cats, setCats, speed, setSpeed, onStart, isDark, onToggleTheme }) {

  const addPerson = name => {
    if (!people.includes(name)) setPeople(p => [...p, name]);
  };
  const removePerson = i => setPeople(p => p.filter((_, idx) => idx !== i));

  const addCat = name => {
    if (!cats.includes(name)) setCats(c => [...c, name]);
  };
  const removeCat = i => setCats(c => c.filter((_, idx) => idx !== i));

  const isValid = people.length > 0 && cats.length >= people.length;
  const validationMsg = people.length > 0 && cats.length < people.length
    ? `Need at least ${people.length} categories (have ${cats.length})`
    : '';

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <button className={styles.themeToggle} onClick={onToggleTheme} title="Toggle theme">
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <h1>🎯 Plinko Randomizer</h1>
        <p>Add people and categories, then watch the balls decide their fate.</p>
      </header>

      <div className={styles.twoCol}>
        <div className={styles.panel}>
          <div className={styles.panelTitle}>People</div>
          <TagInput placeholder="Add a person…" onAdd={addPerson} />
          <TagList items={people} onRemove={removePerson} />
          <div className={styles.countBadge}>{people.length} {people.length === 1 ? 'person' : 'people'}</div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelTitle}>Categories</div>
          <TagInput placeholder="Add a category…" onAdd={addCat} />
          <TagList items={cats} onRemove={removeCat} />
          <div className={styles.countBadge}>{cats.length} {cats.length === 1 ? 'category' : 'categories'}</div>
        </div>
      </div>

      <div className={styles.speedRow}>
        <div className={styles.panelTitle}>Board Speed</div>
        <div className={styles.speedPicker}>
          {SPEEDS.map(s => (
            <button
              key={s.key}
              className={`${styles.speedBtn} ${speed === s.key ? styles.speedBtnActive : ''}`}
              onClick={() => setSpeed(s.key)}
            >
              <span className={styles.speedLabel}>{s.label}</span>
              <span className={styles.speedDesc}>{s.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.validationMsg}>{validationMsg}</div>

      <button
        className={styles.goBtn}
        disabled={!isValid}
        onClick={() => onStart()}
      >
        Drop the balls ↓
      </button>
    </div>
  );
}
