import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { BALL_COLORS } from './physics.js';
import styles from './ResultsModal.module.css';

export default function ResultsModal({ open, people, assignments, onReplay, onNewGame }) {
  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.content} aria-describedby={undefined}>
          <Dialog.Title className={styles.title}>🎉 Results</Dialog.Title>

          <div className={styles.grid}>
            {people.map((person, i) => (
              <div key={person} className={styles.card}>
                <div className={styles.personName} style={{ color: BALL_COLORS[i % BALL_COLORS.length] }}>
                  {person}
                </div>
                <div className={styles.arrow}>↓</div>
                <div className={styles.catName}>{assignments[person]}</div>
              </div>
            ))}
          </div>

          <div className={styles.btnRow}>
            <button className={styles.replayBtn} onClick={onReplay}>Replay</button>
            <button className={styles.newBtn} onClick={onNewGame}>New game</button>
          </div>

          <Dialog.Close asChild>
            <button className={styles.closeBtn} onClick={onNewGame} aria-label="Close">
              <X size={16} />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
